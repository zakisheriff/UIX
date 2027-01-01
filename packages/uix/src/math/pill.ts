export interface PerimeterPoint {
  x: number;
  y: number;
  /** Outward normal. */
  nx: number;
  ny: number;
}

/**
 * Perimeter of a horizontal pill centred on the origin, y pointing down.
 * Distance runs clockwise from the left end of the top edge.
 */
export class Pill {
  readonly length: number;

  constructor(
    readonly half: number,
    readonly radius: number,
  ) {
    this.length = 4 * half + 2 * Math.PI * radius;
  }

  at(distance: number): PerimeterPoint {
    const { half, radius, length } = this;
    const arc = Math.PI * radius;
    const edge = 2 * half;
    let d = ((distance % length) + length) % length;
    if (d < edge) return { x: -half + d, y: -radius, nx: 0, ny: -1 };
    d -= edge;
    if (d < arc) {
      const a = -Math.PI / 2 + d / radius;
      const nx = Math.cos(a);
      const ny = Math.sin(a);
      return { x: half + nx * radius, y: ny * radius, nx, ny };
    }
    d -= arc;
    if (d < edge) return { x: half - d, y: radius, nx: 0, ny: 1 };
    d -= edge;
    const a = Math.PI / 2 + d / radius;
    const nx = Math.cos(a);
    const ny = Math.sin(a);
    return { x: -half + nx * radius, y: ny * radius, nx, ny };
  }

  /** Perimeter distance of the point nearest to (x, y). */
  nearest(x: number, y: number): number {
    const { half, radius } = this;
    const arc = Math.PI * radius;
    const edge = 2 * half;
    if (x > half) return edge + (Math.atan2(y, x - half) + Math.PI / 2) * radius;
    if (x < -half) {
      let a = Math.atan2(y, x + half);
      if (a < 0) a += 2 * Math.PI;
      return 2 * edge + arc + (a - Math.PI / 2) * radius;
    }
    return y < 0 ? x + half : edge + arc + (half - x);
  }

  /** Signed shortest way around the perimeter from a to b. */
  delta(a: number, b: number): number {
    const l = this.length;
    return ((((b - a) % l) + l * 1.5) % l) - l / 2;
  }

  distance(x: number, y: number): number {
    return Math.hypot(Math.max(Math.abs(x) - this.half, 0), y) - this.radius;
  }
}
