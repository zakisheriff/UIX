import { Pill } from "../math/pill";
import { createRandom } from "../math/random";
import { approach, clamp, lerp, smoothstep } from "../math/scalar";
import { GRIP_ABOVE, GRIP_BELOW, HAND } from "./hand";

export const POINTS = 14;
const STEP = 1 / 120;
const ITERATIONS = 7;

export interface Strand {
  kind: "main" | "hair";
  /** Interleaved x, y positions, body end first. */
  p: Float32Array;
  prev: Float32Array;
  /** Where each point was last drawn, after smoothing. */
  drawn: Float32Array;
  rest: number;
  /** Anchor position along the pill edge, -1 to 1 around the pull. */
  offset: number;
  slack: number;
  delay: number;
  radius: number;
  root: number;
  bundle: number;
  grip: number;
  from: [number, number];
  to: [number, number];
  kinks: Float32Array;
}

const MAIN_OFFSETS = [-1, -0.74, -0.42, -0.14, 0.1, 0.34, 0.66, 0.84, 1];
const MAIN_BUNDLES = [0, 0, 0, 1, 1, 1, 2, 2, 2];
const MAIN_GRIPS = [1, 1, 0, 0, 2, 2, 4, 5, 5];
const MAIN_RADII = [0.02, 0.011, 0.015, 0.014, 0.017, 0.012, 0.011, 0.016, 0.013];
const HAIRS = 15;

/** Verlet ropes pinned between the pill and the glove. Sizes are in button heights. */
export class StrandField {
  readonly strands: Strand[] = [];
  /** 0 = resting pill, 1 = holding the glove. */
  attach = 0;
  /** Goo covering the glove, 0 to 1. */
  coat = 0;
  /** How firmly the body holds a glove that rests on it, 0 to 1. */
  grab = 0;
  /** Fingertip relative to the pill centre, px. */
  tipX = 0;
  tipY = 0;
  /** Distance from pill to glove in button heights. */
  stretch = 0;
  anchor = 0;
  energy = 0;
  /** True while no glove is being held. */
  released = false;
  private clock = 0;
  private mains: Strand[];

  constructor() {
    const random = createRandom(11);
    MAIN_OFFSETS.forEach((offset, i) => {
      const central = 1 - Math.abs(offset);
      this.strands.push({
        ...this.blank(random),
        kind: "main",
        offset,
        slack: 1.015 + random() * 0.05,
        delay: random() * 0.3,
        radius: MAIN_RADII[i],
        root: 0.1 + central * 0.13,
        bundle: MAIN_BUNDLES[i],
        grip: MAIN_GRIPS[i],
      });
    });
    this.mains = this.strands.slice();
    for (let i = 0; i < HAIRS; i++) {
      const a = Math.floor(random() * this.mains.length);
      const b = clamp(a + Math.round((random() - 0.5) * 5), 0, this.mains.length - 1);
      this.strands.push({
        ...this.blank(random),
        kind: "hair",
        slack: 1.02 + random() * random() * 0.3,
        radius: 0.0035 + random() * 0.004,
        from: [a, 1 + Math.floor(random() * 5)],
        to: [b, 7 + Math.floor(random() * 6)],
      });
    }
  }

  private blank(random: () => number): Strand {
    return {
      kind: "main",
      p: new Float32Array(POINTS * 2),
      prev: new Float32Array(POINTS * 2),
      drawn: new Float32Array(POINTS * 2),
      rest: 0,
      offset: 0,
      slack: 1,
      delay: 0,
      radius: 0,
      root: 0,
      bundle: 0,
      grip: 0,
      from: [0, 0],
      to: [0, 0],
      kinks: Float32Array.from({ length: POINTS }, () => (random() - 0.5) * 2),
    };
  }

  /** Advance the simulation. `x, y` is the fingertip relative to the pill centre, in px. */
  update(dt: number, pill: Pill, x: number, y: number, held: boolean) {
    this.released = !held;
    const H = pill.radius * 2;
    const unit = H / HAND.unitsPerHeight;
    // The strands reach for the middle of the glove, not its fingertip.
    const cx = x + 90 * unit;
    const cy = y + 330 * unit;

    const target = pill.nearest(cx, cy);
    const gap = pill.delta(this.anchor, target);
    const fresh = this.attach < 0.02;
    if (fresh || Math.abs(gap) > pill.length * 0.34) this.anchor = target;
    else this.anchor += gap * approach(11, dt);

    this.attach = clamp(this.attach + dt * (held ? 2.6 : -3.4), 0, 1);
    const reach = Math.max(0, pill.distance(cx, cy)) / H;
    this.stretch = lerp(this.stretch, held ? reach : 0, approach(held ? 30 : 9, dt));

    const touching = held && pill.distance(x, y) < 0.05 * H;
    if (held) {
      this.tipX = x;
      this.tipY = y;
    }
    this.grab = clamp(this.grab + dt * (touching ? 1.7 : -3.2), 0, 1);

    // Touching the body soaks the glove at once. Pulled away, goo only creeps up
    // the strands, and what is already there stays.
    const soaked = reach < 0.12 || touching;
    const wants = held ? Math.max(this.coat, soaked ? 1 : smoothstep(0.12, 0.55, reach)) : 0;
    this.coat += (wants - this.coat) * approach(!held ? 5.5 : soaked ? 4.5 : 1.15, dt);

    this.clock = Math.min(this.clock + dt, STEP * 6);
    while (this.clock >= STEP) {
      this.clock -= STEP;
      this.step(pill, H, unit, x, y, fresh);
    }
  }

  private step(pill: Pill, H: number, unit: number, x: number, y: number, fresh: boolean) {
    const side = smoothstep(-0.25 * H, 0.35 * H, y + 330 * unit);
    let energy = 0;

    for (const s of this.strands) {
      let ax: number, ay: number, bx: number, by: number;
      if (s.kind === "main") {
        const spread = 1.02 * H * lerp(0.62, 1, smoothstep(0.1, 1.1, this.stretch));
        const at = pill.at(this.anchor + s.offset * spread);
        ax = at.x - at.nx * H * 0.16;
        ay = at.y - at.ny * H * 0.16;
        const above = GRIP_ABOVE[s.grip];
        const below = GRIP_BELOW[s.grip];
        const gx = x + (lerp(below[0], above[0], side) - HAND.hotspot[0]) * unit;
        const gy = y + (lerp(below[1], above[1], side) - HAND.hotspot[1]) * unit;
        const t = smoothstep(s.delay, s.delay + 0.7, this.attach);
        bx = lerp(ax, gx, t);
        by = lerp(ay, gy, t);
      } else {
        const a = this.mains[s.from[0]].p;
        const b = this.mains[s.to[0]].p;
        ax = a[s.from[1] * 2];
        ay = a[s.from[1] * 2 + 1];
        bx = b[s.to[1] * 2];
        by = b[s.to[1] * 2 + 1];
      }
      if (fresh) this.reset(s, ax, ay, bx, by);
      energy += this.integrate(s, H, ax, ay, bx, by);
    }

    this.gather();
    this.energy = energy / (this.strands.length * POINTS * H);
  }

  private reset(s: Strand, ax: number, ay: number, bx: number, by: number) {
    for (let i = 0; i < POINTS; i++) {
      const t = i / (POINTS - 1);
      s.p[i * 2] = s.prev[i * 2] = lerp(ax, bx, t);
      s.p[i * 2 + 1] = s.prev[i * 2 + 1] = lerp(ay, by, t);
    }
    s.rest = Math.hypot(bx - ax, by - ay) / (POINTS - 1);
  }

  private integrate(s: Strand, H: number, ax: number, ay: number, bx: number, by: number) {
    const { p, prev } = s;
    const last = POINTS - 1;
    const wanted = (Math.hypot(bx - ax, by - ay) * s.slack) / last;
    // Stretches at once, but takes a moment to reel the slack back in.
    s.rest = wanted > s.rest ? wanted : lerp(s.rest, wanted, approach(this.released ? 45 : s.kind === "hair" ? 4 : 9, STEP));

    const gravity = H * (s.kind === "hair" ? 2.5 : 9) * STEP * STEP;
    const drag = s.kind === "hair" ? 0.95 : 0.93;
    let energy = 0;
    for (let i = 1; i < last; i++) {
      const ix = i * 2;
      const vx = (p[ix] - prev[ix]) * drag;
      const vy = (p[ix + 1] - prev[ix + 1]) * drag;
      prev[ix] = p[ix];
      prev[ix + 1] = p[ix + 1];
      p[ix] += vx;
      p[ix + 1] += vy + gravity;
      energy += Math.abs(vx) + Math.abs(vy);
    }
    for (let k = 0; k < ITERATIONS; k++) {
      p[0] = ax;
      p[1] = ay;
      p[last * 2] = bx;
      p[last * 2 + 1] = by;
      for (let i = 0; i < last; i++) {
        const a = i * 2;
        const b = a + 2;
        const dx = p[b] - p[a];
        const dy = p[b + 1] - p[a + 1];
        const d = Math.hypot(dx, dy) || 1e-4;
        const f = ((d - s.rest) / d) * 0.5;
        p[a] += dx * f;
        p[a + 1] += dy * f;
        p[b] -= dx * f;
        p[b + 1] -= dy * f;
      }
    }
    p[0] = ax;
    p[1] = ay;
    p[last * 2] = bx;
    p[last * 2 + 1] = by;
    return energy;
  }

  /** Surface tension: neighbours in a bundle merge part way down, making Y joints. */
  private gather() {
    for (let bundle = 0; bundle < 3; bundle++) {
      const group = this.mains.filter((s) => s.bundle === bundle);
      for (let i = 4; i < POINTS - 1; i++) {
        let mx = 0;
        let my = 0;
        for (const s of group) {
          mx += s.p[i * 2] / group.length;
          my += s.p[i * 2 + 1] / group.length;
        }
        const t = i / (POINTS - 1);
        const pull = 0.005 * smoothstep(0.25, 0.6, t) * smoothstep(1, 0.75, t);
        for (const s of group) {
          s.p[i * 2] += (mx - s.p[i * 2]) * pull;
          s.p[i * 2 + 1] += (my - s.p[i * 2 + 1]) * pull;
        }
      }
    }
  }
}
