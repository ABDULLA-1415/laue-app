import Link from "next/link";
import { Suspense } from "react";
import {
  AlertCircle,
  ArrowRight,
  Building2,
  FileSpreadsheet,
  Globe2,
  Inbox,
  Sparkles,
} from "lucide-react";
import { AdminShell } from "@/components/admin/admin-shell";
import { CountryFlag } from "@/components/country-flag";
import { CategoryBarChart } from "@/components/charts/laue-charts";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { requireAdminPage } from "@/lib/auth/admin";
import {
  COUNTRIES,
  GLOBAL_COUNTRY_CODE,
  GLOBAL_COUNTRY_LABEL,
  getCountryDisplayName,
} from "@/lib/countries";
import { getAdminOverviewData } from "@/lib/data/admin-queries";
import { formatDateShort } from "@/lib/utils";

async function DashboardContent({
  searchParams,
}: {
  searchParams: Promise<{ country?: string; error?: string }>;
}) {
  const [session, sp] = await Promise.all([requireAdminPage(), searchParams]);
  const selectedCountry = sp.country?.toUpperCase() || GLOBAL_COUNTRY_CODE;
  const overview = await getAdminOverviewData(selectedCountry);

  return (
    <AdminShell
      adminEmail={session.adminUser.email}
      adminRole={session.adminUser.role}
      adminName={session.adminUser.full_name}
    >
      <div className="space-y-8">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h1 className="font-display text-2xl font-bold tracking-tight text-neutral-950 sm:text-3xl">
              Overview
            </h1>
            <p className="mt-1 text-sm text-neutral-600">
              Viewing{" "}
              <span className="font-semibold text-neutral-950">
                {getCountryDisplayName(selectedCountry)}
              </span>
              . Monitor submissions, AI triage health, and geographic coverage.
            </p>
          </div>

          <form method="GET" className="flex items-center gap-2">
            <select
              name="country"
              defaultValue={selectedCountry}
              aria-label="Filter dashboard by country"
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
              className="h-9 rounded-lg bg-neutral-950 px-3.5 text-xs font-semibold text-white hover:bg-neutral-800 cursor-pointer"
            >
              Apply
            </button>
          </form>
        </div>

        {sp.error === "forbidden" && (
          <div className="flex items-center gap-2 rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">
            <AlertCircle className="h-4 w-4 text-amber-700" />
            SUPER_ADMIN role is required to open Administrator User management.
          </div>
        )}

        {!overview ? (
          <Card>
            <CardContent className="p-8 text-sm text-neutral-600">
              Database connection unavailable. Verify Supabase environment variables.
            </CardContent>
          </Card>
        ) : (
          <>
            {/* Top KPI Cards */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <Card>
                <CardContent className="p-5">
                  <div className="flex items-center justify-between text-xs font-medium text-neutral-500">
                    <span>Worldwide Submissions</span>
                    <Globe2 className="h-4 w-4 text-blue-600" />
                  </div>
                  <div className="mt-2 font-display text-3xl font-bold text-neutral-950">
                    {overview.worldwideSubmissions}
                  </div>
                  <div className="mt-1 text-xs text-neutral-500">
                    {overview.scopedSubmissions} in current scope
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardContent className="p-5">
                  <div className="flex items-center justify-between text-xs font-medium text-neutral-500">
                    <span>New / Pending Review</span>
                    <Inbox className="h-4 w-4 text-blue-600" />
                  </div>
                  <div className="mt-2 font-display text-3xl font-bold text-neutral-950">
                    {overview.newSubmissionsCount}
                  </div>
                  <div className="mt-1 text-xs text-neutral-500">
                    {overview.statusCounts.reviewed} reviewed
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardContent className="p-5">
                  <div className="flex items-center justify-between text-xs font-medium text-neutral-500">
                    <span>AI Processing Status</span>
                    <Sparkles className="h-4 w-4 text-blue-600" />
                  </div>
                  <div className="mt-2 font-display text-3xl font-bold text-neutral-950">
                    {overview.aiStatusCounts.completed}
                  </div>
                  <div className="mt-1 text-xs text-neutral-500">
                    {overview.aiStatusCounts.pending} pending •{" "}
                    {overview.aiStatusCounts.failed} failed
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardContent className="p-5">
                  <div className="flex items-center justify-between text-xs font-medium text-neutral-500">
                    <span>Reports &amp; Orgs</span>
                    <FileSpreadsheet className="h-4 w-4 text-blue-600" />
                  </div>
                  <div className="mt-2 font-display text-3xl font-bold text-neutral-950">
                    {overview.reportsCount}
                  </div>
                  <div className="mt-1 flex items-center gap-1 text-xs text-neutral-500">
                    <Building2 className="h-3 w-3" />
                    {overview.organizationsCount} organizations tracked
                  </div>
                </CardContent>
              </Card>
            </div>

            {/* Chart & Country Distribution */}
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
              <Card className="lg:col-span-7">
                <CardHeader>
                  <CardTitle className="text-base">
                    Most Reported Categories
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <CategoryBarChart data={overview.topCategories} />
                </CardContent>
              </Card>

              <Card className="lg:col-span-5">
                <CardHeader className="flex flex-row items-center justify-between">
                  <CardTitle className="text-base">
                    Geographic Distribution
                  </CardTitle>
                  <Link
                    href="/admin/countries"
                    className="text-xs font-medium text-blue-600 hover:underline"
                  >
                    All countries →
                  </Link>
                </CardHeader>
                <CardContent className="space-y-2.5">
                  {overview.countryDistribution.length === 0 ? (
                    <p className="text-sm text-neutral-500">
                      No submissions recorded yet.
                    </p>
                  ) : (
                    overview.countryDistribution.slice(0, 8).map((c) => (
                      <Link
                        key={c.country_code}
                        href={`/admin/dashboard?country=${c.country_code}`}
                        className="flex items-center justify-between rounded-lg border border-neutral-100 px-3 py-2 text-sm hover:bg-neutral-50"
                      >
                        <span className="flex items-center gap-2">
                          <CountryFlag code={c.country_code} />
                          <span className="font-medium text-neutral-900">
                            {c.country_name}
                          </span>
                        </span>
                        <Badge variant="outline">{c.submission_count}</Badge>
                      </Link>
                    ))
                  )}
                </CardContent>
              </Card>
            </div>

            {/* Recent Submissions Table */}
            <Card>
              <CardHeader className="flex flex-row items-center justify-between">
                <CardTitle className="text-base">Recent Submissions</CardTitle>
                <Link
                  href="/admin/submissions"
                  className="inline-flex items-center gap-1 text-xs font-medium text-blue-600 hover:underline"
                >
                  Manage all submissions
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </CardHeader>
              <CardContent>
                {overview.recentSubmissions.length === 0 ? (
                  <p className="text-sm text-neutral-500">
                    No submissions in this scope yet.
                  </p>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-sm">
                      <thead>
                        <tr className="border-b border-neutral-200 text-xs text-neutral-500">
                          <th className="py-2.5 pr-4 font-medium">Title</th>
                          <th className="py-2.5 pr-4 font-medium">Country</th>
                          <th className="py-2.5 pr-4 font-medium">Category</th>
                          <th className="py-2.5 pr-4 font-medium">AI</th>
                          <th className="py-2.5 pr-4 font-medium">Review</th>
                          <th className="py-2.5 font-medium">Date</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-neutral-100">
                        {overview.recentSubmissions.map((sub) => (
                          <tr key={sub.id} className="hover:bg-neutral-50/70">
                            <td className="py-3 pr-4 font-medium text-neutral-950 max-w-xs truncate">
                              {sub.title}
                            </td>
                            <td className="py-3 pr-4 text-xs text-neutral-600 whitespace-nowrap">
                              <span className="inline-flex items-center gap-1.5">
                                <CountryFlag code={sub.country_code} className="h-3 w-4" />
                                {sub.country_code}
                              </span>
                            </td>
                            <td className="py-3 pr-4 text-xs text-neutral-700 whitespace-nowrap">
                              {sub.category_name}
                            </td>
                            <td className="py-3 pr-4">
                              <Badge
                                variant={
                                  sub.ai_status === "completed"
                                    ? "success"
                                    : sub.ai_status === "failed"
                                      ? "danger"
                                      : "warning"
                                }
                              >
                                {sub.ai_status}
                              </Badge>
                            </td>
                            <td className="py-3 pr-4">
                              <Badge variant="outline">{sub.status}</Badge>
                            </td>
                            <td className="py-3 text-xs text-neutral-500 whitespace-nowrap">
                              {formatDateShort(sub.created_at)}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </CardContent>
            </Card>
          </>
        )}
      </div>
    </AdminShell>
  );
}

export default function AdminDashboardPage({
  searchParams,
}: {
  searchParams: Promise<{ country?: string; error?: string }>;
}) {
  return (
    <Suspense
      fallback={
        <div className="p-8 space-y-6">
          <div className="h-8 w-48 rounded bg-neutral-200 animate-pulse" />
          <div className="grid grid-cols-4 gap-4">
            <div className="h-28 rounded-xl bg-neutral-200 animate-pulse" />
            <div className="h-28 rounded-xl bg-neutral-200 animate-pulse" />
            <div className="h-28 rounded-xl bg-neutral-200 animate-pulse" />
            <div className="h-28 rounded-xl bg-neutral-200 animate-pulse" />
          </div>
        </div>
      }
    >
      <DashboardContent searchParams={searchParams} />
    </Suspense>
  );
}
