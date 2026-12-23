import Link from "next/link";
import { Suspense } from "react";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import { resolveServerCountrySelection } from "@/lib/country-context";

async function AboutContent() {
  const activeCountry = await resolveServerCountrySelection();

  return (
    <div className="flex min-h-screen flex-col bg-white">
      <SiteHeader activeCountry={activeCountry} />
      <main className="flex-1 py-14 sm:py-20">
        <div className="mx-auto max-w-3xl px-4 sm:px-6 space-y-8">
          <div className="space-y-3">
            <p className="text-xs font-semibold uppercase tracking-widest text-blue-600">
              About LAUE
            </p>
            <h1 className="font-display text-4xl font-bold tracking-tight text-neutral-950">
              An international civic intelligence platform built for clarity.
            </h1>
          </div>

          <div className="space-y-5 text-base leading-relaxed text-neutral-700">
            <p>
              LAUE is designed around a straightforward premise: communities
              already know what is broken in daily life, yet existing feedback
              channels rarely connect individual stories into structured
              evidence.
            </p>
            <p>
              Every submission on LAUE is tagged using ISO 3166-1 alpha-2
              country codes alongside optional state/province, district/region,
              and city details. Visitors can browse{" "}
              <strong>LAUE — All Countries</strong> for worldwide context or
              filter down to any individual country.
            </p>
            <p>
              Behind the public interface, LAUE combines relational PostgreSQL
              storage, vector similarity search, and human-reviewed analytical
              briefs so public-interest institutions receive concise, responsible
              reports rather than unorganized noise.
            </p>
          </div>

          <div className="border-t border-neutral-200 pt-6 flex flex-wrap gap-4 text-sm font-medium">
            <Link href="/how-it-works" className="text-blue-600 hover:underline">
              How It Works
            </Link>
            <Link href="/privacy" className="text-blue-600 hover:underline">
              Privacy Policy
            </Link>
            <Link href="/contact" className="text-blue-600 hover:underline">
              Contact Us
            </Link>
          </div>
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}

export default function AboutPage() {
  return (
    <Suspense fallback={<div className="p-16 text-center text-sm text-neutral-500">Loading...</div>}>
      <AboutContent />
    </Suspense>
  );
}
