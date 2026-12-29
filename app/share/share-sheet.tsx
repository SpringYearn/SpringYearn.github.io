"use client";

import Link from "../page-motion";
import { useEffect, useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import { ArrowLeft, ArrowUpRight, Check, Copy, Download, Mail, Play, Plus, Share2 } from "lucide-react";
import { Localized } from "../localized";
import { useSiteLanguage } from "../site-language";
import { LabDownload } from "../lab/lab-download";
import { useLabDownloadTotals } from "../lab/download-totals";
import { materialLabel } from "../share-data";
import type { SharedResource } from "./resources";

// Browser capabilities are stable for this document. Render the portable actions on the server.
const subscribe = () => () => {};
const hasSystemShare = () => typeof navigator.share === "function";

function ShareActions({ url, title }: { url: string; title: string }) {
  const native = useSyncExternalStore(subscribe, hasSystemShare, () => false);
  const [state, setState] = useState<"idle" | "copied" | "manual">("idle");
  const field = useRef<HTMLInputElement>(null);
  useEffect(() => {
    if (state === "manual") { field.current?.focus(); field.current?.select(); }
    if (state !== "copied") return;
    const timer = window.setTimeout(() => setState("idle"), 2400);
    return () => window.clearTimeout(timer);
  }, [state]);

  const copy = async () => {
    try { await navigator.clipboard.writeText(url); setState("copied"); }
    catch { setState("manual"); field.current?.focus(); field.current?.select(); }
  };
  const share = async () => {
    try { await navigator.share({ title: title + " / SpringYearn", url }); }
    catch (error) {
      if (!(error instanceof DOMException && error.name === "AbortError")) await copy();
    }
  };
  const subject = encodeURIComponent(title + " / SpringYearn");
  return <Localized>
    <div className="share-actions" role="group" aria-label="Share this resource">
      <div className="share-buttons">
        <button type="button" className="share-copy" onClick={copy}>
          {state === "copied" ? <Check aria-hidden="true"/> : <Copy aria-hidden="true"/>}
          <span role="status">{state === "copied" ? "Link copied" : "Copy link"}</span>
        </button>
        <a className="text-link" href={`mailto:?subject=${subject}&body=${encodeURIComponent(url)}`}>
          <Mail aria-hidden="true"/>Send by email
        </a>
        {native && <button type="button" onClick={share}><Share2 aria-hidden="true"/>Share</button>}
      </div>
      {state === "manual" && <label>Copy this link
        <input type="text" ref={field} value={url} readOnly onFocus={event => event.currentTarget.select()}/>
      </label>}
    </div>
  </Localized>;
}

function LabAccess({ code, title }: { code: string; title: string }) {
  const { language } = useSiteLanguage();
  const { recordDownload } = useLabDownloadTotals(false);
  return <LabDownload project={{ id: code, title }} language={language} recordDownload={recordDownload} showShare={false}/>;
}

function ProjectNotes({ notes }: { notes: Extract<SharedResource, { kind: "lab" }>["notes"] }) {
  const { language } = useSiteLanguage();
  const panel = useRef<HTMLDetailsElement>(null);
  useEffect(() => {
    const followBookmark = () => {
      const notes = panel.current;
      if (location.hash !== "#project-notes" || !notes) return;
      // Measure the fully open record before aligning its heading below the fixed nav.
      notes.dataset.bookmark = "";
      notes.open = true;
      notes.scrollIntoView({ block: "start", behavior: "instant" });
      delete notes.dataset.bookmark;
    };
    followBookmark();
    window.addEventListener("hashchange", followBookmark);
    return () => window.removeEventListener("hashchange", followBookmark);
  }, []);
  return <Localized>
    <details ref={panel} id="project-notes" className="lab-checkpoint">
      <summary><Plus aria-hidden="true" /><span>Project notes</span></summary>
      <div className="lab-progress">
        <p className="lab-type">{notes.type} · {notes.status[language]}</p>
        <p>{notes.body[language]}</p>
        <ol className="lab-checkpoint-list">
          {notes.history.map((checkpoint, index) => <li key={index}>
            <div className="lab-checkpoint-heading">
              <time dateTime={checkpoint.date}>{checkpoint.date.replaceAll("-", ".")}</time>
              <span>{checkpoint.title[language]}</span>
            </div>
            <p>{checkpoint.body[language]}</p>
          </li>)}
        </ol>
        {notes.checkpoint && <details className="lab-checkpoint-full">
          <summary><Plus aria-hidden="true" />{language === "en" ? "Full 0.3.5 validation record" : "完整 0.3.5 驗證紀錄"}</summary>
          <p>{notes.checkpoint.body[language]}</p>
        </details>}
      </div>
    </details>
  </Localized>;
}

function quietPreview(video: HTMLVideoElement | null) { if (video) video.volume = .25; }

function FilePreview({ resource }: { resource: Extract<SharedResource, { kind: "project-files" }> }) {
  const { preview } = resource.file;
  if ("video" in preview) return <video className="pf-preview-video" controls preload="none" playsInline
    poster={preview.poster} src={preview.video} ref={quietPreview} />;
  return <Localized>
    <a className="share-preview" target="_blank" rel="noreferrer" href={`https://youtu.be/${preview.youtubeId}`}
      aria-label="Watch on YouTube">
      <img src={resource.image ?? undefined} alt="" />
      <span className="item-preview-play" aria-hidden="true"><Play /></span>
    </a>
  </Localized>;
}

export function ShareSheet({ resource, url, children }: { resource: SharedResource; url: string; children: ReactNode }) {
  const { language, locale, formatCopy } = useSiteLanguage();
  const lab = resource.kind === "lab";
  return <Localized>
    <section className="section-block resource-sheet" aria-labelledby="resource-name">
      <Link className="text-link share-origin" href={lab ? `/lab/#${resource.id}` : "/project-files/"}>
        <ArrowLeft aria-hidden="true"/>{lab ? "LAB" : "Project files"}
      </Link>
      <div className="share-layout">
        <div className="share-art" data-kind={resource.kind}>
          {lab ? children : <FilePreview resource={resource} />}
        </div>
        <div className="share-content">
          <div>
            <p className="share-kicker mono-label" data-localize="off">
              {lab ? resource.code : resource.file.filename.split(".").pop()?.toUpperCase()}
              <span>{resource.label}</span>
            </p>
            <h1 id="resource-name" data-localize="off" data-long-word={/\S{12}/.test(resource.title) || undefined}>{resource.title}</h1>
            {lab ? <p data-localize="off">{formatCopy(resource.summary[locale])}</p> :
              <p>{materialLabel(resource.file, language)}</p>}
            {lab && resource.available && <p className="share-access">For authorized testers only. Contact SpringYearn for access.</p>}
          </div>
          <div className="share-main-actions">
            {lab ? resource.available && <LabAccess code={resource.code} title={resource.title}/> :
              <a className="pf-download-link" href={resource.file.downloadUrl} rel="noreferrer"
                target={resource.file.downloadUrl.startsWith("/") ? undefined : "_blank"}
                download={resource.file.downloadUrl.startsWith("/") ? resource.file.filename : undefined}>
                <Download aria-hidden="true" />Free download
              </a>}
            {!lab && <Link className="text-link" href={`/project-files/${resource.id}/`}>View details<ArrowUpRight aria-hidden="true"/></Link>}
          </div>
          {lab && <ProjectNotes key={resource.id} notes={resource.notes} />}
          <ShareActions url={url} title={resource.title}/>
        </div>
      </div>
    </section>
  </Localized>;
}
