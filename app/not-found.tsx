"use client";

import { ArrowLeft } from "lucide-react";
import { SiteHeader } from "./header-controls";
import { Localized } from "./localized";
import Link from "./page-motion";

export default function NotFound() {
  return <Localized>
    <main className="site-shell missing-page" id="top">
      <SiteHeader />
      <section className="section-block" aria-labelledby="missing-title">
        <h1 id="missing-title"><span>404</span>Page not found</h1>
        <Link className="text-link" href="/"><ArrowLeft aria-hidden="true" />Return home</Link>
      </section>
    </main>
  </Localized>;
}
