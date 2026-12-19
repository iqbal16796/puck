import { createClient } from "@/utils/supabase/server";
import { templateData } from "@/configs";
import { EditorClient } from "./EditorClient";

export default async function EditorPage({
  params,
  searchParams,
}: {
  params: Promise<{ siteId: string }>;
  searchParams: Promise<{ template?: string; siteName?: string }>;
}) {
  const { siteId } = await params;
  const { template, siteName } = await searchParams;

  const supabase = await createClient();

  let site: any = null;
  const { data: siteWithPaid, error: siteErr } = await supabase
    .from("sites")
    .select("puck_data, template_id, is_published, is_paid")
    .eq("site_name", siteId)
    .maybeSingle();

  if (siteErr) {
    const { data: siteBasic } = await supabase
      .from("sites")
      .select("puck_data, template_id, is_published")
      .eq("site_name", siteId)
      .maybeSingle();
    site = siteBasic;
  } else {
    site = siteWithPaid;
  }

  const templateId = site?.template_id ?? template ?? "salon";
  const initialData = site?.puck_data ?? templateData[templateId] ?? templateData.salon;

  return (
    <EditorClient
      siteId={siteId}
      templateId={templateId}
      initialData={initialData}
      initialSiteTitle={siteName}
      initialIsPublished={Boolean(site?.is_published)}
      initialIsPaid={Boolean(site?.is_paid)}
    />
  );
}
