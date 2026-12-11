"use client";

import { useEffect } from "react";

const smoothWheelQuery = "(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)";
const nativeWheelTargets = "dialog, input, select, textarea, [contenteditable], video[controls], .board-viewport";
const damping = 150;

function usesNativeWheel(event: WheelEvent) {
  for (const target of event.composedPath()) {
    if (target === document.body || target === document.documentElement) break;
    if (!(target instanceof Element)) continue;
    if (target.matches(nativeWheelTargets)) return true;
    if (target.scrollHeight > target.clientHeight) {
      const { overflowY } = getComputedStyle(target);
      if (overflowY === "auto" || overflowY === "scroll") return true;
    }
  }
  return false;
}

export function SmoothScroll() {
  useEffect(() => {
    const root = document.scrollingElement;
    if (!root) return;
    const media = matchMedia(smoothWheelQuery);
    const listeners = new AbortController();
    const limit = () => Math.max(0, root.scrollHeight - root.clientHeight);
    let frame = 0;
    let previousTime = 0;
    let position = window.scrollY;
    let destination = position;
    let maximum = limit();

    const isLocked = () => document.body.hasAttribute("data-scroll-locked") ||
      document.querySelector("dialog[open]") !== null;
    const stop = () => {
      cancelAnimationFrame(frame);
      frame = 0;
      previousTime = 0;
    };

    const animate = (time: number) => {
      frame = 0;
      const actual = window.scrollY;
      const nextMaximum = limit();
      const shift = actual - position;
      const movedByBrowser = Math.abs(shift) > 1;
      if (isLocked() || (movedByBrowser && nextMaximum === maximum)) {
        stop();
        return;
      }
      // If loading content changes the page height, ease from the browser's anchored position.
      if (movedByBrowser) {
        position = actual;
        destination += shift;
      }
      maximum = nextMaximum;
      const elapsed = previousTime ? Math.min(time - previousTime, 48) : 1000 / 60;
      previousTime = time;
      destination = Math.min(maximum, Math.max(0, destination));
      position += (destination - position) * (1 - Math.exp(-elapsed / damping));
      if (Math.abs(destination - position) < .6) position = destination;

      // Each frame advances the native scroll position, including for scroll-linked animations.
      window.scrollTo({ top: position, behavior: "instant" });
      if (position === destination) previousTime = 0;
      else frame = requestAnimationFrame(animate);
    };

    const wheel = (event: WheelEvent) => {
      const mode = event.deltaMode;
      if (!event.cancelable || event.defaultPrevented || event.ctrlKey || event.metaKey ||
        event.shiftKey || event.altKey || Math.abs(event.deltaX) >= Math.abs(event.deltaY) ||
        isLocked() || usesNativeWheel(event)) {
        stop();
        return;
      }

      const delta = event.deltaY * (mode === WheelEvent.DOM_DELTA_LINE ? 20 :
        mode === WheelEvent.DOM_DELTA_PAGE ? root.clientHeight : 1);
      const actual = window.scrollY;
      if (!frame || Math.abs(actual - position) > 1) {
        stop();
        position = destination = actual;
      }
      // Reverse immediately, even while the previous wheel movement is still settling.
      const start = delta * (destination - position) < 0 ? actual : destination;
      maximum = limit();
      destination = Math.min(maximum, Math.max(0, start + delta));
      if (!frame && destination === actual) return;

      event.preventDefault();
      if (!frame) frame = requestAnimationFrame(animate);
    };

    const syncPreference = () => {
      window.removeEventListener("wheel", wheel);
      stop();
      if (media.matches) window.addEventListener("wheel", wheel, { passive: false });
    };
    syncPreference();
    media.addEventListener("change", syncPreference, { signal: listeners.signal });
    const options = { capture: true, passive: true, signal: listeners.signal };
    for (const event of ["pointerdown", "keydown", "hashchange", "popstate", "pagehide"]) {
      window.addEventListener(event, stop, options);
    }
    document.addEventListener("visibilitychange", stop, options);
    return () => {
      listeners.abort();
      window.removeEventListener("wheel", wheel);
      stop();
    };
  }, []);

  return null;
}
