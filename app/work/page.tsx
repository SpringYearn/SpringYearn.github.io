"use client";

import { useMemo } from "react";
import { useNearMedia } from "../use-near-media";
import { ScrollProgress } from "../scroll-progress";
import Link, { useListingOption } from "../page-motion";
import { ArrowDown, ArrowUp, ArrowUpRight, ArrowRight, Play } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Localized } from "../localized";
import { useSiteLanguage } from "../site-language";
import { projects, projectTitle, type Category, type Project } from "../portfolio-data";
import { SiteStatus } from "../site-status";
import { ForNever } from "../for-never";
import { useListingMotion } from "../use-listing-motion";
import { SortSelect } from "../sort-select";
import { useVisibleVideo } from "../home-reel";
import { projectDates } from "./project-dates";
import { sortWorkProjects, type WorkSortDirection, type WorkSortKey } from "./project-sort";
import { WorkDate } from "./work-date";
import { FeaturedWork } from "./featured-work";
import "./work.css";

const copy = {
  en: {
    title: "Work archive",
    filters: {
      all: "All",
      design: "APP / UI",
      editing: "Editing / Motion",
      "3d": "3D",
      drawing: "Drawing",
    },
    atlasTitle: "All work",
    sort: "Sort by", direction: "Order", asc: "Ascending", desc: "Descending", sorted: "Current order:",
    sortKeys: { original: "Original order", date: "Artwork date clues", created: "Source file created", updated: "Last updated", name: "Name", category: "Discipline" },
    dateNote: "Last updated uses file modification dates when known, then publication dates or existing year clues. Unconfirmed dates stay last.",
    view: "View details",
    backTop: "Back to top",
  },
  zh: {
    title: "作品集",
    filters: {
      all: "全部",
      design: "APP / UI",
      editing: "剪輯 / 動態設計",
      "3d": "3D",
      drawing: "繪畫",
    },
    atlasTitle: "所有作品",
    sort: "排列依據", direction: "排列方向", asc: "升序", desc: "降序", sorted: "目前排列：",
    sortKeys: { original: "原始順序", date: "作品日期", created: "原檔建立日", updated: "最後更新日", name: "名稱", category: "媒介分類" },
    dateNote: "依作品完成或發布時間排序（未標註日期之早期作品列於最後）。",
    view: "查看詳情",
    backTop: "回到頂端",
  },
};

// Reserve each print's original proportions before its lazy image arrives.
const archiveRatios: Record<string, string> = {
  "06": "1 / 1", "11": "1437 / 2048", "12": "1447 / 2048", "13": "1448 / 2048",
  "14": "1414 / 2000", "22": "1462 / 2048", "23": "2048 / 1470", "24": "1472 / 2048",
  "25": "1447 / 2048", "26": "2048 / 1448", "27": "2 / 3",
};

function ArchiveMedia({ project, ready }: { project: Project; ready: boolean }) {
  const isVideo = project.mediaType === "video";
  const deferred = isVideo && project.poster !== undefined;
  const video = useVisibleVideo(ready && deferred ? project.thumbnail : undefined);
  return (
    <span className="archive-entry-art" aria-hidden="true" data-fit={project.fit ?? "cover"}
      style={{ aspectRatio: archiveRatios[project.id] }}>
      {!ready ? (
        <noscript><img src={project.poster ?? project.thumbnail} alt="" loading="lazy" /></noscript>
      ) : isVideo ? (
        <>
          <video ref={video} src={deferred ? undefined : project.thumbnail} poster={project.poster}
            preload={deferred ? "none" : "metadata"} autoPlay={!deferred} muted loop playsInline disablePictureInPicture />
          <span className="archive-entry-play"><Play /></span>
        </>
      ) : (
        <img src={project.thumbnail} alt="" loading="lazy" decoding="async" draggable={false} />
      )}
    </span>
  );
}

export default function WorkArchive() {
  const { language, locale, formatCopy } = useSiteLanguage();
  const [filter, setFilter] = useListingOption<Category>("category", "all");
  const [sortKey, setSortKey] = useListingOption<WorkSortKey>("workSort", "updated");
  const [sortDirection, setSortDirection] = useListingOption<WorkSortDirection>("workDirection", "desc");
  const t = copy[language];
  const filteredProjects = useMemo(
    () => sortWorkProjects(projects.filter(project => filter === "all" || project.category === filter), projectDates, sortKey, sortDirection),
    [filter, sortKey, sortDirection],
  );

  const { grid, change } = useListingMotion(filteredProjects);
  const mediaReady = useNearMedia(grid);
  const order = change(sortDirection, setSortDirection);
  const selectCategory = change(filter, setFilter);

  return <Localized>
    <main id="top" className="site-shell work-page">
      <ScrollProgress />

      <div className="section-block work-archive-heading">
        <h1 id="archive-title">{t.title}</h1>
        <a className="archive-jump text-link" href="#all-work">
          {t.atlasTitle}<ArrowDown aria-hidden="true" />
        </a>
      </div>

      <FeaturedWork />

      <section className="section-block work-archive-gallery" id="all-work" aria-labelledby="all-work-title">
        <div className="archive-controls" data-reveal>
          <h2 id="all-work-title">{t.atlasTitle}</h2>
          <div className="filter-row archive-filter-row" role="group" aria-label="Project filters">
            {(["all", "editing", "3d", "drawing", "design"] as Category[]).map(category => (
              <Button key={category} type="button" variant="ghost" className="filter-button"
                data-active={filter === category} aria-pressed={filter === category}
                onClick={() => selectCategory(category)}>
                {t.filters[category]}
              </Button>
            ))}
          </div>
        </div>
        <div className="lab-sort-controls work-sort-controls">
          <SortSelect id="work-sort-key" label={t.sort} description={sortKey === "updated" ? t.dateNote : undefined} value={sortKey} options={t.sortKeys} onChange={change(sortKey, setSortKey)} />
          <fieldset className="lab-sort-direction">
            <legend className="sr-only">{t.direction}</legend>
            <button type="button" aria-pressed={sortDirection === "asc"} onClick={() => order("asc")}><ArrowUp aria-hidden="true" />{t.asc}</button>
            <button type="button" aria-pressed={sortDirection === "desc"} onClick={() => order("desc")}><ArrowDown aria-hidden="true" />{t.desc}</button>
          </fieldset>
          <span className="sr-only" role="status">{t.sorted} {t.sortKeys[sortKey]} / {sortDirection === "asc" ? t.asc : t.desc}</span>
        </div>

        <div ref={grid} className="archive-spreads" data-length={filteredProjects.length === 1 ? "single" : "multiple"}>
          {filteredProjects.map(project => {
            const title = formatCopy(projectTitle(project, locale));
            return (
              <article className="archive-entry" id={`work-${project.id}`} key={project.id} data-reveal
                data-project-id={project.id} data-category={project.category} data-frame={project.frame ?? "landscape"}>
                <Link className="work-detail-link" prefetch={false} href={`/work/${project.id}/`} aria-label={`${title} — ${t.view}`}>
                  <ArchiveMedia project={project} ready={mediaReady} />
                  <div className="archive-entry-caption">
                    <div>
                      <div className="archive-entry-meta">
                        {filter === "all" && <span className="mono-label">{t.filters[project.category]}</span>}
                        <WorkDate id={project.id} language={language} basis={sortKey} />
                      </div>
                      <h3 data-localize="off">{title}</h3>
                    </div>
                    <span className="archive-entry-action"><span>{t.view}</span><ArrowRight aria-hidden="true" /></span>
                  </div>
                </Link>
              </article>
            );
          })}
        </div>
      </section>

      <SiteStatus language={language} />
      <footer className="site-footer">
        <span>SpringYearn®</span>
        <ForNever language={language} place="work" />
        <a href="#top">{t.backTop}<ArrowUpRight aria-hidden="true" /></a>
      </footer>
    </main>
  </Localized>;
}
