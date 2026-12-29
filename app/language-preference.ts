export const locales = ["en", "zh", "zh-Hans", "ja", "ko", "ru", "vi"] as const;
export type DisplayLocale = (typeof locales)[number];
// Both scripts share the authored Chinese copy. Keep "zh" compatible with
// the existing Traditional Chinese preference, including across tabs.
export type Locale = Exclude<DisplayLocale, "zh-Hans">;
export const localeNames: Record<DisplayLocale, string> = {
  en: "English", zh: "繁體中文", "zh-Hans": "简体中文", ja: "日本語",
  ko: "한국어", ru: "Русский", vi: "Tiếng Việt",
};
export function preferredLanguage(saved: string | null, languages: readonly string[]): DisplayLocale {
  if (locales.includes(saved as DisplayLocale)) return saved as DisplayLocale;
  for (const tag of languages) {
    try {
      const { language, script, region } = new Intl.Locale(tag.replaceAll("_", "-"));
      if (language === "zh") {
        if (script === "Hans") return "zh-Hans";
        if (script === "Hant") return "zh";
        if (script) continue;
        if (region === "CN" || region === "SG" || region === "MY") return "zh-Hans";
        if (!region || region === "TW" || region === "HK" || region === "MO") return "zh";
      } else if (locales.includes(language as DisplayLocale)) {
        return language as DisplayLocale;
      }
    } catch { /* Ignore malformed preferences and try the next language. */ }
  }
  return "en";
}
