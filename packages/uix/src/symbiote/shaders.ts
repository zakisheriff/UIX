/**
 * Strands are drawn as ribbons that add exp(-k * distance) together. Taking
 * -log of the sum gives a smooth union, which is what makes them look like one
 * body of liquid instead of crossing lines.
 */
export const FIELD_VERTEX = `#version 300 es
in vec4 a;
in float aPast;
uniform vec2 uCenter;
uniform vec2 uSize;
out vec3 v;
void main() {
  vec2 p = (a.xy + uCenter) / uSize * 2.0 - 1.0;
  gl_Position = vec4(p.x, -p.y, 0.0, 1.0);
  v = vec3(a.zw, aPast);
}`;

export const FIELD_FRAGMENT = `#version 300 es
precision highp float;
in vec3 v;
uniform float uK;
uniform float uLayer;   // 0 strands, 1 hairs, 2 limbs, 3 strands over the glove
out vec4 o;
void main() {
  float d = length(v.xz) - v.y;
  // Red is summed for the smooth union. Green and alpha keep the nearest limb
  // and hair, so a tight bend never adds to itself.
  float f = exp(-uK * max(d, -7.0 / uK));
  o = uLayer > 2.5 ? vec4(0.0, 0.0, f, 0.0) : uLayer > 1.5 ? vec4(0.0, f, 0.0, 0.0) : uLayer > 0.5 ? vec4(0.0, 0.0, 0.0, f) : vec4(f, 0.0, 0.0, 0.0);
}`;

const SHAPE = `
uniform sampler2D uField;
uniform vec2 uCenter;   // px, css
uniform vec2 uPill;     // half length, radius
uniform float uK;
uniform float uDpr;

uniform float uTime;
uniform vec4 uRipple;   // touch x, y in px, seconds since, strength

/** Height of the ring running out from the last touch, -1 to 1. */
float ripple(vec2 p) {
  float H = uPill.y * 2.0;
  float r = length(p - uRipple.xy) / H;
  float front = uRipple.z * 3.4;
  float ring = exp(-pow((r - front) / 0.34, 2.0));
  return ring * sin((r - front) * 15.0) * uRipple.w * exp(-uRipple.z * 2.3);
}

/** The pill, never quite still: slow swells travel round the edge. */
float pill(vec2 p) {
  float H = uPill.y * 2.0;
  float d = length(vec2(max(abs(p.x) - uPill.x, 0.0), p.y)) - uPill.y;
  if (abs(d) > 0.45 * H) return d;
  vec2 q = p / H;
  float t = uTime;
  float w = 0.50 * sin(q.x * 3.3 + t * 1.25 + 1.6 * sin(q.y * 2.6 + t * 0.7))
          + 0.32 * sin(q.x * 6.1 - t * 1.75 + q.y * 4.3)
          + 0.18 * sin(q.x * 10.3 - q.y * 7.1 + t * 2.5);
  return d - H * (0.030 * w + 0.012 + 0.050 * ripple(p));
}
vec2 strandsAt(ivec2 c) {
  vec4 f = texelFetch(uField, clamp(c, ivec2(0), textureSize(uField, 0) - 1), 0);
  return -log(max(vec2(f.r + f.g, f.a), vec2(1e-6))) / uK;
}
/** Distance to the strands that run over the glove. */
float grabAt(ivec2 c) {
  return -log(max(texelFetch(uField, clamp(c, ivec2(0), textureSize(uField, 0) - 1), 0).b, 1e-6)) / uK;
}
float smoothUnion(float a, float b) {
  float m = min(a, b);
  return m - log(exp(-uK * (a - m)) + exp(-uK * (b - m))) / uK;
}
/** Softer than strand to strand, so goo always leaves the body through a fillet. */
float unite(vec2 strands, float body) {
  float k = uK * 0.44;
  float m = min(strands.x, body);
  float d = m - log(exp(-k * (strands.x - m)) + exp(-k * (body - m))) / k;
  return min(d, strands.y);
}
`;

export const MASK_FRAGMENT = `#version 300 es
precision highp float;
${SHAPE}
uniform vec2 uSize;
uniform vec2 uTarget;
out vec4 o;
void main() {
  vec2 uv = gl_FragCoord.xy / uTarget;
  vec2 p = vec2(uv.x, 1.0 - uv.y) * uSize - uCenter;
  ivec2 c = ivec2(uv * vec2(textureSize(uField, 0)));
  float d = min(unite(strandsAt(c), pill(p)), grabAt(c));
  o = vec4(clamp(0.5 - d * 0.5, 0.0, 1.0));
}`;

export const BLUR_FRAGMENT = `#version 300 es
precision highp float;
uniform sampler2D uTex;
uniform vec2 uStep;
out vec4 o;
void main() {
  vec2 uv = gl_FragCoord.xy / vec2(textureSize(uTex, 0));
  float sum = 0.0;
  float total = 0.0;
  for (int i = -7; i <= 7; i++) {
    float x = float(i) / 7.0;
    float w = exp(-x * x * 3.2);
    sum += texture(uTex, uv + uStep * x).r * w;
    total += w;
  }
  o = vec4(sum / total);
}`;

export const COMPOSE_FRAGMENT = `#version 300 es
precision highp float;
${SHAPE}
uniform vec2 uSize;
uniform sampler2D uShadow;
uniform sampler2D uLabel;
uniform sampler2D uAltLabel;
uniform float uSwap;       // 0 first label, 1 second
uniform sampler2D uHand;
uniform vec2 uBump;       // bump centre relative to the pill
uniform float uStretch;
uniform vec2 uTip;        // fingertip relative to the pill
uniform float uHandOn;
uniform float uCoat;
uniform vec4 uGlove;      // width, height, hotspot x, hotspot y (artwork units)
uniform float uGloveScale;
uniform float uGloveLod;
uniform float uPress;
out vec4 o;

float hash(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x),
             mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
}
float band(float a, float b, float s, float v) {
  return smoothstep(a - s, a + s, v) * (1.0 - smoothstep(b - s, b + s, v));
}
void over(inout vec4 dst, vec3 rgb, float a) {
  dst = vec4(rgb * a, a) + dst * (1.0 - a);
}
/** Label coverage, softened by a radius given in button heights. */
float softLabel(sampler2D label, vec2 uv, float radius) {
  if (radius < 0.002) return textureLod(label, uv, 0.0).a;
  vec2 size = vec2(textureSize(label, 0));
  float gap = radius * size.y * 0.5;
  float lod = max(0.0, log2(gap));
  float sum = 0.0, total = 0.0;
  for (int y = -3; y <= 3; y++)
  for (int x = -3; x <= 3; x++) {
    vec2 k = vec2(x, y);
    float w = exp(-dot(k, k) / 4.5);
    sum += w * textureLod(label, uv + k * gap / size, lod).a;
    total += w;
  }
  return sum / total;
}
float dist(ivec2 c, vec2 p) {
  return unite(strandsAt(c), pill(p));
}

/** Folds of liquid sliding under the skin. */
float flow(vec2 q) {
  float t = uTime * 0.55;
  q += 0.22 * vec2(sin(q.y * 5.1 + t * 1.9), sin(q.x * 4.3 - t * 1.6));
  q += 0.11 * vec2(sin(q.y * 9.7 - t * 2.3), sin(q.x * 8.9 + t * 2.1));
  return 0.6 * sin(q.x * 5.2 + q.y * 7.0 + t * 1.4) + 0.4 * sin(q.x * 9.0 - q.y * 11.0 - t * 1.8);
}

uniform float uNight;

/** Black glass: everything is measured in button heights. */
vec3 shadeGoo(vec2 p, float d, vec2 n, float body) {
  float H = uPill.y * 2.0;
  vec2 q = p / H;
  float L = uPill.x / H;
  float e = -d / H;
  float skin = smoothstep(-0.10, 0.03, body / H);   // 0 in the pill, 1 out on the strands
  vec2 c = vec2(q.x - clamp(q.x, -L, L), q.y);
  float ends = smoothstep(0.02, 0.36, abs(c.x));

  // Body: near black, lifting to grey along the bottom.
  float v = 0.040;
  v = mix(v, 0.066, smoothstep(-0.17, -0.45, q.y));
  v = mix(v, 0.064, smoothstep(0.02, 0.12, q.y));
  v += 0.030 * smoothstep(0.16, 0.40, q.y) + 0.11 * smoothstep(0.38, 0.49, q.y);

  // Long soft reflection above the label, and the dark slab under it.
  float span = 1.0 - smoothstep(L + 0.02, L + 0.20, abs(q.x));
  v += 0.045 * band(-0.145, -0.075, 0.022, q.y) * span;
  v *= 1.0 - 0.7 * band(-0.065, 0.10, 0.025, q.y) * (1.0 - smoothstep(L + 0.06, L + 0.20, abs(q.x)));
  v *= 1.0 - 0.45 * band(-0.26, -0.15, 0.04, q.y);

  // Curved ends pick up a broad grey glow low down and go black up high.
  v = mix(v, 0.020, ends * smoothstep(0.02, -0.22, q.y) * 0.8);
  v += 0.055 * ends * smoothstep(-0.12, 0.12, q.y) * smoothstep(0.34, 0.03, e);

  // Strands and skin: flat black with a faint sheen where they turn up.
  float sheen = 0.030 + 0.050 * smoothstep(0.3, 0.9, -n.y) * smoothstep(0.0, 0.02, e);
  sheen += 0.035 * smoothstep(0.05, 0.16, e) * smoothstep(0.34, 0.14, e);
  v = mix(v, sheen, skin);

  // Oil-slick folds crawl through the body. They thin out behind the label.
  vec2 ex = vec2(0.02, 0.0);
  vec2 tilt = vec2(flow(q + ex) - flow(q - ex), flow(q + ex.yx) - flow(q - ex.yx)) / 0.04;
  tilt = tilt * 0.060 + 1.1 * vec2(ripple(p + vec2(0.03 * H, 0.0)) - ripple(p - vec2(0.03 * H, 0.0)),
                                 ripple(p + vec2(0.0, 0.03 * H)) - ripple(p - vec2(0.0, 0.03 * H)));
  vec3 fold = normalize(vec3(-tilt, 1.0));
  float gloss = pow(max(dot(fold, normalize(vec3(-0.42, -0.62, 0.66))), 0.0), 26.0);
  float back = pow(max(dot(fold, normalize(vec3(0.55, 0.50, 0.67))), 0.0), 20.0);
  float label = 1.0 - 0.72 * smoothstep(0.20, 0.08, abs(q.y)) * smoothstep(L + 0.10, L - 0.05, abs(q.x));
  float inside = smoothstep(0.03, 0.12, e);
  v += (0.50 * gloss + 0.16 * back) * inside * label;

  // White rim light: a hairline along the top that swells and dies round the corners.
  float up = -n.y;
  float turn = smoothstep(1.0, 0.70, up);
  float rim = band(0.013, mix(0.040, 0.066, turn), mix(0.006, 0.014, turn), e);
  float side = q.x < 0.0 ? smoothstep(0.66, 0.90, up) : smoothstep(0.56, 0.86, up);
  rim *= side * (1.0 - 0.45 * turn);
  rim *= exp(-max(body / H, 0.0) * 9.0);
  v = mix(v, 0.95, rim);

  // Key light and its weak partner on the right.
  vec2 a = q - vec2(-L - 0.11, -0.21);
  a = vec2(a.x + a.y * 0.25, a.y * 1.15);
  v += 1.15 * exp(-dot(a, a) / 0.0011) + 0.10 * exp(-dot(a, a) / 0.007);
  vec2 b = q - vec2(L + 0.147, -0.09);
  v += 0.42 * exp(-dot(b, b) / 0.00075);

  // The knuckle that pushes out where the goo is being pulled.
  float pull = smoothstep(0.12, 0.7, uStretch);
  vec2 k = (p - uBump) / H;
  float r = length(k);
  float R = 0.072 + 0.03 * pull;
  v = mix(v, 0.018, pull * smoothstep(0.24, 0.03, length(k - vec2(0.0, 0.07))) * 0.9);
  float cap = smoothstep(R, R - 0.03, r);
  v = mix(v, 0.05 + 0.10 * smoothstep(0.05, -0.07, k.y), cap * pull * 0.7);
  float lit = dot(k / max(r, 1e-4), normalize(vec2(0.86, -0.42)));
  v += pull * 0.42 * band(R * 0.60, R * 0.95, 0.012, r) * smoothstep(0.45, 1.0, lit);

  // Pulled upwards, the wet skin catches the key light in broken streaks.
  float lift = pull * smoothstep(0.0, -0.3, uBump.y / H) * smoothstep(0.62, 0.1, r);
  float wet = noise(mat2(0.8, 0.6, -0.6, 0.8) * k * vec2(6.0, 9.0) + 5.3);
  float streak = 1.0 - smoothstep(0.0, 0.07, abs(wet - 0.5));
  v += lift * 0.34 * streak * smoothstep(0.50, 0.80, noise(k * 9.0 + 21.0));
  vec2 s = k - vec2(-0.08, 0.10 + 0.35 * k.x * k.x);
  v += lift * 0.8 * exp(-pow(s.y / 0.014, 2.0) - pow(s.x / 0.07, 2.0));

  // The dent under a finger: dark bowl, bright lower lip.
  float press = clamp(uPress, 0.0, 1.3);
  vec2 f = (p - uRipple.xy) / H;
  float fr = length(f);
  v *= 1.0 - 0.75 * press * smoothstep(0.30, 0.04, fr);
  v += press * 0.34 * band(0.235, 0.275, 0.026, fr) * smoothstep(-0.2, 0.9, dot(f / max(fr, 1e-4), normalize(vec2(0.35, 0.94)))) * inside;

  v *= mix(0.15, 1.0, smoothstep(0.0, 0.014, e));     // dark outline
  return vec3(v * 0.985, v * 0.955, v * 1.02);
}

void main() {
  ivec2 c = ivec2(gl_FragCoord.xy);
  vec2 uv = gl_FragCoord.xy / vec2(textureSize(uField, 0));
  vec2 p = vec2(uv.x, 1.0 - uv.y) * uSize - uCenter;
  float H = uPill.y * 2.0;
  float px = 1.0 / uDpr;
  vec4 color = vec4(0.0);

  // Shadow on the page.
  vec2 drop = vec2(0.02, 0.19) * H / uSize;
  float shade = texture(uShadow, uv + vec2(-drop.x, drop.y)).r;
  over(color, vec3(0.105, 0.10, 0.125), shade * 0.30);

  float body = pill(p);
  vec2 strands = strandsAt(c);
  float d = unite(strands, body);
  float goo = clamp(0.5 - d * uDpr, 0.0, 1.0);
  vec3 gooColor = vec3(0.0);
  if (goo > 0.0) {
    vec2 n = vec2(
      dist(c + ivec2(1, 0), p + vec2(px, 0)) - dist(c - ivec2(1, 0), p - vec2(px, 0)),
      dist(c - ivec2(0, 1), p + vec2(0, px)) - dist(c + ivec2(0, 1), p - vec2(0, px)));
    n /= max(length(n), 1e-4);
    gooColor = shadeGoo(p, d, n, body);
    // On a black page the outline lights up instead, as if lit from behind.
    float e = -d / H;
    float line = smoothstep(0.0, 0.007, e) * smoothstep(0.050, 0.008, e);
    float top = pow(0.5 + 0.5 * dot(n, normalize(vec2(-0.45, -0.89))), 1.6);
    float under = pow(max(dot(n, normalize(vec2(0.55, 0.84))), 0.0), 2.0);
    gooColor += uNight * line * (vec3(0.80, 0.84, 1.0) * mix(0.16, 0.50, top) + vec3(0.30, 0.28, 0.62) * under * 0.45);
  }

  // Glove artwork.
  vec2 art = (p - uTip) / uGloveScale + uGlove.zw;
  vec2 g = art / uGlove.xy;
  bool inGlove = uHandOn > 0.0 && all(greaterThan(g, vec2(0.0))) && all(lessThan(g, vec2(1.0)));
  vec2 gs = (art - vec2(38.0, 58.0)) / uGlove.xy;
  if (uHandOn > 0.0 && all(greaterThan(gs, vec2(0.0))) && all(lessThan(gs, vec2(1.0)))) {
    float fallen = max(textureLod(uHand, vec2(gs.x * 0.5, gs.y), 1.5).a,
                     textureLod(uHand, vec2(gs.x * 0.5 + 0.5, gs.y), 1.5).a);
    over(color, vec3(0.35, 0.34, 0.37), fallen * 0.30 * uHandOn);
  }

  over(color, gooColor, goo);

  // The label floats on the liquid, so ripples bend it.
  float wave = ripple(p) * 0.014 * H;
  vec2 away = p - uRipple.xy;
  vec2 lp = p - away / max(length(away), 1.0) * wave;
  vec2 l = (lp + vec2(uPill.x + uPill.y, uPill.y)) / vec2(2.0 * (uPill.x + uPill.y), H);
  float word = 0.0;
  if (all(greaterThan(l, vec2(0.0))) && all(lessThan(l, vec2(1.0))))
  {
    // One word melts out of focus while the other comes into it.
    float leave = smoothstep(0.0, 0.70, uSwap), enter = smoothstep(0.30, 1.0, uSwap);
    float ink = 0.0;
    if (leave < 1.0) ink += softLabel(uLabel, l, 0.10 * leave) * (1.0 - leave);
    if (enter > 0.0) ink += softLabel(uAltLabel, l, 0.10 * (1.0 - enter)) * enter;
    word = ink;
    over(color, vec3(0.945, 0.935, 0.955), ink);
  }

  if (inGlove) {
    vec2 left = vec2(g.x * 0.5, g.y);
    // Explicit level of detail: derivatives are undefined at the edge of this branch.
    vec4 glove = textureLod(uHand, left, uGloveLod);
    vec4 cuff = textureLod(uHand, left + vec2(0.5, 0.0), uGloveLod);

    // Goo runs in from the fingertips and closes over the palm last.
    float front = 0.55 * smoothstep(0.05, 0.72, g.y)
      + 0.30 * noise(art * vec2(0.020, 0.011))
      + 0.20 * noise(art * vec2(0.050, 0.030) + 7.0);
    float wet = smoothstep(front - 0.05, front + 0.05, uCoat * 1.18 - 0.06);
    float film = smoothstep(front - 0.30, front, uCoat * 1.18) * 0.35
      * smoothstep(0.45, 0.7, noise(art * vec2(0.030, 0.008) + 3.0));
    vec3 ink = glove.rgb / max(glove.a, 1e-3);
    ink *= 1.0 - film;

    // Rounded black volume, lit from the upper left.
    float lod = 4.2;
    float ex = 0.022;
    float hx = textureLod(uHand, left + vec2(ex * 0.5, 0.0), lod).a - textureLod(uHand, left - vec2(ex * 0.5, 0.0), lod).a;
    float hy = textureLod(uHand, left + vec2(0.0, ex), lod).a - textureLod(uHand, left - vec2(0.0, ex), lod).a;
    float light = 0.030 + 0.16 * clamp(hx * 0.7 + hy * 0.7, 0.0, 1.0);
    vec2 s1 = (art - vec2(200.0, 190.0)) / vec2(16.0, 70.0);
    vec2 s2 = (art - vec2(330.0, 470.0)) / vec2(36.0, 48.0);
    light += 0.10 * exp(-dot(s1, s1)) + 0.15 * exp(-dot(s2, s2));
    // A wet edge, so a black glove still reads against the black body.
    float edge = textureLod(uHand, left, 3.6).a;
    float facing = clamp(0.55 + 2.2 * (hx * 0.6 + hy * 0.8), 0.0, 1.0);
    light += 0.34 * band(0.62, 0.92, 0.14, edge) * smoothstep(0.75, 1.0, glove.a) * mix(facing, 0.35 + 0.65 * facing, uNight) * max(smoothstep(0.25, -0.05, body / H), uNight);
    // Folds of wet goo sliding over the hand.
    vec2 hq = art / 420.0 + 7.0;
    vec2 slide = vec2(flow(hq + vec2(0.02, 0.0)) - flow(hq - vec2(0.02, 0.0)),
                      flow(hq + vec2(0.0, 0.02)) - flow(hq - vec2(0.0, 0.02))) / 0.04;
    vec3 hn = normalize(vec3(-slide * 0.075, 1.0));
    light += 0.50 * pow(max(dot(hn, normalize(vec3(-0.42, -0.62, 0.66))), 0.0), 20.0) * smoothstep(0.55, 0.95, edge);
    light += uNight * 0.42 * band(0.50, 0.80, 0.12, edge);
    ink = mix(ink, vec3(light, light * 0.97, light * 1.06), wet);
    over(color, ink, glove.a * uHandOn);
    word *= 1.0 - glove.a * uHandOn;

    // Strands still run across the front of the fingers.
    float front2 = clamp(0.5 - min(strands.x, strands.y) * uDpr, 0.0, 1.0) * smoothstep(-0.02, 0.06, body / H);
    over(color, mix(vec3(0.030, 0.028, 0.034), gooColor, uNight), front2);

    // The cuff is the last thing to go under.
    vec3 trim = cuff.rgb / max(cuff.a, 1e-3);
    float drown = smoothstep(0.0, 0.22, uCoat * 1.25 - 0.80 - 0.18 * noise(art * vec2(0.045, 0.030) + 11.0));
    float ridge = 0.030 + 0.045 * trim.r;
    ridge += uNight * 0.36 * band(0.45, 0.75, 0.12, textureLod(uHand, left + vec2(0.5, 0.0), 3.2).a);
    over(color, mix(trim, vec3(ridge, ridge * 0.97, ridge * 1.03), drown), cuff.a * uHandOn);
  }

  // Wet strands holding the glove. They catch the light, or they would vanish
  // against a black hand on a black button.
  float hold = grabAt(c);
  // They pass behind the words, so the label can always be read.
  float held = clamp(0.5 - hold * uDpr, 0.0, 1.0) * (1.0 - min(word, 1.0));
  if (held > 0.0) {
    vec2 n = vec2(grabAt(c + ivec2(1, 0)) - grabAt(c - ivec2(1, 0)),
                  grabAt(c - ivec2(0, 1)) - grabAt(c + ivec2(0, 1)));
    // Left short along the crest, where the two sides cancel, so it shades flat there.
    n *= uDpr * 0.5;
    n /= max(length(n), 1.0);
    float e = -hold / H;
    vec3 m = normalize(vec3(n * mix(1.25, 0.15, smoothstep(0.0, 0.032, e)), 0.75));
    float key = pow(max(dot(m, normalize(vec3(-0.45, -0.62, 0.64))), 0.0), 9.0);
    float rim = pow(max(dot(m, normalize(vec3(0.62, 0.50, 0.60))), 0.0), 9.0);
    float v = 0.028 + 0.74 * key + 0.16 * rim;
    v *= mix(0.12, 1.0, smoothstep(0.0, 0.010, e));
    over(color, vec3(v * 0.975, v * 0.965, v * 1.03), held);
  }
  o = color;
}`;
