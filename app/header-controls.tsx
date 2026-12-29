"use client";
import { Localized } from "./localized";

import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import Link from "./page-motion";
import { selectResource } from "./resources/select-resource";
import { useTheme } from "next-themes";
import { Dialog, DropdownMenu } from "radix-ui";
import { ArrowUpRight, Check, ChevronDown, Globe2, Menu, Moon, Sun, X } from "lucide-react";
import { localeNames, locales, useSiteLanguage, type DisplayLocale } from "./site-language";

const pages = [
  { id: "work", href: "/work/", en: "Work archive", zh: "作品集" },
  { id: "resources", href: "/resources/", en: "Resources", zh: "資源區" },
  { id: "profile", href: "/#profile", en: "Profile", zh: "關於我" },
  { id: "contact", href: "/#contact", en: "Contact", zh: "聯絡" },
] as const;

const whiteboard = { id: "whiteboard", href: "/whiteboard/", en: "Whiteboard", zh: "塗鴉板" } as const;
const mobilePages = [{ id: "home", href: "/#top", en: "Home", zh: "首頁" } as const, ...pages, whiteboard];

export function SiteHeader() {
  const route = usePathname()?.split("/")[1] ?? "";
  const active = ["lab", "project-files", "share"].includes(route) ? "resources" : route;
  const { language, displayLocale, setLanguage } = useSiteLanguage();
  const { resolvedTheme, setTheme } = useTheme();
  const [open, setOpen] = useState(false);
  const [languageOpen, setLanguageOpen] = useState(false);
  const drawer = useRef<HTMLDivElement>(null);
  const [waitingForDrawer, setWaitingForDrawer] = useState(false);

  function onMobileLanguageChange(next: boolean) {
    if (!next) return;
    // A fast tap can arrive before the drawer has reached its final position.
    // Let Radix keep the open state, but measure only after the slide settles.
    const slide = drawer.current?.getAnimations().find(animation =>
      "animationName" in animation && animation.animationName === "open-nav" && animation.playState === "running"
    );
    if (!slide) return;
    setWaitingForDrawer(true);
    const ready = () => setWaitingForDrawer(false);
    void slide.finished.then(ready, ready);
  }

  const chinese = language === "zh";
  const languageLabel = chinese ? "選擇顯示語言" : "Choose display language";
  const themeLabel = chinese ? "淺色主題" : "Light theme";
  const themeSwitch = (
    <button type="button" className="theme-switch" aria-label={themeLabel} title={themeLabel}
      aria-pressed={resolvedTheme === "light"}
      onClick={() => setTheme(document.documentElement.dataset.theme === "light" ? "dark" : "light")}>
      <Sun className="theme-sun" aria-hidden="true" />
      <Moon className="theme-moon" aria-hidden="true" />
    </button>
  );
  const picker = (mobile = false) => (
    <DropdownMenu.Root modal={false} open={mobile ? undefined : languageOpen}
      onOpenChange={mobile ? onMobileLanguageChange : setLanguageOpen}>
      <DropdownMenu.Trigger className={mobile ? "mobile-language-switch" : "language-switch header-language-switch"}
        aria-label={languageLabel} title={languageLabel}>
        <Globe2 aria-hidden="true" />
        <span data-localize="off">{localeNames[displayLocale]}</span>
        <ChevronDown className="language-chevron" aria-hidden="true" />
      </DropdownMenu.Trigger>
      {(!mobile || !waitingForDrawer) && <DropdownMenu.Portal>
        <DropdownMenu.Content className="language-menu" sideOffset={8} align="end" collisionPadding={12} loop>
          <DropdownMenu.RadioGroup value={displayLocale} onValueChange={code => setLanguage(code as DisplayLocale)}>
            {locales.map(code => (
              <DropdownMenu.RadioItem className="language-menu-option" key={code} value={code} textValue={localeNames[code]}>
                <span data-localize="off" lang={code === "zh" ? "zh-Hant" : code}>{localeNames[code]}</span>
                <DropdownMenu.ItemIndicator><Check aria-hidden="true" /></DropdownMenu.ItemIndicator>
              </DropdownMenu.RadioItem>
            ))}
          </DropdownMenu.RadioGroup>
        </DropdownMenu.Content>
      </DropdownMenu.Portal>}
    </DropdownMenu.Root>
  );
  const navLabel = chinese ? "主要導覽" : "Main navigation";
  const browseResources = route === "resources" ? (event: { preventDefault: () => void }) => {
    event.preventDefault();
    selectResource(null);
  } : undefined;

  useEffect(() => {
    const mobile = window.matchMedia("(max-width: 900px)");
    // The header survives navigation, but menus belong to the page that opened them.
    const closeMenus = () => { setOpen(false); setLanguageOpen(false); };
    mobile.addEventListener("change", closeMenus);
    window.addEventListener("popstate", closeMenus);
    return () => {
      mobile.removeEventListener("change", closeMenus);
      window.removeEventListener("popstate", closeMenus);
    };
  }, []);

  return <Localized><header className="site-header">
    <Link prefetch={false} className="wordmark" href="/#top" aria-label="SpringYearn home" onNavigate={event => {
      const { pathname, search, hash } = window.location;
      if (pathname !== "/" || (!search && hash !== "#top")) return;
      // The router can keep the scroll position on shared URLs and repeated #top clicks.
      event.preventDefault();
      if (search) window.history.pushState(null, "", "/#top");
      window.scrollTo({ top: 0 });
    }}>
      <img src="/logo.png" alt="" width="30" height="32" />
    </Link>
    <nav className="desktop-nav" aria-label={navLabel}>
      {pages.map(page => <Link key={page.id} href={page.href} prefetch={false}
        onNavigate={page.id === "resources" ? browseResources : undefined}
        aria-current={page.id === active ? "page" : undefined}>
        {page[language]}
      </Link>)}
    </nav>
    <div className="header-extra-tools">
      <Link prefetch={false} className="whiteboard-nav-link" href={whiteboard.href}
        aria-current={active === "whiteboard" ? "page" : undefined}>{whiteboard[language]}</Link>
      {picker()}
      {themeSwitch}
    </div>
    <Dialog.Root open={open} onOpenChange={setOpen}>
      <Dialog.Trigger asChild>
        <button type="button" className="mobile-menu-toggle" aria-label={chinese ? "開啟導覽選單" : "Open navigation menu"}><Menu aria-hidden="true" /></button>
      </Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Overlay className="mobile-nav-overlay" />
        <Dialog.Content ref={drawer} className="mobile-nav-panel">
          <div className="mobile-nav-heading">
            <Dialog.Title>{chinese ? "網站導覽" : "Navigation"}</Dialog.Title>
            <Dialog.Close asChild><button type="button" className="mobile-menu-close" aria-label={chinese ? "關閉導覽選單" : "Close navigation menu"}><X aria-hidden="true" /></button></Dialog.Close>
          </div>
          <Dialog.Description className="sr-only">{chinese ? "前往網站各頁面，或切換語言與主題。" : "Explore the site or change its language and theme."}</Dialog.Description>
          <nav className="mobile-nav-links" aria-label={navLabel}>
            {mobilePages.map(page => <Link
              key={page.id}
              prefetch={false}
              href={page.href}
              aria-current={page.id === active ? "page" : undefined}
              onClick={() => setOpen(false)}
              onNavigate={page.id === "resources" ? browseResources : undefined}
            >
              <span>{page[language]}</span>
              <ArrowUpRight aria-hidden="true" />
            </Link>)}
          </nav>
          <div className="mobile-nav-settings">
            {picker(true)}
            {themeSwitch}
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  </header></Localized>;
}
