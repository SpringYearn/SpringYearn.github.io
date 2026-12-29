import { test } from "node:test";
import assert from "node:assert/strict";
import { preferredLanguage } from "../app/language-preference.ts";

test("manual choices, including saved Traditional Chinese, take precedence over the browser", () => {
  for (const saved of ["en", "zh", "zh-Hans", "ja", "ko", "ru", "vi"]) {
    assert.equal(preferredLanguage(saved, ["ru", "zh-CN"]), saved);
  }
  assert.equal(preferredLanguage("invalid", ["ja-JP"]), "ja");
});
test("Chinese scripts take precedence over regions", () => {
  for (const tag of ["zh-Hans", "zh-CN", "zh_SG", "zh-MY", "zh-Hans-TW"]) {
    assert.equal(preferredLanguage(null, [tag]), "zh-Hans", tag);
  }
  for (const tag of ["zh-TW", "zh-HK", "zh-MO", "zh-Hant", "zh-Hant-CN"]) {
    assert.equal(preferredLanguage(null, [tag]), "zh", tag);
  }
});
test("choose the first supported language and use English if none match", () => {
  for (const tag of ["en-UK", "ja-JP", "ko-KR", "vi-VN", "ru-RU"]) {
    assert.equal(preferredLanguage(null, ["fr-CA", tag, "zh-TW"]), tag.slice(0, 2));
  }
  for (const tags of [[], ["de", "fr"], ["", "!", "zh-XX"]]) assert.equal(preferredLanguage(null, tags), "en");
});
