import { NextResponse } from "next/server";
import { createClient } from "@/utils/supabase/server";
import { RESERVED_SLUGS, sanitizeSiteSlug } from "@/lib/slugs";

function isSchemaColumnError(error: any): boolean {
  const code = error?.code || "";
  const msg = String(error?.message || "").toLowerCase();
  return (
    code === "42703" ||
    code === "PGRST204" ||
    msg.includes("schema cache") ||
    (msg.includes("column") && msg.includes("does not exist"))
  );
}

export async function POST(request: Request) {
  try {
    const body = await request.json();

    const rawSiteName = body.siteName || body.siteId;
    const draftSiteId = body.draftSiteId ? sanitizeSiteSlug(String(body.draftSiteId)) : null;
    const { puckData, templateId, publish, email, password, siteTitle } = body;

    if (!rawSiteName) {
      return NextResponse.json({ error: "Missing required field: siteName or siteId" }, { status: 400 });
    }

    const cleanSiteName = sanitizeSiteSlug(String(rawSiteName));
    if (!cleanSiteName || cleanSiteName.length < 2) {
      return NextResponse.json(
        { error: "Site URL must contain at least 2 letters or numbers." },
        { status: 400 }
      );
    }

    if (RESERVED_SLUGS.has(cleanSiteName)) {
      return NextResponse.json(
        { error: `"${cleanSiteName}" is a reserved path. Please choose a different URL.` },
        { status: 400 }
      );
    }

    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    const finalPuckData = puckData || {};

    // Check existing site for publish state, payment unlock & ownership conflict
    let existingSite: any = null;
    const { data: existingWithMeta, error: existingMetaErr } = await supabase
      .from("sites")
      .select("site_name, is_published, is_paid, user_id")
      .eq("site_name", cleanSiteName)
      .maybeSingle();

    if (existingMetaErr && isSchemaColumnError(existingMetaErr)) {
      const { data: existingBasic } = await supabase
        .from("sites")
        .select("site_name, is_published")
        .eq("site_name", cleanSiteName)
        .maybeSingle();
      existingSite = existingBasic;
    } else {
      existingSite = existingWithMeta;
    }

    // Check if either the target slug or the original draft was already paid
    let isSitePaid = Boolean(existingSite?.is_paid);
    if (!isSitePaid && draftSiteId && draftSiteId !== cleanSiteName) {
      const { data: draftSite } = await supabase
        .from("sites")
        .select("is_paid")
        .eq("site_name", draftSiteId)
        .maybeSingle();
      isSitePaid = Boolean(draftSite?.is_paid);
    }

    // Enforce server-side payment gate whenever publishing an unpaid site
    if (publish && !isSitePaid) {
      return NextResponse.json(
        {
          error: "Payment required before publishing this site.",
          code: "PAYMENT_REQUIRED",
        },
        { status: 402 }
      );
    }

    // Prevent claiming a slug already owned by another signed-in user
    if (
      existingSite &&
      existingSite.user_id &&
      user?.id &&
      existingSite.user_id !== user.id
    ) {
      return NextResponse.json(
        { error: `The URL "/${cleanSiteName}" is already claimed by another user.` },
        { status: 409 }
      );
    }

    if (
      publish &&
      draftSiteId &&
      draftSiteId !== cleanSiteName &&
      existingSite &&
      existingSite.is_published &&
      (!existingSite.user_id || existingSite.user_id !== user?.id)
    ) {
      return NextResponse.json(
        { error: `The URL "/${cleanSiteName}" is already taken. Please pick another URL.` },
        { status: 409 }
      );
    }

    // Handle optional account creation/sign-in when publishing with email
    let authStatus: "authenticated" | "magic_link_sent" | "signup_confirmation_sent" | "skipped" =
      user ? "authenticated" : "skipped";
    let authUserId = user?.id ?? null;
    const ownerEmail = (typeof email === "string" && email.trim()) || user?.email || null;

    if (publish && !user && typeof email === "string" && email.trim()) {
      const origin = new URL(request.url).origin;
      const emailRedirectTo = `${origin}/auth/callback?next=${encodeURIComponent(`/${cleanSiteName}`)}`;
      try {
        if (typeof password === "string" && password.length >= 6) {
          const { data: signUpData, error: signUpError } = await supabase.auth.signUp({
            email: email.trim(),
            password,
            options: { emailRedirectTo },
          });
          if (!signUpError && signUpData.user) {
            authUserId = signUpData.user.id;
            authStatus = signUpData.session ? "authenticated" : "signup_confirmation_sent";
          }
        } else {
          const { error: otpError } = await supabase.auth.signInWithOtp({
            email: email.trim(),
            options: { shouldCreateUser: true, emailRedirectTo },
          });
          if (!otpError) {
            authStatus = "magic_link_sent";
          }
        }
      } catch (authErr) {
        console.warn("Non-fatal publish auth notice:", authErr);
      }
    }

    // Preview vs live split: explicit `publish: true` sets live; `publish: false`
    // preserves an existing site's published status.
    const isPublished = publish ? true : existingSite?.is_published ?? false;

    const basePayload = {
      site_name: cleanSiteName,
      template_id: templateId || "default",
      puck_data: finalPuckData,
      is_published: isPublished,
    };

    const extendedPayload = {
      ...basePayload,
      ...(authUserId ? { user_id: authUserId } : {}),
      ...(ownerEmail ? { owner_email: ownerEmail } : {}),
      ...(siteTitle ? { site_title: String(siteTitle).trim() } : {}),
      updated_at: new Date().toISOString(),
    };

    let savedSite: any = null;
    const { data: upsertExtData, error: upsertExtError } = await supabase
      .from("sites")
      .upsert(extendedPayload, { onConflict: "site_name" })
      .select()
      .single();

    if (upsertExtError && isSchemaColumnError(upsertExtError)) {
      const { data: upsertBaseData, error: upsertBaseError } = await supabase
        .from("sites")
        .upsert(basePayload, { onConflict: "site_name" })
        .select()
        .single();

      if (upsertBaseError) {
        console.error("Supabase Base Upsert Error:", upsertBaseError);
        throw upsertBaseError;
      }
      savedSite = upsertBaseData;
    } else if (upsertExtError) {
      console.error("Supabase Upsert Error:", upsertExtError);
      throw upsertExtError;
    } else {
      savedSite = upsertExtData;
    }

    // Clean up temporary unnamed draft row when user claims a custom slug on publish
    if (publish && draftSiteId && draftSiteId !== cleanSiteName && draftSiteId.startsWith("site-")) {
      await supabase
        .from("sites")
        .delete()
        .eq("site_name", draftSiteId)
        .eq("is_published", false);
    }

    // Version history snapshot (skip if byte-identical to last snapshot)
    const { data: lastVersion } = await supabase
      .from("site_versions")
      .select("puck_data")
      .eq("site_name", cleanSiteName)
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle();

    const isSameAsLast =
      lastVersion && JSON.stringify(lastVersion.puck_data) === JSON.stringify(finalPuckData);
    if (!isSameAsLast) {
      const { error: versionError } = await supabase.from("site_versions").insert({
        site_name: cleanSiteName,
        template_id: templateId || "default",
        puck_data: finalPuckData,
      });
      if (versionError) console.error("Version snapshot failed:", versionError);
    }

    return NextResponse.json({
      success: true,
      site: savedSite,
      authStatus,
    });
  } catch (error: any) {
    console.error("Save site error:", error);
    return NextResponse.json({ error: error.message || "Failed to save site" }, { status: 500 });
  }
}
