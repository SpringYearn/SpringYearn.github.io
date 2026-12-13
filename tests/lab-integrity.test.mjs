import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { runInNewContext } from "node:vm";
import { labExperiments } from "../app/lab-data.ts";

const baseline = "a52e1092993e70daf58749132c5734a54895f3fe";
const gitFile = path => execFileSync("git", ["show", baseline + ":" + path], { encoding: "utf8" });
const read = path => readFileSync(new URL("../" + path, import.meta.url), "utf8");

test("all eight original records and the full checkpoint survive the new LAB progress", () => {
  const home = gitFile("app/page.tsx");
  const original = home.slice(home.indexOf("const labExperiments = ["), home.indexOf("\nconst displayWords"));
  const evaluate = code => JSON.parse(JSON.stringify(runInNewContext(code + "\nlabExperiments;")));
  const records = labExperiments;
  const previous = evaluate(original);
  assert.equal(records.length, 13);
  for (let index = 1; index < 8; index++) {
    for (const field of ["id", "title", "type", "status", "body"]) assert.deepEqual(records[index][field], previous[index][field]);
  }
  const { checkpoint, history, ...current } = records[0];
  assert.ok(history.length > 0);
  assert.deepEqual({ ...current, ...checkpoint }, previous[0]);
  assert.match(checkpoint.body.en, /0\.3\.5-perbody/);
  assert.match(checkpoint.body.en, /158 tests pass/);
  assert.match(current.body.en, /0\.5\.0-authoring/);
  assert.match(current.body.en, /338 passing local tests/);
  assert.match(current.body.en, /Resolve host validation remain pending/);
  assert.equal(records[8].title, "SY_Handwriter");
  assert.match(records[8].body.en, /0\.5\.0/);
  assert.match(records[8].body.en, /62 passing local checks/);
  assert.match(records[8].body.en, /still need host validation/);
  const previousData = execFileSync("git", ["show", "53b119d8967a148edf31465dde8ce51ff47581fc:app/lab-data.ts"], { encoding: "utf8" });
  const previousHistories = JSON.parse(runInNewContext(previousData.slice(previousData.indexOf("export const labExperiments")).replace("export const labExperiments: LabExperiment[]", "const labExperiments") + "\nJSON.stringify(labExperiments)"));
  for (const project of previousHistories) {
    const updated = records.find(record => record.id === project.id);
    assert.deepEqual(updated.history.slice(0, project.history.length), project.history, project.id + " history changed");
  }
  assert.equal(records[9].title, "Nebulosity Resolve");
  assert.match(records[9].body.en, /52 native 1080p frames passed/);
  assert.match(records[9].body.en, /real footage remains unverified/);
  assert.deepEqual(records.slice(10).map(project => project.title), ["CurveDrag OFX", "SY_WarpChroma", "SY Render"]);
  assert.match(records[10].body.en, /15 core checks and 88 mock-host checks/);
  assert.equal(records[11].status.en, "Source prototype / build pending");
  assert.equal(records[12].platform, "blender");
});

test("V.146 extends V.145 without changing existing releases or date automation", () => {
  const before = JSON.parse(execFileSync("git", ["show", "68dc309cd5628d0717d2bd36a8ea6319c2239cc8:site-history.json"], { encoding: "utf8" }));
  const after = JSON.parse(read("site-history.json"));
  assert.equal(after.releases[0].version, "V.146");
  assert.deepEqual(after.releases.slice(1), before.releases);
  for (const key of ["initialLastUpdated", "previousReleaseCommit", "timeZone"]) {
    assert.equal(after[key], before[key]);
  }
  for(const path of ["app/archive-transition.tsx","app/device-tilt-control.tsx"]){
    const unwrapped=read(path).replace(/^import \{ Localized \} from .*;\r?\n/m,"").replaceAll("<Localized>{","").replaceAll("}</Localized>","");
    assert.equal(unwrapped.replaceAll("\r\n","\n"),gitFile(path).replaceAll("\r\n","\n"),path+" logic changed unexpectedly");
  }
  assert.match(read("app/visitor-count.ts"), /const VISITOR_BASELINE = 3280/);
  for (const path of ["scripts/build-github.mjs", "app/interaction-audio.tsx", "app/cursor-trail.tsx", "app/pointer-burst.tsx"]) {
    assert.equal(read(path).replaceAll("\r\n", "\n"), gitFile(path).replaceAll("\r\n", "\n"), path + " changed unexpectedly");
  }
});

test("homepage is an entrance and all LAB navigation resolves to existing routes", () => {
  const home = read("app/page.tsx");
  assert.doesNotMatch(home, /labExperiments\.map|className="lab-grid"/);
  assert.match(read("app/project-files-gateway.tsx"), /href="\/resources"/);
  assert.match(read("app/layout.tsx"), /<SiteHeader \/>/);
  const lab = read("app/lab/lab-content.tsx");
  const header = read("app/header-controls.tsx");
  assert.match(header, /selectResource\(null\)/);
  for (const href of ["/#top", "/work/", "/resources/", "/whiteboard/", "/#contact"]) assert.ok(header.includes('"' + href + '"'));
  assert.match(lab, /const CardDownload = memo\(LabDownload\)/);
  assert.match(lab, /<CardDownload project=\{experiment\} language=\{language\} recordDownload=\{recordDownload\}/);
});
