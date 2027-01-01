const COMMON = `#version 300 es
precision highp float;
uniform vec2 uSize;      // px
uniform float uScale;    // px per scene unit
uniform float uBall;     // ball x, scene units
uniform float uNight;    // 0 day, 1 night
uniform float uTime;
uniform mat3 uSpin;      // scene to ball space
out vec4 o;

const float R = 122.5;
const float G = 135.0;
const float T = 172.0;
const float ROW = 0.1122;   // tile height in radians (28 rows)
const float TAU = 6.2831853;

float hash(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}
vec2 hash2(vec2 p) { return vec2(hash(p), hash(p + 19.19)); }
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x),
             mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
}
/** Fully saturated hue wheel. */
vec3 hue(float h) { return clamp(abs(fract(h + vec3(1.0, 2.0 / 3.0, 1.0 / 3.0)) * 6.0 - 3.0) - 1.0, 0.0, 1.0); }
float fbm(vec2 p) {
  float v = 0.0, a = 0.5;
  for (int i = 0; i < 4; i++) { v += a * noise(p); p = mat2(1.6, 1.2, -1.2, 1.6) * p; a *= 0.5; }
  return v;
}
`;

/** One flat mirror on the ball. */
const TILE = `
struct Tile { vec3 n; vec3 e; vec3 s; vec2 uv; vec2 size; vec2 id; };

Tile tileAt(vec3 n) {
  vec3 b = uSpin * n;
  float lat = asin(clamp(b.y, -0.9999, 0.9999));
  float row = floor(lat / ROW);
  float latC = (row + 0.5) * ROW;
  float cols = max(4.0, floor(TAU * cos(latC) / ROW));
  float shift = hash(vec2(row, 3.7));
  float lon = atan(b.x, b.z) / TAU + 0.5;
  float c = fract(lon + shift / cols) * cols;
  float col = floor(c);
  float lonC = ((col + 0.5 - shift) / cols - 0.5) * TAU;
  Tile t;
  vec3 nb = vec3(sin(lonC) * cos(latC), sin(latC), cos(lonC) * cos(latC));
  vec3 eb = vec3(cos(lonC), 0.0, -sin(lonC));
  mat3 back = transpose(uSpin);
  t.n = back * nb;
  t.e = back * eb;
  t.s = back * cross(nb, eb);
  t.uv = vec2(fract(c) - 0.5, fract(lat / ROW) - 0.5);
  t.size = vec2(TAU * cos(latC) / cols, ROW);
  t.id = vec2(row, col);
  return t;
}
`;

const WALL = `
float groove(vec2 p) {
  return length(vec2(max(abs(p.x) - T, 0.0), p.y)) - G;
}

/**
 * Light leaving the ball. For a wall point, find the mirror whose reflection
 * could reach it, then walk back along that mirror's beam and test whether we
 * land on its face. Stretching, fanning and blur all fall out of the geometry.
 */
/** x: brightness, y: a random number that stays with the mirror, for its colour. */
vec2 spots(vec2 p, vec3 L, float sharp) {
  vec3 w = vec3(p - vec2(uBall, 0.0), -R * 0.92);
  vec3 h = vec3(0.0);
  vec3 n = vec3(0.0);
  for (int i = 0; i < 4; i++) {
    n = normalize(L + normalize(w - h) + 1e-4);
    h = n * R;
  }
  if (dot(n, L) < 0.02) return vec2(0.0);
  Tile t = tileAt(n);
  vec2 j = (hash2(t.id + 5.0) - 0.5) * 0.030;
  vec3 m = normalize(t.n + t.e * j.x + t.s * j.y);
  vec3 r = reflect(-L, m);
  if (r.z > -0.03) return vec2(0.0);
  vec3 q = w - t.n * R;
  float d = dot(q, m) / dot(r, m);
  if (d < 0.0) return vec2(0.0);
  vec3 f = q - r * d;
  vec2 u = vec2(dot(f, t.e), dot(f, t.s)) / (t.size * R * 0.5 * (1.05 + d / R * 0.27));
  float soft = (0.06 + d / R * 0.050) * sharp;
  vec2 k = 1.0 - smoothstep(vec2(0.90 - soft), vec2(0.90 + soft), abs(u));
  float life = hash(t.id + 1.3);
  float strength = smoothstep(0.04, 0.22, life) * mix(0.45, 1.0, hash(t.id + 8.1));
  strength *= 1.0 / (1.0 + pow(d / R / 6.0, 2.0));
  strength *= mix(0.35, 1.0, smoothstep(0.12, 0.55, dot(m, L)));
  return vec2(k.x * k.y * strength * smoothstep(0.03, 0.14, -r.z), hash(t.id + 4.4));
}
`;

export const SCENE_FRAGMENT = `${COMMON}${TILE}${WALL}
vec3 dayWall(vec2 p) {
  // Painted plaster, brightest at the top.
  vec3 wall = mix(vec3(0.925, 0.900, 0.845), vec3(0.862, 0.842, 0.790), smoothstep(-340.0, 360.0, p.y * 0.8 + abs(p.x) * 0.45));
  float a = fbm(p * 0.045);
  float b = fbm(p * 0.045 + vec2(0.07, 0.09));
  float fine = noise(p * 0.42) - 0.5;
  wall += (a - b) * 0.075 + fine * 0.010 + (fbm(p * 0.011 + 4.0) - 0.5) * 0.030;

  float g = groove(p);
  float edge = 1.0 / uScale;
  float inside = 1.0 - smoothstep(-edge, edge, g);

  // The key light sits up and to the left.
  vec3 floorC = wall * vec3(0.930, 0.932, 0.925);
  float lip = groove(p - vec2(34.0, 54.0));
  float reachIn = smoothstep(0.0, 70.0, -g);
  float shade = smoothstep(-16.0 - 10.0 * reachIn, 12.0, lip);
  vec3 dark = mix(vec3(0.43, 0.425, 0.41), vec3(0.345, 0.360, 0.362), smoothstep(0.0, 30.0, -g));
  floorC = mix(floorC, dark, shade * 0.97);

  // Rounded far wall of the groove catches the light.
  vec2 gn = vec2(p.x - clamp(p.x, -T, T), p.y);
  gn /= max(length(gn), 1e-3);
  float facing = smoothstep(0.1, 0.9, dot(gn, normalize(vec2(0.55, 0.83))));
  float bevel = smoothstep(-21.0, -17.0, g);
  float seam = smoothstep(-27.0, -20.0, g) * (1.0 - smoothstep(-20.0, -15.0, g));
  floorC = mix(floorC, wall * vec3(1.015, 1.0, 0.985), bevel * facing * (1.0 - shade));
  floorC *= 1.0 - 0.10 * seam * facing;
  floorC += 0.035 * smoothstep(-7.0, -2.0, g) * facing;

  // A thin bright edge just outside, and a soft roll over the top edge.
  wall += 0.030 * smoothstep(7.0, 1.0, g) * facing;
  wall *= 1.0 - 0.10 * smoothstep(8.0, 0.0, g) * smoothstep(0.1, 0.9, -gn.y);

  vec3 c = mix(wall, floorC, inside);

  // Shadow thrown by the ball, softer the further it falls.
  vec2 q = p - vec2(uBall, 0.0);
  vec2 dir = normalize(vec2(1.0, 1.06));
  float along = clamp(dot(q, dir), 0.0, 136.0);
  float blur = 9.0 + along * 0.36;
  float body = length(q - dir * along) - (R - along * 0.17);
  float fallen = 1.0 - smoothstep(-blur, blur, body);
  c = mix(c, c * vec3(0.440, 0.458, 0.480), fallen * mix(1.0, 0.72, along / 136.0));

  // Sunlight split by the mirrors: prism colours that fan round the ball.
  float fan = atan(q.y, q.x) / TAU;
  vec2 s = spots(p, normalize(vec3(-0.50, -0.56, 0.66)), 1.3);
  vec2 s2 = spots(p, normalize(vec3(0.62, -0.30, 0.66)), 1.3);
  vec3 k1 = mix(vec3(1.0), hue(fan * 1.0 + s.y * 0.38 + uTime * 0.05), 0.86);
  vec3 k2 = mix(vec3(1.0), hue(fan * 1.0 + s2.y * 0.38 + 0.45 + uTime * 0.05), 0.86);
  c = mix(c, c * k1 * 0.72 + k1 * 0.30, s.x * 0.92);
  c = mix(c, c * k2 * 0.72 + k2 * 0.30, s2.x * 0.66);
  return c;
}

vec3 nightWall(vec2 p) {
  float fall = length(p * vec2(0.85, 1.0)) / 560.0;
  vec3 c = mix(vec3(0.112, 0.088, 0.208), vec3(0.048, 0.034, 0.134), smoothstep(0.1, 1.05, fall));
  c += (fbm(p * 0.045) - fbm(p * 0.045 + vec2(0.07, 0.09))) * 0.035;
  float g = groove(p);
  float inside = 1.0 - smoothstep(-5.0, 2.0, g);
  float lip = smoothstep(-34.0, 14.0, groove(p - vec2(30.0, 46.0)));
  c *= 1.0 - inside * mix(0.12, 0.40, lip);
  vec2 q = p - vec2(uBall, 0.0);
  c *= 1.0 - 0.45 * (1.0 - smoothstep(-20.0, 46.0, length(q - vec2(12.0, 22.0)) - R));

  // Coloured haze from the lamps, strongest near the ball.
  float haze = exp(-pow(max(length(q) - R, 0.0) / 210.0, 1.3));
  vec2 to = q / max(length(q), 1.0);
  c += vec3(0.46, 0.03, 0.30) * haze * smoothstep(-0.3, 1.0, dot(to, normalize(vec2(-1.0, -0.1)))) * 0.62;
  c += vec3(0.03, 0.18, 0.60) * haze * smoothstep(-0.3, 1.0, dot(to, normalize(vec2(0.8, 0.6)))) * 0.62;
  c += vec3(0.42, 0.20, 0.03) * haze * smoothstep(0.0, 1.0, dot(to, normalize(vec2(0.35, -1.0)))) * 0.42;

  vec2 pink = spots(p, normalize(vec3(-0.766, -0.400, 0.50)), 1.0);
  vec2 blue = spots(p, normalize(vec3(0.690, 0.430, 0.58)), 1.0);
  vec2 gold = spots(p, normalize(vec3(0.400, -0.700, 0.60)), 1.0);
  vec3 warm = gold.y < 0.45 ? vec3(1.00, 0.76, 0.16) : gold.y < 0.75 ? vec3(0.20, 1.00, 0.56) : vec3(1.00, 0.95, 0.86);
  vec3 cool = blue.y < 0.50 ? vec3(0.16, 0.42, 1.00) : blue.y < 0.82 ? vec3(0.05, 0.90, 1.00) : vec3(0.52, 0.26, 1.00);
  vec3 hot = pink.y < 0.62 ? vec3(1.00, 0.14, 0.66) : pink.y < 0.84 ? vec3(1.00, 0.36, 0.14) : vec3(0.78, 0.20, 1.00);
  c = mix(c, warm, gold.x * 0.90);
  c = mix(c, cool, blue.x * 0.94);
  c = mix(c, hot, pink.x * 0.94);
  return c;
}

/** The room a tile sees by day: cream wall behind, dark horizon, bright windows ahead. */
vec3 room(vec3 r, float ahead, float pick) {
  vec3 wall = mix(vec3(0.60, 0.585, 0.55), vec3(0.79, 0.775, 0.735), pick);
  vec2 d = r.xy;
  float len = length(d);
  vec3 dim = mix(vec3(0.52, 0.50, 0.50), vec3(0.13, 0.108, 0.095), smoothstep(0.52, 0.96, len + (noise(d * 3.0) - 0.5) * 0.5));
  dim = mix(dim, vec3(0.44, 0.43, 0.56), smoothstep(0.55, 0.75, noise(d * 4.0 + 9.0)) * 0.75);
  dim = mix(dim, vec3(0.38, 0.35, 0.25), smoothstep(0.66, 0.8, noise(d * 5.0 + 31.0)) * 0.6);
  dim *= 0.66 + 0.68 * noise(d * 9.0 + 2.0);
  float w = noise(d * vec2(3.4, 3.0) + vec2(11.4, 4.2));
  float window = smoothstep(0.60, 0.655, w) * (1.0 - smoothstep(0.72, 0.92, len));
  vec3 glass = mix(vec3(0.70, 0.95, 0.94), vec3(1.0, 1.0, 0.985), smoothstep(0.35, 0.60, noise(d * 6.0 + 17.0)));
  dim = mix(dim, glass, window);
  return mix(wall, dim, smoothstep(-0.03, 0.0, ahead));
}

vec3 dayBall(vec3 n, Tile t, float grout) {
  vec2 j = (hash2(t.id) - 0.5) * 0.17;
  vec3 m = normalize(t.n + t.e * j.x + t.s * j.y);
  float flatZ = 2.0 * m.z * m.z - 1.0;
  // Tiles are very slightly bowed, so reflections slide across each face.
  m = normalize(m + (t.e * t.uv.x * t.size.x + t.s * t.uv.y * t.size.y) * 0.34);
  vec3 c = room(reflect(vec3(0.0, 0.0, -1.0), m), flatZ, hash(t.id + 2.0));
  // Dichroic coating: each mirror leans to its own colour as it turns.
  vec3 film = hue(t.n.x * 0.55 - t.n.y * 0.45 + hash(t.id + 7.0) * 0.30 + uTime * 0.07);
  float bright = dot(c, vec3(0.30, 0.59, 0.11));
  c = mix(c, film * (bright * 1.15 + 0.10) + bright * 0.16, mix(0.72, 0.42, smoothstep(0.55, 0.95, length(n.xy))));
  float spark = smoothstep(0.90, 1.0, sin(uTime * 1.7 + hash(t.id + 3.0) * TAU)) * step(0.72, hash(t.id + 9.0));
  c = mix(c, mix(film, vec3(1.0), 0.55), spark * smoothstep(0.2, 0.7, n.z));
  c = mix(c, vec3(0.235, 0.215, 0.195), grout * 0.90);
  c *= mix(0.66, 1.0, smoothstep(0.0, 0.42, n.z));
  return c * (1.0 - 0.10 * smoothstep(0.0, 1.0, n.x * 0.6 + n.y * 0.7));
}

float glint(vec3 m, vec2 h, float tight) {
  vec3 k = vec3(h, sqrt(1.0 - dot(h, h)));
  return smoothstep(tight, tight + 0.0035, dot(m, k));
}
float halo(vec3 n, vec2 h, float wide) {
  vec2 d = n.xy - h;
  return exp(-dot(d, d) / wide);
}
const vec2 PINK = vec2(-0.450, -0.235);
const vec2 WHITE = vec2(0.235, -0.385);
const vec2 BLUE = vec2(0.385, 0.215);

vec3 nightBall(vec3 n, Tile t, float grout) {
  float pick = hash(t.id + 2.0);
  vec2 j = (hash2(t.id) - 0.5) * 0.045;
  vec3 m = normalize(t.n + t.e * j.x + t.s * j.y);
  vec3 c = mix(vec3(0.400, 0.360, 0.345), vec3(0.205, 0.235, 0.290), smoothstep(-0.55, 0.45, n.y + n.x * 0.35));
  c = mix(c, vec3(0.300, 0.170, 0.205), halo(n, vec2(-0.85, 0.20), 0.22) * 0.70);
  c = mix(c, vec3(0.190, 0.235, 0.325), halo(n, vec2(0.70, 0.45), 0.20) * 0.65);
  c *= 0.70 + 0.52 * pick;
  c += vec3(0.25, 0.25, 0.24) * smoothstep(0.935, 0.975, hash(t.id + 6.0)) * (0.5 + t.uv.x);
  c *= mix(1.0, 0.50, smoothstep(0.25, 1.0, n.y)) * mix(0.55, 1.0, smoothstep(0.0, 0.50, n.z));
  // Every mirror picks up one of the lamps, and some flash as they line up.
  float pick = hash(t.id + 7.0);
  float tone = 0.74 - t.n.x * 0.17 - t.n.y * 0.05 + (pick - 0.5) * 0.16 + 0.03 * sin(uTime * 0.6);
  vec3 film = pick > 0.90 ? vec3(1.0, 0.72, 0.18) : mix(hue(tone), vec3(1.0), 0.10);
  float bright = dot(c, vec3(0.30, 0.59, 0.11));
  c = mix(c, film * (bright * 2.3 + 0.07) + bright * 0.10, 0.74);
  float spark = smoothstep(0.84, 1.0, sin(uTime * 2.3 + hash(t.id + 3.0) * TAU)) * step(0.60, hash(t.id + 9.0));
  c = mix(c, mix(film, vec3(1.0), 0.35), spark * smoothstep(0.1, 0.6, n.z));
  c = mix(c, vec3(0.075, 0.062, 0.082), grout * 0.86);

  float face = 1.0 - grout * 0.75;
  c = mix(c, vec3(1.00, 0.60, 0.76), glint(m, PINK, 0.9945) * face);
  c = mix(c, vec3(1.00, 0.985, 0.94), glint(m, WHITE, 0.9930) * face);
  c = mix(c, vec3(0.74, 0.88, 1.00), glint(m, BLUE, 0.9945) * face);
  c += vec3(0.95, 0.22, 0.46) * (0.26 * halo(n, PINK, 0.022) + 0.07 * halo(n, PINK, 0.09));
  c += vec3(1.00, 0.95, 0.84) * (0.30 * halo(n, WHITE, 0.018) + 0.09 * halo(n, WHITE, 0.09));
  c += vec3(0.28, 0.52, 1.00) * (0.26 * halo(n, BLUE, 0.020) + 0.06 * halo(n, BLUE, 0.09));
  return c;
}

void main() {
  vec2 p = (vec2(gl_FragCoord.x, uSize.y - gl_FragCoord.y) - uSize * 0.5) / uScale;
  vec2 b = (p - vec2(uBall, 0.0)) / R;
  float rr = dot(b, b);
  float aa = 1.5 / (R * uScale);
  float cover = 1.0 - smoothstep(1.0 - aa, 1.0 + aa, sqrt(rr));
  vec3 c = vec3(0.0);

  if (cover < 1.0) {
    vec3 day = uNight < 1.0 ? dayWall(p) : vec3(0.0);
    vec3 night = uNight > 0.0 ? nightWall(p) : vec3(0.0);
    c = mix(day, night, uNight);
  }
  if (cover > 0.0) {
    vec3 n = vec3(b, sqrt(max(1.0 - rr, 0.0)));
    n = normalize(n);
    Tile t = tileAt(n);
    // Constant-width grout, antialiased by how much the tile is foreshortened.
    vec2 gap = (0.5 - abs(t.uv)) * t.size * R;
    float squash = max(n.z, 0.25);
    float w = 0.75 / uScale / squash;
    vec2 line = 1.0 - smoothstep(vec2(0.22), vec2(0.40 + w), gap);
    float grout = max(line.x, line.y);
    vec3 day = uNight < 1.0 ? dayBall(n, t, grout) : vec3(0.0);
    vec3 night = uNight > 0.0 ? nightBall(n, t, grout) : vec3(0.0);
    c = mix(c, mix(day, night, uNight), cover);
  }
  // Dither away banding in the dark gradients.
  c += (hash(gl_FragCoord.xy * 0.013) - 0.5) / 255.0;
  o = vec4(c, 1.0);
}`;
