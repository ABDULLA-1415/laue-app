import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ArrowLeft, Layers, MapPin } from "lucide-react";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import { CountryFlag } from "@/components/country-flag";
import { CategoryBarChart, TrendAreaChart } from "@/components/charts/laue-charts";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { DATA_DISCLAIMER } from "@/lib/constants";
import { getCountryByCode } from "@/lib/countries";
import { getExploreData } from "@/lib/data/public-queries";
import { formatDateShort } from "@/lib/utils";

async function CountryDetailContent({
  params,
}: {
  params: Promise<{ code: string }>;
}) {
  const { code } = await params;
  const country = getCountryByCode(code);
  if (!country) {
    notFound();
  }

  const data = await getExploreData({
    countrySelection: country.code,
    page: 1,
    pageSize: 10,
  });

  return (
    <div className="flex min-h-screen flex-col bg-neutral-50/40">
      <SiteHeader activeCountry={country.code} />
      <main className="flex-1 py-10 sm:py-14">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 space-y-8">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div className="space-y-2.5">
              <Link
                href="/countries"
                className="inline-flex items-center gap-1.5 text-xs font-medium text-neutral-500 hover:text-neutral-950"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                All countries overview
              </Link>
              <div className="flex items-center gap-3">
                <CountryFlag code={country.code} className="h-6 w-8" />
                <h1 className="font-display text-3xl font-bold tracking-tight text-neutral-950 sm:text-4xl">
                  {country.name}
                </h1>
                <span className="rounded border border-neutral-200 bg-white px-2 py-0.5 font-mono text-xs text-neutral-600">
                  {country.code}
                </span>
              </div>
              <p className="max-w-2xl text-sm text-neutral-600">
                Country-specific civic submissions, state/district/city trends,
                and recurring problem groups strictly filtered to {country.name}.
              </p>
            </div>

            <div className="flex gap-3">
              <Link
                href={`/explore?country=${country.code}`}
                className="inline-flex h-10 items-center justify-center rounded-lg border border-neutral-200 bg-white px-4 text-sm font-medium text-neutral-950 hover:bg-neutral-50"
              >
                Open Filter Explorer
              </Link>
              <Link
                href={`/submit?country=${country.code}`}
                className="inline-flex h-10 items-center justify-center rounded-lg bg-neutral-950 px-4 text-sm font-semibold text-white hover:bg-neutral-800"
              >
                Report Issue in {country.name}
              </Link>
            </div>
          </div>

          <p className="text-xs text-neutral-500">{DATA_DISCLAIMER}</p>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-4">
            <Card>
              <CardContent className="p-5">
                <div className="text-xs font-medium uppercase tracking-wider text-neutral-500">
                  Total Reports
                </div>
                <div className="mt-2 font-display text-3xl font-bold text-neutral-950">
                  {data.totalSubmissions}
                </div>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-5">
                <div className="text-xs font-medium uppercase tracking-wider text-neutral-500">
                  Recurring Groups
                </div>
                <div className="mt-2 font-display text-3xl font-bold text-neutral-950">
                  {data.problemGroups.length}
                </div>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-5">
                <div className="text-xs font-medium uppercase tracking-wider text-neutral-500">
                  States / Provinces
                </div>
                <div className="mt-2 font-display text-3xl font-bold text-neutral-950">
                  {data.stateBreakdown.length}
                </div>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-5">
                <div className="text-xs font-medium uppercase tracking-wider text-neutral-500">
                  Cities Reported
                </div>
                <div className="mt-2 font-display text-3xl font-bold text-neutral-950">
                  {data.cityBreakdown.length}
                </div>
              </CardContent>
            </Card>
          </div>

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle className="text-base">
                  {country.name} Categories
                </CardTitle>
              </CardHeader>
              <CardContent>
                <CategoryBarChart
                  data={data.categoryBreakdown.map((c) => ({
                    name: c.category_name,
                    count: c.count,
                  }))}
                />
              </CardContent>
            </Card>
            <Card>
              <CardHeader>
                <CardTitle className="text-base">
                  {country.name} 14-Day Trend
                </CardTitle>
              </CardHeader>
              <CardContent>
                <TrendAreaChart data={data.trendSeries} />
              </CardContent>
            </Card>
          </div>

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle className="text-base">
                  Recurring Problem Groups in {country.name}
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                {data.problemGroups.length === 0 ? (
                  <p className="text-sm text-neutral-500">
                    No recurring problem groups meet the minimum privacy
                    threshold ({data.minGroupSize}+ reports) yet.
                  </p>
                ) : (
                  data.problemGroups.map((grp) => (
                    <div
                      key={grp.id}
                      className="rounded-lg border border-neutral-200 p-4 space-y-1.5"
                    >
                      <div className="flex items-center justify-between">
                        <Badge variant="blue">
                          <Layers className="h-3 w-3" />
                          {grp.submission_count} reports
                        </Badge>
                        <span className="text-xs text-neutral-500">
                          {grp.category_name}
                        </span>
                      </div>
                      <h3 className="text-sm font-semibold text-neutral-950">
                        {grp.title}
                      </h3>
                      <p className="text-xs text-neutral-600">
                        {grp.group_summary}
                      </p>
                    </div>
                  ))
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="text-base">
                  Recent Submissions in {country.name}
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                {data.submissions.length === 0 ? (
                  <p className="text-sm text-neutral-500">
                    No submissions stored for {country.name} yet.
                  </p>
                ) : (
                  data.submissions.map((sub) => (
                    <div
                      key={sub.id}
                      className="rounded-lg border border-neutral-200 p-4 space-y-1.5"
                    >
                      <div className="flex items-center justify-between text-xs text-neutral-500">
                        <span className="inline-flex items-center gap-1">
                          <MapPin className="h-3 w-3" />
                          {[sub.city, sub.district_or_region, sub.state_or_province]
                            .filter(Boolean)
                            .join(", ") || country.name}
                        </span>
                        <span>{formatDateShort(sub.created_at)}</span>
                      </div>
                      <h3 className="text-sm font-semibold text-neutral-950">
                        {sub.title}
                      </h3>
                      <p className="text-xs text-neutral-600">
                        {sub.ai_summary || sub.description}
                      </p>
                    </div>
                  ))
                )}
              </CardContent>
            </Card>
          </div>
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}

export default function CountryOverviewDetailPage({
  params,
}: {
  params: Promise<{ code: string }>;
}) {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-7xl px-4 py-16">
          <div className="h-64 rounded-xl bg-neutral-100 animate-pulse" />
        </div>
      }
    >
      <CountryDetailContent params={params} />
    </Suspense>
  );
}
