"use client";

import { useState, type FormEvent } from "react";
import { X, CheckCircle2, MessageCircle } from "lucide-react";
import { toast } from "sonner";
import { submitSiteForm } from "@/lib/submitSiteForm";
import { cleanWhatsAppDigits, useSiteOrder } from "@/components/SiteOrderProvider";

interface QuickInquiryModalProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  submitLabel?: string;
  blockType: string;
  contextInfo?: string;
}

export function QuickInquiryModal({
  isOpen,
  onClose,
  title,
  subtitle = "Leave your details and we will follow up shortly.",
  submitLabel = "Confirm Request",
  blockType,
  contextInfo,
}: QuickInquiryModalProps) {
  const orderCtx = useSiteOrder();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [notes, setNotes] = useState(contextInfo ? `Selected: ${contextInfo}` : "");
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [lastWaUrl, setLastWaUrl] = useState<string | null>(null);

  if (!isOpen) return null;

  const hasWhatsApp = Boolean(cleanWhatsAppDigits(orderCtx?.whatsappNumber));

  const buildMessage = () => {
    return [
      `Hello! New request (${title}):`,
      ...(contextInfo ? [`Selection: ${contextInfo}`] : []),
      ...(name.trim() ? [`Name: ${name.trim()}`] : []),
      ...(email.trim() ? [`Email/Contact: ${email.trim()}`] : []),
      ...(notes.trim() ? [`Details: ${notes.trim()}`] : []),
    ].join("\n");
  };

  const performSubmit = async (sendToWhatsApp: boolean) => {
    setSubmitting(true);
    try {
      await submitSiteForm({
        blockType,
        name,
        email,
        payload: {
          context: contextInfo,
          notes,
          sentViaWhatsApp: sendToWhatsApp,
        },
      });
      const waUrl = sendToWhatsApp && orderCtx ? orderCtx.buildWhatsAppUrl(buildMessage()) : null;
      setLastWaUrl(waUrl);
      if (waUrl) {
        window.open(waUrl, "_blank", "noopener,noreferrer");
      }
      setSubmitted(true);
      toast.success("Request submitted!", {
        description: waUrl
          ? "Saved & opened WhatsApp with your details."
          : `Thanks ${name || "there"} — we've received your request.`,
      });
    } catch {
      toast.error("Something went wrong. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    await performSubmit(hasWhatsApp);
  };

  const handleClose = () => {
    setSubmitted(false);
    setLastWaUrl(null);
    setName("");
    setEmail("");
    setNotes(contextInfo ? `Selected: ${contextInfo}` : "");
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-[99999] flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
      onClick={handleClose}
    >
      <div
        className="relative w-full max-w-md rounded-3xl border border-white/15 bg-zinc-900 p-7 text-white shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={handleClose}
          aria-label="Close"
          className="absolute right-4 top-4 rounded-full p-2 text-zinc-400 hover:bg-white/10 hover:text-white"
        >
          <X className="h-4 w-4" />
        </button>

        {submitted ? (
          <div className="py-6 text-center">
            <CheckCircle2 className="mx-auto mb-3 h-10 w-10 text-emerald-400" />
            <h3 className="text-xl font-bold">{title}</h3>
            <p className="mt-2 text-sm text-zinc-400">
              We&apos;ve received your inquiry{email ? ` for ${email}` : ""}.
            </p>
            <div className="mt-6 flex flex-col gap-2.5">
              {lastWaUrl && (
                <a
                  href={lastWaUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-500 px-6 py-2.5 text-sm font-semibold text-zinc-950 hover:bg-emerald-400"
                >
                  <MessageCircle className="h-4 w-4" />
                  Open WhatsApp Chat
                </a>
              )}
              <button
                type="button"
                onClick={handleClose}
                className="rounded-xl bg-white px-6 py-2.5 text-sm font-semibold text-zinc-950 hover:bg-zinc-200"
              >
                Done
              </button>
            </div>
          </div>
        ) : (
          <>
            <h3 className="text-xl font-bold">{title}</h3>
            <p className="mt-1 text-sm text-zinc-400">{subtitle}</p>
            {contextInfo && (
              <div className="mt-3 rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-xs text-zinc-300">
                {contextInfo}
              </div>
            )}

            <form onSubmit={handleSubmit} className="mt-5 space-y-3.5">
              <div>
                <label className="mb-1 block text-xs font-medium text-zinc-300">Full Name</label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Alex Morgan"
                  className="w-full rounded-xl border border-white/10 bg-zinc-950 px-3.5 py-2.5 text-sm text-white outline-none focus:border-white/40"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-zinc-300">Email or Phone</label>
                <input
                  type="text"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="alex@example.com or +1 555 0199"
                  className="w-full rounded-xl border border-white/10 bg-zinc-950 px-3.5 py-2.5 text-sm text-white outline-none focus:border-white/40"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-zinc-300">Details</label>
                <textarea
                  rows={3}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Preferred time, questions, or details..."
                  className="w-full resize-none rounded-xl border border-white/10 bg-zinc-950 px-3.5 py-2.5 text-sm text-white outline-none focus:border-white/40"
                />
              </div>

              {hasWhatsApp ? (
                <div className="flex flex-col gap-2 pt-1">
                  <button
                    type="submit"
                    disabled={submitting}
                    className="flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-500 py-3 text-sm font-bold text-zinc-950 transition hover:bg-emerald-400 disabled:opacity-60"
                  >
                    <MessageCircle className="h-4 w-4" />
                    {submitting ? "Sending…" : `${submitLabel} via WhatsApp`}
                  </button>
                  <button
                    type="button"
                    disabled={submitting}
                    onClick={() => performSubmit(false)}
                    className="w-full rounded-xl border border-white/10 bg-white/5 py-2.5 text-xs font-medium text-zinc-300 hover:bg-white/10 disabled:opacity-60"
                  >
                    Submit without WhatsApp
                  </button>
                </div>
              ) : (
                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full rounded-xl bg-white py-3 text-sm font-semibold text-zinc-950 transition hover:bg-zinc-200 disabled:opacity-60"
                >
                  {submitting ? "Sending…" : submitLabel}
                </button>
              )}
            </form>
          </>
        )}
      </div>
    </div>
  );
}
