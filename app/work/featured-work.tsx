"use client";

import Link from "../page-motion";
import { ArrowRight } from "lucide-react";
import { Localized } from "../localized";
import { projects, projectTitle } from "../portfolio-data";
import { useSiteLanguage } from "../site-language";
import { featuredWorkIds, featuredSummaries } from "./featured-data";

export function FeaturedWork() {
  const { language, locale } = useSiteLanguage();
  const heading = language === "en" ? "Selected works" : "精選作品";
  const action = language === "en" ? "View details" : "查看詳情";

  return <Localized>
    <section className="section-block featured-work" aria-labelledby="featured-work-title">
      <h2 className="featured-work-heading" id="featured-work-title">
        <svg viewBox="0 0 80 44" fill="currentColor" aria-hidden="true">
          <path opacity=".3" d="M0 42 20 2h16L16 42Z"/>
          <path opacity=".6" d="M22 42 42 2h16L38 42Z"/>
          <path d="M44 42 64 2h16L60 42Z"/>
        </svg>
        {heading}
      </h2>
      <div className="featured-work-grid">
        {featuredWorkIds.map((id, index) => {
          const project = projects.find(item => item.id === id)!;
          return (
            <Link className="featured-work-card" href={`/work/${id}/`} key={id} data-reveal
              aria-labelledby={`featured-title-${id} featured-action-${id}`}>
              <div className="featured-work-art">
                <img src={project.thumbnail} alt="" loading={index ? "lazy" : "eager"} fetchPriority={index ? "auto" : "high"} width={1280} height={720}
                  style={{ objectFit: project.fit ?? "cover" }} />
              </div>
              <div className="featured-card-heading">
                <h3 id={`featured-title-${id}`} data-localize="off">{projectTitle(project, locale)}</h3>
                <span id={`featured-action-${id}`}>{action}<ArrowRight aria-hidden="true" /></span>
              </div>
              <p>{featuredSummaries[id]?.[locale] ?? featuredSummaries[id]?.[language] ?? project.detail[language]}</p>
            </Link>
          );
        })}
      </div>
    </section>
  </Localized>;
}
