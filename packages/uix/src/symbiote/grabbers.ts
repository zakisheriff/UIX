import type { Pill } from "../math/pill";
import { createRandom } from "../math/random";
import { clamp, lerp, smoothstep } from "../math/scalar";
import { HAND } from "./hand";
import type { StrandField } from "./strands";

interface Grabber {
  angle: number;
  /** How far from the hand it breaks out of the surface, in button heights. */
  from: number;
  /** Where it lands, relative to the fingertip, in button heights. */
  toX: number;
  toY: number;
  delay: number;
  bend: number;
  phase: number;
  speed: number;
  radius: number;
}

/** Strands that leap from the body and hold the glove while it is on the button. */
export class Grabbers {
  readonly list: Grabber[] = [];

  constructor() {
    const random = createRandom(41);
    const count = 14;
    for (let i = 0; i < count; i++) {
      const angle = ((i + random() * 0.6) / count) * Math.PI * 2;
      // Most close over the palm and the cuff, a few go for the finger.
      const finger = i % 5 === 0;
      this.list.push({
        angle,
        from: 0.46 + random() * 0.5,
        // Past the middle, so each one wraps over the hand to the far side.
        toX: finger ? 0.01 - Math.cos(angle) * 0.07 : 0.1 - Math.cos(angle) * (0.15 + random() * 0.09),
        toY: finger ? 0.08 + random() * 0.14 : 0.50 - Math.sin(angle) * (0.18 + random() * 0.14),
        delay: random() * 0.45,
        bend: (random() < 0.5 ? -1 : 1) * (0.16 + random() * 0.26),
        phase: random() * Math.PI * 2,
        speed: 1.1 + random() * 1.3,
        radius: 0.021 + random() * 0.024,
      });
    }
  }

  shape(g: Grabber, time: number, pill: Pill, field: StrandField, xs: Float32Array, ys: Float32Array) {
    const grown = smoothstep(g.delay, g.delay + 0.5, field.grab);
    if (grown < 0.02) return null;
    const H = pill.radius * 2;
    const unit = H / HAND.unitsPerHeight;
    const palmX = field.tipX + 90 * unit;
    const palmY = field.tipY + 390 * unit;
    let x0 = palmX + Math.cos(g.angle) * g.from * H;
    let y0 = palmY + Math.sin(g.angle) * g.from * H;
    // Below the button there is no goo to start from, so those leave its edge.
    if (pill.distance(x0, y0) > -0.16 * H) {
      const edge = pill.at(pill.nearest(x0, y0));
      x0 = edge.x - edge.nx * 0.16 * H;
      y0 = edge.y - edge.ny * 0.16 * H;
    }
    const x1 = field.tipX + g.toX * H;
    const y1 = field.tipY + g.toY * H;
    const dx = x1 - x0;
    const dy = y1 - y0;
    const sway = g.bend + 0.16 * Math.sin(time * g.speed + g.phase);
    const mx = (x0 + x1) / 2 - dy * sway;
    const my = (y0 + y1) / 2 + dx * sway;
    const n = xs.length - 1;
    for (let i = 0; i <= n; i++) {
      const u = (i / n) * grown;
      const v = 1 - u;
      const ripple = 0.014 * H * Math.sin(u * 9 - time * 3.2 + g.phase) * Math.sin(u * Math.PI);
      const l = Math.hypot(dx, dy) || 1;
      xs[i] = v * v * x0 + 2 * u * v * mx + u * u * x1 - (dy / l) * ripple;
      ys[i] = v * v * y0 + 2 * u * v * my + u * u * y1 + (dx / l) * ripple;
    }
    return (t: number) => {
      // Both ends thin out, so it rises from the surface and sinks into the glove.
      const ends = Math.pow(Math.sin(Math.PI * clamp(t * 0.96 + 0.02, 0, 1)), 0.55);
      // A lump of goo travels along each strand towards the hand.
      const gulp = 0.008 * Math.exp(-Math.pow((t - ((time * 0.45 + g.phase) % 1.5)) / 0.13, 2));
      return (lerp(g.radius * 1.15, g.radius * 0.7, t) + gulp) * ends * H * smoothstep(0, 0.3, grown);
    };
  }
}
