// This order is also the style index passed to the fragment shader.
export const logoStyles = [
  "halftone", "rgb", "cel", "risograph", "glitch", "vhs", "chrome", "glass", "grain", "pixel",
  "duotone", "collage", "impasto", "ascii", "thermal", "bloom", "isometric", "engraving", "fisheye", "watercolor",
] as const;

export const interval = 3000;
export const blendDuration = 880;
export const cycleLength = interval * logoStyles.length;

export function logoFrame(elapsed: number) {
  const time = elapsed % cycleLength;
  const current = Math.floor(time / interval);
  const next = (current + 1) % logoStyles.length;
  const remaining = interval - time % interval;
  const blend = Math.max(0, 1 - remaining / blendDuration);
  const ease = blend * blend * (3 - 2 * blend);
  const iso = logoStyles[current] === "isometric" ? 1 - ease :
    logoStyles[next] === "isometric" ? ease : 0;
  return { current, next, time, blend, iso, remaining };
}

// Auto-play and clicks share the same continuous blend, including the camera tilt.
// A click skips the remaining hold. Extra clicks shorten the queue's transitions.
export class LogoPlayback {
  private time = 0;
  private pending = 0;
  private still = logoStyles.indexOf("cel");

  next(reduced: boolean) {
    if (reduced) this.still = (this.still + 1) % logoStyles.length;
    else this.pending++;
  }

  step(delta: number, reduced: boolean) {
    if (reduced) return logoFrame(this.still * interval);
    while (this.pending > 0) {
      const end = (Math.floor(this.time / interval) + 1) * interval;
      this.time = Math.max(this.time, end - blendDuration);
      const speed = blendDuration / (this.pending > 1 ? 140 : 380);
      const left = (end - this.time) / speed;
      if (delta < left) {
        this.time = Math.min(end - .0001, this.time + delta * speed);
        return logoFrame(this.time);
      }
      this.pending--;
      this.time = end % cycleLength;
      delta -= left;
    }
    this.time = (this.time + delta) % cycleLength;
    return logoFrame(this.time);
  }
}

// Absolute position, not accumulated movement. The mark cannot be spun or dragged away.
export function logoTilt(x: number, y: number) {
  const unit = (n: number) => Math.max(-1, Math.min(1, n * 2 - 1));
  return { pitch: unit(y) * .28, yaw: unit(x) * .38 };
}
