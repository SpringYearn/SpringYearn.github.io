"use client";

import NextLink from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useLayoutEffect, useRef, useState, type ComponentPropsWithoutRef } from "react";
import { flushSync } from "react-dom";

const route = (path: string) => path.replace(/\/+$/, "") || "/";
const reduced = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
const still = () => reduced() || document.visibilityState !== "visible";
type Scene = { path: string; commit: () => void; cancel: () => void; interrupt: () => void };
let current: Scene | undefined;

type ReturnView = { url: string; top: number; options: Record<string, string> };
let returning: ReturnView | undefined;
const listingOptions: Record<string, string> = {};

// Only retain the listing controls that opt in. Inputs and dialog contents are never read.
export function useListingOption<T extends string>(name: string, initial: T) {
  const state = useState<T>(() => (returning?.options[name] as T) ?? initial);
  const value = state[0];
  useLayoutEffect(() => {
    listingOptions[name] = value;
    return () => { delete listingOptions[name]; };
  }, [name, value]);
  return state;
}

function rememberView() {
  returning = undefined;
  const view: ReturnView = { url: location.href, top: scrollY, options: { ...listingOptions } };
  try { history.replaceState({ ...history.state, portfolioView: view }, ""); }
  catch { /* Navigation still works when the browser limits history writes. */ }
}

function restoreView() {
  const view = returning;
  // A deep list can be taller than the outgoing page. Restore only after it mounts.
  requestAnimationFrame(() => {
    if (current || returning !== view) return;
    if (view?.url === location.href) window.scrollTo({ top: view.top, behavior: "instant" });
    returning = undefined;
    enter();
  });
}

// Keep the header and cursor live. Only match artwork from the link that was used,
// since the same work can be visible in both the selection and the full archive.
const preview = ".item-preview-visual, .item-preview video, .share-art";
const cardArt = ".archive-entry-art, .pf-detail-preview, .pf-preview-video";

function artwork(link?: HTMLAnchorElement) {
  if (!link) return null;
  if (link.closest(".item-hero") && (link.hash || link.pathname.startsWith("/share/"))) {
    return document.querySelector<HTMLElement>(preview);
  }
  if (link.closest(".share-main-actions") && link.pathname.startsWith("/project-files/")) {
    return document.querySelector<HTMLElement>(".share-art");
  }
  return link.querySelector<HTMLElement>(".featured-work-art, .archive-entry-art, .feature-art")
    ?? link.closest(".pf-card")?.querySelector<HTMLElement>(cardArt);
}

function visible(element?: HTMLElement | null): element is HTMLElement {
  const box = element?.getBoundingClientRect();
  return !!box && box.width > 0 && box.bottom > 68 && box.top < innerHeight;
}

function enter() {
  if (still()) return;
  // A short entry also covers history restores, slow routes and older browsers.
  for (const panel of document.querySelectorAll<HTMLElement>("main.site-shell > :is(section, .section-block, .pf-help-note, .pf-category-index, .pf-group)")) {
    const box = panel.getBoundingClientRect();
    if (box.top >= innerHeight || box.bottom <= 0) continue;
    panel.animate?.([{ opacity: .25, translate: "0 10px" }, { opacity: 1, translate: "0 0" }],
      { duration: 310, easing: "cubic-bezier(.2,.72,.25,1)" });
  }
}

function transition(path: string, update: () => void, link?: HTMLAnchorElement) {
  current?.cancel();
  if (still() || typeof document.startViewTransition !== "function") return false;

  const root = document.documentElement;
  const source = artwork(link);
  const match = visible(source);
  if (match) source.dataset.routeMedia = "";
  const pointer = document.querySelector<HTMLElement>(".art-cursor.is-visible");
  if (pointer) {
    root.style.setProperty("--pointer-x", pointer.style.getPropertyValue("--cursor-x"));
    root.style.setProperty("--pointer-y", pointer.style.getPropertyValue("--cursor-y"));
  }
  root.dataset.routeMotion = "";
  let target: HTMLElement | null | undefined;
  let release: () => void;
  const painted = new Promise<void>(resolve => { release = resolve; });
  let timeout = 0;
  let started = false;
  const clean = () => {
    clearTimeout(timeout);
    release();
    if (current !== scene) return;
    source?.removeAttribute("data-route-media");
    target?.removeAttribute("data-route-media");
    root.removeAttribute("data-route-motion");
    root.style.removeProperty("--pointer-x");
    root.style.removeProperty("--pointer-y");
    current = undefined;
  };
  const scene: Scene = {
    path,
    commit() {
      if (current !== scene) return;
      clearTimeout(timeout);
      // Let the destination restore its hash and filters before measuring the return card.
      queueMicrotask(() => {
        if (match && current === scene) {
          target = link?.hash
            ? document.getElementById(link.hash.slice(1))?.querySelector<HTMLElement>(cardArt)
            : document.querySelector<HTMLElement>(preview);
          if (visible(target)) target.dataset.routeMedia = "";
        }
        release();
      });
    },
    cancel: clean,
    // An early wheel event must not discard a click while the old frame is captured.
    interrupt() { if (started) scene.cancel(); },
  };
  current = scene;
  try {
    const effect = document.startViewTransition(() => {
      if (current !== scene) return;
      started = true;
      // Never hold a frozen frame while waiting on a slow connection.
      timeout = window.setTimeout(scene.cancel, 450);
      update();
      return painted;
    });
    scene.cancel = () => { effect.skipTransition(); clean(); };
    effect.ready.catch(() => {}); // A second navigation can supersede the first.
    effect.finished.then(clean, clean);
    return true;
  } catch {
    clean();
    return false;
  }
}

export function PageMotion() {
  const path = route(usePathname() || "/");
  const previous = useRef(path);
  useLayoutEffect(() => {
    if (previous.current === path) return;
    previous.current = path;
    if (current?.path === path) current.commit();
    else { current?.cancel(); restoreView(); }
  }, [path]);

  useLayoutEffect(() => {
    const stop = () => current?.cancel();
    const listeners = new AbortController();
    const options = { signal: listeners.signal, passive: true };
    const interrupt = () => current?.interrupt();
    window.addEventListener("pagehide", stop, options);
    window.addEventListener("popstate", event => {
      stop();
      const view = event.state?.portfolioView;
      returning = view?.url === location.href ? view : undefined;
      if (route(location.pathname) === previous.current) {
        if (previous.current === "/resources") restoreView();
        else returning = undefined;
      }
    }, options);
    for (const event of ["wheel", "touchmove"]) window.addEventListener(event, interrupt, options);
    matchMedia("(prefers-reduced-motion: reduce)").addEventListener("change", interrupt, options);
    return () => { listeners.abort(); stop(); };
  }, []);
  return null;
}

// Resource choices change the content without changing the Next route.
export function switchSection(update: () => void) {
  rememberView();
  if (!transition(route(location.pathname), () => {
    flushSync(update);
    current?.commit();
  })) {
    flushSync(update);
    enter();
  }
}

export default function Link({ onNavigate, ...props }: ComponentPropsWithoutRef<typeof NextLink>) {
  const ref = useRef<HTMLAnchorElement>(null);
  const router = useRouter();
  return <NextLink {...props} ref={ref} onNavigate={event => {
    // Next handles modified clicks, new tabs, external links and downloads first.
    let cancelled = false;
    onNavigate?.({ preventDefault() { cancelled = true; event.preventDefault(); } });
    const link = ref.current;
    if (cancelled || !link || link.origin !== location.origin || route(link.pathname) === route(location.pathname)) return;
    if (!props.replace) rememberView();
    const url = link.pathname + link.search + link.hash;
    const navigate = () => {
      if (props.replace) router.replace(url, { scroll: props.scroll });
      else router.push(url, { scroll: props.scroll });
    };
    if (transition(route(link.pathname), navigate, link)) event.preventDefault();
  }} />;
}
