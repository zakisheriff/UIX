import { createRandom } from "../math/random";
import { clamp, lerp, smoothstep } from "../math/scalar";
import type { StrandField } from "./strands";

interface Growth {
  kind: "wrap" | "ring" | "sprout" | "drip";
  /** Angle round the hand, or position along the cuff for a drip. */
  at: number;
  /** Coat level at which it breaks out. */
  delay: number;
  phase: number;
  period: number;
  length: number;
  bend: number;
  radius: number;
}

/** The hand in button heights, measured from the fingertip. */
const PALM = { x: 0.12, y: 0.6, rx: 0.23, ry: 0.27 };
const CUFF = { left: 0, right: 0.22, y: 0.88 };

/** What the goo does on a glove it has taken over: it crawls, sprouts and drips. */
export class Infection {
  readonly list: Growth[] = [];

  constructor() {
    const random = createRandom(67);
    const add = (kind: Growth["kind"], count: number) => {
      for (let i = 0; i < count; i++) {
        this.list.push({
          kind,
          at: (i + random() * 0.6) / count,
          delay: 0.35 + random() * 0.4,
          phase: random() * Math.PI * 2,
          period: 2.4 + random() * 2.2,
          length: kind === "drip" ? 0.16 + random() * 0.2 : 0.2 + random() * 0.22,
          bend: (random() < 0.5 ? -1 : 1) * (0.25 + random() * 0.45),
          radius: kind === "wrap" || kind === "ring" ? 0.017 + random() * 0.017 : 0.015 + random() * 0.012,
        });
      }
    };
    add("wrap", 9);
    add("ring", 3);
    add("sprout", 10);
    add("drip", 3);
  }

  shape(g: Growth, time: number, H: number, field: StrandField, xs: Float32Array, ys: Float32Array) {
    if (field.released) return null;
    // On the button the body does most of the holding, so this thins out.
    const busy = g.kind === "wrap" ? 1 - 0.8 * field.grab : 1;
    const taken = smoothstep(g.delay, g.delay + 0.25, field.coat) * busy;
    if (taken < 0.02) return null;
    const n = xs.length - 1;
    const put = (i: number, x: number, y: number) => {
      xs[i] = field.tipX + x * H;
      ys[i] = field.tipY + y * H;
    };

    if (g.kind === "wrap") {
      // Chords that slide round the hand, so the goo never sits still.
      const a = g.at * Math.PI * 2 + time * 0.28 * Math.sign(g.bend) + 0.3 * Math.sin(time * 0.9 + g.phase);
      const b = a + 2.3 + 0.5 * Math.sin(time * 0.6 + g.phase * 2);
      const x0 = PALM.x + Math.cos(a) * PALM.rx;
      const y0 = PALM.y + Math.sin(a) * (PALM.ry + 0.08);
      const x1 = PALM.x + Math.cos(b) * PALM.rx;
      const y1 = PALM.y + Math.sin(b) * (PALM.ry + 0.08);
      const sway = g.bend * 0.6;
      const mx = (x0 + x1) / 2 - (y1 - y0) * sway;
      const my = (y0 + y1) / 2 + (x1 - x0) * sway;
      for (let i = 0; i <= n; i++) {
        const u = i / n;
        const v = 1 - u;
        const r = 0.012 * Math.sin(u * 10 - time * 3 + g.phase) * Math.sin(u * Math.PI);
        put(i, v * v * x0 + 2 * u * v * mx + u * u * x1 + r, v * v * y0 + 2 * u * v * my + u * u * y1 + r);
      }
      return (t: number) => {
        const gulp = 0.009 * Math.exp(-Math.pow((t - ((time * 0.5 + g.phase) % 1.4)) / 0.12, 2));
        return (g.radius + gulp) * Math.pow(Math.sin(Math.PI * clamp(t * 0.96 + 0.02, 0, 1)), 0.5) * H * taken;
      };
    }

    if (g.kind === "ring") {
      // Coils that climb the pointing finger.
      const y0 = 0.05 + ((g.at * 0.26 + time * 0.022) % 0.26);
      const fade = smoothstep(0.05, 0.1, y0) * (1 - smoothstep(0.26, 0.31, y0));
      for (let i = 0; i <= n; i++) {
        const u = i / n;
        put(i, lerp(-0.062, 0.066, u), y0 + g.bend * 0.12 * (u - 0.5) + 0.035 * Math.sin(u * Math.PI) + 0.006 * Math.sin(u * 8 + time * 3));
      }
      return (t: number) => g.radius * 0.85 * Math.pow(Math.sin(Math.PI * clamp(t * 0.94 + 0.03, 0, 1)), 0.45) * H * taken * fade;
    }

    const beat = Math.sin((time / g.period) * Math.PI * 2 + g.phase);
    const grown = smoothstep(-0.55, 0.9, beat) * taken;
    if (grown < 0.03) return null;
    const drip = g.kind === "drip";
    const angle = g.at * Math.PI * 2;
    const facing = drip ? Math.PI / 2 : Math.atan2(Math.sin(angle) * PALM.rx, Math.cos(angle) * PALM.ry);
    let x = drip ? lerp(CUFF.left, CUFF.right, g.at) : PALM.x + Math.cos(angle) * PALM.rx * 0.72;
    let y = drip ? CUFF.y - 0.06 : PALM.y + Math.sin(angle) * PALM.ry * 0.78;
    const reach = g.length * grown + 0.08;
    for (let i = 0; i <= n; i++) {
      put(i, x, y);
      const u = i / n;
      const wave = Math.sin(time * 2.1 + g.phase - u * 2.8);
      const turn = drip ? wave * 0.18 * u : (g.bend * 2.4 + wave * 0.9) * u * u;
      x += (Math.cos(facing + turn) * reach) / n;
      y += (Math.sin(facing + turn) * reach) / n;
    }
    return (t: number) => {
      const foot = 0.05 * Math.exp(-(t * reach) / 0.07);
      const bulb = drip ? 0.018 * Math.exp(-Math.pow((1 - t) / 0.16, 2)) : 0;
      return (foot + g.radius * lerp(1, 0.3, t) + bulb) * smoothstep(0, 0.12, t + 0.02) * H * smoothstep(0, 0.25, grown);
    };
  }
}
