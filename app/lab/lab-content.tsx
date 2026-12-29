"use client";
import { Localized } from "../localized";

import { createContext, memo, useContext, useEffect, useMemo } from "react";
import Link, { useListingOption } from "../page-motion";
import { useRouter } from "next/navigation";
import { ArrowDown, ArrowUp, ArrowUpRight, Download } from "lucide-react";
import { useSiteLanguage, type Locale } from "../site-language";
import { labExperiments } from "../lab-data";
import { LabDownload } from "./lab-download";
import { historicalDownloadEstimates, useLabDownloadTotals } from "./download-totals";
import summaries from "./summaries.json";
import { ResourceSections } from "../resources/resource-sections";
import { useListingMotion } from "../use-listing-motion";
import { SortSelect } from "../sort-select";
import { sortLabProjects, type LabSortDirection, type LabSortKey } from "./project-sort";

// A totals refresh must not rebuild every password dialog.
const CardDownload = memo(LabDownload);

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

// A count response often arrives during the slide. Update only the digits,
// without reconciling the grid and all its links halfway through the motion.
type Totals = ReturnType<typeof useLabDownloadTotals>;
const DownloadCounts = createContext<Totals["counts"]>(null);

function DownloadCount({ id, estimate, format }: { id: string; estimate: number; format: Intl.NumberFormat }) {
  const counts = useContext(DownloadCounts);
  return <strong>{counts && estimate > 0 && <span aria-hidden="true">≈</span>}{counts ? format.format((counts[id] ?? 0) + estimate) : "—"}</strong>;
}

export function LabContent({ showResourceSections = false }: { showResourceSections?: boolean }) {
  const { counts, recordDownload } = useLabDownloadTotals();
  return <DownloadCounts.Provider value={counts}>
    <LabListing showResourceSections={showResourceSections} recordDownload={recordDownload} />
  </DownloadCounts.Provider>;
}

const LabListing = memo(function LabListing({ showResourceSections, recordDownload }: {
  showResourceSections: boolean; recordDownload: Totals["recordDownload"];
}) {
  const { language, locale, formatCopy } = useSiteLanguage();
  const numberFormat = useMemo(() => new Intl.NumberFormat(locale), [locale]);
  const [sortKey, setSortKey] = useListingOption<LabSortKey>("labSort", "updated");
  const [sortDirection, setSortDirection] = useListingOption<LabSortDirection>("labDirection", "desc");
  const projects = useMemo(() => sortLabProjects(labExperiments, sortKey, sortDirection), [sortKey, sortDirection]);
  const t = copy[language];

  // Bookmarks from before notes moved to the individual tool pages.
  const router = useRouter();
  useEffect(() => {
    const openBookmark = () => {
      const id = location.hash.match(/^#(lab-\d{2})-notes$/i)?.[1]?.toLowerCase();
      if (id && labExperiments.some(item => item.id.toLowerCase() === id)) {
        router.replace(`/share/lab/${id}/#project-notes`, { scroll: false });
      }
    };
    openBookmark();
    window.addEventListener("hashchange", openBookmark);
    return () => window.removeEventListener("hashchange", openBookmark);
  }, [router]);

  const { grid, change } = useListingMotion(projects);
  const order = change(sortDirection, setSortDirection);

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
          <SortSelect id="lab-sort-key" label={t.sort} value={sortKey} options={t.sortKeys} onChange={change(sortKey, setSortKey)} />
          <fieldset className="lab-sort-direction"><legend className="sr-only">{t.direction}</legend>
            <button type="button" aria-pressed={sortDirection === "asc"} onClick={() => order("asc")}><ArrowUp aria-hidden="true" />{t.asc}</button>
            <button type="button" aria-pressed={sortDirection === "desc"} onClick={() => order("desc")}><ArrowDown aria-hidden="true" />{t.desc}</button>
          </fieldset>
          <span className="sr-only" role="status">{t.sorted} {t.sortKeys[sortKey]} / {sortDirection === "asc" ? t.asc : t.desc}</span>
        </div>
        <div ref={grid} className="lab-grid">
          {projects.map(experiment => {
            const estimate = historicalDownloadEstimates[experiment.id] ?? 0;
            const label = estimate ? "Estimated downloads" : t.downloadTotal;
            return (
              <article className="lab-card" key={experiment.id} id={experiment.id.toLowerCase()}
                data-lab-platform={experiment.platform ?? "resolve"}>
                <div className="lab-card-top">
                  <span className="lab-date">
                    <time dateTime={experiment.date.created}>{experiment.date.created.replaceAll("-", ".")}</time>
                    {experiment.date.updated !== experiment.date.created && <> — <time dateTime={experiment.date.updated}>{experiment.date.updated.replaceAll("-", ".")}</time></>}
                  </span>
                  <span className="lab-download-total" title={label}>
                    <Download aria-hidden="true" /><span className="sr-only">{label}</span>
                    <DownloadCount id={experiment.id} estimate={estimate} format={numberFormat} />
                  </span>
                </div>
                <div className="lab-card-main">
                  <h2>
                    <Link className="lab-card-link" href={`/share/lab/${experiment.id.toLowerCase()}/`}
                      prefetch={false} aria-label={`${experiment.title} — View details`}>
                      <span data-localize="off" data-reveal>{experiment.title}</span>
                      <ArrowUpRight aria-hidden="true" />
                    </Link>
                  </h2>
                  <p data-localize="off">{formatCopy(shortDescriptions[experiment.id]?.[locale] ?? experiment.type)}</p>
                </div>
                <CardDownload project={experiment} language={language} recordDownload={recordDownload} deferDialog />
              </article>
            );
          })}
        </div>
      </section>
    </>
  </Localized>;
});
