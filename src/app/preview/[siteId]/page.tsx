import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { Render } from "@measured/puck";
import { createClient } from "@/utils/supabase/server";

import { getTemplateConfig } from "@/configs";
import { MagicSiteRenderer } from "@/components/MagicSiteRenderer";
import { PreviewWatermark } from "@/components/PreviewWatermark";
import { UNLOCK_AMOUNT_INR } from "@/lib/razorpay";

export const revalidate = 0;

// Private link: exists the moment a draft is autosaved, regardless of
// is_published. Marked noindex so it never gets crawled or indexed.
export const metadata: Metadata = {
  robots: { index: false, follow: false },
};

export default async function PreviewSitePage({ params }: { params: Promise<{ siteId: string }> }) {
  const { siteId } = await params;

  const supabase = await createClient();

  let site: any = null;
  const { data: siteWithPaid, error: siteErr } = await supabase
    .from("sites")
    .select("puck_data, template_id, is_paid, is_published")
    .eq("site_name", siteId)
    .maybeSingle();

  if (siteErr) {
    const { data: siteBasic } = await supabase
      .from("sites")
      .select("puck_data, template_id")
      .eq("site_name", siteId)
      .maybeSingle();
    site = siteBasic;
  } else {
    site = siteWithPaid;
  }

  if (!site) {
    notFound();
  }

  const config = getTemplateConfig(site.template_id, site.puck_data);

  return (
    <>
      <PreviewWatermark
        siteId={siteId}
        isPaid={Boolean(site.is_paid)}
        isPublished={Boolean(site.is_published)}
        unlockAmountInr={UNLOCK_AMOUNT_INR}
      />
      <MagicSiteRenderer templateId={site.template_id} puckData={site.puck_data}>
        <Render config={config} data={site.puck_data} />
      </MagicSiteRenderer>
    </>
  );
}
