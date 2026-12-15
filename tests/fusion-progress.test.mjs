import{test}from'node:test';import assert from'node:assert/strict';import{execFileSync}from'node:child_process';import{createRequire}from'node:module';import{runInNewContext}from'node:vm';import{existsSync}from'node:fs';import{labExperiments}from'../app/lab-data.ts';
const require=createRequire(import.meta.url),ts=require('typescript'),exports={};const source=execFileSync('git',['show','96a5d0a693a790807c5c245048dac9b7d5d97fa3:app/lab-data.ts'],{encoding:'utf8'});runInNewContext(ts.transpileModule(source,{compilerOptions:{module:ts.ModuleKind.CommonJS}}).outputText,{exports});const before=JSON.parse(JSON.stringify(exports.labExperiments));
test('0.6.4 retains the 0.5.0 authoring milestone and all previous Fusion checkpoints', () => {
  const current = labExperiments[0], old = before[0];
  assert.equal(current.date.created, old.date.created);
  assert.equal(current.date.updated, '2026-11-22');
  assert.deepEqual(current.checkpoint, old.checkpoint);
  assert.deepEqual(current.history.slice(0, -2), old.history);
  assert.deepEqual(labExperiments.slice(1, 8), before.slice(1, 8));
  const authoring = current.history.at(-2);
  assert.equal(authoring.title.en, '0.5.0-authoring');
  assert.match(authoring.body.en, /338 local tests passed.*native Mask adapter and host checks pending/);
  assert.match(current.status.en, /0\.6\.4-width/);
  assert.match(current.body.en, /without losing your selection or simulation/);
  for (const version of ['0.3.5-perbody', '0.4.1-usability', '0.5.0-authoring', '0.6.4-width']) {
    assert.ok(existsSync(new URL('../public/lab-builds/FusionDynamics2D_v'+version+'_zh-TW_AES256.zip', import.meta.url)));
  }
});
