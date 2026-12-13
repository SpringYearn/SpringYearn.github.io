"use client";

import { Clapperboard, Workflow } from "lucide-react";
import Link from "../page-motion";
import { Localized } from "../localized";
import { useSiteLanguage } from "../site-language";
import type { ResourceSection } from "./resource-route";
import "./resource-picker.css";

export function ResourceSections({ active, onSelect }: {
  active: ResourceSection;
  onSelect?: (section: ResourceSection) => void;
}) {
  const { language } = useSiteLanguage();
  const chinese = language === "zh";
  return <Localized>
    <nav className="section-block resource-tabs" aria-label={chinese ? "資源分類" : "Resource categories"}>
      {([
        ["project-files", chinese ? "免費專案檔" : "Free project files", Clapperboard],
        ["lab", chinese ? "LAB / 工具" : "LAB / Tools", Workflow],
      ] as const).map(([id, label, Icon]) => <Link
        key={id}
        className={`resource-tab resource-choice-${id}`}
        href={`/resources/#${id}`}
        onNavigate={onSelect ? event => { event.preventDefault(); onSelect(id); } : undefined}
        aria-current={active === id ? "page" : undefined}
      >
        <span className="resource-tab-symbol" aria-hidden="true"><Icon /></span>
        <span className="resource-tab-label">{label}</span>
        {active === id && <i className="resource-marker" aria-hidden="true" />}
      </Link>)}
    </nav>
  </Localized>;
}
