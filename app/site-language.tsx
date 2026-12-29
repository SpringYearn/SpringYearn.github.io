"use client";

import { createContext, useContext, useEffect, useMemo, useSyncExternalStore, type ReactNode } from "react";
import type { Language } from "./portfolio-data";
import { localizeText, prepareLanguage, simplify } from "./localization";
import { preferredLanguage, type DisplayLocale, type Locale } from "./language-preference";
export { locales, localeNames, type DisplayLocale, type Locale } from "./language-preference";

const storageKey = "springyearn:language";
let current: DisplayLocale = "en";
let initialized = false;
const listeners = new Set<() => void>();
function resolvePreference(saved: string | null) {
  return preferredLanguage(saved, navigator.languages?.length ? navigator.languages : [navigator.language]);
}
const publish = () => listeners.forEach(listener => listener());
const snapshot = () => current;
let selection = 0;
function select(next: DisplayLocale, remember = false) {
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
  if (event.key === storageKey || event.key === null) select(resolvePreference(event.newValue));
};
const subscribe = (listener: () => void) => {
  if (!listeners.size) window.addEventListener("storage", storageChanged);
  if (!initialized) {
    initialized = true;
    let saved: string | null = null;
    try { saved = window.localStorage.getItem(storageKey); } catch { /* Storage may be disabled. */ }
    select(resolvePreference(saved));
  }
  listeners.add(listener);
  return () => { listeners.delete(listener); if (!listeners.size) window.removeEventListener("storage", storageChanged); };
};
const setLanguage = (next: DisplayLocale | ((previous: Language) => DisplayLocale)) => {
  select(typeof next === "function" ? next(current === "zh" || current === "zh-Hans" ? "zh" : "en") : next, true);
};
const LanguageContext = createContext<{ language: Language; locale: Locale; displayLocale: DisplayLocale; setLanguage: typeof setLanguage; translate: (text: string) => string; formatCopy: (text: string) => string } | null>(null);

export function SiteLanguageProvider({ children }: { children: ReactNode }) {
  const displayLocale = useSyncExternalStore(subscribe, snapshot, () => "en" as const);
  const locale = displayLocale === "zh-Hans" ? "zh" : displayLocale;
  const language:Language=locale==="zh"?"zh":"en";
  useEffect(() => { document.documentElement.lang = displayLocale === "zh" ? "zh-Hant" : displayLocale; }, [displayLocale]);
  const value = useMemo(() => {
    // Labels recur across cards and live updates. Bound the cache for dynamic text.
    const labels = new Map<string, string>();
    const translate = (text: string) => {
      const cached = labels.get(text);
      if (cached !== undefined) return cached;
      const result = localizeText(text, displayLocale);
      if (labels.size >= 768) labels.clear();
      labels.set(text, result);
      return result;
    };
    // Already-localized stories and captions bypass the dictionary lookup.
    const formatCopy = displayLocale === "zh-Hans" ? simplify : (text: string) => text;
    return { language, locale, displayLocale, setLanguage, translate, formatCopy };
  }, [language, locale, displayLocale]);
  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
}

export function useSiteLanguage() {
  const context = useContext(LanguageContext);
  if (!context) throw new Error("Site language provider is missing.");
  return context;
}
