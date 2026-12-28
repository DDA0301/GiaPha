-- Multiple family trees ("dòng họ") in one installation.
--
-- Every family-data row belongs to exactly one tree; users belong to one or
-- more trees with a per-tree role (admin/editor/member). A global
-- profiles.role='admin' account still manages accounts and all trees.
--
-- Existing data is moved into a default tree. Existing active accounts keep
-- their current role in that tree. Newly activated accounts are added to the
-- default tree automatically (trigger on profiles).
--
-- Safe to run more than once.

-- ─── Tables ────────────────────────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS public.trees (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  name text NOT NULL CHECK (char_length(trim(name)) BETWEEN 1 AND 120),
  description text,
  created_by uuid REFERENCES auth.users (id) ON DELETE SET NULL,
  created_at timestamptz DEFAULT now() NOT NULL,
  updated_at timestamptz DEFAULT now() NOT NULL
);

CREATE TABLE IF NOT EXISTS public.tree_members (
  tree_id uuid NOT NULL REFERENCES public.trees (id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES auth.users (id) ON DELETE CASCADE,
  role public.user_role_enum NOT NULL DEFAULT 'member',
  created_at timestamptz DEFAULT now() NOT NULL,
  PRIMARY KEY (tree_id, user_id)
);

CREATE INDEX IF NOT EXISTS tree_members_user_id_idx ON public.tree_members (user_id);

-- ─── tree_id on the family data tables ─────────────────────────────────────

ALTER TABLE public.persons ADD COLUMN IF NOT EXISTS tree_id uuid;
ALTER TABLE public.relationships ADD COLUMN IF NOT EXISTS tree_id uuid;
ALTER TABLE public.custom_events ADD COLUMN IF NOT EXISTS tree_id uuid;
ALTER TABLE public.gallery_items ADD COLUMN IF NOT EXISTS tree_id uuid;
ALTER TABLE public.gallery_item_persons ADD COLUMN IF NOT EXISTS tree_id uuid;

-- The default tree holding all pre-existing data.
INSERT INTO public.trees (name, description)
SELECT 'Gia phả', 'Cây gia phả mặc định'
WHERE NOT EXISTS (SELECT 1 FROM public.trees);

UPDATE public.persons
SET tree_id = (SELECT id FROM public.trees ORDER BY created_at, id LIMIT 1)
WHERE tree_id IS NULL;

UPDATE public.relationships
SET tree_id = (SELECT id FROM public.trees ORDER BY created_at, id LIMIT 1)
WHERE tree_id IS NULL;

UPDATE public.custom_events
SET tree_id = (SELECT id FROM public.trees ORDER BY created_at, id LIMIT 1)
WHERE tree_id IS NULL;

UPDATE public.gallery_items
SET tree_id = (SELECT id FROM public.trees ORDER BY created_at, id LIMIT 1)
WHERE tree_id IS NULL;

UPDATE public.gallery_item_persons g
SET tree_id = i.tree_id
FROM public.gallery_items i
WHERE g.gallery_item_id = i.id AND g.tree_id IS NULL;

UPDATE public.gallery_item_persons
SET tree_id = (SELECT id FROM public.trees ORDER BY created_at, id LIMIT 1)
WHERE tree_id IS NULL;

ALTER TABLE public.persons ALTER COLUMN tree_id SET NOT NULL;
ALTER TABLE public.relationships ALTER COLUMN tree_id SET NOT NULL;
ALTER TABLE public.custom_events ALTER COLUMN tree_id SET NOT NULL;
ALTER TABLE public.gallery_items ALTER COLUMN tree_id SET NOT NULL;
ALTER TABLE public.gallery_item_persons ALTER COLUMN tree_id SET NOT NULL;

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'persons_tree_id_fkey') THEN
    ALTER TABLE public.persons ADD CONSTRAINT persons_tree_id_fkey
      FOREIGN KEY (tree_id) REFERENCES public.trees (id) ON DELETE CASCADE;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'relationships_tree_id_fkey') THEN
    ALTER TABLE public.relationships ADD CONSTRAINT relationships_tree_id_fkey
      FOREIGN KEY (tree_id) REFERENCES public.trees (id) ON DELETE CASCADE;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'custom_events_tree_id_fkey') THEN
    ALTER TABLE public.custom_events ADD CONSTRAINT custom_events_tree_id_fkey
      FOREIGN KEY (tree_id) REFERENCES public.trees (id) ON DELETE CASCADE;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'gallery_items_tree_id_fkey') THEN
    ALTER TABLE public.gallery_items ADD CONSTRAINT gallery_items_tree_id_fkey
      FOREIGN KEY (tree_id) REFERENCES public.trees (id) ON DELETE CASCADE;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'gallery_item_persons_tree_id_fkey') THEN
    ALTER TABLE public.gallery_item_persons ADD CONSTRAINT gallery_item_persons_tree_id_fkey
      FOREIGN KEY (tree_id) REFERENCES public.trees (id) ON DELETE CASCADE;
  END IF;
END;
$$;

CREATE INDEX IF NOT EXISTS idx_persons_tree_id ON public.persons (tree_id);
CREATE INDEX IF NOT EXISTS idx_relationships_tree_id ON public.relationships (tree_id);
CREATE INDEX IF NOT EXISTS idx_custom_events_tree_id ON public.custom_events (tree_id);
CREATE INDEX IF NOT EXISTS idx_gallery_items_tree_id ON public.gallery_items (tree_id);
CREATE INDEX IF NOT EXISTS idx_gallery_item_persons_tree_id ON public.gallery_item_persons (tree_id);

-- Existing active accounts keep their role in the default tree.
INSERT INTO public.tree_members (tree_id, user_id, role)
SELECT t.id, p.id, p.role
FROM public.profiles p
CROSS JOIN LATERAL (
  SELECT id FROM public.trees ORDER BY created_at, id LIMIT 1
) t
WHERE p.is_active
ON CONFLICT (tree_id, user_id) DO NOTHING;

-- ─── Membership sync for newly approved accounts / role changes ────────────

CREATE OR REPLACE FUNCTION public.sync_tree_membership()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_tree uuid;
BEGIN
  IF NEW.is_active THEN
    SELECT id INTO v_tree FROM public.trees ORDER BY created_at, id LIMIT 1;
    IF v_tree IS NULL THEN
      INSERT INTO public.trees (name, created_by)
      VALUES ('Gia phả', NEW.id)
      RETURNING id INTO v_tree;
    END IF;
    INSERT INTO public.tree_members (tree_id, user_id, role)
    VALUES (v_tree, NEW.id, NEW.role)
    ON CONFLICT (tree_id, user_id) DO UPDATE SET role = EXCLUDED.role;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS tr_profiles_sync_tree ON public.profiles;
CREATE TRIGGER tr_profiles_sync_tree
  AFTER INSERT OR UPDATE OF is_active, role ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.sync_tree_membership();

-- ─── Access helpers ────────────────────────────────────────────────────────

CREATE OR REPLACE FUNCTION public.is_tree_member(tid uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT public.is_active_user() AND (
    public.is_admin()
    OR EXISTS (
      SELECT 1 FROM public.tree_members tm
      WHERE tm.tree_id = tid AND tm.user_id = auth.uid()
    )
  );
$$;

CREATE OR REPLACE FUNCTION public.has_tree_role(tid uuid, roles text[])
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT public.is_active_user() AND (
    public.is_admin()
    OR EXISTS (
      SELECT 1 FROM public.tree_members tm
      WHERE tm.tree_id = tid
        AND tm.user_id = auth.uid()
        AND tm.role::text = ANY (roles)
    )
  );
$$;

CREATE OR REPLACE FUNCTION public.has_person_tree_role(pid uuid, roles text[])
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.persons p
    WHERE p.id = pid AND public.has_tree_role(p.tree_id, roles)
  );
$$;

REVOKE ALL ON FUNCTION public.is_tree_member(uuid) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.has_tree_role(uuid, text[]) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.has_person_tree_role(uuid, text[]) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.sync_tree_membership() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.is_tree_member(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.has_tree_role(uuid, text[]) TO authenticated;
GRANT EXECUTE ON FUNCTION public.has_person_tree_role(uuid, text[]) TO authenticated;

-- ─── RLS ───────────────────────────────────────────────────────────────────

ALTER TABLE public.trees ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.tree_members ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Tree members can view trees" ON public.trees;
CREATE POLICY "Tree members can view trees" ON public.trees
  FOR SELECT TO authenticated
  USING (public.is_admin() OR public.is_tree_member(id));

DROP POLICY IF EXISTS "Admins can create trees" ON public.trees;
CREATE POLICY "Admins can create trees" ON public.trees
  FOR INSERT TO authenticated
  WITH CHECK (public.is_admin() AND created_by = auth.uid());

DROP POLICY IF EXISTS "Tree admins can update trees" ON public.trees;
CREATE POLICY "Tree admins can update trees" ON public.trees
  FOR UPDATE TO authenticated
  USING (public.is_admin() OR public.has_tree_role(id, ARRAY['admin']))
  WITH CHECK (public.is_admin() OR public.has_tree_role(id, ARRAY['admin']));

DROP POLICY IF EXISTS "Tree admins can delete trees" ON public.trees;
CREATE POLICY "Tree admins can delete trees" ON public.trees
  FOR DELETE TO authenticated
  USING (public.is_admin());

DROP POLICY IF EXISTS "Members can view tree memberships" ON public.tree_members;
CREATE POLICY "Members can view tree memberships" ON public.tree_members
  FOR SELECT TO authenticated
  USING (
    public.is_admin()
    OR user_id = auth.uid()
    OR public.has_tree_role(tree_id, ARRAY['admin'])
  );

DROP POLICY IF EXISTS "Tree admins can add members" ON public.tree_members;
CREATE POLICY "Tree admins can add members" ON public.tree_members
  FOR INSERT TO authenticated
  WITH CHECK (public.is_admin() OR public.has_tree_role(tree_id, ARRAY['admin']));

DROP POLICY IF EXISTS "Tree admins can update members" ON public.tree_members;
CREATE POLICY "Tree admins can update members" ON public.tree_members
  FOR UPDATE TO authenticated
  USING (public.is_admin() OR public.has_tree_role(tree_id, ARRAY['admin']))
  WITH CHECK (public.is_admin() OR public.has_tree_role(tree_id, ARRAY['admin']));

DROP POLICY IF EXISTS "Tree admins can remove members" ON public.tree_members;
CREATE POLICY "Tree admins can remove members" ON public.tree_members
  FOR DELETE TO authenticated
  USING (public.is_admin() OR public.has_tree_role(tree_id, ARRAY['admin']));

GRANT SELECT, INSERT, UPDATE, DELETE ON public.trees TO authenticated;
GRANT ALL ON public.trees TO service_role;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.tree_members TO authenticated;
GRANT ALL ON public.tree_members TO service_role;

-- Replace every existing policy on the data tables so no broad policy from
-- earlier versions survives and grants access across trees.
DO $$
DECLARE
  pol record;
BEGIN
  FOR pol IN
    SELECT policyname, tablename
    FROM pg_policies
    WHERE schemaname = 'public'
      AND tablename IN (
        'persons', 'relationships', 'custom_events',
        'person_details_private', 'gallery_items', 'gallery_item_persons'
      )
  LOOP
    EXECUTE format('DROP POLICY IF EXISTS %I ON public.%I', pol.policyname, pol.tablename);
  END LOOP;
END;
$$;

CREATE POLICY "Tree members can view persons" ON public.persons
  FOR SELECT TO authenticated USING (public.is_tree_member(tree_id));
CREATE POLICY "Tree editors can insert persons" ON public.persons
  FOR INSERT TO authenticated WITH CHECK (public.has_tree_role(tree_id, ARRAY['admin', 'editor']));
CREATE POLICY "Tree editors can update persons" ON public.persons
  FOR UPDATE TO authenticated
  USING (public.has_tree_role(tree_id, ARRAY['admin', 'editor']))
  WITH CHECK (public.has_tree_role(tree_id, ARRAY['admin', 'editor']));
CREATE POLICY "Tree editors can delete persons" ON public.persons
  FOR DELETE TO authenticated USING (public.has_tree_role(tree_id, ARRAY['admin', 'editor']));

CREATE POLICY "Tree members can view relationships" ON public.relationships
  FOR SELECT TO authenticated USING (public.is_tree_member(tree_id));
CREATE POLICY "Tree editors can insert relationships" ON public.relationships
  FOR INSERT TO authenticated WITH CHECK (public.has_tree_role(tree_id, ARRAY['admin', 'editor']));
CREATE POLICY "Tree editors can update relationships" ON public.relationships
  FOR UPDATE TO authenticated
  USING (public.has_tree_role(tree_id, ARRAY['admin', 'editor']))
  WITH CHECK (public.has_tree_role(tree_id, ARRAY['admin', 'editor']));
CREATE POLICY "Tree editors can delete relationships" ON public.relationships
  FOR DELETE TO authenticated USING (public.has_tree_role(tree_id, ARRAY['admin', 'editor']));

CREATE POLICY "Tree members can view custom events" ON public.custom_events
  FOR SELECT TO authenticated USING (public.is_tree_member(tree_id));
CREATE POLICY "Tree members can insert custom events" ON public.custom_events
  FOR INSERT TO authenticated
  WITH CHECK (public.is_tree_member(tree_id) AND auth.uid() = created_by);
CREATE POLICY "Tree event owners can update custom events" ON public.custom_events
  FOR UPDATE TO authenticated
  USING (
    public.is_tree_member(tree_id)
    AND (auth.uid() = created_by OR public.has_tree_role(tree_id, ARRAY['admin']))
  )
  WITH CHECK (
    public.is_tree_member(tree_id)
    AND (auth.uid() = created_by OR public.has_tree_role(tree_id, ARRAY['admin']))
  );
CREATE POLICY "Tree event owners can delete custom events" ON public.custom_events
  FOR DELETE TO authenticated
  USING (
    public.is_tree_member(tree_id)
    AND (auth.uid() = created_by OR public.has_tree_role(tree_id, ARRAY['admin']))
  );

CREATE POLICY "Tree admins can view private details" ON public.person_details_private
  FOR SELECT TO authenticated
  USING (public.has_person_tree_role(person_id, ARRAY['admin']));
CREATE POLICY "Tree admins can manage private details" ON public.person_details_private
  FOR ALL TO authenticated
  USING (public.has_person_tree_role(person_id, ARRAY['admin']))
  WITH CHECK (public.has_person_tree_role(person_id, ARRAY['admin']));

CREATE POLICY "Tree members can view gallery" ON public.gallery_items
  FOR SELECT TO authenticated USING (public.is_tree_member(tree_id));
CREATE POLICY "Tree admins can insert gallery" ON public.gallery_items
  FOR INSERT TO authenticated
  WITH CHECK (public.has_tree_role(tree_id, ARRAY['admin']) AND auth.uid() = created_by);
CREATE POLICY "Tree admins can update gallery" ON public.gallery_items
  FOR UPDATE TO authenticated
  USING (public.has_tree_role(tree_id, ARRAY['admin']))
  WITH CHECK (public.has_tree_role(tree_id, ARRAY['admin']));
CREATE POLICY "Tree admins can delete gallery" ON public.gallery_items
  FOR DELETE TO authenticated USING (public.has_tree_role(tree_id, ARRAY['admin']));

CREATE POLICY "Tree members can view gallery tags" ON public.gallery_item_persons
  FOR SELECT TO authenticated USING (public.is_tree_member(tree_id));
CREATE POLICY "Tree admins can insert gallery tags" ON public.gallery_item_persons
  FOR INSERT TO authenticated WITH CHECK (public.has_tree_role(tree_id, ARRAY['admin']));
CREATE POLICY "Tree admins can update gallery tags" ON public.gallery_item_persons
  FOR UPDATE TO authenticated
  USING (public.has_tree_role(tree_id, ARRAY['admin']))
  WITH CHECK (public.has_tree_role(tree_id, ARRAY['admin']));
CREATE POLICY "Tree admins can delete gallery tags" ON public.gallery_item_persons
  FOR DELETE TO authenticated USING (public.has_tree_role(tree_id, ARRAY['admin']));

-- ─── Restore / import RPCs scoped to one tree ──────────────────────────────

DROP FUNCTION IF EXISTS public.restore_backup(jsonb);
DROP FUNCTION IF EXISTS private.restore_backup(jsonb);
DROP FUNCTION IF EXISTS public.append_import(jsonb);
DROP FUNCTION IF EXISTS private.append_import(jsonb);

CREATE OR REPLACE FUNCTION private.restore_backup(payload jsonb, p_tree_id uuid)
RETURNS jsonb
LANGUAGE plpgsql
VOLATILE
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  section text;
  expected integer;
  actual integer;
  inserted jsonb := '{}'::jsonb;
  tags jsonb;
BEGIN
  IF p_tree_id IS NULL OR NOT public.has_tree_role(p_tree_id, ARRAY['admin']) THEN
    RAISE EXCEPTION 'Access denied.' USING ERRCODE = '42501';
  END IF;

  IF payload IS NULL OR jsonb_typeof(payload) <> 'object' THEN
    RAISE EXCEPTION 'Invalid restore payload: expected a JSON object.'
      USING ERRCODE = '22023';
  END IF;

  IF payload->'version' IS DISTINCT FROM '1'::jsonb THEN
    RAISE EXCEPTION 'Unsupported restore payload version: %. Update the app and run the pending migrations.',
      COALESCE(payload->>'version', 'missing')
      USING ERRCODE = '22023';
  END IF;

  IF jsonb_typeof(payload->'counts') IS DISTINCT FROM 'object' THEN
    RAISE EXCEPTION 'Invalid restore payload: "counts" is missing.'
      USING ERRCODE = '22023';
  END IF;

  FOREACH section IN ARRAY ARRAY[
    'persons', 'relationships', 'person_details_private', 'custom_events'
  ] LOOP
    IF jsonb_typeof(payload->section) IS DISTINCT FROM 'array' THEN
      RAISE EXCEPTION 'Invalid restore payload: "%" must be an array.', section
        USING ERRCODE = '22023';
    END IF;
    IF jsonb_typeof(payload->'counts'->section) IS DISTINCT FROM 'number'
       OR (payload->'counts'->>section)::numeric
          <> jsonb_array_length(payload->section) THEN
      RAISE EXCEPTION 'Invalid restore payload: "%" has % rows, counts says %.',
        section, jsonb_array_length(payload->section),
        COALESCE(payload->'counts'->>section, 'missing')
        USING ERRCODE = '22023';
    END IF;
  END LOOP;

  IF jsonb_array_length(payload->'persons') = 0 THEN
    RAISE EXCEPTION 'Invalid restore payload: the backup has no members.'
      USING ERRCODE = '22023';
  END IF;
  IF jsonb_array_length(payload->'persons') > 10000
     OR jsonb_array_length(payload->'relationships') > 30000
     OR jsonb_array_length(payload->'person_details_private') > 10000
     OR jsonb_array_length(payload->'custom_events') > 10000 THEN
    RAISE EXCEPTION 'Invalid restore payload: too many rows.'
      USING ERRCODE = '22023';
  END IF;

  IF payload->'gallery_item_persons' IS NULL
     OR jsonb_typeof(payload->'gallery_item_persons') = 'null' THEN
    SELECT COALESCE(jsonb_agg(jsonb_build_object(
      'gallery_item_id', t.gallery_item_id, 'person_id', t.person_id
    )), '[]'::jsonb)
    INTO tags
    FROM public.gallery_item_persons t
    WHERE t.tree_id = p_tree_id;
  ELSIF jsonb_typeof(payload->'gallery_item_persons') = 'array' THEN
    tags := payload->'gallery_item_persons';
  ELSE
    RAISE EXCEPTION 'Invalid restore payload: "gallery_item_persons" must be an array.'
      USING ERRCODE = '22023';
  END IF;
  IF jsonb_array_length(tags) > 100000 THEN
    RAISE EXCEPTION 'Invalid restore payload: too many rows.'
      USING ERRCODE = '22023';
  END IF;

  DELETE FROM public.custom_events WHERE tree_id = p_tree_id;
  DELETE FROM public.relationships WHERE tree_id = p_tree_id;
  DELETE FROM public.person_details_private
    WHERE person_id IN (SELECT id FROM public.persons WHERE tree_id = p_tree_id);
  DELETE FROM public.persons WHERE tree_id = p_tree_id;

  INSERT INTO public.persons (
    id, tree_id, full_name, gender,
    birth_year, birth_month, birth_day,
    death_year, death_month, death_day,
    death_lunar_year, death_lunar_month, death_lunar_day,
    is_deceased, is_in_law, birth_order, generation,
    other_names, avatar_url, note, burial_place
  )
  SELECT
    p.id, p_tree_id, p.full_name, p.gender,
    p.birth_year, p.birth_month, p.birth_day,
    p.death_year, p.death_month, p.death_day,
    p.death_lunar_year, p.death_lunar_month, p.death_lunar_day,
    COALESCE(p.is_deceased, false), COALESCE(p.is_in_law, false),
    p.birth_order, p.generation,
    p.other_names, p.avatar_url, p.note, p.burial_place
  FROM jsonb_to_recordset(payload->'persons') AS p(
    id uuid, full_name text, gender public.gender_enum,
    birth_year integer, birth_month integer, birth_day integer,
    death_year integer, death_month integer, death_day integer,
    death_lunar_year integer, death_lunar_month integer, death_lunar_day integer,
    is_deceased boolean, is_in_law boolean, birth_order integer, generation integer,
    other_names text, avatar_url text, note text, burial_place text
  );
  GET DIAGNOSTICS actual = ROW_COUNT;
  inserted := inserted || jsonb_build_object('persons', actual);

  INSERT INTO public.relationships (type, person_a, person_b, note, created_at, tree_id)
  SELECT r.type, r.person_a, r.person_b, r.note, COALESCE(r.created_at, now()), p_tree_id
  FROM jsonb_to_recordset(payload->'relationships') AS r(
    type public.relationship_type_enum, person_a uuid, person_b uuid, note text,
    created_at timestamptz
  );
  GET DIAGNOSTICS actual = ROW_COUNT;
  inserted := inserted || jsonb_build_object('relationships', actual);

  INSERT INTO public.person_details_private (
    person_id, phone_number, occupation, current_residence
  )
  SELECT d.person_id, d.phone_number, d.occupation, d.current_residence
  FROM jsonb_to_recordset(payload->'person_details_private') AS d(
    person_id uuid, phone_number text, occupation text, current_residence text
  );
  GET DIAGNOSTICS actual = ROW_COUNT;
  inserted := inserted || jsonb_build_object('person_details_private', actual);

  INSERT INTO public.custom_events (
    id, tree_id, name, content, event_date, location, recurrence, created_by
  )
  SELECT e.id, p_tree_id, e.name, e.content, e.event_date, e.location,
    COALESCE(NULLIF(e.recurrence, ''), 'none'), auth.uid()
  FROM jsonb_to_recordset(payload->'custom_events') AS e(
    id uuid, name text, content text, event_date date, location text,
    recurrence text
  );
  GET DIAGNOSTICS actual = ROW_COUNT;
  inserted := inserted || jsonb_build_object('custom_events', actual);

  INSERT INTO public.gallery_item_persons (gallery_item_id, person_id, tree_id)
  SELECT DISTINCT g.gallery_item_id, g.person_id, p_tree_id
  FROM jsonb_to_recordset(tags) AS g(gallery_item_id uuid, person_id uuid)
  WHERE EXISTS (
      SELECT 1 FROM public.gallery_items i
      WHERE i.id = g.gallery_item_id AND i.tree_id = p_tree_id
    )
    AND EXISTS (
      SELECT 1 FROM public.persons p
      WHERE p.id = g.person_id AND p.tree_id = p_tree_id
    )
  ON CONFLICT DO NOTHING;

  FOREACH section IN ARRAY ARRAY[
    'persons', 'relationships', 'person_details_private', 'custom_events'
  ] LOOP
    expected := jsonb_array_length(payload->section);
    IF (inserted->>section)::integer <> expected THEN
      RAISE EXCEPTION 'Restore of "%" inserted % rows instead of %.',
        section, inserted->>section, expected;
    END IF;
  END LOOP;

  RETURN inserted;
END;
$$;

REVOKE ALL ON FUNCTION private.restore_backup(jsonb, uuid) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION private.restore_backup(jsonb, uuid) TO authenticated;

CREATE OR REPLACE FUNCTION public.restore_backup(payload jsonb, p_tree_id uuid)
RETURNS jsonb
LANGUAGE sql
VOLATILE
SECURITY INVOKER
SET search_path = ''
AS $$ SELECT private.restore_backup(payload, p_tree_id); $$;

REVOKE ALL ON FUNCTION public.restore_backup(jsonb, uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.restore_backup(jsonb, uuid) TO authenticated;

CREATE OR REPLACE FUNCTION private.append_import(payload jsonb, p_tree_id uuid)
RETURNS jsonb
LANGUAGE plpgsql
VOLATILE
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  section text;
  expected integer;
  actual integer;
  inserted jsonb := '{}'::jsonb;
BEGIN
  IF p_tree_id IS NULL OR NOT public.has_tree_role(p_tree_id, ARRAY['admin']) THEN
    RAISE EXCEPTION 'Access denied.' USING ERRCODE = '42501';
  END IF;

  IF payload IS NULL OR jsonb_typeof(payload) <> 'object' THEN
    RAISE EXCEPTION 'Invalid import payload: expected a JSON object.'
      USING ERRCODE = '22023';
  END IF;

  IF payload->'version' IS DISTINCT FROM '1'::jsonb THEN
    RAISE EXCEPTION 'Unsupported import payload version: %. Update the app and run the pending migrations.',
      COALESCE(payload->>'version', 'missing')
      USING ERRCODE = '22023';
  END IF;

  IF jsonb_typeof(payload->'counts') IS DISTINCT FROM 'object' THEN
    RAISE EXCEPTION 'Invalid import payload: "counts" is missing.'
      USING ERRCODE = '22023';
  END IF;

  FOREACH section IN ARRAY ARRAY[
    'persons', 'relationships', 'person_details_private', 'custom_events'
  ] LOOP
    IF jsonb_typeof(payload->section) IS DISTINCT FROM 'array' THEN
      RAISE EXCEPTION 'Invalid import payload: "%" must be an array.', section
        USING ERRCODE = '22023';
    END IF;
    IF jsonb_typeof(payload->'counts'->section) IS DISTINCT FROM 'number'
       OR (payload->'counts'->>section)::numeric
          <> jsonb_array_length(payload->section) THEN
      RAISE EXCEPTION 'Invalid import payload: "%" has % rows, counts says %.',
        section, jsonb_array_length(payload->section),
        COALESCE(payload->'counts'->>section, 'missing')
        USING ERRCODE = '22023';
    END IF;
  END LOOP;

  IF jsonb_array_length(payload->'persons') = 0 THEN
    RAISE EXCEPTION 'Invalid import payload: the file has no members.'
      USING ERRCODE = '22023';
  END IF;
  IF jsonb_array_length(payload->'persons') > 10000
     OR jsonb_array_length(payload->'relationships') > 30000
     OR jsonb_array_length(payload->'person_details_private') > 10000
     OR jsonb_array_length(payload->'custom_events') > 10000 THEN
    RAISE EXCEPTION 'Invalid import payload: too many rows.'
      USING ERRCODE = '22023';
  END IF;

  INSERT INTO public.persons (
    id, tree_id, full_name, gender,
    birth_year, birth_month, birth_day,
    death_year, death_month, death_day,
    death_lunar_year, death_lunar_month, death_lunar_day,
    is_deceased, is_in_law, birth_order, generation,
    other_names, avatar_url, note, burial_place
  )
  SELECT
    p.id, p_tree_id, p.full_name, p.gender,
    p.birth_year, p.birth_month, p.birth_day,
    p.death_year, p.death_month, p.death_day,
    p.death_lunar_year, p.death_lunar_month, p.death_lunar_day,
    COALESCE(p.is_deceased, false), COALESCE(p.is_in_law, false),
    p.birth_order, p.generation,
    p.other_names, p.avatar_url, p.note, p.burial_place
  FROM jsonb_to_recordset(payload->'persons') AS p(
    id uuid, full_name text, gender public.gender_enum,
    birth_year integer, birth_month integer, birth_day integer,
    death_year integer, death_month integer, death_day integer,
    death_lunar_year integer, death_lunar_month integer, death_lunar_day integer,
    is_deceased boolean, is_in_law boolean, birth_order integer, generation integer,
    other_names text, avatar_url text, note text, burial_place text
  );
  GET DIAGNOSTICS actual = ROW_COUNT;
  inserted := inserted || jsonb_build_object('persons', actual);

  INSERT INTO public.relationships (type, person_a, person_b, note, created_at, tree_id)
  SELECT r.type, r.person_a, r.person_b, r.note, COALESCE(r.created_at, now()), p_tree_id
  FROM jsonb_to_recordset(payload->'relationships') AS r(
    type public.relationship_type_enum, person_a uuid, person_b uuid, note text,
    created_at timestamptz
  );
  GET DIAGNOSTICS actual = ROW_COUNT;
  inserted := inserted || jsonb_build_object('relationships', actual);

  INSERT INTO public.person_details_private (
    person_id, phone_number, occupation, current_residence
  )
  SELECT d.person_id, d.phone_number, d.occupation, d.current_residence
  FROM jsonb_to_recordset(payload->'person_details_private') AS d(
    person_id uuid, phone_number text, occupation text, current_residence text
  );
  GET DIAGNOSTICS actual = ROW_COUNT;
  inserted := inserted || jsonb_build_object('person_details_private', actual);

  INSERT INTO public.custom_events (
    id, tree_id, name, content, event_date, location, recurrence, created_by
  )
  SELECT e.id, p_tree_id, e.name, e.content, e.event_date, e.location,
    COALESCE(NULLIF(e.recurrence, ''), 'none'), auth.uid()
  FROM jsonb_to_recordset(payload->'custom_events') AS e(
    id uuid, name text, content text, event_date date, location text,
    recurrence text
  );
  GET DIAGNOSTICS actual = ROW_COUNT;
  inserted := inserted || jsonb_build_object('custom_events', actual);

  FOREACH section IN ARRAY ARRAY[
    'persons', 'relationships', 'person_details_private', 'custom_events'
  ] LOOP
    expected := jsonb_array_length(payload->section);
    IF (inserted->>section)::integer <> expected THEN
      RAISE EXCEPTION 'Import of "%" inserted % rows instead of %.',
        section, inserted->>section, expected;
    END IF;
  END LOOP;

  RETURN inserted;
END;
$$;

REVOKE ALL ON FUNCTION private.append_import(jsonb, uuid) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION private.append_import(jsonb, uuid) TO authenticated;

CREATE OR REPLACE FUNCTION public.append_import(payload jsonb, p_tree_id uuid)
RETURNS jsonb
LANGUAGE sql
VOLATILE
SECURITY INVOKER
SET search_path = ''
AS $$ SELECT private.append_import(payload, p_tree_id); $$;

REVOKE ALL ON FUNCTION public.append_import(jsonb, uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.append_import(jsonb, uuid) TO authenticated;

NOTIFY pgrst, 'reload schema';
