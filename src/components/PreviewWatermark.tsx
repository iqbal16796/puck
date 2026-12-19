"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowLeft, ExternalLink, Lock, Sparkles, X } from "lucide-react";

const WATERMARK_SVG = `url("data:image/svg+xml,${encodeURIComponent(
  `<svg xmlns='http://www.w3.org/2000/svg' width='280' height='180' viewBox='0 0 280 180'>
    <g transform='rotate(-26 140 90)'>
      <text x='18' y='88' fill='rgba(128,128,128,0.14)' stroke='rgba(255,255,255,0.06)' stroke-width='0.6' font-family='ui-sans-serif, system-ui, sans-serif' font-size='16' font-weight='700' letter-spacing='3'>PREVIEW • NOT LIVE</text>
    </g>
  </svg>`
)}")`;

export function PreviewWatermark({
  siteId,
  isPaid,
  isPublished,
  unlockAmountInr,
}: {
  siteId: string;
  isPaid: boolean;
  isPublished: boolean;
  unlockAmountInr: number;
}) {
  const [dismissedPill, setDismissedPill] = useState(false);

  if (isPaid) {
    if (dismissedPill) return null;
    return (
      <div className="fixed left-4 top-4 z-[9999] flex items-center gap-2 rounded-full border border-zinc-700/80 bg-zinc-950/90 px-3.5 py-1.5 text-xs text-zinc-200 shadow-xl backdrop-blur-md">
        <span className="h-2 w-2 rounded-full bg-amber-400" />
        <span className="font-medium">Draft Preview</span>
        <Link
          href={`/editor/${encodeURIComponent(siteId)}`}
          className="inline-flex items-center gap-1 rounded-full bg-white/10 px-2.5 py-0.5 text-[11px] font-medium text-white hover:bg-white/20"
        >
          <ArrowLeft className="h-3 w-3" />
          Editor
        </Link>
        {isPublished && (
          <Link
            href={`/${encodeURIComponent(siteId)}`}
            className="inline-flex items-center gap-1 rounded-full bg-emerald-500/20 px-2.5 py-0.5 text-[11px] font-medium text-emerald-300 hover:bg-emerald-500/30"
          >
            Live
            <ExternalLink className="h-3 w-3" />
          </Link>
        )}
        <button
          type="button"
          onClick={() => setDismissedPill(true)}
          aria-label="Dismiss preview pill"
          className="ml-0.5 rounded-full p-0.5 text-zinc-400 hover:bg-white/10 hover:text-white"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      </div>
    );
  }

  return (
    <>
      {/* Sticky unpaid preview header */}
      <div className="sticky top-0 z-[9999] flex flex-wrap items-center justify-between gap-2 border-b border-rose-500/30 bg-zinc-950/95 px-4 py-2.5 text-xs text-zinc-200 shadow-lg backdrop-blur-md">
        <div className="flex items-center gap-2.5">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-rose-500/40 bg-rose-500/15 px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wide text-rose-300">
            <Lock className="h-3 w-3" />
            Preview Mode
          </span>
          <span className="hidden text-zinc-400 sm:inline">
            Not published yet — unlock to remove this watermark &amp; go live.
          </span>
          <span className="text-zinc-400 sm:hidden">Unpublished draft</span>
        </div>

        <div className="flex items-center gap-2">
          <Link
            href={`/editor/${encodeURIComponent(siteId)}`}
            className="inline-flex items-center gap-1 rounded-lg border border-zinc-700 bg-zinc-900 px-2.5 py-1.5 font-medium text-zinc-200 transition-colors hover:bg-zinc-800"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Back to Editor</span>
            <span className="sm:hidden">Edit</span>
          </Link>
          <Link
            href={`/editor/${encodeURIComponent(siteId)}`}
            className="inline-flex items-center gap-1.5 rounded-lg bg-gradient-to-r from-rose-600 to-rose-500 px-3 py-1.5 font-semibold text-white shadow-md shadow-rose-950/60 transition-transform hover:scale-[1.02]"
          >
            <Sparkles className="h-3.5 w-3.5" />
            <span>Unlock &amp; Publish ₹{unlockAmountInr}</span>
          </Link>
        </div>
      </div>

      {/* Subtle diagonal repeating watermark overlay for unpaid previews */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-[9998] select-none"
        style={{
          backgroundImage: WATERMARK_SVG,
          backgroundRepeat: "repeat",
        }}
      />
    </>
  );
}
