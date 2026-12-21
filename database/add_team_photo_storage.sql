INSERT INTO storage.buckets (
  id,
  name,
  public,
  file_size_limit,
  allowed_mime_types
)
VALUES (
  'team-photos',
  'team-photos',
  TRUE,
  15728640,
  ARRAY['image/avif', 'image/gif', 'image/jpeg', 'image/png', 'image/webp']
)
ON CONFLICT (id) DO UPDATE SET
  public = EXCLUDED.public,
  file_size_limit = EXCLUDED.file_size_limit,
  allowed_mime_types = EXCLUDED.allowed_mime_types;

CREATE OR REPLACE FUNCTION public.can_upload_team_photos()
RETURNS BOOLEAN
LANGUAGE SQL
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.superadmins AS superadmin
    WHERE LOWER(superadmin.email) = LOWER(
      COALESCE((SELECT auth.jwt()) ->> 'email', '')
    )
      AND superadmin.is_active IS TRUE
  );
$$;

REVOKE ALL ON FUNCTION public.can_upload_team_photos() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.can_upload_team_photos() TO authenticated;

DROP POLICY IF EXISTS team_photos_active_superadmin_upload
  ON storage.objects;

CREATE POLICY team_photos_active_superadmin_upload
  ON storage.objects
  FOR INSERT
  TO authenticated
  WITH CHECK (
    bucket_id = 'team-photos'
    AND public.can_upload_team_photos()
  );
