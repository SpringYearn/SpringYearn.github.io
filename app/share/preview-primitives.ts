// Small, independent demonstrations of the tools' principles. All geometry is in a 640 × 400 space.
export type Sample = {
  time: number; dt: number; x: number; y: number; weight: number; take: number; age: number;
};
export type Context = CanvasRenderingContext2D;
export type Study = (ctx: Context, sample: Sample) => void;
export type Point = [number, number];

export const ink = "#202122", muted = "#414444", green = "#c2d497", paper = "#e3e2dd", teal = "#82aaa7";
export const tau = Math.PI * 2;
const { min, max } = Math;
export const mix = (a: number, b: number, t: number) => a + (b - a) * t;
export const clamp = (x: number, lo = 0, hi = 1) => max(lo, min(hi, x));
export function random(seed = 7) {
  return () => ((seed = Math.imul(1664525, seed) + 1013904223 >>> 0) / 4294967296);
}
export function disk(c: Context, x: number, y: number, r: number, fill: string | CanvasGradient) {
  c.fillStyle = fill;
  c.beginPath(); c.arc(x, y, r, 0, tau); c.fill();
}
export function ring(c: Context, x: number, y: number, r: number, stroke: string, width = 1) {
  c.strokeStyle = stroke; c.lineWidth = width;
  c.beginPath(); c.arc(x, y, r, 0, tau); c.stroke();
}
export function line(c: Context, a: Point, b: Point, color: string, width = 1) {
  c.strokeStyle = color; c.lineWidth = width;
  c.beginPath(); c.moveTo(...a); c.lineTo(...b); c.stroke();
}
export function polygon(c: Context, points: Point[], fill: string | CanvasGradient) {
  c.beginPath(); c.moveTo(...points[0]);
  for (let i = 1; i < points.length; i++) c.lineTo(...points[i]);
  c.closePath(); c.fillStyle = fill; c.fill();
}
export function glow(c: Context, x: number, y: number, radius: number, rgba: string) {
  const g = c.createRadialGradient(x, y, 0, x, y, radius);
  g.addColorStop(0, rgba); g.addColorStop(1, "transparent");
  disk(c, x, y, radius, g);
}
export function tile(width: number, height = width, readback = false) {
  const canvas = document.createElement("canvas");
  canvas.width = width; canvas.height = height;
  return canvas.getContext("2d", readback ? { willReadFrequently: true } : undefined)!;
}
export function ticks(c: Context, y: number) {
  for (let i = 0; i <= 40; i++) {
    const x = 80 + 12 * i;
    line(c, [x, y], [x, y + (i % 5 ? 4 : 9)], muted);
  }
}
