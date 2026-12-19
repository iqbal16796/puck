import { NextResponse } from "next/server";
import { createClient } from "@/utils/supabase/server";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { siteId, blockType, name, email, payload } = body;

    if (!blockType) {
      return NextResponse.json({ error: "Missing blockType" }, { status: 400 });
    }

    const cleanSite = typeof siteId === "string" && siteId.trim() ? siteId.trim() : "preview";
    const supabase = await createClient();

    const { error } = await supabase.from("site_submissions").insert({
      site_name: cleanSite,
      block_type: String(blockType),
      name: typeof name === "string" ? name.trim() : null,
      email: typeof email === "string" ? email.trim() : null,
      payload: payload && typeof payload === "object" ? payload : {},
    });

    if (error) {
      // Non-fatal if site_submissions table hasn't been created in Supabase yet
      console.warn("site_submissions insert notice:", error.message);
      return NextResponse.json({ success: true, stored: false });
    }

    return NextResponse.json({ success: true, stored: true });
  } catch (error: any) {
    console.error("Form submission error:", error);
    return NextResponse.json({ error: error.message || "Submission failed" }, { status: 500 });
  }
}

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const siteId = searchParams.get("siteId");
    if (!siteId) {
      return NextResponse.json({ error: "Missing siteId" }, { status: 400 });
    }

    const supabase = await createClient();
    const { data, error } = await supabase
      .from("site_submissions")
      .select("id, block_type, name, email, payload, created_at")
      .eq("site_name", siteId)
      .order("created_at", { ascending: false })
      .limit(100);

    if (error) {
      return NextResponse.json({ success: true, submissions: [], tableMissing: true });
    }

    return NextResponse.json({ success: true, submissions: data ?? [] });
  } catch (error: any) {
    console.error("List submissions error:", error);
    return NextResponse.json({ error: error.message || "Failed to load submissions" }, { status: 500 });
  }
}
