import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { runInNewContext } from "node:vm";
import { labExperiments } from "../app/lab-data.ts";

const baseline = "a52e1092993e70daf58749132c5734a54895f3fe";
const prior = "7635eb7e80fb6225af42ab1050b23209563497ff";
const gitFile = (path, revision = baseline) => execFileSync("git", ["show", revision + ":" + path], { encoding: "utf8" });
const read = path => readFileSync(new URL("../" + path, import.meta.url), "utf8");

test("all eight original records and the full checkpoint survive the new LAB progress", () => {
  const home = gitFile("app/page.tsx");
  const original = home.slice(home.indexOf("const labExperiments = ["), home.indexOf("\nconst displayWords"));
  const evaluate = code => JSON.parse(JSON.stringify(runInNewContext(code + "\nlabExperiments;")));
  const records = labExperiments;
  const previous = evaluate(original);
  assert.equal(records.length, 17);
  for (let index = 1; index < 8; index++) {
    for (const field of ["id", "title", "type", "status", "body"]) assert.deepEqual(records[index][field], previous[index][field]);
  }
  const { checkpoint, history, ...current } = records[0];
  assert.ok(history.length > 0);
  assert.deepEqual({ ...current, ...checkpoint }, previous[0]);
  assert.match(checkpoint.body.en, /0\.3\.5-perbody/);
  assert.match(checkpoint.body.en, /158 tests pass/);
  assert.equal(current.status.en, "0.8.1-performance");
  assert.match(history.at(-3).body.en, /338 local tests passed/);
  assert.match(history.at(-2).body.en, /side grips/);
  assert.equal(records[8].title, "SY_Handwriter");
  assert.match(records[8].history.at(-2).title.en, /0\.5\.0/);
  assert.match(records[8].history.at(-2).body.en, /62 local checks passed, host validation pending/);
  assert.match(records[8].body.en, /independently in frames or seconds/);
  assert.equal(records[9].title, "Nebulosity Resolve");
  assert.match(records[9].history.at(-3).body.en, /52 native frames passed, real-footage tracking checks pending/);
  assert.match(records[9].status.en, /^0\.9\.0/);
  assert.deepEqual(records.slice(10).map(project => project.title), [
    "CurveDrag OFX", "SY_WarpChroma", "SY Render", "AtmosForge",
    "Valorant Replay Studio", "SY Plugin Manager", "CityFoundry",
  ]);
  assert.match(records[10].status.en, /^0\.6\.0/);
  assert.match(records[11].body.en, /Fusion Fuse, a DCTL/);
  assert.deepEqual(records.filter(p => p.platform === "blender").map(p => p.id), ["LAB-13", "LAB-14", "LAB-15"]);
  for (const project of records.slice(13)) {
    assert.equal(project.date.updated, project.history.at(-1).date);
  }
});

test("V.157 updates nine projects without changing any other LAB record or download", () => {
  const previous = JSON.parse(gitFile("app/lab/builds.json", prior));
  const builds = JSON.parse(read("app/lab/builds.json"));
  const updated = Object.keys(previous).filter(id => previous[id].originalFilename !== builds[id]?.originalFilename);
  assert.deepEqual(updated, ["LAB-01", "LAB-09", "LAB-10", "LAB-11", "LAB-13", "LAB-14", "LAB-15", "LAB-16", "LAB-17"]);
  const data = gitFile("app/lab-data.ts", prior);
  const declaration = data.slice(data.indexOf("export const labExperiments"))
    .replace("export const labExperiments: LabExperiment[]", "const labExperiments");
  const records = JSON.parse(runInNewContext(declaration + "\nJSON.stringify(labExperiments)"));
  assert.equal(records.length, labExperiments.length);
  for (const [i, project] of labExperiments.entries()) {
    const { id, date, history, status } = project;
    assert.equal(id, records[i].id);
    if (!updated.includes(id)) {
      assert.deepEqual(project, records[i]);
      assert.deepEqual(builds[id], previous[id]);
      continue;
    }
    assert.equal(date.created, records[i].date.created);
    assert.ok(date.updated > records[i].date.updated);
    assert.deepEqual(history.slice(0, -1), records[i].history, id + " history changed");
    assert.equal(history.at(-1).date, date.updated);
    const release = status.en.split(" / ")[0];
    assert.ok(builds[id].originalFilename.includes(id === "LAB-16" ? date.updated : release), id);
    for (const locale of ["en", "zh"]) {
      assert.ok(status[locale].startsWith(release), id);
      if (id !== "LAB-16") assert.ok(history.at(-1).title[locale].startsWith(release), id);
    }
  }
});

test("V.159 extends V.158 without changing existing releases or date automation", () => {
  const before = JSON.parse(gitFile("site-history.json", "6fb32835e28073a892cf1c6e5b1646e6784ef792"));
  const after = JSON.parse(read("site-history.json"));
  assert.equal(after.releases[0].version, "V.159");
  assert.equal(after.releases[0].date, "2026-12-30");
  for (const locale of ["en", "zh"]) assert.deepEqual(after.latestUpdate[locale], after.releases[0][locale]);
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
