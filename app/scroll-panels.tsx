"use client";

import { useEffect } from "react";
import { useReducedMotion } from "./use-reduced-motion";

const panelSelector = "[data-reveal]";
const textSelector = "[data-reveal-text]";
const selector = `${panelSelector}, ${textSelector}`;
const entering = "is-panel-entering";
const textPending = "is-reveal-text-pending";
const textEntering = "is-reveal-text-entering";
const textDelay = "--reveal-text-delay";
const animationClasses = [entering, textPending, textEntering];
const bottomInset = 56;
const textInterval = 72;
const maxTextDelay = 432;

function clearEntrance(target: Element) {
  target.classList.remove(...animationClasses);
  if (target instanceof HTMLElement) target.style.removeProperty(textDelay);
}

export function ScrollPanels() {
  const reduced = useReducedMotion();
  useEffect(() => {
    if (reduced || !("IntersectionObserver" in window)) return;

    const seen = new WeakSet<Element>();
    const visible = new Map<Element, DOMRectReadOnly>();
    let lastY = window.scrollY;
    let nextTextStart = 0;
    let down = false;
    const revealVisible = () => {
      if (!visible.size) return;

      const limit = window.innerHeight - bottomInset;
      const targets = [...visible].flatMap(([target, box]) => {
        const isText = target.matches(textSelector);
        if (!target.isConnected || (!down && !isText)) return [];
        const { top, left, bottom, height } = box;
        return height > 0 && bottom > 0 && top <= limit ? [{ target, isText, top, left }] : [];
      }).sort((a, b) => a.top - b.top || a.left - b.left);
      const now = performance.now();
      for (const { target, isText } of targets) {
        visible.delete(target);
        seen.add(target);
        intersection.unobserve(target);
        target.classList.remove(textPending);
        const panel = isText ? target.closest(panelSelector) : target;
        if (!down || panel?.matches(":focus-within")) continue;
        if (isText && target instanceof HTMLElement) {
          const delay = Math.max(0, nextTextStart - now);
          // During a large scroll jump, show extra labels immediately instead of keeping them hidden.
          if (delay > maxTextDelay) continue;
          target.style.setProperty(textDelay, `${delay}ms`);
          nextTextStart = now + delay + textInterval;
        }
        target.classList.add(isText ? textEntering : entering);
      }
    };
    // IntersectionObserver reports the first layout of each mounted target.
    // Reading every card in the mutation callback would flush the entire new
    // document while React is still committing it.
    const measured = new WeakSet<Element>();
    const intersection = new IntersectionObserver(entries => {
      for (const { target, boundingClientRect: box, isIntersecting } of entries) {
        if (seen.has(target) || !target.isConnected) continue;
        if (!measured.has(target)) {
          measured.add(target);
          const text = target.matches(textSelector);
          // Already readable on mount (or after Back). Don't hide and replay it.
          if (box.height > 0 && (text ? box.top < innerHeight :
              box.top < innerHeight / 2 || box.bottom <= innerHeight)) {
            seen.add(target);
            intersection.unobserve(target);
            continue;
          }
          if (text && !isIntersecting) target.classList.add(textPending);
        }
        if (isIntersecting) visible.set(target, box);
        else visible.delete(target);
      }
      revealVisible();
    }, { rootMargin: `0px 0px -${bottomInset}px 0px` });

    const elementsIn = (node: Node) => {
      if (!(node instanceof Element) || node.classList.contains("motion-surface")) return [];
      return node.matches(selector) ? [node, ...node.querySelectorAll(selector)] : [...node.querySelectorAll(selector)];
    };
    const observe = (target: Element) => {
      if (!seen.has(target)) intersection.observe(target);
    };
    document.querySelectorAll(selector).forEach(observe);
    const mutations = new MutationObserver(records => {
      for (const { addedNodes, removedNodes } of records) {
        for (const node of addedNodes) if (node.isConnected) elementsIn(node).forEach(observe);
        for (const node of removedNodes) {
          for (const target of elementsIn(node)) {
            if (!target.isConnected) {
              measured.delete(target);
              visible.delete(target);
              intersection.unobserve(target);
              clearEntrance(target);
            }
          }
        }
      }
    });
    mutations.observe(document.body, { childList: true, subtree: true });
    const finish = (event: AnimationEvent) => {
      if (!(event.target instanceof Element)) return;
      if (event.animationName === "editorial-panel-in") event.target.classList.remove(entering);
      if (event.animationName === "editorial-panel-text") clearEntrance(event.target);
    };
    const scroll = () => {
      const next = window.scrollY;
      if (next === lastY) return;
      down = next > lastY;
      lastY = next;
      if (down) revealVisible();
    };
    window.addEventListener("scroll", scroll, { passive: true });
    document.addEventListener("animationend", finish);
    document.addEventListener("animationcancel", finish);
    return () => {
      intersection.disconnect();
      mutations.disconnect();
      window.removeEventListener("scroll", scroll);
      document.removeEventListener("animationend", finish);
      document.removeEventListener("animationcancel", finish);
      document.querySelectorAll(animationClasses.map(name => "." + name).join(", "))
        .forEach(clearEntrance);
    };
  }, [reduced]);

  return null;
}
