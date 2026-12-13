"use client";

import { useLayoutEffect, useRef } from "react";

// Read positions only on a filter/sort action. Batch the two layout reads
// around React's commit and only animate cards in the visible part of the list.
export function useListingMotion(items: readonly unknown[]) {
  const grid = useRef<HTMLDivElement>(null);
  const previous = useRef<Map<Element, DOMRect> | null>(null);

  function measure() {
    return new Map(Array.from(grid.current?.children ?? [], card => [card, card.getBoundingClientRect()]));
  }

  function change<T extends string>(current: T, set: (next: T) => void) {
    return (next: T) => {
      if (next === current) return;
      if (!matchMedia("(prefers-reduced-motion: reduce)").matches) previous.current = measure();
      set(next);
    };
  }

  useLayoutEffect(() => {
    const before = previous.current;
    previous.current = null;
    if (!before) return;
    const effects: Animation[] = [];
    for (const [card, box] of measure()) {
      if (box.top >= innerHeight || box.bottom <= 0 || !box.width) continue;
      const old = before.get(card);
      const nearby = old && old.bottom > 0 && old.top < innerHeight;
      const start = nearby
        ? { transform: `translate(${old.x - box.x}px, ${old.y - box.y}px) scale(${old.width / box.width})` }
        : { transform: "translateY(24px)", clipPath: "inset(0 0 85% 0)" };
      const animation = card.animate([
        { transformOrigin: "0 0", ...start },
        { transformOrigin: "0 0", transform: "none", clipPath: "inset(0)" },
      ], { duration: 350, delay: Math.min(effects.length * 38, 114), fill: "backwards", easing: "cubic-bezier(.22,.74,.22,1)" });
      animation.id = "listing-layout";
      effects.push(animation);
    }
    return () => effects.forEach(effect => effect.cancel());
  }, [items]);

  return { grid, change };
}
