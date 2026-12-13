"use client";

import { useEffect, useLayoutEffect, useState } from "react";
import { sectionReady } from "../page-motion";
import { LabContent } from "../lab/lab-content";
import { ProjectFilesContent } from "../project-files/project-files-content";
import { ResourceFrame } from "./resource-frame";
import { selectResource } from "./select-resource";
import { ResourceSections } from "./resource-sections";
import { ResourcePicker } from "./resource-picker";
import { resourceSectionFor, type ResourceSection } from "./resource-route";

export default function ResourcesPage() {
  const [section, setSection] = useState<ResourceSection | null>(null);
  useLayoutEffect(() => { sectionReady(section); }, [section]);
  useLayoutEffect(() => {
    const sync = () => {
      setSection(resourceSectionFor(new URL(window.location.href)));
    };
    sync();
    window.addEventListener("hashchange", sync);
    window.addEventListener("popstate", sync);
    return () => { window.removeEventListener("hashchange", sync); window.removeEventListener("popstate", sync); };
  }, []);
  useEffect(() => {
    const hash = window.location.hash.toLowerCase();
    if (section !== "lab" || !/^#lab-\d{2}$/.test(hash) || new URLSearchParams(window.location.search).has("project")) return;
    const frame = requestAnimationFrame(() => document.getElementById(hash.slice(1))?.scrollIntoView({ block: "start" }));
    return () => cancelAnimationFrame(frame);
  }, [section]);

  return <ResourceFrame section={section} hub>
    {section ? <ResourceSections active={section} onSelect={selectResource} /> : <ResourcePicker onSelect={selectResource} />}
    {section === "lab" && <LabContent />}
    {section === "project-files" && <ProjectFilesContent />}
  </ResourceFrame>;
}
