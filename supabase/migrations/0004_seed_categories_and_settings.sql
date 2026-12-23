-- ==============================================================================
-- LAUE — Migration 0004: Default Categories, Platform Settings & Storage Bucket
-- ==============================================================================

INSERT INTO public.categories (slug, name, description, icon, is_active, sort_order)
VALUES
  ('infrastructure', 'Infrastructure', 'Roads, bridges, drainage, electricity grids, street lighting, and physical public infrastructure.', 'building-2', true, 1),
  ('healthcare', 'Healthcare', 'Hospitals, clinics, primary care access, medicine availability, emergency response, and public health.', 'heart-pulse', true, 2),
  ('education', 'Education', 'Schools, classrooms, teacher staffing, educational resources, digital access, and training facilities.', 'graduation-cap', true, 3),
  ('environment', 'Environment', 'Air and water quality, waste disposal, pollution, urban heat, green cover, and ecological hazards.', 'leaf', true, 4),
  ('transportation', 'Transportation', 'Public transit reliability, road safety, pedestrian access, traffic bottlenecks, and regional connectivity.', 'bus', true, 5),
  ('public-services', 'Public Services', 'Administrative delays, civic documentation, municipal responsiveness, and essential public service delivery.', 'landmark', true, 6),
  ('employment', 'Employment', 'Local job scarcity, workplace fairness, skills gaps, informal labor challenges, and livelihood barriers.', 'briefcase', true, 7),
  ('water-and-sanitation', 'Water and Sanitation', 'Clean drinking water shortages, irregular supply, sewage overflow, sanitation facilities, and hygiene access.', 'droplets', true, 8),
  ('safety', 'Safety', 'Neighborhood lighting, emergency infrastructure, disaster preparedness, hazard reporting, and community safety.', 'shield-alert', true, 9),
  ('other', 'Other', 'Community challenges and civic concerns that fall outside primary categories.', 'layers', true, 10)
ON CONFLICT (slug) DO UPDATE SET
  name = EXCLUDED.name,
  description = EXCLUDED.description,
  icon = EXCLUDED.icon,
  sort_order = EXCLUDED.sort_order;

INSERT INTO public.platform_settings (key, value)
VALUES
  ('privacy_min_group_size', '2'::jsonb),
  ('rate_limit_max_submissions_per_hour', '5'::jsonb),
  ('ai_auto_process', 'true'::jsonb),
  ('ai_similarity_threshold', '0.78'::jsonb)
ON CONFLICT (key) DO NOTHING;

-- Provision public-read storage bucket for sanitized problem evidence photos
-- Uploads happen exclusively through authenticated Next.js API validation using service_role.
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema = 'storage' AND table_name = 'buckets') THEN
    INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
    VALUES (
      'submission-images',
      'submission-images',
      true,
      5242880,
      ARRAY['image/jpeg', 'image/png', 'image/webp']
    )
    ON CONFLICT (id) DO UPDATE SET
      file_size_limit = EXCLUDED.file_size_limit,
      allowed_mime_types = EXCLUDED.allowed_mime_types;

    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema = 'storage' AND table_name = 'objects') THEN
      DROP POLICY IF EXISTS "Public read submission images" ON storage.objects;
      CREATE POLICY "Public read submission images"
        ON storage.objects FOR SELECT
        USING (bucket_id = 'submission-images');
    END IF;
  END IF;
END $$;
