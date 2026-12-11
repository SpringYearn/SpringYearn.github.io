"use client";

import { useEffect, useRef } from "react";
import { REDUCED_MOTION_QUERY } from "./swarm/availability";

export function useVisibleVideo(source: string | undefined, onIntent = false) {
  const video = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    const element = video.current;
    if (!element || !source) return;
    const reduced = matchMedia(REDUCED_MOTION_QUERY);
    const hover = matchMedia("(hover: hover) and (pointer: fine)");
    const link = onIntent ? element.closest("a") : null;
    const connection = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection;
    let visible = false;
    let pointed = Boolean(link?.matches(":hover") && hover.matches);
    let focused = Boolean(link?.matches(":focus-visible"));

    const update = () => {
      if (!reduced.matches && !connection?.saveData && visible && !document.hidden && (!onIntent || pointed || focused)) {
        if (element.getAttribute("src") !== source) element.src = source;
        element.muted = true;
        if (element.paused) void element.play().catch(() => {});
      } else {
        element.pause();
        delete element.dataset.playing;
      }
    };

    const enter = (event: PointerEvent) => { pointed = hover.matches && event.pointerType !== "touch"; update(); };
    const leave = () => { pointed = false; update(); };
    const focus = () => { focused = Boolean(link?.matches(":focus-visible")); update(); };
    const blur = () => { focused = false; update(); };
    const playing = () => { if (!element.paused) element.dataset.playing = "true"; };
    link?.addEventListener("pointerenter", enter);
    link?.addEventListener("pointerleave", leave);
    link?.addEventListener("focus", focus);
    link?.addEventListener("blur", blur);
    if (link) element.addEventListener("playing", playing);
    const intersection = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting && entry.intersectionRatio >= .08;
      update();
    }, { threshold: .08 });
    intersection.observe(element);
    document.addEventListener("visibilitychange", update);
    reduced.addEventListener("change", update);
    return () => {
      intersection.disconnect();
      document.removeEventListener("visibilitychange", update);
      reduced.removeEventListener("change", update);
      link?.removeEventListener("pointerenter", enter);
      link?.removeEventListener("pointerleave", leave);
      link?.removeEventListener("focus", focus);
      link?.removeEventListener("blur", blur);
      element.removeEventListener("playing", playing);
      element.pause();
    };
  }, [source, onIntent]);

  return video;
}

export function HomeReel() {
  const video = useVisibleVideo("/works/home-reel.mp4?v=098#t=6.45", true);
  const poster = "/works/home-reel-poster.webp?v=134";

  return <>
    <img src={poster} alt="" width="1600" height="900" />
    <video ref={video} poster={poster} muted loop playsInline preload="none" disablePictureInPicture tabIndex={-1} />
  </>;
}
