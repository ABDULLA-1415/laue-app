import { Suspense } from "react";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import { ExploreClient } from "@/components/explore-client";
import { resolveServerCountrySelection } from "@/lib/country-context";
import { getActiveCategories, getExploreData } from "@/lib/data/public-queries";

async function ExploreContent({
  searchParams,
}: {
  searchParams: Promise<{
    country?: string;
    search?: string;
    category?: string;
    state?: string;
    district?: string;
    city?: string;
    page?: string;
  }>;
}) {
  const sp = await searchParams;
  const activeCountry = await resolveServerCountrySelection(sp.country);
  const page = Math.max(1, Number(sp.page || "1") || 1);

  const [categories, exploreData] = await Promise.all([
    getActiveCategories(),
    getExploreData({
      countrySelection: activeCountry,
      search: sp.search || "",
      categorySlug: sp.category || "",
      state: sp.state || "",
      district: sp.district || "",
      city: sp.city || "",
      page,
      pageSize: 12,
    }),
  ]);

  return (
    <div className="flex min-h-screen flex-col bg-neutral-50/40">
      <SiteHeader activeCountry={activeCountry} />
      <main className="flex-1 py-10 sm:py-14">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <ExploreClient
            key={`${activeCountry}|${sp.search || ""}|${sp.category || ""}|${sp.state || ""}|${sp.district || ""}|${sp.city || ""}`}
            data={exploreData}
            categories={categories}
            initialFilters={{
              search: sp.search || "",
              category: sp.category || "",
              state: sp.state || "",
              district: sp.district || "",
              city: sp.city || "",
            }}
          />
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}

export default function ExplorePage({
  searchParams,
}: {
  searchParams: Promise<{
    country?: string;
    search?: string;
    category?: string;
    state?: string;
    district?: string;
    city?: string;
    page?: string;
  }>;
}) {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-7xl px-4 py-16 space-y-6">
          <div className="h-10 w-64 rounded-lg bg-neutral-100 animate-pulse" />
          <div className="h-44 rounded-xl bg-neutral-100 animate-pulse" />
        </div>
      }
    >
      <ExploreContent searchParams={searchParams} />
    </Suspense>
  );
}
