import Link from "next/link";
import { Suspense } from "react";
import { ArrowRight } from "lucide-react";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import { MISSION_DISCLAIMER } from "@/lib/constants";
import { resolveServerCountrySelection } from "@/lib/country-context";

async function MissionContent() {
  const activeCountry = await resolveServerCountrySelection();

  return (
    <div className="flex min-h-screen flex-col bg-white">
      <SiteHeader activeCountry={activeCountry} />
      <main className="flex-1 py-14 sm:py-20">
        <div className="mx-auto max-w-3xl px-4 sm:px-6 space-y-10">
          <div className="space-y-4">
            <p className="text-xs font-semibold uppercase tracking-widest text-blue-600">
              Our Mission
            </p>
            <h1 className="font-display text-4xl font-bold tracking-tight text-neutral-950 sm:text-5xl">
              Making everyday societal problems harder to overlook.
            </h1>
          </div>

          <div className="space-y-6 text-base leading-relaxed text-neutral-700">
            <p>
              Across cities, towns, and rural districts worldwide, ordinary
              people encounter recurring failures in roads, clean water, clinics,
              schools, sanitation, transit, and public administration. Too often,
              each complaint exists in isolation — unheard, fragmented, or lost.
            </p>
            <p>
              LAUE exists to bridge that gap. By giving anyone a quiet, safe,
              zero-friction space to document what is happening around them,
              collective patterns emerge clearly across neighborhoods, districts,
              states, and entire countries.
            </p>
            <p>
              When fifty residents in a district describe the same disrupted water
              line or delayed clinic service, structured summaries and geographic
              breakdowns help NGOs, municipalities, researchers, and government
              departments understand what communities actually experience on the
              ground.
            </p>
          </div>

          <div className="rounded-xl border border-neutral-200 bg-neutral-50/70 p-6 space-y-2">
            <h2 className="font-display text-base font-semibold text-neutral-950">
              Honest expectations
            </h2>
            <p className="text-sm leading-relaxed text-neutral-600">
              {MISSION_DISCLAIMER} LAUE serves as a transparent civic
              listening and pattern-aggregation layer — never a false guarantee
              of instant resolution.
            </p>
          </div>

          <div className="flex flex-wrap gap-3">
            <Link
              href="/submit"
              className="inline-flex h-11 items-center gap-2 rounded-lg bg-neutral-950 px-6 text-sm font-semibold text-white hover:bg-neutral-800"
            >
              Share Your Problem
              <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              href="/explore"
              className="inline-flex h-11 items-center rounded-lg border border-neutral-200 px-6 text-sm font-semibold text-neutral-950 hover:bg-neutral-50"
            >
              Explore Issues
            </Link>
          </div>
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}

export default function MissionPage() {
  return (
    <Suspense fallback={<div className="p-16 text-center text-sm text-neutral-500">Loading...</div>}>
      <MissionContent />
    </Suspense>
  );
}
