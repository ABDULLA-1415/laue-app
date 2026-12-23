export type AdminRole = "SUPER_ADMIN" | "ADMIN";
export type SubmissionStatus = "pending" | "reviewed" | "flagged" | "archived";
export type AiProcessingStatus = "pending" | "processing" | "completed" | "failed";
export type GeographicScope = "city" | "district" | "state" | "country";
export type ReportStatus = "drafted" | "reviewed" | "approved";
export type OutreachStatus =
  | "drafted"
  | "reviewed"
  | "approved"
  | "sent"
  | "acknowledged";
export type OrganizationType =
  | "government_department"
  | "municipality"
  | "ngo"
  | "research_institution"
  | "community_organization";

export interface CategoryRecord {
  id: string;
  slug: string;
  name: string;
  description: string;
  icon: string;
  is_active: boolean;
  sort_order: number;
  created_at: string;
}

export interface PublicSubmissionItem {
  id: string;
  title: string;
  description: string;
  country_code: string;
  country_name: string;
  state_or_province: string | null;
  district_or_region: string | null;
  city: string | null;
  category_id: string | null;
  category_name: string | null;
  category_slug: string | null;
  problem_group_id: string | null;
  status: "pending" | "reviewed";
  ai_status: AiProcessingStatus;
  anonymous: boolean;
  public_attribution_name: string | null;
  image_url: string | null;
  ai_summary: string | null;
  ai_keywords: string[];
  created_at: string;
}

export interface AdminSubmissionRecord extends Omit<PublicSubmissionItem, "status"> {
  status: SubmissionStatus;
  user_selected_category_id: string | null;
  ai_confidence: number | null;
  ai_error: string | null;
  consent_given: boolean;
  reviewed_by: string | null;
  reviewed_at: string | null;
  updated_at: string;
}

export interface ProblemGroupRecord {
  id: string;
  title: string;
  category_id: string | null;
  category_name?: string | null;
  country_code: string;
  country_name: string;
  state_or_province: string | null;
  district_or_region: string | null;
  city: string | null;
  geographic_scope: GeographicScope;
  group_summary: string;
  keywords: string[];
  submission_count: number;
  is_public: boolean;
  created_at: string;
  updated_at: string;
}

export interface CountryDistributionItem {
  country_code: string;
  country_name: string;
  submission_count: number;
  group_count: number;
  latest_submission_at: string | null;
}

export interface CategoryDistributionItem {
  category_id: string;
  category_name: string;
  category_slug: string;
  count: number;
}

export interface LocationBreakdownItem {
  name: string;
  count: number;
}

export interface TrendPoint {
  date: string;
  count: number;
}

export interface ExploreDataPayload {
  configured: boolean;
  countrySelection: string;
  countryLabel: string;
  minGroupSize: number;
  totalSubmissions: number;
  totalCountriesWithReports: number;
  totalPublicGroups: number;
  submissions: PublicSubmissionItem[];
  totalMatchingSubmissions: number;
  page: number;
  pageSize: number;
  problemGroups: ProblemGroupRecord[];
  categoryBreakdown: CategoryDistributionItem[];
  countryDistribution: CountryDistributionItem[];
  stateBreakdown: LocationBreakdownItem[];
  districtBreakdown: LocationBreakdownItem[];
  cityBreakdown: LocationBreakdownItem[];
  trendSeries: TrendPoint[];
}

export interface AdminUserRecord {
  id: string;
  auth_user_id: string | null;
  email: string;
  full_name: string | null;
  role: AdminRole;
  is_active: boolean;
  invited_by: string | null;
  last_login_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface OrganizationRecord {
  id: string;
  name: string;
  organization_type: OrganizationType;
  country_code: string;
  country_name: string;
  location: string | null;
  geographic_coverage: string | null;
  contact_information: string;
  website: string | null;
  categories: { id: string; name: string }[];
  created_at: string;
  updated_at: string;
}

export interface ReportDataSnapshot {
  categoryBreakdown: { name: string; count: number }[];
  geographicBreakdown: { label: string; count: number }[];
  topProblemGroups: {
    id: string;
    title: string;
    summary: string;
    submission_count: number;
    scope: string;
    locationLabel: string;
  }[];
  filtersApplied: {
    countryCode: string | null;
    countryName: string;
    stateOrProvince: string | null;
    districtOrRegion: string | null;
    city: string | null;
    categoryName: string | null;
    periodStart: string | null;
    periodEnd: string | null;
  };
}

export interface ReportRecord {
  id: string;
  title: string;
  country_code: string | null;
  country_name: string;
  category_id: string | null;
  category_name?: string | null;
  location: string | null;
  state_or_province: string | null;
  district_or_region: string | null;
  city: string | null;
  summary: string;
  observations: string;
  limitations: string;
  total_submissions: number;
  reporting_period: string;
  period_start: string | null;
  period_end: string | null;
  report_data: ReportDataSnapshot;
  ai_narrative_generated: boolean;
  status: ReportStatus;
  created_by: string | null;
  reviewed_by: string | null;
  created_at: string;
  updated_at: string;
  outreach?: ReportOrganizationRecord[];
}

export interface ReportOrganizationRecord {
  id: string;
  report_id: string;
  organization_id: string;
  organization_name?: string;
  organization_type?: OrganizationType;
  status: OutreachStatus;
  notes: string | null;
  approved_by: string | null;
  approved_at: string | null;
  sent_at: string | null;
  acknowledged_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface PlatformSettings {
  privacy_min_group_size: number;
  rate_limit_max_submissions_per_hour: number;
  ai_auto_process: boolean;
  ai_similarity_threshold: number;
}
