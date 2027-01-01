export interface Loop {
  /** Start drawing again after the loop went to sleep. */
  wake(): void;
  stop(): void;
}

/**
 * Animation loop that pauses while the element is off screen and sleeps once
 * `frame` returns false, so an idle component costs nothing.
 */
export function createLoop(element: Element, frame: (dt: number, time: number) => boolean): Loop {
  let id = 0;
  let last = 0;
  let awake = true;
  let visible = false;

  const tick = (now: number) => {
    id = 0;
    const dt = last ? Math.min((now - last) / 1000, 1 / 20) : 1 / 60;
    last = now;
    awake = frame(dt, now / 1000);
    schedule();
  };
  const schedule = () => {
    if (!id && awake && visible) id = requestAnimationFrame(tick);
  };
  const observer = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    last = 0;
    schedule();
  });
  observer.observe(element);

  return {
    wake() {
      if (!awake) last = 0;
      awake = true;
      schedule();
    },
    stop() {
      cancelAnimationFrame(id);
      id = -1;
      observer.disconnect();
    },
  };
}
