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

test("each illustrated choice has one matching compact tab and the marker follows the active list", () => {
  const hub = read("resources/index.html");
  const ids = ["project-files", "lab"];
  for (const active of ids) {
    const page = read(active + "/index.html");
    const tabs = [...page.matchAll(/<a\b[^>]*class="resource-tab [^"]+"[^>]*>[\s\S]*?<\/a>/g)];
    assert.equal(tabs.length, ids.length);
    for (const [index, id] of ids.entries()) {
      const label = hub.match(new RegExp('<span[^>]*id="resource-label-' + id + '"[^>]*>([^<]+)</span>'))?.[1];
      const tab = tabs[index][0];
      assert.ok(label && tab.includes(`class="resource-tab-label">${label}</span>`));
      assert.ok(tab.includes(`href="/resources/#${id}"`));
      assert.ok(tab.includes('class="resource-tab-symbol"'));
      assert.equal(tab.includes('aria-current="page"'), active === id);
      assert.equal(tab.includes('class="resource-marker"'), active === id);
    }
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

test("one shared header follows every page, including direct LAB and project links", () => {
  for (const [path, section] of [
    ["", null], ["work/", "work"], ["work/02/", "work"], ["whiteboard/", "whiteboard"],
    ["resources/", "resources"], ["lab/", "resources"], ["project-files/", "resources"],
    ["project-files/need-2/", "resources"], ["share/lab/lab-01/", "resources"],
  ]) {
    const html = read(path + "index.html");
    assert.equal((html.match(/<header class="site-header"/g) ?? []).length, 1, path);
    const nav = html.match(/<header class="site-header">([\s\S]*?)<\/header>/)?.[1];
    assert.ok(nav, path);
    const active = [...nav.matchAll(/<a\b[^>]*aria-current="page"[^>]*>/g)];
    if (section) {
      assert.equal(active.length, 1, path);
      assert.ok(active[0][0].includes('href="/' + section + '/"'), path);
    } else assert.equal(active.length, 0, path);
  }
});

test("each LAB card has a direct detail link and keeps project notes inside the detail page", () => {
  const cards = [...read("lab/index.html").matchAll(/<article class="lab-card"[^>]*>[\s\S]*?<\/article>/g)];
  assert.equal(cards.length, labExperiments.length);
  const directions = new Set();
  for (const project of labExperiments) {
    const id = project.id.toLowerCase();
    const card = cards.find(([html]) => html.includes('id="' + id + '"'))?.[0];
    assert.ok(card);
    const link = card.match(/<a\b[^>]*class="lab-card-link"[^>]*>[\s\S]*?<\/a>/)?.[0];
    assert.ok(link?.includes('href="/share/lab/' + id + '/"'), id);
    assert.doesNotMatch(link, /<(?:details|summary|button|dialog)\b/);
    const page = read("share/lab/" + id + "/index.html");
    assert.ok(page.includes('data-demo="' + project.id + '"'));
    assert.match(page, /class="lab-demo-surface"[^>]*><canvas/);
    assert.match(page, /class="lab-demo-playback"/);
    const prompt = page.match(/class="lab-demo-surface"[^>]*aria-description="([^"]+)"/)?.[1];
    assert.ok(prompt?.includes("Arrow keys"), id + " lacks interaction instructions");
    assert.ok(!directions.has(prompt), id + " repeats another preview's instructions");
    directions.add(prompt);
    assert.ok(page.includes('href="/lab/#' + id + '"'));
    assert.doesNotMatch(card, /Project notes|lab-checkpoint/);
    assert.match(page, /<details\b[^>]*id="project-notes"/);
    assert.doesNotMatch(page, /href="\/lab\/#lab-\d+-notes"/);
  }
  assert.doesNotMatch(read("share/project-files/500lbs/index.html"), /class="lab-demo"/);
});

test("sorting never captures the document's scroll container", () => {
  const source = readFileSync(new URL("../app/sort-select.tsx", import.meta.url), "utf8");
  assert.match(source, /DropdownMenu\.Root modal=\{false\}/);
  for (const id of ["lab", "work"]) {
    const html = read(id + "/index.html");
    const trigger = html.match(/<button\b[^>]*class="sort-select-trigger"[^>]*>/)?.[0];
    assert.ok(trigger?.includes('aria-haspopup="menu"'), id);
    assert.ok(trigger.includes('data-sort-key="updated"'), id);
  }
});
