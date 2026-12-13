"use client";

import NextLink from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useLayoutEffect, useRef, useState, type ComponentPropsWithoutRef } from "react";
import { flushSync } from "react-dom";
import { glide, type DelayedMatch } from "./late-transition";
import { resourceMotion } from "./resources/resource-motion";

const route = (path: string) => path.replace(/\/+$/, "") || "/";
const reduced = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
const still = () => reduced() || document.visibilityState !== "visible";
type Scene = { path: string; commit: () => void; cancel: () => void; interrupt: () => void };
let current: Scene | undefined;
let requestedTop: string | undefined;
let delayed: DelayedMatch | undefined;
let deferredResource: ReturnType<typeof resourceMotion>;
let cancelGlide: (() => void) | undefined;

function clearGlide() {
  deferredResource = undefined;
  delayed = undefined;
  cancelGlide?.();
  cancelGlide = undefined;
}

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
  const match = delayed;
  const resource = deferredResource;
  // A deep list can be taller than the outgoing page. Restore only after it mounts.
  requestAnimationFrame(() => {
    if (current || returning !== view) return;
    if (view?.url === location.href) window.scrollTo({ top: view.top, behavior: "instant" });
    returning = undefined;
    if (resource && resource === deferredResource && !still()) {
      deferredResource = undefined;
      cancelGlide = resource.play();
      return;
    }
    if (match && match === delayed && match.path === route(location.pathname) && !still()) {
      cancelGlide = glide(match);
    }
    delayed = undefined;
    enter();
  });
}

// Keep the header and cursor live. Only match artwork from the link that was used,
// since the same work can be visible in both the selection and the full archive.
const preview = ".item-preview-visual, .item-preview video, .share-art";
const cardArt = ".archive-entry-art, .pf-detail-preview, .pf-preview-video";
const reelTarget = ".featured-work-card:first-child .featured-work-art";
const labTitle = ".lab-card-link > span";

function artwork(link?: HTMLAnchorElement) {
  if (!link) return null;
  if (link.matches(".editorial-work-card")) return link.querySelector<HTMLElement>(".editorial-work-film");
  if (link.closest(".item-hero") && (link.hash || link.pathname.startsWith("/share/"))) {
    return document.querySelector<HTMLElement>(preview);
  }
  if (link.closest(".share-main-actions") && link.pathname.startsWith("/project-files/")) {
    return document.querySelector<HTMLElement>(".share-art");
  }
  return link.querySelector<HTMLElement>(".featured-work-art, .archive-entry-art, .feature-art")
    ?? link.closest(".pf-card")?.querySelector<HTMLElement>(cardArt);
}

function mediaDestination(link: HTMLAnchorElement) {
  if (link.matches(".editorial-work-card")) return document.querySelector<HTMLElement>(reelTarget);
  if (link.hash) return document.getElementById(link.hash.slice(1))?.querySelector<HTMLElement>(cardArt);
  return document.querySelector<HTMLElement>(preview);
}

function titlePair(link?: HTMLAnchorElement) {
  if (link?.matches(".lab-card-link")) return {
    from: link.querySelector<HTMLElement>("span"),
    to: () => document.getElementById("resource-name"),
  };
  if (link?.matches(".share-origin") && link.hash.startsWith("#lab-")) return {
    from: document.getElementById("resource-name"),
    to: () => document.getElementById(link.hash.slice(1))?.querySelector<HTMLElement>(labTitle),
  };
}

function visible(element?: HTMLElement | null): element is HTMLElement {
  const box = element?.getBoundingClientRect();
  return !!box && box.width > 0 && box.bottom > 68 && box.top < innerHeight;
}

function enter() {
  if (still()) return;
  // A short entry also covers history restores, slow routes and older browsers.
  let index = 0;
  for (const panel of document.querySelectorAll<HTMLElement>("main.site-shell > :is(section, .section-block, .pf-help-note, .pf-category-index, .pf-group)")) {
    const box = panel.getBoundingClientRect();
    if (box.top >= innerHeight || box.bottom <= 0) continue;
    panel.animate?.([{ clipPath: "inset(0 0 12% 0)", translate: "0 32px" }, { clipPath: "inset(0)", translate: "0 0" }],
      { duration: 350, delay: Math.min(90, 30 * index++), fill: "backwards", easing: "cubic-bezier(.2,.72,.25,1)" });
  }
}

function transition(path: string, update: () => void, link?: HTMLAnchorElement, url = new URL(link?.href ?? location.href)) {
  current?.cancel();
  clearGlide();
  if (still()) return false;

  const root = document.documentElement;
  const resource = resourceMotion(url);
  const source = artwork(link);
  const match = visible(source);
  const title = titlePair(link);
  const defer = () => {
    deferredResource = resource;
    if (match && link && source.isConnected) {
      delayed = { path, from: source.getBoundingClientRect(), target: () => mediaDestination(link),
        film: link.matches(".editorial-work-card") ? source : undefined };
    } else if (visible(title?.from)) {
      delayed = { path, from: title.from.getBoundingClientRect(), target: title.to };
    }
  };
  if (typeof document.startViewTransition !== "function") { defer(); return false; }
  if (match) source.dataset.routeMedia = "";
  if (visible(title?.from)) title.from.dataset.routeTitle = "";
  const pointer = document.querySelector<HTMLElement>(".art-cursor.is-visible");
  if (pointer) {
    root.style.setProperty("--pointer-x", pointer.style.getPropertyValue("--cursor-x"));
    root.style.setProperty("--pointer-y", pointer.style.getPropertyValue("--cursor-y"));
  }
  root.dataset.routeMotion = resource?.move ?? (link?.matches(".editorial-work-card") ? "reel" : "page");
  let target: HTMLElement | null | undefined;
  let nextTitle: HTMLElement | null | undefined;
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
    title?.from?.removeAttribute("data-route-title");
    nextTitle?.removeAttribute("data-route-title");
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
        if (current !== scene) return;
        if (returning?.url === location.href) {
          window.scrollTo({ top: returning.top, behavior: "instant" });
          returning = undefined;
        }
        if (match && link) {
          target = mediaDestination(link);
          if (visible(target)) target.dataset.routeMedia = "";
        }
        if (title?.from?.hasAttribute("data-route-title")) {
          nextTitle = title.to();
          if (visible(nextTitle)) nextTitle.dataset.routeTitle = "";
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
      timeout = window.setTimeout(() => {
        defer();
        scene.cancel();
      }, 210);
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
    // Align the artwork before the snapshot. Keyboard focus can move the
    // viewport again on the first paint. Never override an interrupted trip.
    if (requestedTop === path && !location.hash) {
      const scene = current;
      const align = () => window.scrollTo({ top: 0, behavior: "instant" });
      align();
      requestAnimationFrame(() => {
        if (scene === current && previous.current === path && !location.hash && scrollY) align();
      });
    }
    requestedTop = undefined;
    if (current?.path === path) current.commit();
    else { current?.cancel(); restoreView(); }
  }, [path]);

  useLayoutEffect(() => {
    const stop = () => { clearGlide(); current?.cancel(); };
    const listeners = new AbortController();
    const options = { signal: listeners.signal, passive: true };
    const interrupt = () => { clearGlide(); current?.interrupt(); };
    window.addEventListener("pagehide", stop, options);
    window.addEventListener("popstate", event => {
      stop();
      requestedTop = undefined;
      const view = event.state?.portfolioView;
      returning = view?.url === location.href ? view : undefined;
      const next = route(location.pathname);
      if (next !== previous.current) {
        // The router owns history navigation. Capture the outgoing page before it commits.
        transition(next, () => {});
      } else if (previous.current === "/resources") {
        if (!still()) deferredResource = resourceMotion(new URL(location.href));
        restoreView();
      } else returning = undefined;
    }, { ...options, capture: true });
    for (const event of ["wheel", "touchmove"]) window.addEventListener(event, interrupt, options);
    matchMedia("(prefers-reduced-motion: reduce)").addEventListener("change", interrupt, options);
    return () => { listeners.abort(); stop(); };
  }, []);
  return null;
}

// Resource choices change the content without changing the Next route.
export function switchSection(url: URL, update: () => void) {
  rememberView();
  if (!transition(route(location.pathname), () => {
    flushSync(update);
    current?.commit();
  }, undefined, url)) {
    flushSync(update);
    restoreView();
  }
}

export default function Link({ onNavigate, onPointerEnter, onFocus, ...props }: ComponentPropsWithoutRef<typeof NextLink>) {
  const ref = useRef<HTMLAnchorElement>(null);
  const router = useRouter();
  // Long lists only warm up the item under the pointer or keyboard focus.
  const warm = (anchor: HTMLAnchorElement) => {
    if (props.prefetch !== false || anchor.origin !== location.origin) return;
    if ((navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData) return;
    router.prefetch(anchor.pathname + anchor.search);
  };
  return <NextLink {...props} ref={ref}
    onPointerEnter={event => {
      onPointerEnter?.(event);
      if (props.prefetch !== false || event.pointerType !== "mouse") return;
      // Don't fetch each project that passes under a stationary cursor while scrolling.
      const anchor = event.currentTarget;
      window.setTimeout(() => {
        if (anchor.isConnected && anchor.matches(":hover")) warm(anchor);
      }, 85);
    }}
    onFocus={event => { onFocus?.(event); warm(event.currentTarget); }}
    onNavigate={event => {
      // Next handles modified clicks, new tabs, external links and downloads first.
      let cancelled = false;
      onNavigate?.({ preventDefault() { cancelled = true; event.preventDefault(); } });
      const link = ref.current;
      if (cancelled || !link || link.origin !== location.origin || route(link.pathname) === route(location.pathname)) return;
      if (!props.replace) rememberView();
      requestedTop = link.hash || props.scroll === false ? undefined : route(link.pathname);
      const url = link.pathname + link.search + link.hash;
      const navigate = () => {
        if (props.replace) router.replace(url, { scroll: props.scroll });
        else router.push(url, { scroll: props.scroll });
      };
      if (transition(route(link.pathname), navigate, link)) event.preventDefault();
    }} />;
}
