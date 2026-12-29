"use client";
import { Expand } from "lucide-react";
import { MediaViewer } from "./media-viewer";
import { Localized } from "../localized";
import { useSiteLanguage } from "../site-language";
import type { Project } from "../portfolio-data";

export function ProjectGallery({ project }: { project: Project }) {
  const { language } = useSiteLanguage();
  if (!project.gallery?.length) return null;
  return <Localized>{<section className="section-block item-gallery" aria-labelledby="project-gallery-title">
    <div className="item-gallery-heading"><p className="mono-label">SY / {language==="en"?"Project details":"專案詳情"}</p><h2 id="project-gallery-title">{language==="en"?"Design details":"設計細節"}</h2></div>
    {project.gallery.map(image => <figure key={image.src}>
      <MediaViewer className="item-gallery-link" src={image.src} title={image.title[language]}>
        <img src={image.src} width={image.width} height={image.height} alt={image.title[language]} loading="lazy" />
        <span className="item-preview-caption">
          <span>{image.title[language]}</span>
          <span>{language === "en" ? "Open full image" : "開啟原圖"}<Expand aria-hidden="true" /></span>
        </span>
      </MediaViewer>
    </figure>)}
  </section>}</Localized>;
}
