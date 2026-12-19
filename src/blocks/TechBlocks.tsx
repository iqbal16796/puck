"use client";

import React, { useState } from "react";
import { ArrowRight, Check, Layers, ShieldCheck, Sparkles, Zap } from "lucide-react";
import { toast } from "sonner";
import { QuickInquiryModal } from "@/components/QuickInquiryModal";
import { submitSiteForm } from "@/lib/submitSiteForm";

export type TechHeroProps = {
  badge: string;
  headline: string;
  subheadline: string;
  primaryCta: string;
  secondaryCta: string;
};

export function TechHero({
  badge,
  headline,
  subheadline,
  primaryCta,
  secondaryCta,
}: TechHeroProps) {
  const [modalOpen, setModalOpen] = useState(false);

  return (
    <section className="relative overflow-hidden bg-slate-950 px-6 py-28 text-white md:py-36">
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top,_rgba(56,189,248,0.18),transparent_60%)]" />
      <div className="relative mx-auto max-w-5xl text-center">
        <span className="inline-flex items-center gap-2 rounded-full border border-cyan-400/25 bg-cyan-500/10 px-4 py-1.5 text-xs font-semibold uppercase tracking-widest text-cyan-300">
          <Sparkles className="h-3.5 w-3.5" />
          {badge}
        </span>

        <h1 className="mt-8 text-5xl font-extrabold leading-[1.03] tracking-tight sm:text-6xl md:text-7xl">
          {headline}
        </h1>
        <p className="mx-auto mt-6 max-w-2xl text-lg text-slate-300 md:text-xl">{subheadline}</p>

        <div className="mt-10 flex flex-col items-center justify-center gap-4 sm:flex-row">
          <button
            type="button"
            onClick={() => setModalOpen(true)}
            className="inline-flex items-center gap-2 rounded-full bg-cyan-400 px-7 py-3.5 text-sm font-bold text-slate-950 transition hover:bg-cyan-300"
          >
            {primaryCta}
            <ArrowRight className="h-4 w-4" />
          </button>
          <a
            href="#features"
            className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-7 py-3.5 text-sm font-semibold text-white transition hover:bg-white/10"
          >
            {secondaryCta}
          </a>
        </div>
      </div>

      <QuickInquiryModal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title={primaryCta}
        subtitle="Start your free workspace or request a live product walkthrough."
        submitLabel="Get Started"
        blockType="TechHero"
      />
    </section>
  );
}

export type TechFeaturesProps = {
  title: string;
  subtitle: string;
  features: { title: string; description: string; icon: string }[];
};

const techIcons: Record<string, React.ReactNode> = {
  Zap: <Zap className="h-5 w-5" />,
  ShieldCheck: <ShieldCheck className="h-5 w-5" />,
  Layers: <Layers className="h-5 w-5" />,
};

export function TechFeatures({ title, subtitle, features = [] }: TechFeaturesProps) {
  return (
    <section id="features" className="bg-slate-950 px-6 py-24 text-white">
      <div className="mx-auto max-w-6xl">
        <div className="mb-14 text-center">
          <h2 className="text-3xl font-bold tracking-tight sm:text-5xl">{title}</h2>
          <p className="mx-auto mt-4 max-w-2xl text-slate-400">{subtitle}</p>
        </div>

        <div className="grid gap-6 md:grid-cols-3">
          {features.map((feat, i) => (
            <div
              key={i}
              className="rounded-2xl border border-white/10 bg-white/[0.03] p-7 transition hover:border-cyan-400/40"
            >
              <div className="mb-5 flex h-11 w-11 items-center justify-center rounded-xl bg-cyan-500/15 text-cyan-300">
                {techIcons[feat.icon] || <Zap className="h-5 w-5" />}
              </div>
              <h3 className="text-xl font-semibold">{feat.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-400">{feat.description}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

export type TechSocialProofProps = {
  eyebrow: string;
  logos: string[];
  quote: string;
  author: string;
};

export function TechSocialProof({ eyebrow, logos = [], quote, author }: TechSocialProofProps) {
  return (
    <section className="border-y border-white/10 bg-slate-900/50 px-6 py-20 text-white">
      <div className="mx-auto max-w-5xl text-center">
        <p className="text-xs font-semibold uppercase tracking-[0.25em] text-slate-400">{eyebrow}</p>
        <div className="mt-8 flex flex-wrap items-center justify-center gap-8 text-lg font-bold tracking-tight text-slate-300/80">
          {logos.map((logo, i) => (
            <span key={i}>{logo}</span>
          ))}
        </div>
        <blockquote className="mx-auto mt-12 max-w-3xl text-xl font-medium leading-relaxed text-slate-100 md:text-2xl">
          &ldquo;{quote}&rdquo;
        </blockquote>
        <p className="mt-4 text-sm text-cyan-300">{author}</p>
      </div>
    </section>
  );
}

export type TechPricingProps = {
  title: string;
  subtitle: string;
  plans: {
    name: string;
    monthlyPrice: string;
    annualPrice: string;
    description: string;
    features: string[];
    isPopular?: boolean;
    ctaText: string;
  }[];
};

export function TechPricing({ title, subtitle, plans = [] }: TechPricingProps) {
  const [annual, setAnnual] = useState(true);
  const [selectedPlan, setSelectedPlan] = useState<string | null>(null);

  return (
    <section id="pricing" className="bg-slate-950 px-6 py-24 text-white">
      <div className="mx-auto max-w-6xl">
        <div className="mb-12 text-center">
          <h2 className="text-3xl font-bold tracking-tight sm:text-5xl">{title}</h2>
          <p className="mt-3 text-slate-400">{subtitle}</p>
          <div className="mt-7 inline-flex items-center gap-1 rounded-full border border-white/10 bg-white/5 p-1 text-xs font-semibold">
            <button
              type="button"
              onClick={() => setAnnual(false)}
              className={`rounded-full px-4 py-1.5 transition ${
                !annual ? "bg-cyan-400 text-slate-950" : "text-slate-300"
              }`}
            >
              Monthly
            </button>
            <button
              type="button"
              onClick={() => setAnnual(true)}
              className={`rounded-full px-4 py-1.5 transition ${
                annual ? "bg-cyan-400 text-slate-950" : "text-slate-300"
              }`}
            >
              Annual (Save 20%)
            </button>
          </div>
        </div>

        <div className="grid gap-8 md:grid-cols-3">
          {plans.map((plan, i) => (
            <div
              key={i}
              className={`flex flex-col rounded-3xl border p-8 ${
                plan.isPopular
                  ? "border-cyan-400 bg-slate-900 shadow-[0_0_40px_rgba(34,211,238,0.15)]"
                  : "border-white/10 bg-white/[0.02]"
              }`}
            >
              <h3 className="text-xl font-bold">{plan.name}</h3>
              <p className="mt-2 text-sm text-slate-400">{plan.description}</p>
              <div className="mt-6 flex items-baseline gap-1">
                <span className="text-4xl font-extrabold">
                  {annual ? plan.annualPrice : plan.monthlyPrice}
                </span>
                <span className="text-xs text-slate-400">/month</span>
              </div>

              <ul className="mt-8 flex-1 space-y-3 text-sm text-slate-300">
                {(plan.features || []).map((f: any, idx) => (
                  <li key={idx} className="flex items-start gap-2.5">
                    <Check className="mt-0.5 h-4 w-4 shrink-0 text-cyan-400" />
                    <span>{typeof f === "string" ? f : f?.value || ""}</span>
                  </li>
                ))}
              </ul>

              <button
                type="button"
                onClick={() => setSelectedPlan(`${plan.name} (${annual ? "Annual" : "Monthly"})`)}
                className={`mt-8 w-full rounded-xl py-3 text-sm font-bold transition ${
                  plan.isPopular
                    ? "bg-cyan-400 text-slate-950 hover:bg-cyan-300"
                    : "bg-white/10 text-white hover:bg-white/20"
                }`}
              >
                {plan.ctaText}
              </button>
            </div>
          ))}
        </div>
      </div>

      <QuickInquiryModal
        isOpen={Boolean(selectedPlan)}
        onClose={() => setSelectedPlan(null)}
        title="Start your plan"
        contextInfo={selectedPlan || undefined}
        submitLabel="Continue"
        blockType="TechPricing"
      />
    </section>
  );
}

export type TechCTAProps = {
  title: string;
  subtitle: string;
  buttonText: string;
};

export function TechCTA({ title, subtitle, buttonText }: TechCTAProps) {
  const [email, setEmail] = useState("");
  const [busy, setBusy] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim()) return;
    setBusy(true);
    try {
      await submitSiteForm({ blockType: "TechCTA", email: email.trim() });
      toast.success("You're on the list!", { description: `We sent details to ${email.trim()}.` });
      setEmail("");
    } catch {
      toast.error("Could not submit email. Please try again.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <section id="contact" className="bg-slate-950 px-6 py-24 text-white">
      <div className="mx-auto max-w-4xl rounded-3xl border border-cyan-400/20 bg-gradient-to-br from-cyan-500/10 via-slate-900 to-indigo-500/10 p-10 text-center md:p-16">
        <h2 className="text-3xl font-bold tracking-tight sm:text-5xl">{title}</h2>
        <p className="mx-auto mt-4 max-w-xl text-slate-300">{subtitle}</p>
        <form
          onSubmit={handleSubmit}
          className="mx-auto mt-8 flex max-w-md flex-col gap-3 sm:flex-row"
        >
          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@company.com"
            className="flex-1 rounded-full border border-white/15 bg-slate-950 px-5 py-3 text-sm text-white outline-none focus:border-cyan-400"
          />
          <button
            type="submit"
            disabled={busy}
            className="rounded-full bg-cyan-400 px-6 py-3 text-sm font-bold text-slate-950 transition hover:bg-cyan-300 disabled:opacity-60"
          >
            {busy ? "Sending…" : buttonText}
          </button>
        </form>
      </div>
    </section>
  );
}
