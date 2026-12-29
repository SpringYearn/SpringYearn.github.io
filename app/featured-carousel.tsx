"use client";

import { Fragment, useEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import Link from "./page-motion";
import { ArrowLeft, ArrowRight, Pause, Play } from "lucide-react";
import { Localized } from "./localized";
import { projects, projectTitle } from "./portfolio-data";
import { useSiteLanguage } from "./site-language";
import { useNearMedia } from "./use-near-media";
import { REDUCED_MOTION_QUERY } from "./swarm/availability";
import { featuredSummaries, featuredWorkIds } from "./work/featured-data";

const slides = featuredWorkIds.map(id => projects.find(project => project.id === id)!);
const interval = 2000;

export function FeaturedCarousel() {
  const { language, locale, formatCopy } = useSiteLanguage();
  const stage = useRef<HTMLDivElement>(null);
  const near = useNearMedia(stage);
  const swipe = useRef<{ x: number; y: number; id: number } | null>(null);
  const ignoreClick = useRef(false);
  const transferFocus = useRef(false);
  const [index, setIndex] = useState(0);
  const [visible, setVisible] = useState(false);
  const [paused, setPaused] = useState(false);
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const [touching, setTouching] = useState(false);
  const playing = visible && !paused && !hovered && !focused && !touching;

  useEffect(() => {
    const element = stage.current;
    if (!element) return;
    const reduced = matchMedia(REDUCED_MOTION_QUERY);
    const syncMotion = () => setPaused(reduced.matches);
    let onScreen = false;
    const syncVisibility = () => setVisible(onScreen && !document.hidden);
    const observer = new IntersectionObserver(([entry]) => {
      onScreen = entry.intersectionRatio >= .35;
      syncVisibility();
    }, { threshold: .35 });
    // A native fling can consume the next tap even when the slide has settled.
    const keepSwipeLocal = (event: TouchEvent) => {
      const start = swipe.current;
      if (!start || !event.cancelable || event.touches.length !== 1) return;
      const { clientX, clientY } = event.touches[0];
      const dx = Math.abs(clientX - start.x);
      if (dx > 8 && dx > Math.abs(clientY - start.y)) event.preventDefault();
    };
    element.addEventListener("touchmove", keepSwipeLocal, { passive: false });
    observer.observe(element);
    syncMotion();
    reduced.addEventListener("change", syncMotion);
    document.addEventListener("visibilitychange", syncVisibility);
    return () => {
      element.removeEventListener("touchmove", keepSwipeLocal);
      observer.disconnect();
      reduced.removeEventListener("change", syncMotion);
      document.removeEventListener("visibilitychange", syncVisibility);
    };
  }, []);

  useEffect(() => {
    if (transferFocus.current) {
      transferFocus.current = false;
      stage.current?.querySelector<HTMLAnchorElement>("a:not([inert])")?.focus({ preventScroll: true });
    }
    if (!playing) return;
    const timer = window.setTimeout(() => setIndex((index + 1) % slides.length), interval);
    return () => window.clearTimeout(timer);
  }, [index, playing]);

  function step(delta: number) {
    setIndex(current => (current + delta + slides.length) % slides.length);
  }

  function handleKey(event: KeyboardEvent) {
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
    event.preventDefault();
    transferFocus.current = !!stage.current?.contains(event.target as Node);
    step(event.key === "ArrowRight" ? 1 : -1);
  }

  function startSwipe(event: PointerEvent) {
    ignoreClick.current = false;
    if (event.pointerType !== "touch" || !event.isPrimary) return;
    swipe.current = { x: event.clientX, y: event.clientY, id: event.pointerId };
    setTouching(true);
  }

  function finishSwipe(event: PointerEvent) {
    const start = swipe.current;
    if (!start || start.id !== event.pointerId) return;
    swipe.current = null;
    setTouching(false);
    if (event.type === "pointercancel") return;
    const dx = event.clientX - start.x;
    if (Math.abs(dx) < 44 || Math.abs(dx) <= Math.abs(event.clientY - start.y)) return;
    ignoreClick.current = true;
    step(dx < 0 ? 1 : -1);
  }

  return <Localized>
    <section className="editorial-band editorial-feature" aria-labelledby="carousel-title" onKeyDown={handleKey} data-reveal>
      <div className="feature-header">
        <h2 id="carousel-title"><span data-reveal-text>Selected works</span></h2>
        <div className="feature-controls">
          <button type="button" aria-label="Previous featured work" onClick={() => step(-1)}><ArrowLeft /></button>
          <button type="button" aria-label={paused ? "Play slideshow" : "Pause slideshow"} onClick={() => setPaused(!paused)}>
            {paused ? <Play className="feature-play" /> : <Pause className="feature-play" />}
          </button>
          <button type="button" aria-label="Next featured work" onClick={() => step(1)}><ArrowRight /></button>
        </div>
      </div>
      <div className="feature-stage" ref={stage}
        style={{ gridTemplateColumns: slides.map((_, i) => i === index ? "minmax(44px, var(--feature-span, 4fr))" : "minmax(44px, 1fr)").join(" ") }}
        onPointerEnter={event => setHovered(event.pointerType === "mouse")} onPointerLeave={() => setHovered(false)}
        onFocus={() => setFocused(true)} onBlur={() => setFocused(false)}
        onPointerDown={startSwipe} onPointerUp={finishSwipe} onPointerCancel={finishSwipe}
        onClickCapture={event => {
          if (ignoreClick.current && event.detail) {
            event.preventDefault();
            event.stopPropagation();
          }
          ignoreClick.current = false;
        }}>
        {slides.map((project, position) => (
          <Fragment key={project.id}>
            <Link className="editorial-feature-link" href={`/work/${project.id}/`}
              inert={position !== index} aria-labelledby={`edit-title-${project.id} edit-action-${project.id}`}>
              <div className="feature-art" style={{ gridColumn: position + 1 }}>
                {near || position === 0 || position === index ? (
                  <img src={project.thumbnail} alt="" width="1280" height="720" loading="lazy"
                    fetchPriority={position === 0 ? "auto" : "low"} decoding="async" draggable={false} />
                ) : (
                  <noscript><img src={project.thumbnail} alt="" width="1280" height="720" loading="lazy" /></noscript>
                )}
              </div>
              <div className="editorial-feature-copy">
                <div className="feature-heading">
                  <h3 id={`edit-title-${project.id}`} data-localize="off">{projectTitle(project, locale)}</h3>
                  <span className="sr-only" id={`edit-action-${project.id}`}>View details</span>
                  <ArrowRight aria-hidden="true" />
                </div>
                <p data-localize="off">{formatCopy(featuredSummaries[project.id][locale] ?? featuredSummaries[project.id][language])}</p>
              </div>
            </Link>
            {position !== index && (
              <button type="button" className="feature-preview" style={{ gridColumn: position + 1 }}
                aria-label={`Show featured work: ${projectTitle(project, locale)}`}
                onClick={event => {
                  transferFocus.current = event.detail === 0;
                  setFocused(transferFocus.current);
                  setIndex(position);
                }} />
            )}
          </Fragment>
        ))}
      </div>
      <span className="sr-only" aria-live={playing ? "off" : "polite"} aria-atomic="true" data-localize="off">
        {index + 1} / {slides.length} · {projectTitle(slides[index], locale)}
      </span>
    </section>
  </Localized>;
}
