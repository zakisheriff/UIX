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
import { createLoop } from "../gl/loop";
import { Pill } from "../math/pill";
import { drawLabel } from "./label";
import { Press } from "./press";
import { createSymbioteRenderer } from "./renderer";
import { StrandField } from "./strands";

export interface SymbioteButtonProps extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, "children"> {
  /** Button text. */
  children: string;
  /**
   * Area the goo can stretch across. It is clipped to this element and the
   * pointer becomes a glove inside it. Defaults to the button's parent.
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
  WebkitTapHighlightColor: "transparent",
};

/** A pill of black goo that clings to the pointer and stretches after it. */
export const SymbioteButton = forwardRef<HTMLButtonElement, SymbioteButtonProps>(function SymbioteButton(
  { children, boundsRef, style, ...rest },
  ref,
) {
  const buttonRef = useRef<HTMLButtonElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const relabel = useRef<() => void>(() => {});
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
    const calm = matchMedia("(prefers-reduced-motion: reduce)");
    let pill = new Pill(1, 1);
    let width = 0;
    let height = 0;
    let centerX = 0;
    let centerY = 0;
    let dpr = 1;
    let x = 0;
    let y = 0;
    let held = false;
    let settled = 0;

    const loop = createLoop(canvas, (dt) => {
      const restHeight = pill.radius * 2;
      if (!calm.matches) time += dt;
      press.update(dt, restHeight, calm.matches);
      // The whole body gives: it swells, squashes and leans, and the goo follows.
      const swell = 1 + 0.085 * press.depth.value;
      const squash = press.squash.value;
      const radius = pill.radius * swell * (1 - squash * 0.5);
      const halfWidth = (pill.half + pill.radius) * (1 + 0.05 * press.depth.value) * (1 + squash * 0.3);
      const body = new Pill(Math.max(0, halfWidth - radius), radius);
      const cx = centerX + press.leanX.value;
      const cy = centerY + press.leanY.value;
      strands.update(dt, body, x - cx, y - cy, held);
      renderer.draw(strands, {
        width,
        height,
        dpr,
        centerX: cx,
        centerY: cy,
        pill: body,
        tipX: x - cx,
        tipY: y - cy,
        time,
        restHeight,
        press,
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
      width = r.width;
      height = r.height;
      centerX = b.left - r.left + b.width / 2;
      centerY = b.top - r.top + b.height / 2;
      const radius = b.height / 2;
      pill = new Pill(Math.max(0, b.width / 2 - radius), radius);
      canvas.style.left = `${r.left - c.left - (border?.clientLeft ?? 0)}px`;
      canvas.style.top = `${r.top - c.top - (border?.clientTop ?? 0)}px`;
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      renderer.setLabel(drawLabel(button, dpr));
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
    const pressDown = (e: PointerEvent) => {
      if (e.button !== 0 || button.disabled) return;
      const r = bounds.getBoundingClientRect();
      pressId = e.pointerId;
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
    const lift = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") release();
    };

    button.addEventListener("pointerdown", pressDown);
    button.addEventListener("keydown", keyDown);
    button.addEventListener("keyup", keyUp);
    button.addEventListener("blur", keyUp);
    window.addEventListener("pointermove", pressMove);
    window.addEventListener("pointerup", pressUp);
    window.addEventListener("pointercancel", pressUp);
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
      button.removeEventListener("pointerdown", pressDown);
      button.removeEventListener("keydown", keyDown);
      button.removeEventListener("keyup", keyUp);
      button.removeEventListener("blur", keyUp);
      window.removeEventListener("pointermove", pressMove);
      window.removeEventListener("pointerup", pressUp);
      window.removeEventListener("pointercancel", pressUp);
      bounds.removeEventListener("pointermove", move);
      bounds.removeEventListener("pointerdown", move);
      bounds.removeEventListener("pointerup", lift);
      bounds.removeEventListener("pointerleave", release);
      bounds.removeEventListener("pointercancel", release);
      setCursor(false);
      setLive(false);
    };
  }, [boundsRef]);

  useEffect(() => relabel.current(), [children]);

  return (
    <>
      <button
        ref={buttonRef}
        type="button"
        {...rest}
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
