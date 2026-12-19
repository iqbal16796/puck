import Link from "next/link";
import { Layers, ArrowLeft } from "lucide-react";

export const metadata = {
  title: "Terms of Service — Puck Platform",
};

export default function TermsPage() {
  return (
    <div className="min-h-screen bg-background text-foreground">
      <header className="mx-auto flex max-w-4xl items-center justify-between px-6 py-8">
        <Link href="/" className="flex items-center gap-2">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary text-primary-foreground">
            <Layers className="h-5 w-5" />
          </div>
          <span className="font-display text-xl">Puck</span>
        </Link>
        <Link
          href="/"
          className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-4 py-2 text-sm hover:bg-white/10"
        >
          <ArrowLeft className="h-4 w-4" /> Back home
        </Link>
      </header>

      <main className="mx-auto max-w-4xl px-6 pb-24 pt-6">
        <h1 className="font-display text-5xl">Terms of Service</h1>
        <p className="mt-3 text-sm text-muted-foreground">Last updated: December 2026</p>

        <div className="mt-10 space-y-8 text-sm leading-7 text-muted-foreground">
          <section>
            <h2 className="mb-2 font-display text-2xl text-foreground">1. Using Puck Platform</h2>
            <p>
              Puck Platform lets you create, customize, preview, export, and publish websites using visual
              templates. You retain full ownership of the copy, images, and content you publish.
            </p>
          </section>

          <section>
            <h2 className="mb-2 font-display text-2xl text-foreground">2. Acceptable Use</h2>
            <p>
              You agree not to publish unlawful, deceptive, or malicious content, or upload files that
              violate third-party copyrights or platform storage limits.
            </p>
          </section>

          <section>
            <h2 className="mb-2 font-display text-2xl text-foreground">3. Availability &amp; Exports</h2>
            <p>
              You may export any published site as a static HTML ZIP bundle at any time. We reserve the
              right to remove abusive or abandoned public slugs that violate these terms.
            </p>
          </section>
        </div>
      </main>
    </div>
  );
}
