/**
 * The cartoon glove that replaces the pointer. Artwork units: the fingertip
 * hotspot is at HAND.hotspot inside a HAND.width x HAND.height box.
 */
export const HAND = {
  width: 600,
  height: 800,
  hotspot: [212, 44] as const,
  /** Artwork units per button height. */
  unitsPerHeight: 815,
};

const OUTLINE = 70;

function glove() {
  const p = new Path2D();
  p.moveTo(179, 110);
  p.arc(212, 110, 33, Math.PI, 0);
  p.lineTo(247, 385);
  p.quadraticCurveTo(262, 402, 274, 385);
  p.lineTo(275, 295);
  p.arc(306, 295, 31, Math.PI, 0);
  p.lineTo(339, 392);
  p.quadraticCurveTo(349, 406, 359, 392);
  p.lineTo(360, 306);
  p.arc(391, 306, 31, Math.PI, 0);
  p.lineTo(425, 402);
  p.quadraticCurveTo(436, 416, 447, 402);
  p.lineTo(448, 326);
  p.arc(474, 326, 26, Math.PI, 0);
  p.lineTo(500, 500);
  p.quadraticCurveTo(496, 560, 440, 590);
  p.lineTo(232, 590);
  p.quadraticCurveTo(200, 582, 184, 550);
  p.lineTo(80, 396);
  p.arc(102, 382, 24, 2.5, -0.85);
  p.lineTo(158, 408);
  p.quadraticCurveTo(174, 414, 179, 396);
  p.closePath();
  return p;
}

function roundRect(g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  g.beginPath();
  g.moveTo(x + r, y);
  g.arcTo(x + w, y, x + w, y + h, r);
  g.arcTo(x + w, y + h, x, y + h, r);
  g.arcTo(x, y + h, x, y, r);
  g.arcTo(x, y, x + w, y, r);
  g.closePath();
}

/** Atlas with the glove on the left and the cuff on the right. */
export function drawHandAtlas(scale = 0.64) {
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(HAND.width * 2 * scale);
  canvas.height = Math.round(HAND.height * scale);
  const g = canvas.getContext("2d")!;
  g.scale(scale, scale);

  const path = glove();
  g.lineJoin = "round";
  g.lineWidth = OUTLINE;
  g.strokeStyle = g.fillStyle = "#050407";
  g.stroke(path);
  g.fill(path);
  g.fillStyle = "#fff";
  g.fill(path);

  g.translate(HAND.width, 0);
  g.fillStyle = "#050407";
  roundRect(g, 185, 592, 341, 165, 42);
  g.fill();
  g.fillStyle = "#fff";
  for (const [x, w] of [
    [221, 58],
    [300, 46],
    [367, 46],
    [432, 58],
  ]) {
    roundRect(g, x, 630, w, 92, 5);
    g.fill();
  }
  return canvas;
}

/** Where strands grab the glove, in artwork units. */
export const GRIP_ABOVE: [number, number][] = [
  [212, 90],
  [95, 375],
  [306, 290],
  [212, 250],
  [391, 300],
  [474, 320],
  [330, 430],
];
export const GRIP_BELOW: [number, number][] = [
  [235, 600],
  [300, 620],
  [370, 620],
  [430, 620],
  [480, 560],
  [500, 360],
  [495, 460],
];
