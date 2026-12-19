export const RESERVED_SLUGS = new Set([
  "api",
  "auth",
  "dashboard",
  "editor",
  "login",
  "signup",
  "reset-password",
  "preview",
  "template-preview",
  "privacy",
  "terms",
  "favicon.ico",
  "_next",
]);

export function sanitizeSiteSlug(raw: string): string {
  return raw
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9-]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 64);
}
