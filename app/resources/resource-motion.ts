import { MotionTrack, springIn, travel } from "../motion-track";
import { resourceSectionFor, type ResourceSection } from "./resource-route";

const ids = ["project-files", "lab"] as const;
type Move = "gather" | "unfold" | "to-lab" | "to-files";

function parts(id: ResourceSection) {
  const root = document.querySelector(`.resource-choice-${id}`);
  return [
    root?.querySelector<HTMLElement>(".resource-choice-art, .resource-tab-symbol"),
    root?.querySelector<HTMLElement>(".resource-choice-title, .resource-tab-label"),
  ];
}

// Read the actual outgoing layout, not just location: popstate has already changed the URL.
export function resourceMotion(url: URL) {
  const path = url.pathname.replace(/\/+$/, "");
  const next = path === "/resources" ? resourceSectionFor(url) :
    path === "/lab" || path === "/project-files" ? path.slice(1) : undefined;
  if (next === undefined) return;
  const tab = document.querySelector(".resource-tab[aria-current]");
  const active = tab && (tab.classList.contains("resource-choice-lab") ? "lab" : "project-files");
  if (active === next || (!tab && !document.querySelector(".resource-choice-grid"))) return;
  const move: Move = !active ? "gather" : !next ? "unfold" : next === "lab" ? "to-lab" : "to-files";
  const marker = tab?.querySelector(".resource-marker")?.getBoundingClientRect();
  const changingSize = !active || !next;
  const sources = changingSize ? ids.flatMap(parts).map(node => node && ({
    node, rect: node.getBoundingClientRect(),
  })) : [];
  // Only the outgoing heading travels with the list. No cards, forms, IDs
  // or playing videos are copied, and the tab row stays interactive.
  const title = document.querySelector<HTMLElement>(".lab-hero h1, .pf-hero h1");
  const outgoing = !changingSize && title ? { text: title.textContent, rect: title.getBoundingClientRect() } : null;

  function measure() {
    const panels = Array.from(document.querySelectorAll<HTMLElement>(next ?
      ".resource-tabs ~ :is(.pf-hero, .lab-hero, .pf-help-note, .pf-category-index, .pf-group:not([hidden])), .lab-records > :is(.lab-access-note,.lab-sort-controls,.lab-grid)" :
      ".resource-picker-heading, .resource-choice-description, .resource-choice-arrow"));
    // Slide just the visible cards, with their original grid's shared timing.
    // Promoting either full list also rasterizes off-screen watermarks/video.
    const onScreen = (node: HTMLElement) => {
      const rect = node.getBoundingClientRect();
      return rect.top < innerHeight && rect.bottom > 0;
    };
    const visible = panels.filter(onScreen);
    const layers = changingSize ? [] : visible.map(panel => {
      if (!panel.matches(".lab-grid, .pf-group")) return [panel];
      return Array.from(panel.querySelectorAll<HTMLElement>(".lab-card, .pf-card")).filter(onScreen);
    });
    const row = document.querySelector(".resource-tabs")?.getBoundingClientRect();
    const line = document.querySelector<HTMLElement>(".resource-marker");
    const end = line?.getBoundingClientRect();
    const mainTitle = document.querySelector<HTMLElement>(".lab-hero h1, .pf-hero h1");
    const endpoints = changingSize ? ids.flatMap(parts).map(node => node && ({
      node, rect: node.getBoundingClientRect(),
    })) : [];
    return { visible, layers, row, line, end, mainTitle, endpoints };
  }

  function play(track: MotionTrack) {
    const { visible, layers, row, line, end, mainTitle, endpoints } = measure();
    if (!changingSize) {
      const direction = next === "lab" ? 1 : -1;
      if (marker && line && end?.width) {
        const x = marker.x - end.x, width = marker.width / end.width;
        const stretch = 1.28 * (width + 1) / 2;
        track.pivot(line, "left");
        const pose = (left: number, scale: number, offset: number) => ({
          transform: `translateX(${left}px) scaleX(${scale})`, offset,
        });
        track.play(line, "tab-stretch", [
          pose(x,width,0), pose(x / 2 + (marker.width + end.width) / 4 - stretch * end.width / 2,stretch,.44),
          pose(0,.97,.84), pose(0,1,1),
        ], 390, 0, travel);
      }
      if (outgoing && outgoing.rect.bottom > 0) {
        const ghost = document.createElement("div");
        ghost.className = "resource-title-flight";
        ghost.textContent = outgoing.text;
        track.mount(ghost, outgoing.rect);
        track.play(ghost, "previous-list", [
          { transform: "none" },
          { transform: `translate3d(${-direction * 100}vw,0,0) scale(.94,1.05)` },
        ], 365, 0, travel);
      }
      if (mainTitle) springIn(track, mainTitle, 0, direction);
      layers.forEach((group, i) => {
        const sign = direction * (i === 0 ? 100 : 62);
        for (const panel of group) track.play(panel, "resource-" + move, [
          { transform: `translate3d(${sign}vw,0,0)`, offset: 0 },
          { transform: `translate3d(${-direction * 5}px,0,0)`, offset: .86 },
          { transform: "none", offset: 1 },
        ], 375, i * 12, travel);
      });
      return;
    }

    if (row) track.reveal(244, row.bottom);
    endpoints.forEach((endpoint, i) => {
      const source = sources[i];
      if (!endpoint || !source || !endpoint.rect.width || !source.rect.width) return;
      const { node, rect: to } = endpoint;
      const from = source.rect;
      const large = next ? from : to;
      const small = next ? to : from;
      const graphic = i % 2 === 0;
      const sx = small.width / large.width, sy = small.height / large.height;
      const dx = small.x - large.x, dy = small.y - large.y;
      const pose = (p: number, bow: number, stretch: number) => ({
        transform: `translate3d(${dx * p}px,${dy * p + bow}px,0) scale(${(1 + (sx - 1) * p) * stretch},${(1 + (sy - 1) * p) / stretch})`,
      });
      const frames = [pose(0,0,1), pose(.56,graphic ? -25 : 5,graphic ? .92 : 1.04), pose(1,0,1)];
      if (next) {
        // Shrink the actual timeline / node diagram, never an enlarged icon.
        const visual = source.node.cloneNode(true) as HTMLElement;
        visual.removeAttribute("id");
        visual.style.setProperty("--resource-art-height", from.height + "px");
        track.mount(visual, from);
        track.play(visual, "resource-gather", frames, 425, 0, travel);
        track.play(visual, "diagram-handoff", [
          { maskPosition: "0 0%" }, { maskPosition: "0 100%" },
        ], 96, 284, "linear");
        track.play(node, "tab-arrival", [
          { maskImage: "var(--feather-down)", maskSize: "100% 230%", maskPosition: "0 0%", transform: "translateY(5px) scaleY(.92)" },
          { maskImage: "var(--feather-down)", maskSize: "100% 230%", maskPosition: "0 100%", transform: "none" },
        ], 96, 284, "linear");
      } else {
        track.pivot(node, "0 0");
        track.play(node, "resource-unfold", frames.reverse(), 425, 0, travel);
      }
    });
    if (line) track.play(line, "tab-arrival", [{ transform: "scaleX(0)" }, { transform: "none" }], 185, 282);
    if (mainTitle) springIn(track, mainTitle, 192);
    if (!next) visible.forEach((panel, i) => {
      if (i === 0) {
        springIn(track, panel, 126);
        track.play(panel, "unfold-title", [
          { maskImage: "var(--feather-up)", maskSize: "100% 230%", maskPosition: "0 100%" },
          { maskImage: "var(--feather-up)", maskSize: "100% 230%", maskPosition: "0 0%" },
        ], 170, 175);
      }
      else track.play(panel, "resource-caption", [
        { transform: "translateY(-16px) scaleY(0)" }, { transform: "none" },
      ], 200, 212);
    });
  }
  return { move, next, play };
}
