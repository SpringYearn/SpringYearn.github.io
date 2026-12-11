"use client";

import { useCallback, useEffect, useState } from "react";

const endpoint = "https://springyearn-whiteboard.springyearn.chatgpt.site/api/lab-downloads";
const refreshInterval = 60_000;
type Counts = Record<string, number>;

// Fixed estimates for the builds already available when counting began.
export const historicalDownloadEstimates: Readonly<Counts> = {
  "LAB-01": 26,
  "LAB-02": 47,
  "LAB-03": 17,
  "LAB-04": 41,
  "LAB-06": 25,
  "LAB-09": 40,
  "LAB-10": 30,
};

async function readCounts(response: Response): Promise<Counts | null> {
  if (!response.ok) return null;
  const { counts } = await response.json() as { counts?: Counts };
  if (!counts || typeof counts !== "object" || Array.isArray(counts)) return null;
  return Object.entries(counts).every(([id, count]) => /^LAB-\d{2,4}$/.test(id) &&
    Number.isSafeInteger(count) && count >= 0) ? counts : null;
}

export function useLabDownloadTotals(showCounts = true) {
  const [counts, setCounts] = useState<Counts | null>(null);
  const mergeCounts = useCallback((next: Counts) => {
    setCounts(previous => {
      const merged = { ...previous };
      for (const [id, count] of Object.entries(next)) merged[id] = Math.max(merged[id] ?? 0, count);
      return merged;
    });
  }, []);

  useEffect(() => {
    if (!showCounts) return;
    let active: AbortController | undefined;
    const refresh = async () => {
      if (document.hidden) return;
      active?.abort();
      const request = new AbortController();
      active = request;
      try {
        const next = await readCounts(await fetch(endpoint, { cache: "no-store", credentials: "omit", signal: request.signal }));
        if (next && !request.signal.aborted) mergeCounts(next);
      } catch { /* Keep the last known totals while the service is unavailable. */ }
    };

    void refresh();
    const timer = window.setInterval(refresh, refreshInterval);
    document.addEventListener("visibilitychange", refresh);
    window.addEventListener("online", refresh);
    return () => {
      active?.abort();
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", refresh);
      window.removeEventListener("online", refresh);
    };
  }, [mergeCounts, showCounts]);

  const recordDownload = useCallback(async (projectId: string) => {
    const body = JSON.stringify({ projectId, eventId: crypto.randomUUID() });
    for (let attempt = 0; attempt < 2; attempt++) {
      try {
        const response = await fetch(endpoint, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body,
          credentials: "omit",
          referrerPolicy: "no-referrer",
          keepalive: true,
        });
        const next = await readCounts(response);
        if (next) mergeCounts(next);
        if (response.status < 500) return;
      } catch { /* Retry with the same event ID so an accepted download is only counted once. */ }
    }
  }, [mergeCounts]);

  return { counts, recordDownload };
}
