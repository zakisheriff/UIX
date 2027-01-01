import {
  forwardRef,
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type HTMLAttributes,
  type KeyboardEvent,
  type PointerEvent as ReactPointerEvent,
} from "react";
import { createLoop, type Loop } from "../gl/loop";
import { clamp, lerp, smoothstep } from "../math/scalar";
import { stepSpring, type Spring } from "../math/spring";
import { createDiscoRenderer } from "./renderer";
import { ballMatrix } from "./rotation";
import { SCENE, sceneScale } from "./scene";

export interface DiscoSwitchProps extends Omit<HTMLAttributes<HTMLDivElement>, "onChange" | "children"> {
  /** Controlled state. */
  checked?: boolean;
  defaultChecked?: boolean;
  onCheckedChange?: (checked: boolean) => void;
  disabled?: boolean;
  /** Accessible name. */
  label?: string;
}

const percent = (v: number, of: number) => `${(v / of) * 100}%`;

const track: CSSProperties = {
  position: "absolute",
  left: "50%",
  top: "50%",
  width: percent((SCENE.travel + SCENE.grooveRadius) * 2, SCENE.width),
  height: percent(SCENE.grooveRadius * 2, SCENE.height),
  transform: "translate(-50%, -50%)",
  appearance: "none",
  border: 0,
  margin: 0,
  padding: 0,
  borderRadius: 9999,
  background: "transparent",
  touchAction: "pan-y",
  WebkitTapHighlightColor: "transparent",
};

interface Drag {
  id: number;
  startX: number;
  startPosition: number;
  moved: boolean;
}

/** A switch whose knob is a mirror ball. Turning it on turns the lights off. */
export const DiscoSwitch = forwardRef<HTMLDivElement, DiscoSwitchProps>(function DiscoSwitch(
  { checked, defaultChecked = false, onCheckedChange, disabled, label = "Disco mode", style, ...rest },
  ref,
) {
  const [inner, setInner] = useState(defaultChecked);
  const on = checked ?? inner;
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const trackRef = useRef<HTMLButtonElement>(null);
  const loopRef = useRef<Loop | null>(null);
  const spring = useRef<Spring>({ value: on ? 1 : 0, velocity: 0 });
  const target = useRef(on ? 1 : 0);
  const drag = useRef<Drag | null>(null);
  const suppressClick = useRef(false);

  const change = (next: boolean) => {
    target.current = next ? 1 : 0;
    if (next !== on) {
      if (checked === undefined) setInner(next);
      onCheckedChange?.(next);
    }
    loopRef.current?.wake();
  };

  useEffect(() => {
    if (!drag.current) target.current = on ? 1 : 0;
    loopRef.current?.wake();
  }, [on]);

  useEffect(() => {
    const canvas = canvasRef.current!;
    const renderer = createDiscoRenderer(canvas);
    if (!renderer) return;
    const calm = matchMedia("(prefers-reduced-motion: reduce)");
    const spin = new Float32Array(9);
    let idle = 0;

    const loop = createLoop(canvas, (dt) => {
      const s = spring.current;
      stepSpring(s, target.current, drag.current?.moved ? 34 : calm.matches ? 40 : 9.5, dt);
      if (!calm.matches) idle += dt * 0.16;
      // Rolling without slipping along the groove, plus a slow idle turn.
      const roll = (s.value * 2 * SCENE.travel) / SCENE.ballRadius;
      const night = smoothstep(0.4, 1, s.value);
      ballMatrix(spin, -(idle + roll), lerp(0.02, -0.16, night), lerp(0.015, 0.05, night));
      renderer.draw({ position: s.value, night, time: idle / 0.16, spin });
      return !calm.matches || Math.abs(s.velocity) > 1e-4 || Math.abs(s.value - target.current) > 1e-4;
    });
    loopRef.current = loop;

    const observer = new ResizeObserver(() => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const { clientWidth: w, clientHeight: h } = canvas;
      if (!w || !h) return;
      renderer.resize(Math.round(w * dpr), Math.round(h * dpr));
      const scale = sceneScale(w, h);
      trackRef.current!.style.width = `${(SCENE.travel + SCENE.grooveRadius) * 2 * scale}px`;
      trackRef.current!.style.height = `${SCENE.grooveRadius * 2 * scale}px`;
      loop.wake();
    });
    observer.observe(canvas);
    return () => {
      loop.stop();
      observer.disconnect();
      loopRef.current = null;
    };
  }, []);

  const onPointerDown = (e: ReactPointerEvent<HTMLButtonElement>) => {
    suppressClick.current = false;
    if (disabled || e.button !== 0) return;
    drag.current = { id: e.pointerId, startX: e.clientX, startPosition: spring.current.value, moved: false };
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const onPointerMove = (e: ReactPointerEvent<HTMLButtonElement>) => {
    const d = drag.current;
    if (!d || d.id !== e.pointerId) return;
    const dx = e.clientX - d.startX;
    if (!d.moved && Math.abs(dx) < 4) return;
    d.moved = true;
    const run = (e.currentTarget.clientHeight / (SCENE.grooveRadius * 2)) * SCENE.travel * 2;
    target.current = clamp(d.startPosition + dx / run, 0, 1);
    loopRef.current?.wake();
  };

  const onPointerEnd = (e: ReactPointerEvent<HTMLButtonElement>) => {
    const d = drag.current;
    if (!d || d.id !== e.pointerId) return;
    drag.current = null;
    if (!d.moved) return;
    suppressClick.current = e.type === "pointerup";
    change(target.current > 0.5);
  };

  const onKeyDown = (e: KeyboardEvent<HTMLButtonElement>) => {
    if (e.key === "ArrowRight") change(true);
    else if (e.key === "ArrowLeft") change(false);
    else return;
    e.preventDefault();
  };

  return (
    <div
      ref={ref}
      {...rest}
      style={{
        position: "relative",
        width: "100%",
        aspectRatio: `${SCENE.width} / ${SCENE.height}`,
        overflow: "hidden",
        background: on ? "#130e2b" : "#e4dfd3",
        ...style,
      }}
    >
      <canvas ref={canvasRef} aria-hidden="true" style={{ display: "block", width: "100%", height: "100%" }} />
      <button
        ref={trackRef}
        type="button"
        role="switch"
        aria-checked={on}
        aria-label={label}
        disabled={disabled}
        style={track}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerEnd}
        onPointerCancel={onPointerEnd}
        onKeyDown={onKeyDown}
        onClick={() => {
          if (suppressClick.current) suppressClick.current = false;
          else change(!on);
        }}
      />
    </div>
  );
});
