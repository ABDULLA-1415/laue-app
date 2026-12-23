-- ==============================================================================
-- LAUE — Migration 0003: Semantic Vector Matching & Country Analytics RPCs
-- ==============================================================================

-- Find semantically similar submissions within the same country (for AI grouping & duplicate awareness)
CREATE OR REPLACE FUNCTION public.match_similar_submissions(
  query_embedding vector(1536),
  p_country_code char(2),
  p_exclude_submission_id uuid DEFAULT NULL,
  p_match_threshold float DEFAULT 0.76,
  p_match_count int DEFAULT 8
)
RETURNS TABLE (
  id uuid,
  title text,
  ai_summary text,
  category_id uuid,
  problem_group_id uuid,
  country_code char(2),
  state_or_province text,
  district_or_region text,
  city text,
  similarity float
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT
    s.id,
    s.title,
    s.ai_summary,
    s.category_id,
    s.problem_group_id,
    s.country_code,
    s.state_or_province,
    s.district_or_region,
    s.city,
    1 - (s.embedding <=> query_embedding) AS similarity
  FROM public.submissions s
  WHERE s.embedding IS NOT NULL
    AND s.country_code = p_country_code
    AND s.status IN ('pending', 'reviewed')
    AND (p_exclude_submission_id IS NULL OR s.id <> p_exclude_submission_id)
    AND (1 - (s.embedding <=> query_embedding)) >= p_match_threshold
  ORDER BY s.embedding <=> query_embedding ASC
  LIMIT p_match_count;
$$;

-- Find matching problem group centroids within the same country and compatible category
CREATE OR REPLACE FUNCTION public.match_similar_problem_groups(
  query_embedding vector(1536),
  p_country_code char(2),
  p_category_id uuid DEFAULT NULL,
  p_match_threshold float DEFAULT 0.78,
  p_match_count int DEFAULT 5
)
RETURNS TABLE (
  id uuid,
  title text,
  category_id uuid,
  country_code char(2),
  state_or_province text,
  district_or_region text,
  city text,
  geographic_scope text,
  group_summary text,
  submission_count integer,
  similarity float
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT
    pg.id,
    pg.title,
    pg.category_id,
    pg.country_code,
    pg.state_or_province,
    pg.district_or_region,
    pg.city,
    pg.geographic_scope,
    pg.group_summary,
    pg.submission_count,
    1 - (pg.centroid_embedding <=> query_embedding) AS similarity
  FROM public.problem_groups pg
  WHERE pg.centroid_embedding IS NOT NULL
    AND pg.country_code = p_country_code
    AND (p_category_id IS NULL OR pg.category_id = p_category_id)
    AND (1 - (pg.centroid_embedding <=> query_embedding)) >= p_match_threshold
  ORDER BY pg.centroid_embedding <=> query_embedding ASC
  LIMIT p_match_count;
$$;

-- Country-wise submission distribution (only real ISO country rows, never fake global rows)
CREATE OR REPLACE FUNCTION public.get_country_distribution(
  p_limit int DEFAULT 250
)
RETURNS TABLE (
  country_code char(2),
  country_name text,
  submission_count bigint,
  group_count bigint,
  latest_submission_at timestamptz
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT
    s.country_code,
    MAX(s.country_name) AS country_name,
    COUNT(*)::bigint AS submission_count,
    COUNT(DISTINCT s.problem_group_id)::bigint AS group_count,
    MAX(s.created_at) AS latest_submission_at
  FROM public.submissions s
  WHERE s.status IN ('pending', 'reviewed')
  GROUP BY s.country_code
  ORDER BY submission_count DESC, country_name ASC
  LIMIT p_limit;
$$;

-- Restrict direct execution of internal vector RPCs from anonymous clients; server routes call via service_role/admin
REVOKE ALL ON FUNCTION public.match_similar_submissions(vector, char, uuid, float, int) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.match_similar_problem_groups(vector, char, uuid, float, int) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.get_country_distribution(int) FROM PUBLIC;

GRANT EXECUTE ON FUNCTION public.match_similar_submissions(vector, char, uuid, float, int) TO service_role;
GRANT EXECUTE ON FUNCTION public.match_similar_problem_groups(vector, char, uuid, float, int) TO service_role;
GRANT EXECUTE ON FUNCTION public.get_country_distribution(int) TO service_role;
