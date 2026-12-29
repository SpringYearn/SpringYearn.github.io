import type { DisplayLocale, Locale } from './language-preference';
import aliases from './locales/aliases.json';
import en from './locales/en.json';
import zh from './locales/zh.json';
import updates from './locales/compiled/updates.json';

// English and Traditional Chinese are also source strings for the lookup index.
const dictionaries: Record<Locale, Record<string,string>> = { en, zh, ja:{}, ko:{}, ru:{}, vi:{} };
const languageFiles = {
  ja: () => import('./locales/compiled/ja.json'),
  ko: () => import('./locales/compiled/ko.json'),
  ru: () => import('./locales/compiled/ru.json'),
  vi: () => import('./locales/compiled/vi.json'),
};
const loaded = new Set<Locale>(['en','zh']);
let convert: ((text: string) => string) | undefined;
export function prepareLanguage(locale: DisplayLocale): Promise<void> | undefined {
  if (locale === 'zh-Hans') {
    if (convert) return;
    return import('opencc-js/t2cn').then(({ Converter }) => {
      convert ??= Converter({ from: 'twp', to: 'cn' });
    });
  }
  if (locale === 'en' || locale === 'zh' || loaded.has(locale)) return;
  return languageFiles[locale]().then(({ default: base }) => {
    dictionaries[locale] = base;
    loaded.add(locale);
  });
}
const index:Record<string,string>=aliases;
const normalize=(value:string)=>value.replace(/\s+/g,' ').trim().toLowerCase();
for (const [id, english, chinese] of updates) {
  dictionaries.en[id] = english;
  dictionaries.zh[id] = chinese;
  index[normalize(english)] = id;
  index[normalize(chinese)] = id;
}
const patterns=Object.entries(index).filter(([text])=>/\{\d+\}/.test(text)).map(([text,id])=>({id,regex:new RegExp('^'+text.split(/(\{\d+\})/).map(part=>/^\{\d+\}$/.test(part)?'(.+?)':part.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')).join('')+'$','i')}));

function translateText(value:string,locale:Locale):string {
  const clean=value.replace(/\s+/g,' ').trim();
  const id=index[clean.toLowerCase()];
  if(id&&dictionaries[locale][id])return dictionaries[locale][id];
  for(const pattern of patterns){const match=clean.match(pattern.regex);if(match){const translated=dictionaries[locale][pattern.id];if(translated)return translated.replace(/\{(\d+)\}/g,(_,n)=>match[Number(n)+1]??'');}}
  // Dynamic labels combine fixed UI copy with project names, dates or counts.
  // Translate only the fixed pieces; URLs, filenames and form values stay intact.
  const pieces=value.split(/(\n| — | · | \/ |: )/);
  if(pieces.length>1)return pieces.map((part,i)=>i%2?part:translateText(part,locale)).join('');
  return value;
}

export function simplify(text: string): string {
  if (!convert || !/[\u3400-\u9fff]/.test(text) || /^(https?:\/\/|mailto:|\/)/i.test(text)) return text;
  // Keep editing and interface terms idiomatic after script conversion.
  return convert(text)
    .replaceAll('项目档', '工程文件')
    .replace(/(ZIP|AEP) 档/g, '$1 文件')
    .replaceAll('动态图像', '动态影像')
    .replaceAll('打开原图', '查看原图')
    .replaceAll('开发纪录', '开发记录')
    .replaceAll('拷贝链接', '复制链接')
    .replaceAll('卷动', '滚动')
    .replaceAll('拖曳', '拖动')
    .replace(/^复原$/, '撤销');
}

export function localizeText(value: string, displayLocale: DisplayLocale): string {
  const locale = displayLocale === 'zh-Hans' ? 'zh' : displayLocale;
  const text = translateText(value, locale);
  if (locale !== 'zh') return text;

  // Apply the current Chinese typography when rendering older records as well.
  const chinese = text.replace(/[^\S\r\n]*／[^\S\r\n]*/g, ' / ')
    .replaceAll('動態圖形', '動態設計')
    .replace(/^聯繫我$/, '聯絡我')
    .replace(/共用(?:塗鴉)?白板|共享白板/g, '塗鴉板');
  return displayLocale === 'zh-Hans' ? simplify(chinese) : chinese;
}
