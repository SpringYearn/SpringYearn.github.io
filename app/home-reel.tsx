"use client";

import { useEffect, useRef } from "react";
import { REDUCED_MOTION_QUERY } from "./swarm/availability";

// A cold visit needn't wait for React and the language catalogue before the
// browser can seek to the first shot. Only inspect the first layout. The hook
// below owns scrolling, preference changes and client-side navigation.
const startVisibleReel = `(() => {
  const video = document.currentScript?.previousElementSibling;
  if (!(video instanceof HTMLVideoElement) || !('IntersectionObserver' in window)) return;
  const initial = new IntersectionObserver(([entry]) => {
    initial.disconnect();
    if (!entry.isIntersecting || !video.isConnected || video.hasAttribute('src') ||
        document.hidden || navigator.connection?.saveData ||
        matchMedia('${REDUCED_MOTION_QUERY}').matches) return;
    video.muted = true;
    video.src = video.dataset.reel;
    video.play().catch(() => {});
  });
  initial.observe(video);
})();`;

export function useVisibleVideo(source: string | undefined, threshold = .08) {
  const video = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    const element = video.current;
    if (!element || !source) return;
    const reduced = matchMedia(REDUCED_MOTION_QUERY);
    const connection = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection;
    let visible = false;

    const update = () => {
      if (!reduced.matches && !connection?.saveData && visible && !document.hidden) {
        if (element.getAttribute("src") !== source) element.src = source;
        element.muted = true;
        if (element.paused) void element.play().catch(() => {});
        else if (element.readyState >= HTMLMediaElement.HAVE_FUTURE_DATA) playing();
      } else {
        element.pause();
        delete element.dataset.playing;
      }
    };

    const playing = () => { if (!element.paused) element.dataset.playing = "true"; };
    element.addEventListener("playing", playing);
    const intersection = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting && entry.intersectionRatio >= threshold;
      update();
    }, { threshold });
    intersection.observe(element);
    document.addEventListener("visibilitychange", update);
    reduced.addEventListener("change", update);
    return () => {
      intersection.disconnect();
      document.removeEventListener("visibilitychange", update);
      reduced.removeEventListener("change", update);
      element.removeEventListener("playing", playing);
      element.pause();
    };
  }, [source, threshold]);

  return video;
}

export function HomeReel() {
  const source = "/works/home-reel.mp4?v=098#t=6.45";
  const video = useVisibleVideo(source, 0);
  const poster = "/works/home-reel-poster.webp?v=134";

  return <>
    <img src={poster} alt="" width="1600" height="900" fetchPriority="high" />
    <span className="reel-scan">
      <video ref={video} data-reel={source} suppressHydrationWarning poster={poster} autoPlay muted loop playsInline preload="none" disablePictureInPicture tabIndex={-1} />
      <script dangerouslySetInnerHTML={{ __html: startVisibleReel }} />
    </span>
  </>;
}
