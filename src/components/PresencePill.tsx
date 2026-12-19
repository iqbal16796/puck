"use client";
import { useState } from "react";
import type { Peer } from "@/hooks/useCoEditing";

export function PresencePill({
  peers,
  self,
  inline = false,
}: {
  peers: Peer[];
  self: Peer;
  inline?: boolean;
}) {
  const [copied, setCopied] = useState(false);

  const handleCopyLink = () => {
    navigator.clipboard.writeText(window.location.href).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    });
  };

  return (
    <div
      className={
        inline
          ? "flex items-center gap-2 rounded-lg border border-zinc-800 bg-zinc-900 px-2.5 py-1 text-xs font-medium text-zinc-200"
          : "fixed top-3 left-3 z-[9998] flex items-center gap-2 rounded-lg border border-zinc-700 bg-zinc-900/90 px-3 py-1.5 text-xs font-medium text-zinc-200 backdrop-blur-sm"
      }
    >
      <span className="flex items-center -space-x-1.5">
        <span
          title={`${self.name} (you)`}
          className="h-3.5 w-3.5 rounded-full border border-zinc-900 sm:h-4 sm:w-4"
          style={{ backgroundColor: self.color }}
        />
        {peers.map((peer) => (
          <span
            key={peer.id}
            title={peer.name}
            className="h-3.5 w-3.5 rounded-full border border-zinc-900 sm:h-4 sm:w-4"
            style={{ backgroundColor: peer.color }}
          />
        ))}
      </span>
      <span className="hidden sm:inline">
        {peers.length === 0 ? "Just you" : `${peers.length} co-editing`}
      </span>
      <button type="button" onClick={handleCopyLink} className="text-zinc-400 hover:text-white">
        {copied ? "Copied!" : "Share"}
      </button>
    </div>
  );
}
