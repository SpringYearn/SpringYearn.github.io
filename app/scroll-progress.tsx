"use client";

import { useLayoutEffect, useRef } from "react";

// Scrolling must not re-render the page, its galleries or its translations.
export function ScrollProgress() {
  const bar = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const line = bar.current;
    if (!line || CSS.supports("animation-timeline: scroll(root block)")) return;
    const update = () => {
      const end = document.documentElement.scrollHeight - window.innerHeight;
      const progress = end > 0 ? Math.max(0, Math.min(1, window.scrollY / end)) : 0;
      line.style.transform = `scaleX(${progress})`;
    };
    update();
    const size = new ResizeObserver(update);
    size.observe(document.body);
    window.addEventListener("resize", update);
    window.addEventListener("scroll", update, { passive: true });
    return () => {
      size.disconnect();
      window.removeEventListener("resize", update);
      window.removeEventListener("scroll", update);
    };
  }, []);

  return <div className="scroll-progress" ref={bar} aria-hidden="true" />;
}
