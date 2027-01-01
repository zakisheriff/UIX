import { clamp } from "../math/scalar";

interface Jelly {
  value: number;
  velocity: number;
}

const STEP = 1 / 240;

function spring(s: Jelly, target: number, stiffness: number, damping: number) {
  s.velocity += (stiffness * (target - s.value) - damping * s.velocity) * STEP;
  s.value += s.velocity * STEP;
}

/** Resistance that grows the further you pull, like an iOS overscroll. */
const rubber = (d: number, limit: number) => (d * limit) / (Math.abs(d) + limit);

/** How the body gives under a finger: swell, squash, lean, and a ripple from the touch. */
export class Press {
  /** Swell. 1 when held down, overshoots on both ends. */
  readonly depth: Jelly = { value: 0, velocity: 0 };
  /** Wider and flatter when positive, taller and narrower when negative. */
  readonly squash: Jelly = { value: 0, velocity: 0 };
  readonly leanX: Jelly = { value: 0, velocity: 0 };
  readonly leanY: Jelly = { value: 0, velocity: 0 };
  /** Touch point relative to the pill centre, px. */
  x = 0;
  y = 0;
  down = false;
  /** Seconds since the last ripple started. */
  age = 10;
  strength = 0;
  private dragX = 0;
  private dragY = 0;
  private clock = 0;

  start(x: number, y: number) {
    this.down = true;
    this.x = x;
    this.y = y;
    this.dragX = this.dragY = 0;
    this.age = 0;
    this.strength = 1;
    this.squash.velocity += 2.6;
  }

  drag(dx: number, dy: number) {
    this.dragX = dx;
    this.dragY = dy;
  }

  end() {
    if (!this.down) return;
    this.down = false;
    this.dragX = this.dragY = 0;
    this.age = 0;
    this.strength = 0.75;
    this.squash.velocity -= 3.4;
  }

  update(dt: number, H: number, calm: boolean) {
    this.age += dt;
    this.clock = Math.min(this.clock + dt, STEP * 14);
    const limit = H * 0.34;
    const tx = this.down && !calm ? rubber(this.dragX * 0.35, limit) : 0;
    const ty = this.down && !calm ? rubber(this.dragY * 0.35, limit) : 0;
    const pulled = clamp((Math.abs(tx) - Math.abs(ty)) / H, -0.3, 0.3) * 0.35;
    while (this.clock >= STEP) {
      this.clock -= STEP;
      spring(this.depth, this.down ? 1 : 0, 420, calm ? 41 : 15);
      if (calm) continue;
      spring(this.squash, pulled, 300, 8.5);
      spring(this.leanX, tx, 260, 13);
      spring(this.leanY, ty, 260, 13);
    }
  }

  get moving() {
    const still = (s: Jelly, scale: number) => Math.abs(s.value) < 0.002 * scale && Math.abs(s.velocity) < 0.02 * scale;
    return (
      this.down ||
      this.age < 1.6 ||
      !(still(this.depth, 1) && still(this.squash, 1) && still(this.leanX, 60) && still(this.leanY, 60))
    );
  }
}
