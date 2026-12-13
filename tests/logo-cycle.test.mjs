import assert from "node:assert/strict";
import { test } from "node:test";
import { logoFrame, logoStyles, logoTilt } from "../app/logo-cycle.ts";

test("the logo cycles once per visible minute, including a smooth transition back to print", () => {
  assert.equal(new Set(logoStyles).size, 20);
  for (let i = 0; i < 20; i++) {
    const start = 3000 * i;
    assert.equal(logoFrame(start, false).current, i);
    assert.equal(logoFrame(start + 2000, false).blend, 0);
    assert.equal(logoFrame(start + 2560, false).blend, .5);
    const end = logoFrame(start + 2999, false);
    const next = logoFrame(start + 3000, false);
    assert.ok(end.blend > .998);
    assert.equal(end.next, (i + 1) % 20);
    assert.equal(next.current, end.next);
    assert.equal(next.blend, 0);
    assert.ok(Math.abs(end.iso - next.iso) < .00001);
  }
  assert.equal(logoFrame(48000, false).iso, 1);
  assert.deepEqual(logoFrame(60000, false), logoFrame(0, false));
});

test("reduced motion keeps a single cel frame, without a blend or a change in projection", () => {
  const still = logoFrame(0, true);
  assert.equal(logoStyles[still.current], "cel");
  assert.equal(still.blend, 0);
  assert.equal(still.iso, 0);
  for (const t of [2300, 3000, 48000, 59999, 300000]) assert.deepEqual(logoFrame(t, true), still);
});

test("hover is centered and bounded, regardless of distance traveled", () => {
  assert.deepEqual(logoTilt(.5, .5), { pitch: 0, yaw: 0 });
  assert.deepEqual(logoTilt(-1, 10), { pitch: .14, yaw: -.19 });
  assert.deepEqual(logoTilt(1, 0), { pitch: -.14, yaw: .19 });
  assert.equal(logoTilt(.75, .5).yaw, -logoTilt(.25, .5).yaw);
});
