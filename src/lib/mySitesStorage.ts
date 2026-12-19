const STORAGE_KEY = "puck_my_sites";

export function rememberLocalSite(siteId: string) {
  if (typeof window === "undefined" || !siteId) return;
  try {
    const existing = getLocalSiteIds();
    if (!existing.includes(siteId)) {
      localStorage.setItem(STORAGE_KEY, JSON.stringify([siteId, ...existing].slice(0, 50)));
    }
  } catch {
    // ignore storage errors
  }
}

export function forgetLocalSite(siteId: string) {
  if (typeof window === "undefined" || !siteId) return;
  try {
    const filtered = getLocalSiteIds().filter((id) => id !== siteId);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(filtered));
  } catch {
    // ignore storage errors
  }
}

export function getLocalSiteIds(): string[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((x) => typeof x === "string") : [];
  } catch {
    return [];
  }
}
