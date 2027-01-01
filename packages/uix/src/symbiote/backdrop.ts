/** How dark the page is behind an element, 0 to 1. Black goo needs a light edge on a black page. */
export function darknessBehind(element: HTMLElement) {
  for (let el: HTMLElement | null = element; el; el = el.parentElement) {
    const color = getComputedStyle(el).backgroundColor;
    const parts = color.match(/^rgba?\(([^)]+)\)/)?.[1].split(/[\s,/]+/).map(Number);
    if (!parts || (parts[3] ?? 1) < 0.5) continue;
    const light = (0.2126 * parts[0] + 0.7152 * parts[1] + 0.0722 * parts[2]) / 255;
    return Math.min(1, Math.max(0, (0.3 - light) / 0.2));
  }
  return 0;
}
