import { NextResponse } from "next/server";
import { createClient } from "@/utils/supabase/server";
import { RESERVED_SLUGS, sanitizeSiteSlug } from "@/lib/slugs";
import {
  getRazorpayConfig,
  UNLOCK_AMOUNT_PAISE,
  verifyRazorpayPaymentSignature,
} from "@/lib/razorpay";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const {
      razorpay_order_id,
      razorpay_payment_id,
      razorpay_signature,
      siteId,
      slug,
      email,
      puckData,
      templateId,
      siteTitle,
      publish = true,
    } = body;

    if (!razorpay_order_id || !razorpay_payment_id || !razorpay_signature) {
      return NextResponse.json({ error: "Missing Razorpay payment verification fields." }, { status: 400 });
    }

    const { keySecret } = getRazorpayConfig();
    const isValid = verifyRazorpayPaymentSignature({
      orderId: String(razorpay_order_id),
      paymentId: String(razorpay_payment_id),
      signature: String(razorpay_signature),
      secret: keySecret,
    });

    if (!isValid) {
      return NextResponse.json({ error: "Invalid payment signature." }, { status: 400 });
    }

    const cleanSlug = sanitizeSiteSlug(String(slug || siteId || ""));
    const draftSiteId = siteId ? sanitizeSiteSlug(String(siteId)) : null;

    if (!cleanSlug || cleanSlug.length < 2 || RESERVED_SLUGS.has(cleanSlug)) {
      return NextResponse.json({ error: "Invalid site URL slug." }, { status: 400 });
    }

    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    // Preserve user_id from active session or from the pre-payment site_payments row
    const { data: existingPayment } = await supabase
      .from("site_payments")
      .select("user_id")
      .eq("razorpay_order_id", String(razorpay_order_id))
      .maybeSingle();

    const authUserId = user?.id ?? existingPayment?.user_id ?? null;
    const ownerEmail = (typeof email === "string" && email.trim()) || user?.email || null;

    // Record paid status in site_payments
    const { error: paymentErr } = await supabase.from("site_payments").upsert(
      {
        site_id: cleanSlug,
        user_id: authUserId,
        razorpay_order_id: String(razorpay_order_id),
        razorpay_payment_id: String(razorpay_payment_id),
        amount: UNLOCK_AMOUNT_PAISE,
        currency: "INR",
        status: "paid",
      },
      { onConflict: "razorpay_order_id" }
    );
    if (paymentErr) console.warn("site_payments upsert notice:", paymentErr.message);

    // Mark site as paid and optionally publish
    const nowIso = new Date().toISOString();
    const { data: existing } = await supabase
      .from("sites")
      .select("puck_data, template_id, is_published, user_id")
      .eq("site_name", cleanSlug)
      .maybeSingle();

    const finalPuckData = puckData || existing?.puck_data || {};
    const finalTemplateId = templateId || existing?.template_id || "salon";
    const finalPublished = publish ? true : Boolean(existing?.is_published);
    const resolvedUserId = existing?.user_id ?? authUserId;

    const { data: savedSite, error: upsertErr } = await supabase
      .from("sites")
      .upsert(
        {
          site_name: cleanSlug,
          template_id: finalTemplateId,
          puck_data: finalPuckData,
          is_published: finalPublished,
          is_paid: true,
          payment_id: String(razorpay_payment_id),
          paid_at: nowIso,
          ...(resolvedUserId ? { user_id: resolvedUserId } : {}),
          ...(ownerEmail ? { owner_email: ownerEmail } : {}),
          ...(siteTitle ? { site_title: String(siteTitle).trim() } : {}),
          updated_at: nowIso,
        },
        { onConflict: "site_name" }
      )
      .select()
      .single();

    if (upsertErr) {
      throw upsertErr;
    }

    // Clean up temporary unnamed draft row when a custom slug is claimed
    if (draftSiteId && draftSiteId !== cleanSlug && draftSiteId.startsWith("site-")) {
      await supabase
        .from("sites")
        .delete()
        .eq("site_name", draftSiteId)
        .eq("is_published", false);
    }

    // Write version snapshot
    if (puckData) {
      const { error: versionError } = await supabase.from("site_versions").insert({
        site_name: cleanSlug,
        template_id: finalTemplateId,
        puck_data: finalPuckData,
      });
      if (versionError) console.warn("Version snapshot notice:", versionError.message);
    }

    return NextResponse.json({
      success: true,
      site: savedSite,
      authStatus: resolvedUserId ? "authenticated" : "skipped",
    });
  } catch (err: any) {
    console.error("Razorpay verify error:", err);
    return NextResponse.json(
      { error: err?.message || "Payment verification failed." },
      { status: 500 }
    );
  }
}
