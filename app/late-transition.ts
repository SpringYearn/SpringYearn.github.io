// On a cold route, let the original page keep playing while the next segment loads.
// Only the reel needs a temporary last frame. Other matches can animate the destination itself.
export type DelayedMatch = {
  path: string;
  from: DOMRect;
  target: () => HTMLElement | null | undefined;
  film?: HTMLElement;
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
  if (!context || !canvas.width || !canvas.height) return;
  try { context.drawImage(image, 0, 0); }
  catch { return; }
  canvas.className = "route-last-frame";
  canvas.setAttribute("aria-hidden", "true");
  return canvas;
}

export function glide(match: DelayedMatch) {
  const target = match.target();
  if (!target?.animate) return;
  const to = target.getBoundingClientRect();
  if (!to.width || !to.height || to.bottom <= 68 || to.top >= innerHeight) return;
  const { from, film } = match;
  const still = film && lastFrame(film);
  const move = `translate(${from.left - to.left}px,${from.top - to.top}px) scale(${from.width / to.width},${from.height / to.height})`;
  const timing = { duration: film ? 465 : 350, easing: "cubic-bezier(.25,.74,.2,1)" };
  const animation = target.animate([
    { transformOrigin: "0 0", transform: move },
    { transformOrigin: "0 0", transform: "none" },
  ], timing);
  animation.id = "route-glide";
  if (!still) return () => animation.cancel();
  Object.assign(still.style, {
    left: to.left + "px", top: to.top + "px", width: to.width + "px", height: to.height + "px",
  });
  document.body.append(still);
  const wipe = still.animate({
    transform: [move, "none"],
    clipPath: ["inset(0)", "inset(0)", "inset(0 0 32%)", "inset(0 0 100%)"],
  }, timing);
  const remove = () => { still.remove(); still.width = 0; };
  wipe.finished.then(remove, remove);
  return () => { animation.cancel(); wipe.cancel(); remove(); };
}
