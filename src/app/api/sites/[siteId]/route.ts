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
    const {
      data: { user },
    } = await supabase.auth.getUser();

    const { data: currentSite, error: fetchErr } = await supabase
      .from("sites")
      .select("site_name, user_id, is_paid")
      .eq("site_name", siteId)
      .maybeSingle();

    if (!fetchErr && !currentSite) {
      return NextResponse.json({ error: "Site not found." }, { status: 404 });
    }

    if (currentSite?.user_id && currentSite.user_id !== user?.id) {
      return NextResponse.json(
        {
          error: user
            ? "You do not have permission to modify this site."
            : "Please sign in to modify this site.",
        },
        { status: user ? 403 : 401 }
      );
    }

    const updates: Record<string, any> = {};
    if (typeof body.is_published === "boolean") {
      if (body.is_published === true) {
        if (!user) {
          return NextResponse.json(
            { error: "Please sign in before publishing this site." },
            { status: 401 }
          );
        }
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
    const {
      data: { user },
    } = await supabase.auth.getUser();

    const { data: currentSite } = await supabase
      .from("sites")
      .select("site_name, user_id")
      .eq("site_name", siteId)
      .maybeSingle();

    if (currentSite?.user_id && currentSite.user_id !== user?.id) {
      return NextResponse.json(
        {
          error: user
            ? "You do not have permission to delete this site."
            : "Please sign in to delete this site.",
        },
        { status: user ? 403 : 401 }
      );
    }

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
