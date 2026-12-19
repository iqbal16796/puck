import Link from "next/link";
import { Layers, ArrowLeft } from "lucide-react";

export const metadata = {
  title: "Privacy Policy — Puck Platform",
};

export default function PrivacyPage() {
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
        <h1 className="font-display text-5xl">Privacy Policy</h1>
        <p className="mt-3 text-sm text-muted-foreground">Last updated: December 2026</p>

        <div className="mt-10 space-y-8 text-sm leading-7 text-muted-foreground">
          <section>
            <h2 className="mb-2 font-display text-2xl text-foreground">1. Information We Collect</h2>
            <p>
              When you create an account, publish a website, or submit a form on a Puck-hosted page, we
              store your email address, site content (JSON layout trees and uploaded images), and form
              submission payloads in Supabase so your websites can be edited, previewed, and published.
            </p>
          </section>

          <section>
            <h2 className="mb-2 font-display text-2xl text-foreground">2. How We Use Information</h2>
            <p>
              We use your account information solely to authenticate your session, associate published sites
              with your dashboard, deliver visitor form leads to you, and provide collaborative editing and
              version history features.
            </p>
          </section>

          <section>
            <h2 className="mb-2 font-display text-2xl text-foreground">3. Data Deletion &amp; Control</h2>
            <p>
              You can unpublish, edit, export as a static ZIP, or permanently delete any of your sites at
              any time from your dashboard. Deleted sites cascade-remove their stored version snapshots.
            </p>
          </section>
        </div>
      </main>
    </div>
  );
}
