import type { Pill } from "../math/pill";
import { createRandom } from "../math/random";
import { clamp, lerp, smoothstep } from "../math/scalar";

interface Tendril {
  kind: "feeler" | "drip" | "arch";
  /** Home position as a fraction of the perimeter. */
  home: number;
  drift: number;
  phase: number;
  period: number;
  /** Reach in button heights. */
  length: number;
  curl: number;
  radius: number;
  /** Arch only: distance between its feet, in button heights. */
  gap: number;
}

/** Limbs the goo grows by itself. They creep out, feel around and sink back in. */
export class Tendrils {
  readonly list: Tendril[] = [];

  constructor() {
    const random = createRandom(29);
    const add = (kind: Tendril["kind"], count: number) => {
      for (let i = 0; i < count; i++) {
        this.list.push({
          kind,
          home: (i + random() * 0.7) / count,
          drift: (random() - 0.5) * 0.05,
          phase: random() * Math.PI * 2,
          period: 3.6 + random() * 3.4,
          length: kind === "drip" ? 0.35 + random() * 0.4 : 0.34 + random() * 0.5,
          curl: (1.2 + random() * 1.5) * (random() < 0.5 ? -1 : 1),
          radius: kind === "arch" ? 0.016 + random() * 0.01 : 0.02 + random() * 0.022,
          gap: 0.4 + random() * 0.45,
        });
      }
    };
    add("feeler", 11);
    add("drip", 4);
    add("arch", 5);
  }

  /**
   * Fills xs and ys with the limb's centre line and returns its radius profile,
   * or null while it is fully inside the body. `room` is the free space in px
   * beside the pill, which limbs on the ends must not outgrow.
   */
  shape(t: Tendril, time: number, pill: Pill, calm: number, room: number, xs: Float32Array, ys: Float32Array) {
    const H = pill.radius * 2;
    const beat = Math.sin((time / t.period) * Math.PI * 2 + t.phase);
    // Quick to lunge, slow to let go.
    const grown = smoothstep(-0.25, 0.95, beat + 0.18 * Math.sin(time * 2.3 + t.phase * 3)) * calm;
    if (grown < 0.02) return null;
    const n = xs.length - 1;
    const ready = smoothstep(0.02, 0.22, grown);
    const inset = 0.1 * H;

    if (t.kind === "arch") {
      const mid = (t.home + t.drift * Math.sin(time * 0.3 + t.phase)) * pill.length;
      const a = pill.at(mid - (t.gap * H) / 2);
      const b = pill.at(mid + (t.gap * H) / 2);
      const m = pill.at(mid);
      const rise = t.length * 0.62 * H * grown;
      const sway = Math.sin(time * 1.4 + t.phase) * 0.12 * H;
      const px = m.x + m.nx * rise * 2 - m.ny * sway;
      const py = m.y + m.ny * rise * 2 + m.nx * sway;
      for (let i = 0; i <= n; i++) {
        const u = i / n;
        const v = 1 - u;
        xs[i] = v * v * (a.x - a.nx * inset) + 2 * u * v * px + u * u * (b.x - b.nx * inset);
        ys[i] = v * v * (a.y - a.ny * inset) + 2 * u * v * py + u * u * (b.y - b.ny * inset);
      }
      return (u: number) => {
        const foot = Math.min(u, 1 - u);
        return (t.radius + 0.07 * Math.exp(-foot / 0.1)) * H * ready;
      };
    }

    // Drips live on the underside, feelers anywhere.
    const along =
      t.kind === "drip"
        ? 2 * pill.half + Math.PI * pill.radius + (0.08 + t.home * 0.84) * 2 * pill.half
        : (t.home + t.drift * Math.sin(time * 0.37 + t.phase)) * pill.length;
    const root = pill.at(along);
    const fit = Math.max(0, room - 0.12 * H) / Math.max(Math.abs(root.nx), 0.25);
    const reach = Math.min(t.length * grown * H, fit) + inset;
    const step = reach / n;
    let x = root.x - root.nx * inset;
    let y = root.y - root.ny * inset;
    const facing = Math.atan2(root.ny, root.nx);
    for (let i = 0; i <= n; i++) {
      xs[i] = x;
      ys[i] = y;
      const u = i / n;
      const wave = Math.sin(time * 1.5 + t.phase - u * 2.6);
      const bend = t.kind === "drip" ? wave * 0.22 * u : (t.curl * 0.55 + t.curl * 0.75 * wave) * u * u;
      x += Math.cos(facing + bend) * step;
      y += Math.sin(facing + bend) * step;
    }
    return (u: number) => {
      const out = (u * reach) / H;
      const foot = 0.15 * Math.exp(-out / 0.13);
      const taper = t.radius * lerp(1, 0.28, clamp(u, 0, 1));
      const bulb = t.kind === "drip" ? 0.03 * Math.exp(-Math.pow((1 - u) / 0.14, 2)) : 0;
      return (foot + taper + bulb) * H * ready;
    };
  }
}
