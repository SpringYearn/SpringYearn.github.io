const endpoint = "https://springyearn-whiteboard.springyearn.chatgpt.site/api/site-visitors";
const visitorKey = "springyearn:visitor-id";
const countKey = "springyearn:visitor-count";
const legacyKey = "sy-busuanzi-identity";
const visitorIdPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;

export const VISITOR_BASELINE = 3280;
// Read-only Busuanzi site_uv, verified on 2026-12-09 before the switch.
export const VISITOR_SNAPSHOT = VISITOR_BASELINE + 214;
export const VISITOR_REFRESH_MS = 60_000;

let visitorRequest: Promise<number> | undefined;
let lastRead: { total: number; at: number } | undefined;
let registered = false;

export function getCachedVisitors(): number {
  try {
    const total = Number(localStorage.getItem(countKey));
    if (Number.isSafeInteger(total) && total >= VISITOR_SNAPSHOT) return total;
  } catch { /* The built-in snapshot remains available with storage disabled. */ }
  return VISITOR_SNAPSHOT;
}

function idToRegister(): string | null {
  if (registered) return null;
  try {
    const legacy = localStorage.getItem(legacyKey);
    if (legacy && /^[A-Za-z0-9._-]{1,4096}$/.test(legacy)) return null;
    const saved = localStorage.getItem(visitorKey);
    if (saved && visitorIdPattern.test(saved)) return saved;
    const id = crypto.randomUUID();
    localStorage.setItem(visitorKey, id);
    return id;
  } catch {
    // Without persistent identity, read the total without creating a new visitor on every reload.
    return null;
  }
}

// Share an in-flight read or a recent total across routes and Strict Mode mounts.
export function getVisitors(): Promise<number> {
  if (visitorRequest) return visitorRequest;
  if (lastRead && Date.now() - lastRead.at < VISITOR_REFRESH_MS) return Promise.resolve(lastRead.total);

  visitorRequest = (async () => {
    const id = idToRegister();
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 5000);
    try {
      // A plain-text POST is a simple CORS request and carries only the browser's random ID.
      const response = await fetch(endpoint, {
        ...(id ? { method: "POST", body: id } : {}),
        credentials: "omit",
        referrerPolicy: "no-referrer",
        cache: "no-store",
        signal: controller.signal,
      });
      if (!response.ok) throw new Error("Visitor count unavailable");
      const result = await response.json();
      const count = result?.count;
      if (!Number.isSafeInteger(count) || count < 0 || count > Number.MAX_SAFE_INTEGER - VISITOR_SNAPSHOT) {
        throw new Error("Invalid visitor count");
      }
      const total = Math.max(getCachedVisitors(), VISITOR_SNAPSHOT + count);
      try { localStorage.setItem(countKey, String(total)); } catch { /* Keep the in-memory total. */ }
      lastRead = { total, at: Date.now() };
      registered = true;
      return total;
    } finally {
      clearTimeout(timeout);
    }
  })().finally(() => { visitorRequest = undefined; });
  return visitorRequest;
}
