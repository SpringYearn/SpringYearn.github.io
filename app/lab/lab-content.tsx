"use client";
import { Localized } from "../localized";

import { useMemo, useState } from "react";
import Link from "next/link";
import { ArrowDown, ArrowUp, ArrowUpRight, Download, Plus } from "lucide-react";
import { useSiteLanguage, type Locale } from "../site-language";
import { labExperiments } from "../lab-data";
import { LabDownload } from "./lab-download";
import { historicalDownloadEstimates, useLabDownloadTotals } from "./download-totals";
import summaries from "./summaries.json";
import { ResourceSections } from "../resources/resource-sections";
import { SortSelect } from "../sort-select";
import { sortLabProjects, type LabSortDirection, type LabSortKey } from "./project-sort";

const shortDescriptions: Record<string, Record<Locale, string>> = summaries;
const copy = {
  en: {
    contact: "Request access",
    title: "Small tools,\nideas to test.",
    access: "Authorized testing only. Most builds are in Traditional Chinese.",
    downloadTotal: "Total downloads",
    downloadNote: "Totals include 10–50 estimated downloads per existing build.",
    sort: "Sort by", direction: "Order", asc: "Ascending", desc: "Descending",
    sortKeys: { original: "Original order", updated: "Last updated", created: "Created date", name: "Name", type: "Tool type" },
    sorted: "Current order:",
  },
  zh: {
    contact: "申請測試",
    title: "工具、原型，\n還有一些實驗。",
    access: "僅限授權測試，多數檔案為繁體中文。",
    downloadTotal: "總下載量",
    downloadNote: "既有版本的下載量含 10 至 50 次歷史估算。",
    sort: "排列依據", direction: "排列方向", asc: "升序", desc: "降序",
    sortKeys: { original: "原始順序", updated: "最後更新日", created: "建立日期", name: "名稱", type: "工具類型" },
    sorted: "目前排列：",
  },
};

export function LabContent({ showResourceSections = false }: { showResourceSections?: boolean }) {
  const { language, locale } = useSiteLanguage();
  const { counts, recordDownload } = useLabDownloadTotals();
  const numberFormat = new Intl.NumberFormat(locale);
  const [sortKey, setSortKey] = useState<LabSortKey>("updated");
  const [sortDirection, setSortDirection] = useState<LabSortDirection>("desc");
  const projects = useMemo(() => sortLabProjects(labExperiments, sortKey, sortDirection), [sortKey, sortDirection]);
  const t = copy[language];

  return <Localized>
    <>
      <section className="section-block lab-hero" aria-labelledby="lab-title">
        {showResourceSections && <ResourceSections active="lab" language={language} />}
        <h1 id="lab-title">{t.title}</h1>
      </section>
      <section className="section-block lab-records" aria-label="DaVinci Resolve / Fusion · Blender">
        <div className="lab-access-note">
          <p>{t.access} <span>{t.downloadNote}</span></p>
          <Link href="/#contact" className="text-link">{t.contact}<ArrowUpRight aria-hidden="true" /></Link>
        </div>
        <div className="lab-sort-controls lab-sort-panel">
          <SortSelect id="lab-sort-key" label={t.sort} value={sortKey} options={t.sortKeys} onChange={setSortKey} />
          <fieldset className="lab-sort-direction"><legend className="sr-only">{t.direction}</legend>
            <button type="button" aria-pressed={sortDirection === "asc"} onClick={() => setSortDirection("asc")}><ArrowUp aria-hidden="true" />{t.asc}</button>
            <button type="button" aria-pressed={sortDirection === "desc"} onClick={() => setSortDirection("desc")}><ArrowDown aria-hidden="true" />{t.desc}</button>
          </fieldset>
          <span className="sr-only" role="status">{t.sorted} {t.sortKeys[sortKey]} / {sortDirection === "asc" ? t.asc : t.desc}</span>
        </div>
        <div className="lab-grid">
          {projects.map(experiment => (
            <article className="lab-card" key={experiment.id} id={experiment.id.toLowerCase()}
              data-lab-platform={experiment.platform ?? "resolve"} data-reveal>
              <div className="lab-card-top">
                <span className="lab-date">
                  <time dateTime={experiment.date.created}>{experiment.date.created.replaceAll("-", ".")}</time>
                  {experiment.date.updated !== experiment.date.created && <> — <time dateTime={experiment.date.updated}>{experiment.date.updated.replaceAll("-", ".")}</time></>}
                </span>
                <span className="lab-download-total" title={t.downloadTotal}>
                  <Download aria-hidden="true" /><span className="sr-only">{t.downloadTotal}</span>
                  <strong>{counts ? numberFormat.format((counts[experiment.id] ?? 0) + (historicalDownloadEstimates[experiment.id] ?? 0)) : "—"}</strong>
                </span>
              </div>
              <div className="lab-card-main">
                <h2>{experiment.title}</h2>
                <p data-localize="off">{shortDescriptions[experiment.id]?.[locale] ?? experiment.type}</p>
              </div>
              <details className="lab-checkpoint">
                <summary><Plus aria-hidden="true" /><span>Project notes</span></summary>
                <div className="lab-progress">
                  <p className="lab-type">{experiment.type} · {experiment.status[language]}</p>
                  <p>{experiment.body[language]}</p>
                  <ol className="lab-checkpoint-list">{experiment.history.map((checkpoint, checkpointIndex) => <li key={checkpointIndex}><div className="lab-checkpoint-heading"><time dateTime={checkpoint.date}>{checkpoint.date.replaceAll("-", ".")}</time><span>{checkpoint.title[language]}</span></div><p>{checkpoint.body[language]}</p></li>)}</ol>
                  {experiment.checkpoint && <details className="lab-checkpoint-full"><summary>{language === "en" ? "Full 0.3.5 validation record" : "完整 0.3.5 驗證紀錄"}</summary><p>{experiment.checkpoint.body[language]}</p></details>}
                </div>
              </details>
              <LabDownload project={experiment} language={language} recordDownload={recordDownload} />
            </article>
          ))}
        </div>
      </section>
    </>
  </Localized>;
}
