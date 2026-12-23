import Link from "next/link";
import { Suspense } from "react";
import {
  ArrowRight,
  BarChart3,
  CheckCircle2,
  Globe2,
  Layers,
  MapPin,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import { CountryFlag } from "@/components/country-flag";
import { CategoryIcon } from "@/components/category-icon";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { DATA_DISCLAIMER, MISSION_DISCLAIMER } from "@/lib/constants";
import { GLOBAL_COUNTRY_CODE, GLOBAL_COUNTRY_LABEL } from "@/lib/countries";
import { resolveServerCountrySelection } from "@/lib/country-context";
import { getActiveCategories, getExploreData } from "@/lib/data/public-queries";
import { formatDateShort } from "@/lib/utils";

function HomepageSkeleton() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8 space-y-10">
      <div className="h-12 w-2/3 rounded-lg bg-neutral-100 animate-pulse" />
      <div className="h-6 w-1/2 rounded-lg bg-neutral-100 animate-pulse" />
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="h-28 rounded-xl bg-neutral-100 animate-pulse" />
        <div className="h-28 rounded-xl bg-neutral-100 animate-pulse" />
        <div className="h-28 rounded-xl bg-neutral-100 animate-pulse" />
      </div>
    </div>
  );
}

async function HomeContent({
  searchParams,
}: {
  searchParams: Promise<{ country?: string }>;
}) {
  const sp = await searchParams;
  const activeCountry = await resolveServerCountrySelection(sp.country);
  const [categories, explore] = await Promise.all([
    getActiveCategories(),
    getExploreData({ countrySelection: activeCountry, page: 1, pageSize: 6 }),
  ]);

  const isGlobal = activeCountry === GLOBAL_COUNTRY_CODE;
  const countryQuery = isGlobal ? "" : `?country=${encodeURIComponent(activeCountry)}`;
  const countBySlug = new Map(
    explore.categoryBreakdown.map((item) => [item.category_slug, item.count])
  );

  return (
    <div className="flex min-h-screen flex-col bg-white">
      <SiteHeader activeCountry={activeCountry} />

      <main className="flex-1">
        {/* HERO SECTION */}
        <section className="relative border-b border-neutral-200/80 bg-white">
          <div className="mx-auto max-w-7xl px-4 pt-16 pb-20 sm:px-6 sm:pt-24 sm:pb-24 lg:px-8">
            <div className="max-w-4xl space-y-7 animate-fade-up">
              <div className="inline-flex items-center gap-2 rounded-full border border-neutral-200 bg-neutral-50/80 px-3.5 py-1.5 text-xs font-medium text-neutral-700">
                <CountryFlag code={activeCountry} />
                <span>
                  Active View:{" "}
                  <strong className="font-semibold text-neutral-950">
                    {explore.countryLabel}
                  </strong>
                </span>
                <span className="text-neutral-300">•</span>
                <Link
                  href={isGlobal ? "/countries" : `/countries/${activeCountry}`}
                  className="text-blue-600 hover:text-blue-700 font-medium"
                >
                  {isGlobal ? "Browse countries" : "Country overview"}
                </Link>
              </div>

              <h1 className="font-display text-4xl font-extrabold tracking-tight text-neutral-950 sm:text-6xl lg:text-[4.25rem] lg:leading-[1.04]">
                TIRED OF BEING IGNORED?
                <span className="mt-1.5 block text-neutral-950">
                  MAKE YOUR VOICE HEARD.
                </span>
              </h1>

              <p className="max-w-2xl text-lg leading-relaxed text-neutral-600 sm:text-xl">
                Your community has problems. Your voice deserves to be heard.
                Share what&apos;s wrong and help bring important issues into
                focus.
              </p>

              <p className="max-w-2xl text-sm leading-relaxed text-neutral-500">
                A place to share the problems affecting your community.
                Together, we make the issues that matter harder to overlook.
              </p>

              <div className="flex flex-wrap items-center gap-3.5 pt-2">
                <Link
                  href={`/submit${countryQuery}`}
                  className="inline-flex h-12 items-center justify-center gap-2 rounded-lg bg-neutral-950 px-6 text-sm font-semibold tracking-wide text-white shadow-xs transition-all hover:bg-neutral-800"
                >
                  SHARE YOUR PROBLEM
                  <ArrowRight className="h-4 w-4" />
                </Link>
                <Link
                  href={`/explore${countryQuery}`}
                  className="inline-flex h-12 items-center justify-center gap-2 rounded-lg border border-neutral-200 bg-white px-6 text-sm font-semibold tracking-wide text-neutral-950 transition-all hover:border-neutral-300 hover:bg-neutral-50"
                >
                  EXPLORE ISSUES
                </Link>
              </div>
            </div>

            {/* REAL DATABASE PULSE METRICS */}
            <div className="mt-16 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <Card className="border-neutral-200/90">
                <CardContent className="p-5">
                  <div className="text-xs font-medium uppercase tracking-wider text-neutral-500">
                    {isGlobal
                      ? "Worldwide Submissions"
                      : `${explore.countryLabel} Submissions`}
                  </div>
                  <div className="mt-2 font-display text-3xl font-bold text-neutral-950">
                    {explore.totalSubmissions.toLocaleString()}
                  </div>
                  <p className="mt-1 text-xs text-neutral-500">
                    User-submitted reports stored in database
                  </p>
                </CardContent>
              </Card>

              <Card className="border-neutral-200/90">
                <CardContent className="p-5">
                  <div className="text-xs font-medium uppercase tracking-wider text-neutral-500">
                    Recurring Problem Groups
                  </div>
                  <div className="mt-2 font-display text-3xl font-bold text-neutral-950">
                    {explore.totalPublicGroups.toLocaleString()}
                  </div>
                  <p className="mt-1 text-xs text-neutral-500">
                    AI-clustered patterns (min. {explore.minGroupSize} reports)
                  </p>
                </CardContent>
              </Card>

              <Card className="border-neutral-200/90">
                <CardContent className="p-5">
                  <div className="text-xs font-medium uppercase tracking-wider text-neutral-500">
                    {isGlobal ? "Countries Represented" : "States / Regions Reported"}
                  </div>
                  <div className="mt-2 font-display text-3xl font-bold text-neutral-950">
                    {isGlobal
                      ? explore.totalCountriesWithReports.toLocaleString()
                      : explore.stateBreakdown.length.toLocaleString()}
                  </div>
                  <p className="mt-1 text-xs text-neutral-500">
                    {isGlobal
                      ? "ISO 3166-1 alpha-2 country scopes"
                      : `Filtered strictly to ${activeCountry}`}
                  </p>
                </CardContent>
              </Card>

              <Card className="border-neutral-200/90 bg-neutral-50/50">
                <CardContent className="p-5">
                  <div className="text-xs font-medium uppercase tracking-wider text-blue-600">
                    Database Status
                  </div>
                  <div className="mt-2 flex items-center gap-2 font-display text-lg font-semibold text-neutral-950">
                    <span
                      className={`h-2.5 w-2.5 rounded-full ${
                        explore.configured ? "bg-emerald-500" : "bg-amber-500"
                      }`}
                    />
                    {explore.configured ? "Live PostgreSQL Sync" : "Setup Required"}
                  </div>
                  <p className="mt-1 text-xs text-neutral-500">
                    {explore.configured
                      ? "Real-time queries & AI embeddings active"
                      : "Configure Supabase env vars to store live reports"}
                  </p>
                </CardContent>
              </Card>
            </div>
          </div>
        </section>

        {/* HOW IT WORKS */}
        <section className="border-b border-neutral-200/80 bg-neutral-50/40 py-20 sm:py-24">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
              <div>
                <p className="text-xs font-semibold uppercase tracking-widest text-blue-600">
                  How It Works
                </p>
                <h2 className="mt-2 font-display text-3xl font-bold tracking-tight text-neutral-950 sm:text-4xl">
                  From individual voices to structured collective insight.
                </h2>
              </div>
              <Link
                href={`/how-it-works${countryQuery}`}
                className="inline-flex items-center gap-1.5 text-sm font-medium text-neutral-950 hover:text-blue-600"
              >
                Read full methodology
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>

            <div className="mt-12 grid grid-cols-1 gap-6 md:grid-cols-3">
              {[
                {
                  step: "01",
                  title: "SPEAK UP.",
                  body: "People share problems affecting their communities — anonymously or attributed — with country and local geographic context.",
                  icon: MapPin,
                },
                {
                  step: "02",
                  title: "FIND PATTERNS.",
                  body: "AI identifies similar problems using semantic embeddings and organizes recurring concerns across cities, districts, states, and countries.",
                  icon: Sparkles,
                },
                {
                  step: "03",
                  title: "BRING ISSUES INTO FOCUS.",
                  body: "Aggregated reports can be reviewed by administrators and shared with relevant government departments, NGOs, and research institutions.",
                  icon: BarChart3,
                },
              ].map((item) => {
                const Icon = item.icon;
                return (
                  <Card
                    key={item.step}
                    className="border-neutral-200 bg-white transition-all hover:border-neutral-300"
                  >
                    <CardContent className="p-7">
                      <div className="flex items-center justify-between">
                        <span className="font-mono text-xs font-semibold text-blue-600">
                          STEP {item.step}
                        </span>
                        <span className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-neutral-200 bg-neutral-50 text-neutral-900">
                          <Icon className="h-4 w-4" />
                        </span>
                      </div>
                      <h3 className="mt-6 font-display text-xl font-bold tracking-tight text-neutral-950">
                        {item.title}
                      </h3>
                      <p className="mt-2.5 text-sm leading-relaxed text-neutral-600">
                        {item.body}
                      </p>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          </div>
        </section>

        {/* CATEGORIES SECTION */}
        <section className="border-b border-neutral-200/80 bg-white py-20 sm:py-24">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="max-w-2xl">
              <p className="text-xs font-semibold uppercase tracking-widest text-blue-600">
                Categories
              </p>
              <h2 className="mt-2 font-display text-3xl font-bold tracking-tight text-neutral-950 sm:text-4xl">
                Every daily challenge has a clear place.
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-neutral-600">
                Explore civic reports across core public domains in{" "}
                <span className="font-medium text-neutral-950">
                  {explore.countryLabel}
                </span>
                .
              </p>
            </div>

            <div className="mt-10 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
              {categories.map((cat) => {
                const count = countBySlug.get(cat.slug) ?? 0;
                const href = `/explore?category=${encodeURIComponent(cat.slug)}${
                  isGlobal ? "" : `&country=${encodeURIComponent(activeCountry)}`
                }`;
                return (
                  <Link key={cat.slug} href={href} className="group">
                    <Card className="h-full border-neutral-200 transition-all group-hover:border-blue-600/50 group-hover:shadow-sm">
                      <CardContent className="flex h-full flex-col justify-between p-5">
                        <div>
                          <div className="flex items-center justify-between">
                            <span className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-neutral-200 bg-neutral-50 text-neutral-900 transition-colors group-hover:border-blue-200 group-hover:bg-blue-50 group-hover:text-blue-600">
                              <CategoryIcon icon={cat.icon} />
                            </span>
                            <span className="font-mono text-xs text-neutral-500">
                              {count}
                            </span>
                          </div>
                          <h3 className="mt-4 font-display text-base font-semibold text-neutral-950">
                            {cat.name}
                          </h3>
                          <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-neutral-500">
                            {cat.description}
                          </p>
                        </div>
                        <div className="mt-4 inline-flex items-center gap-1 text-xs font-medium text-neutral-700 group-hover:text-blue-600">
                          View reports
                          <ArrowRight className="h-3 w-3 transition-transform group-hover:translate-x-0.5" />
                        </div>
                      </CardContent>
                    </Card>
                  </Link>
                );
              })}
            </div>
          </div>
        </section>

        {/* ACTIVE SCOPE INSIGHTS PREVIEW */}
        <section className="border-b border-neutral-200/80 bg-neutral-50/40 py-20 sm:py-24">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
              <div>
                <p className="text-xs font-semibold uppercase tracking-widest text-blue-600">
                  {isGlobal ? GLOBAL_COUNTRY_LABEL : `${explore.countryLabel} Pulse`}
                </p>
                <h2 className="mt-2 font-display text-3xl font-bold tracking-tight text-neutral-950">
                  Recent reports &amp; recurring patterns
                </h2>
                <p className="mt-2 max-w-2xl text-xs text-neutral-500">
                  {DATA_DISCLAIMER}
                </p>
              </div>
              <Link
                href={`/explore${countryQuery}`}
                className="inline-flex h-10 items-center justify-center gap-2 rounded-lg border border-neutral-200 bg-white px-4 text-sm font-medium text-neutral-950 hover:bg-neutral-50"
              >
                Open full explorer
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>

            {explore.submissions.length === 0 && explore.problemGroups.length === 0 ? (
              <Card className="mt-10 border-dashed border-neutral-300 bg-white">
                <CardContent className="flex flex-col items-center justify-center px-6 py-14 text-center">
                  <Globe2 className="h-10 w-10 text-neutral-300" />
                  <h3 className="mt-4 font-display text-lg font-semibold text-neutral-950">
                    No public reports recorded in {explore.countryLabel} yet
                  </h3>
                  <p className="mt-2 max-w-md text-sm text-neutral-500">
                    {explore.configured
                      ? "Be the first person in this region to document an issue affecting your daily life."
                      : "Connect your Supabase database and run the SQL migrations in supabase/migrations to begin storing and exploring real community reports."}
                  </p>
                  <Link
                    href={`/submit${countryQuery}`}
                    className="mt-6 inline-flex h-10 items-center justify-center rounded-lg bg-neutral-950 px-5 text-sm font-semibold text-white hover:bg-neutral-800"
                  >
                    Share the first problem
                  </Link>
                </CardContent>
              </Card>
            ) : (
              <div className="mt-10 grid grid-cols-1 gap-8 lg:grid-cols-12">
                {/* Recent Reports */}
                <div className="lg:col-span-7 space-y-4">
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-neutral-500">
                    Recently Submitted
                  </h3>
                  {explore.submissions.map((item) => (
                    <Card key={item.id} className="bg-white">
                      <CardContent className="p-5">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex items-center gap-2">
                            <CountryFlag code={item.country_code} />
                            <span className="text-xs font-medium text-neutral-700">
                              {[item.city, item.state_or_province, item.country_name]
                                .filter(Boolean)
                                .join(", ")}
                            </span>
                          </div>
                          <Badge variant="blue">{item.category_name}</Badge>
                        </div>
                        <h4 className="mt-3 font-display text-base font-semibold text-neutral-950">
                          {item.title}
                        </h4>
                        <p className="mt-1.5 line-clamp-2 text-sm text-neutral-600">
                          {item.ai_summary || item.description}
                        </p>
                        <div className="mt-3 flex items-center justify-between text-xs text-neutral-400">
                          <span>
                            {item.anonymous
                              ? "Anonymous citizen report"
                              : item.public_attribution_name || "Public report"}
                          </span>
                          <span>{formatDateShort(item.created_at)}</span>
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>

                {/* Recurring Problem Groups */}
                <div className="lg:col-span-5 space-y-4">
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-neutral-500">
                    Recurring Problem Groups
                  </h3>
                  {explore.problemGroups.length === 0 ? (
                    <Card className="bg-white">
                      <CardContent className="p-6 text-sm text-neutral-500">
                        Groups appear publicly once at least {explore.minGroupSize}{" "}
                        semantically related submissions occur in the same country.
                      </CardContent>
                    </Card>
                  ) : (
                    explore.problemGroups.slice(0, 4).map((grp) => (
                      <Card key={grp.id} className="bg-white">
                        <CardContent className="p-5">
                          <div className="flex items-center justify-between gap-2">
                            <Badge variant="outline">
                              <Layers className="h-3 w-3 text-blue-600" />
                              {grp.submission_count} related reports
                            </Badge>
                            <span className="text-xs text-neutral-500">
                              {grp.country_name}
                            </span>
                          </div>
                          <h4 className="mt-3 font-display text-base font-semibold text-neutral-950">
                            {grp.title}
                          </h4>
                          <p className="mt-1.5 text-sm text-neutral-600">
                            {grp.group_summary}
                          </p>
                        </CardContent>
                      </Card>
                    ))
                  )}
                </div>
              </div>
            )}
          </div>
        </section>

        {/* MISSION SECTION */}
        <section className="bg-white py-20 sm:py-24">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="grid grid-cols-1 gap-12 lg:grid-cols-12 lg:items-center">
              <div className="lg:col-span-7 space-y-5">
                <p className="text-xs font-semibold uppercase tracking-widest text-blue-600">
                  Our Mission
                </p>
                <h2 className="font-display text-3xl font-bold tracking-tight text-neutral-950 sm:text-4xl">
                  Collective civic evidence that is harder to overlook.
                </h2>
                <p className="text-base leading-relaxed text-neutral-600">
                  Individual complaints often disappear into disconnected inbox
                  queues. LAUE exists to gather lived daily challenges from
                  ordinary people worldwide, preserve their original voice, and
                  surface recurring structural patterns for public-interest
                  researchers, NGOs, municipalities, and public agencies.
                </p>
                <p className="text-sm leading-relaxed text-neutral-500">
                  {MISSION_DISCLAIMER}
                </p>
                <div className="pt-2 flex flex-wrap gap-3">
                  <Link
                    href={`/mission${countryQuery}`}
                    className="inline-flex h-10 items-center justify-center rounded-lg border border-neutral-200 bg-white px-5 text-sm font-medium text-neutral-950 hover:bg-neutral-50"
                  >
                    Read our mission
                  </Link>
                  <Link
                    href="/about"
                    className="inline-flex h-10 items-center justify-center rounded-lg px-4 text-sm font-medium text-neutral-600 hover:text-neutral-950"
                  >
                    About LAUE
                  </Link>
                </div>
              </div>

              <div className="lg:col-span-5">
                <Card className="border-neutral-200 bg-neutral-50/60">
                  <CardContent className="p-7 space-y-5">
                    <div className="flex items-start gap-3">
                      <ShieldCheck className="mt-0.5 h-5 w-5 text-blue-600 shrink-0" />
                      <div>
                        <h3 className="text-sm font-semibold text-neutral-950">
                          Privacy by architecture
                        </h3>
                        <p className="mt-1 text-xs leading-relaxed text-neutral-600">
                          No user account required. Anonymous reporting hides
                          personal attribution, and private data is never exposed.
                        </p>
                      </div>
                    </div>
                    <div className="flex items-start gap-3">
                      <Globe2 className="mt-0.5 h-5 w-5 text-blue-600 shrink-0" />
                      <div>
                        <h3 className="text-sm font-semibold text-neutral-950">
                          Country-isolated &amp; global views
                        </h3>
                        <p className="mt-1 text-xs leading-relaxed text-neutral-600">
                          Switch instantly between LAUE — All Countries and any
                          ISO 3166-1 alpha-2 nation for state, district, and
                          city intelligence.
                        </p>
                      </div>
                    </div>
                    <div className="flex items-start gap-3">
                      <CheckCircle2 className="mt-0.5 h-5 w-5 text-blue-600 shrink-0" />
                      <div>
                        <h3 className="text-sm font-semibold text-neutral-950">
                          Human-reviewed reporting
                        </h3>
                        <p className="mt-1 text-xs leading-relaxed text-neutral-600">
                          AI assists with grouping and summaries; administrators
                          review classifications and explicitly approve reports
                          before external sharing.
                        </p>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </div>
            </div>
          </div>
        </section>
      </main>

      <SiteFooter />
    </div>
  );
}

export default function HomePage({
  searchParams,
}: {
  searchParams: Promise<{ country?: string }>;
}) {
  return (
    <Suspense fallback={<HomepageSkeleton />}>
      <HomeContent searchParams={searchParams} />
    </Suspense>
  );
}
