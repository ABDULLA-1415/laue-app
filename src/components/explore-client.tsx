"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  AlertCircle,
  Filter,
  Globe2,
  Layers,
  MapPin,
  Search,
  Sparkles,
  X,
} from "lucide-react";
import {
  COUNTRIES,
  GLOBAL_COUNTRY_CODE,
  GLOBAL_COUNTRY_LABEL,
  isValidIsoCountryCode,
} from "@/lib/countries";
import { DATA_DISCLAIMER } from "@/lib/constants";
import type { CategoryRecord, ExploreDataPayload } from "@/lib/types";
import { CountryFlag } from "@/components/country-flag";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input, Select } from "@/components/ui/input";
import { CategoryBarChart, TrendAreaChart } from "@/components/charts/laue-charts";
import { formatDateShort } from "@/lib/utils";

interface ExploreClientProps {
  data: ExploreDataPayload;
  categories: CategoryRecord[];
  initialFilters: {
    search: string;
    category: string;
    state: string;
    district: string;
    city: string;
  };
}

export function ExploreClient({
  data,
  categories,
  initialFilters,
}: ExploreClientProps) {
  const router = useRouter();
  const searchParams = useSearchParams();

  const [search, setSearch] = React.useState(initialFilters.search);
  const [category, setCategory] = React.useState(initialFilters.category);
  const [stateFilter, setStateFilter] = React.useState(initialFilters.state);
  const [districtFilter, setDistrictFilter] = React.useState(
    initialFilters.district
  );
  const [cityFilter, setCityFilter] = React.useState(initialFilters.city);

  const [locationSuggestions, setLocationSuggestions] = React.useState<{
    country: string;
    states: string[];
    cities: string[];
  }>({ country: "", states: [], cities: [] });

  const isCountryScoped = isValidIsoCountryCode(data.countrySelection);
  const stateOptions =
    isCountryScoped && locationSuggestions.country === data.countrySelection
      ? locationSuggestions.states
      : [];
  const cityOptions =
    isCountryScoped && locationSuggestions.country === data.countrySelection
      ? locationSuggestions.cities
      : [];

  // Load location autocomplete suggestions for the active country
  React.useEffect(() => {
    if (!isCountryScoped) {
      return;
    }
    let cancelled = false;
    const params = new URLSearchParams({ country: data.countrySelection });
    if (stateFilter) params.set("state", stateFilter);

    fetch(`/api/locations?${params.toString()}`)
      .then((res) => res.json())
      .then((resData) => {
        if (cancelled) return;
        const mergedStates = Array.from(
          new Set([
            ...(resData.reportedStates || []),
            ...(resData.states || []).map((s: { name: string }) => s.name),
          ])
        ) as string[];
        const mergedCities = Array.from(
          new Set([
            ...(resData.reportedCities || []),
            ...(resData.cities || []).map((c: { name: string }) => c.name),
          ])
        ) as string[];
        setLocationSuggestions({
          country: data.countrySelection,
          states: mergedStates,
          cities: mergedCities,
        });
      })
      .catch(() => {});

    return () => {
      cancelled = true;
    };
  }, [data.countrySelection, isCountryScoped, stateFilter]);

  function applyFilters(overrides?: Partial<{
    country: string;
    search: string;
    category: string;
    state: string;
    district: string;
    city: string;
    page: number;
  }>) {
    const params = new URLSearchParams(searchParams.toString());
    const nextCountry = overrides?.country ?? data.countrySelection;
    const nextSearch = overrides?.search ?? search;
    const nextCat = overrides?.category ?? category;
    const nextState = overrides?.state ?? stateFilter;
    const nextDistrict = overrides?.district ?? districtFilter;
    const nextCity = overrides?.city ?? cityFilter;
    const nextPage = overrides?.page ?? 1;

    if (!nextCountry || nextCountry === GLOBAL_COUNTRY_CODE) {
      params.delete("country");
    } else {
      params.set("country", nextCountry);
    }

    if (nextSearch.trim()) params.set("search", nextSearch.trim());
    else params.delete("search");

    if (nextCat) params.set("category", nextCat);
    else params.delete("category");

    if (nextState.trim() && nextCountry !== GLOBAL_COUNTRY_CODE) {
      params.set("state", nextState.trim());
    } else {
      params.delete("state");
    }

    if (nextDistrict.trim() && nextCountry !== GLOBAL_COUNTRY_CODE) {
      params.set("district", nextDistrict.trim());
    } else {
      params.delete("district");
    }

    if (nextCity.trim() && nextCountry !== GLOBAL_COUNTRY_CODE) {
      params.set("city", nextCity.trim());
    } else {
      params.delete("city");
    }

    if (nextPage > 1) params.set("page", String(nextPage));
    else params.delete("page");

    const qs = params.toString();
    router.push(qs ? `/explore?${qs}` : "/explore");
  }

  function clearAllFilters() {
    setSearch("");
    setCategory("");
    setStateFilter("");
    setDistrictFilter("");
    setCityFilter("");
    const qs =
      isCountryScoped ? `?country=${encodeURIComponent(data.countrySelection)}` : "";
    router.push(`/explore${qs}`);
  }

  const totalPages = Math.max(
    1,
    Math.ceil(data.totalMatchingSubmissions / data.pageSize)
  );

  return (
    <div className="space-y-8">
      {/* Header & Scope */}
      <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
        <div className="space-y-2">
          <div className="inline-flex items-center gap-2 rounded-full border border-neutral-200 bg-white px-3 py-1 text-xs font-medium text-neutral-700">
            <CountryFlag code={data.countrySelection} />
            <span>{data.countryLabel}</span>
          </div>
          <h1 className="font-display text-3xl font-bold tracking-tight text-neutral-950 sm:text-4xl">
            {isCountryScoped
              ? `${data.countryLabel} Civic Issues`
              : "Explore Global Civic Issues"}
          </h1>
          <p className="max-w-2xl text-sm text-neutral-600">
            {isCountryScoped
              ? `Real-time reports, state/district/city trends, and AI-grouped recurring issues filtered strictly to ${data.countryLabel}.`
              : "Worldwide aggregated insights across all participating countries. Use the country selector to zoom into any nation."}
          </p>
        </div>

        <Button asChild size="default">
          <Link
            href={
              isCountryScoped
                ? `/submit?country=${data.countrySelection}`
                : "/submit"
            }
          >
            Share a Problem
          </Link>
        </Button>
      </div>

      {/* Transparency & Privacy Notice */}
      <div className="flex items-start gap-3 rounded-xl border border-blue-200/80 bg-blue-50/50 px-4 py-3 text-xs leading-relaxed text-blue-950">
        <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-blue-600" />
        <div>
          <strong className="font-semibold">Public Data Transparency:</strong>{" "}
          {DATA_DISCLAIMER} Aggregated geographic groupings and recurring themes
          apply a minimum group size safeguard ({data.minGroupSize}+ reports) to
          protect community privacy.
        </div>
      </div>

      {/* KPI Row */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <Card>
          <CardContent className="p-5">
            <div className="text-xs font-medium uppercase tracking-wider text-neutral-500">
              {isCountryScoped ? "Country Submissions" : "Global Submissions"}
            </div>
            <div className="mt-2 font-display text-3xl font-bold text-neutral-950">
              {data.totalSubmissions.toLocaleString()}
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-5">
            <div className="text-xs font-medium uppercase tracking-wider text-neutral-500">
              Recurring Problem Groups
            </div>
            <div className="mt-2 font-display text-3xl font-bold text-neutral-950">
              {data.problemGroups.length.toLocaleString()}
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-5">
            <div className="text-xs font-medium uppercase tracking-wider text-neutral-500">
              {isCountryScoped
                ? "States / Provinces Active"
                : "Countries Represented"}
            </div>
            <div className="mt-2 font-display text-3xl font-bold text-neutral-950">
              {isCountryScoped
                ? data.stateBreakdown.length.toLocaleString()
                : data.totalCountriesWithReports.toLocaleString()}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Filter Bar */}
      <Card>
        <CardContent className="p-5">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              applyFilters({ page: 1 });
            }}
            className="space-y-4"
          >
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-neutral-600">
                <Filter className="h-3.5 w-3.5 text-blue-600" />
                Filter &amp; Search
              </span>
              {(search || category || stateFilter || districtFilter || cityFilter) && (
                <button
                  type="button"
                  onClick={clearAllFilters}
                  className="inline-flex items-center gap-1 text-xs font-medium text-neutral-500 hover:text-neutral-950 cursor-pointer"
                >
                  <X className="h-3.5 w-3.5" />
                  Clear filters
                </button>
              )}
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <div className="relative">
                <Search className="absolute left-3 top-3 h-4 w-4 text-neutral-400" />
                <Input
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search keywords or issue..."
                  className="pl-9"
                />
              </div>

              <Select
                value={data.countrySelection}
                onChange={(e) => {
                  const val = e.target.value;
                  fetch("/api/country", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ countryCode: val }),
                  }).finally(() => {
                    applyFilters({
                      country: val,
                      state: "",
                      district: "",
                      city: "",
                      page: 1,
                    });
                  });
                }}
                aria-label="Filter by country"
              >
                <option value={GLOBAL_COUNTRY_CODE}>
                  {GLOBAL_COUNTRY_LABEL}
                </option>
                {COUNTRIES.map((c) => (
                  <option key={c.code} value={c.code}>
                    {c.name} ({c.code})
                  </option>
                ))}
              </Select>

              <Select
                value={category}
                onChange={(e) => {
                  setCategory(e.target.value);
                  applyFilters({ category: e.target.value, page: 1 });
                }}
                aria-label="Filter by category"
              >
                <option value="">All Categories</option>
                {categories.map((cat) => (
                  <option key={cat.slug} value={cat.slug}>
                    {cat.name}
                  </option>
                ))}
              </Select>

              <Button type="submit" variant="default">
                Apply Filters
              </Button>
            </div>

            {isCountryScoped && (
              <div className="grid grid-cols-1 gap-3 pt-1 sm:grid-cols-3">
                <div>
                  <Input
                    value={stateFilter}
                    onChange={(e) => setStateFilter(e.target.value)}
                    list="explore-states"
                    placeholder="Filter by state / province..."
                  />
                  <datalist id="explore-states">
                    {stateOptions.map((st) => (
                      <option key={st} value={st} />
                    ))}
                  </datalist>
                </div>
                <Input
                  value={districtFilter}
                  onChange={(e) => setDistrictFilter(e.target.value)}
                  placeholder="Filter by district / region..."
                />
                <div>
                  <Input
                    value={cityFilter}
                    onChange={(e) => setCityFilter(e.target.value)}
                    list="explore-cities"
                    placeholder="Filter by city / town..."
                  />
                  <datalist id="explore-cities">
                    {cityOptions.slice(0, 250).map((ct) => (
                      <option key={ct} value={ct} />
                    ))}
                  </datalist>
                </div>
              </div>
            )}
          </form>
        </CardContent>
      </Card>

      {/* Analytics Charts */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="text-base">
              Category Distribution ({data.countryLabel})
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
              14-Day Reporting Trend ({data.countryLabel})
            </CardTitle>
          </CardHeader>
          <CardContent>
            <TrendAreaChart data={data.trendSeries} />
          </CardContent>
        </Card>
      </div>

      {/* Country-wise Distribution OR State/District/City Breakdown */}
      {!isCountryScoped ? (
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle className="text-base">
              Country-Wise Distribution
            </CardTitle>
            <Link
              href="/countries"
              className="text-xs font-medium text-blue-600 hover:text-blue-700"
            >
              View all countries →
            </Link>
          </CardHeader>
          <CardContent>
            {data.countryDistribution.length === 0 ? (
              <p className="text-sm text-neutral-500">
                No country distributions recorded yet.
              </p>
            ) : (
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
                {data.countryDistribution.slice(0, 12).map((item) => (
                  <Link
                    key={item.country_code}
                    href={`/explore?country=${item.country_code}`}
                    className="flex items-center justify-between rounded-lg border border-neutral-200 p-3.5 transition-colors hover:border-blue-500 hover:bg-blue-50/30"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <CountryFlag code={item.country_code} />
                      <span className="truncate text-sm font-medium text-neutral-950">
                        {item.country_name}
                      </span>
                    </div>
                    <Badge variant="outline">{item.submission_count}</Badge>
                  </Link>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          {[
            {
              title: "State / Province Trends",
              items: data.stateBreakdown,
              key: "state" as const,
            },
            {
              title: "District / Region Trends",
              items: data.districtBreakdown,
              key: "district" as const,
            },
            {
              title: "City / Town Trends",
              items: data.cityBreakdown,
              key: "city" as const,
            },
          ].map((panel) => (
            <Card key={panel.title}>
              <CardHeader className="pb-3">
                <CardTitle className="text-sm">{panel.title}</CardTitle>
              </CardHeader>
              <CardContent className="space-y-2">
                {panel.items.length === 0 ? (
                  <p className="text-xs text-neutral-500">
                    Waiting for {data.minGroupSize}+ reports in a single locality.
                  </p>
                ) : (
                  panel.items.slice(0, 8).map((loc) => (
                    <button
                      key={loc.name}
                      type="button"
                      onClick={() => {
                        if (panel.key === "state") setStateFilter(loc.name);
                        if (panel.key === "district")
                          setDistrictFilter(loc.name);
                        if (panel.key === "city") setCityFilter(loc.name);
                        applyFilters({ [panel.key]: loc.name, page: 1 });
                      }}
                      className="flex w-full items-center justify-between rounded-md px-2.5 py-1.5 text-left text-xs transition-colors hover:bg-neutral-50 cursor-pointer"
                    >
                      <span className="truncate font-medium text-neutral-800">
                        {loc.name}
                      </span>
                      <span className="font-mono text-neutral-500">
                        {loc.count}
                      </span>
                    </button>
                  ))
                )}
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* Frequently Reported Problem Groups */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-xl font-bold text-neutral-950">
            Frequently Reported Problem Groups
          </h2>
          <span className="text-xs text-neutral-500">
            AI semantic &amp; geographic clustering
          </span>
        </div>

        {data.problemGroups.length === 0 ? (
          <Card className="border-dashed">
            <CardContent className="p-8 text-center text-sm text-neutral-500">
              No recurring problem groups meet the minimum privacy threshold (
              {data.minGroupSize}+ related submissions) in this filter view yet.
            </CardContent>
          </Card>
        ) : (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
            {data.problemGroups.map((grp) => (
              <Card key={grp.id}>
                <CardContent className="p-5 space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <Badge variant="blue">
                      <Layers className="h-3 w-3" />
                      {grp.submission_count} submissions
                    </Badge>
                    <span className="inline-flex items-center gap-1.5 text-xs text-neutral-500">
                      <CountryFlag code={grp.country_code} className="h-3 w-4" />
                      {grp.country_name}
                    </span>
                  </div>
                  <h3 className="font-display text-base font-semibold text-neutral-950">
                    {grp.title}
                  </h3>
                  <p className="text-xs leading-relaxed text-neutral-600">
                    {grp.group_summary}
                  </p>
                  <div className="flex flex-wrap items-center gap-1.5 pt-1">
                    {grp.category_name && (
                      <Badge variant="outline">{grp.category_name}</Badge>
                    )}
                    <span className="inline-flex items-center gap-1 text-[11px] text-neutral-400">
                      <MapPin className="h-3 w-3" />
                      {[grp.city, grp.district_or_region, grp.state_or_province]
                        .filter(Boolean)
                        .join(", ") || grp.country_name}
                    </span>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>

      {/* Recently Reported Issues Feed */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-xl font-bold text-neutral-950">
            Recently Reported Issues ({data.totalMatchingSubmissions})
          </h2>
        </div>

        {data.submissions.length === 0 ? (
          <Card className="border-dashed">
            <CardContent className="flex flex-col items-center justify-center p-12 text-center">
              <Globe2 className="h-9 w-9 text-neutral-300" />
              <h3 className="mt-3 font-display text-base font-semibold text-neutral-950">
                No matching reports found
              </h3>
              <p className="mt-1 max-w-md text-xs text-neutral-500">
                {data.configured
                  ? "Try clearing search filters or switching the country selector."
                  : "Supabase environment variables are not configured yet."}
              </p>
            </CardContent>
          </Card>
        ) : (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {data.submissions.map((item) => (
              <Card key={item.id} className="overflow-hidden">
                <CardContent className="p-5 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2 text-xs font-medium text-neutral-700">
                      <CountryFlag code={item.country_code} />
                      <span>
                        {[
                          item.city,
                          item.district_or_region,
                          item.state_or_province,
                          item.country_name,
                        ]
                          .filter(Boolean)
                          .join(", ")}
                      </span>
                    </div>
                    <Badge variant="blue">{item.category_name}</Badge>
                  </div>

                  <h3 className="font-display text-base font-semibold text-neutral-950">
                    {item.title}
                  </h3>

                  {item.ai_summary ? (
                    <div className="rounded-lg border border-neutral-100 bg-neutral-50/70 p-3 space-y-1">
                      <div className="inline-flex items-center gap-1 text-[11px] font-semibold uppercase tracking-wider text-blue-600">
                        <Sparkles className="h-3 w-3" />
                        AI Summary
                      </div>
                      <p className="text-xs leading-relaxed text-neutral-700">
                        {item.ai_summary}
                      </p>
                    </div>
                  ) : (
                    <p className="line-clamp-3 text-sm leading-relaxed text-neutral-600">
                      {item.description}
                    </p>
                  )}

                  {item.image_url && (
                    <div className="overflow-hidden rounded-lg border border-neutral-200">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={item.image_url}
                        alt={item.title}
                        className="h-44 w-full object-cover"
                      />
                    </div>
                  )}

                  {item.ai_keywords.length > 0 && (
                    <div className="flex flex-wrap gap-1.5">
                      {item.ai_keywords.slice(0, 5).map((kw) => (
                        <span
                          key={kw}
                          className="rounded bg-neutral-100 px-2 py-0.5 text-[11px] text-neutral-600"
                        >
                          #{kw}
                        </span>
                      ))}
                    </div>
                  )}

                  <div className="flex items-center justify-between border-t border-neutral-100 pt-3 text-xs text-neutral-400">
                    <span>
                      {item.anonymous
                        ? "Anonymous citizen report"
                        : item.public_attribution_name || "Public attribution"}
                    </span>
                    <span>{formatDateShort(item.created_at)}</span>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="flex items-center justify-between pt-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={data.page <= 1}
              onClick={() => applyFilters({ page: data.page - 1 })}
            >
              Previous
            </Button>
            <span className="text-xs text-neutral-500">
              Page {data.page} of {totalPages}
            </span>
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={data.page >= totalPages}
              onClick={() => applyFilters({ page: data.page + 1 })}
            >
              Next
            </Button>
          </div>
        )}
      </div>
    </div>
  );
}
