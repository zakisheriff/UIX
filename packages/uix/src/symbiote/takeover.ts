import { createProgram, FULLSCREEN_VERTEX } from "../gl/program";
import type { Pill } from "../math/pill";
import { clamp, lerp, smoothstep } from "../math/scalar";
import { drawFace, FACE } from "./face";
import { TAKEOVER_FRAGMENT } from "./takeoverShader";

/** Seconds to swallow the page, and to let it go again. */
const SPREAD = 2.3;
const RETREAT = 1.5;
/** Full quality costs too much on a 5K screen, and liquid hides the difference. */
const MAX_PIXELS = 2.4e6;

interface Options {
  /** The button the goo comes out of. */
  button: HTMLElement;
  pill(): Pill;
  /** Shown once everything is covered. */
  hint: string;
  onChange(open: boolean): void;
}

/** Lets the goo out of the button and over the whole viewport. */
export function createTakeover({ button, pill, hint, onChange }: Options) {
  const canvas = document.createElement("canvas");
  const gl = canvas.getContext("webgl2", { alpha: true, antialias: false, depth: false, premultipliedAlpha: true });
  if (!gl) return null;

  const layer = document.createElement("div");
  layer.dataset.uixSymbiote = "";
  layer.style.cssText = "position:fixed;inset:0;z-index:2147483647;cursor:pointer;touch-action:none;overflow:hidden;-webkit-user-select:none;user-select:none;-webkit-touch-callout:none";
  canvas.style.cssText = "position:absolute;inset:0;width:100%;height:100%";
  canvas.setAttribute("aria-hidden", "true");
  const note = document.createElement("div");
  note.setAttribute("role", "status");
  note.style.cssText =
    "position:absolute;left:0;right:0;bottom:max(28px,env(safe-area-inset-bottom));text-align:center;color:#f1eff4;opacity:0;" +
    'font:500 16px/1.3 -apple-system,BlinkMacSystemFont,"SF Pro Text","Helvetica Neue",sans-serif;transition:opacity .4s';
  layer.append(canvas, note);

  const program = createProgram(gl, FULLSCREEN_VERTEX, TAKEOVER_FRAGMENT);
  const empty = gl.createVertexArray();
  const face = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, face);
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, drawFace());
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
  gl.generateMipmap(gl.TEXTURE_2D);

  const calm = matchMedia("(prefers-reduced-motion: reduce)");
  let id = 0;
  let last = 0;
  let time = 0;
  let grown = 0;
  let wake = 0;
  let open = false;
  let lookX = 0;
  let lookY = 0;
  let aimX = 0;
  let aimY = 0;

  const frame = (now: number) => {
    id = 0;
    const dt = last ? Math.min((now - last) / 1000, 1 / 20) : 1 / 60;
    last = now;
    const still = calm.matches;
    if (!still) time += dt;
    grown = clamp(grown + (open ? dt / (still ? 0.25 : SPREAD) : -dt / (still ? 0.25 : RETREAT)), 0, 1);
    // The face waits for the dark, and sinks before the goo lets go.
    wake = clamp(wake + (open && grown > 0.9 ? dt * 1.5 : open ? 0 : -dt * 5), 0, 1);
    if (!open && grown <= 0) {
      layer.remove();
      last = 0;
      return;
    }
    note.style.opacity = open && wake > 0.9 ? "0.75" : "0";

    const w = window.innerWidth;
    const h = window.innerHeight;
    const scale = Math.min(window.devicePixelRatio || 1, 2, Math.sqrt(MAX_PIXELS / (w * h)));
    const pw = Math.round(w * scale);
    const ph = Math.round(h * scale);
    if (canvas.width !== pw || canvas.height !== ph) {
      canvas.width = pw;
      canvas.height = ph;
    }
    const b = button.getBoundingClientRect();
    const ox = b.left + b.width / 2;
    const oy = b.top + b.height / 2;
    const body = pill();
    const far = Math.hypot(Math.max(ox, w - ox), Math.max(oy, h - oy));
    lookX += (aimX - lookX) * Math.min(1, dt * 5);
    lookY += (aimY - lookY) * Math.min(1, dt * 5);

    const cycle = time % 4.6;
    const blink = still ? 1 : 1 - smoothstep(0, 0.07, cycle - 4.3) * (1 - smoothstep(0.09, 0.2, cycle - 4.3));
    const ease = still ? 1 : Math.pow(grown, 1.45);
    layer.style.opacity = still ? `${grown}` : "1";

    gl.viewport(0, 0, pw, ph);
    gl.bindVertexArray(empty);
    program.use();
    gl.uniform1i(program.u("uFace"), 0);
    gl.uniform2f(program.u("uSize"), w, h);
    gl.uniform1f(program.u("uScale"), scale);
    gl.uniform2f(program.u("uOrigin"), ox, oy);
    gl.uniform2f(program.u("uPill"), body.half, body.radius);
    gl.uniform1f(program.u("uFar"), far);
    gl.uniform1f(program.u("uReach"), lerp(-0.16, 1.62, ease));
    gl.uniform1f(program.u("uTime"), time);
    const unit = Math.min((w * 0.94) / FACE.width, (h * 0.8) / FACE.height);
    gl.uniform3f(program.u("uFaceAt"), w / 2 + lookX * 16, h * 0.47 + lookY * 12, unit);
    gl.uniform2f(
      program.u("uOpen"),
      smoothstep(0.1, 0.6, wake) * Math.max(0.02, blink),
      smoothstep(0.45, 1, wake) * (still ? 1 : 0.9 + 0.1 * Math.sin(time * 1.3)),
    );
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    if (still && ((open && wake >= 1) || document.hidden)) {
      last = 0;
      return;
    }
    id = requestAnimationFrame(frame);
  };
  const run = () => {
    if (!id) id = requestAnimationFrame(frame);
  };

  const set = (next: boolean) => {
    if (open === next) return;
    open = next;
    if (next) {
      aimX = aimY = 0;
      document.body.append(layer);
      note.textContent = hint;
      window.addEventListener("keydown", key, true);
    } else {
      window.removeEventListener("keydown", key, true);
    }
    layer.style.pointerEvents = next ? "auto" : "none";
    onChange(next);
    run();
  };
  const key = (e: KeyboardEvent) => {
    // The page is hidden, so nothing behind the goo should react.
    if (["Escape", "Enter", " ", "Tab"].includes(e.key)) {
      e.preventDefault();
      e.stopPropagation();
      if (!e.repeat) set(false);
    }
  };
  layer.addEventListener("click", () => set(false));
  layer.addEventListener("wheel", (e) => e.preventDefault(), { passive: false });
  layer.addEventListener("pointermove", (e) => {
    aimX = (e.clientX / window.innerWidth) * 2 - 1;
    aimY = (e.clientY / window.innerHeight) * 2 - 1;
  });
  const resize = () => {
    if (layer.isConnected) run();
  };
  window.addEventListener("resize", resize);

  return {
    open: () => set(true),
    close: () => set(false),
    setHint(text: string) {
      hint = text;
      if (open) note.textContent = text;
    },
    destroy() {
      cancelAnimationFrame(id);
      window.removeEventListener("keydown", key, true);
      window.removeEventListener("resize", resize);
      layer.remove();
      gl.getExtension("WEBGL_lose_context")?.loseContext();
    },
  };
}
