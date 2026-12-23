-- ==============================================================================
-- LAUE — Migration 0002: Row Level Security & Authorization Functions
-- ==============================================================================

-- Helper: resolves whether the current authenticated Supabase user is an active allowlisted admin.
CREATE OR REPLACE FUNCTION public.is_active_admin()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.admin_users au
    WHERE au.is_active = true
      AND (
        au.auth_user_id = auth.uid()
        OR (
          au.auth_user_id IS NULL
          AND auth.uid() IS NOT NULL
          AND au.email = lower(coalesce(auth.jwt() ->> 'email', ''))
        )
      )
  );
$$;

-- Helper: resolves whether the current authenticated user is an active SUPER_ADMIN.
CREATE OR REPLACE FUNCTION public.is_super_admin()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.admin_users au
    WHERE au.is_active = true
      AND au.role = 'SUPER_ADMIN'
      AND (
        au.auth_user_id = auth.uid()
        OR (
          au.auth_user_id IS NULL
          AND auth.uid() IS NOT NULL
          AND au.email = lower(coalesce(auth.jwt() ->> 'email', ''))
        )
      )
  );
$$;

-- Enable RLS on every table
ALTER TABLE public.categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.admin_users ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.problem_groups ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.submissions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.reports ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.organizations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.organization_categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.report_organizations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.platform_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.rate_limits ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.contact_messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.audit_logs ENABLE ROW LEVEL SECURITY;

-- ------------------------------------------------------------------------------
-- CATEGORIES
-- ------------------------------------------------------------------------------
DROP POLICY IF EXISTS categories_public_read ON public.categories;
CREATE POLICY categories_public_read ON public.categories
  FOR SELECT
  USING (is_active = true OR public.is_active_admin());

DROP POLICY IF EXISTS categories_super_admin_write ON public.categories;
CREATE POLICY categories_super_admin_write ON public.categories
  FOR ALL
  USING (public.is_super_admin())
  WITH CHECK (public.is_super_admin());

-- ------------------------------------------------------------------------------
-- ADMIN USERS (Never publicly readable; SUPER_ADMIN manages allowlist)
-- ------------------------------------------------------------------------------
DROP POLICY IF EXISTS admin_users_admin_read ON public.admin_users;
CREATE POLICY admin_users_admin_read ON public.admin_users
  FOR SELECT
  USING (public.is_active_admin());

DROP POLICY IF EXISTS admin_users_super_admin_insert ON public.admin_users;
CREATE POLICY admin_users_super_admin_insert ON public.admin_users
  FOR INSERT
  WITH CHECK (public.is_super_admin());

DROP POLICY IF EXISTS admin_users_super_admin_update ON public.admin_users;
CREATE POLICY admin_users_super_admin_update ON public.admin_users
  FOR UPDATE
  USING (public.is_super_admin())
  WITH CHECK (public.is_super_admin());

DROP POLICY IF EXISTS admin_users_super_admin_delete ON public.admin_users;
CREATE POLICY admin_users_super_admin_delete ON public.admin_users
  FOR DELETE
  USING (public.is_super_admin());

-- ------------------------------------------------------------------------------
-- PROBLEM GROUPS (Public reads non-trivial public groups; admins manage all)
-- ------------------------------------------------------------------------------
DROP POLICY IF EXISTS problem_groups_public_read ON public.problem_groups;
CREATE POLICY problem_groups_public_read ON public.problem_groups
  FOR SELECT
  USING ((is_public = true AND submission_count >= 2) OR public.is_active_admin());

DROP POLICY IF EXISTS problem_groups_admin_write ON public.problem_groups;
CREATE POLICY problem_groups_admin_write ON public.problem_groups
  FOR ALL
  USING (public.is_active_admin())
  WITH CHECK (public.is_active_admin());

-- ------------------------------------------------------------------------------
-- SUBMISSIONS (Locked to active admins & service_role; public reads go through server sanitization)
-- ------------------------------------------------------------------------------
DROP POLICY IF EXISTS submissions_admin_read ON public.submissions;
CREATE POLICY submissions_admin_read ON public.submissions
  FOR SELECT
  USING (public.is_active_admin());

DROP POLICY IF EXISTS submissions_admin_update ON public.submissions;
CREATE POLICY submissions_admin_update ON public.submissions
  FOR UPDATE
  USING (public.is_active_admin())
  WITH CHECK (public.is_active_admin());

DROP POLICY IF EXISTS submissions_admin_delete ON public.submissions;
CREATE POLICY submissions_admin_delete ON public.submissions
  FOR DELETE
  USING (public.is_active_admin());

-- ------------------------------------------------------------------------------
-- REPORTS, ORGANIZATIONS & OUTREACH (Strictly active admins only)
-- ------------------------------------------------------------------------------
DROP POLICY IF EXISTS reports_admin_all ON public.reports;
CREATE POLICY reports_admin_all ON public.reports
  FOR ALL
  USING (public.is_active_admin())
  WITH CHECK (public.is_active_admin());

DROP POLICY IF EXISTS organizations_admin_all ON public.organizations;
CREATE POLICY organizations_admin_all ON public.organizations
  FOR ALL
  USING (public.is_active_admin())
  WITH CHECK (public.is_active_admin());

DROP POLICY IF EXISTS org_categories_admin_all ON public.organization_categories;
CREATE POLICY org_categories_admin_all ON public.organization_categories
  FOR ALL
  USING (public.is_active_admin())
  WITH CHECK (public.is_active_admin());

DROP POLICY IF EXISTS report_orgs_admin_all ON public.report_organizations;
CREATE POLICY report_orgs_admin_all ON public.report_organizations
  FOR ALL
  USING (public.is_active_admin())
  WITH CHECK (public.is_active_admin());

-- ------------------------------------------------------------------------------
-- PLATFORM SETTINGS, RATE LIMITS, CONTACT MESSAGES & AUDIT LOGS
-- ------------------------------------------------------------------------------
DROP POLICY IF EXISTS platform_settings_admin_read ON public.platform_settings;
CREATE POLICY platform_settings_admin_read ON public.platform_settings
  FOR SELECT
  USING (public.is_active_admin());

DROP POLICY IF EXISTS platform_settings_super_admin_write ON public.platform_settings;
CREATE POLICY platform_settings_super_admin_write ON public.platform_settings
  FOR ALL
  USING (public.is_super_admin())
  WITH CHECK (public.is_super_admin());

-- Rate limits are server-managed via service_role only (no public/admin client policy)

DROP POLICY IF EXISTS contact_messages_admin_read ON public.contact_messages;
CREATE POLICY contact_messages_admin_read ON public.contact_messages
  FOR SELECT
  USING (public.is_active_admin());

DROP POLICY IF EXISTS contact_messages_admin_update ON public.contact_messages;
CREATE POLICY contact_messages_admin_update ON public.contact_messages
  FOR UPDATE
  USING (public.is_active_admin())
  WITH CHECK (public.is_active_admin());

DROP POLICY IF EXISTS audit_logs_admin_read ON public.audit_logs;
CREATE POLICY audit_logs_admin_read ON public.audit_logs
  FOR SELECT
  USING (public.is_active_admin());

DROP POLICY IF EXISTS audit_logs_admin_insert ON public.audit_logs;
CREATE POLICY audit_logs_admin_insert ON public.audit_logs
  FOR INSERT
  WITH CHECK (public.is_active_admin());
