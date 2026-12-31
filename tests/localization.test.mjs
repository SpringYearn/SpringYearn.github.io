import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync, readdirSync} from 'node:fs';
import {createRequire} from 'node:module';
import vm from 'node:vm';
import { compileLocales } from '../scripts/compile-locales.cjs';
compileLocales();
const require=createRequire(import.meta.url),ts=require('typescript');
const locales=['en','zh','ja','ko','ru','vi'];
const dictionaries=Object.fromEntries(locales.map(locale=>[locale,JSON.parse(readFileSync(new URL(`../app/locales/${locale}.json`,import.meta.url),'utf8'))]));
const source=readFileSync(new URL('../app/localization.ts',import.meta.url),'utf8');
const exports={};vm.runInNewContext(ts.transpileModule(source,{compilerOptions:{module:ts.ModuleKind.CommonJS,esModuleInterop:true}}).outputText,{exports,require(path){if(path==='opencc-js/t2cn')return require(path);return JSON.parse(readFileSync(new URL('../app/'+path.replace('./',''),import.meta.url),'utf8'));}});
const requested = [];
await Promise.all(locales.map(locale => {
  const pending = exports.prepareLanguage(locale);
  if (pending) requested.push(locale);
  return pending;
}));
test('only supplementary language files load asynchronously, once per locale', () => {
  assert.deepEqual(requested, ['ja', 'ko', 'ru', 'vi']);
  for (const locale of locales) assert.equal(exports.prepareLanguage(locale), undefined);
});
test('the compact index and deferred catalogues preserve every correction in release order', () => {
  const dir = new URL('../app/locales/', import.meta.url);
  const read = file => JSON.parse(readFileSync(new URL(file, dir), 'utf8'));
  const rows = readdirSync(dir).filter(file => /^v\d+\.json$/.test(file))
    .sort((a, b) => a.localeCompare(b, 'en', { numeric: true })).flatMap(read);
  assert.deepEqual(read('compiled/updates.json'), rows.map(row => [row.id, row.en, row.zh]));
  for (const locale of ['ja', 'ko', 'ru', 'vi']) {
    const corrections = Object.fromEntries(rows.map(row => [row.id, row[locale]]));
    assert.deepEqual(read('compiled/' + locale + '.json'), { ...dictionaries[locale], ...corrections });
  }
});
test('all six locales have complete, nonempty catalogues and matching placeholders',()=>{
 const keys=Object.keys(dictionaries.en).sort();
 for(const locale of locales){assert.deepEqual(Object.keys(dictionaries[locale]).sort(),keys);for(const id of keys){assert.ok(dictionaries[locale][id].trim(),`${locale}:${id}`);assert.deepEqual(dictionaries[locale][id].match(/\{\d+\}/g),dictionaries.en[id].match(/\{\d+\}/g),`${locale}:${id}`);}}
});
test('UI translation preserves project names, URLs and dynamic values',()=>{
 const {localizeText:t}=exports;
 for(const locale of locales){assert.equal(t('FusionDynamics2D',locale),'FusionDynamics2D');assert.equal(t('https://example.com/ZIP',locale),'https://example.com/ZIP');}
 assert.notEqual(t('Contact','ja'),'Contact');assert.notEqual(t('Contact','ko'),'Contact');assert.notEqual(t('Contact','ru'),'Contact');assert.notEqual(t('Contact','vi'),'Contact');
 assert.ok(t('FusionDynamics2D — Share this project','ja').startsWith('FusionDynamics2D — '));
 assert.ok(t('Color #AbCdEf','ru').includes('#AbCdEf'));
});
test('Traditional Chinese uses context-specific labels and formats older text',()=>{
 const {localizeText:t}=exports;
 assert.equal(t('Contact','zh'),'聯絡');
 assert.equal(t('Contact me','zh'),'聯絡我');
 assert.equal(t('Profile','zh'),'關於我');
 assert.equal(t('Discord profile','zh'),'個人主頁');
 assert.equal(t('Discord profile','en'),'Profile');
 assert.equal(t('Published','zh'),'發布於');
 assert.equal(t('Date unconfirmed','zh'),'年份未標註');
 assert.equal(t('剪輯　／ 動態圖形','zh'),'剪輯 / 動態設計');
 assert.equal(t('テスト／公開','ja'),'テスト／公開');
});


test('Simplified Chinese is lazy and keeps names, links and the other locales intact', async () => {
  await exports.prepareLanguage('zh-Hans');
  const t = exports.localizeText;
  assert.equal(t('Contact me', 'zh-Hans'), '联系我');
  assert.equal(t('免費專案檔', 'zh-Hans'), '免费工程文件');
  assert.equal(t('ZIP 檔已包含素材', 'zh-Hans'), 'ZIP 文件已包含素材');
  assert.equal(t('Open full image', 'zh-Hans'), '查看原图');
  assert.equal(t('台灣', 'zh-Hans'), '台湾');
  assert.equal(t('https://example.com/影片', 'zh-Hans'), 'https://example.com/影片');
  assert.equal(t('FusionDynamics2D', 'zh-Hans'), 'FusionDynamics2D');
  assert.equal(t('Contact me', 'zh'), '聯絡我');
  assert.equal(exports.prepareLanguage('zh-Hans'), undefined);
});

for (const version of ["v137", "v140", "v150", "v151", "v152", "v153", "v154", "v155", "v156", "v157", "v158", "v159", "v160", "v161", "v162"]) test(`${version} labels resolve in all six languages`, () => {
  const rows = JSON.parse(readFileSync(new URL(`../app/locales/${version}.json`, import.meta.url), "utf8"));
  const {localizeText} = exports;
  for (const row of rows) {
    for (const locale of locales) {
      assert.ok(row[locale]?.trim(), row.id + " " + locale);
      assert.equal(localizeText(row.en, locale), row[locale], row.id + " " + locale);
      assert.equal(localizeText(row.zh, locale), row[locale], row.id + " " + locale);
    }
  }
});
