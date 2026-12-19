"use client";
import { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { ShieldCheck, Sparkles, Lock, Mail, Eye, EyeOff } from "lucide-react";
import { createClient } from "@/utils/supabase/client";
import { sanitizeSiteSlug } from "@/lib/slugs";

interface PublishModalProps {
  isOpen: boolean;
  onClose: () => void;
  siteId: string;
  initialSiteTitle?: string;
  isPaid?: boolean;
  unlockAmountInr?: number;
  mode?: "publish" | "export";
  onPublish: (data: {
    email: string;
    password?: string;
    siteName: string;
    siteTitle?: string;
  }) => Promise<string | null>;
}

export function PublishModal({
  isOpen,
  onClose,
  siteId,
  initialSiteTitle,
  isPaid = false,
  unlockAmountInr = 499,
  mode = "publish",
  onPublish,
}: PublishModalProps) {
  const suggestedSlug =
    initialSiteTitle && siteId.startsWith("site-")
      ? sanitizeSiteSlug(initialSiteTitle) || siteId
      : siteId;

  const [slug, setSlug] = useState(suggestedSlug);
  const [authMode, setAuthMode] = useState<"signup" | "signin">("signup");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [signedInEmail, setSignedInEmail] = useState<string | null>(null);
  const [domainPrefix, setDomainPrefix] = useState("yourdomain.com/");
  const [isLoading, setIsLoading] = useState(false);
  const [loadingLabel, setLoadingLabel] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const pendingSlugKey = `puck_pending_slug_${siteId}`;

  useEffect(() => {
    if (!isOpen) return;
    setError(null);
    setNotice(null);
    setLoadingLabel(null);
    setShowPassword(false);

    let restoredSlug: string | null = null;
    if (typeof window !== "undefined") {
      setDomainPrefix(`${window.location.host}/`);
      try {
        restoredSlug = window.sessionStorage.getItem(pendingSlugKey);
      } catch {
        // Ignore storage access errors
      }
    }

    setSlug(
      restoredSlug ||
        (initialSiteTitle && siteId.startsWith("site-")
          ? sanitizeSiteSlug(initialSiteTitle) || siteId
          : siteId)
    );

    const supabase = createClient();
    supabase.auth.getUser().then(({ data }) => {
      const userEmail = data.user?.email ?? null;
      setSignedInEmail(userEmail);
      if (userEmail) setEmail(userEmail);
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      const userEmail = session?.user?.email ?? null;
      setSignedInEmail(userEmail);
      if (userEmail) {
        setEmail(userEmail);
        setNotice(null);
        setError(null);
      }
    });

    return () => subscription.unsubscribe();
  }, [isOpen, siteId, initialSiteTitle, pendingSlugKey]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setNotice(null);

    const cleanSlug = sanitizeSiteSlug(slug);
    if (!cleanSlug || cleanSlug.length < 2) {
      setError("Please enter a URL slug with at least 2 letters or numbers.");
      return;
    }

    const cleanEmail = email.trim();
    if (!cleanEmail) {
      setError("Please enter your email address.");
      return;
    }

    setIsLoading(true);
    try {
      const supabase = createClient();
      let {
        data: { session },
      } = await supabase.auth.getSession();

      // Ensure user has an active Supabase session before proceeding to payment/publish
      if (!session?.user?.id) {
        if (authMode === "signup" && password.length < 6) {
          setError("Password must be at least 6 characters.");
          return;
        }
        if (authMode === "signin" && !password) {
          setError("Please enter your password.");
          return;
        }

        if (authMode === "signup") {
          setLoadingLabel("Creating account...");
          const { data: signUpData, error: signUpError } = await supabase.auth.signUp({
            email: cleanEmail,
            password,
            options: {
              emailRedirectTo: `${window.location.origin}/auth/callback?next=${encodeURIComponent(
                `/editor/${siteId}`
              )}`,
            },
          });

          if (signUpError) {
            const msg = signUpError.message.toLowerCase();
            if (
              msg.includes("already registered") ||
              msg.includes("already exists") ||
              signUpError.status === 422
            ) {
              setAuthMode("signin");
              setError(
                "An account with this email already exists. Enter your password to sign in and continue."
              );
              return;
            }
            setError(signUpError.message || "Could not create account.");
            return;
          }

          session = signUpData.session;
          if (!session?.user?.id) {
            try {
              window.sessionStorage.setItem(pendingSlugKey, cleanSlug);
            } catch {
              // Ignore storage access errors
            }
            setAuthMode("signin");
            setNotice(
              `Verification email sent to ${cleanEmail}. Confirm your email—we'll sign you in here automatically once verified.`
            );
            return;
          }
        } else {
          setLoadingLabel("Signing in...");
          const { data: signInData, error: signInError } =
            await supabase.auth.signInWithPassword({
              email: cleanEmail,
              password,
            });

          if (signInError) {
            setError(signInError.message || "Invalid email or password.");
            return;
          }
          session = signInData.session;
        }

        if (!session?.user?.id) {
          setError("Please sign in to continue.");
          return;
        }

        setSignedInEmail(session.user.email ?? cleanEmail);
      }

      try {
        window.sessionStorage.removeItem(pendingSlugKey);
      } catch {
        // Ignore storage access errors
      }

      setLoadingLabel(isPaid ? "Publishing..." : "Opening Razorpay...");
      const errMsg = await onPublish({
        email: session?.user?.email ?? cleanEmail,
        siteName: cleanSlug,
        siteTitle: initialSiteTitle,
      });
      if (errMsg) {
        setError(errMsg);
      }
    } finally {
      setIsLoading(false);
      setLoadingLabel(null);
    }
  };

  const handleForgotPassword = async () => {
    const cleanEmail = email.trim();
    if (!cleanEmail) {
      setError("Enter your email address above first to reset your password.");
      return;
    }
    setError(null);
    setNotice(null);
    setIsLoading(true);
    setLoadingLabel("Sending reset link...");
    try {
      const supabase = createClient();
      const { error: resetError } = await supabase.auth.resetPasswordForEmail(cleanEmail, {
        redirectTo: `${window.location.origin}/auth/callback?next=/reset-password`,
      });
      if (resetError) throw resetError;
      setNotice(`Password reset link sent to ${cleanEmail}. Open it to set a new password.`);
    } catch (err: any) {
      setError(err?.message || "Could not send password reset email.");
    } finally {
      setIsLoading(false);
      setLoadingLabel(null);
    }
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-[99999] flex items-center justify-center px-4">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="absolute inset-0 bg-zinc-950/80 backdrop-blur-sm"
          />

          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 20 }}
            transition={{ type: "spring", duration: 0.5 }}
            className="relative w-full max-w-md rounded-3xl border border-zinc-800 bg-zinc-900 p-8 shadow-2xl"
          >
            <div className="mb-6 text-center">
              <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-rose-500/20 text-rose-500">
                <Sparkles className="h-6 w-6" />
              </div>
              <h2 className="font-serif text-2xl font-bold tracking-tight text-white">
                {mode === "export"
                  ? "Unlock Static Export"
                  : isPaid
                  ? "Update live site"
                  : "Unlock & Publish Site"}
              </h2>
              <p className="mt-2 text-sm text-zinc-400">
                {signedInEmail
                  ? isPaid
                    ? `Publishing under ${signedInEmail}.`
                    : `Signed in as ${signedInEmail}. One-time unlock for live site & ZIP export.`
                  : "Create an account or sign in to link this site before checkout."}
              </p>
            </div>

            {!isPaid && (
              <div className="mb-5 rounded-2xl border border-rose-500/30 bg-rose-500/10 p-4 text-left">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold uppercase tracking-wider text-rose-300">
                    One-time site unlock
                  </span>
                  <span className="text-xl font-bold text-white">₹{unlockAmountInr}</span>
                </div>
                <p className="mt-1 flex items-center gap-1.5 text-xs text-zinc-300">
                  <ShieldCheck className="h-3.5 w-3.5 text-emerald-400" />
                  Pay securely via UPI, QR, Cards, or Netbanking (Razorpay)
                </p>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="mb-2 block text-sm font-medium text-zinc-300">
                  Live Website URL
                </label>
                <div className="flex items-center overflow-hidden rounded-xl border border-zinc-800 bg-zinc-950 focus-within:border-rose-500 focus-within:ring-1 focus-within:ring-rose-500">
                  <span className="max-w-[48%] truncate pl-4 pr-1 text-sm text-zinc-500">
                    {domainPrefix}
                  </span>
                  <input
                    type="text"
                    required
                    value={slug}
                    onChange={(e) => setSlug(e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, "-"))}
                    placeholder="my-awesome-site"
                    className="w-full border-none bg-transparent py-3 pr-4 text-sm text-white outline-none placeholder:text-zinc-600"
                  />
                </div>
              </div>

              {!signedInEmail ? (
                <>
                  <div className="grid grid-cols-2 gap-1 rounded-xl border border-zinc-800 bg-zinc-950 p-1 text-xs font-medium">
                    <button
                      type="button"
                      onClick={() => {
                        setAuthMode("signup");
                        setError(null);
                        setNotice(null);
                      }}
                      className={`rounded-lg py-2 transition-colors ${
                        authMode === "signup"
                          ? "bg-rose-600 text-white"
                          : "text-zinc-400 hover:text-white"
                      }`}
                    >
                      Create account
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setAuthMode("signin");
                        setError(null);
                        setNotice(null);
                      }}
                      className={`rounded-lg py-2 transition-colors ${
                        authMode === "signin"
                          ? "bg-rose-600 text-white"
                          : "text-zinc-400 hover:text-white"
                      }`}
                    >
                      Sign in
                    </button>
                  </div>

                  <div>
                    <label className="mb-1.5 block text-sm font-medium text-zinc-300">
                      Email Address
                    </label>
                    <div className="relative">
                      <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-500" />
                      <input
                        type="email"
                        required
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="hello@example.com"
                        className="w-full rounded-xl border border-zinc-800 bg-zinc-950 py-3 pl-10 pr-4 text-sm text-white outline-none transition-all placeholder:text-zinc-700 focus:border-rose-500 focus:ring-1 focus:ring-rose-500"
                      />
                    </div>
                  </div>

                  <div>
                    <div className="mb-1.5 flex items-center justify-between">
                      <label className="text-sm font-medium text-zinc-300">
                        Password
                      </label>
                      {authMode === "signin" && (
                        <button
                          type="button"
                          onClick={handleForgotPassword}
                          className="text-xs text-rose-400 hover:underline"
                        >
                          Forgot password?
                        </button>
                      )}
                    </div>
                    <div className="relative">
                      <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-500" />
                      <input
                        type={showPassword ? "text" : "password"}
                        required
                        minLength={authMode === "signup" ? 6 : undefined}
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder={
                          authMode === "signup"
                            ? "Create a password (min 6 chars)"
                            : "Enter your password"
                        }
                        className="w-full rounded-xl border border-zinc-800 bg-zinc-950 py-3 pl-10 pr-10 text-sm text-white outline-none transition-all placeholder:text-zinc-700 focus:border-rose-500 focus:ring-1 focus:ring-rose-500"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword((v) => !v)}
                        aria-label={showPassword ? "Hide password" : "Show password"}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-500 hover:text-zinc-300"
                      >
                        {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                      </button>
                    </div>
                  </div>
                </>
              ) : (
                <div>
                  <label className="mb-2 block text-sm font-medium text-zinc-300">
                    Account Email
                  </label>
                  <input
                    type="email"
                    readOnly
                    value={signedInEmail}
                    className="w-full rounded-xl border border-zinc-800 bg-zinc-950 px-4 py-3 text-sm text-zinc-300 opacity-80 outline-none"
                  />
                </div>
              )}

              {notice && (
                <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-3.5 py-2.5 text-xs text-emerald-300">
                  {notice}
                </div>
              )}

              {error && (
                <div className="rounded-xl border border-red-500/30 bg-red-500/10 px-3.5 py-2.5 text-xs text-red-300">
                  {error}
                </div>
              )}

              <button
                type="submit"
                disabled={isLoading}
                className="mt-2 w-full rounded-xl bg-gradient-to-r from-rose-600 to-rose-500 py-3.5 text-sm font-semibold text-white shadow-lg shadow-rose-900/50 transition-all hover:scale-[1.02] hover:from-rose-500 hover:to-rose-400 active:scale-[0.98] disabled:opacity-70 disabled:hover:scale-100"
              >
                {isLoading
                  ? loadingLabel || (isPaid ? "Publishing..." : "Opening Razorpay...")
                  : isPaid
                  ? mode === "export"
                    ? "Export ZIP"
                    : "Publish Site"
                  : mode === "export"
                  ? `Pay ₹${unlockAmountInr} & Export ZIP`
                  : `Pay ₹${unlockAmountInr} & Publish Site`}
              </button>
            </form>

            <button
              type="button"
              onClick={onClose}
              aria-label="Close publish modal"
              className="absolute right-4 top-4 text-zinc-500 transition-colors hover:text-white"
            >
              <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
