"use client";

import Link from "../page-motion";
import { ArrowDownRight } from "lucide-react";
import { Localized } from "../localized";
import { useSiteLanguage } from "../site-language";
import type { ResourceSection } from "./resource-route";
import "./resource-picker.css";

const choices = [
  {
    id: "project-files",
    title: { en: "Free project files", zh: "免費專案檔" },
    description: { en: "After Effects / DaVinci Resolve · Public downloads", zh: "After Effects / DaVinci Resolve • 公開下載" },
  },
  {
    id: "lab",
    title: { en: "LAB / Tools", zh: "LAB / 工具" },
    description: { en: "Fusion / Blender tools and prototypes · Authorized test builds", zh: "Fusion / Blender 工具與開發原型 • 開放授權測試版" },
  },
] as const;

export function ResourcePicker({ onSelect }: {
  onSelect: (section: ResourceSection) => void;
}) {
  const { language } = useSiteLanguage();
  const title = language === "zh" ? "資源區" : "Resources";
  return <Localized>
    <section className="section-block resource-picker" aria-labelledby="resource-picker-title">
      <div className="resource-picker-heading"><h1 id="resource-picker-title">{title}</h1></div>
      <nav className="resource-choice-grid" aria-label={language === "zh" ? "資源分類" : "Resource categories"}>
        {choices.map(({ id, title, description }) => <Link
          key={id}
          data-reveal
          href={`/resources/#${id}`}
          className={`resource-choice resource-choice-${id}`}
          aria-labelledby={`resource-label-${id}`}
          aria-describedby={`resource-description-${id}`}
          onNavigate={event => { event.preventDefault(); onSelect(id); }}
        >
          <span className="resource-choice-art" aria-hidden="true">
            <span className="resource-choice-art-clip">
              {id === "lab" ? <span className="resource-node-graph">
                <span className="resource-node-wire" />
                <span className="resource-node-wire resource-node-wire-branch" />
                <span className="resource-node resource-node-input" />
                <span className="resource-node resource-node-mix" />
                <span className="resource-node resource-node-output" />
                <span className="resource-node resource-node-branch" />
              </span> : <span className="resource-edit-timeline">
                <span className="resource-edit-ruler">
                  <svg width="100%" height="55%" focusable="false">
                    <line x2="100%" y1="50%" y2="50%" stroke="currentColor" strokeWidth="16" strokeDasharray="1 15" />
                  </svg>
                </span>
                <span className="resource-edit-track"><i /><i /></span>
                <span className="resource-edit-track"><i /><i /></span>
                <span className="resource-edit-track"><i /><i /></span>
                <span className="resource-edit-playhead" />
              </span>}
            </span>
          </span>
          <span className="resource-choice-info">
            <span className="resource-choice-text">
              <span className="resource-choice-title" id={`resource-label-${id}`}>{title[language]}</span>
              <span className="resource-choice-description">
                <span id={`resource-description-${id}`}>{description[language]}</span>
              </span>
            </span>
            <span className="resource-choice-arrow">
              <ArrowDownRight aria-hidden="true" />
            </span>
          </span>
        </Link>)}
      </nav>
    </section>
  </Localized>;
}
