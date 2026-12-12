import assert from "node:assert/strict";
import { readFileSync, statSync } from "node:fs";
import { test } from "node:test";
import { workPageIds } from "../app/portfolio-data.ts";
import { projectFiles } from "../app/project-files/files.ts";
import { labExperiments } from "../app/lab-data.ts";

const file = path => new URL("../out/" + path, import.meta.url);
const read = path => readFileSync(file(path), "utf8");

test("static navigation can fetch every route segment without a document reload", () => {
  const routes = [
    "", "work/", "resources/", "whiteboard/", "project-files/", "lab/",
    ...workPageIds.map(id => `work/${id}/`),
    ...projectFiles.map(({ id }) => `project-files/${id}/`),
    ...projectFiles.map(({ id }) => `share/project-files/${id}/`),
    ...labExperiments.map(({ id }) => `share/lab/${id.toLowerCase()}/`),
  ];
  for (const route of routes) {
    const tree = read(route + "__next._tree.txt").split("\n").find(line => line.startsWith("0:"));
    assert.ok(tree, route);
    let segment = JSON.parse(tree.slice(2)).tree.slots.children;
    const parts = ["__next"];
    while (segment) {
      parts.push(segment.param ? `$${segment.param.type}$${segment.name}` : segment.name);
      const request = route + parts.join(".") + ".txt";
      assert.ok(statSync(file(request)).size, request);
      segment = segment.slots?.children;
    }
    assert.equal(parts.at(-1), "__PAGE__", route);
  }
});

test("direct and hub resource links have consistent destinations", () => {
  for (const path of ["resources", "lab", "project-files"]) {
    const html = read(path + "/index.html");
    for (const section of ["lab", "project-files"]) {
      assert.ok(html.includes(`href="/resources/#${section}"`), path + " to " + section);
    }
  }
  assert.match(read("404.html"), /id="missing-title"/);
  assert.match(read("404.html"), /href="\/"/);
});
