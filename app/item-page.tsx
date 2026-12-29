"use client";
import { useCallback, useRef } from "react";
import { Localized } from "./localized";

import { ScrollProgress } from "./scroll-progress";
import Link from "./page-motion";
import { ArrowLeft, ArrowUpRight, Download, Play, Expand } from "lucide-react";
import { SiteStatus } from "./site-status";
import { ItemShare } from "./item-share";
import { useSiteLanguage } from "./site-language";
import { itemPath, materialLabel } from "./share-data";
import { projectTitle, type Project } from "./portfolio-data";
import type { ProjectFile } from "./project-files/files";
import { featuredSummaries } from "./work/featured-data";
import { WorkStory, WorkProjectLink } from "./work/work-story";
import { workStories } from "./work/work-stories";
import { ProjectGallery } from "./work/project-gallery";
import { MediaViewer } from "./work/media-viewer";

type Props = { kind: "work"; project: Project } | { kind: "project-files"; project: ProjectFile };

export function ItemPage(props: Props) {
  const player = useRef<HTMLVideoElement>(null);
  const quietPreview = useCallback((video: HTMLVideoElement | null) => {
    player.current = video;
    if (video) video.volume = .25;
  }, []);
  const { language, locale } = useSiteLanguage();
  const chinese = language === "zh";
  const { project, kind } = props;
  const title = kind === "work" ? projectTitle(props.project, locale) : project.title;
  const indexPath = kind === "work" ? `/work/#work-${project.id}` : `/resources/#${project.id}`;
  const preview = props.kind === "work" ? props.project.thumbnail : "youtubeId" in props.project.preview ? `https://i.ytimg.com/vi/${props.project.preview.youtubeId}/hqdefault.jpg` : props.project.preview.poster;
  const video = props.kind === "work" ? props.project.mediaType === "video" ? props.project.thumbnail : null : "video" in props.project.preview ? props.project.preview.video : null;
  const poster = props.kind === "work" ? props.project.poster : preview;
  const source = props.kind === "work" ? props.project.href : "youtubeId" in props.project.preview ? `https://youtu.be/${props.project.preview.youtubeId}` : props.project.preview.video;
  const localWork = kind === "work" && source.startsWith("/works/");
  const youtube = /^https:\/\/(?:www\.)?(?:youtu\.be|youtube\.com)\//i.test(source);
  const instagram = /^https:\/\/(?:www\.)?instagram\.com\//i.test(source);
  const xVideo = props.kind === "work" && props.project.art === "video" && /^https:\/\/x\.com\/\w+\/status\/\d+/.test(source);
  const sourceVideo = youtube || xVideo || (instagram && props.kind === "work" && props.project.art === "video");
  const sourceLabel = youtube ? (chinese ? "在 YouTube 播放" : "Watch on YouTube")
    : xVideo ? (chinese ? "在 X 觀看" : "Watch on X")
    : instagram ? (sourceVideo ? (chinese ? "在 Instagram 播放" : "Watch on Instagram") : (chinese ? "在 Instagram 開啟" : "Open on Instagram"))
    : (chinese ? "開啟原圖" : "Open full image");
  const label = props.kind === "work" ? props.project.type[language] : `${props.project.software === "ae" ? "After Effects" : "DaVinci Resolve"} / ${chinese ? "免費專案檔" : "FREE PROJECT FILE"}`;
  const story = props.kind === "work" ? workStories[props.project.id] : undefined;
  const intro = props.kind === "work" ? featuredSummaries[props.project.id]?.[locale] ?? featuredSummaries[props.project.id]?.[language] : materialLabel(props.project, language);
  const visual = !video && (
    <span className="item-preview-visual">
      <img src={preview} alt={title} style={{ objectFit: props.kind === "work" ? props.project.fit ?? "cover" : "cover" }} />
      {sourceVideo && <span className="item-preview-play" data-position={props.kind === "work" ? props.project.playPosition : undefined} aria-hidden="true"><Play /></span>}
    </span>
  );
  return <Localized>{<main id="top" className={`site-shell item-page item-page-${kind}`}>
    <ScrollProgress /><div className="grain" aria-hidden="true" />
    <section className="section-block item-hero">
      <Link className="text-link" href={indexPath}><ArrowLeft aria-hidden="true" />{kind === "work" ? (chinese ? "返回作品集" : "Back to work archive") : (chinese ? "返回專案檔" : "Back to project files")}</Link>
      <div className="item-title-row">
        <h1>{title}</h1>
        <ItemShare path={itemPath(kind, project.id)} title={title} />
      </div>
      {kind === "project-files" && <p className="item-intro">{intro}</p>}
    </section>
    <section className="section-block item-content" aria-label={chinese ? "項目預覽與資訊" : "Item preview and information"} data-reveal>
      <div className="item-preview">
        {video ? (
          <video ref={quietPreview} controls playsInline preload="none" poster={poster} src={video} />
        ) : localWork ? (
          <MediaViewer className="item-preview-link" src={source} title={title}>
            {visual}
            <span className="item-preview-caption"><span>{sourceLabel}</span><Expand aria-hidden="true" /></span>
          </MediaViewer>
        ) : (
          <a className={`item-preview-link${sourceVideo ? " is-video-destination" : ""}`} href={source} target="_blank" rel="noreferrer" aria-label={`${title} — ${sourceLabel}, ${chinese ? "在新分頁開啟" : "opens in a new tab"}`}>
            {visual}
            <span className="item-preview-caption"><span>{!sourceVideo && <Expand aria-hidden="true" />}{sourceLabel}</span><ArrowUpRight aria-hidden="true" /></span>
          </a>
        )}
      </div>
      <div className="item-information">
        {props.kind === "work" ? <>
          <p className="mono-label item-category">{label}</p>
          {!story && intro && <p className="item-intro">{intro}</p>}
          <WorkStory id={props.project.id} />
          <WorkProjectLink id={props.project.id} />
        </> : <>
          <h2>{label}</h2>
          <p className="item-file-meta">{props.project.filename} / {props.project.bytes >= 1_000_000_000 ? `${(props.project.bytes / 1_000_000_000).toFixed(2)} GB` : `${(props.project.bytes / 1_000_000).toFixed(1)} MB`}</p>
          <a className="pf-download-link" href={props.project.downloadUrl} download={props.project.downloadUrl.startsWith("/") ? props.project.filename : undefined} target={props.project.downloadUrl.startsWith("/") ? undefined : "_blank"} rel="noreferrer"><span>{chinese ? "免費下載" : "Free download"}</span><Download aria-hidden="true" /></a>
        </>}
        {video && (localWork
          ? <MediaViewer className="text-link" src={source} title={title} player={player}>{chinese ? "放大影片" : "Enlarge video"}<Expand aria-hidden="true" /></MediaViewer>
          : <a className="text-link" href={source} target="_blank" rel="noreferrer">{chinese ? "觀看原始作品 / 預覽" : "View original work / preview"}<ArrowUpRight aria-hidden="true" /></a>)}
        <Link className="text-link" href="/#contact">{chinese ? "聯絡" : "Contact"}<ArrowUpRight aria-hidden="true" /></Link>
      </div>
    </section>
    {props.kind === "work" && <ProjectGallery project={props.project} />}
    <SiteStatus language={language} /><footer className="site-footer"><span>SpringYearn®</span><Link href={kind === "work" ? "/work/" : "/resources/"}>{chinese ? "返回索引" : "Back to index"}<ArrowUpRight aria-hidden="true" /></Link><a href="#top">{chinese ? "回到頂端" : "Back to top"}<ArrowUpRight aria-hidden="true" /></a></footer>
  </main>}</Localized>;
}
