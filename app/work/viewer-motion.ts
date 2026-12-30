// Map the full-size artwork onto the pixels actually visible in its thumbnail.
// A contained portrait has empty margins. A cover preview crops the artwork.
export function previewFrame(from: DOMRectReadOnly, to: DOMRectReadOnly, cover: boolean) {
  const x = from.left + from.width / 2 - (to.left + to.width / 2);
  const y = from.top + from.height / 2 - (to.top + to.height / 2);
  const sx = from.width / to.width;
  const sy = from.height / to.height;
  const scale = cover ? Math.max(sx, sy) : Math.min(sx, sy);
  const crop = (ratio: number) => Math.max(0, 1 - ratio / scale) * 50;
  return {
    transform: `translate(${x}px, ${y}px) scale(${scale})`,
    clipPath: `inset(${crop(sy)}% ${crop(sx)}%)`,
  };
}

const expanded = { transform: "none", clipPath: "inset(0% 0%)" };

export function viewerMotion(
  media: HTMLImageElement | HTMLVideoElement,
  origin: HTMLElement,
  backdrop: HTMLElement,
  button: HTMLElement,
) {
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const image = media instanceof HTMLImageElement ? media : null;
  const canMove = () => !reduced.matches && typeof media.animate === "function";
  const timing = { duration: 360, easing: "cubic-bezier(.2,.75,.18,1)" };
  const animations: Animation[] = [];
  let closing = false;

  function thumbnail() {
    const from = origin.getBoundingClientRect();
    const to = media.getBoundingClientRect();
    if (!from.width || !from.height || !to.width || !to.height) return null;
    return previewFrame(from, to, getComputedStyle(origin).objectFit === "cover");
  }

  function enter() {
    if (closing) return;
    if (image) {
      if (!image.naturalWidth) return;
      image.style.setProperty("--art-ratio", String(image.naturalWidth / image.naturalHeight));
    }
    if (!canMove()) return;
    const start = thumbnail();
    if (start) animations.push(media.animate([start, expanded], timing));
  }

  // Dim the page immediately, even if the artwork still needs to load.
  if (canMove()) {
    const fade = [{ opacity: 0 }, { opacity: 1 }];
    animations.push(backdrop.animate(fade, timing), button.animate(fade, timing));
  }
  if (image && !image.complete) image.addEventListener("load", enter, { once: true });
  else enter();

  return {
    close(done: () => void) {
      if (closing) return;
      closing = true;
      if (!animations.length || !canMove()) return done();

      // Sample an interrupted move before clearing it. The destination can
      // change while open (rotation, resizing, or late layout on the page).
      const { transform, clipPath } = getComputedStyle(media);
      const start = { transform, clipPath: clipPath === "none" ? expanded.clipPath : clipPath };
      const opacity = getComputedStyle(backdrop).opacity;
      const duration = Math.max(90, 260 * Number(opacity));
      for (const a of animations) a.cancel();
      const end = !image || image.naturalWidth ? thumbnail() : null;
      const exit = { duration, easing: "cubic-bezier(.4,0,.2,1)", fill: "forwards" as const };
      const fade = [{ opacity }, { opacity: "0" }];
      const dim = backdrop.animate(fade, exit);
      animations.push(dim, button.animate(fade, { ...exit, duration: duration * .6 }));
      if (end) animations.push(media.animate([start, end], exit));
      dim.onfinish = done;
    },
    dispose() {
      image?.removeEventListener("load", enter);
      for (const a of animations) a.cancel();
    },
  };
}
