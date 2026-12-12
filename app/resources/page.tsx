"use client";

import { useEffect, useLayoutEffect, useState } from "react";
import { LabContent } from "../lab/lab-content";
import { ProjectFilesContent } from "../project-files/project-files-content";
import { ResourceFrame } from "./resource-frame";
import { switchSection } from "../page-motion";
import { ResourceSections } from "./resource-sections";
import { ResourcePicker } from "./resource-picker";
import { resourceSectionFor, type ResourceSection } from "./resource-route";

export default function ResourcesPage() {
  const [section, setSection] = useState<ResourceSection | null>(null);
  useLayoutEffect(() => {
    const sync = () => {
      setSection(resourceSectionFor(new URL(window.location.href)));
    };
    sync();
    window.addEventListener("hashchange", sync);
    window.addEventListener("popstate", sync);
    return () => { window.removeEventListener("hashchange", sync); window.removeEventListener("popstate", sync); };
  }, []);
  const select = (next: ResourceSection | null) => {
    if (next === section) return window.scrollTo({ top: 0 });
    switchSection(() => {
      window.scrollTo({ top: 0, behavior: "instant" });
      const url = new URL(window.location.href);
      url.searchParams.delete("project");
      url.hash = next ?? "";
      window.history.pushState(window.history.state, "", url);
      setSection(next);
    });
  };
  useEffect(() => {
    const hash = window.location.hash.toLowerCase();
    if (section !== "lab" || !/^#lab-\d{2}$/.test(hash) || new URLSearchParams(window.location.search).has("project")) return;
    const frame = requestAnimationFrame(() => document.getElementById(hash.slice(1))?.scrollIntoView({ block: "start" }));
    return () => cancelAnimationFrame(frame);
  }, [section]);

  return <ResourceFrame section={section} onBrowseResources={() => select(null)}>
    {section ? <ResourceSections active={section} onSelect={select} /> : <ResourcePicker onSelect={select} />}
    {section === "lab" && <LabContent />}
    {section === "project-files" && <ProjectFilesContent />}
  </ResourceFrame>;
}
