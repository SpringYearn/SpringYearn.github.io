// This order is also the style index passed to the fragment shader.
export const logoStyles = [
  "halftone", "rgb", "cel", "risograph", "glitch", "vhs", "chrome", "glass", "grain", "pixel",
  "duotone", "collage", "impasto", "ascii", "thermal", "bloom", "isometric", "engraving", "fisheye", "watercolor",
] as const;

export const interval = 3000;
export const blendDuration = 880;
export const cycleLength = interval * logoStyles.length;

export function logoFrame(elapsed: number, reduced: boolean) {
  const time = reduced ? logoStyles.indexOf("cel") * interval : elapsed % cycleLength;
  const current = Math.floor(time / interval);
  const next = (current + 1) % logoStyles.length;
  const remaining = interval - time % interval;
  const blend = Math.max(0, 1 - remaining / blendDuration);
  const ease = blend * blend * (3 - 2 * blend);
  const iso = logoStyles[current] === "isometric" ? 1 - ease :
    logoStyles[next] === "isometric" ? ease : 0;
  return { current, next, time, blend, iso, remaining };
}

// Absolute position, not accumulated movement. The mark cannot be spun or dragged away.
export function logoTilt(x: number, y: number) {
  const unit = (n: number) => Math.max(-1, Math.min(1, n * 2 - 1));
  return { pitch: unit(y) * .14, yaw: unit(x) * .19 };
}
