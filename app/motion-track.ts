// One cancellable group per navigation. The cursor, header, video and controls
// remain live throughout. Temporary artwork never participates in hit testing.
export const settle = "cubic-bezier(.22,.76,.2,1)";
export const travel = "cubic-bezier(.36,.02,.22,1)";

// Cache tiny one-dimensional alpha ramps. This avoids compiling a gradient
// shader during the first tab handoff. The CSS versions remain the fallback.
export function primeFeathers() {
  const root = document.documentElement.style;
  if (root.getPropertyValue("--feather-up")) return;
  const canvas = document.createElement("canvas");
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  if (!ctx) return;
  for (const direction of ["up", "down", "across"]) {
    const horizontal = direction === "across";
    const reversed = direction === "down";
    canvas.width = horizontal ? 1024 : 2;
    canvas.height = horizontal ? 2 : 1024;
    const ramp = ctx.createLinearGradient(0, reversed ? 1024 : 0,
      horizontal ? 1024 : 0, horizontal || reversed ? 0 : 1024);
    ramp.addColorStop(.43, "#000");
    ramp.addColorStop(.47, "#000c");
    ramp.addColorStop(.53, "#0003");
    ramp.addColorStop(.57, "transparent");
    ctx.fillStyle = ramp;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    try {
      const image = canvas.toDataURL();
      if (image.startsWith("data:image/png")) root.setProperty("--feather-" + direction, `url("${image}")`);
    } catch { return; } // Privacy settings can disable canvas export.
  }
}

// A live viewport-sized radial mask stalls the GPU on the first route change
// on some drivers. Draw the smooth envelope once per palette, independent of
// screen resolution. Only this decorative layer is scaled, never page content.
let wave: { ink: string; canvas: HTMLCanvasElement } | undefined;
function softEdge() {
  const ink = getComputedStyle(document.documentElement).getPropertyValue("--bg").trim();
  if (wave?.ink === ink) return wave.canvas;
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 160;
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  if (!ctx || !ink) return;
  ctx.fillStyle = ink;
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.globalCompositeOperation = "destination-in";
  ctx.translate(canvas.width * .34, 0);
  ctx.scale(canvas.width * .92, canvas.height * .27);
  const edge = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
  edge.addColorStop(.32, "transparent");
  edge.addColorStop(.5, "#0002");
  edge.addColorStop(.78, "#000b");
  edge.addColorStop(1, "#000");
  ctx.fillStyle = edge;
  ctx.fillRect(-1, 0, 2, 4);
  wave = { ink, canvas };
  return canvas;
}

export class MotionTrack {
  // Read the palette before glide() starts writing transforms and mounting
  // the full-resolution still. Reading it in reveal() would flush those writes.
  private readonly edge = softEdge();
  private effects: Animation[] = [];
  private surfaces: HTMLElement[] = [];
  private origins = new Map<HTMLElement, string>();

  // A fixed pivot belongs to the layer, not to each sampled keyframe.
  pivot(node: HTMLElement, origin: string) {
    if (!this.origins.has(node)) this.origins.set(node, node.style.transformOrigin);
    node.style.transformOrigin = origin;
  }

  play(element: Element, id: string, frames: Keyframe[], duration: number, delay = 0, easing = settle) {
    const effect = element.animate(frames, { duration, delay, easing, fill: "both" });
    effect.id = id;
    this.effects.push(effect);
    return effect;
  }

  mount(element: HTMLElement, rect?: DOMRect) {
    element.inert = true;
    element.setAttribute("aria-hidden", "true");
    element.classList.add("motion-surface");
    if (rect) Object.assign(element.style, {
      left: rect.x + "px", top: rect.y + "px", width: rect.width + "px", height: rect.height + "px",
    });
    this.surfaces.push(element);
    document.body.append(element);
  }

  // The feather is rasterized once. Move it as one layer instead of repainting
  // the mask of an entire scrolling page on every frame.
  reveal(delay = 0, top = 0) {
    const veil = document.createElement("div");
    veil.className = "route-veil";
    if (this.edge) veil.append(this.edge);
    if (top > 0) veil.style.top = top + "px";
    this.mount(veil);
    this.play(veil, "soft-edge", [
      { transform: delay ? "translate3d(0,-23%,0) scaleY(1.04)" : "translate3d(0,-13%,0) scaleY(1.04)" },
      { transform: "translate3d(0,101%,0) scaleY(1)" },
    ], 285, delay, "cubic-bezier(.34,.25,.28,1)");
  }

  finish(clean: () => void) {
    void Promise.all(this.effects.map(effect => effect.finished)).then(clean, clean);
  }

  clear() {
    for (const effect of this.effects) effect.cancel();
    for (const [node, origin] of this.origins) node.style.transformOrigin = origin;
    this.origins.clear();
    for (const surface of this.surfaces) {
      surface.remove();
      const frame = surface.querySelector<HTMLCanvasElement>("canvas.route-last-frame");
      if (frame) frame.width = 0;
    }
    this.effects = [];
    this.surfaces = [];
  }
}

// A quick stretch along the direction of travel, then a smaller counter-stretch.
// Transform only the local object so its neighbours and scroll bounds stay put.
export function springIn(track: MotionTrack, node: HTMLElement, delay = 0, horizontal = 0) {
  track.pivot(node, horizontal < 0 ? "100% 50%" : "0% 50%");
  const pose = (transform: string, offset: number, easing: string): Keyframe =>
    ({ transform, offset, easing });
  const bend = horizontal ?
    `translateX(${horizontal * 18}px) scale(.91,1.055)` : "translateY(30px) scale(1.018,.84)";
  track.play(node, "liquid-settle", [
    pose(bend, 0, "cubic-bezier(.2,.68,.34,1)"),
    pose(horizontal ? "scale(1.035,.97)" : "translateY(-3px) scale(.989,1.048)", .53, "ease-in-out"),
    pose(horizontal ? "scale(.994,1.006)" : "scale(1.002,.992)", .82, "ease-out"),
    pose("none", 1, "linear"),
  ], 400, delay, "linear");
}
