import OpenAI from "openai";
import {
  GLOBAL_COUNTRY_LABEL,
  getCountryDisplayName,
  isValidIsoCountryCode,
} from "@/lib/countries";
import { DATA_DISCLAIMER } from "@/lib/constants";
import { getOpenAIChatModel, isOpenAIConfigured } from "@/lib/env";
import { createAdminClient } from "@/lib/supabase/admin";
import type { ReportDataSnapshot, ReportRecord } from "@/lib/types";

export interface GenerateReportInput {
  title?: string;
  countryCode?: string | null;
  stateOrProvince?: string | null;
  districtOrRegion?: string | null;
  city?: string | null;
  categoryId?: string | null;
  periodStart?: string | null;
  periodEnd?: string | null;
  reportingPeriod?: string | null;
  createdByAdminId: string;
}

export async function generateAndSaveReport(
  input: GenerateReportInput
): Promise<{ report?: ReportRecord; error?: string }> {
  const admin = createAdminClient();
  if (!admin) {
    return { error: "Database service role is not configured." };
  }

  const normalizedCountry = isValidIsoCountryCode(input.countryCode)
    ? input.countryCode.trim().toUpperCase()
    : null;
  const countryName = normalizedCountry
    ? getCountryDisplayName(normalizedCountry)
    : GLOBAL_COUNTRY_LABEL;

  const { data: categoriesRaw } = await admin
    .from("categories")
    .select("id, name");
  const categoryNameById = new Map<string, string>(
    (categoriesRaw || []).map((c: { id: string; name: string }) => [
      c.id,
      c.name,
    ])
  );

  const selectedCategoryName =
    input.categoryId && categoryNameById.has(input.categoryId)
      ? categoryNameById.get(input.categoryId)!
      : null;

  // Query real submissions matching scope
  let subQuery = admin
    .from("submissions")
    .select(
      "id, title, ai_summary, country_code, country_name, state_or_province, district_or_region, city, category_id, problem_group_id, created_at"
    )
    .in("status", ["pending", "reviewed"])
    .order("created_at", { ascending: false })
    .limit(5000);

  if (normalizedCountry) {
    subQuery = subQuery.eq("country_code", normalizedCountry);
  }
  if (input.stateOrProvince?.trim()) {
    subQuery = subQuery.ilike(
      "state_or_province",
      `%${input.stateOrProvince.trim()}%`
    );
  }
  if (input.districtOrRegion?.trim()) {
    subQuery = subQuery.ilike(
      "district_or_region",
      `%${input.districtOrRegion.trim()}%`
    );
  }
  if (input.city?.trim()) {
    subQuery = subQuery.ilike("city", `%${input.city.trim()}%`);
  }
  if (input.categoryId) {
    subQuery = subQuery.eq("category_id", input.categoryId);
  }
  if (input.periodStart) {
    subQuery = subQuery.gte("created_at", `${input.periodStart}T00:00:00.000Z`);
  }
  if (input.periodEnd) {
    subQuery = subQuery.lte("created_at", `${input.periodEnd}T23:59:59.999Z`);
  }

  const { data: subsRaw, error: subErr } = await subQuery;
  if (subErr) {
    return { error: `Failed to query submissions: ${subErr.message}` };
  }

  const subs = subsRaw || [];
  const totalSubmissions = subs.length;

  // Aggregate categories
  const catMap = new Map<string, number>();
  const geoMap = new Map<string, number>();
  const groupIds = new Set<string>();

  for (const row of subs) {
    const catName = row.category_id
      ? categoryNameById.get(row.category_id) || "Other"
      : "Uncategorized";
    catMap.set(catName, (catMap.get(catName) || 0) + 1);

    const geoLabel = normalizedCountry
      ? [row.city, row.district_or_region, row.state_or_province]
          .filter(Boolean)
          .join(", ") || countryName
      : row.country_name || row.country_code;
    geoMap.set(geoLabel, (geoMap.get(geoLabel) || 0) + 1);

    if (row.problem_group_id) {
      groupIds.add(row.problem_group_id);
    }
  }

  const categoryBreakdown = Array.from(catMap.entries())
    .map(([name, count]) => ({ name, count }))
    .sort((a, b) => b.count - a.count);

  const geographicBreakdown = Array.from(geoMap.entries())
    .map(([label, count]) => ({ label, count }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 20);

  let topProblemGroups: ReportDataSnapshot["topProblemGroups"] = [];
  if (groupIds.size > 0) {
    const { data: groupsRaw } = await admin
      .from("problem_groups")
      .select(
        "id, title, group_summary, submission_count, geographic_scope, country_name, state_or_province, district_or_region, city"
      )
      .in("id", Array.from(groupIds).slice(0, 50))
      .order("submission_count", { ascending: false })
      .limit(12);

    topProblemGroups = (groupsRaw || []).map((g) => ({
      id: g.id,
      title: g.title,
      summary: g.group_summary,
      submission_count: g.submission_count,
      scope: g.geographic_scope,
      locationLabel: [g.city, g.district_or_region, g.state_or_province, g.country_name]
        .filter(Boolean)
        .join(", "),
    }));
  }

  const locationSummary =
    [input.city, input.districtOrRegion, input.stateOrProvince]
      .filter((v) => Boolean(v && v.trim()))
      .join(", ") || countryName;

  const reportingPeriod =
    input.reportingPeriod?.trim() ||
    (input.periodStart || input.periodEnd
      ? `${input.periodStart || "Inception"} to ${input.periodEnd || "Present"}`
      : "All Recorded Submissions");

  const defaultTitle =
    input.title?.trim() ||
    `${countryName}${selectedCategoryName ? ` — ${selectedCategoryName}` : ""} Civic Issue Brief (${reportingPeriod})`;

  const limitations = [
    DATA_DISCLAIMER,
    "Submission counts reflect participation volume on LAUE within the selected filters and do not represent statistically weighted population surveys.",
    totalSubmissions === 0
      ? "Zero submissions matched the requested filter parameters during this period."
      : `Analysis covers ${totalSubmissions} user-submitted report(s) stored in LAUE's database.`,
  ].join(" ");

  let summary = "";
  let observations = "";
  let aiNarrativeGenerated = false;

  if (totalSubmissions === 0) {
    summary = `No user-submitted reports matched ${countryName}${
      locationSummary !== countryName ? ` (${locationSummary})` : ""
    }${selectedCategoryName ? ` in category ${selectedCategoryName}` : ""} for ${reportingPeriod}.`;
    observations =
      "No recurring patterns or category spikes could be observed because zero matching submissions were recorded.";
  } else if (isOpenAIConfigured()) {
    try {
      const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY! });
      const promptPayload = {
        scope: countryName,
        locationFilter: locationSummary,
        categoryFilter: selectedCategoryName || "All Categories",
        reportingPeriod,
        totalSubmissions,
        categoryBreakdown: categoryBreakdown.slice(0, 10),
        geographicBreakdown: geographicBreakdown.slice(0, 12),
        recurringProblemGroups: topProblemGroups.slice(0, 8),
        sampleTitles: subs.slice(0, 15).map((s) => s.ai_summary || s.title),
      };

      const completion = await openai.chat.completions.create({
        model: getOpenAIChatModel(),
        temperature: 0.25,
        response_format: { type: "json_object" },
        messages: [
          {
            role: "system",
            content:
              "You are an objective civic data analyst writing an executive report for LAUE. Ground every statement strictly in the provided JSON figures. Do not invent numbers, do not state unverified allegations as facts, and frame findings as citizen-reported patterns. Return valid JSON: { summary: string, observations: string }.",
          },
          {
            role: "user",
            content: JSON.stringify(promptPayload),
          },
        ],
      });

      const parsed = JSON.parse(
        completion.choices[0]?.message?.content || "{}"
      ) as { summary?: string; observations?: string };

      if (parsed.summary?.trim()) {
        summary = parsed.summary.trim().slice(0, 3000);
        observations = (parsed.observations || "").trim().slice(0, 3000);
        aiNarrativeGenerated = true;
      }
    } catch {
      // Fallback cleanly to deterministic statistical summary if OpenAI request fails
    }
  }

  if (!summary) {
    const topCat = categoryBreakdown[0];
    const topGeo = geographicBreakdown[0];
    summary = `This statistical brief aggregates ${totalSubmissions} user-submitted report(s) within ${countryName}${
      selectedCategoryName ? ` focused on ${selectedCategoryName}` : ""
    } covering ${reportingPeriod}.${
      topCat
        ? ` The most frequently reported category is ${topCat.name} (${topCat.count} submission(s)).`
        : ""
    }${
      topGeo
        ? ` Highest submission concentration appears in ${topGeo.label} (${topGeo.count} submission(s)).`
        : ""
    } ${
      isOpenAIConfigured()
        ? ""
        : "[AI executive narrative was not generated because OPENAI_API_KEY is not configured.]"
    }`.trim();

    observations = [
      topProblemGroups.length > 0
        ? `${topProblemGroups.length} recurring problem group(s) were identified in this slice, led by "${topProblemGroups[0].title}" (${topProblemGroups[0].submission_count} linked submission(s)).`
        : "No multi-submission problem clusters met grouping thresholds in this filter slice.",
      `Breakdown spans ${categoryBreakdown.length} active category bucket(s) across ${geographicBreakdown.length} geographic grouping(s).`,
    ].join(" ");
  }

  const reportData: ReportDataSnapshot = {
    categoryBreakdown,
    geographicBreakdown,
    topProblemGroups,
    filtersApplied: {
      countryCode: normalizedCountry,
      countryName,
      stateOrProvince: input.stateOrProvince?.trim() || null,
      districtOrRegion: input.districtOrRegion?.trim() || null,
      city: input.city?.trim() || null,
      categoryName: selectedCategoryName,
      periodStart: input.periodStart || null,
      periodEnd: input.periodEnd || null,
    },
  };

  const { data: inserted, error: insertErr } = await admin
    .from("reports")
    .insert({
      title: defaultTitle,
      country_code: normalizedCountry,
      country_name: countryName,
      category_id: input.categoryId || null,
      location: locationSummary,
      state_or_province: input.stateOrProvince?.trim() || null,
      district_or_region: input.districtOrRegion?.trim() || null,
      city: input.city?.trim() || null,
      summary,
      observations,
      limitations,
      total_submissions: totalSubmissions,
      reporting_period: reportingPeriod,
      period_start: input.periodStart || null,
      period_end: input.periodEnd || null,
      report_data: reportData,
      ai_narrative_generated: aiNarrativeGenerated,
      status: "drafted",
      created_by: input.createdByAdminId,
    })
    .select("*")
    .single();

  if (insertErr || !inserted) {
    return { error: insertErr?.message || "Failed to save generated report." };
  }

  return { report: inserted as ReportRecord };
}
