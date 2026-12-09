import assert from "node:assert/strict";
import { test } from "node:test";

let moduleId = 0;
const visitorIdPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;
const endpoint = "https://springyearn-whiteboard.springyearn.chatgpt.site/api/site-visitors";
const newClient = () => import("../app/visitor-count.ts?test=" + ++moduleId);
const reply = count => Response.json({ count });

async function withClient(run) {
  const original = { localStorage: globalThis.localStorage, fetch: globalThis.fetch };
  const storage = new Map();
  globalThis.localStorage = { getItem: key => storage.get(key) ?? null, setItem: (key, value) => storage.set(key, value) };
  try { await run(await newClient(), storage); }
  finally { Object.assign(globalThis, original); }
}

test("first visit shares one registration and reload reuses the same browser ID", () => withClient(async (client, storage) => {
  const requests = [];
  globalThis.fetch = async (url, options) => {
    assert.equal(url, endpoint);
    assert.equal(options.method, "POST");
    assert.equal(options.credentials, "omit");
    assert.equal(options.headers, undefined);
    assert.match(options.body, visitorIdPattern);
    requests.push(options.body);
    return reply(27);
  };
  const expected = client.VISITOR_SNAPSHOT + 27;
  assert.deepEqual(await Promise.all([client.getVisitors(), client.getVisitors()]), [expected, expected]);
  assert.equal(await client.getVisitors(), expected);
  assert.equal(requests.length, 1);
  assert.equal(storage.get("springyearn:visitor-id"), requests[0]);
  const reloaded = await newClient();
  assert.equal(reloaded.getCachedVisitors(), expected);
  assert.equal(await reloaded.getVisitors(), expected);
  assert.deepEqual(requests, [requests[0], requests[0]]);
}));

test("a slow or failed request keeps the verified snapshot and can retry with the same ID", () => withClient(async client => {
  const requests = [];
  let rejectRead;
  globalThis.fetch = async (_, options) => {
    requests.push(options.body);
    return requests.length === 1 ? new Promise((_, reject) => { rejectRead = reject; }) : reply(1);
  };
  const pending = client.getVisitors();
  assert.equal(client.VISITOR_BASELINE, 3280);
  assert.equal(client.getCachedVisitors(), client.VISITOR_SNAPSHOT);
  rejectRead(new Error("offline"));
  await assert.rejects(pending, /offline/);
  assert.equal(client.getCachedVisitors(), client.VISITOR_SNAPSHOT);
  assert.equal(await client.getVisitors(), client.VISITOR_SNAPSHOT + 1);
  assert.equal(requests[0], requests[1]);
}));

test("already-counted visitors get a read-only total and never send the old identity", () => withClient(async (client, storage) => {
  storage.set("sy-busuanzi-identity", "existing-signed-id");
  globalThis.fetch = async (url, options) => {
    assert.equal(url, endpoint);
    assert.equal(options.method, undefined);
    assert.equal(options.body, undefined);
    assert.equal(options.headers, undefined);
    return reply(29);
  };
  assert.equal(await client.getVisitors(), client.VISITOR_SNAPSHOT + 29);
  assert.equal(storage.has("springyearn:visitor-id"), false);
}));

test("invalid or smaller upstream counts leave the last confirmed number intact", () => withClient(async (client, storage) => {
  const cached = client.VISITOR_SNAPSHOT + 4;
  storage.set("springyearn:visitor-count", String(cached));
  for (const count of [-1, 1.25, "5", null, Number.MAX_SAFE_INTEGER]) {
    globalThis.fetch = async () => reply(count);
    await assert.rejects(client.getVisitors(), /Invalid visitor count/);
    assert.equal(client.getCachedVisitors(), cached);
  }
  globalThis.fetch = async () => reply(0);
  assert.equal(await client.getVisitors(), cached);
}));

test("blocked browser storage still shows real totals without registering on every load", () => withClient(async client => {
  globalThis.localStorage = { getItem() { throw new Error("blocked"); }, setItem() { throw new Error("blocked"); } };
  globalThis.fetch = async (_, options) => {
    assert.equal(options.method, undefined);
    return reply(3);
  };
  assert.equal(client.getCachedVisitors(), client.VISITOR_SNAPSHOT);
  assert.equal(await client.getVisitors(), client.VISITOR_SNAPSHOT + 3);
}));
