"use client";
import { Localized } from "./localized";

import { memo, useCallback, useEffect, useId, useRef, useState, type CSSProperties } from "react";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import history from "../site-history.json";
import { groupReleasesByDate } from "./site-history";
import { getCachedVisitors, getVisitors, VISITOR_REFRESH_MS, VISITOR_SNAPSHOT } from "./visitor-count";

const lastUpdated = process.env.NEXT_PUBLIC_SITE_UPDATED || history.initialLastUpdated;
const displayDate = lastUpdated.replaceAll("-", ".");
const [latestDay, ...pastDays] = groupReleasesByDate(history.releases);

const copy = {
  en: {
    version: "Version",
    updated: "Last updated",
    visitors: "Visitors",
    replay: "Replay date animation",
    updateSummary: "Daily update",
    changelog: "SY / Changelog",
    allDailyUpdates: "All updates for this day",
    showUpdate: "View update summary",
    replayVisitors: "Replay visitor count animation",
    cached: "Showing the last confirmed count. Select to refresh.",
    note: "Includes historical totals and visitors counted by browser. Different browsers or devices may count separately.",
  },
  zh: {
    version: "版本",
    updated: "最後更新日期",
    visitors: "總瀏覽人數",
    replay: "重播日期動畫",
    updateSummary: "當日更新",
    changelog: "SY / 更新歷史",
    allDailyUpdates: "查看當日全部更新",
    showUpdate: "查看更新內容",
    replayVisitors: "重播瀏覽人數動畫",
    cached: "顯示最近確認的數字。點一下可重新讀取。",
    note: "包含歷史累計與之後按瀏覽器統計的訪客。不同瀏覽器或裝置可能分別計入。",
  },
};

const RollingDigits = memo(function RollingDigits({ value, replay, className }: { value: string; replay: number; className: string }) {
  return (
    <span className={`${className}${replay ? " is-decoding" : ""}`} key={replay} aria-hidden="true">
      {Array.from(value, (digit, index) => /\d/.test(digit) ? (
        <span className="status-digit" key={index} style={{ "--digit-delay": `${index * 32}ms` } as CSSProperties}>
          {replay ? <span className="status-digit-reel">{[7, 3, 1, 0].map(offset => (Number(digit) + offset) % 10).join("\n")}</span> : digit}
        </span>
      ) : <span className="status-date-separator" key={index}>{digit}</span>)}
    </span>
  );
});

// Keep the full searchable history mounted while the panel is open without
// rebuilding and translating every older entry on a visitor count update.
const HistoryDays = memo(function HistoryDays({ language }: { language: "en" | "zh" }) {
  return <Localized>
    <ol className="status-changelog-list">
      {pastDays.map((release) => (
        <li key={release.date}>
          <details className="status-day-history">
            <summary className="status-changelog-meta">
              <time dateTime={release.date}>{release.date.replaceAll("-", ".")}</time>
              <strong>{release.version}</strong>
            </summary>
            <ul className="status-daily-notes">{release[language].map(item => <li key={item}>{item}</li>)}</ul>
          </details>
        </li>
      ))}
    </ol>
  </Localized>;
});

export const SiteStatus = memo(function SiteStatus({ language }: { language: "en" | "zh" }) {
  const t = copy[language];
  const root = useRef<HTMLDivElement>(null);
  const summaryTitleId = useId();
  const [summaryOpen, setSummaryOpen] = useState(false);
  const pinned = useRef(false);
  const closeSummaryTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const lastReplay = useRef(-Infinity);
  const [replay, setReplay] = useState(0);
  const lastVisitorReplay = useRef(-Infinity);
  const [visitorReplay, setVisitorReplay] = useState(0);
  const [visitors, setVisitors] = useState(VISITOR_SNAPSHOT);
  const [liveTotal, setLiveTotal] = useState(false);
  const [visitorRefresh, setVisitorRefresh] = useState(0);
  const visitorNoteId = useId();

  const keepSummaryOpen = () => {
    if (closeSummaryTimer.current) clearTimeout(closeSummaryTimer.current);
    setSummaryOpen(true);
  };
  const dismissSummary = () => {
    if (closeSummaryTimer.current) clearTimeout(closeSummaryTimer.current);
    pinned.current = false;
    setSummaryOpen(false);
  };
  const closeSummarySoon = () => {
    if (pinned.current) return;
    if (closeSummaryTimer.current) clearTimeout(closeSummaryTimer.current);
    // Allow the pointer to cross the small gap and read the popup itself.
    closeSummaryTimer.current = setTimeout(() => setSummaryOpen(false), 160);
  };
  useEffect(() => () => {
    if (closeSummaryTimer.current) clearTimeout(closeSummaryTimer.current);
  }, []);

  const animateDate = useCallback(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const now = performance.now();
    if (now - lastReplay.current < 1100) return;
    lastReplay.current = now;
    setReplay((value) => value + 1);
  }, []);

  const animateVisitors = useCallback(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const now = performance.now();
    if (now - lastVisitorReplay.current < 1100) return;
    lastVisitorReplay.current = now;
    setVisitorReplay((value) => value + 1);
  }, []);

  useEffect(() => {
    const element = root.current;
    if (!element || !("IntersectionObserver" in window)) return;
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) { animateDate(); observer.disconnect(); }
    }, { threshold: 0.5 });
    observer.observe(element);
    return () => observer.disconnect();
  }, [animateDate]);

  useEffect(() => {
    const element = root.current;
    if (!element) return;
    if (!("IntersectionObserver" in window)) { animateVisitors(); return; }
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) { animateVisitors(); observer.disconnect(); }
    }, { threshold: 0.5 });
    observer.observe(element);
    return () => observer.disconnect();
  }, [visitors, animateVisitors]);

  useEffect(() => {
    // Local QA and the private backup must not contaminate the public total.
    if (window.location.hostname !== "springyearn.github.io") return;
    let active = true;
    let loading = false;
    let retryDelay = 1000;
    let timer: ReturnType<typeof setTimeout>;
    const schedule = (delay: number) => {
      clearTimeout(timer);
      timer = setTimeout(load, delay);
    };
    const load = async () => {
      if (!active || loading || document.hidden) return;
      setVisitors(current => Math.max(current, getCachedVisitors()));
      if (!navigator.onLine) { setLiveTotal(false); return; }
      loading = true;
      try {
        const count = await getVisitors();
        if (!active) return;
        setVisitors(current => Math.max(current, count));
        setLiveTotal(true);
        retryDelay = 1000;
        schedule(VISITOR_REFRESH_MS);
      } catch {
        if (!active) return;
        setLiveTotal(false);
        schedule(retryDelay);
        retryDelay = Math.min(retryDelay * 4, VISITOR_REFRESH_MS);
      } finally {
        loading = false;
      }
    };
    schedule(0);
    window.addEventListener("online", load);
    document.addEventListener("visibilitychange", load);
    return () => {
      active = false;
      clearTimeout(timer);
      window.removeEventListener("online", load);
      document.removeEventListener("visibilitychange", load);
    };
  }, [visitorRefresh]);

  const countText = visitors.toLocaleString("en-US");
  const countLabel = `${t.visitors}: ${countText}`;

  return <Localized>{(
    <div className="site-status" ref={root}>
      <Popover open={summaryOpen} onOpenChange={open => open ? keepSummaryOpen() : dismissSummary()}>
        <PopoverTrigger asChild>
          <button
            type="button"
            className="status-updated"
            onPointerEnter={(event) => {
              animateDate();
              if (event.pointerType !== "touch") keepSummaryOpen();
            }}
            onPointerLeave={(event) => {
              if (event.pointerType !== "touch" && !event.currentTarget.matches(":focus-visible")) closeSummarySoon();
            }}
            onFocus={(event) => {
              animateDate();
              if (event.currentTarget.matches(":focus-visible")) keepSummaryOpen();
            }}
            onClick={event => {
              // Hover and keyboard focus can reveal the summary before the
              // first click. Keep that click from immediately closing it.
              event.preventDefault();
              animateDate();
              if (pinned.current) dismissSummary();
              else { pinned.current = true; keepSummaryOpen(); }
            }}
            aria-label={`${t.updated}: ${lastUpdated}. ${t.showUpdate}. ${t.replay}`}
          >
            <span className="status-label">{t.updated}</span>
            <time dateTime={lastUpdated} aria-label={lastUpdated}>
              <RollingDigits value={displayDate} replay={replay} className="status-date" />
            </time>
          </button>
        </PopoverTrigger>
        {summaryOpen && <PopoverContent
          className="status-update-panel"
          side="top"
          align="start"
          sideOffset={12}
          collisionPadding={16}
          aria-labelledby={summaryTitleId}
          onPointerEnter={(event) => { if (event.pointerType !== "touch") keepSummaryOpen(); }}
          onPointerLeave={(event) => { if (event.pointerType !== "touch") closeSummarySoon(); }}
          onOpenAutoFocus={(event) => event.preventDefault()}
          onCloseAutoFocus={(event) => event.preventDefault()}
        >
          <div className="status-update-heading">
            <h3 id={summaryTitleId}>{t.updateSummary}</h3>
            <div className="status-update-meta">
              <span>{latestDay.version}</span>
              <time dateTime={latestDay.date}>{latestDay.date.replaceAll("-", ".")}</time>
            </div>
          </div>
          <ul className="status-update-list">
            {latestDay[language].slice(0, 2).map(item => <li key={item}>{item}</li>)}
          </ul>
          {latestDay[language].length > 2 && <details className="status-daily-more">
            <summary>{t.allDailyUpdates} <span>({latestDay[language].length})</span></summary>
            <ul className="status-daily-notes">{latestDay[language].slice(2).map(item => <li key={item}>{item}</li>)}</ul>
          </details>}
          <details className="status-changelog">
            <summary className="status-changelog-heading">
              <strong>{t.changelog}</strong>
            </summary>
            <HistoryDays language={language} />
          </details>
        </PopoverContent>}
      </Popover>
      <button
        type="button"
        className="status-visitors"
        onPointerEnter={animateVisitors}
        onFocus={animateVisitors}
        onClick={() => {
          animateVisitors();
          if (!liveTotal) setVisitorRefresh(value => value + 1);
        }}
        aria-label={countLabel}
        aria-describedby={visitorNoteId}
        data-count-source={liveTotal ? "live" : "saved"}
      >
        <span className="status-label">{t.visitors}</span>
        <span className="status-count" aria-live="polite" aria-label={countLabel}>
          <RollingDigits value={countText} replay={visitorReplay} className="status-count-digits" />
        </span>
        <span id={visitorNoteId} className="status-note" role="tooltip">
          {liveTotal ? <>{t.replayVisitors}{". "}</> : <>{t.cached}{" "}</>}{t.note}
        </span>
      </button>
      <div className="status-version">
        <span className="status-label">{t.version}</span>
        <strong>{history.releases[0].version}</strong>
      </div>
    </div>
  )}</Localized>;
});
