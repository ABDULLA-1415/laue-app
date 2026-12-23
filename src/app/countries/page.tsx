import Link from "next/link";
import { Suspense } from "react";
import { ArrowRight, Globe2 } from "lucide-react";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import { CountryFlag } from "@/components/country-flag";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { COUNTRIES, GLOBAL_COUNTRY_CODE } from "@/lib/countries";
import { resolveServerCountrySelection } from "@/lib/country-context";
import { getExploreData } from "@/lib/data/public-queries";

async function CountriesOverviewContent({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  const [activeCountry, sp, globalData] = await Promise.all([
    resolveServerCountrySelection(),
    searchParams,
    getExploreData({ countrySelection: GLOBAL_COUNTRY_CODE, pageSize: 6 }),
  ]);

  const query = (sp.q || "").trim().toLowerCase();
  const countMap = new Map(
    globalData.countryDistribution.map((d) => [d.country_code, d])
  );

  const countriesToShow = COUNTRIES.filter(
    (c) =>
      !query ||
      c.name.toLowerCase().includes(query) ||
      c.code.toLowerCase() === query ||
      c.region.toLowerCase().includes(query)
  ).sort((a, b) => {
    const ca = countMap.get(a.code)?.submission_count ?? 0;
    const cb = countMap.get(b.code)?.submission_count ?? 0;
    if (cb !== ca) return cb - ca;
    return a.name.localeCompare(b.name);
  });

  return (
    <div className="flex min-h-screen flex-col bg-white">
      <SiteHeader activeCountry={activeCountry} />
      <main className="flex-1 py-12 sm:py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 space-y-10">
          <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
            <div className="space-y-3 max-w-2xl">
              <div className="inline-flex items-center gap-2 rounded-full border border-blue-200 bg-blue-50 px-3 py-1 text-xs font-medium text-blue-700">
                <Globe2 className="h-3.5 w-3.5" />
                LAUE — All Countries Overview
              </div>
              <h1 className="font-display text-3xl font-bold tracking-tight text-neutral-950 sm:text-4xl">
                Country-by-country civic intelligence.
              </h1>
              <p className="text-sm leading-relaxed text-neutral-600">
                Every country maintains an independent dataset of submissions,
                location filters, and AI-identified problem groups indexed by
                ISO 3166-1 alpha-2 country code.
              </p>
            </div>

            <form method="GET" className="flex gap-2 w-full md:w-80">
              <input
                type="text"
                name="q"
                defaultValue={sp.q || ""}
                placeholder="Search country or region..."
                className="h-10 w-full rounded-lg border border-neutral-200 px-3 text-sm focus:border-blue-600 focus:outline-none"
              />
              <button
                type="submit"
                className="h-10 rounded-lg bg-neutral-950 px-4 text-sm font-medium text-white hover:bg-neutral-800 cursor-pointer"
              >
                Filter
              </button>
            </form>
          </div>

          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
            {countriesToShow.map((country) => {
              const stats = countMap.get(country.code);
              return (
                <Link
                  key={country.code}
                  href={`/countries/${country.code}`}
                  className="group"
                >
                  <Card className="h-full border-neutral-200 transition-all group-hover:border-blue-500">
                    <CardContent className="p-4 flex items-center justify-between gap-3">
                      <div className="flex items-center gap-3 min-w-0">
                        <CountryFlag code={country.code} className="h-5 w-7" />
                        <div className="min-w-0">
                          <div className="truncate text-sm font-semibold text-neutral-950">
                            {country.name}
                          </div>
                          <div className="text-[11px] text-neutral-400">
                            {country.code} • {country.region}
                          </div>
                        </div>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <Badge variant={stats?.submission_count ? "blue" : "outline"}>
                          {stats?.submission_count ?? 0}
                        </Badge>
                        <ArrowRight className="h-3.5 w-3.5 text-neutral-400 group-hover:text-blue-600" />
                      </div>
                    </CardContent>
                  </Card>
                </Link>
              );
            })}
          </div>
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}

export default function CountriesPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-7xl px-4 py-16">
          <div className="h-64 rounded-xl bg-neutral-100 animate-pulse" />
        </div>
      }
    >
      <CountriesOverviewContent searchParams={searchParams} />
    </Suspense>
  );
}
