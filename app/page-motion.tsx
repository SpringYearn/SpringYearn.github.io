"use client";

import NextLink from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useLayoutEffect, useRef, useState, type ComponentPropsWithoutRef } from "react";
import { glide, type DelayedMatch } from "./late-transition";
import { resourceMotion } from "./resources/resource-motion";
import { MotionTrack, primeFeathers, springIn } from "./motion-track";

const route = (path: string) => path.replace(/\/+$/, "") || "/";
const reduced = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
const still = () => reduced() || document.visibilityState !== "visible";
type Trip = { path: string; resource?: ReturnType<typeof resourceMotion>; match?: DelayedMatch };
let pending: Trip | undefined;
let active: MotionTrack | undefined;
let requestedTop: string | undefined;
let arrival = 0;

function stop() {
  cancelAnimationFrame(arrival);
  pending = undefined;
  active?.clear();
  active = undefined;
  document.documentElement.removeAttribute("data-route-motion");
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

function inView(box: DOMRect) {
  return box.width > 0 && box.bottom > 68 && box.top < innerHeight;
}

function visible(element?: HTMLElement | null): element is HTMLElement {
  return !!element && inView(element.getBoundingClientRect());
}

// Capture only the selected visual's geometry. Let Next fetch and render the
// destination normally: an async View Transition callback would suspend paint
// (including the cursor and playing reel) for the entire navigation.
function prepare(path: string, url: URL, link?: HTMLAnchorElement) {
  stop();
  if (still()) return;
  const resource = resourceMotion(url);
  const source = artwork(link);
  const title = titlePair(link);
  let match: DelayedMatch | undefined;
  const from = source?.getBoundingClientRect();
  const film = link?.matches(".editorial-work-card") ? source : null;
  // The label and arrow are part of the same link. They can still be on
  // screen after the film itself has just scrolled under the sticky header.
  if (link && from?.width && from.height && (inView(from) || (film && visible(link)))) {
    match = { from, target: () => mediaDestination(link), film: film ?? undefined };
  } else if (visible(title?.from)) {
    match = { from: title.from.getBoundingClientRect(), target: title.to, title: true };
  }
  pending = { path, resource, match };
}

function enter(track: MotionTrack, match?: DelayedMatch) {
  const target = match?.target();
  const box = target?.getBoundingClientRect();
  const heading = document.querySelector<HTMLElement>("main.site-shell h1");
  const title = visible(heading) && heading !== target ? heading : null;
  // Measure before the writes. Keep tall lists, videos and fixed controls out
  // of the animated layer, especially on mobile GPUs.
  const accents = Array.from(document.querySelectorAll<HTMLElement>(
    "main.site-shell :is(.editorial-hero-overline,.archive-jump,.resource-choice-art,.lab-access-note,.pf-help-note,.share-kicker,.board-intro p)"
  )).filter(element => visible(element) && !element.contains(target ?? null));
  // In landscape the first project may land just below the fold. The
  // departing reel should still travel to its real position.
  if (match && target && box?.width && box.height && (match.film || inView(box))) {
    glide(track, match, target, box);
  }
  track.reveal(match?.title ? 136 : 0);
  if (title) {
    if (title.id === "hero-title") {
      Array.from(title.children).forEach((word, i) => springIn(track, word as HTMLElement, 42 * i));
    } else springIn(track, title);
  }
  accents.forEach((element, i) => springIn(track, element, 40 + 24 * i));
}

// Commit before the first paint, after any nested layout effects (anchors,
// filters and resource tabs). An interrupted transition never blocks navigation.
function arrive(path: string, top = false) {
  const trip = pending;
  const view = returning;
  cancelAnimationFrame(arrival);
  arrival = requestAnimationFrame(() => {
    if (trip !== pending || path !== route(location.pathname)) return;
    if (view?.url === location.href) window.scrollTo({ top: view.top, behavior: "instant" });
    else if (top && !location.hash && scrollY) window.scrollTo({ top: 0, behavior: "instant" });
    returning = undefined;
    pending = undefined;
    if (!trip || trip.path !== path || still()) return;
    const track = new MotionTrack();
    active = track;
    if (trip.resource) trip.resource.play(track);
    else enter(track, trip.match);
    document.documentElement.dataset.routeMotion = trip.resource?.move ?? (trip.match?.film ? "reel" : "page");
    track.finish(() => { if (active === track) stop(); });
  });
}

export function PageMotion() {
  const path = route(usePathname() || "/");
  const previous = useRef(path);
  useLayoutEffect(() => {
    if (previous.current === path) return;
    previous.current = path;
    // Let Next perform its focus/anchor work first. Only correct a leftover
    // scroll position in the same frame in which the destination is measured.
    const top = requestedTop === path;
    requestedTop = undefined;
    arrive(path, top);
  }, [path]);

  useLayoutEffect(() => {
    if (!reduced()) primeFeathers();
    const listeners = new AbortController();
    const options = { signal: listeners.signal, passive: true };
    window.addEventListener("pagehide", stop, options);
    window.addEventListener("popstate", event => {
      requestedTop = undefined;
      const view = event.state?.portfolioView;
      returning = view?.url === location.href ? view : undefined;
      const next = route(location.pathname);
      if (next !== previous.current || next === "/resources") {
        prepare(next, new URL(location.href));
        if (next === previous.current) arrive(next);
      } else { stop(); returning = undefined; }
    }, { ...options, capture: true });
    for (const event of ["wheel", "touchmove"]) window.addEventListener(event, stop, options);
    let width = window.innerWidth;
    window.addEventListener("resize", () => {
      const sameWidth = width === window.innerWidth;
      width = window.innerWidth;
      // Mobile browser bars expand when the archive scrolls back to the top.
      // That can happen before the new route commits or during the handoff.
      const reel = pending?.match?.film || document.documentElement.dataset.routeMotion === "reel";
      if (reel && sameWidth && matchMedia("(pointer: coarse), (max-width: 900px)").matches) return;
      stop();
    }, options);
    matchMedia("(prefers-reduced-motion: reduce)").addEventListener("change", stop, options);
    return () => { listeners.abort(); stop(); };
  }, []);
  return null;
}

// Resource choices change the content without changing the Next route.
export function switchSection(url: URL, update: () => void) {
  rememberView();
  prepare(route(location.pathname), url);
  // Keep the explicit selection at click priority. sectionReady starts the
  // animation after React commits, without forcing unrelated work to flush.
  update();
}

// Only the committed tab can provide the new layout. Do not guess when
// React will commit, even if the user reverses direction in the meantime.
export function sectionReady(section: string | null) {
  if (pending?.path === "/resources" && pending.resource?.next === section) {
    arrive(pending.path);
  }
}

type MotionLinkProps = ComponentPropsWithoutRef<typeof NextLink> & {
  scrollOnArrival?: boolean;
};

export default function Link({ onNavigate, onPointerEnter, onFocus, scrollOnArrival, ...props }: MotionLinkProps) {
  const ref = useRef<HTMLAnchorElement>(null);
  const router = useRouter();
  // Only warm up the header destination or list item the visitor is approaching.
  const warm = (anchor: HTMLAnchorElement) => {
    if (props.prefetch !== false || anchor.origin !== location.origin ||
        (anchor.pathname === location.pathname && anchor.search === location.search)) return;
    if ((navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData) return;
    router.prefetch(anchor.pathname + anchor.search);
  };
  // On the reel handoff, arrive() already resets the unanchored destination
  // before measuring it. Avoid another synchronous scroll/layout during commit.
  return <NextLink {...props} scroll={scrollOnArrival ? false : props.scroll} ref={ref}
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
      prepare(route(link.pathname), new URL(link.href), link);
    }} />;
}
