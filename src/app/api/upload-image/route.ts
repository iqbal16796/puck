import { NextResponse } from "next/server";
import { createClient as createSupabaseAdmin } from "@supabase/supabase-js";
import { createClient } from "@/utils/supabase/server";

const BUCKET = "site-images";

export async function POST(request: Request) {
  try {
    const formData = await request.formData();
    const file = formData.get("file") as File | null;

    if (!file) {
      return NextResponse.json({ error: "No file provided" }, { status: 400 });
    }

    if (!file.type.startsWith("image/")) {
      return NextResponse.json({ error: "Only image files are allowed" }, { status: 400 });
    }

    if (file.size > 5 * 1024 * 1024) {
      return NextResponse.json({ error: "File exceeds 5 MB limit" }, { status: 400 });
    }

    const arrayBuffer = await file.arrayBuffer();
    const buffer = new Uint8Array(arrayBuffer);

    const ext = file.name.split(".").pop() ?? "jpg";
    const fileName = `${Date.now()}-${Math.random().toString(36).slice(2)}.${ext}`;
    const path = `uploads/${fileName}`;

    // Prefer service-role client if available so bucket auto-creation & uploads always succeed
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
    const storageClient =
      supabaseUrl && serviceKey
        ? createSupabaseAdmin(supabaseUrl, serviceKey)
        : await createClient();

    let { error: uploadError } = await storageClient.storage
      .from(BUCKET)
      .upload(path, buffer, {
        contentType: file.type,
        upsert: false,
      });

    // Auto-create public bucket when service key is configured
    if (
      uploadError &&
      serviceKey &&
      (uploadError.message.includes("Bucket not found") || uploadError.message.toLowerCase().includes("bucket"))
    ) {
      await storageClient.storage.createBucket(BUCKET, { public: true });
      const retry = await storageClient.storage
        .from(BUCKET)
        .upload(path, buffer, { contentType: file.type, upsert: false });
      uploadError = retry.error;
    }

    if (uploadError) {
      // Graceful fallback for testing or unconfigured buckets on images <= 2 MB
      if (file.size <= 2 * 1024 * 1024) {
        const base64 = Buffer.from(arrayBuffer).toString("base64");
        return NextResponse.json({
          url: `data:${file.type};base64,${base64}`,
          fallback: "inline-data-url",
        });
      }

      if (uploadError.message.includes("Bucket not found") || uploadError.message.toLowerCase().includes("bucket")) {
        return NextResponse.json(
          {
            error: `Storage bucket "${BUCKET}" not found. Create a public bucket named "${BUCKET}" in Supabase Storage (or upload an image under 2 MB).`,
          },
          { status: 500 }
        );
      }
      throw uploadError;
    }

    const { data } = storageClient.storage.from(BUCKET).getPublicUrl(path);
    return NextResponse.json({ url: data.publicUrl });
  } catch (err: any) {
    console.error("Image upload error:", err);
    return NextResponse.json({ error: err.message ?? "Upload failed" }, { status: 500 });
  }
}
