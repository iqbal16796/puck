"use client";

import { useState } from "react";
import { toast } from "sonner";
import { createClient } from "@/utils/supabase/client";
import { downloadSiteZip } from "@/lib/exportSiteZip";
import { openRazorpayCheckout } from "@/lib/razorpayClient";

export function ExportButton({
  siteId,
  initialIsPaid = false,
}: {
  siteId: string;
  initialIsPaid?: boolean;
}) {
  const [isLoading, setIsLoading] = useState(false);
  const [isPaid, setIsPaid] = useState(initialIsPaid);

  const handleExport = async () => {
    setIsLoading(true);
    try {
      const supabase = createClient();
      const { data: site, error } = await supabase
        .from("sites")
        .select("puck_data, template_id, is_paid")
        .eq("site_name", siteId)
        .single();

      if (error || !site) throw new Error(error?.message || "Site not found");

      const paid = isPaid || Boolean(site.is_paid);

      if (!paid) {
        const checkoutRes = await fetch("/api/billing/checkout", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ siteId, slug: siteId }),
        });
        const checkout = await checkoutRes.json();
        if (!checkoutRes.ok) {
          throw new Error(checkout.error || "Payment required to export ZIP.");
        }

        await new Promise<void>((resolve) => {
          openRazorpayCheckout({
            keyId: checkout.keyId,
            orderId: checkout.orderId,
            amount: checkout.amount,
            currency: checkout.currency,
            siteName: siteId,
            description: "Unlock Export ZIP & Publishing",
            onDismiss: () => resolve(),
            onFailure: (msg) => {
              toast.error(msg);
              resolve();
            },
            onSuccess: async (rzpResponse) => {
              try {
                const verifyRes = await fetch("/api/billing/verify", {
                  method: "POST",
                  headers: { "Content-Type": "application/json" },
                  body: JSON.stringify({
                    ...rzpResponse,
                    siteId,
                    slug: siteId,
                    publish: false,
                  }),
                });
                const verifyJson = await verifyRes.json();
                if (!verifyRes.ok) {
                  throw new Error(verifyJson.error || "Payment verification failed");
                }
                setIsPaid(true);
                await downloadSiteZip({
                  siteId,
                  templateId: site.template_id,
                  puckData: site.puck_data,
                });
                toast.success(`Unlocked & exported ${siteId}.zip`);
              } catch (err: any) {
                toast.error(err?.message || "Export unlock failed");
              } finally {
                resolve();
              }
            },
          });
        });
        return;
      }

      await downloadSiteZip({
        siteId,
        templateId: site.template_id,
        puckData: site.puck_data,
      });
      toast.success(`Exported ${siteId}.zip`);
    } catch (err: any) {
      toast.error(err.message || "Export failed");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <button
      type="button"
      onClick={handleExport}
      disabled={isLoading}
      className="fixed bottom-5 right-[190px] z-[9998] rounded-full border border-zinc-700 bg-zinc-900/90 px-5 py-3 text-sm font-medium text-zinc-200 backdrop-blur-sm transition-all hover:bg-zinc-800 disabled:opacity-70"
    >
      {isLoading ? "Preparing…" : isPaid ? "Export ZIP" : "Unlock & Export ZIP"}
    </button>
  );
}
