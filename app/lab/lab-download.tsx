"use client";
import { Localized } from "../localized";

import { useEffect, useLayoutEffect, useReducer, useRef, useState, type FormEvent } from "react";
import Link from "../page-motion";
import { ArrowUpRight, LockKeyhole, X } from "lucide-react";
import type { LabExperiment } from "../lab-data";
import builds from "./builds.json";
import { assembleBuild } from "./verify-encrypted-build";
import { LabShare } from "./lab-share";
import { CursorMark } from "../site-cursor";

const copy = {
  en: {
    download: "Download", title: "Authorized testing",
    notice: "For authorized testers only. Contact SpringYearn for access.",
    archive: "Enter your access password once to download the original ZIP. No password is needed to extract the downloaded file.",
    contact: "Contact SpringYearn", close: "Close", password: "Access password",
    verify: "Verify & download", confirm: "Confirm", busy: "Verifying…", denied: "Unable to authorize this download. Please check your access or contact SpringYearn.",
    unavailable: "No download",
    failed: "The download could not be completed. Please try again or contact SpringYearn.",
    success: "Download started. You can extract the ZIP without entering a password.",
  },
  zh: {
    download: "下載", title: "授權測試",
    notice: "僅限授權測試。需要下載請聯絡 SpringYearn。",
    archive: "輸入一次存取密碼即可下載原始 ZIP，下載後解壓縮不需再輸入密碼。",
    contact: "聯絡 SpringYearn", close: "關閉", password: "存取密碼",
    verify: "驗證並下載", confirm: "確認下載", busy: "驗證中⋯⋯", denied: "無法授權此下載，請確認存取權限或聯絡 SpringYearn。",
    unavailable: "未開放下載",
    failed: "下載未能完成，請重試或聯絡 SpringYearn。",
    success: "已開始下載，ZIP 可直接解壓縮，不需再輸入密碼。",
  },
};

export function LabDownload({ project, language, recordDownload, showShare = true, deferDialog = false }: {
  project: Pick<LabExperiment, "id" | "title">;
  showShare?: boolean;
  deferDialog?: boolean;
  language: "en" | "zh";
  recordDownload: (projectId: string) => Promise<void>;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  // Build each list card's dialog only on its first request. Keep it mounted
  // for repeat opens, native focus management and the existing form reset.
  const [openCount, requestOpen] = useReducer((count: number) => count + 1, 0);
  useLayoutEffect(() => {
    if (openCount && !dialog.current?.open) dialog.current?.showModal();
  }, [openCount]);
  const controller = useRef<AbortController | null>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState("");
  const [message, setMessage] = useState<"denied" | "unavailable" | "failed" | "success" | null>(null);
  const build = Object.entries(builds).find(([id]) => id === project.id)?.[1];
  const t = copy[language];
  useEffect(() => () => controller.current?.abort(), []);
  useEffect(() => {
    if (!build) return;
    const openLinkedProject = () => {
      const requested = new URL(window.location.href).searchParams.get("project");
      if (requested === project.id.toLowerCase()) {
        if (!dialog.current?.open) { setMessage(null); requestOpen(); }
      } else if (dialog.current?.open) dialog.current.close();
    };
    openLinkedProject();
    window.addEventListener("popstate", openLinkedProject);
    return () => window.removeEventListener("popstate", openLinkedProject);
  }, [build, project.id]);
  const cleanup = () => {
    controller.current?.abort();
    controller.current = null;
    setProgress("");
    dialog.current?.querySelector("form")?.reset();
    setBusy(false);
    setMessage(null);
    trigger.current?.focus({ preventScroll: true });
  };

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!build || busy || controller.current) return;
    const form = event.currentTarget;
    const password = new FormData(form).get("password");
    form.reset();
    if (typeof password !== "string" || !password) return;
    setMessage(null);
    setProgress("");
    setBusy(true);
    const request = new AbortController();
    controller.current = request;
    let timeout: number | undefined;
    try {
      // Fetch ciphertext only. The visitor's password never leaves this browser.
      const original = await assembleBuild(build, password, async part => {
        window.clearTimeout(timeout);
        timeout = window.setTimeout(() => request.abort(), 90_000);
        const response = await fetch(`/lab-builds/${part.filename}?v=${part.sha256.slice(0, 12)}`, {
          credentials: "omit", cache: "no-store", redirect: "error",
          referrerPolicy: "no-referrer", signal: request.signal,
        });
        if (!response.ok) throw new Error(response.status === 404 ? "UNAVAILABLE" : "FAILED");
        return response.blob();
      }, request.signal, (done, total) => setProgress(`${done} / ${total}`));
      if (request.signal.aborted) return;
      const url = URL.createObjectURL(original);
      const link = document.createElement("a");
      link.href = url;
      link.download = build.originalFilename;
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 60_000);
      setMessage("success");
      void recordDownload(project.id).catch(() => {});
    } catch (error) {
      if (controller.current === request && dialog.current?.open) {
        const reason = error instanceof Error ? error.message : "";
        setMessage(reason === "ACCESS_DENIED" ? "denied" : reason === "UNAVAILABLE" ? "unavailable" : "failed");
      }
    } finally {
      window.clearTimeout(timeout);
      if (controller.current === request) {
        controller.current = null;
        setBusy(false);
      }
    }
  };

  if (!build) return <Localized>{<div className="lab-no-build"><p className="lab-build-unavailable mono-label">{t.unavailable}</p></div>}</Localized>;

  return <Localized>{(
    <div className="lab-download">
      <button ref={trigger} className="lab-download-button" type="button"
        aria-haspopup="dialog" aria-label={project.title + " — " + t.download}
        onClick={() => { setMessage(null); requestOpen(); }}>
        <LockKeyhole aria-hidden="true" /><span>{t.download}</span>
      </button>
      {(!deferDialog || openCount > 0) && <dialog ref={dialog} className="lab-download-dialog" aria-labelledby={project.id + "-download-title"}
        aria-describedby={project.id + "-download-notice"} onClose={cleanup}>
        <CursorMark inDialog />
        <button type="button" className="lab-dialog-close" aria-label={t.close} onClick={() => dialog.current?.close()}><X aria-hidden="true" /></button>
        <h2 id={project.id + "-download-title"}>{project.title}</h2>
        <p id={project.id + "-download-notice"}>{t.notice}</p>
        <p className="lab-build-filename">{build.originalFilename}</p>
        <p className="lab-download-pending">{t.archive}</p>
        <form onSubmit={submit}>
          <label htmlFor={project.id + "-password"}>{t.password}</label>
          <div className="lab-password-row">
            <input id={project.id + "-password"} name="password" type="password" required maxLength={256}
              autoComplete="off" autoCapitalize="none" spellCheck={false} disabled={busy} />
            <button className="lab-confirm-button" type="submit" aria-label={busy ? t.busy : t.verify} disabled={busy}>
              {busy ? t.busy : t.confirm}<ArrowUpRight aria-hidden="true" />
            </button>
          </div>
        </form>
        <p role="status" aria-live="polite">{busy ? progress : message ? t[message] : ""}</p>
        <Link href="/#contact" className="text-link" onClick={() => dialog.current?.close()}>{t.contact}<ArrowUpRight aria-hidden="true" /></Link>
        {showShare && <LabShare id={project.id} title={project.title} language={language} onNavigate={() => dialog.current?.close()} />}
      </dialog>}
    </div>
  )}</Localized>;
}
