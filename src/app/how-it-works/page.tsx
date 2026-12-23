import Link from "next/link";
import { Suspense } from "react";
import { ArrowRight, BarChart3, Globe2, Lock, MapPin, ShieldCheck, Sparkles } from "lucide-react";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import { Card, CardContent } from "@/components/ui/card";
import { resolveServerCountrySelection } from "@/lib/country-context";

async function HowItWorksContent() {
  const activeCountry = await resolveServerCountrySelection();

  return (
    <div className="flex min-h-screen flex-col bg-white">
      <SiteHeader activeCountry={activeCountry} />
      <main className="flex-1 py-14 sm:py-20">
        <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8 space-y-14">
          <div className="max-w-3xl space-y-4">
            <p className="text-xs font-semibold uppercase tracking-widest text-blue-600">
              How It Works
            </p>
            <h1 className="font-display text-4xl font-bold tracking-tight text-neutral-950 sm:text-5xl">
              From individual civic experience to structured collective evidence.
            </h1>
            <p className="text-lg leading-relaxed text-neutral-600">
              LAUE turns everyday problems shared by people across cities and
              countries into categorized, privacy-safe insights ready for
              review.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
            {[
              {
                num: "01",
                title: "SPEAK UP.",
                icon: MapPin,
                desc: "Residents share a title, description, country, and local region without needing to register an account. Submissions can remain fully anonymous.",
              },
              {
                num: "02",
                title: "FIND PATTERNS.",
                icon: Sparkles,
                desc: "Server-side AI summarizes the concern neutrally, assigns a civic category, creates a semantic embedding vector, and detects similar issues in the same country and locality.",
              },
              {
                num: "03",
                title: "BRING ISSUES INTO FOCUS.",
                icon: BarChart3,
                desc: "Administrators review trends, verify categorizations, and compile structured PDF and CSV briefs that can be shared responsibly with relevant organizations.",
              },
            ].map((step) => {
              const Icon = step.icon;
              return (
                <Card key={step.num}>
                  <CardContent className="p-7 space-y-4">
                    <div className="flex items-center justify-between">
                      <span className="font-mono text-xs font-semibold text-blue-600">
                        STEP {step.num}
                      </span>
                      <Icon className="h-5 w-5 text-neutral-900" />
                    </div>
                    <h2 className="font-display text-xl font-bold text-neutral-950">
                      {step.title}
                    </h2>
                    <p className="text-sm leading-relaxed text-neutral-600">
                      {step.desc}
                    </p>
                  </CardContent>
                </Card>
              );
            })}
          </div>

          <div className="grid grid-cols-1 gap-6 md:grid-cols-3 border-t border-neutral-200 pt-12">
            <div className="space-y-2">
              <Globe2 className="h-5 w-5 text-blue-600" />
              <h3 className="font-display text-base font-semibold text-neutral-950">
                Country &amp; Locality Integrity
              </h3>
              <p className="text-sm text-neutral-600">
                Similarity clustering respects ISO 3166-1 alpha-2 country
                boundaries and locality proximity so unrelated problems are not
                merged together.
              </p>
            </div>
            <div className="space-y-2">
              <Lock className="h-5 w-5 text-blue-600" />
              <h3 className="font-display text-base font-semibold text-neutral-950">
                Minimum Group Safeguards
              </h3>
              <p className="text-sm text-neutral-600">
                Public trend groups only display when multiple related reports
                appear, reducing re-identification risk in smaller towns.
              </p>
            </div>
            <div className="space-y-2">
              <ShieldCheck className="h-5 w-5 text-blue-600" />
              <h3 className="font-display text-base font-semibold text-neutral-950">
                Human Verification Before Outreach
              </h3>
              <p className="text-sm text-neutral-600">
                AI never auto-emails agencies or labels unverified claims as
                facts. Administrators review, approve, and track outreach.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap gap-3 pt-2">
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

export default function HowItWorksPage() {
  return (
    <Suspense fallback={<div className="p-16 text-center text-sm text-neutral-500">Loading...</div>}>
      <HowItWorksContent />
    </Suspense>
  );
}
