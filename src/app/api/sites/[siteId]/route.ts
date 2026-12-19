import { NextResponse } from "next/server";
import { createClient } from "@/utils/supabase/server";
import { RESERVED_SLUGS, sanitizeSiteSlug } from "@/lib/slugs";

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ siteId: string }> }
) {
  try {
    const { siteId } = await params;
    const body = await request.json();
    const supabase = await createClient();

    const updates: Record<string, any> = {};
    if (typeof body.is_published === "boolean") {
      if (body.is_published === true) {
        const { data: currentSite, error: fetchErr } = await supabase
          .from("sites")
          .select("is_paid")
          .eq("site_name", siteId)
          .maybeSingle();

        if (!fetchErr && !currentSite?.is_paid) {
          return NextResponse.json(
            {
              error: "Payment required before publishing this site.",
              code: "PAYMENT_REQUIRED",
            },
            { status: 402 }
          );
        }
      }
      updates.is_published = body.is_published;
    }
    if (typeof body.site_title === "string") {
      updates.site_title = body.site_title.trim();
    }
    if (typeof body.newSiteName === "string" && body.newSiteName.trim()) {
      const clean = sanitizeSiteSlug(body.newSiteName);
      if (!clean || clean.length < 2 || RESERVED_SLUGS.has(clean)) {
        return NextResponse.json({ error: "Invalid or reserved URL slug." }, { status: 400 });
      }
      updates.site_name = clean;
    }

    if (Object.keys(updates).length === 0) {
      return NextResponse.json({ error: "No valid fields to update" }, { status: 400 });
    }

    const { data, error } = await supabase
      .from("sites")
      .update(updates)
      .eq("site_name", siteId)
      .select()
      .single();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }

    return NextResponse.json({ success: true, site: data });
  } catch (error: any) {
    console.error("Update site error:", error);
    return NextResponse.json({ error: error.message || "Update failed" }, { status: 500 });
  }
}

export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ siteId: string }> }
) {
  try {
    const { siteId } = await params;
    const supabase = await createClient();

    const { error } = await supabase.from("sites").delete().eq("site_name", siteId);

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }

    return NextResponse.json({ success: true });
  } catch (error: any) {
    console.error("Delete site error:", error);
    return NextResponse.json({ error: error.message || "Delete failed" }, { status: 500 });
  }
}
