export function getCurrentSiteSlug(): string {
  if (typeof window === "undefined") return "preview";
  const parts = window.location.pathname.split("/").filter(Boolean);
  if (parts.length === 0) return "home";
  if ((parts[0] === "preview" || parts[0] === "editor") && parts[1]) {
    return parts[1];
  }
  return parts[0];
}

export async function submitSiteForm({
  blockType,
  name,
  email,
  payload,
}: {
  blockType: string;
  name?: string;
  email?: string;
  payload?: Record<string, any>;
}): Promise<{ success: boolean; stored?: boolean }> {
  const siteId = getCurrentSiteSlug();
  const res = await fetch("/api/submit-form", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      siteId,
      blockType,
      name,
      email,
      payload: payload ?? {},
    }),
  });
  if (!res.ok) {
    throw new Error("Could not submit form");
  }
  return res.json();
}
