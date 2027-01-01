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
    g.moveTo(92, 470);
    g.bezierCurveTo(120, 330, 300, 190, 655, 70);
    g.quadraticCurveTo(590, 150, 570, 196);
    g.quadraticCurveTo(630, 190, 690, 168);
    g.quadraticCurveTo(620, 240, 575, 282);
    g.quadraticCurveTo(620, 286, 662, 276);
    g.quadraticCurveTo(570, 380, 470, 424);
    g.quadraticCurveTo(478, 448, 496, 470);
    g.quadraticCurveTo(410, 470, 360, 452);
    g.quadraticCurveTo(350, 476, 352, 500);
    g.quadraticCurveTo(290, 462, 250, 448);
    g.quadraticCurveTo(160, 440, 92, 470);
    g.fill();
    g.restore();
  }

  // The mouth: an open grin, higher at the corners.
  const upper = (t: number) => ({ x: (t - 0.5) * 1180, y: 700 + 130 * Math.sin(t * Math.PI) });
  const lower = (t: number) => ({ x: (t - 0.5) * 1180, y: 700 + 500 * Math.pow(Math.sin(t * Math.PI), 0.8) });
  const mouth = new Path2D();
  for (let i = 0; i <= 60; i++) {
    const p = upper(i / 60);
    mouth.lineTo(p.x, p.y);
  }
  for (let i = 60; i >= 0; i--) {
    const p = lower(i / 60);
    mouth.lineTo(p.x, p.y);
  }
  mouth.closePath();
  const throat = g.createRadialGradient(0, 960, 40, 0, 960, 560);
  throat.addColorStop(0, "#1c0206");
  throat.addColorStop(0.6, "#3a060d");
  throat.addColorStop(1, "#12020a");
  g.fillStyle = throat;
  g.fill(mouth);

  g.save();
  g.clip(mouth);
  const tongue = g.createLinearGradient(0, 940, 0, 1220);
  tongue.addColorStop(0, "#7d1620");
  tongue.addColorStop(0.5, "#c43440");
  tongue.addColorStop(1, "#6b0f19");
  g.fillStyle = tongue;
  g.beginPath();
  g.moveTo(-300, 1260);
  g.bezierCurveTo(-270, 1000, -120, 950, 0, 992);
  g.bezierCurveTo(120, 950, 270, 1000, 300, 1260);
  g.fill();
  g.strokeStyle = "rgba(70, 6, 14, 0.7)";
  g.lineWidth = 10;
  g.beginPath();
  g.moveTo(0, 1000);
  g.quadraticCurveTo(12, 1090, 0, 1240);
  g.stroke();
  g.restore();

  const random = createRandom(11);
  const teeth = (edge: typeof upper, dir: number, count: number, longest: number) => {
    for (let i = 0; i < count; i++) {
      const t = 0.035 + ((i + 0.5) / count) * 0.93;
      const base = edge(t);
      const arch = Math.sin(t * Math.PI);
      const long = longest * (0.3 + 0.7 * arch) * (0.72 + random() * 0.5);
      const half = (1180 / count) * 0.56;
      const lean = (0.5 - t) * 70 + (random() - 0.5) * 24;
      const tipX = base.x + lean;
      const tipY = base.y + dir * long;
      const ivory = g.createLinearGradient(0, base.y, 0, tipY);
      ivory.addColorStop(0, "#8d8677");
      ivory.addColorStop(0.3, "#e9e4d6");
      ivory.addColorStop(1, "#fffdf6");
      g.fillStyle = ivory;
      g.beginPath();
      g.moveTo(base.x - half, edge(Math.max(0, t - 0.56 / count)).y - dir * 8);
      g.quadraticCurveTo(base.x - half * 0.5, base.y + dir * long * 0.55, tipX, tipY);
      g.quadraticCurveTo(base.x + half * 0.75, base.y + dir * long * 0.5, base.x + half, edge(Math.min(1, t + 0.56 / count)).y - dir * 8);
      g.fill();
      g.strokeStyle = "rgba(30, 14, 14, 0.55)";
      g.lineWidth = 3;
      g.stroke();
    }
  };
  teeth(lower, -1, 19, 170);
  teeth(upper, 1, 21, 235);
  return canvas;
}
