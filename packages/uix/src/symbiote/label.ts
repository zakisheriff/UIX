/** Paints the button's own text into a bitmap so the glove can pass in front of it. */
export function drawLabel(button: HTMLElement, dpr: number) {
  const style = getComputedStyle(button);
  const width = button.offsetWidth;
  const height = button.offsetHeight;
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(width * dpr));
  canvas.height = Math.max(1, Math.round(height * dpr));
  const g = canvas.getContext("2d")!;
  g.scale(dpr, dpr);
  g.font = `${style.fontStyle} ${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;
  if ("letterSpacing" in g) g.letterSpacing = style.letterSpacing;
  g.textAlign = "center";
  g.textBaseline = "alphabetic";
  g.fillStyle = "#fff";
  const text = button.textContent ?? "";
  const size = parseFloat(style.fontSize);
  // Negative tracking also trails the last glyph, so nudge back to true centre.
  const tracking = parseFloat(style.letterSpacing) || 0;
  g.fillText(text, width / 2 + tracking / 2, height / 2 + size * 0.345);
  return canvas;
}
