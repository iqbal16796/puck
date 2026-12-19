"use client";

import { useEffect, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import { X, Mail, Lock, Eye, EyeOff, Sparkles, ArrowRight, CheckCircle2 } from "lucide-react";
import { createClient } from "@/utils/supabase/client";
import { toast } from "sonner";

type AuthMode = "signin" | "signup" | "magic";

interface AuthModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialMode?: AuthMode;
  redirectTo?: string;
  onSuccess?: () => void;
  inline?: boolean;
}

export function AuthModal({
  isOpen,
  onClose,
  initialMode = "signin",
  redirectTo = "/dashboard",
  onSuccess,
  inline = false,
}: AuthModalProps) {
  const router = useRouter();
  const [mode, setMode] = useState<AuthMode>(initialMode);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sentMessage, setSentMessage] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    setMode(initialMode);
    setError(null);
    setSentMessage(null);
    setShowPassword(false);
  }, [isOpen, initialMode]);

  const resetMessages = () => {
    setError(null);
    setSentMessage(null);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    resetMessages();
    setLoading(true);

    try {
      const supabase = createClient();
      const callbackUrl = `${window.location.origin}/auth/callback?next=${encodeURIComponent(redirectTo)}`;

      if (mode === "magic") {
        const { error: otpError } = await supabase.auth.signInWithOtp({
          email: email.trim(),
          options: { emailRedirectTo: callbackUrl },
        });
        if (otpError) throw otpError;
        setSentMessage(`We sent a sign-in link to ${email.trim()}. Check your inbox!`);
        toast.success("Magic link sent");
      } else if (mode === "signup") {
        const { data, error: signUpError } = await supabase.auth.signUp({
          email: email.trim(),
          password,
          options: { emailRedirectTo: callbackUrl },
        });
        if (signUpError) throw signUpError;

        if (data.session) {
          toast.success("Account created! Welcome to Puck.");
          onClose();
          if (onSuccess) onSuccess();
          else {
            router.push(redirectTo);
            router.refresh();
          }
        } else {
          setSentMessage(
            `Account created for ${email.trim()}. Check your email to confirm your address before signing in.`
          );
          toast.success("Verification email sent");
        }
      } else {
        const { error: signInError } = await supabase.auth.signInWithPassword({
          email: email.trim(),
          password,
        });
        if (signInError) throw signInError;
        toast.success("Signed in successfully");
        onClose();
        if (onSuccess) onSuccess();
        else {
          router.push(redirectTo);
          router.refresh();
        }
      }
    } catch (err: any) {
      setError(err?.message || "Authentication failed. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const handleForgotPassword = async () => {
    if (!email.trim()) {
      setError("Enter your email address above first to reset your password.");
      return;
    }
    resetMessages();
    setLoading(true);
    try {
      const supabase = createClient();
      const { error: resetError } = await supabase.auth.resetPasswordForEmail(email.trim(), {
        redirectTo: `${window.location.origin}/auth/callback?next=/reset-password`,
      });
      if (resetError) throw resetError;
      setSentMessage(`Password reset link sent to ${email.trim()}.`);
      toast.success("Password reset email sent");
    } catch (err: any) {
      setError(err?.message || "Could not send password reset email.");
    } finally {
      setLoading(false);
    }
  };

  const cardContent = (
    <div className="relative w-full max-w-md overflow-hidden rounded-3xl border border-white/10 bg-zinc-900 p-8 shadow-2xl">
      {!inline && (
        <button
          type="button"
          onClick={onClose}
          aria-label="Close authentication modal"
          className="absolute right-4 top-4 rounded-full p-2 text-zinc-400 transition-colors hover:bg-white/10 hover:text-white"
        >
          <X className="h-5 w-5" />
        </button>
      )}

      <div className="mb-6 text-center">
        <div className="mx-auto mb-3 flex h-11 w-11 items-center justify-center rounded-2xl bg-primary/20 text-primary">
          <Sparkles className="h-5 w-5" />
        </div>
        <h2 className="font-display text-3xl text-white">
          {mode === "signin"
            ? "Welcome back"
            : mode === "signup"
            ? "Create your account"
            : "Passwordless sign in"}
        </h2>
        <p className="mt-1.5 text-sm text-zinc-400">
          {mode === "signup"
            ? "Save, publish, and manage all your sites in one place."
            : "Sign in to access your sites and submissions."}
        </p>
      </div>

      {/* Mode switcher */}
      <div className="mb-6 grid grid-cols-3 gap-1 rounded-xl border border-white/10 bg-zinc-950/60 p-1 text-xs font-medium">
        <button
          type="button"
          onClick={() => {
            setMode("signin");
            resetMessages();
          }}
          className={`rounded-lg py-2 transition-colors ${
            mode === "signin" ? "bg-primary text-primary-foreground" : "text-zinc-400 hover:text-white"
          }`}
        >
          Sign in
        </button>
        <button
          type="button"
          onClick={() => {
            setMode("signup");
            resetMessages();
          }}
          className={`rounded-lg py-2 transition-colors ${
            mode === "signup" ? "bg-primary text-primary-foreground" : "text-zinc-400 hover:text-white"
          }`}
        >
          Sign up
        </button>
        <button
          type="button"
          onClick={() => {
            setMode("magic");
            resetMessages();
          }}
          className={`rounded-lg py-2 transition-colors ${
            mode === "magic" ? "bg-primary text-primary-foreground" : "text-zinc-400 hover:text-white"
          }`}
        >
          Magic link
        </button>
      </div>

      {sentMessage ? (
        <div className="rounded-2xl border border-emerald-500/30 bg-emerald-500/10 p-5 text-center">
          <CheckCircle2 className="mx-auto mb-2 h-8 w-8 text-emerald-400" />
          <p className="text-sm text-emerald-200">{sentMessage}</p>
          <button
            type="button"
            onClick={() => {
              resetMessages();
              if (!inline) onClose();
            }}
            className="mt-4 rounded-xl bg-white/10 px-4 py-2 text-xs font-medium text-white hover:bg-white/20"
          >
            {inline ? "Back to sign in" : "Done"}
          </button>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="mb-1.5 block text-xs font-medium text-zinc-300">Email address</label>
            <div className="relative">
              <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-500" />
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="w-full rounded-xl border border-white/10 bg-zinc-950 py-3 pl-10 pr-4 text-sm text-white outline-none placeholder:text-zinc-600 focus:border-primary focus:ring-1 focus:ring-primary"
              />
            </div>
          </div>

          {mode !== "magic" && (
            <div>
              <div className="mb-1.5 flex items-center justify-between">
                <label className="text-xs font-medium text-zinc-300">Password</label>
                {mode === "signin" && (
                  <button
                    type="button"
                    onClick={handleForgotPassword}
                    className="text-xs text-primary hover:underline"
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
                  minLength={mode === "signup" ? 6 : undefined}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder={mode === "signup" ? "At least 6 characters" : "••••••••"}
                  className="w-full rounded-xl border border-white/10 bg-zinc-950 py-3 pl-10 pr-10 text-sm text-white outline-none placeholder:text-zinc-600 focus:border-primary focus:ring-1 focus:ring-primary"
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
          )}

          {error && (
            <div className="rounded-xl border border-red-500/30 bg-red-500/10 px-3.5 py-2.5 text-xs text-red-300">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-primary py-3 text-sm font-semibold text-primary-foreground shadow-lg transition-transform hover:scale-[1.01] disabled:opacity-60"
          >
            {loading ? (
              "Please wait…"
            ) : (
              <>
                {mode === "signin"
                  ? "Sign in"
                  : mode === "signup"
                  ? "Create account"
                  : "Send magic link"}
                <ArrowRight className="h-4 w-4" />
              </>
            )}
          </button>
        </form>
      )}
    </div>
  );

  if (inline) {
    return isOpen ? cardContent : null;
  }

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-[99999] flex items-center justify-center px-4">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="absolute inset-0 bg-black/75 backdrop-blur-sm"
          />

          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 18 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 18 }}
            transition={{ type: "spring", duration: 0.45 }}
            className="relative w-full max-w-md"
          >
            {cardContent}
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
