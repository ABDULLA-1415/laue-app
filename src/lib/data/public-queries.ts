import { DEFAULT_CATEGORIES } from "@/lib/constants";
import {
  GLOBAL_COUNTRY_CODE,
  getCountryDisplayName,
  isValidIsoCountryCode,
  normalizeCountrySelection,
} from "@/lib/countries";
import { isSupabaseConfigured } from "@/lib/env";
import { createAdminClient } from "@/lib/supabase/admin";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import type {
  CategoryDistributionItem,
  CategoryRecord,
  CountryDistributionItem,
  ExploreDataPayload,
  LocationBreakdownItem,
  ProblemGroupRecord,
  PublicSubmissionItem,
  TrendPoint,
} from "@/lib/types";

export async function getActiveCategories(): Promise<CategoryRecord[]> {
  const client = createAdminClient() ?? (await createServerSupabaseClient());
  if (client) {
    const { data, error } = await client
      .from("categories")
      .select("id, slug, name, description, icon, is_active, sort_order, created_at")
      .eq("is_active", true)
      .order("sort_order", { ascending: true })
      .order("name", { ascending: true });

    if (!error && data && data.length > 0) {
      return data as CategoryRecord[];
    }
  }

  return DEFAULT_CATEGORIES.map((c) => ({
    id: c.slug,
    slug: c.slug,
    name: c.name,
    description: c.description,
    icon: c.icon,
    is_active: true,
    sort_order: c.sortOrder,
    created_at: new Date(0).toISOString(),
  }));
}

export async function getPrivacyMinGroupSize(): Promise<number> {
  const admin = createAdminClient();
  if (!admin) return 2;
  const { data } = await admin
    .from("platform_settings")
    .select("value")
    .eq("key", "privacy_min_group_size")
    .maybeSingle();

  const parsed = Number(data?.value);
  return Number.isFinite(parsed) && parsed >= 1 ? Math.floor(parsed) : 2;
}

export interface ExploreFilterParams {
  countrySelection?: string | null;
  search?: string | null;
  categorySlug?: string | null;
  state?: string | null;
  district?: string | null;
  city?: string | null;
  page?: number;
  pageSize?: number;
}

function buildLocationCounts(
  rows: Record<string, unknown>[],
  field: "state_or_province" | "district_or_region" | "city",
  minThreshold: number
): LocationBreakdownItem[] {
  const counts = new Map<string, number>();
  for (const row of rows) {
    const val = typeof row[field] === "string" ? row[field].trim() : "";
    if (!val) continue;
    counts.set(val, (counts.get(val) || 0) + 1);
  }
  return Array.from(counts.entries())
    .filter(([, count]) => count >= minThreshold)
    .map(([name, count]) => ({ name, count }))
    .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name))
    .slice(0, 16);
}

function buildTrendSeries(rows: { created_at: string }[], days = 14): TrendPoint[] {
  if (rows.length === 0) return [];
  const counts = new Map<string, number>();
  const now = new Date();
  for (let i = days - 1; i >= 0; i--) {
    const d = new Date(now);
    d.setUTCDate(now.getUTCDate() - i);
    const key = d.toISOString().slice(0, 10);
    counts.set(key, 0);
  }
  for (const row of rows) {
    const key = row.created_at?.slice(0, 10);
    if (key && counts.has(key)) {
      counts.set(key, (counts.get(key) || 0) + 1);
    }
  }
  return Array.from(counts.entries()).map(([date, count]) => ({
    date,
    count,
  }));
}

export async function getExploreData(
  params: ExploreFilterParams = {}
): Promise<ExploreDataPayload> {
  const countrySelection = normalizeCountrySelection(params.countrySelection);
  const countryLabel = getCountryDisplayName(countrySelection);
  const page = Math.max(1, params.page || 1);
  const pageSize = Math.min(24, Math.max(6, params.pageSize || 12));

  const admin = createAdminClient();
  const categories = await getActiveCategories();
  const categoryById = new Map(categories.map((c) => [c.id, c]));
  const categoryBySlug = new Map(categories.map((c) => [c.slug, c]));

  if (!admin || !isSupabaseConfigured()) {
    return {
      configured: false,
      countrySelection,
      countryLabel,
      minGroupSize: 2,
      totalSubmissions: 0,
      totalCountriesWithReports: 0,
      totalPublicGroups: 0,
      submissions: [],
      totalMatchingSubmissions: 0,
      page,
      pageSize,
      problemGroups: [],
      categoryBreakdown: categories.map((c) => ({
        category_id: c.id,
        category_name: c.name,
        category_slug: c.slug,
        count: 0,
      })),
      countryDistribution: [],
      stateBreakdown: [],
      districtBreakdown: [],
      cityBreakdown: [],
      trendSeries: [],
    };
  }

  const minGroupSize = await getPrivacyMinGroupSize();
  const isSpecificCountry = isValidIsoCountryCode(countrySelection);

  // 1. Base scope query for statistics & charts (only public-eligible statuses, sanitized fields)
  let statsQuery = admin
    .from("submissions")
    .select(
      "id, country_code, country_name, state_or_province, district_or_region, city, category_id, created_at"
    )
    .in("status", ["pending", "reviewed"]);

  if (isSpecificCountry) {
    statsQuery = statsQuery.eq("country_code", countrySelection);
  }

  const { data: scopeRowsRaw } = await statsQuery.limit(5000);
  const scopeRows = (scopeRowsRaw || []) as {
    id: string;
    country_code: string;
    country_name: string;
    state_or_province: string | null;
    district_or_region: string | null;
    city: string | null;
    category_id: string | null;
    created_at: string;
  }[];

  // Category counts for the active country or global view
  const catCounts = new Map<string, number>();
  for (const row of scopeRows) {
    if (row.category_id) {
      catCounts.set(row.category_id, (catCounts.get(row.category_id) || 0) + 1);
    }
  }
  const categoryBreakdown: CategoryDistributionItem[] = categories.map((cat) => ({
    category_id: cat.id,
    category_name: cat.name,
    category_slug: cat.slug,
    count: catCounts.get(cat.id) || 0,
  }));

  // Country distribution across all real ISO countries
  const { data: distRpc } = await admin.rpc("get_country_distribution", {
    p_limit: 250,
  });
  const countryDistribution: CountryDistributionItem[] = (distRpc || []).map(
    (d: {
      country_code: string;
      country_name: string;
      submission_count: number | string;
      group_count: number | string;
      latest_submission_at: string | null;
    }) => ({
      country_code: d.country_code,
      country_name: d.country_name,
      submission_count: Number(d.submission_count) || 0,
      group_count: Number(d.group_count) || 0,
      latest_submission_at: d.latest_submission_at,
    })
  );

  // Location breakdown respecting minimum group size privacy threshold
  const stateBreakdown = buildLocationCounts(
    scopeRows,
    "state_or_province",
    minGroupSize
  );
  const districtBreakdown = buildLocationCounts(
    scopeRows,
    "district_or_region",
    minGroupSize
  );
  const cityBreakdown = buildLocationCounts(scopeRows, "city", minGroupSize);
  const trendSeries = buildTrendSeries(scopeRows, 14);

  // 2. Public recurring problem groups (enforcing submission_count >= minGroupSize)
  let groupsQuery = admin
    .from("problem_groups")
    .select(
      "id, title, category_id, country_code, country_name, state_or_province, district_or_region, city, geographic_scope, group_summary, keywords, submission_count, is_public, created_at, updated_at"
    )
    .eq("is_public", true)
    .gte("submission_count", minGroupSize)
    .order("submission_count", { ascending: false })
    .order("updated_at", { ascending: false })
    .limit(18);

  if (isSpecificCountry) {
    groupsQuery = groupsQuery.eq("country_code", countrySelection);
  }
  if (params.categorySlug && categoryBySlug.has(params.categorySlug)) {
    groupsQuery = groupsQuery.eq(
      "category_id",
      categoryBySlug.get(params.categorySlug)!.id
    );
  }

  const { data: groupsRaw } = await groupsQuery;
  const problemGroups: ProblemGroupRecord[] = (groupsRaw || []).map((g) => ({
    ...(g as ProblemGroupRecord),
    category_name: g.category_id
      ? categoryById.get(g.category_id)?.name ?? "Other"
      : "Other",
  }));

  // 3. Paginated sanitized public submissions list
  let listQuery = admin
    .from("submissions")
    .select(
      "id, title, description, country_code, country_name, state_or_province, district_or_region, city, category_id, problem_group_id, status, ai_status, anonymous, public_attribution_name, image_url, ai_summary, ai_keywords, created_at",
      { count: "exact" }
    )
    .in("status", ["pending", "reviewed"])
    .order("created_at", { ascending: false });

  if (isSpecificCountry) {
    listQuery = listQuery.eq("country_code", countrySelection);
  }
  if (params.categorySlug && categoryBySlug.has(params.categorySlug)) {
    listQuery = listQuery.eq(
      "category_id",
      categoryBySlug.get(params.categorySlug)!.id
    );
  }
  if (params.state?.trim()) {
    listQuery = listQuery.ilike("state_or_province", `%${params.state.trim()}%`);
  }
  if (params.district?.trim()) {
    listQuery = listQuery.ilike("district_or_region", `%${params.district.trim()}%`);
  }
  if (params.city?.trim()) {
    listQuery = listQuery.ilike("city", `%${params.city.trim()}%`);
  }
  if (params.search?.trim()) {
    const q = params.search.trim().replace(/[%_,]/g, "");
    if (q) {
      listQuery = listQuery.or(
        `title.ilike.%${q}%,description.ilike.%${q}%,ai_summary.ilike.%${q}%`
      );
    }
  }

  const from = (page - 1) * pageSize;
  const to = from + pageSize - 1;
  const { data: listRaw, count: matchingCount } = await listQuery.range(from, to);

  const submissions: PublicSubmissionItem[] = (listRaw || []).map((row) => {
    const cat = row.category_id ? categoryById.get(row.category_id) : null;
    return {
      id: row.id,
      title: row.title,
      description: row.description,
      country_code: row.country_code,
      country_name: row.country_name,
      state_or_province: row.state_or_province,
      district_or_region: row.district_or_region,
      city: row.city,
      category_id: row.category_id,
      category_name: cat?.name ?? "Pending Categorization",
      category_slug: cat?.slug ?? null,
      problem_group_id: row.problem_group_id,
      status: row.status as "pending" | "reviewed",
      ai_status: row.ai_status,
      anonymous: Boolean(row.anonymous),
      // Strict privacy enforcement: never leak attribution when anonymous is true
      public_attribution_name: row.anonymous
        ? null
        : row.public_attribution_name || null,
      image_url: row.image_url,
      ai_summary: row.ai_summary,
      ai_keywords: Array.isArray(row.ai_keywords) ? row.ai_keywords : [],
      created_at: row.created_at,
    };
  });

  return {
    configured: true,
    countrySelection: isSpecificCountry ? countrySelection : GLOBAL_COUNTRY_CODE,
    countryLabel,
    minGroupSize,
    totalSubmissions: scopeRows.length,
    totalCountriesWithReports: countryDistribution.length,
    totalPublicGroups: problemGroups.length,
    submissions,
    totalMatchingSubmissions: matchingCount ?? submissions.length,
    page,
    pageSize,
    problemGroups,
    categoryBreakdown,
    countryDistribution,
    stateBreakdown,
    districtBreakdown,
    cityBreakdown,
    trendSeries,
  };
}
