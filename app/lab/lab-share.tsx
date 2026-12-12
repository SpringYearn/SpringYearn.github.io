import Link from "../page-motion";
import { Share2 } from "lucide-react";
import { Localized } from "../localized";

export function LabShare({ id, title, language, onNavigate }: {
  id: string; title: string; language: "en" | "zh"; onNavigate?: () => void;
}) {
  const label = language === "en" ? "Share this project" : "分享此專案";
  return <Localized>
    <div className="lab-share">
      <Link className="lab-share-button text-link" href={`/share/lab/${id.toLowerCase()}/`}
        aria-label={title + " — " + label} onNavigate={onNavigate} prefetch={false}>
        <Share2 aria-hidden="true" /><span>{label}</span>
      </Link>
    </div>
  </Localized>;
}
