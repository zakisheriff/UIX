export interface Spring {
  value: number;
  velocity: number;
}

/** Exact critically damped spring step. Stable for any dt. */
export function stepSpring(s: Spring, target: number, omega: number, dt: number) {
  const x = s.value - target;
  const e = Math.exp(-omega * dt);
  const k = (s.velocity + omega * x) * dt;
  s.value = target + (x + k) * e;
  s.velocity = (s.velocity - omega * k) * e;
}
