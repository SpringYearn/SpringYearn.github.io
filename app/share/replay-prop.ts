import type { Point } from "./preview-primitives";

// One flat silhouette for the interactive rig and its SVG poster.
// Coordinates start at the shoulder, in hundredths of a scene unit.
export const rifleColor = "#172225";
export const rifleProfile: Point[] = [
  [0,-5],[15,-5],[25,-2],[31,-7],[84,-7],[87,-2],
  [103,-2],[103,-4],[112,-4],[112,4],[103,4],[103,2],[87,2],[81,6],
  [58,6],[61,17],[68,27],[58,31],[51,20],[46,6],
  [39,6],[36,17],[28,16],[31,6],[19,4],[0,12],
];
