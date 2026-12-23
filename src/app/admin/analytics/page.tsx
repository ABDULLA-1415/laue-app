import { Suspense } from "react";
import { AdminShell } from "@/components/admin/admin-shell";
import { CategoryBarChart, TrendAreaChart } from "@/components/charts/laue-charts";
import { CountryFlag } from "@/components/country-flag";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { requireAdminPage } from "@/lib/auth/admin";
import {
  COUNTRIES,
  GLOBAL_COUNTRY_CODE,
  GLOBAL_COUNTRY_LABEL,
  getCountryDisplayName,
} from "@/lib/countries";
import { getExploreData } from "@/lib/data/public-queries";

async function AnalyticsContent({
  searchParams,
}: {
  searchParams: Promise<{ country?: string }>;
}) {
  const [session, sp] = await Promise.all([requireAdminPage(), searchParams]);
  const selected = sp.country?.toUpperCase() || GLOBAL_COUNTRY_CODE;
  const explore = await getExploreData({ countrySelection: selected, pageSize: 6 });

  return (
    <AdminShell
      adminEmail={session.adminUser.email}
      adminRole={session.adminUser.role}
      adminName={session.adminUser.full_name}
    >
      <div className="space-y-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h1 className="font-display text-2xl font-bold text-neutral-950">
              Global &amp; Country Analytics
            </h1>
            <p className="text-sm text-neutral-600">
              Live analytical breakdown for{" "}
              <strong>{getCountryDisplayName(selected)}</strong>.
            </p>
          </div>
          <form method="GET" className="flex gap-2">
            <select
              name="country"
              defaultValue={selected}
              className="h-9 rounded-lg border border-neutral-200 bg-white px-3 text-sm"
            >
              <option value={GLOBAL_COUNTRY_CODE}>{GLOBAL_COUNTRY_LABEL}</option>
              {COUNTRIES.map((c) => (
                <option key={c.code} value={c.code}>
                  {c.name} ({c.code})
                </option>
              ))}
            </select>
            <button
              type="submit"
              className="h-9 rounded-lg bg-neutral-950 px-3.5 text-xs font-semibold text-white cursor-pointer"
            >
              Switch Scope
            </button>
          </form>
        </div>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">
                Submissions by Category
              </CardTitle>
            </CardHeader>
            <CardContent>
              <CategoryBarChart
                data={explore.categoryBreakdown.map((c) => ({
                  name: c.category_name,
                  count: c.count,
                }))}
              />
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-base">
                14-Day Submission Volume
              </CardTitle>
            </CardHeader>
            <CardContent>
              <TrendAreaChart data={explore.trendSeries} />
            </CardContent>
          </Card>
        </div>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">
              Cross-Country Participation Table
            </CardTitle>
          </CardHeader>
          <CardContent>
            {explore.countryDistribution.length === 0 ? (
              <p className="text-sm text-neutral-500">
                No country records available yet.
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead>
                    <tr className="border-b border-neutral-200 text-xs text-neutral-500">
                      <th className="py-2 pr-4 font-medium">Country</th>
                      <th className="py-2 pr-4 font-medium">ISO Code</th>
                      <th className="py-2 pr-4 font-medium">Submissions</th>
                      <th className="py-2 font-medium">Problem Groups</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-neutral-100">
                    {explore.countryDistribution.map((row) => (
                      <tr key={row.country_code}>
                        <td className="py-2.5 pr-4 font-medium text-neutral-950">
                          <span className="inline-flex items-center gap-2">
                            <CountryFlag code={row.country_code} className="h-3.5 w-4" />
                            {row.country_name}
                          </span>
                        </td>
                        <td className="py-2.5 pr-4 font-mono text-xs text-neutral-500">
                          {row.country_code}
                        </td>
                        <td className="py-2.5 pr-4 font-semibold">
                          {row.submission_count}
                        </td>
                        <td className="py-2.5 text-neutral-600">
                          {row.group_count}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </AdminShell>
  );
}

export default function AdminAnalyticsPage({
  searchParams,
}: {
  searchParams: Promise<{ country?: string }>;
}) {
  return (
    <Suspense fallback={<div className="p-8 text-sm text-neutral-500">Loading analytics...</div>}>
      <AnalyticsContent searchParams={searchParams} />
    </Suspense>
  );
}
