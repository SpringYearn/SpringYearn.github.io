"use client";

import { useEffect, useState, type RefObject } from "react";

// Native lazy loading can request a whole second screen of artwork. Wait
// until the group approaches, keeping all titles, anchors and sizes in place.
export function useNearMedia(container: RefObject<HTMLElement | null>) {
  const [ready, setReady] = useState(false);
  useEffect(() => {
    const node = container.current;
    if (!node || ready) return;
    const show = () => setReady(true);
    if (!("IntersectionObserver" in window) || node.contains(document.activeElement)) {
      show();
      return;
    }
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) show();
    }, { rootMargin: "640px 0px" });
    observer.observe(node);
    node.addEventListener("focusin", show);
    window.addEventListener("beforeprint", show);
    return () => {
      observer.disconnect();
      node.removeEventListener("focusin", show);
      window.removeEventListener("beforeprint", show);
    };
  }, [container, ready]);
  return ready;
}
