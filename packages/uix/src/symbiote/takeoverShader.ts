import { FACE } from "./face";

/**
 * Every pixel gets an arrival time: how far it is from the button, minus a head
 * start along a living web of veins. Whatever has been reached is goo, so veins
 * shoot ahead, branch, and the gaps between them close behind.
 */
export const TAKEOVER_FRAGMENT = `#version 300 es
precision highp float;
uniform sampler2D uFace;
uniform vec2 uSize;
uniform float uScale;
uniform vec2 uOrigin;
uniform vec2 uPill;
uniform float uFar;
uniform float uReach;
uniform float uTime;
uniform vec3 uFaceAt;   // centre, size
uniform vec2 uOpen;     // eyes, mouth
out vec4 o;

const float TAU = 6.2831853;

vec2 hash2(vec2 p) {
  vec3 q = fract(vec3(p.xyx) * vec3(0.1031, 0.1030, 0.0973));
  q += dot(q, q.yzx + 33.33);
  return fract((q.xx + q.yz) * q.zy);
}

/** 0 on the strands between cells, 1 in the middle of a cell. Wraps along x. */
float web(vec2 p, float wrap, float speed) {
  vec2 i = floor(p), f = fract(p);
  float a = 8.0, b = 8.0;
  for (int y = -1; y <= 1; y++)
  for (int x = -1; x <= 1; x++) {
    vec2 g = vec2(x, y);
    vec2 h = hash2(vec2(mod(i.x + g.x, wrap), i.y + g.y));
    vec2 r = g + 0.5 + 0.38 * sin(uTime * speed + TAU * h) - f;
    float d = dot(r, r);
    if (d < a) { b = a; a = d; } else if (d < b) b = d;
  }
  return smoothstep(0.0, 0.62, sqrt(b) - sqrt(a));
}

float arrival(vec2 p) {
  float H = uPill.y * 2.0;
  float d = length(vec2(p.x - clamp(p.x, -uPill.x, uPill.x), p.y)) - uPill.y;
  float a = atan(p.y, p.x) / TAU;
  float L = log(length(p) / H + 0.6);
  float turn = a * TAU;
  a += 0.022 * sin(L * 4.2 + uTime * 0.35) + 0.010 * sin(L * 10.0 - uTime * 0.5);
  L += 0.07 * sin(turn * 3.0 + uTime * 0.3) + 0.035 * sin(turn * 7.0 - L * 3.0);
  float lead = 0.045 * sin(turn * 2.0 + 1.3) + 0.045 * sin(turn * 5.0 + 4.0);
  // A solid heart first, then the veins race off ahead of it.
  float loose = mix(0.25, 1.0, smoothstep(0.0, 0.26, d / uFar));
  return d / uFar + loose * (lead + 0.31 * web(vec2(a * 15.0, L * 1.35), 15.0, 0.55)
                         + 0.13 * web(vec2(a * 38.0 + 3.0, L * 3.4 + 9.0), 38.0, 0.8));
}

float flow(vec2 q) {
  float t = uTime * 0.5;
  q += 0.24 * vec2(sin(q.y * 4.1 + t * 1.9), sin(q.x * 3.7 - t * 1.6));
  q += 0.10 * vec2(sin(q.y * 9.7 - t * 2.3), sin(q.x * 8.9 + t * 2.1));
  return 0.6 * sin(q.x * 4.0 + q.y * 5.4 + t * 1.4) + 0.4 * sin(q.x * 7.0 - q.y * 8.0 - t * 1.8);
}

/** Folds the face shut along the eye line and the mouth line. */
vec2 faceUv(vec2 f) {
  vec2 a = f + vec2(${(FACE.width / 2).toFixed(1)}, ${(FACE.height / 2).toFixed(1)});
  float side = abs(f.x);
  if (a.y < ${FACE.split.toFixed(1)}) {
    float line = ${FACE.eyeLine.toFixed(1)} + 90.0 - side * 0.34;
    a.y = line + (a.y - line) / max(uOpen.x, 0.001);
    if (a.y > ${FACE.split.toFixed(1)}) a.y = -1000.0;
  } else {
    float line = ${FACE.mouthLine.toFixed(1)} - side * 0.16;
    a.y = line + (a.y - line) / max(uOpen.y, 0.001);
    if (a.y < ${FACE.split.toFixed(1)}) a.y = -1000.0;
  }
  return a / vec2(${FACE.width.toFixed(1)}, ${FACE.height.toFixed(1)});
}
vec4 faceAt(vec2 uv, float lod) {
  if (any(lessThan(uv, vec2(0.0))) || any(greaterThan(uv, vec2(1.0)))) return vec4(0.0);
  return textureLod(uFace, uv, lod);
}

void main() {
  vec2 s = vec2(gl_FragCoord.x, uSize.y * uScale - gl_FragCoord.y) / uScale;
  vec2 p = s - uOrigin;
  float T = arrival(p);
  float gap = T - uReach;
  if (gap > 0.14) { o = vec4(0.0); return; }

  const float E = 1.5;
  vec2 g = vec2(arrival(p + vec2(E, 0.0)) - T, arrival(p + vec2(0.0, E)) - T) / E;
  float slope = max(length(g), 0.25 / uFar);
  float d = gap / slope;   // px to the edge of the goo
  float cover = clamp(0.5 - d * uScale, 0.0, 1.0);

  // Soft shadow running ahead of the edge.
  float shade = 0.26 * exp(-max(d, 0.0) / 10.0) * smoothstep(0.035, 0.0, gap);

  float unit = min(uSize.x, uSize.y);
  vec2 q = s / max(unit, 560.0) * 2.1;
  const vec2 X = vec2(0.02, 0.0);
  vec2 fold = vec2(flow(q + X) - flow(q - X), flow(q + X.yx) - flow(q - X.yx)) / 0.04;

  // Thick rounded edge while it moves, raised veins once it has settled.
  float deep = max(-gap, 0.0);
  vec2 tilt = g * (uFar * 0.9 * exp(-deep * 15.0) + min(length(p), 900.0) * 0.20 * smoothstep(0.0, 0.34 * uFar, length(p))) + fold * 0.050;
  tilt /= sqrt(1.0 + 0.55 * dot(tilt, tilt));

  // The face pushes up from underneath.
  vec2 f = (s - uFaceAt.xy) / uFaceAt.z;
  f += 5.0 * vec2(sin(f.y * 0.013 + uTime * 1.1), sin(f.x * 0.011 - uTime * 1.3));
  vec2 uv = faceUv(f);
  float awake = max(uOpen.x, uOpen.y);
  float wide = 0.0;
  if (awake > 0.0) {
    vec2 w = vec2(0.022, 0.0);
    wide = faceAt(uv, 6.0).a;
    vec2 push = vec2(faceAt(uv + w, 6.0).a - faceAt(uv - w, 6.0).a, faceAt(uv + w.yx, 6.0).a - faceAt(uv - w.yx, 6.0).a);
    tilt = mix(tilt, tilt * 0.35, wide) - push * 1.1 * awake;
  }

  vec3 n = normalize(vec3(tilt, 1.0));
  float key = pow(max(dot(n, normalize(vec3(-0.40, -0.62, 0.68))), 0.0), 30.0);
  float fill = pow(max(dot(n, normalize(vec3(0.60, 0.42, 0.68))), 0.0), 16.0);
  float top = smoothstep(0.30, 0.75, -n.y) * smoothstep(0.96, 0.70, -n.y);
  vec3 c = vec3(0.022, 0.021, 0.026);
  c += vec3(0.62, 0.64, 0.72) * key * 0.62;
  c += vec3(0.16, 0.20, 0.36) * fill * 0.55;
  c += vec3(0.20, 0.21, 0.25) * top * 0.45;
  c *= mix(0.25, 1.0, smoothstep(0.0, 5.0, -d));
  vec2 v = s / uSize - 0.5;
  c *= 1.0 - 0.75 * smoothstep(0.25, 0.75, length(v)) * smoothstep(0.1, 0.6, deep);

  if (awake > 0.0) {
    c *= 1.0 - 0.55 * wide;
    vec4 ink = faceAt(uv, max(0.0, -log2(uFaceAt.z * uScale)));
    // Shaded like something wet and rounded, not a flat cut-out.
    float lip = smoothstep(0.35, 1.0, faceAt(uv, 4.5).a);
    c = c * (1.0 - ink.a) + ink.rgb * mix(0.42, 1.0, lip);
  }
  float alpha = max(cover, shade);
  o = vec4(c * cover, alpha);
}`;
