import { NextResponse } from "next/server";
import { createClient as createSupabaseAdmin } from "@supabase/supabase-js";
import { createClient } from "@/utils/supabase/server";
import { sanitizeSiteSlug } from "@/lib/slugs";
import {
  getRazorpayConfig,
  verifyRazorpayWebhookSignature,
} from "@/lib/razorpay";

export async function POST(request: Request) {
  try {
    const rawBody = await request.text();
    const signature = request.headers.get("x-razorpay-signature") || "";
    const { webhookSecret } = getRazorpayConfig();

    if (!webhookSecret) {
      return NextResponse.json(
        { error: "RAZORPAY_WEBHOOK_SECRET is not configured." },
        { status: 501 }
      );
    }

    if (!verifyRazorpayWebhookSignature({ rawBody, signature, secret: webhookSecret })) {
      return NextResponse.json({ error: "Invalid webhook signature." }, { status: 400 });
    }

    const event = JSON.parse(rawBody);
    const eventType = event?.event as string | undefined;

    if (eventType !== "payment.captured" && eventType !== "order.paid") {
      return NextResponse.json({ received: true, ignored: eventType });
    }

    const paymentEntity = event?.payload?.payment?.entity;
    const orderEntity = event?.payload?.order?.entity;

    const orderId = paymentEntity?.order_id || orderEntity?.id;
    const paymentId = paymentEntity?.id || null;
    const amount = paymentEntity?.amount ?? orderEntity?.amount ?? 0;
    const currency = paymentEntity?.currency || orderEntity?.currency || "INR";

    const notes = paymentEntity?.notes || orderEntity?.notes || {};
    const targetSlug = sanitizeSiteSlug(String(notes.slug || notes.siteId || ""));
    const draftSiteId = sanitizeSiteSlug(String(notes.siteId || ""));
    const notesUserId = typeof notes.userId === "string" && notes.userId ? notes.userId : null;
    const notesEmail = typeof notes.email === "string" && notes.email ? notes.email : null;

    if (!orderId || !targetSlug) {
      return NextResponse.json({ received: true, skipped: "Missing orderId or site slug in notes" });
    }

    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
    const db =
      supabaseUrl && serviceKey
        ? createSupabaseAdmin(supabaseUrl, serviceKey)
        : await createClient();

    // Preserve user_id from notes or existing site_payments row for mobile UPI recoveries
    const { data: existingPayment } = await db
      .from("site_payments")
      .select("user_id")
      .eq("razorpay_order_id", String(orderId))
      .maybeSingle();

    const userId = notesUserId || existingPayment?.user_id || null;

    await db.from("site_payments").upsert(
      {
        site_id: targetSlug,
        user_id: userId,
        razorpay_order_id: String(orderId),
        razorpay_payment_id: paymentId ? String(paymentId) : null,
        amount: Number(amount),
        currency: String(currency),
        status: "paid",
      },
      { onConflict: "razorpay_order_id" }
    );

    const nowIso = new Date().toISOString();
    const { data: existingTarget } = await db
      .from("sites")
      .select("site_name, user_id")
      .eq("site_name", targetSlug)
      .maybeSingle();

    if (existingTarget) {
      await db
        .from("sites")
        .update({
          is_paid: true,
          is_published: true,
          payment_id: paymentId ? String(paymentId) : null,
          paid_at: nowIso,
          ...(!existingTarget.user_id && userId ? { user_id: userId } : {}),
          ...(notesEmail ? { owner_email: notesEmail } : {}),
          updated_at: nowIso,
        })
        .eq("site_name", targetSlug);
    } else if (draftSiteId && draftSiteId !== targetSlug) {
      // If user closed browser before /verify ran, promote their draft row
      await db
        .from("sites")
        .update({
          site_name: targetSlug,
          is_paid: true,
          is_published: true,
          payment_id: paymentId ? String(paymentId) : null,
          paid_at: nowIso,
          ...(userId ? { user_id: userId } : {}),
          ...(notesEmail ? { owner_email: notesEmail } : {}),
          updated_at: nowIso,
        })
        .eq("site_name", draftSiteId);
    }

    return NextResponse.json({ received: true, unlocked: targetSlug });
  } catch (err: any) {
    console.error("Razorpay webhook error:", err);
    return NextResponse.json({ error: err?.message || "Webhook handler failed" }, { status: 500 });
  }
}
