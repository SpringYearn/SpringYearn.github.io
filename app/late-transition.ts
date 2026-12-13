import { MotionTrack, travel } from "./motion-track";

// On a cold route, let the original page keep playing while the next segment loads.
// Only the reel needs a temporary last frame. Other matches can animate the destination itself.
export type DelayedMatch = {
  from: DOMRect;
  target: () => HTMLElement | null | undefined;
  film?: HTMLElement;
  title?: boolean;
};

function lastFrame(film: HTMLElement) {
  const video = film.querySelector("video");
  const poster = film.querySelector("img");
  const image = video && video.readyState >= 2 ? video : poster;
  if (!image) return;
  const canvas = document.createElement("canvas");
  canvas.width = image instanceof HTMLVideoElement ? image.videoWidth : image.naturalWidth;
  canvas.height = image instanceof HTMLVideoElement ? image.videoHeight : image.naturalHeight;
  const context = canvas.getContext("2d");
  if (context && canvas.width && canvas.height) {
    try {
      context.drawImage(image, 0, 0);
      canvas.className = "route-last-frame";
      return canvas;
    } catch { /* A detached mobile video can lose its decoded frame. */ }
  }
  // Keep the same sweep when the browser can't draw the video to canvas.
  if (!poster) return;
  const still = poster.cloneNode(false) as HTMLImageElement;
  still.className = "route-last-frame";
  return still;
}

// The live destination is already in layout. Its transform runs in parallel
// with the unscaled source pixels, so the last reel frame never jumps.
export function glide(track: MotionTrack, match: DelayedMatch, target: HTMLElement, to: DOMRect) {
  const { from, film } = match;
  const dx = from.x - to.x, dy = from.y - to.y;
  const sx = from.width / to.width, sy = from.height / to.height;
  const pose = (p: number, stretch: number, offset: number, easing: string) => ({
    offset, easing,
    transform: `translate3d(${dx * p}px,${dy * p}px,0) scale(${(1 + (sx - 1) * p) * stretch},${(1 + (sy - 1) * p) / stretch})`,
  });
  // On a phone both 16:9 frames fill the same column, sometimes landing
  // only a few pixels apart. Lift from the centre before settling in place.
  const close = film && matchMedia("(max-width: 760px)").matches &&
    Math.abs(dy) < to.height * .65 && Math.abs(sx - 1) < .1;
  const centered = (p: number, x: number, y: number, lift: number) => {
    const left = dx * p + to.width * (1 - x) / 2;
    const top = dy * p + to.height * (1 - y) / 2 - lift;
    return `translate3d(${left}px,${top}px,0) scale(${x},${y})`;
  };
  const frames = close ? [
    pose(1, 1, 0, "cubic-bezier(.24,.7,.26,1)"),
    {
      offset: .32, easing: "cubic-bezier(.3,.04,.23,1)",
      transform: centered(.6, .92, .89, Math.min(26, to.height * .12)),
    },
    {
      offset: .74, easing: "ease-in-out",
      transform: centered(0, 1.018, 1.03, -3),
    },
    pose(0, 1, 1, "linear"),
  ] : [
    pose(1, 1, 0, travel),
    pose(.045, .97, .65, "ease-out"),
    pose(0, 1.009, .84, "ease-in-out"),
    pose(0, 1, 1, "linear"),
  ];
  const duration = film ? 450 : 375;
  if (match.title) {
    // A title can travel into a card with overflow:hidden. Lift just its text
    // above the feather until the real heading is in position.
    const style = getComputedStyle(target);
    const label = document.createElement("span");
    label.className = "route-title-flight";
    label.textContent = target.textContent;
    for (const prop of ["font-family","font-size","font-weight","line-height","letter-spacing","color","text-wrap"]) {
      label.style.setProperty(prop, style.getPropertyValue(prop));
    }
    track.mount(label, to);
    track.play(label, "route-glide", frames, duration, 0, "linear");
    track.play(target, "route-title-reserve", [{ color: "transparent" }, { color: "transparent" }], duration);
    return;
  }
  track.pivot(target, "0 0");
  track.play(target, "route-glide", frames, duration, 0, "linear");
  const still = film && lastFrame(film);
  if (!still) return;
  // Translate a fixed feather and counter-translate its pixels. This gives
  // the same 230% mask sweep without repainting the full HD frame each tick.
  const stage = document.createElement("div");
  const curtain = document.createElement("div");
  curtain.className = "reel-curtain";
  curtain.append(still);
  stage.append(curtain);
  track.mount(stage, to);
  track.play(stage, "reel-handoff", frames, duration, 0, "linear");
  const sweep = (dy: number) => [{ transform: "translateY(0)" }, { transform: `translateY(${dy}%)` }];
  track.play(curtain, "reel-edge", sweep(-130 / 2.3), 205, duration - 205);
  track.play(still, "reel-counter", sweep(130), 205, duration - 205);
}
