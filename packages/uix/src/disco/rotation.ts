/** Column-major mat3 taking scene space to ball space: a fixed tilt, then spin about its pole. */
export function ballMatrix(out: Float32Array, spin: number, tiltX: number, tiltZ: number) {
  const cs = Math.cos(spin);
  const ss = Math.sin(spin);
  const cx = Math.cos(tiltX);
  const sx = Math.sin(tiltX);
  const cz = Math.cos(tiltZ);
  const sz = Math.sin(tiltZ);
  // rows of X(tiltX) * Z(tiltZ)
  const a = [cz, -sz, 0, cx * sz, cx * cz, -sx, sx * sz, sx * cz, cx];
  for (let col = 0; col < 3; col++) {
    const x = a[col];
    const y = a[3 + col];
    const z = a[6 + col];
    out[col * 3] = cs * x - ss * z;
    out[col * 3 + 1] = y;
    out[col * 3 + 2] = ss * x + cs * z;
  }
  return out;
}
