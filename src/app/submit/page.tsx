import { Suspense } from "react";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import { SubmitProblemForm } from "@/components/submit-problem-form";
import { resolveServerCountrySelection } from "@/lib/country-context";
import { getActiveCategories } from "@/lib/data/public-queries";
import { isServiceRoleConfigured } from "@/lib/env";

async function SubmitPageContent({
  searchParams,
}: {
  searchParams: Promise<{ country?: string }>;
}) {
  const sp = await searchParams;
  const [activeCountry, categories] = await Promise.all([
    resolveServerCountrySelection(sp.country),
    getActiveCategories(),
  ]);

  return (
    <div className="flex min-h-screen flex-col bg-neutral-50/40">
      <SiteHeader activeCountry={activeCountry} />
      <main className="flex-1 py-12 sm:py-16">
        <div className="mx-auto max-w-3xl px-4 sm:px-6">
          <div className="mb-8 space-y-3">
            <p className="text-xs font-semibold uppercase tracking-widest text-blue-600">
              Share Your Problem
            </p>
            <h1 className="font-display text-3xl font-bold tracking-tight text-neutral-950 sm:text-4xl">
              Speak clearly about what affects your community.
            </h1>
            <p className="text-base text-neutral-600">
              No account needed. Your submission helps reveal recurring local
              and national patterns so issues become harder to overlook.
            </p>
          </div>

          <SubmitProblemForm
            key={activeCountry}
            initialCountry={activeCountry}
            categories={categories}
            supabaseConfigured={isServiceRoleConfigured()}
          />
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}

export default function SubmitPage({
  searchParams,
}: {
  searchParams: Promise<{ country?: string }>;
}) {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-3xl px-4 py-20">
          <div className="h-96 rounded-xl bg-neutral-100 animate-pulse" />
        </div>
      }
    >
      <SubmitPageContent searchParams={searchParams} />
    </Suspense>
  );
}
