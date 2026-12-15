import { createStudy, type Sample } from "./preview-studies";

// One playback clock per visible preview. The exported SVG remains the poster and share image.
export function mountPreview(canvas: HTMLCanvasElement, id: string) {
  const ctx = canvas.getContext("2d", { alpha: false });
  const surface = canvas.parentElement;
  if (!ctx || !surface) return;
  const draw = createStudy(id);
  if (!draw) return;
  const sample: Sample = { time: 1.35, dt: 0, x: 320, y: 200, weight: 0, take: 0, age: Infinity };
  let frame = 0, last = 0, visible = false, paused = true;
  let over = false, x = 320, y = 200, hold = 0;
  const events = new AbortController();
  const { signal } = events;

  function request() {
    if (!frame && visible && !document.hidden) frame = requestAnimationFrame(tick);
  }
  function stop() {
    cancelAnimationFrame(frame);
    frame = last = 0;
  }
  const tick = (now: number) => {
    frame = 0;
    if (!visible || document.hidden) return;
    const dt = paused || !last ? 0 : Math.min(.05, (now - last) / 1000);
    last = now;
    const ease = paused ? 1 : 1 - Math.exp(-13 * dt);
    sample.time += dt;
    sample.dt = dt;
    sample.age += dt;
    hold = Math.max(0, hold - dt);
    sample.x += (x - sample.x) * ease;
    sample.y += (y - sample.y) * ease;
    sample.weight += ((over || hold > 0 ? 1 : 0) - sample.weight) * ease;
    draw(ctx, sample);
    if (!canvas.hasAttribute("data-ready")) canvas.dataset.ready = "";
    if (!paused) request();
  };
  const resize = new ResizeObserver(([entry]) => {
    const width = entry.contentRect.width;
    if (!width) return;
    const pixels = Math.ceil(width * devicePixelRatio);
    if (canvas.width !== pixels) {
      canvas.width = pixels;
      canvas.height = Math.round(pixels * 5 / 8);
    }
    ctx.setTransform(canvas.width / 640, 0, 0, canvas.height / 400, 0, 0);
    request();
  });
  const intersection = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    if (visible) request();
    else stop();
  });
  const aim = (event: PointerEvent) => {
    const rect = canvas.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) return;
    x = Math.max(0, Math.min(640, (event.clientX - rect.left) * 640 / rect.width));
    y = Math.max(0, Math.min(400, (event.clientY - rect.top) * 400 / rect.height));
    over = true;
    request();
  };
  const leave = () => { over = false; };
  surface.addEventListener("pointermove", aim, { signal, passive: true });
  surface.addEventListener("pointerdown", aim, { signal, passive: true });
  surface.addEventListener("pointerleave", leave, { signal });
  surface.addEventListener("pointercancel", leave, { signal });
  document.addEventListener("visibilitychange", () => document.hidden ? stop() : request(), { signal });
  // Observe the fixed preview frame. Updating the canvas backing size can
  // otherwise change its own fractional height during the same WebKit layout.
  resize.observe(surface);
  intersection.observe(canvas);

  return {
    pause(next: boolean) {
      // A paused clock never consumes the keyboard/touch hold. Explicitly
      // playing again releases the position, keeping the selected variation.
      if (paused && !next) {
        hold = 0;
        over = false;
      }
      paused = next;
      stop();
      request();
    },
    step(key: string) {
      if (key === "ArrowLeft") x = Math.max(0, x - 44);
      if (key === "ArrowRight") x = Math.min(640, x + 44);
      if (key === "ArrowUp") y = Math.max(0, y - 36);
      if (key === "ArrowDown") y = Math.min(400, y + 36);
      hold = 2.5;
      request();
    },
    trigger() {
      sample.take++;
      sample.age = 0;
      sample.x = x;
      sample.y = y;
      sample.weight = 1;
      hold = 2;
      request();
    },
    destroy() {
      events.abort();
      intersection.disconnect();
      resize.disconnect();
      stop();
    },
  };
}
