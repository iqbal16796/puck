import { NextResponse } from "next/server";
import { createClient } from "@/utils/supabase/server";

function getSafeRedirectPath(rawNext: string | null): string {
  if (!rawNext) return "/dashboard";
  if (rawNext.startsWith("/") && !rawNext.startsWith("//") && !rawNext.startsWith("/\\")) {
    return rawNext;
  }
  return "/dashboard";
}

function getRequestOrigin(request: Request, fallbackOrigin: string): string {
  const forwardedHost = request.headers.get("x-forwarded-host");
  const isLocalEnv = process.env.NODE_ENV === "development";
  if (!isLocalEnv && forwardedHost) {
    const protocol = request.headers.get("x-forwarded-proto") || "https";
    return `${protocol}://${forwardedHost}`;
  }
  return fallbackOrigin;
}

export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get("code");
  const tokenHash = searchParams.get("token_hash");
  const type = searchParams.get("type") as "signup" | "magiclink" | "recovery" | "email" | null;
  const safeNext = getSafeRedirectPath(searchParams.get("next"));
  const redirectOrigin = getRequestOrigin(request, origin);

  const supabase = await createClient();

  if (code) {
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) {
      const target = type === "recovery" ? "/reset-password" : safeNext;
      return NextResponse.redirect(`${redirectOrigin}${target}`);
    }
  } else if (tokenHash && type) {
    const { error } = await supabase.auth.verifyOtp({
      type,
      token_hash: tokenHash,
    });
    if (!error) {
      const target = type === "recovery" ? "/reset-password" : safeNext;
      return NextResponse.redirect(`${redirectOrigin}${target}`);
    }
  }

  return NextResponse.redirect(`${redirectOrigin}/login?error=auth_callback_failed`);
}
