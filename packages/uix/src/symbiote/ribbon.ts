import { lerp, smoothstep } from "../math/scalar";
import type { Pill } from "../math/pill";
import { POINTS, type StrandField } from "./strands";
import { Grabbers } from "./grabbers";
import { Infection } from "./infection";
import { Tendrils } from "./tendrils";

const SUB = 4;
/** Hairs are not blended with their neighbours, so they only need room for antialiasing. */
const HAIR_PAD = 1.25;
const SAMPLES = (POINTS - 1) * SUB + 1;
/** x, y, signed lateral distance, radius, distance past the end of the ribbon */
export const STRIDE = 5;

/**
 * Turns strands into ribbons wide enough to hold the falloff of their distance
 * field. Written into one buffer and joined with degenerate triangles.
 */
export class RibbonMesh {
  data = new Float32Array(0);
  count = 0;
  /** First vertex of the strands. The limbs come before them. */
  strandStart = 0;
  /** First vertex of the hairs, which are drawn after everything else. */
  hairStart = 0;
  /** First vertex of the limbs. The strands that hold the glove come before them. */
  limbStart = 0;
  private grabbers = new Grabbers();
  private infection = new Infection();
  private tendrils = new Tendrils();
  private xs = new Float32Array(SAMPLES);
  private ys = new Float32Array(SAMPLES);

  build(field: StrandField, pill: Pill, time: number, pad: number, room: number) {
    const H = pill.radius * 2;
    const size = (field.strands.length + this.tendrils.list.length + this.grabbers.list.length + this.infection.list.length + 1) * (SAMPLES * 2 + 6) * STRIDE;
    if (this.data.length < size) this.data = new Float32Array(size);
    this.count = 0;
    this.hairStart = 0;

    for (const g of this.grabbers.list) {
      const radius = this.grabbers.shape(g, time, pill, field, this.xs, this.ys);
      if (radius) this.emit(pad, radius);
    }
    for (const g of this.infection.list) {
      const radius = this.infection.shape(g, time, H, field, this.xs, this.ys);
      if (radius) this.emit(pad, radius);
    }
    this.limbStart = this.count;

    // The body stays busy on its own, and calms down while it holds the glove.
    const calm = 1 - 0.8 * smoothstep(0.1, 0.9, field.stretch * field.attach);
    for (const t of this.tendrils.list) {
      const radius = this.tendrils.shape(t, time, pill, calm, room, this.xs, this.ys);
      if (radius) this.emit(pad, radius);
    }
    this.strandStart = this.hairStart = this.count;
    if (field.attach <= 0) return;

    const normal = pill.at(field.anchor).ny;
    const flat = normal * normal * normal * normal;
    const tension = 1 / (1 + field.stretch * 0.16);
    const grown = Math.min(1, field.attach * 1.6);

    this.membrane(field, H, pad, grown, flat);
    let hairs = false;
    for (const s of field.strands) {
      const span = s.rest * (POINTS - 1);
      if (s.kind === "hair" && !hairs) {
        hairs = true;
        this.hairStart = this.count;
      }
      this.sample(s.p, s.kinks, s.kind === "hair" ? Math.min(0.035 * H, span * 0.03) : 0);
      if (s.kind === "main") {
        const last = (POINTS - 1) * 2;
        const reach = Math.hypot(s.p[last] - s.p[0], s.p[last + 1] - s.p[1]);
        const slack = span / Math.max(reach, 1) - 1;
        this.relax(Math.min(90, (field.attach < 1 ? 24 : 6) + Math.max(0, slack - 0.05) * 120));
        for (let i = 0; i < POINTS; i++) {
          s.drawn[i * 2] = this.xs[i * SUB];
          s.drawn[i * 2 + 1] = this.ys[i * SUB];
        }
      } else {
        this.pin(field.strands[s.from[0]].drawn, s.from[1], field.strands[s.to[0]].drawn, s.to[1]);
      }
      this.emit(s.kind === "hair" ? HAIR_PAD : pad, (t) => {
        if (s.kind === "hair") return lerp(-HAIR_PAD, Math.max(0.28, s.radius * H), smoothstep(0.45, 0.85, field.attach));
        const along = (t * span) / H;
        const foot = s.root * Math.exp(-along / 0.3) * smoothstep(-0.02, 0.2, along);
        const grip = 0.016 * Math.exp(-((1 - t) * span) / H / 0.12);
        return (foot + s.radius * tension + grip) * H * grown;
      });
    }
  }

  /** The web of skin that leans out of the pill towards the glove. */
  private membrane(field: StrandField, H: number, pad: number, grown: number, flat: number) {
    const centre = field.strands[4].p;
    const length = Math.min(0.8, field.stretch * 0.6) * H;
    const back = 0.12 * H;
    const dx = centre[8] - centre[0];
    const dy = centre[9] - centre[1];
    const d = Math.hypot(dx, dy) || 1;
    for (let i = 0; i < SAMPLES; i++) {
      const t = i / (SAMPLES - 1);
      this.xs[i] = centre[0] + (dx / d) * (t * (length + back) - back);
      this.ys[i] = centre[1] + (dy / d) * (t * (length + back) - back);
    }
    this.emit(pad, (t) => smoothstep(-0.05, 0.3, t) * lerp(lerp(0.2, 0.66, flat), 0.01, Math.pow(t, 0.6)) * H * grown * Math.min(1, field.stretch * 2));
  }

  private sample(p: Float32Array, kinks: Float32Array, rough: number) {
    for (let i = 0; i < POINTS - 1; i++) {
      const a = Math.max(0, i - 1) * 2;
      const b = i * 2;
      const c = b + 2;
      const d = Math.min(POINTS - 1, i + 2) * 2;
      for (let k = 0; k < SUB + (i === POINTS - 2 ? 1 : 0); k++) {
        const t = k / SUB;
        const t2 = t * t;
        const t3 = t2 * t;
        const w0 = -0.5 * t3 + t2 - 0.5 * t;
        const w1 = 1.5 * t3 - 2.5 * t2 + 1;
        const w2 = -1.5 * t3 + 2 * t2 + 0.5 * t;
        const w3 = 0.5 * t3 - 0.5 * t2;
        const j = i * SUB + k;
        const pin = Math.sin((j / (SAMPLES - 1)) * Math.PI);
        const r = rough * pin * lerp(kinks[i], kinks[i + 1], t);
        this.xs[j] = p[a] * w0 + p[b] * w1 + p[c] * w2 + p[d] * w3 + r;
        this.ys[j] = p[a + 1] * w0 + p[b + 1] * w1 + p[c + 1] * w2 + p[d + 1] * w3 - r * 0.6;
      }
    }
  }

  /** Shift a hair so both tips sit on the strands as drawn, not as simulated. */
  private pin(a: Float32Array, i: number, b: Float32Array, j: number) {
    const { xs, ys } = this;
    const end = SAMPLES - 1;
    const ax = a[i * 2] - xs[0];
    const ay = a[i * 2 + 1] - ys[0];
    const bx = b[j * 2] - xs[end];
    const by = b[j * 2 + 1] - ys[end];
    for (let k = 0; k <= end; k++) {
      xs[k] += lerp(ax, bx, k / end);
      ys[k] += lerp(ay, by, k / end);
    }
  }

  private relax(passes: number) {
    for (const a of [this.xs, this.ys]) {
      for (let n = 0; n < passes; n++) {
        let before = a[0];
        for (let i = 1; i < SAMPLES - 1; i++) {
          const here = a[i];
          a[i] = here * 0.5 + (before + a[i + 1]) * 0.25;
          before = here;
        }
      }
    }
  }

  private emit(pad: number, radius: (t: number) => number) {
    const { xs, ys } = this;
    for (let i = 0; i < SAMPLES; i++) {
      const a = Math.max(0, i - 1);
      const b = Math.min(SAMPLES - 1, i + 1);
      const tx = xs[b] - xs[a];
      const ty = ys[b] - ys[a];
      const l = Math.hypot(tx, ty) || 1;
      const nx = -ty / l;
      const ny = tx / l;
      const r = radius(i / (SAMPLES - 1));
      const w = r + pad;
      const cx = (tx / l) * w;
      const cy = (ty / l) * w;
      // Extra quad at each end, so the ribbon finishes in a round cap.
      if (i === 0) {
        this.push(xs[i] - cx + nx * w, ys[i] - cy + ny * w, w, r, w);
        this.push(xs[i] - cx + nx * w, ys[i] - cy + ny * w, w, r, w);
        this.push(xs[i] - cx - nx * w, ys[i] - cy - ny * w, -w, r, w);
      }
      this.push(xs[i] + nx * w, ys[i] + ny * w, w, r, 0);
      this.push(xs[i] - nx * w, ys[i] - ny * w, -w, r, 0);
      if (i === SAMPLES - 1) {
        this.push(xs[i] + cx + nx * w, ys[i] + cy + ny * w, w, r, w);
        this.push(xs[i] + cx - nx * w, ys[i] + cy - ny * w, -w, r, w);
        this.push(xs[i] + cx - nx * w, ys[i] + cy - ny * w, -w, r, w);
      }
    }
  }

  private push(x: number, y: number, side: number, radius: number, past: number) {
    const o = this.count * STRIDE;
    this.data[o] = x;
    this.data[o + 1] = y;
    this.data[o + 2] = side;
    this.data[o + 3] = radius;
    this.data[o + 4] = past;
    this.count++;
  }
}
