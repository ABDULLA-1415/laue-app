import type { GeographicScope } from "@/lib/types";

export interface GroupCandidate {
  id: string;
  title: string;
  category_id: string | null;
  country_code: string;
  state_or_province: string | null;
  district_or_region: string | null;
  city: string | null;
  geographic_scope: GeographicScope;
  group_summary: string;
  submission_count: number;
  similarity: number;
}

export interface SubmissionLocationContext {
  countryCode: string;
  categoryId: string | null;
  stateOrProvince?: string | null;
  districtOrRegion?: string | null;
  city?: string | null;
}

function normLoc(value?: string | null): string {
  return (value || "").trim().toLowerCase();
}

/**
 * Evaluates whether a candidate problem group should absorb a new submission.
 * Considers meaning (cosine similarity), country, category, and geographic proximity
 * so unrelated issues sharing keywords or located in different countries are never merged.
 */
export function scoreGroupCandidate(
  candidate: GroupCandidate,
  context: SubmissionLocationContext,
  baseThreshold = 0.78
): { eligible: boolean; effectiveScore: number } {
  // Never merge across countries
  if (candidate.country_code.toUpperCase() !== context.countryCode.toUpperCase()) {
    return { eligible: false, effectiveScore: 0 };
  }

  // Category alignment guard: require very high semantic similarity to cross categories
  const sameCategory =
    Boolean(candidate.category_id) &&
    Boolean(context.categoryId) &&
    candidate.category_id === context.categoryId;

  if (!sameCategory && candidate.similarity < Math.max(0.88, baseThreshold + 0.08)) {
    return { eligible: false, effectiveScore: candidate.similarity };
  }

  let geoBonus = 0;
  let geoPenalty = 0;

  const subCity = normLoc(context.city);
  const candCity = normLoc(candidate.city);
  const subDistrict = normLoc(context.districtOrRegion);
  const candDistrict = normLoc(candidate.district_or_region);
  const subState = normLoc(context.stateOrProvince);
  const candState = normLoc(candidate.state_or_province);

  if (subCity && candCity) {
    if (subCity === candCity) {
      geoBonus += 0.05;
    } else if (subState && candState && subState !== candState) {
      geoPenalty += 0.04;
    }
  } else if (subDistrict && candDistrict && subDistrict === candDistrict) {
    geoBonus += 0.03;
  } else if (subState && candState) {
    if (subState === candState) {
      geoBonus += 0.02;
    } else {
      geoPenalty += 0.03;
    }
  }

  const effectiveScore = candidate.similarity + geoBonus - geoPenalty;
  return {
    eligible: effectiveScore >= baseThreshold,
    effectiveScore,
  };
}

export function determineGeographicScope(input: {
  stateOrProvince?: string | null;
  districtOrRegion?: string | null;
  city?: string | null;
}): GeographicScope {
  if (input.city?.trim()) return "city";
  if (input.districtOrRegion?.trim()) return "district";
  if (input.stateOrProvince?.trim()) return "state";
  return "country";
}

export function averageEmbeddings(a: number[], b: number[], aWeight: number): number[] {
  if (a.length !== b.length || a.length === 0) return b;
  const totalWeight = Math.max(1, aWeight) + 1;
  const result = new Array<number>(a.length);
  let normSq = 0;
  for (let i = 0; i < a.length; i++) {
    const val = (a[i] * Math.max(1, aWeight) + b[i]) / totalWeight;
    result[i] = val;
    normSq += val * val;
  }
  const mag = Math.sqrt(normSq) || 1;
  for (let i = 0; i < result.length; i++) {
    result[i] /= mag;
  }
  return result;
}
