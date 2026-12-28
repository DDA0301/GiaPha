-- Public read-only access to a shared tree/branch, keyed by the SHA-256 hash
-- of the share link token. Runs as the function owner so the public page does
-- not need the service role key, while exposing only the safe columns:
-- contact details, private details, photos, events and gallery stay hidden.
--
-- Safe to run more than once.

CREATE OR REPLACE FUNCTION public.get_public_share(p_token_hash text)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  share_row public.tree_shares%ROWTYPE;
  tree_row public.trees%ROWTYPE;
  person_rows jsonb;
  rel_rows jsonb;
BEGIN
  IF p_token_hash IS NULL OR length(p_token_hash) <> 64 THEN
    RETURN NULL;
  END IF;

  SELECT * INTO share_row
  FROM public.tree_shares
  WHERE token_hash = p_token_hash
    AND is_active = true
    AND (expires_at IS NULL OR expires_at > now())
  LIMIT 1;

  IF NOT FOUND THEN
    RETURN NULL;
  END IF;

  SELECT * INTO tree_row FROM public.trees WHERE id = share_row.tree_id;
  IF NOT FOUND THEN
    RETURN NULL;
  END IF;

  SELECT COALESCE(jsonb_agg(jsonb_build_object(
    'id', p.id,
    'full_name', p.full_name,
    'gender', p.gender,
    'birth_year', p.birth_year,
    'birth_month', p.birth_month,
    'birth_day', p.birth_day,
    'death_year', p.death_year,
    'death_month', p.death_month,
    'death_day', p.death_day,
    'death_lunar_year', p.death_lunar_year,
    'death_lunar_month', p.death_lunar_month,
    'death_lunar_day', p.death_lunar_day,
    'is_deceased', p.is_deceased,
    'is_in_law', p.is_in_law,
    'birth_order', p.birth_order,
    'generation', p.generation,
    'other_names', p.other_names,
    'note', CASE WHEN share_row.include_notes THEN p.note ELSE NULL END,
    'burial_place',
      CASE WHEN share_row.include_notes THEN p.burial_place ELSE NULL END
  )), '[]'::jsonb)
  INTO person_rows
  FROM public.persons p
  WHERE p.tree_id = share_row.tree_id;

  SELECT COALESCE(jsonb_agg(jsonb_build_object(
    'id', r.id,
    'type', r.type,
    'person_a', r.person_a,
    'person_b', r.person_b
  )), '[]'::jsonb)
  INTO rel_rows
  FROM public.relationships r
  WHERE r.tree_id = share_row.tree_id;

  UPDATE public.tree_shares
  SET view_count = view_count + 1, last_viewed_at = now()
  WHERE id = share_row.id;

  RETURN jsonb_build_object(
    'share', jsonb_build_object(
      'label', share_row.label,
      'include_notes', share_row.include_notes,
      'root_person_id', share_row.root_person_id,
      'expires_at', share_row.expires_at,
      'created_at', share_row.created_at
    ),
    'tree', jsonb_build_object(
      'name', tree_row.name,
      'description', tree_row.description
    ),
    'persons', person_rows,
    'relationships', rel_rows
  );
END;
$$;

REVOKE ALL ON FUNCTION public.get_public_share(text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_public_share(text) TO anon, authenticated, service_role;

NOTIFY pgrst, 'reload schema';
