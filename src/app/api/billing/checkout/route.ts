import { NextResponse } from "next/server";
import { createClient } from "@/utils/supabase/server";
import { RESERVED_SLUGS, sanitizeSiteSlug } from "@/lib/slugs";
import {
  createRazorpayOrder,
  getRazorpayConfig,
  UNLOCK_AMOUNT_PAISE,
} from "@/lib/razorpay";

export async function POST(request: Request) {
  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json(
        { error: "Please sign in or create an account before continuing to payment." },
        { status: 401 }
      );
    }

    const body = await request.json();
    const rawSiteId = String(body.siteId || "");
    const rawSlug = String(body.slug || body.siteName || rawSiteId);
    const email = typeof body.email === "string" ? body.email.trim() : "";

    const cleanSlug = sanitizeSiteSlug(rawSlug);
    const cleanDraftId = sanitizeSiteSlug(rawSiteId) || cleanSlug;

    if (!cleanSlug || cleanSlug.length < 2) {
      return NextResponse.json(
        { error: "Site URL must contain at least 2 letters or numbers." },
        { status: 400 }
      );
    }

    if (RESERVED_SLUGS.has(cleanSlug)) {
      return NextResponse.json(
        { error: `"${cleanSlug}" is a reserved path. Please choose a different URL.` },
        { status: 400 }
      );
    }

    const { keyId, keySecret } = getRazorpayConfig();
    if (!keyId || !keySecret) {
      return NextResponse.json(
        {
          error:
            "Razorpay is not configured. Add NEXT_PUBLIC_RAZORPAY_KEY_ID, RAZORPAY_KEY_ID, and RAZORPAY_KEY_SECRET.",
        },
        { status: 501 }
      );
    }

    // Prevent paying for a slug already owned by another signed-in user
    const { data: existing } = await supabase
      .from("sites")
      .select("site_name, user_id, is_published, is_paid")
      .eq("site_name", cleanSlug)
      .maybeSingle();

    if (existing?.user_id && existing.user_id !== user.id) {
      return NextResponse.json(
        { error: `The URL "/${cleanSlug}" is already claimed by another user.` },
        { status: 409 }
      );
    }

    if (
      cleanDraftId !== cleanSlug &&
      existing?.is_published &&
      (!existing.user_id || existing.user_id !== user.id)
    ) {
      return NextResponse.json(
        { error: `The URL "/${cleanSlug}" is already taken. Please pick another URL.` },
        { status: 409 }
      );
    }

    // Ensure the current draft/site row carries ownership before opening Razorpay
    await supabase
      .from("sites")
      .update({
        user_id: user.id,
        ...(user.email ? { owner_email: user.email } : {}),
        updated_at: new Date().toISOString(),
      })
      .eq("site_name", cleanDraftId)
      .is("user_id", null);

    const order = await createRazorpayOrder({
      amount: UNLOCK_AMOUNT_PAISE,
      currency: "INR",
      receipt: `site_${cleanSlug}_${Date.now()}`,
      notes: {
        siteId: cleanDraftId,
        slug: cleanSlug,
        email: email || user.email || "",
        userId: user.id,
      },
    });

    // Record initial payment attempt with authenticated user_id
    const { error: paymentInsertErr } = await supabase.from("site_payments").insert({
      site_id: cleanSlug,
      user_id: user.id,
      razorpay_order_id: order.id,
      amount: order.amount,
      currency: order.currency,
      status: "created",
    });

    if (paymentInsertErr) {
      console.warn("site_payments insert notice:", paymentInsertErr.message);
    }

    return NextResponse.json({
      success: true,
      orderId: order.id,
      amount: order.amount,
      currency: order.currency,
      keyId,
      siteId: cleanDraftId,
      slug: cleanSlug,
    });
  } catch (err: any) {
    console.error("Razorpay checkout error:", err);
    return NextResponse.json(
      { error: err?.message || "Failed to initialize Razorpay checkout." },
      { status: 500 }
    );
  }
}
