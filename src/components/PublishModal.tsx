"use client";
import { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { ShieldCheck, Sparkles } from "lucide-react";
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
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [signedInEmail, setSignedInEmail] = useState<string | null>(null);
  const [domainPrefix, setDomainPrefix] = useState("yourdomain.com/");
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    setError(null);
    setSlug(
      initialSiteTitle && siteId.startsWith("site-")
        ? sanitizeSiteSlug(initialSiteTitle) || siteId
        : siteId
    );
    if (typeof window !== "undefined") {
      setDomainPrefix(`${window.location.host}/`);
    }
    const supabase = createClient();
    supabase.auth.getUser().then(({ data }) => {
      const userEmail = data.user?.email ?? null;
      setSignedInEmail(userEmail);
      if (userEmail) setEmail(userEmail);
    });
  }, [isOpen, siteId, initialSiteTitle]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const cleanSlug = sanitizeSiteSlug(slug);
    if (!cleanSlug || cleanSlug.length < 2) {
      setError("Please enter a URL slug with at least 2 letters or numbers.");
      return;
    }

    setIsLoading(true);
    try {
      const errMsg = await onPublish({
        email: email.trim(),
        password: password.trim() || undefined,
        siteName: cleanSlug,
        siteTitle: initialSiteTitle,
      });
      if (errMsg) {
        setError(errMsg);
      }
    } finally {
      setIsLoading(false);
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
                {isPaid
                  ? signedInEmail
                    ? `Publishing under ${signedInEmail}.`
                    : "Your site is already unlocked — publish your updates anytime."
                  : "One-time unlock per site for live publishing and static HTML ZIP export."}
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

              <div>
                <label className="mb-2 block text-sm font-medium text-zinc-300">
                  Email Address
                </label>
                <input
                  type="email"
                  required
                  readOnly={Boolean(signedInEmail)}
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="hello@example.com"
                  className="w-full rounded-xl border border-zinc-800 bg-zinc-950 px-4 py-3 text-sm text-white outline-none transition-all placeholder:text-zinc-700 focus:border-rose-500 focus:ring-1 focus:ring-rose-500 read-only:opacity-75"
                />
              </div>

              {!signedInEmail && (
                <div>
                  <label className="mb-2 block text-sm font-medium text-zinc-300">
                    Password <span className="text-xs text-zinc-500">(optional — or we&apos;ll send a magic link)</span>
                  </label>
                  <input
                    type="password"
                    minLength={6}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Create a password (min 6 chars)"
                    className="w-full rounded-xl border border-zinc-800 bg-zinc-950 px-4 py-3 text-sm text-white outline-none transition-all placeholder:text-zinc-700 focus:border-rose-500 focus:ring-1 focus:ring-rose-500"
                  />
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
                  ? isPaid
                    ? "Publishing..."
                    : "Opening Razorpay..."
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
