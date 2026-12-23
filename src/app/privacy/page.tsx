import { Suspense } from "react";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import { resolveServerCountrySelection } from "@/lib/country-context";

async function PrivacyContent() {
  const activeCountry = await resolveServerCountrySelection();

  return (
    <div className="flex min-h-screen flex-col bg-white">
      <SiteHeader activeCountry={activeCountry} />
      <main className="flex-1 py-14 sm:py-20">
        <div className="mx-auto max-w-3xl px-4 sm:px-6 space-y-8">
          <div className="space-y-3">
            <p className="text-xs font-semibold uppercase tracking-widest text-blue-600">
              Privacy Policy
            </p>
            <h1 className="font-display text-4xl font-bold tracking-tight text-neutral-950">
              Data minimization and citizen privacy.
            </h1>
            <p className="text-xs text-neutral-500">
              Last updated: December 2026
            </p>
          </div>

          <div className="space-y-6 text-sm leading-relaxed text-neutral-700">
            <section className="space-y-2">
              <h2 className="font-display text-lg font-semibold text-neutral-950">
                1. No Account Required &amp; Minimal Collection
              </h2>
              <p>
                LAUE allows individuals to submit community problem reports
                without creating an account, supplying an email address, or
                providing phone numbers.
              </p>
            </section>

            <section className="space-y-2">
              <h2 className="font-display text-lg font-semibold text-neutral-950">
                2. Anonymous vs. Public Attribution
              </h2>
              <p>
                By default, submissions are marked anonymous and no attribution
                name is stored or displayed. If you opt into public attribution
                and provide a display name, only that display name is visible —
                never internal anti-abuse hashes or administrator metadata.
              </p>
            </section>

            <section className="space-y-2">
              <h2 className="font-display text-lg font-semibold text-neutral-950">
                3. Rate-Limiting &amp; Security Fingerprints
              </h2>
              <p>
                To protect LAUE from automated spam floods, incoming request
                metadata is transformed into a salted one-way cryptographic
                hash strictly for temporary rate limiting. Raw IP addresses are
                not retained in public records.
              </p>
            </section>

            <section className="space-y-2">
              <h2 className="font-display text-lg font-semibold text-neutral-950">
                4. Minimum Group Size Safeguards
              </h2>
              <p>
                Aggregated location counts and recurring problem groups apply
                minimum group size thresholds before appearing in public
                analytics, reducing re-identification risk in smaller localities.
              </p>
            </section>

            <section className="space-y-2">
              <h2 className="font-display text-lg font-semibold text-neutral-950">
                5. Consent &amp; AI Processing
              </h2>
              <p>
                By submitting a report with explicit consent, your submission is
                stored in Supabase PostgreSQL and processed server-side via the
                OpenAI API solely to classify categories, generate neutral
                summaries, and compute semantic similarity embeddings.
              </p>
            </section>
          </div>
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}

export default function PrivacyPage() {
  return (
    <Suspense fallback={<div className="p-16 text-center text-sm text-neutral-500">Loading...</div>}>
      <PrivacyContent />
    </Suspense>
  );
}
