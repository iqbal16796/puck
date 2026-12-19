"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { rememberLocalSite } from "@/lib/mySitesStorage";

export function RemixButton({ siteId }: { siteId: string }) {
  const router = useRouter();
  const [isLoading, setIsLoading] = useState(false);

  const handleRemix = async () => {
    setIsLoading(true);
    try {
      const response = await fetch("/api/remix-site", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ siteId }),
      });
      const result = await response.json();

      if (!response.ok) {
        toast.error(result.error || "Failed to remix this site.");
        setIsLoading(false);
        return;
      }

      rememberLocalSite(result.site.site_name);
      toast.success("Remixed into a new draft!");
      router.push(`/editor/${result.site.site_name}`);
    } catch (err) {
      console.error(err);
      toast.error("A network error occurred. Please try again.");
      setIsLoading(false);
    }
  };

  return (
    <button
      type="button"
      onClick={handleRemix}
      disabled={isLoading}
      className="fixed bottom-5 right-5 z-[9998] rounded-full bg-gradient-to-r from-rose-600 to-rose-500 px-5 py-3 text-sm font-semibold text-white shadow-lg shadow-rose-900/50 transition-all hover:scale-[1.03] disabled:opacity-70"
    >
      {isLoading ? "Remixing..." : "Remix this site"}
    </button>
  );
}
