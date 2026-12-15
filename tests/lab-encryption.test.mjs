import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { ZipWriter, Uint8ArrayReader, Uint8ArrayWriter, ZipReader, BlobReader } from "@zip.js/zip.js/lib/zip-core-native.js";
import { assembleBuild, verifyEncryptedBuild } from "../app/lab/verify-encrypted-build.ts";

const password = "fixture-only-access-key";
const toolContent = new TextEncoder().encode("Original tool content.");
const originalWriter = new ZipWriter(new Uint8ArrayWriter(), { useWebWorkers: false, level: 0 });
await originalWriter.add("tool.txt", new Uint8ArrayReader(toolContent));
const content = await originalWriter.close();
const name = "fixture-build.zip";
const digest = bytes => createHash("sha256").update(bytes).digest("hex");
const manifest = bytes => ({ sha256: digest(bytes), bytes: bytes.length, originalFilename: name, originalBytes: content.length });
async function archive(options = { password, encryptionStrength: 3 }, extra = false) {
  const writer = new ZipWriter(new Uint8ArrayWriter(), { useWebWorkers: false, level: 0 });
  await writer.add(name, new Uint8ArrayReader(content), options);
  if (extra) await writer.add("unprotected.txt", new Uint8ArrayReader(content));
  return writer.close();
}

test("correct password returns the exact original ZIP and its contents extract without a password", async () => {
  const bytes = await archive();
  const original = await verifyEncryptedBuild(new Blob([bytes]), password, manifest(bytes));
  assert.equal(original.type, "application/zip");
  assert.deepEqual(new Uint8Array(await original.arrayBuffer()), content);
  const reader = new ZipReader(new BlobReader(original), { useWebWorkers: false, checkSignature: true });
  try {
    const entries = await reader.getEntries();
    assert.equal(entries.length, 1);
    assert.equal(entries[0].encrypted, false);
    assert.deepEqual(await entries[0].getData(new Uint8ArrayWriter()), toolContent);
  } finally { await reader.close(); }
  await assert.rejects(verifyEncryptedBuild(new Blob([bytes]), "wrong-access", manifest(bytes)), /ACCESS_DENIED/);
});

test("plaintext, weak encryption and mixed-entry archives cannot trigger download", async () => {
  for (const options of [{}, { password, zipCrypto: true }, { password, encryptionStrength: 1 }]) {
    const bytes = await archive(options);
    await assert.rejects(verifyEncryptedBuild(new Blob([bytes]), password, manifest(bytes)), /Invalid encrypted build/);
  }
  const mixed = await archive({ password, encryptionStrength: 3 }, true);
  await assert.rejects(verifyEncryptedBuild(new Blob([mixed]), password, manifest(mixed)), /Invalid encrypted build/);
});

test("ciphertext tampering fails both manifest integrity and full AES authentication", async () => {
  const bytes = await archive();
  const expected = manifest(bytes);
  const changed = new Uint8Array(bytes);
  const view = new DataView(changed.buffer);
  const dataStart = 30 + view.getUint16(26, true) + view.getUint16(28, true);
  changed[dataStart + 20] ^= 1;
  await assert.rejects(verifyEncryptedBuild(new Blob([changed]), password, expected), /Invalid build checksum/);
  await assert.rejects(verifyEncryptedBuild(new Blob([changed]), password, manifest(changed)));
});

test("closing/cancelling verification cannot approve a download", async () => {
  const bytes = await archive();
  const controller = new AbortController();
  controller.abort();
  await assert.rejects(verifyEncryptedBuild(new Blob([bytes]), password, manifest(bytes), controller.signal), { name: "AbortError" });
});

test("split ZIPs are ordered, authenticated and released atomically", async () => {
  const payloads = new Map();
  const parts = [];
  for (const [i, bytes] of [content.slice(0, 45), content.slice(45)].entries()) {
    const originalFilename = name + ".00" + (i + 1);
    const writer = new ZipWriter(new Uint8ArrayWriter(), { useWebWorkers: false, level: 0 });
    await writer.add(originalFilename, new Uint8ArrayReader(bytes), { password, encryptionStrength: 3 });
    const encrypted = await writer.close();
    parts.push({ ...manifest(encrypted), originalFilename, originalBytes: bytes.length });
    payloads.set(originalFilename, new Blob([encrypted]));
  }
  const build = { parts, originalFilename: name, originalBytes: content.length };
  const requests = [], progress = [];
  const load = async part => {
    requests.push(part.originalFilename);
    return payloads.get(part.originalFilename);
  };
  const controller = new AbortController();
  const join = (key, sequence = parts) => assembleBuild(
    { ...build, parts: sequence }, key, load, controller.signal, i => progress.push(i),
  );
  await assert.rejects(join("wrong"), /ACCESS_DENIED/);
  assert.deepEqual(requests, [name + ".001"]);
  progress.length = 0;
  const file = await join(password);
  assert.equal(file.type, "application/zip");
  assert.deepEqual(new Uint8Array(await file.arrayBuffer()), content);
  assert.deepEqual(progress, [1, 2]);
  await assert.rejects(join(password, parts.toReversed()), /Invalid package order/);
  await assert.rejects(join(password, parts.slice(0, 1)), /Invalid package size/);
  await assert.rejects(join(password, [parts[0], { ...parts[1], sha256: "bad" }]), /Invalid build checksum/);
  await assert.rejects(assembleBuild(build, password, async part => {
    const data = await load(part);
    if (part === parts[1]) controller.abort();
    return data;
  }, controller.signal, () => {}), { name: "AbortError" });
});

test("all 14 builds contain only verified AES-256 envelopes with stable filenames", async () => {
  const builds = JSON.parse(readFileSync(new URL("../app/lab/builds.json", import.meta.url), "utf8"));
  const current = {
    "LAB-01": "FusionDynamics2D_v0.6.4-width_zh-TW.zip",
    "LAB-02": "PaintBucket_Fusion_v0.1.4_zh-TW.zip",
    "LAB-03": "SY_Lens_Dirt_v0.93_FullBlend.zip",
    "LAB-04": "TraceGraphOFX_v0.2.7_Win11_x64_GPU_EXPERIMENTAL.zip",
    "LAB-06": "Resolve-Neural-Compat-x64-v1.0.0.zip",
    "LAB-09": "SY_Handwriter_0.5.0.zip",
    "LAB-10": "NebulosityResolve-0.6.0-zh-TW-Win64.zip",
    "LAB-11": "CurveDragOFX-0.3.0-Fusion-zh-TW-Windows-x64-OneClick.zip",
    "LAB-12": "SY_WarpChroma_Resolve21_v1.0.zip",
    "LAB-13": "SY_Render_0.1.2_Blender_4.5_Windows_x64.zip",
    "LAB-14": "atmosforge-1.3.1.zip",
    "LAB-15": "ValorantReplayStudio_0.6.24_Windows_Blender.zip",
    "LAB-16": "SY_Plugin_Manager_Windows11_2026-12-04.zip",
    "LAB-17": "CityFoundry_Fusion_v1.2.0.zip",
  };
  assert.deepEqual(Object.fromEntries(Object.entries(builds).map(([id,b]) => [id,b.originalFilename])), current);
  for (const b of Object.values(builds)) {
    if (!b.parts) continue;
    assert.equal(b.parts.reduce((n,p) => n + p.originalBytes, 0), b.originalBytes);
    b.parts.forEach((p,i) => assert.equal(p.originalFilename, b.originalFilename + "." + String(i+1).padStart(3,"0")));
  }
  for (const build of Object.values(builds).flatMap(b => b.parts ?? [b])) {
    assert.ok(build.bytes < 50 * 1024 * 1024);
    assert.match(build.filename, /^[\w.-]+_AES256\.zip$/);
    const bytes = readFileSync(new URL("../public/lab-builds/" + build.filename, import.meta.url));
    assert.equal(bytes.length, build.bytes);
    assert.equal(digest(bytes), build.sha256);
    const reader = new ZipReader(new Uint8ArrayReader(bytes), { useWebWorkers: false });
    try {
      const entries = await reader.getEntries();
      assert.equal(entries.length, 1);
      assert.equal(entries[0].filename, build.originalFilename);
      assert.equal(entries[0].uncompressedSize, build.originalBytes);
      assert.equal(entries[0].encrypted, true);
      assert.equal(entries[0].zipCrypto, false);
      assert.equal(entries[0].extraFieldAES.strength, 3);
    } finally { await reader.close(); }
  }
});
