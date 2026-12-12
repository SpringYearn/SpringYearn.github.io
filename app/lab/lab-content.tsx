"use client";
import { Localized } from "../localized";

import { useEffect, useMemo } from "react";
import Link, { useListingOption } from "../page-motion";
import { ArrowDown, ArrowUp, ArrowUpRight, Download, Plus } from "lucide-react";
import { useSiteLanguage, type Locale } from "../site-language";
import { labExperiments } from "../lab-data";
import { LabDownload } from "./lab-download";
import { LabShare } from "./lab-share";
import builds from "./builds.json";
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
    sort: "Sort by", direction: "Order", asc: "Ascending", desc: "Descending",
    sortKeys: { original: "Original order", updated: "Last updated", created: "Created date", name: "Name", type: "Tool type" },
    sorted: "Current order:",
  },
  zh: {
    contact: "申請測試",
    title: "工具、原型，\n還有一些實驗。",
    access: "僅限授權測試，多數檔案為繁體中文。",
    downloadTotal: "總下載量",
    sort: "排列依據", direction: "排列方向", asc: "升序", desc: "降序",
    sortKeys: { original: "原始順序", updated: "最後更新日", created: "建立日期", name: "名稱", type: "工具類型" },
    sorted: "目前排列：",
  },
};

export function LabContent({ showResourceSections = false }: { showResourceSections?: boolean }) {
  const { language, locale } = useSiteLanguage();
  const { counts, recordDownload } = useLabDownloadTotals();
  const numberFormat = new Intl.NumberFormat(locale);
  const [sortKey, setSortKey] = useListingOption<LabSortKey>("labSort", "updated");
  const [sortDirection, setSortDirection] = useListingOption<LabSortDirection>("labDirection", "desc");
  const projects = useMemo(() => sortLabProjects(labExperiments, sortKey, sortDirection), [sortKey, sortDirection]);
  const t = copy[language];

  useEffect(() => {
    const showNotes = () => {
      if (!/^#lab-\d{2}-notes$/.test(location.hash)) return;
      const notes = document.getElementById(location.hash.slice(1));
      if (!(notes instanceof HTMLDetailsElement)) return;
      notes.open = true;
      notes.closest("article")?.scrollIntoView({ block: "start" });
    };
    showNotes();
    window.addEventListener("hashchange", showNotes);
    return () => window.removeEventListener("hashchange", showNotes);
  }, []);

  return <Localized>
    <>
      {showResourceSections && <ResourceSections active="lab" />}
      <section className="section-block lab-hero" aria-labelledby="lab-title">
        <h1 id="lab-title">{t.title}</h1>
      </section>
      <section className="section-block lab-records" aria-label="DaVinci Resolve / Fusion · Blender">
        <div className="lab-access-note">
          <p>{t.access}</p>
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
          {projects.map(experiment => {
            const estimate = historicalDownloadEstimates[experiment.id] ?? 0;
            const label = estimate ? "Estimated downloads" : t.downloadTotal;
            return (
              <article className="lab-card" key={experiment.id} id={experiment.id.toLowerCase()}
                data-lab-platform={experiment.platform ?? "resolve"} data-reveal>
                <div className="lab-card-top">
                  <span className="lab-date">
                    <time dateTime={experiment.date.created}>{experiment.date.created.replaceAll("-", ".")}</time>
                    {experiment.date.updated !== experiment.date.created && <> — <time dateTime={experiment.date.updated}>{experiment.date.updated.replaceAll("-", ".")}</time></>}
                  </span>
                  <span className="lab-download-total" title={label}>
                    <Download aria-hidden="true" /><span className="sr-only">{label}</span>
                    <strong>{counts && estimate > 0 && <span aria-hidden="true">≈</span>}{counts ? numberFormat.format((counts[experiment.id] ?? 0) + estimate) : "—"}</strong>
                  </span>
                </div>
                <div className="lab-card-main">
                  <h2>
                    <Link className="lab-card-link" href={`/share/lab/${experiment.id.toLowerCase()}/`}
                      prefetch={false} aria-label={`${experiment.title} — View details`}>
                      <span data-localize="off">{experiment.title}</span>
                      <ArrowUpRight aria-hidden="true" />
                    </Link>
                  </h2>
                  <p data-localize="off">{shortDescriptions[experiment.id]?.[locale] ?? experiment.type}</p>
                </div>
                <details className="lab-checkpoint" id={experiment.id.toLowerCase() + "-notes"}>
                  <summary><Plus aria-hidden="true" /><span>Project notes</span></summary>
                  <div className="lab-progress">
                    <p className="lab-type">{experiment.type} · {experiment.status[language]}</p>
                    <p>{experiment.body[language]}</p>
                    <ol className="lab-checkpoint-list">{experiment.history.map((checkpoint, checkpointIndex) => <li key={checkpointIndex}><div className="lab-checkpoint-heading"><time dateTime={checkpoint.date}>{checkpoint.date.replaceAll("-", ".")}</time><span>{checkpoint.title[language]}</span></div><p>{checkpoint.body[language]}</p></li>)}</ol>
                    {experiment.checkpoint && <details className="lab-checkpoint-full"><summary>{language === "en" ? "Full 0.3.5 validation record" : "完整 0.3.5 驗證紀錄"}</summary><p>{experiment.checkpoint.body[language]}</p></details>}
                    {!Object.hasOwn(builds, experiment.id) && <LabShare id={experiment.id} title={experiment.title} language={language} />}
                  </div>
                </details>
                <LabDownload project={experiment} language={language} recordDownload={recordDownload} />
              </article>
            );
          })}
        </div>
      </section>
    </>
  </Localized>;
}
