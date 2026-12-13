"use client";

import { switchSection } from "../page-motion";
import { resourceSectionFor, type ResourceSection } from "./resource-route";

// Hub tabs and the persistent navigation both drive the same URL-backed selection.
export function selectResource(next: ResourceSection | null) {
  const url = new URL(location.href);
  if (next === resourceSectionFor(url)) return window.scrollTo({ top: 0 });
  url.searchParams.delete("project");
  url.hash = next ?? "";
  switchSection(url, () => {
    const oldURL = location.href;
    window.scrollTo({ top: 0, behavior: "instant" });
    history.pushState(history.state, "", url);
    // pushState doesn't dispatch hashchange, which also handles pasted anchors and Back.
    window.dispatchEvent(new HashChangeEvent("hashchange", { oldURL, newURL: url.href }));
  });
}
