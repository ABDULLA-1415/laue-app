import { isValidIsoCountryCode } from "@/lib/countries";
import { createAdminClient } from "@/lib/supabase/admin";
import type {
  AdminSubmissionRecord,
  AdminUserRecord,
  CategoryRecord,
  OrganizationRecord,
  PlatformSettings,
  ProblemGroupRecord,
  ReportOrganizationRecord,
  ReportRecord,
} from "@/lib/types";

export async function getAdminOverviewData(countryFilter?: string | null) {
  const admin = createAdminClient();
  if (!admin) {
    return null;
  }

  const isCountryScoped = isValidIsoCountryCode(countryFilter);

  const [
    { data: categoriesRaw },
    { data: subsRaw },
    { data: groupsRaw },
    { data: reportsRaw },
    { data: orgsRaw },
  ] = await Promise.all([
    admin
      .from("categories")
      .select("*")
      .order("sort_order", { ascending: true }),
    (() => {
      let q = admin
        .from("submissions")
        .select(
          "id, title, country_code, country_name, state_or_province, district_or_region, city, category_id, status, ai_status, ai_summary, ai_confidence, anonymous, created_at"
        )
        .order("created_at", { ascending: false })
        .limit(3000);
      if (isCountryScoped) q = q.eq("country_code", countryFilter!);
      return q;
    })(),
    (() => {
      let q = admin
        .from("problem_groups")
        .select("*")
        .order("submission_count", { ascending: false })
        .limit(50);
      if (isCountryScoped) q = q.eq("country_code", countryFilter!);
      return q;
    })(),
    admin.from("reports").select("id").limit(1000),
    admin.from("organizations").select("id").limit(1000),
  ]);

  const categories = (categoriesRaw || []) as CategoryRecord[];
  const catMap = new Map(categories.map((c) => [c.id, c.name]));
  const subs = subsRaw || [];

  // Worldwide total regardless of country filter
  const { count: worldwideCount } = await admin
    .from("submissions")
    .select("id", { count: "exact", head: true });

  const { data: distRpc } = await admin.rpc("get_country_distribution", {
    p_limit: 250,
  });

  const statusCounts = {
    pending: 0,
    reviewed: 0,
    flagged: 0,
    archived: 0,
  };
  const aiStatusCounts = {
    pending: 0,
    processing: 0,
    completed: 0,
    failed: 0,
  };
  const categoryCountMap = new Map<string, number>();

  for (const s of subs) {
    if (s.status in statusCounts) {
      statusCounts[s.status as keyof typeof statusCounts] += 1;
    }
    if (s.ai_status in aiStatusCounts) {
      aiStatusCounts[s.ai_status as keyof typeof aiStatusCounts] += 1;
    }
    const cname = s.category_id ? catMap.get(s.category_id) || "Other" : "Uncategorized";
    categoryCountMap.set(cname, (categoryCountMap.get(cname) || 0) + 1);
  }

  const topCategories = Array.from(categoryCountMap.entries())
    .map(([name, count]) => ({ name, count }))
    .sort((a, b) => b.count - a.count);

  return {
    worldwideSubmissions: worldwideCount ?? subs.length,
    scopedSubmissions: subs.length,
    newSubmissionsCount: statusCounts.pending,
    statusCounts,
    aiStatusCounts,
    topCategories,
    countryDistribution: ((distRpc || []) as {
      country_code: string;
      country_name: string;
      submission_count: number | string;
      group_count: number | string;
    }[]).map((d) => ({
      country_code: d.country_code,
      country_name: d.country_name,
      submission_count: Number(d.submission_count) || 0,
      group_count: Number(d.group_count) || 0,
    })),
    recentSubmissions: subs.slice(0, 10).map((s) => ({
      ...s,
      category_name: s.category_id ? catMap.get(s.category_id) || "Other" : "Pending",
    })),
    problemGroupsCount: (groupsRaw || []).length,
    reportsCount: (reportsRaw || []).length,
    organizationsCount: (orgsRaw || []).length,
    categories,
  };
}

export async function getAdminSubmissions(filters: {
  country?: string;
  categoryId?: string;
  status?: string;
  aiStatus?: string;
  search?: string;
  dateFrom?: string;
  dateTo?: string;
  page?: number;
  pageSize?: number;
}) {
  const admin = createAdminClient();
  if (!admin) return { items: [] as AdminSubmissionRecord[], total: 0, categories: [] as CategoryRecord[] };

  const page = Math.max(1, filters.page || 1);
  const pageSize = Math.min(50, Math.max(10, filters.pageSize || 20));
  const from = (page - 1) * pageSize;
  const to = from + pageSize - 1;

  const { data: categoriesRaw } = await admin
    .from("categories")
    .select("*")
    .order("sort_order", { ascending: true });
  const categories = (categoriesRaw || []) as CategoryRecord[];
  const catMap = new Map(categories.map((c) => [c.id, c]));

  let q = admin
    .from("submissions")
    .select(
      "id, title, description, country_code, country_name, state_or_province, district_or_region, city, category_id, user_selected_category_id, problem_group_id, status, ai_status, ai_error, anonymous, public_attribution_name, consent_given, image_url, ai_summary, ai_confidence, ai_keywords, reviewed_by, reviewed_at, created_at, updated_at",
      { count: "exact" }
    )
    .order("created_at", { ascending: false });

  if (isValidIsoCountryCode(filters.country)) {
    q = q.eq("country_code", filters.country.toUpperCase());
  }
  if (filters.categoryId) {
    q = q.eq("category_id", filters.categoryId);
  }
  if (filters.status) {
    q = q.eq("status", filters.status);
  }
  if (filters.aiStatus) {
    q = q.eq("ai_status", filters.aiStatus);
  }
  if (filters.dateFrom) {
    q = q.gte("created_at", `${filters.dateFrom}T00:00:00.000Z`);
  }
  if (filters.dateTo) {
    q = q.lte("created_at", `${filters.dateTo}T23:59:59.999Z`);
  }
  if (filters.search?.trim()) {
    const term = filters.search.trim().replace(/[%_,]/g, "");
    if (term) {
      q = q.or(
        `title.ilike.%${term}%,description.ilike.%${term}%,ai_summary.ilike.%${term}%,city.ilike.%${term}%`
      );
    }
  }

  const { data: rows, count } = await q.range(from, to);

  const items: AdminSubmissionRecord[] = (rows || []).map((row) => {
    const cat = row.category_id ? catMap.get(row.category_id) : null;
    return {
      ...row,
      category_name: cat?.name ?? "Uncategorized",
      category_slug: cat?.slug ?? null,
      ai_keywords: Array.isArray(row.ai_keywords) ? row.ai_keywords : [],
    } as AdminSubmissionRecord;
  });

  return {
    items,
    total: count ?? items.length,
    categories,
  };
}

export async function getAdminInsightsData(countryFilter?: string | null) {
  const admin = createAdminClient();
  if (!admin) return null;

  const isCountryScoped = isValidIsoCountryCode(countryFilter);
  const { data: categoriesRaw } = await admin
    .from("categories")
    .select("*")
    .order("sort_order", { ascending: true });
  const categories = (categoriesRaw || []) as CategoryRecord[];
  const catMap = new Map(categories.map((c) => [c.id, c.name]));

  let groupQ = admin
    .from("problem_groups")
    .select("*")
    .order("submission_count", { ascending: false })
    .order("updated_at", { ascending: false })
    .limit(100);
  if (isCountryScoped) groupQ = groupQ.eq("country_code", countryFilter!);

  let failedQ = admin
    .from("submissions")
    .select("id, title, country_code, country_name, ai_status, ai_error, created_at")
    .in("ai_status", ["failed", "pending"])
    .order("created_at", { ascending: false })
    .limit(50);
  if (isCountryScoped) failedQ = failedQ.eq("country_code", countryFilter!);

  let trendSubsQ = admin
    .from("submissions")
    .select("country_code, country_name, state_or_province, city, category_id, created_at")
    .in("status", ["pending", "reviewed"])
    .order("created_at", { ascending: false })
    .limit(3000);
  if (isCountryScoped) trendSubsQ = trendSubsQ.eq("country_code", countryFilter!);

  const [{ data: groupsRaw }, { data: failedRaw }, { data: trendSubs }] =
    await Promise.all([groupQ, failedQ, trendSubsQ]);

  const groups: ProblemGroupRecord[] = (groupsRaw || []).map((g) => ({
    ...(g as ProblemGroupRecord),
    category_name: g.category_id ? catMap.get(g.category_id) || "Other" : "Other",
  }));

  // Cross-country comparison summary
  const crossCountryMap = new Map<
    string,
    { country_code: string; country_name: string; total: number; topCategory: string }
  >();
  const countryCatCounts = new Map<string, Map<string, number>>();
  const locationHotspots = new Map<string, number>();

  for (const s of trendSubs || []) {
    if (!countryCatCounts.has(s.country_code)) {
      countryCatCounts.set(s.country_code, new Map());
    }
    const cname = s.category_id ? catMap.get(s.category_id) || "Other" : "Other";
    const cMap = countryCatCounts.get(s.country_code)!;
    cMap.set(cname, (cMap.get(cname) || 0) + 1);

    const existing = crossCountryMap.get(s.country_code) || {
      country_code: s.country_code,
      country_name: s.country_name,
      total: 0,
      topCategory: cname,
    };
    existing.total += 1;
    crossCountryMap.set(s.country_code, existing);

    const loc = [s.city, s.state_or_province, s.country_name]
      .filter(Boolean)
      .join(", ");
    if (loc) {
      locationHotspots.set(loc, (locationHotspots.get(loc) || 0) + 1);
    }
  }

  for (const [code, entry] of crossCountryMap.entries()) {
    const cMap = countryCatCounts.get(code);
    if (cMap) {
      const top = Array.from(cMap.entries()).sort((a, b) => b[1] - a[1])[0];
      if (top) entry.topCategory = top[0];
    }
  }

  return {
    groups,
    pendingOrFailedAi: failedRaw || [],
    crossCountryComparison: Array.from(crossCountryMap.values()).sort(
      (a, b) => b.total - a.total
    ),
    locationHotspots: Array.from(locationHotspots.entries())
      .map(([location, count]) => ({ location, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 15),
  };
}

export async function getAdminReportsAndOrganizations() {
  const admin = createAdminClient();
  if (!admin) {
    return {
      reports: [] as ReportRecord[],
      organizations: [] as OrganizationRecord[],
      categories: [] as CategoryRecord[],
    };
  }

  const [
    { data: reportsRaw },
    { data: orgsRaw },
    { data: orgCatsRaw },
    { data: reportOrgsRaw },
    { data: categoriesRaw },
  ] = await Promise.all([
    admin.from("reports").select("*").order("created_at", { ascending: false }).limit(100),
    admin.from("organizations").select("*").order("name", { ascending: true }).limit(300),
    admin.from("organization_categories").select("organization_id, category_id"),
    admin.from("report_organizations").select("*").order("updated_at", { ascending: false }),
    admin.from("categories").select("*").order("sort_order", { ascending: true }),
  ]);

  const categories = (categoriesRaw || []) as CategoryRecord[];
  const catMap = new Map(categories.map((c) => [c.id, c]));

  const orgById = new Map<string, OrganizationRecord>();
  const organizations: OrganizationRecord[] = (orgsRaw || []).map((o) => {
    const cats = (orgCatsRaw || [])
      .filter((oc: { organization_id: string }) => oc.organization_id === o.id)
      .map((oc: { category_id: string }) => catMap.get(oc.category_id))
      .filter((c): c is CategoryRecord => Boolean(c))
      .map((c) => ({ id: c.id, name: c.name }));
    const rec: OrganizationRecord = { ...o, categories: cats };
    orgById.set(o.id, rec);
    return rec;
  });

  const outreachByReport = new Map<string, ReportOrganizationRecord[]>();
  for (const ro of reportOrgsRaw || []) {
    const org = orgById.get(ro.organization_id);
    const enriched: ReportOrganizationRecord = {
      ...ro,
      organization_name: org?.name ?? "Organization",
      organization_type: org?.organization_type,
    };
    const arr = outreachByReport.get(ro.report_id) || [];
    arr.push(enriched);
    outreachByReport.set(ro.report_id, arr);
  }

  const reports: ReportRecord[] = (reportsRaw || []).map((r) => ({
    ...r,
    category_name: r.category_id ? catMap.get(r.category_id)?.name ?? "All Categories" : "All Categories",
    outreach: outreachByReport.get(r.id) || [],
  }));

  return {
    reports,
    organizations,
    categories,
  };
}

export async function getAdminUsersList(): Promise<AdminUserRecord[]> {
  const admin = createAdminClient();
  if (!admin) return [];
  const { data } = await admin
    .from("admin_users")
    .select("*")
    .order("created_at", { ascending: true });
  return (data || []) as AdminUserRecord[];
}

export async function getPlatformSettings(): Promise<PlatformSettings> {
  const defaults: PlatformSettings = {
    privacy_min_group_size: 2,
    rate_limit_max_submissions_per_hour: 5,
    ai_auto_process: true,
    ai_similarity_threshold: 0.78,
  };
  const admin = createAdminClient();
  if (!admin) return defaults;

  const { data } = await admin.from("platform_settings").select("key, value");
  if (!data) return defaults;

  for (const row of data) {
    if (row.key === "privacy_min_group_size" && Number.isFinite(Number(row.value))) {
      defaults.privacy_min_group_size = Number(row.value);
    }
    if (
      row.key === "rate_limit_max_submissions_per_hour" &&
      Number.isFinite(Number(row.value))
    ) {
      defaults.rate_limit_max_submissions_per_hour = Number(row.value);
    }
    if (row.key === "ai_auto_process") {
      defaults.ai_auto_process = row.value === true || row.value === "true";
    }
    if (
      row.key === "ai_similarity_threshold" &&
      Number.isFinite(Number(row.value))
    ) {
      defaults.ai_similarity_threshold = Number(row.value);
    }
  }
  return defaults;
}
