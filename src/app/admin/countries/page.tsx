import Link from "next/link";
import { Suspense } from "react";
import { Globe2 } from "lucide-react";
import { AdminShell } from "@/components/admin/admin-shell";
import { CountryFlag } from "@/components/country-flag";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { requireAdminPage } from "@/lib/auth/admin";
import {
  COUNTRIES,
  GLOBAL_COUNTRY_CODE,
  GLOBAL_COUNTRY_LABEL,
  getCountryDisplayName,
  isValidIsoCountryCode,
} from "@/lib/countries";
import { getExploreData } from "@/lib/data/public-queries";

async function AdminCountriesContent({
  searchParams,
}: {
  searchParams: Promise<{ country?: string; state?: string; district?: string; city?: string }>;
}) {
  const [session, sp] = await Promise.all([requireAdminPage(), searchParams]);
  const selected = isValidIsoCountryCode(sp.country)
    ? sp.country.toUpperCase()
    : GLOBAL_COUNTRY_CODE;

  const data = await getExploreData({
    countrySelection: selected,
    state: sp.state || "",
    district: sp.district || "",
    city: sp.city || "",
    pageSize: 15,
  });

  const distByCode = new Map(
    data.countryDistribution.map((d) => [d.country_code, d])
  );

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
              Country Management
            </h1>
            <p className="text-sm text-neutral-600">
              Inspect global trends via {GLOBAL_COUNTRY_LABEL} or filter into
              any country&apos;s states, districts, and cities.
            </p>
          </div>

          <form method="GET" className="flex flex-wrap gap-2">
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
            {selected !== GLOBAL_COUNTRY_CODE && (
              <>
                <input
                  type="text"
                  name="state"
                  defaultValue={sp.state || ""}
                  placeholder="State / Province"
                  className="h-9 rounded-lg border border-neutral-200 bg-white px-3 text-sm"
                />
                <input
                  type="text"
                  name="district"
                  defaultValue={sp.district || ""}
                  placeholder="District"
                  className="h-9 rounded-lg border border-neutral-200 bg-white px-3 text-sm"
                />
                <input
                  type="text"
                  name="city"
                  defaultValue={sp.city || ""}
                  placeholder="City"
                  className="h-9 rounded-lg border border-neutral-200 bg-white px-3 text-sm"
                />
              </>
            )}
            <button
              type="submit"
              className="h-9 rounded-lg bg-neutral-950 px-4 text-xs font-semibold text-white hover:bg-neutral-800 cursor-pointer"
            >
              Inspect
            </button>
          </form>
        </div>

        {/* Active Scope Summary */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle className="flex items-center gap-2 text-base">
              <CountryFlag code={selected} />
              <span>{getCountryDisplayName(selected)}</span>
            </CardTitle>
            <Link
              href={`/admin/submissions${
                selected !== GLOBAL_COUNTRY_CODE ? `?country=${selected}` : ""
              }`}
              className="text-xs font-medium text-blue-600 hover:underline"
            >
              Open in Submission Manager →
            </Link>
          </CardHeader>
          <CardContent className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div className="rounded-lg border border-neutral-100 bg-neutral-50/70 p-4">
              <div className="text-xs text-neutral-500">Total Reports</div>
              <div className="mt-1 font-display text-2xl font-bold text-neutral-950">
                {data.totalSubmissions}
              </div>
            </div>
            <div className="rounded-lg border border-neutral-100 bg-neutral-50/70 p-4">
              <div className="text-xs text-neutral-500">Recurring Clusters</div>
              <div className="mt-1 font-display text-2xl font-bold text-neutral-950">
                {data.problemGroups.length}
              </div>
            </div>
            <div className="rounded-lg border border-neutral-100 bg-neutral-50/70 p-4">
              <div className="text-xs text-neutral-500">
                {selected === GLOBAL_COUNTRY_CODE
                  ? "Active Countries"
                  : "States / Regions"}
              </div>
              <div className="mt-1 font-display text-2xl font-bold text-neutral-950">
                {selected === GLOBAL_COUNTRY_CODE
                  ? data.totalCountriesWithReports
                  : data.stateBreakdown.length}
              </div>
            </div>
          </CardContent>
        </Card>

        {/* All Supported Countries Directory */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <Globe2 className="h-4 w-4 text-blue-600" />
              Supported ISO 3166-1 alpha-2 Countries ({COUNTRIES.length})
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
              {COUNTRIES.map((c) => {
                const stats = distByCode.get(c.code);
                return (
                  <Link
                    key={c.code}
                    href={`/admin/countries?country=${c.code}`}
                    className="flex items-center justify-between rounded-lg border border-neutral-200 px-3 py-2 text-xs hover:border-blue-500"
                  >
                    <span className="flex items-center gap-2 min-w-0">
                      <CountryFlag code={c.code} className="h-3.5 w-4" />
                      <span className="truncate font-medium text-neutral-900">
                        {c.name}
                      </span>
                    </span>
                    <Badge variant={stats?.submission_count ? "blue" : "outline"}>
                      {stats?.submission_count ?? 0}
                    </Badge>
                  </Link>
                );
              })}
            </div>
          </CardContent>
        </Card>
      </div>
    </AdminShell>
  );
}

export default function AdminCountriesPage({
  searchParams,
}: {
  searchParams: Promise<{ country?: string; state?: string; district?: string; city?: string }>;
}) {
  return (
    <Suspense fallback={<div className="p-8 text-sm text-neutral-500">Loading countries...</div>}>
      <AdminCountriesContent searchParams={searchParams} />
    </Suspense>
  );
}
