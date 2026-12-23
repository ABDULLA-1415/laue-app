-- ==============================================================================
-- LAUE — Migration 0001: Core Relational Schema & Vector Extensions
-- ==============================================================================

CREATE EXTENSION IF NOT EXISTS pgcrypto;
CREATE EXTENSION IF NOT EXISTS vector;

-- Reusable trigger function to keep updated_at current
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = timezone('utc', now());
  RETURN NEW;
END;
$$;

-- ------------------------------------------------------------------------------
-- 1. CATEGORIES
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.categories (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug text NOT NULL UNIQUE,
  name text NOT NULL UNIQUE,
  description text NOT NULL DEFAULT '',
  icon text NOT NULL DEFAULT 'layers',
  is_active boolean NOT NULL DEFAULT true,
  sort_order integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT timezone('utc', now())
);

CREATE INDEX IF NOT EXISTS idx_categories_active_sort
  ON public.categories (is_active, sort_order, name);

-- ------------------------------------------------------------------------------
-- 2. ADMIN USERS (Allowlist + RBAC)
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.admin_users (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  auth_user_id uuid UNIQUE REFERENCES auth.users(id) ON DELETE SET NULL,
  email text NOT NULL UNIQUE CHECK (email = lower(trim(email))),
  full_name text,
  role text NOT NULL DEFAULT 'ADMIN' CHECK (role IN ('SUPER_ADMIN', 'ADMIN')),
  is_active boolean NOT NULL DEFAULT true,
  invited_by uuid REFERENCES public.admin_users(id) ON DELETE SET NULL,
  last_login_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT timezone('utc', now()),
  updated_at timestamptz NOT NULL DEFAULT timezone('utc', now())
);

CREATE TRIGGER trg_admin_users_updated_at
  BEFORE UPDATE ON public.admin_users
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE INDEX IF NOT EXISTS idx_admin_users_email_active
  ON public.admin_users (email, is_active);

-- ------------------------------------------------------------------------------
-- 3. PROBLEM GROUPS (AI-clustered recurring issues)
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.problem_groups (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  category_id uuid REFERENCES public.categories(id) ON DELETE SET NULL,
  country_code char(2) NOT NULL CHECK (
    country_code ~ '^[A-Z]{2}$' AND country_code NOT IN ('XX', 'ZZ')
  ),
  country_name text NOT NULL,
  state_or_province text,
  district_or_region text,
  city text,
  geographic_scope text NOT NULL DEFAULT 'country'
    CHECK (geographic_scope IN ('city', 'district', 'state', 'country')),
  group_summary text NOT NULL,
  keywords text[] NOT NULL DEFAULT '{}',
  submission_count integer NOT NULL DEFAULT 1 CHECK (submission_count >= 0),
  centroid_embedding vector(1536),
  is_public boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT timezone('utc', now()),
  updated_at timestamptz NOT NULL DEFAULT timezone('utc', now())
);

CREATE TRIGGER trg_problem_groups_updated_at
  BEFORE UPDATE ON public.problem_groups
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE INDEX IF NOT EXISTS idx_problem_groups_country_count
  ON public.problem_groups (country_code, submission_count DESC, updated_at DESC);

CREATE INDEX IF NOT EXISTS idx_problem_groups_category
  ON public.problem_groups (category_id);

CREATE INDEX IF NOT EXISTS idx_problem_groups_centroid_hnsw
  ON public.problem_groups USING hnsw (centroid_embedding vector_cosine_ops);

-- ------------------------------------------------------------------------------
-- 4. SUBMISSIONS (Publicly submitted societal problems)
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.submissions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL CHECK (char_length(trim(title)) BETWEEN 6 AND 180),
  description text NOT NULL CHECK (char_length(trim(description)) BETWEEN 20 AND 5000),
  country_code char(2) NOT NULL CHECK (
    country_code ~ '^[A-Z]{2}$' AND country_code NOT IN ('XX', 'ZZ')
  ),
  country_name text NOT NULL,
  state_or_province text,
  district_or_region text,
  city text,
  category_id uuid REFERENCES public.categories(id) ON DELETE SET NULL,
  user_selected_category_id uuid REFERENCES public.categories(id) ON DELETE SET NULL,
  problem_group_id uuid REFERENCES public.problem_groups(id) ON DELETE SET NULL,
  status text NOT NULL DEFAULT 'pending'
    CHECK (status IN ('pending', 'reviewed', 'flagged', 'archived')),
  ai_status text NOT NULL DEFAULT 'pending'
    CHECK (ai_status IN ('pending', 'processing', 'completed', 'failed')),
  ai_error text,
  anonymous boolean NOT NULL DEFAULT true,
  public_attribution_name text,
  consent_given boolean NOT NULL DEFAULT true,
  image_url text,
  image_path text,
  ai_summary text,
  ai_confidence numeric(4, 3) CHECK (ai_confidence IS NULL OR (ai_confidence >= 0 AND ai_confidence <= 1)),
  ai_keywords text[] NOT NULL DEFAULT '{}',
  embedding vector(1536),
  content_hash text,
  submission_fingerprint text,
  reviewed_by uuid REFERENCES public.admin_users(id) ON DELETE SET NULL,
  reviewed_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT timezone('utc', now()),
  updated_at timestamptz NOT NULL DEFAULT timezone('utc', now())
);

CREATE TRIGGER trg_submissions_updated_at
  BEFORE UPDATE ON public.submissions
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE INDEX IF NOT EXISTS idx_submissions_country_created
  ON public.submissions (country_code, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_submissions_location
  ON public.submissions (country_code, state_or_province, district_or_region, city);

CREATE INDEX IF NOT EXISTS idx_submissions_category_created
  ON public.submissions (category_id, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_submissions_status_created
  ON public.submissions (status, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_submissions_ai_status
  ON public.submissions (ai_status, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_submissions_group
  ON public.submissions (problem_group_id);

CREATE INDEX IF NOT EXISTS idx_submissions_content_hash
  ON public.submissions (content_hash);

CREATE INDEX IF NOT EXISTS idx_submissions_embedding_hnsw
  ON public.submissions USING hnsw (embedding vector_cosine_ops);

-- ------------------------------------------------------------------------------
-- 5. REPORTS (Admin-generated analytical briefs; NULL country_code = All Countries)
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.reports (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  country_code char(2) CHECK (
    country_code IS NULL OR (country_code ~ '^[A-Z]{2}$' AND country_code NOT IN ('XX', 'ZZ'))
  ),
  country_name text NOT NULL DEFAULT 'LAUE — All Countries',
  category_id uuid REFERENCES public.categories(id) ON DELETE SET NULL,
  location text,
  state_or_province text,
  district_or_region text,
  city text,
  summary text NOT NULL,
  observations text NOT NULL DEFAULT '',
  limitations text NOT NULL DEFAULT '',
  total_submissions integer NOT NULL DEFAULT 0 CHECK (total_submissions >= 0),
  reporting_period text NOT NULL,
  period_start date,
  period_end date,
  report_data jsonb NOT NULL DEFAULT '{}'::jsonb,
  ai_narrative_generated boolean NOT NULL DEFAULT false,
  status text NOT NULL DEFAULT 'drafted'
    CHECK (status IN ('drafted', 'reviewed', 'approved')),
  created_by uuid REFERENCES public.admin_users(id) ON DELETE SET NULL,
  reviewed_by uuid REFERENCES public.admin_users(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT timezone('utc', now()),
  updated_at timestamptz NOT NULL DEFAULT timezone('utc', now())
);

CREATE TRIGGER trg_reports_updated_at
  BEFORE UPDATE ON public.reports
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE INDEX IF NOT EXISTS idx_reports_country_created
  ON public.reports (country_code, created_at DESC);

-- ------------------------------------------------------------------------------
-- 6. ORGANIZATIONS & REPORT OUTREACH
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.organizations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  organization_type text NOT NULL CHECK (
    organization_type IN (
      'government_department',
      'municipality',
      'ngo',
      'research_institution',
      'community_organization'
    )
  ),
  country_code char(2) NOT NULL CHECK (
    country_code ~ '^[A-Z]{2}$' AND country_code NOT IN ('XX', 'ZZ')
  ),
  country_name text NOT NULL,
  location text,
  geographic_coverage text,
  contact_information text NOT NULL,
  website text,
  created_at timestamptz NOT NULL DEFAULT timezone('utc', now()),
  updated_at timestamptz NOT NULL DEFAULT timezone('utc', now())
);

CREATE TRIGGER trg_organizations_updated_at
  BEFORE UPDATE ON public.organizations
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE INDEX IF NOT EXISTS idx_organizations_country_type
  ON public.organizations (country_code, organization_type);

CREATE TABLE IF NOT EXISTS public.organization_categories (
  organization_id uuid NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  category_id uuid NOT NULL REFERENCES public.categories(id) ON DELETE CASCADE,
  PRIMARY KEY (organization_id, category_id)
);

CREATE TABLE IF NOT EXISTS public.report_organizations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  report_id uuid NOT NULL REFERENCES public.reports(id) ON DELETE CASCADE,
  organization_id uuid NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  status text NOT NULL DEFAULT 'drafted'
    CHECK (status IN ('drafted', 'reviewed', 'approved', 'sent', 'acknowledged')),
  notes text,
  approved_by uuid REFERENCES public.admin_users(id) ON DELETE SET NULL,
  approved_at timestamptz,
  sent_at timestamptz,
  acknowledged_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT timezone('utc', now()),
  updated_at timestamptz NOT NULL DEFAULT timezone('utc', now()),
  UNIQUE (report_id, organization_id)
);

CREATE TRIGGER trg_report_organizations_updated_at
  BEFORE UPDATE ON public.report_organizations
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE INDEX IF NOT EXISTS idx_report_orgs_report
  ON public.report_organizations (report_id, status);

-- ------------------------------------------------------------------------------
-- 7. PLATFORM SETTINGS, RATE LIMITS, CONTACT MESSAGES & AUDIT LOGS
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.platform_settings (
  key text PRIMARY KEY,
  value jsonb NOT NULL,
  updated_by uuid REFERENCES public.admin_users(id) ON DELETE SET NULL,
  updated_at timestamptz NOT NULL DEFAULT timezone('utc', now())
);

CREATE TABLE IF NOT EXISTS public.rate_limits (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  bucket_key text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT timezone('utc', now())
);

CREATE INDEX IF NOT EXISTS idx_rate_limits_bucket_created
  ON public.rate_limits (bucket_key, created_at DESC);

CREATE TABLE IF NOT EXISTS public.contact_messages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL CHECK (char_length(trim(name)) BETWEEN 2 AND 120),
  email text NOT NULL,
  subject text NOT NULL CHECK (char_length(trim(subject)) BETWEEN 3 AND 180),
  message text NOT NULL CHECK (char_length(trim(message)) BETWEEN 10 AND 4000),
  country_code char(2) CHECK (country_code IS NULL OR country_code ~ '^[A-Z]{2}$'),
  status text NOT NULL DEFAULT 'new' CHECK (status IN ('new', 'reviewed', 'archived')),
  created_at timestamptz NOT NULL DEFAULT timezone('utc', now())
);

CREATE TABLE IF NOT EXISTS public.audit_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  admin_user_id uuid REFERENCES public.admin_users(id) ON DELETE SET NULL,
  action text NOT NULL,
  entity_type text NOT NULL,
  entity_id text,
  metadata jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT timezone('utc', now())
);

CREATE INDEX IF NOT EXISTS idx_audit_logs_created
  ON public.audit_logs (created_at DESC);
