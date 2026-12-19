import assert from "node:assert/strict";
import { test } from "node:test";
import { clipInk, eraseInk } from "../app/whiteboard/erase-geometry.ts";
test("a point eraser cuts the middle of a sparse segment and preserves both ends", () => {
  const runs = clipInk([[.1,.5],[.9,.5]],[[.5,.5]],19.2);
  assert.equal(runs.length,2);assert.deepEqual(runs[0][0],[.1,.5]);assert.deepEqual(runs[1].at(-1),[.9,.5]);
  assert.ok(Math.abs(runs[0].at(-1)[0]-.49)<1e-9);assert.ok(Math.abs(runs[1][0][0]-.51)<1e-9);
});
test("1920 by 1080 canvas uses the same physical eraser radius on both axes",()=>{
  const runs=clipInk([[.5,.1],[.5,.9]],[[.5,.5]],10.8);
  assert.equal(runs.length,2);
  assert.ok(Math.abs(runs[0].at(-1)[1]-.49)<1e-9);
  assert.ok(Math.abs(runs[1][0][1]-.51)<1e-9);
});
test("a fast eraser sweep removes the corridor between samples without gaps", () => {
  const runs=clipInk([[.1,.5],[.9,.5]],[[.3,.5],[.7,.5]],16);
  assert.equal(runs.length,2);assert.ok(runs[0].at(-1)[0]<.3);assert.ok(runs[1][0][0]>.7);
  assert.deepEqual(clipInk([[.2,.2],[.8,.2]],[[.5,.5]],16),[[[.2,.2],[.8,.2]]]);
});
test("crossing, dots and other authors retain correct geometry",()=>{
  assert.equal(clipInk([[.5,.2],[.5,.8]],[[.2,.5],[.8,.5]],16).length,2);
  assert.deepEqual(clipInk([[.5,.5]],[[.5,.5]],16),[]);
  const ink={id:"original",owner:"me",color:"#4d6b6f",width:3,points:[[.1,.5],[.9,.5]]};
  const change=eraseInk([ink,{...ink,id:"other",owner:"them"}],[[.5,.5]],16,"operation","me");
  assert.deepEqual(change.removed,["original"]);assert.equal(change.added.length,2);assert.ok(change.added.every(s=>s.owner==="me"));
});

test("the eraser includes the full radius near sweep bounds and leaves distant ink intact", () => {
  const trail = Array.from({length: 80}, (_, i) => [.2 + .006 * i, .5]);
  const outside = [[.12, .52], [.43, .52], [.8, .52]];
  assert.deepEqual(clipInk(outside, trail, 20), [outside]);
  assert.deepEqual(clipInk([[.4, .517]], trail, 20), []);
  const arc = clipInk([[.6, .515], [.8, .515]], trail, 20);
  assert.equal(arc.length, 1);
  assert.ok(arc[0][0][0] > trail.at(-1)[0]);
  assert.deepEqual(arc[0].at(-1), [.8, .515]);
});
