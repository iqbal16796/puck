"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Layers, ArrowLeft } from "lucide-react";
import { createClient } from "@/utils/supabase/client";
import { AuthModal } from "@/components/AuthModal";

function LoginContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const rawNext = searchParams.get("next");
  const next = rawNext && rawNext.startsWith("/") && !rawNext.startsWith("//") ? rawNext : "/dashboard";
  const initialMode = searchParams.get("mode") === "signup" ? "signup" : "signin";
  const authError = searchParams.get("error");
  const [checking, setChecking] = useState(true);

  useEffect(() => {
    const supabase = createClient();
    supabase.auth.getUser().then(({ data }) => {
      if (data.user) {
        router.replace(next);
      } else {
        setChecking(false);
      }
    });
  }, [next, router]);

  return (
    <div className="relative flex min-h-screen flex-col items-center justify-center bg-zinc-950 px-6 py-12 text-white">
      <div className="mb-6 flex items-center gap-3">
        <Link href="/" className="flex items-center gap-2 text-sm text-zinc-400 hover:text-white">
          <ArrowLeft className="h-4 w-4" />
          Back to home
        </Link>
      </div>

      <div className="mb-6 flex items-center gap-2">
        <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary text-primary-foreground">
          <Layers className="h-5 w-5" />
        </div>
        <span className="font-display text-2xl">Puck</span>
      </div>

      {authError && (
        <p className="mb-5 w-full max-w-md rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-center text-sm text-red-300">
          Your sign-in link expired or was invalid. Please try again.
        </p>
      )}

      {!checking && (
        <AuthModal
          isOpen={true}
          inline
          onClose={() => router.push("/")}
          initialMode={initialMode}
          redirectTo={next}
        />
      )}
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-zinc-950" />}>
      <LoginContent />
    </Suspense>
  );
}
