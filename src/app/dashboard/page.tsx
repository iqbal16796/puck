"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Layers,
  Plus,
  ExternalLink,
  Eye,
  Pencil,
  Trash2,
  Globe,
  GlobeLock,
  Inbox,
  LogOut,
  LogIn,
  X,
  ArrowLeft,
} from "lucide-react";
import { createClient } from "@/utils/supabase/client";
import { getLocalSiteIds, forgetLocalSite, rememberLocalSite } from "@/lib/mySitesStorage";
import { AuthModal } from "@/components/AuthModal";
import { toast } from "sonner";

type SiteItem = {
  site_name: string;
  template_id: string;
  is_published: boolean;
  is_paid?: boolean;
  site_title?: string | null;
  owner_email?: string | null;
  updated_at?: string | null;
};

type SubmissionItem = {
  id: number;
  block_type: string;
  name: string | null;
  email: string | null;
  payload: Record<string, any>;
  created_at: string;
};

export default function DashboardPage() {
  const router = useRouter();
  const [user, setUser] = useState<{ id: string; email?: string } | null>(null);
  const [sites, setSites] = useState<SiteItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [authOpen, setAuthOpen] = useState(false);

  // Submissions modal state
  const [leadsSite, setLeadsSite] = useState<string | null>(null);
  const [leads, setLeads] = useState<SubmissionItem[]>([]);
  const [leadsLoading, setLeadsLoading] = useState(false);

  const loadSites = useCallback(async () => {
    setLoading(true);
    try {
      const localIds = getLocalSiteIds();
      const qs = localIds.length > 0 ? `?ids=${encodeURIComponent(localIds.join(","))}` : "";
      const res = await fetch(`/api/sites${qs}`);
      const json = await res.json();
      if (res.ok) {
        setSites(json.sites ?? []);
        setUser(json.user ?? null);
      }
    } catch {
      toast.error("Failed to load your sites");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadSites();
    const supabase = createClient();
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event) => {
      if (event === "INITIAL_SESSION") return;
      loadSites();
    });
    return () => subscription.unsubscribe();
  }, [loadSites]);

  const handleSignOut = async () => {
    const supabase = createClient();
    await supabase.auth.signOut();
    setUser(null);
    toast.success("Signed out");
    loadSites();
  };

  const handleTogglePublish = async (site: SiteItem) => {
    const nextState = !site.is_published;
    try {
      const res = await fetch(`/api/sites/${encodeURIComponent(site.site_name)}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ is_published: nextState }),
      });
      const json = await res.json();
      if (res.status === 402) {
        toast.error("Unlock this site with payment in the editor before publishing.");
        return;
      }
      if (!res.ok) throw new Error(json.error || "Update failed");
      setSites((prev) =>
        prev.map((s) => (s.site_name === site.site_name ? { ...s, is_published: nextState } : s))
      );
      toast.success(nextState ? `"${site.site_name}" is now live!` : `"${site.site_name}" moved to draft.`);
    } catch (err: any) {
      toast.error(err.message || "Could not update publish status");
    }
  };

  const handleDelete = async (siteName: string) => {
    if (!confirm(`Delete "${siteName}" permanently? This cannot be undone.`)) return;
    try {
      const res = await fetch(`/api/sites/${encodeURIComponent(siteName)}`, { method: "DELETE" });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Delete failed");
      forgetLocalSite(siteName);
      setSites((prev) => prev.filter((s) => s.site_name !== siteName));
      toast.success(`Deleted "${siteName}"`);
    } catch (err: any) {
      toast.error(err.message || "Could not delete site");
    }
  };

  const handleOpenLeads = async (siteName: string) => {
    setLeadsSite(siteName);
    setLeadsLoading(true);
    try {
      const res = await fetch(`/api/submit-form?siteId=${encodeURIComponent(siteName)}`);
      const json = await res.json();
      if (!res.ok) {
        setLeadsSite(null);
        if (res.status === 401) {
          setAuthOpen(true);
        }
        toast.error(json.error || "Failed to load submissions");
        return;
      }
      setLeads(json.submissions ?? []);
    } catch {
      toast.error("Failed to load submissions");
    } finally {
      setLeadsLoading(false);
    }
  };

  const handleCreateQuickSite = () => {
    const siteId = `site-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`;
    rememberLocalSite(siteId);
    router.push(`/editor/${siteId}?template=salon`);
  };

  return (
    <div className="min-h-screen bg-background text-foreground">
      <header className="mx-auto flex max-w-6xl items-center justify-between border-b border-white/10 px-6 py-6">
        <div className="flex items-center gap-4">
          <Link href="/" className="flex items-center gap-2">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary text-primary-foreground">
              <Layers className="h-5 w-5" />
            </div>
            <span className="font-display text-xl">Puck</span>
          </Link>
          <span className="text-white/20">/</span>
          <span className="text-sm font-medium text-muted-foreground">My Sites</span>
        </div>

        <div className="flex items-center gap-3">
          <Link
            href="/#templates"
            className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/5 px-4 py-2 text-sm hover:bg-white/10"
          >
            <Plus className="h-4 w-4" />
            New from template
          </Link>
          {user ? (
            <div className="flex items-center gap-2">
              <span className="hidden rounded-full border border-white/10 bg-white/5 px-3 py-1.5 text-xs text-muted-foreground sm:inline">
                {user.email}
              </span>
              <button
                type="button"
                onClick={handleSignOut}
                className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/5 px-4 py-2 text-sm text-zinc-300 hover:bg-white/10 hover:text-white"
              >
                <LogOut className="h-4 w-4" />
                Sign out
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setAuthOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-full bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:opacity-90"
            >
              <LogIn className="h-4 w-4" />
              Sign in
            </button>
          )}
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-6 py-12">
        <div className="mb-10 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <Link
              href="/"
              className="mb-3 inline-flex items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground"
            >
              <ArrowLeft className="h-3.5 w-3.5" /> Back to templates
            </Link>
            <h1 className="font-display text-4xl md:text-5xl">Your Websites</h1>
            <p className="mt-2 text-sm text-muted-foreground">
              {user
                ? `Signed in as ${user.email}. Manage drafts, live URLs, and visitor form leads.`
                : "Sign in to sync your sites across devices, or manage drafts created in this browser."}
            </p>
          </div>
          <button
            type="button"
            onClick={handleCreateQuickSite}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-primary px-5 py-3 text-sm font-semibold text-primary-foreground shadow-glow transition-transform hover:scale-[1.02]"
          >
            <Plus className="h-4 w-4" />
            Blank / Quick Start
          </button>
        </div>

        {loading ? (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {[1, 2, 3].map((n) => (
              <div key={n} className="h-52 animate-pulse rounded-3xl border border-white/10 bg-card/50" />
            ))}
          </div>
        ) : sites.length === 0 ? (
          <div className="rounded-3xl border border-white/10 bg-card/50 p-12 text-center">
            <Layers className="mx-auto mb-4 h-10 w-10 text-muted-foreground" />
            <h2 className="font-display text-2xl">No sites yet</h2>
            <p className="mx-auto mt-2 max-w-md text-sm text-muted-foreground">
              Pick one of our 18 templates to launch your first website in minutes.
            </p>
            <div className="mt-6 flex justify-center gap-3">
              <Link
                href="/#templates"
                className="rounded-full bg-primary px-6 py-2.5 text-sm font-medium text-primary-foreground"
              >
                Browse templates
              </Link>
              {!user && (
                <button
                  type="button"
                  onClick={() => setAuthOpen(true)}
                  className="rounded-full border border-white/10 bg-white/5 px-6 py-2.5 text-sm font-medium hover:bg-white/10"
                >
                  Sign in to existing account
                </button>
              )}
            </div>
          </div>
        ) : (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {sites.map((site) => (
              <div
                key={site.site_name}
                className="flex flex-col justify-between rounded-3xl border border-white/10 bg-card p-6 shadow-card transition-colors hover:border-white/20"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="rounded-full border border-white/10 bg-white/5 px-2.5 py-0.5 text-[11px] uppercase tracking-wider text-muted-foreground">
                      {site.template_id}
                    </span>
                    <span
                      className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-medium ${
                        site.is_published
                          ? "bg-emerald-500/15 text-emerald-400"
                          : "bg-amber-500/15 text-amber-300"
                      }`}
                    >
                      {site.is_published ? <Globe className="h-3 w-3" /> : <GlobeLock className="h-3 w-3" />}
                      {site.is_published ? "Published" : "Draft"}
                    </span>
                  </div>

                  <h3 className="mt-4 truncate font-display text-2xl text-white">
                    {site.site_title || site.site_name}
                  </h3>
                  <p className="mt-1 truncate text-xs text-muted-foreground">/{site.site_name}</p>
                </div>

                <div className="mt-6 flex flex-wrap gap-2 border-t border-white/10 pt-4">
                  <Link
                    href={`/editor/${site.site_name}`}
                    className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-primary px-3 py-2 text-xs font-semibold text-primary-foreground hover:opacity-90"
                  >
                    <Pencil className="h-3.5 w-3.5" /> Edit
                  </Link>
                  <Link
                    href={`/preview/${site.site_name}`}
                    target="_blank"
                    className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-xs hover:bg-white/10"
                    title="Preview draft"
                  >
                    <Eye className="h-3.5 w-3.5" />
                  </Link>
                  {site.is_published && (
                    <Link
                      href={`/${site.site_name}`}
                      target="_blank"
                      className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-3 py-2 text-xs text-emerald-300 hover:bg-emerald-500/20"
                      title="Open live site"
                    >
                      <ExternalLink className="h-3.5 w-3.5" />
                    </Link>
                  )}
                  <button
                    type="button"
                    onClick={() => handleOpenLeads(site.site_name)}
                    className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-xs hover:bg-white/10"
                    title="View form submissions"
                  >
                    <Inbox className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleTogglePublish(site)}
                    className="inline-flex items-center justify-center rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-xs hover:bg-white/10"
                    title={site.is_published ? "Unpublish site" : "Publish site"}
                  >
                    {site.is_published ? "Unpublish" : "Publish"}
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDelete(site.site_name)}
                    className="inline-flex items-center justify-center rounded-xl border border-red-500/20 bg-red-500/10 px-3 py-2 text-xs text-red-400 hover:bg-red-500/20"
                    title="Delete site"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </main>

      <AuthModal isOpen={authOpen} onClose={() => setAuthOpen(false)} onSuccess={loadSites} />

      {/* Submissions / Leads Modal */}
      {leadsSite && (
        <div className="fixed inset-0 z-50 flex items-center justify-center px-4">
          <div className="absolute inset-0 bg-black/75 backdrop-blur-sm" onClick={() => setLeadsSite(null)} />
          <div className="relative w-full max-w-xl rounded-3xl border border-white/10 bg-zinc-900 p-6 shadow-2xl">
            <button
              type="button"
              onClick={() => setLeadsSite(null)}
              className="absolute right-4 top-4 rounded-full p-2 text-zinc-400 hover:bg-white/10 hover:text-white"
            >
              <X className="h-5 w-5" />
            </button>
            <h2 className="font-display text-2xl text-white">Submissions — /{leadsSite}</h2>
            <p className="mt-1 text-xs text-zinc-400">
              Visitor inquiries, bookings, and newsletter signups captured on this site.
            </p>

            <div className="mt-5 max-h-80 space-y-3 overflow-y-auto pr-1">
              {leadsLoading ? (
                <p className="text-sm text-zinc-400">Loading submissions…</p>
              ) : leads.length === 0 ? (
                <p className="rounded-2xl border border-white/5 bg-zinc-950/60 p-6 text-center text-sm text-zinc-500">
                  No submissions yet for this site.
                </p>
              ) : (
                leads.map((lead) => (
                  <div key={lead.id} className="rounded-2xl border border-white/10 bg-zinc-950/70 p-4 text-xs">
                    <div className="flex items-center justify-between text-zinc-400">
                      <span className="rounded-full bg-primary/15 px-2.5 py-0.5 font-medium text-primary">
                        {lead.block_type}
                      </span>
                      <span>{new Date(lead.created_at).toLocaleString()}</span>
                    </div>
                    {(lead.name || lead.email) && (
                      <p className="mt-2 font-medium text-white">
                        {lead.name || "Visitor"} {lead.email ? `(${lead.email})` : ""}
                      </p>
                    )}
                    {lead.payload && Object.keys(lead.payload).length > 0 && (
                      <pre className="mt-2 whitespace-pre-wrap rounded-xl bg-black/40 p-2.5 text-[11px] text-zinc-300">
                        {JSON.stringify(lead.payload, null, 2)}
                      </pre>
                    )}
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
