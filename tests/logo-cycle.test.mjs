import assert from "node:assert/strict";
import { test } from "node:test";
import { LogoOrientation } from "../app/logo-orientation.ts";
import { LogoPlayback, logoFrame, logoStyles, logoTilt } from "../app/logo-cycle.ts";

test("the logo cycles once per visible minute, including a smooth transition back to print", () => {
  assert.equal(new Set(logoStyles).size, 20);
  for (let i = 0; i < 20; i++) {
    const start = 3000 * i;
    assert.equal(logoFrame(start).current, i);
    assert.equal(logoFrame(start + 2000).blend, 0);
    assert.equal(logoFrame(start + 2560).blend, .5);
    const end = logoFrame(start + 2999);
    const next = logoFrame(start + 3000);
    assert.ok(end.blend > .998);
    assert.equal(end.next, (i + 1) % 20);
    assert.equal(next.current, end.next);
    assert.equal(next.blend, 0);
    assert.ok(Math.abs(end.iso - next.iso) < .00001);
  }
  assert.equal(logoFrame(48000).iso, 1);
  assert.deepEqual(logoFrame(60000), logoFrame(0));
});

test("reduced motion keeps a single cel frame, without a blend or a change in projection", () => {
  const clock = new LogoPlayback();
  const still = clock.step(0, true);
  assert.equal(logoStyles[still.current], "cel");
  assert.equal(still.blend, 0);
  assert.equal(still.iso, 0);
  for (const t of [2300, 3000, 48000, 59999, 300000]) assert.deepEqual(clock.step(t, true), still);
  clock.next(true);
  assert.equal(logoStyles[clock.step(9000, true).current], "risograph");
  assert.equal(clock.step(10000, true).blend, 0);
});

test("hover is centered and bounded, regardless of distance traveled", () => {
  assert.deepEqual(logoTilt(.5, .5), { pitch: 0, yaw: 0 });
  assert.deepEqual(logoTilt(-1, 10), { pitch: .28, yaw: -.38 });
  assert.deepEqual(logoTilt(1, 0), { pitch: -.28, yaw: .38 });
  assert.equal(logoTilt(.75, .5).yaw, -logoTilt(.25, .5).yaw);
});

test("a tap blends immediately, then gives the next style a fresh interval", () => {
  const clock = new LogoPlayback();
  clock.step(1870, false);
  clock.next(false);
  assert.equal(clock.step(190, false).blend, .5);
  assert.deepEqual(clock.step(190, false), logoFrame(3000));
  assert.equal(clock.step(2999, false).current, 1);
  assert.equal(clock.step(1, false).current, 2);
});

test("a tap during an automatic blend continues it, and rapid taps wrap in order", () => {
  const clock = new LogoPlayback();
  const midway = clock.step(2560, false);
  clock.next(false);
  assert.deepEqual(clock.step(0, false), midway);
  assert.equal(clock.step(190, false).current, 1);
  for (let i = 0; i < 19; i++) clock.next(false);
  assert.deepEqual(clock.step(18*140+380, false), logoFrame(0));
});

test("orientation starts neutral, handles wrap, noise and screen rotation, and can recalibrate", () => {
  const pose = new LogoOrientation();
  const read = (alpha, beta, gamma, angle = 0) => pose.read({ alpha, beta, gamma }, angle);
  const neutral = { x: .5, y: .5 };
  assert.equal(read(null, null, 0), undefined);
  assert.equal(read(0, NaN, 15), undefined);
  assert.deepEqual(read(359.9, 72, 0), neutral);
  assert.deepEqual(read(.1, 72, .12), neutral);
  assert.ok(read(0, 72, 12).x > .7);
  assert.ok(read(0, 60, 0).y < .3);
  assert.deepEqual(read(0, 0, -75, 90), neutral);
  assert.ok(read(0, 0, -60, 90).y < .3);
  pose.reset();
  assert.deepEqual(read(null, 40, 15), neutral);
  assert.equal(read(null, 40, 70).x, 1);
});
