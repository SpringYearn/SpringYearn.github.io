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
  const positions = changingSize ? ids.flatMap(parts).map(el => el?.getBoundingClientRect()) : [];

  // History restores, delayed routes and browsers without View Transitions use
  // the very same endpoints. Animate the destination nodes, never a second link.
  const play = () => {
    const animations: Animation[] = [];
    const slide = (element: HTMLElement, frames: Keyframe[], duration: number, delay = 0) => {
      const effect = element.animate(frames, { duration, delay, fill: "backwards", easing: "cubic-bezier(.22,.74,.22,1)" });
      effect.id = "resource-" + move;
      animations.push(effect);
    };
    const nodes = changingSize ? ids.flatMap(parts) : [document.querySelector<HTMLElement>(".resource-marker")];
    const ends = nodes.map(node => node?.getBoundingClientRect());
    const panels = document.querySelectorAll<HTMLElement>(next ?
      ".resource-tabs ~ :is(.pf-hero, .lab-hero, .lab-records, .pf-help-note, .pf-category-index, .pf-group:not([hidden]))" :
      ".resource-picker-heading, .resource-choice-description, .resource-choice-arrow");
    nodes.forEach((node, i) => {
      const from = changingSize ? positions[i] : marker;
      const to = ends[i];
      if (!from?.width || !to?.width || !node || !to.height || !from.height) return;
      const x = from.x - to.x, y = from.y - to.y;
      const sx = from.width / to.width, sy = from.height / to.height;
      const start = { transformOrigin: "0 0", transform: `translate(${x}px,${y}px) scale(${sx},${sy})` };
      const end = { transformOrigin: "0 0", transform: "none" };
      const frames: Keyframe[] = [start];
      if (changingSize && i % 2 === 0) {
        frames.push({ transformOrigin: "0 0", transform: `translate(${x / 2}px,${y / 2 - 17}px) scale(${(1 + sx) / 2},${(1 + sy) / 2})` });
      }
      frames.push(end);
      slide(node, frames, changingSize ? 490 : 390);
    });
    panels.forEach((panel, i) => {
      const dx = move === "to-lab" ? "16vw" : "-16vw";
      slide(panel, [
        changingSize ? { translate: "0 36px", clipPath: "inset(100% 0 0 0)" } :
          { translate: dx + " 0", clipPath: move === "to-lab" ? "inset(0 0 0 100%)" : "inset(0 100% 0 0)" },
        { translate: "0 0", clipPath: "inset(0)" },
      ], changingSize ? 320 : 390, (changingSize ? 180 : 0) + i * 20);
    });
    return () => animations.forEach(animation => animation.cancel());
  };
  return { move, play };
}
