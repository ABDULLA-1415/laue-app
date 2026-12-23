import { Suspense } from "react";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import { resolveServerCountrySelection } from "@/lib/country-context";

async function TermsContent() {
  const activeCountry = await resolveServerCountrySelection();

  return (
    <div className="flex min-h-screen flex-col bg-white">
      <SiteHeader activeCountry={activeCountry} />
      <main className="flex-1 py-14 sm:py-20">
        <div className="mx-auto max-w-3xl px-4 sm:px-6 space-y-8">
          <div className="space-y-3">
            <p className="text-xs font-semibold uppercase tracking-widest text-blue-600">
              Terms &amp; Conditions
            </p>
            <h1 className="font-display text-4xl font-bold tracking-tight text-neutral-950">
              Platform terms of use.
            </h1>
            <p className="text-xs text-neutral-500">
              Last updated: December 2026
            </p>
          </div>

          <div className="space-y-6 text-sm leading-relaxed text-neutral-700">
            <section className="space-y-2">
              <h2 className="font-display text-lg font-semibold text-neutral-950">
                1. User-Submitted Reports &amp; Non-Verification
              </h2>
              <p>
                Reports displayed on LAUE represent individual community
                submissions and AI-assisted groupings. They are not verified
                official statistics, factual adjudications, or legal findings.
              </p>
            </section>

            <section className="space-y-2">
              <h2 className="font-display text-lg font-semibold text-neutral-950">
                2. No Guarantee of Resolution
              </h2>
              <p>
                LAUE organizes and highlights collective civic feedback so
                relevant organizations can better understand societal issues.
                Submitting a problem does not guarantee remediation, timeline,
                or official intervention.
              </p>
            </section>

            <section className="space-y-2">
              <h2 className="font-display text-lg font-semibold text-neutral-950">
                3. Acceptable Content
              </h2>
              <p>
                Do not submit hate speech, harassment, doxxing, private contact
                information of third parties, spam links, or unlawful media.
                Administrators reserve the right to flag or archive abusive
                submissions.
              </p>
            </section>

            <section className="space-y-2">
              <h2 className="font-display text-lg font-semibold text-neutral-950">
                4. Public Reports &amp; Organization Sharing
              </h2>
              <p>
                With your submission consent, anonymized text and aggregated
                statistics may be included in analytical PDF/CSV briefs reviewed
                by LAUE administrators and shared with relevant organizations.
              </p>
            </section>
          </div>
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}

export default function TermsPage() {
  return (
    <Suspense fallback={<div className="p-16 text-center text-sm text-neutral-500">Loading...</div>}>
      <TermsContent />
    </Suspense>
  );
}
