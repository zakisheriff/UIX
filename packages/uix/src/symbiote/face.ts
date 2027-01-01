import { createRandom } from "../math/random";

export const FACE = { width: 1600, height: 1280, eyeLine: 330, split: 560, mouthLine: 800 };

/** The face that surfaces once everything is covered: two ragged eyes and a grin. */
export function drawFace() {
  const canvas = document.createElement("canvas");
  canvas.width = FACE.width;
  canvas.height = FACE.height;
  const g = canvas.getContext("2d")!;
  g.translate(FACE.width / 2, 0);

  for (const side of [-1, 1]) {
    g.save();
    g.scale(side, 1);
    const white = g.createLinearGradient(150, 480, 560, 110);
    white.addColorStop(0, "#b9bcc8");
    white.addColorStop(0.35, "#f3f4f8");
    white.addColorStop(1, "#ffffff");
    g.fillStyle = white;
    g.beginPath();
    g.moveTo(96, 452);
    g.bezierCurveTo(110, 330, 300, 170, 668, 92);
    g.quadraticCurveTo(612, 158, 590, 214);
    g.quadraticCurveTo(622, 218, 664, 208);
    g.quadraticCurveTo(604, 292, 536, 344);
    g.quadraticCurveTo(552, 360, 580, 368);
    g.bezierCurveTo(480, 450, 330, 492, 214, 484);
    g.quadraticCurveTo(140, 478, 96, 452);
    g.fill();
    g.restore();
  }

  // The mouth: a wide snarl with ragged lips, higher at the corners.
  const SPAN = 1330;
  const upper = (t: number) => ({
    x: (t - 0.5) * SPAN,
    y: 690 + 120 * Math.sin(t * Math.PI) + 9 * Math.sin(t * 31) + 6 * Math.sin(t * 57 + 1),
  });
  const lower = (t: number) => ({
    x: (t - 0.5) * SPAN * (1 - 0.05 * Math.sin(t * Math.PI)),
    y: 690 + 455 * Math.pow(Math.sin(t * Math.PI), 0.9) + 8 * Math.sin(t * 27 + 2),
  });
  const mouth = new Path2D();
  for (let i = 0; i <= 90; i++) {
    const p = upper(i / 90);
    mouth.lineTo(p.x, p.y);
  }
  for (let i = 90; i >= 0; i--) {
    const p = lower(i / 90);
    mouth.lineTo(p.x, p.y);
  }
  mouth.closePath();
  const throat = g.createRadialGradient(0, 930, 20, 0, 930, 620);
  throat.addColorStop(0, "#050103");
  throat.addColorStop(0.45, "#1d0308");
  throat.addColorStop(1, "#0a0205");
  g.fillStyle = throat;
  g.fill(mouth);

  g.save();
  g.clip(mouth);
  const tongue = g.createRadialGradient(-40, 1010, 10, 0, 1120, 330);
  tongue.addColorStop(0, "#b3303c");
  tongue.addColorStop(0.5, "#7c1520");
  tongue.addColorStop(1, "#26040a");
  g.fillStyle = tongue;
  g.beginPath();
  g.moveTo(-330, 1240);
  g.bezierCurveTo(-300, 1040, -130, 975, 0, 1016);
  g.bezierCurveTo(130, 975, 300, 1040, 330, 1240);
  g.fill();
  g.strokeStyle = "rgba(20, 0, 5, 0.6)";
  g.lineWidth = 12;
  g.beginPath();
  g.moveTo(0, 1022);
  g.quadraticCurveTo(14, 1090, 2, 1200);
  g.stroke();
  // Wet highlights.
  g.fillStyle = "rgba(255, 205, 205, 0.30)";
  for (const [x, y, w, h, r] of [[-120, 1034, 62, 10, -0.28], [112, 1040, 48, 8, 0.3], [-40, 1060, 20, 6, 0]]) {
    g.beginPath();
    g.ellipse(x, y, w, h, r, 0, Math.PI * 2);
    g.fill();
  }
  g.restore();

  const random = createRandom(23);
  /** One fang: a tapering, hooked cone with its own light side and shadow side. */
  const fang = (x: number, y: number, dir: number, long: number, half: number, lean: number, hook: number, dim: number) => {
    const tipX = x + lean;
    const tipY = y + dir * long;
    const root = y - dir * 40;
    const shape = new Path2D();
    shape.moveTo(x - half, root);
    shape.bezierCurveTo(x - half * 0.9 + hook, y + dir * long * 0.35, tipX - half * 0.34 + hook, y + dir * long * 0.72, tipX, tipY);
    shape.bezierCurveTo(tipX + half * 0.30 + hook, y + dir * long * 0.70, x + half * 0.95 + hook, y + dir * long * 0.33, x + half, root);
    shape.closePath();
    g.save();
    g.clip(shape);
    const round = g.createLinearGradient(x - half + lean * 0.35, 0, x + half + lean * 0.35, 0);
    round.addColorStop(0, "#a89f8f");
    round.addColorStop(0.25, "#f6f2e8");
    round.addColorStop(0.5, "#ffffff");
    round.addColorStop(0.75, "#ddd6c8");
    round.addColorStop(1, "#857c6e");
    g.fillStyle = round;
    g.fillRect(x - 200, Math.min(root, tipY) - 20, 400, long + 60);
    // Dark gum at the root, clean enamel at the tip.
    const gum = g.createLinearGradient(0, root, 0, tipY);
    const lip = 40 / (long + 40);
    gum.addColorStop(0, "rgba(5, 4, 6, 1)");
    gum.addColorStop(lip, "rgba(8, 5, 7, 0.9)");
    gum.addColorStop(lip + (1 - lip) * 0.16, "rgba(40, 26, 22, 0.45)");
    gum.addColorStop(lip + (1 - lip) * 0.42, "rgba(40, 26, 22, 0)");
    g.fillStyle = gum;
    g.fillRect(x - 200, Math.min(root, tipY) - 20, 400, long + 60);
    if (dim > 0) {
      g.fillStyle = `rgba(14, 3, 6, ${dim})`;
      g.fillRect(x - 200, Math.min(root, tipY) - 20, 400, long + 60);
    }
    g.restore();
  };
  const row = (edge: typeof upper, dir: number, count: number, longest: number, width: number, dim: number) => {
    for (let i = 0; i < count; i++) {
      const t = 0.03 + ((i + 0.5 + (random() - 0.5) * 0.42) / count) * 0.94;
      const at = edge(t);
      const arch = Math.pow(Math.sin(t * Math.PI), 0.7);
      // Every few teeth one grows much longer than its neighbours.
      const rank = random() < 0.4 ? 1 : 0.5 + random() * 0.3;
      const long = longest * (0.22 + 0.78 * arch) * rank;
      const half = width * (0.55 + 0.45 * arch) * (0.72 + 0.42 * rank);
      const lean = (0.5 - t) * 90 * rank + (random() - 0.5) * 22;
      fang(at.x, at.y, dir, long, half, lean, (random() - 0.5) * 16, dim);
    }
  };
  // Lips cut the roots off, so no tooth starts outside the mouth.
  g.save();
  g.clip(mouth);
  // A second row sits back in the dark.
  row(upper, 1, 26, 170, 17, 0.72);
  row(lower, -1, 24, 140, 16, 0.72);
  row(lower, -1, 19, 250, 25, 0);
  row(upper, 1, 21, 345, 27, 0);
  g.restore();

  // Threads of spit between the jaws.
  g.lineCap = "round";
  for (const [t, u, sag] of [[0.2, 0.235, 12], [0.315, 0.3, -10], [0.69, 0.705, 10], [0.8, 0.765, -12]]) {
    const from = upper(t);
    const to = lower(u);
    g.strokeStyle = "rgba(235, 228, 222, 0.34)";
    g.lineWidth = 3.5;
    g.beginPath();
    g.moveTo(from.x, from.y + 40);
    g.quadraticCurveTo((from.x + to.x) / 2 + sag, (from.y + to.y) / 2, to.x, to.y - 30);
    g.stroke();
  }
  return canvas;
}
