import { NextResponse } from "next/server";
import { createClient } from "@/utils/supabase/server";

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

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const idsParam = searchParams.get("ids");
    const knownIds = idsParam
      ? idsParam
          .split(",")
          .map((s) => s.trim())
          .filter(Boolean)
          .slice(0, 50)
      : [];

    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user && knownIds.length === 0) {
      return NextResponse.json({ success: true, sites: [], user: null });
    }

    // Try querying with ownership columns first
    let query = supabase
      .from("sites")
      .select("site_name, template_id, is_published, is_paid, site_title, owner_email, user_id, created_at, updated_at");

    if (user) {
      const filters = [`user_id.eq.${user.id}`];
      if (user.email) filters.push(`owner_email.eq.${user.email}`);
      if (knownIds.length > 0) filters.push(`site_name.in.(${knownIds.join(",")})`);
      query = query.or(filters.join(","));
    } else {
      query = query.in("site_name", knownIds);
    }

    const { data, error } = await query.order("updated_at", { ascending: false });

    if (error && isSchemaColumnError(error)) {
      // Fallback for un-migrated sites table without user_id/owner_email/site_title
      if (knownIds.length === 0) {
        return NextResponse.json({ success: true, sites: [], user: user ? { id: user.id, email: user.email } : null, needsMigration: true });
      }
      const { data: fallbackData, error: fallbackError } = await supabase
        .from("sites")
        .select("site_name, template_id, is_published")
        .in("site_name", knownIds);

      if (fallbackError) throw fallbackError;
      return NextResponse.json({
        success: true,
        sites: fallbackData ?? [],
        user: user ? { id: user.id, email: user.email } : null,
        needsMigration: true,
      });
    }

    if (error) throw error;

    return NextResponse.json({
      success: true,
      sites: data ?? [],
      user: user ? { id: user.id, email: user.email } : null,
    });
  } catch (error: any) {
    console.error("List sites error:", error);
    return NextResponse.json({ error: error.message || "Failed to list sites" }, { status: 500 });
  }
}
