import {
  forwardRef,
  useEffect,
  useImperativeHandle,
  useRef,
  useState,
  type ButtonHTMLAttributes,
  type CSSProperties,
  type RefObject,
} from "react";
import { darknessBehind } from "./backdrop";
import { createLoop } from "../gl/loop";
import { Pill } from "../math/pill";
import { drawLabel } from "./label";
import { Press } from "./press";
import { createSymbioteRenderer } from "./renderer";
import { StrandField } from "./strands";
import { createTakeover } from "./takeover";

export interface SymbioteButtonProps extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, "children"> {
  /** Button text. */
  children: string;
  /** Text while the pointer is on the button. Keep it shorter than `children`. */
  hoverLabel?: string;
  /** Replaces `children` once the goo has been out. Needs `spread`. */
  againLabel?: string;
  /** On click, let the goo out over the whole page. Click again, or press Escape, to call it back. */
  spread?: boolean;
  /** Called when the goo starts to spread and when it starts to retreat. */
  onSpreadChange?: (open: boolean) => void;
  /** Shown over the goo once it has covered the page. */
  releaseLabel?: string;
  /**
   * Area in which the pointer becomes a glove and the goo follows it. Give it
   * `overflow: hidden` if nothing should be drawn past its edge. Defaults to the button's parent.
   * The element must be positioned (`position: relative`).
   */
  boundsRef?: RefObject<HTMLElement | null>;
}

const FONT = '-apple-system, BlinkMacSystemFont, "SF Pro Display", "SF Pro Text", "Helvetica Neue", sans-serif';

const base: CSSProperties = {
  appearance: "none",
  border: 0,
  margin: 0,
  padding: "0 1.92em",
  height: "3.24em",
  borderRadius: "1.62em",
  fontFamily: FONT,
  fontSize: 24,
  fontWeight: 600,
  lineHeight: 1,
  letterSpacing: "-0.018em",
  whiteSpace: "nowrap",
  color: "#f1eff4",
  background: "#0d0b0f",
  cursor: "pointer",
  userSelect: "none",
  WebkitUserSelect: "none",
  WebkitTouchCallout: "none",
  WebkitTapHighlightColor: "transparent",
};

/** A pill of black goo that clings to the pointer and stretches after it. */
export const SymbioteButton = forwardRef<HTMLButtonElement, SymbioteButtonProps>(function SymbioteButton(
  { children, hoverLabel, againLabel, spread = false, onSpreadChange, releaseLabel = "tap to let go", boundsRef, style, onClick, ...rest },
  ref,
) {
  const buttonRef = useRef<HTMLButtonElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const relabel = useRef<() => void>(() => {});
  const takeover = useRef<ReturnType<typeof createTakeover>>(null);
  const [used, setUsed] = useState(false);
  const resting = used && againLabel ? againLabel : children;
  const muted = useRef(false);
  const latest = useRef({ resting, hoverLabel, onSpreadChange, releaseLabel });
  latest.current = { resting, hoverLabel, onSpreadChange, releaseLabel };
  const pillRef = useRef(new Pill(1, 1));
  const [live, setLive] = useState(false);
  useImperativeHandle(ref, () => buttonRef.current!);

  useEffect(() => {
    const button = buttonRef.current!;
    const canvas = canvasRef.current!;
    const bounds = boundsRef?.current ?? button.parentElement!;
    const renderer = createSymbioteRenderer(canvas);
    if (!renderer) return;

    const strands = new StrandField();
    const press = new Press();
    let time = 0;
    let pressId = -1;
    let pressX = 0;
    let pressY = 0;
    const touch = matchMedia("(hover: none)");
    let swap = 0;
    let focused = false;
    const calm = matchMedia("(prefers-reduced-motion: reduce)");
    let pill = new Pill(1, 1);
    let canvasWidth = 0;
    let canvasHeight = 0;
    let centerX = 0;
    let centerY = 0;
    let dpr = 1;
    // How far the drawing runs past the bounds, so a glove at the edge stays whole.
    let bleedX = 0;
    let bleedY = 0;
    let x = 0;
    let y = 0;
    let held = false;
    let settled = 0;
    let night = darknessBehind(bounds);
    let nightAge = 0;

    const loop = createLoop(canvas, (dt) => {
      const restHeight = pill.radius * 2;
      if (!calm.matches) time += dt;
      // The page can change theme at any time.
      nightAge += dt;
      if (nightAge > 0.4) {
        nightAge = 0;
        night = darknessBehind(bounds);
      }
      press.update(dt, restHeight, calm.matches);
      // The whole body gives: it swells, squashes and leans, and the goo follows.
      const swell = 1 + 0.085 * press.depth.value;
      const squash = press.squash.value;
      const radius = pill.radius * swell * (1 - squash * 0.5);
      const halfWidth = (pill.half + pill.radius) * (1 + 0.05 * press.depth.value) * (1 + squash * 0.3);
      const body = new Pill(Math.max(0, halfWidth - radius), radius);
      const cx = centerX + press.leanX.value;
      const cy = centerY + press.leanY.value;
      const spill = { centerX: cx + bleedX, centerY: cy + bleedY };
      strands.update(dt, body, x - cx, y - cy, held);
      const dx = x - cx - Math.max(-body.half, Math.min(body.half, x - cx));
      const over = held && Math.hypot(dx, y - cy) < body.radius;
      // Nothing hovers on a touch screen, so there the button takes turns.
      const second = over || press.down || focused || (touch.matches && time % 5 > 2.6);
      // Right after a tap the resting label gets its turn, until the pointer leaves.
      if (held && !over) muted.current = false;
      const goal = second && !muted.current && latest.current.hoverLabel ? 1 : 0;
      swap = calm.matches ? goal : swap + Math.sign(goal - swap) * Math.min(Math.abs(goal - swap), dt / 0.75);
      renderer.draw(strands, {
        width: canvasWidth,
        height: canvasHeight,
        dpr,
        ...spill,
        pill: body,
        tipX: x - cx,
        tipY: y - cy,
        time,
        restHeight,
        press,
        swap,
        night,
        hand: held ? 1 : 0,
      });
      if (!calm.matches || press.moving) return true;
      const busy = held ? strands.energy > 0.00002 || strands.coat < 0.985 : strands.attach > 0 || strands.coat > 0.01;
      settled = busy ? 0 : settled + dt;
      return settled < 0.5;
    });

    const measure = () => {
      const b = button.getBoundingClientRect();
      const r = bounds.getBoundingClientRect();
      const c = canvas.offsetParent?.getBoundingClientRect() ?? r;
      const border = canvas.offsetParent as HTMLElement | null;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      // Never past the page itself, which would add scrollbars.
      const page = document.body.getBoundingClientRect();
      const spare = b.height * 2.4;
      const room = (space: number) => Math.round(Math.max(0, Math.min(spare, space)));
      bleedX = room(r.left);
      bleedY = room(r.top + window.scrollY);
      canvasWidth = r.width + bleedX + room(document.documentElement.clientWidth - r.right);
      canvasHeight = r.height + bleedY + room(page.bottom - r.bottom);
      centerX = b.left - r.left + b.width / 2;
      centerY = b.top - r.top + b.height / 2;
      const radius = b.height / 2;
      pill = new Pill(Math.max(0, b.width / 2 - radius), radius);
      pillRef.current = pill;
      canvas.style.left = `${r.left - bleedX - c.left - (border?.clientLeft ?? 0)}px`;
      canvas.style.top = `${r.top - bleedY - c.top - (border?.clientTop ?? 0)}px`;
      canvas.style.width = `${canvasWidth}px`;
      canvas.style.height = `${canvasHeight}px`;
      renderer.setLabels(drawLabel(button, dpr, latest.current.resting), drawLabel(button, dpr, latest.current.hoverLabel ?? latest.current.resting));
      settled = 0;
      loop.wake();
    };
    relabel.current = measure;

    const previousCursor = bounds.style.cursor;
    const setCursor = (hidden: boolean) => {
      bounds.style.cursor = hidden ? "none" : previousCursor;
      button.style.cursor = hidden ? "none" : "pointer";
    };
    const move = (e: PointerEvent) => {
      if (calm.matches) return;
      const r = bounds.getBoundingClientRect();
      x = e.clientX - r.left;
      y = e.clientY - r.top;
      if (!held) setCursor(true);
      held = true;
      settled = 0;
      loop.wake();
    };
    const release = () => {
      if (!held) return;
      held = false;
      setCursor(false);
      settled = 0;
      loop.wake();
    };
    // Holding a finger down would otherwise select the text around the button.
    const root = document.documentElement;
    let selectable: string | null = null;
    const allowSelection = (allow: boolean) => {
      if (allow && selectable !== null) {
        root.style.setProperty("-webkit-user-select", selectable);
        selectable = null;
      } else if (!allow && selectable === null) {
        selectable = root.style.getPropertyValue("-webkit-user-select");
        root.style.setProperty("-webkit-user-select", "none");
      }
    };
    const pressDown = (e: PointerEvent) => {
      if (e.button !== 0 || button.disabled) return;
      const r = bounds.getBoundingClientRect();
      pressId = e.pointerId;
      allowSelection(false);
      pressX = e.clientX;
      pressY = e.clientY;
      press.start(e.clientX - r.left - centerX, e.clientY - r.top - centerY);
      loop.wake();
    };
    const pressMove = (e: PointerEvent) => {
      if (e.pointerId === pressId) press.drag(e.clientX - pressX, e.clientY - pressY);
    };
    const pressUp = (e: PointerEvent) => {
      if (e.pointerId !== pressId) return;
      pressId = -1;
      allowSelection(true);
      press.end();
      loop.wake();
    };
    const keyDown = (e: KeyboardEvent) => {
      if (e.repeat || press.down || (e.key !== " " && e.key !== "Enter")) return;
      press.start(0, 0);
      loop.wake();
    };
    const keyUp = () => {
      if (pressId === -1) press.end();
    };
    const focus = () => {
      focused = button.matches(":focus-visible");
      settled = 0;
      loop.wake();
    };
    const blur = () => {
      focused = false;
      keyUp();
      settled = 0;
      loop.wake();
    };
    const lift = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") release();
    };

    button.addEventListener("pointerdown", pressDown);
    button.addEventListener("keydown", keyDown);
    button.addEventListener("keyup", keyUp);
    button.addEventListener("focus", focus);
    button.addEventListener("blur", blur);
    window.addEventListener("pointermove", pressMove);
    window.addEventListener("pointerup", pressUp);
    window.addEventListener("pointercancel", pressUp);
    const scheme = matchMedia("(prefers-color-scheme: dark)");
    const recolor = () => {
      nightAge = 1;
      settled = 0;
      loop.wake();
    };
    scheme.addEventListener("change", recolor);
    const observer = new ResizeObserver(measure);
    observer.observe(button);
    observer.observe(bounds);
    bounds.addEventListener("pointermove", move);
    bounds.addEventListener("pointerdown", move);
    bounds.addEventListener("pointerup", lift);
    bounds.addEventListener("pointerleave", release);
    bounds.addEventListener("pointercancel", release);
    document.fonts?.ready.then(() => relabel.current());
    measure();
    setLive(true);

    return () => {
      relabel.current = () => {};
      loop.stop();
      observer.disconnect();
      scheme.removeEventListener("change", recolor);
      button.removeEventListener("pointerdown", pressDown);
      button.removeEventListener("keydown", keyDown);
      button.removeEventListener("keyup", keyUp);
      button.removeEventListener("focus", focus);
      button.removeEventListener("blur", blur);
      window.removeEventListener("pointermove", pressMove);
      window.removeEventListener("pointerup", pressUp);
      window.removeEventListener("pointercancel", pressUp);
      bounds.removeEventListener("pointermove", move);
      bounds.removeEventListener("pointerdown", move);
      bounds.removeEventListener("pointerup", lift);
      bounds.removeEventListener("pointerleave", release);
      bounds.removeEventListener("pointercancel", release);
      setCursor(false);
      allowSelection(true);
      setLive(false);
    };
  }, [boundsRef]);

  useEffect(() => relabel.current(), [resting, children, hoverLabel]);

  // Built ahead of the first click, so the goo bursts out without a pause.
  useEffect(() => {
    if (!spread) return;
    const build = () => {
      takeover.current ??= createTakeover({
        button: buttonRef.current!,
        pill: () => pillRef.current,
        hint: latest.current.releaseLabel,
        onChange: (open) => {
          if (open) {
            muted.current = !matchMedia("(hover: none)").matches;
            setUsed(true);
          }
          latest.current.onSpreadChange?.(open);
        },
      });
    };
    const id = setTimeout(build, 400);
    return () => {
      clearTimeout(id);
      takeover.current?.destroy();
      takeover.current = null;
    };
  }, [spread]);
  useEffect(() => takeover.current?.setHint(releaseLabel), [releaseLabel]);

  return (
    <>
      <button
        ref={buttonRef}
        type="button"
        aria-label={resting === children ? undefined : resting}
        {...rest}
        onClick={(e) => {
          onClick?.(e);
          if (spread && !e.defaultPrevented) takeover.current?.open();
        }}
        style={{ ...base, ...style, ...(live ? { color: "transparent", background: "transparent" } : null) }}
      >
        {children}
      </button>
      <canvas
        ref={canvasRef}
        aria-hidden="true"
        style={{ position: "absolute", left: 0, top: 0, pointerEvents: "none", visibility: live ? "visible" : "hidden" }}
      />
    </>
  );
});
