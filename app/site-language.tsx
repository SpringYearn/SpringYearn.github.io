"use client";

import { createContext, useContext, useEffect, useMemo, useSyncExternalStore, type ReactNode } from "react";
import type { Language } from "./portfolio-data";
import { localizeText, prepareLanguage } from "./localization";

const storageKey = "springyearn:language";
export const locales = ["en", "zh", "ja", "ko", "ru", "vi"] as const;
export type Locale = (typeof locales)[number];
export const localeNames: Record<Locale,string> = {en:"English",zh:"繁體中文",ja:"日本語",ko:"한국어",ru:"Русский",vi:"Tiếng Việt"};
let current: Locale = "en";
let initialized = false;
const listeners = new Set<() => void>();
const parse = (value: string | null): Locale => locales.includes(value as Locale) ? value as Locale : "en";
const publish = () => listeners.forEach(listener => listener());
const snapshot = () => current;
let selection = 0;
function select(next: Locale, remember = false) {
  const request = ++selection;
  const apply = () => {
    // Ignore slow imports if a subsequent selection or another tab won the race.
    if (request !== selection) return;
    current = next;
    if (remember) {
      try { window.localStorage.setItem(storageKey, next); } catch { /* In-memory preference. */ }
    }
    publish();
  };
  const pending = prepareLanguage(next);
  if (pending) {
    // Keep the current complete translation on a network failure. A new
    // selection can retry the same locale without reloading the page.
    void pending.then(apply, () => {
      if (request === selection) console.warn("Unable to load language", next);
    });
  } else apply();
}
const storageChanged = (event: StorageEvent) => {
  if (event.key === storageKey || event.key === null) select(parse(event.newValue));
};
const subscribe = (listener: () => void) => {
  if (!listeners.size) window.addEventListener("storage", storageChanged);
  if (!initialized) {
    initialized = true;
    try { select(parse(window.localStorage.getItem(storageKey))); } catch { /* Use English. */ }
  }
  listeners.add(listener);
  return () => { listeners.delete(listener); if (!listeners.size) window.removeEventListener("storage", storageChanged); };
};
const setLanguage = (next: Locale | ((previous: Language) => Locale)) => {
  select(typeof next === "function" ? next(current === "zh" ? "zh" : "en") : next, true);
};
const LanguageContext = createContext<{ language: Language; locale: Locale; setLanguage: typeof setLanguage; translate: (text: string) => string } | null>(null);

export function SiteLanguageProvider({ children }: { children: ReactNode }) {
  const locale = useSyncExternalStore(subscribe, snapshot, () => "en" as const);
  const language:Language=locale==="zh"?"zh":"en";
  useEffect(() => { document.documentElement.lang = locale === "zh" ? "zh-Hant" : locale; }, [locale]);
  const value = useMemo(() => {
    // Labels recur across cards and live updates. Bound the cache for dynamic text.
    const labels = new Map<string, string>();
    const translate = (text: string) => {
      const cached = labels.get(text);
      if (cached !== undefined) return cached;
      const result = localizeText(text, locale);
      if (labels.size >= 768) labels.clear();
      labels.set(text, result);
      return result;
    };
    return { language, locale, setLanguage, translate };
  }, [language, locale]);
  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
}

export function useSiteLanguage() {
  const context = useContext(LanguageContext);
  if (!context) throw new Error("Site language provider is missing.");
  return context;
}
