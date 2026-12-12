"use client";

import type { ReactNode } from "react";
import { ScrollProgress } from "../scroll-progress";
import Link from "../page-motion";
import { ArrowUpRight } from "lucide-react";
import { ForNever } from "../for-never";
import { Localized } from "../localized";
import { useSiteLanguage } from "../site-language";
import { SiteStatus } from "../site-status";
import type { ResourceSection } from "./resource-route";

type Props = {
  section: ResourceSection | null;
  hub?: boolean;
  children: ReactNode;
};

export function ResourceFrame({ section, hub, children }: Props) {
  const { language } = useSiteLanguage();
  const chinese = language === "zh";

  const sectionClass = section === "lab" ? " lab-page" : section === "project-files" ? " pf-page" : "";
  const pageClass = hub ? " resources-page" : "";

  return <Localized>
    <main id="top" className={`site-shell${sectionClass}${pageClass}`}>
      <ScrollProgress />
      <div className="grain" aria-hidden="true" />
      {children}
      <SiteStatus language={language} />
      <footer className="site-footer">
        <span>SpringYearn®</span>
        {section === "lab" ? <ForNever language={language} place="lab" /> : <Link href="/#contact">{chinese ? "聯絡" : "Contact"}<ArrowUpRight aria-hidden="true" /></Link>}
        <a href="#top" onClick={hub ? event => {
          event.preventDefault();
          window.scrollTo({ top: 0 });
        } : undefined}>{chinese ? "回到頂端" : "Back to top"}<ArrowUpRight aria-hidden="true" /></a>
      </footer>
    </main>
  </Localized>;
}
