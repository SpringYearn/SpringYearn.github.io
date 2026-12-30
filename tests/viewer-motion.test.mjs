import assert from "node:assert/strict";
import { test } from "node:test";
import { previewFrame } from "../app/work/viewer-motion.ts";

const source = { left: 80, top: 100, width: 640, height: 360 };
test("contained artwork moves from the visible portrait, excluding its blank margins", () => {
  const portrait = { left: 440, top: 90, width: 480, height: 720 };
  assert.deepEqual(previewFrame(source, portrait, false), {
    transform: "translate(-280px, -170px) scale(0.5)",
    clipPath: "inset(0% 0%)",
  });
});
test("a cropped preview reveals the missing edges without stretching", () => {
  const art = { left: 200, top: 90, width: 960, height: 720 };
  const frame = previewFrame(source, art, true);
  assert.equal(frame.clipPath, "inset(12.5% 0%)");
  assert.equal(frame.transform, `translate(-280px, -170px) scale(${2 / 3})`);
});
test("a smaller viewer can return to a larger gallery image", () => {
  const art = { left: 200, top: 90, width: 320, height: 180 };
  assert.equal(previewFrame(source, art, false).transform, "translate(40px, 100px) scale(2)");
});
