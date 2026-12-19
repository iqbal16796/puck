"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Puck, resolveAllData, createUsePuck, type Data } from "@measured/puck";
import "@measured/puck/puck.css";
import { toast } from "sonner";
import {
  Sparkles,
  X,
  LayoutGrid,
  Eye,
  SlidersHorizontal,
  Plus,
  History,
  ExternalLink,
  ArrowLeft,
  Download,
} from "lucide-react";

import { PublishModal } from "@/components/PublishModal";
import { SpotlightTour } from "@/components/SpotlightTour";
import { EditorOnboarding } from "@/components/EditorOnboarding";
import { SeoLintPanel } from "@/components/SeoLintPanel";
import { VersionHistoryPanel } from "@/components/VersionHistoryPanel";
import { PresencePill } from "@/components/PresencePill";
import { getTemplateConfig } from "@/configs";
import { lintPuckData, applyAllLintFixes, type LintIssue } from "@/lib/siteLinter";
import { buildSalonContentFromAi } from "@/lib/aiContentMerge";
import { forgetLocalSite, rememberLocalSite } from "@/lib/mySitesStorage";
import { downloadSiteZip } from "@/lib/exportSiteZip";
import { openRazorpayCheckout } from "@/lib/razorpayClient";
import { useCoEditing } from "@/hooks/useCoEditing";
import { MagicSiteRenderer } from "@/components/MagicSiteRenderer";

function withDefaultProps(data: Data, config: any): Data {
  const anyData = data as any;
  const content = (anyData.content ?? []).map((item: any) => ({
    ...item,
    props: { ...(config.components?.[item.type]?.defaultProps ?? {}), ...item.props },
  }));
  const root = {
    ...anyData.root,
    props: { ...(config.root?.defaultProps ?? {}), ...anyData.root?.props },
  };
  return { ...anyData, content, root } as Data;
}

const usePuckSelector = createUsePuck();

type MobileTab = "blocks" | "canvas" | "edit";

/**
 * Lightweight bridge mounted inside Puck's official `overrides.headerActions`
 * (zero DOM wrapper around PuckLayout) so the external mobile bottom bar can
 * read/switch left/right sidebars cleanly without altering Puck's grid hierarchy.
 */
function PuckMobileBridge({
  onActiveTabChange,
  selectTabRef,
}: {
  onActiveTabChange: (tab: MobileTab) => void;
  selectTabRef: React.MutableRefObject<(tab: MobileTab) => void>;
}) {
  const leftOpen = usePuckSelector((s) => Boolean(s.appState.ui.leftSideBarVisible));
  const rightOpen = usePuckSelector((s) => Boolean(s.appState.ui.rightSideBarVisible));
  const dispatch = usePuckSelector((s) => s.dispatch);

  // On viewports < 768px (including 638px-767px where Puck leaves both sidebars open),
  // start on the Canvas view so the user immediately sees their page.
  useEffect(() => {
    if (typeof window !== "undefined" && window.innerWidth < 768) {
      dispatch({
        type: "setUi",
        ui: { leftSideBarVisible: false, rightSideBarVisible: false },
      });
    }
  }, [dispatch]);

  useEffect(() => {
    const tab: MobileTab = rightOpen ? "edit" : leftOpen ? "blocks" : "canvas";
    onActiveTabChange(tab);
  }, [leftOpen, rightOpen, onActiveTabChange]);

  useEffect(() => {
    selectTabRef.current = (tab: MobileTab) => {
      dispatch({
        type: "setUi",
        ui: {
          leftSideBarVisible: tab === "blocks",
          rightSideBarVisible: tab === "edit",
        },
      });
    };
  }, [dispatch, selectTabRef]);

  return null;
}

/**
 * On touch/mobile screens, dragging from a full-screen drawer to a hidden
 * canvas is hard. Add a tap-to-insert "+ Add" button next to each block.
 */
function MobileTapDrawerItem({
  name,
  children,
}: {
  name: string;
  children: React.ReactNode;
}) {
  const contentLen = usePuckSelector((s) => s.appState.data.content?.length ?? 0);
  const dispatch = usePuckSelector((s) => s.dispatch);

  const handleTapInsert = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    const index = contentLen;
    dispatch({
      type: "insert",
      componentType: name,
      destinationIndex: index,
      destinationZone: "root:default-zone",
    });
    dispatch({
      type: "setUi",
      ui: {
        leftSideBarVisible: false,
        rightSideBarVisible: true,
        itemSelector: { index, zone: "root:default-zone" },
      },
    });
    toast.success(`Added ${name}`);
  };

  return (
    <div className="flex items-center gap-1.5">
      <div className="min-w-0 flex-1">{children}</div>
      <button
        type="button"
        onClick={handleTapInsert}
        className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-zinc-900 px-2.5 py-1.5 text-[11px] font-semibold text-white md:hidden"
      >
        <Plus className="h-3 w-3" /> Add
      </button>
    </div>
  );
}

export function EditorClient({
  siteId,
  templateId,
  initialData,
  initialSiteTitle,
  initialIsPublished = false,
  initialIsPaid = false,
}: {
  siteId: string;
  templateId: string;
  initialData: Data;
  initialSiteTitle?: string;
  initialIsPublished?: boolean;
  initialIsPaid?: boolean;
}) {
  const router = useRouter();
  const config = getTemplateConfig(templateId, initialData);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [modalMode, setModalMode] = useState<"publish" | "export">("publish");
  const [isPublished, setIsPublished] = useState(initialIsPublished);
  const [isPaid, setIsPaid] = useState(initialIsPaid);
  const [currentPuckData, setCurrentPuckData] = useState<Data | null>(null);

  const [displayData, setDisplayData] = useState<Data | null>(null);
  const [puckKey, setPuckKey] = useState(0);
  const [isHistoryOpen, setIsHistoryOpen] = useState(false);

  const [isAiOpen, setIsAiOpen] = useState(false);
  const [aiPrompt, setAiPrompt] = useState("");
  const [aiLoading, setAiLoading] = useState(false);
  const [activeMobileTab, setActiveMobileTab] = useState<MobileTab>("canvas");
  const [isMobileViewport, setIsMobileViewport] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const mq = window.matchMedia("(max-width: 767px)");
    const update = () => setIsMobileViewport(mq.matches);
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, []);

  const currentDataRef = useRef<string>("");
  const saveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const selectTabRef = useRef<(tab: MobileTab) => void>(() => {});

  const puckOverrides = useMemo(
    () => ({
      headerActions: ({ children }: { children: React.ReactNode }) => (
        <>
          <PuckMobileBridge
            onActiveTabChange={setActiveMobileTab}
            selectTabRef={selectTabRef}
          />
          {children}
        </>
      ),
      drawerItem: ({ children, name }: { children: React.ReactNode; name: string }) => (
        <MobileTapDrawerItem name={name}>{children}</MobileTapDrawerItem>
      ),
    }),
    []
  );

  const { peers, self, broadcastChange } = useCoEditing(siteId, (data) => {
    const serialized = JSON.stringify(data);
    if (serialized === currentDataRef.current) return;
    currentDataRef.current = serialized;
    setDisplayData(data);
    setPuckKey((k) => k + 1);
  });

  const saveDraft = (data: Data) => {
    fetch("/api/save-site", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        siteName: siteId,
        siteTitle: initialSiteTitle,
        puckData: data,
        templateId,
        publish: false,
      }),
    }).catch((err) => console.error("Draft autosave failed:", err));
  };

  useEffect(() => {
    rememberLocalSite(siteId);
    resolveAllData(withDefaultProps(initialData, config), config).then((resolved) => {
      currentDataRef.current = JSON.stringify(resolved);
      setDisplayData(resolved);
      saveDraft(resolved);
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handlePuckChange = (data: Data) => {
    const serialized = JSON.stringify(data);
    if (serialized === currentDataRef.current) return;
    currentDataRef.current = serialized;

    broadcastChange(data);

    if (saveTimer.current) clearTimeout(saveTimer.current);
    saveTimer.current = setTimeout(() => saveDraft(data), 1500);
  };

  const [lintIssues, setLintIssues] = useState<LintIssue[]>([]);
  const [isLintOpen, setIsLintOpen] = useState(false);

  const handlePuckPublish = (data: Data) => {
    setCurrentPuckData(data);
    setModalMode("publish");
    const issues = lintPuckData(data);
    if (issues.length > 0) {
      setLintIssues(issues);
      setIsLintOpen(true);
    } else {
      setIsModalOpen(true);
    }
  };

  const handleExportClick = async () => {
    if (!displayData) return;
    if (isPaid) {
      try {
        await downloadSiteZip({ siteId, templateId, puckData: displayData });
        toast.success(`Exported ${siteId}.zip`);
      } catch (err: any) {
        toast.error(err?.message || "Export failed");
      }
      return;
    }
    setCurrentPuckData(displayData);
    setModalMode("export");
    setIsModalOpen(true);
  };

  const handleFixAllAndContinue = () => {
    if (currentPuckData) {
      const fixed = applyAllLintFixes(currentPuckData, lintIssues);
      setCurrentPuckData(fixed);
      currentDataRef.current = JSON.stringify(fixed);
      setDisplayData(fixed);
      setPuckKey((k) => k + 1);
      saveDraft(fixed);
    }
    setIsLintOpen(false);
    setIsModalOpen(true);
  };

  const handlePublishAnyway = () => {
    setIsLintOpen(false);
    setIsModalOpen(true);
  };

  const handleRestoreVersion = (data: Data) => {
    currentDataRef.current = JSON.stringify(data);
    setDisplayData(data);
    setPuckKey((k) => k + 1);
    saveDraft(data);
    broadcastChange(data);
    toast.success("Version restored");
  };

  const handleUnpublish = async () => {
    try {
      const res = await fetch(`/api/sites/${encodeURIComponent(siteId)}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ is_published: false }),
      });
      if (!res.ok) throw new Error("Failed to unpublish");
      setIsPublished(false);
      toast.success("Site moved back to private draft");
    } catch (err: any) {
      toast.error(err.message || "Could not unpublish site");
    }
  };

  const handleAiDraft = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!aiPrompt.trim() || !displayData) return;
    setAiLoading(true);
    try {
      const res = await fetch("/api/generate-content", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ description: aiPrompt.trim(), templateId }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "AI generation failed");

      let nextData: Data;
      if (templateId === "salon") {
        nextData = await resolveAllData(buildSalonContentFromAi(json.patch) as unknown as Data, config);
      } else {
        const parsed = displayData as any;
        const patch = json.patch || {};
        const updatedContent = (parsed.content ?? []).map((item: any) => {
          const props = item.props ?? {};
          if (/hero/i.test(item.type)) {
            return {
              ...item,
              props: {
                ...props,
                ...(patch.hero?.headline && props.headline !== undefined
                  ? { headline: patch.hero.headline }
                  : {}),
                ...(patch.hero?.headline && props.title !== undefined
                  ? { title: patch.hero.headline }
                  : {}),
                ...(patch.hero?.subheadline && props.subheadline !== undefined
                  ? { subheadline: patch.hero.subheadline }
                  : {}),
                ...(patch.hero?.subheadline && props.description !== undefined
                  ? { description: patch.hero.subheadline }
                  : {}),
                ...(patch.hero?.buttonText && props.buttonText !== undefined
                  ? { buttonText: patch.hero.buttonText }
                  : {}),
                ...(patch.hero?.buttonText && props.ctaText !== undefined
                  ? { ctaText: patch.hero.buttonText }
                  : {}),
                ...(patch.hero?.buttonText && props.primaryCta !== undefined
                  ? { primaryCta: patch.hero.buttonText }
                  : {}),
                ...(patch.hero?.badgeText && props.badge !== undefined
                  ? { badge: patch.hero.badgeText }
                  : {}),
              },
            };
          }
          if (/footer|hours/i.test(item.type)) {
            return {
              ...item,
              props: {
                ...props,
                ...(patch.footer?.brandName && props.brandName !== undefined
                  ? { brandName: patch.footer.brandName }
                  : {}),
                ...(patch.footer?.tagline && props.tagline !== undefined
                  ? { tagline: patch.footer.tagline }
                  : {}),
                ...(patch.footer?.address && props.address !== undefined
                  ? { address: patch.footer.address }
                  : {}),
                ...(patch.footer?.phone && props.phone !== undefined
                  ? { phone: patch.footer.phone }
                  : {}),
                ...(patch.footer?.email && props.email !== undefined
                  ? { email: patch.footer.email }
                  : {}),
                ...(patch.footer?.workingHours && props.workingHours !== undefined
                  ? { workingHours: patch.footer.workingHours }
                  : {}),
              },
            };
          }
          return item;
        });
        nextData = { ...parsed, content: updatedContent } as Data;
      }

      currentDataRef.current = JSON.stringify(nextData);
      setDisplayData(nextData);
      setPuckKey((k) => k + 1);
      saveDraft(nextData);
      broadcastChange(nextData);
      setIsAiOpen(false);
      setAiPrompt("");
      toast.success("AI copy applied to your site!");
    } catch (err: any) {
      toast.error(err.message || "AI generation failed");
    } finally {
      setAiLoading(false);
    }
  };

  const handleModalSubmit = async ({
    email,
    password,
    siteName,
    siteTitle,
  }: {
    email: string;
    password?: string;
    siteName: string;
    siteTitle?: string;
  }): Promise<string | null> => {
    const targetSlug = siteName || siteId;
    const activeData = currentPuckData || displayData;

    try {
      // Already paid: allow free export or republishing via /api/save-site
      if (isPaid) {
        if (modalMode === "export" && activeData) {
          await downloadSiteZip({ siteId: targetSlug, templateId, puckData: activeData });
          setIsModalOpen(false);
          toast.success(`Exported ${targetSlug}.zip`);
          return null;
        }

        const response = await fetch("/api/save-site", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            email,
            password,
            siteName: targetSlug,
            draftSiteId: siteId,
            siteTitle,
            puckData: activeData,
            templateId,
            publish: true,
          }),
        });

        const result = await response.json();
        if (response.status === 402) {
          setIsPaid(false);
        } else if (!response.ok) {
          return result.error || "Failed to save the site.";
        } else {
          const publishedSlug = result.site.site_name;
          if (publishedSlug !== siteId && siteId.startsWith("site-")) {
            forgetLocalSite(siteId);
          }
          rememberLocalSite(publishedSlug);
          setIsPublished(true);
          setIsModalOpen(false);
          toast.success("Site published!");
          router.push(`/${publishedSlug}`);
          return null;
        }
      }

      // Unpaid site: create Razorpay Order and open Razorpay Checkout modal
      const checkoutRes = await fetch("/api/billing/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          siteId,
          slug: targetSlug,
          email,
        }),
      });
      const checkout = await checkoutRes.json();
      if (!checkoutRes.ok) {
        return checkout.error || "Could not start payment checkout.";
      }

      return await new Promise<string | null>((resolve) => {
        openRazorpayCheckout({
          keyId: checkout.keyId,
          orderId: checkout.orderId,
          amount: checkout.amount,
          currency: checkout.currency,
          siteName: targetSlug,
          email,
          description:
            modalMode === "export"
              ? "Unlock Static Export & Publishing"
              : "One-time Site Publish Unlock",
          onDismiss: () => resolve(null),
          onFailure: (msg) => resolve(msg),
          onSuccess: async (rzpResponse) => {
            try {
              const verifyRes = await fetch("/api/billing/verify", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                  ...rzpResponse,
                  siteId,
                  slug: targetSlug,
                  email,
                  password,
                  puckData: activeData,
                  templateId,
                  siteTitle,
                  publish: modalMode === "publish",
                }),
              });

              const verifyJson = await verifyRes.json();
              if (!verifyRes.ok) {
                resolve(verifyJson.error || "Payment verification failed.");
                return;
              }

              const unlockedSlug = verifyJson.site?.site_name || targetSlug;
              if (unlockedSlug !== siteId && siteId.startsWith("site-")) {
                forgetLocalSite(siteId);
              }
              rememberLocalSite(unlockedSlug);
              setIsPaid(true);
              setIsModalOpen(false);

              if (modalMode === "export" && activeData) {
                await downloadSiteZip({
                  siteId: unlockedSlug,
                  templateId,
                  puckData: activeData,
                });
                toast.success(`Unlocked & exported ${unlockedSlug}.zip`);
                resolve(null);
                return;
              }

              setIsPublished(true);
              toast.success("Payment verified & site published!");

              router.push(`/${unlockedSlug}`);
              resolve(null);
            } catch (verifyErr) {
              console.error(verifyErr);
              resolve("Payment succeeded, but verification failed. Please contact support.");
            }
          },
        });
      });
    } catch (err) {
      console.error(err);
      return "A network error occurred. Please try again.";
    }
  };

  if (!displayData) {
    return (
      <div className="flex h-screen items-center justify-center bg-zinc-950 text-sm text-zinc-500">
        Loading editor…
      </div>
    );
  }

  return (
    <div className="flex h-[100dvh] w-full flex-col overflow-hidden bg-zinc-950">
      <EditorOnboarding />
      <SpotlightTour />

      {/* Dedicated top workspace bar — never overlaps Puck's mobile/desktop header or toggles */}
      <div className="flex h-[42px] shrink-0 items-center justify-between gap-2 overflow-x-auto border-b border-zinc-800 bg-zinc-950 px-2.5 text-xs text-zinc-200">
        <div className="flex shrink-0 items-center gap-2">
          <Link
            href="/dashboard"
            className="inline-flex items-center gap-1 rounded-lg border border-zinc-800 bg-zinc-900 px-2.5 py-1 font-medium hover:bg-zinc-800"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">My Sites</span>
          </Link>
          <PresencePill peers={peers} self={self} inline />
        </div>

        <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
          <button
            type="button"
            onClick={() => setIsAiOpen(true)}
            className="inline-flex items-center gap-1 rounded-lg border border-rose-500/40 bg-rose-500/15 px-2.5 py-1 font-medium text-rose-200 hover:bg-rose-500/25"
          >
            <Sparkles className="h-3.5 w-3.5" />
            <span>AI Draft</span>
          </button>

          <a
            href={`/preview/${siteId}`}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1 rounded-lg border border-zinc-800 bg-zinc-900 px-2.5 py-1 font-medium hover:bg-zinc-800"
          >
            <ExternalLink className="h-3.5 w-3.5" />
            <span>Preview</span>
          </a>

          <button
            type="button"
            onClick={() => setIsHistoryOpen(true)}
            className="inline-flex items-center gap-1 rounded-lg border border-zinc-800 bg-zinc-900 px-2.5 py-1 font-medium hover:bg-zinc-800"
          >
            <History className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">History</span>
          </button>

          <button
            type="button"
            onClick={handleExportClick}
            className="inline-flex items-center gap-1 rounded-lg border border-zinc-800 bg-zinc-900 px-2.5 py-1 font-medium hover:bg-zinc-800"
          >
            <Download className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">{isPaid ? "Export ZIP" : "Export"}</span>
          </button>

          {isPublished && (
            <button
              type="button"
              onClick={handleUnpublish}
              className="rounded-lg border border-amber-500/40 bg-amber-500/15 px-2.5 py-1 font-medium text-amber-200 hover:bg-amber-500/25"
            >
              Unpublish
            </button>
          )}
        </div>
      </div>

      {/* Puck Visual Editor — native DOM structure preserved */}
      <div className="puck-native-shell min-h-0 flex-1 overflow-hidden">
        <MagicSiteRenderer
          templateId={templateId}
          puckData={displayData}
          disableFloatingCart={true}
          overrideSettings={{
            enabled: false,
            cursorAura: false,
            cursorTrail: false,
            magnetic: false,
            focusCursor: false,
            parallax: false,
            particles: false,
          }}
        >
          <Puck
            key={puckKey}
            config={config}
            data={displayData}
            onChange={handlePuckChange}
            onPublish={handlePuckPublish}
            overrides={puckOverrides}
            permissions={isMobileViewport ? { drag: false } : undefined}
            dnd={isMobileViewport ? { disableAutoScroll: true } : undefined}
          />
        </MagicSiteRenderer>
      </div>

      {/* Mobile bottom switcher bar */}
      <nav
        aria-label="Mobile editor panels"
        className="grid h-[46px] shrink-0 grid-cols-3 border-t border-zinc-800 bg-zinc-950 text-xs font-medium text-zinc-400 md:hidden"
      >
        <button
          type="button"
          onClick={() => selectTabRef.current("blocks")}
          className={`flex items-center justify-center gap-1.5 transition-colors ${
            activeMobileTab === "blocks" ? "bg-zinc-900 text-rose-400" : "hover:text-white"
          }`}
        >
          <LayoutGrid className="h-4 w-4" />
          Blocks
        </button>
        <button
          type="button"
          onClick={() => selectTabRef.current("canvas")}
          className={`flex items-center justify-center gap-1.5 border-x border-zinc-800 transition-colors ${
            activeMobileTab === "canvas" ? "bg-zinc-900 text-rose-400" : "hover:text-white"
          }`}
        >
          <Eye className="h-4 w-4" />
          Canvas
        </button>
        <button
          type="button"
          onClick={() => selectTabRef.current("edit")}
          className={`flex items-center justify-center gap-1.5 transition-colors ${
            activeMobileTab === "edit" ? "bg-zinc-900 text-rose-400" : "hover:text-white"
          }`}
        >
          <SlidersHorizontal className="h-4 w-4" />
          Edit
        </button>
      </nav>

      <SeoLintPanel
        isOpen={isLintOpen}
        issues={lintIssues}
        onFixAll={handleFixAllAndContinue}
        onPublishAnyway={handlePublishAnyway}
        onClose={() => setIsLintOpen(false)}
      />

      <VersionHistoryPanel
        isOpen={isHistoryOpen}
        siteId={siteId}
        onClose={() => setIsHistoryOpen(false)}
        onRestore={handleRestoreVersion}
      />

      <PublishModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        siteId={siteId}
        initialSiteTitle={initialSiteTitle}
        isPaid={isPaid}
        mode={modalMode}
        onPublish={handleModalSubmit}
      />

      {isAiOpen && (
        <div className="fixed inset-0 z-[99999] flex items-center justify-center px-4">
          <div className="absolute inset-0 bg-zinc-950/80 backdrop-blur-sm" onClick={() => setIsAiOpen(false)} />
          <div className="relative w-full max-w-md rounded-3xl border border-zinc-800 bg-zinc-900 p-7 shadow-2xl">
            <button
              type="button"
              onClick={() => setIsAiOpen(false)}
              className="absolute right-4 top-4 text-zinc-500 hover:text-white"
            >
              <X className="h-5 w-5" />
            </button>
            <div className="mb-4 flex items-center gap-2 text-rose-400">
              <Sparkles className="h-5 w-5" />
              <h2 className="text-lg font-bold text-white">AI Copywriter</h2>
            </div>
            <p className="mb-4 text-xs text-zinc-400">
              Describe your business in one sentence and we&apos;ll draft headlines and section copy.
            </p>
            <form onSubmit={handleAiDraft} className="space-y-4">
              <textarea
                rows={3}
                required
                value={aiPrompt}
                onChange={(e) => setAiPrompt(e.target.value)}
                placeholder="e.g. A boutique organic hair and skincare studio in Austin focused on clean botanical treatments."
                className="w-full resize-none rounded-xl border border-zinc-800 bg-zinc-950 p-3 text-sm text-white outline-none focus:border-rose-500"
              />
              <button
                type="submit"
                disabled={aiLoading || !aiPrompt.trim()}
                className="w-full rounded-xl bg-gradient-to-r from-rose-600 to-rose-500 py-3 text-sm font-semibold text-white disabled:opacity-60"
              >
                {aiLoading ? "Drafting copy…" : "Generate & Apply Copy"}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
