import Link from "next/link";
import { redirect } from "next/navigation";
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
  const {
    data: { user },
  } = await supabase.auth.getUser();

  let site: any = null;
  const { data: siteWithPaid, error: siteErr } = await supabase
    .from("sites")
    .select("puck_data, template_id, is_published, is_paid, site_title, user_id")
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

  if (site?.user_id && site.user_id !== user?.id) {
    if (!user) {
      redirect(`/login?next=${encodeURIComponent(`/editor/${siteId}`)}`);
    }

    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-zinc-950 px-6 text-center text-white">
        <div className="max-w-md rounded-3xl border border-zinc-800 bg-zinc-900 p-8 shadow-2xl">
          <h1 className="font-display text-2xl">Access restricted</h1>
          <p className="mt-2 text-sm text-zinc-400">
            You&apos;re signed in as <span className="text-zinc-200">{user.email}</span>, which does not own{" "}
            <span className="text-zinc-200">/{siteId}</span>.
          </p>
          <div className="mt-6 flex flex-col gap-2.5 sm:flex-row sm:justify-center">
            <Link
              href="/dashboard"
              className="rounded-xl bg-primary px-5 py-2.5 text-sm font-semibold text-primary-foreground"
            >
              Go to My Sites
            </Link>
            <Link
              href="/"
              className="rounded-xl border border-zinc-700 bg-zinc-950 px-5 py-2.5 text-sm text-zinc-300 hover:text-white"
            >
              Back home
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const templateId = site?.template_id ?? template ?? "salon";
  const initialData = site?.puck_data ?? templateData[templateId] ?? templateData.salon;

  return (
    <EditorClient
      siteId={siteId}
      templateId={templateId}
      initialData={initialData}
      initialSiteTitle={siteName || site?.site_title || undefined}
      initialIsPublished={Boolean(site?.is_published)}
      initialIsPaid={Boolean(site?.is_paid)}
    />
  );
}
