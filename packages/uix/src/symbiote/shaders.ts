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
uniform float uHair;
out vec4 o;
void main() {
  float d = length(v.xz) - v.y;
  // Red is summed for the smooth union. Alpha keeps the nearest hair, unblended.
  float f = exp(-uK * max(d, -7.0 / uK));
  o = vec4(f * (1.0 - uHair), 0.0, 0.0, f * uHair);
}`;

const SHAPE = `
uniform sampler2D uField;
uniform vec2 uCenter;   // px, css
uniform vec2 uPill;     // half length, radius
uniform float uK;
uniform float uDpr;

float pill(vec2 p) {
  return length(vec2(max(abs(p.x) - uPill.x, 0.0), p.y)) - uPill.y;
}
vec2 strandsAt(ivec2 c) {
  vec4 f = texelFetch(uField, clamp(c, ivec2(0), textureSize(uField, 0) - 1), 0);
  return -log(max(f.ra, vec2(1e-6))) / uK;
}
float smoothUnion(float a, float b) {
  float m = min(a, b);
  return m - log(exp(-uK * (a - m)) + exp(-uK * (b - m))) / uK;
}
float unite(vec2 strands, float body) {
  return min(smoothUnion(strands.x, body), strands.y);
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
  float d = unite(strandsAt(ivec2(uv * vec2(textureSize(uField, 0)))), pill(p));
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
uniform sampler2D uHand;
uniform vec2 uBump;       // bump centre relative to the pill
uniform float uStretch;
uniform vec2 uTip;        // fingertip relative to the pill
uniform float uHandOn;
uniform float uCoat;
uniform vec4 uGlove;      // width, height, hotspot x, hotspot y (artwork units)
uniform float uGloveScale;
uniform float uGloveLod;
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
float dist(ivec2 c, vec2 p) {
  return unite(strandsAt(c), pill(p));
}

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

  vec2 l = (p + vec2(uPill.x + uPill.y, uPill.y)) / vec2(2.0 * (uPill.x + uPill.y), H);
  if (all(greaterThan(l, vec2(0.0))) && all(lessThan(l, vec2(1.0))))
    over(color, vec3(0.945, 0.935, 0.955), texture(uLabel, l).a);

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
    ink = mix(ink, vec3(light, light * 0.97, light * 1.03), wet);
    over(color, ink, glove.a * uHandOn);

    // Strands still run across the front of the fingers.
    float front2 = clamp(0.5 - min(strands.x, strands.y) * uDpr, 0.0, 1.0) * smoothstep(-0.02, 0.06, body / H);
    over(color, vec3(0.030, 0.028, 0.034), front2);

    over(color, cuff.rgb / max(cuff.a, 1e-3), cuff.a * uHandOn);
  }
  o = color;
}`;
