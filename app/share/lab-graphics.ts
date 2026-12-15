// Geometry shared by the interactive drawings and their static link previews.
export const springStrokes = [
  "M235 101 Q325 100 412 91", "M249 142 Q330 139 398 134", "M196 187 Q308 182 445 172",
  "M330 59 Q304 210 166 270", "M348 178 Q407 249 481 255",
  "M261 225 Q263 267 262 337", "M261 225 L382 219 Q382 277 376 334",
  "M263 276 L378 272", "M263 329 L376 325",
];

export const testBars = ["#e3e2dd", "#d8c57d", "#82aaa7", "#c2d497", "#c88c99", "#bd735d", "#6879a2"];
export const tones = ["#34474d", "#536d70", "#87a8a2", "#bad09a", "#eef1dd"];

// Interpolate the luminance weight at each shared edge so adjacent cells
// stay connected while the highlights or shadows are pulled along the path.
export function warpGrid(x: number, y: number, dark: number) {
  return Array.from({length: 6}, (_, row) => {
    const luma = row / 5;
    const weight = luma + (1 - 2*luma)*dark;
    return Array.from({length: 81}, (_, col): [number, number] => {
      const t=col/80, a=1-t, k=3*t*a;
      const u=80*a*a*a+k*(a*x+t*450)+560*t*t*t;
      const source=80+480*t;
      return [source+(u-source)*weight,110+36*row+weight*k*(y-200)*(a-t)];
    });
  });
}
