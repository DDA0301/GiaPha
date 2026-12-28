-- Realtime updates for the family tree pages, and controlled public share
-- links for a whole tree or a branch of it.
--
-- Safe to run more than once.

-- ─── Realtime ──────────────────────────────────────────────────────────────
-- The app subscribes to postgres_changes on these tables and calls
-- router.refresh(). Realtime applies the table's RLS SELECT policy, so a
-- subscriber only receives rows of trees they can read. REPLICA IDENTITY FULL
-- lets delete/update events carry the old row needed for the filter/RLS.

ALTER TABLE public.persons REPLICA IDENTITY FULL;
ALTER TABLE public.relationships REPLICA IDENTITY FULL;
ALTER TABLE public.custom_events REPLICA IDENTITY FULL;
ALTER TABLE public.gallery_items REPLICA IDENTITY FULL;
ALTER TABLE public.gallery_item_persons REPLICA IDENTITY FULL;

DO $$
DECLARE
  tbl text;
BEGIN
  IF EXISTS (SELECT 1 FROM pg_publication WHERE pubname = 'supabase_realtime') THEN
    FOREACH tbl IN ARRAY ARRAY[
      'persons', 'relationships', 'custom_events', 'gallery_items',
      'gallery_item_persons'
    ] LOOP
      IF NOT EXISTS (
        SELECT 1 FROM pg_publication_tables
        WHERE pubname = 'supabase_realtime'
          AND schemaname = 'public'
          AND tablename = tbl
      ) THEN
        EXECUTE format('ALTER PUBLICATION supabase_realtime ADD TABLE public.%I', tbl);
      END IF;
    END LOOP;
  END IF;
END;
$$;

-- ─── Public share links ────────────────────────────────────────────────────
-- Only the SHA-256 hash of the link token is stored. Each link belongs to one
-- tree, can be limited to the branch under a member, can hide notes/burial
-- places, can expire and can be revoked. Public visitors are served by the
-- app's server (service role) after the token is validated; private details
-- (phone, occupation, residence) are never exposed.

CREATE TABLE IF NOT EXISTS public.tree_shares (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  tree_id uuid NOT NULL REFERENCES public.trees (id) ON DELETE CASCADE,
  label text,
  token_hash text NOT NULL UNIQUE,
  root_person_id uuid REFERENCES public.persons (id) ON DELETE SET NULL,
  include_notes boolean NOT NULL DEFAULT false,
  expires_at timestamptz,
  is_active boolean NOT NULL DEFAULT true,
  created_by uuid REFERENCES auth.users (id) ON DELETE SET NULL,
  created_at timestamptz DEFAULT now() NOT NULL,
  last_viewed_at timestamptz,
  view_count integer NOT NULL DEFAULT 0
);

CREATE INDEX IF NOT EXISTS idx_tree_shares_tree_id ON public.tree_shares (tree_id);

ALTER TABLE public.tree_shares ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Tree admins can view shares" ON public.tree_shares;
CREATE POLICY "Tree admins can view shares" ON public.tree_shares
  FOR SELECT TO authenticated
  USING (public.is_admin() OR public.has_tree_role(tree_id, ARRAY['admin']));

DROP POLICY IF EXISTS "Tree admins can create shares" ON public.tree_shares;
CREATE POLICY "Tree admins can create shares" ON public.tree_shares
  FOR INSERT TO authenticated
  WITH CHECK (
    (public.is_admin() OR public.has_tree_role(tree_id, ARRAY['admin']))
    AND created_by = auth.uid()
  );

DROP POLICY IF EXISTS "Tree admins can update shares" ON public.tree_shares;
CREATE POLICY "Tree admins can update shares" ON public.tree_shares
  FOR UPDATE TO authenticated
  USING (public.is_admin() OR public.has_tree_role(tree_id, ARRAY['admin']))
  WITH CHECK (public.is_admin() OR public.has_tree_role(tree_id, ARRAY['admin']));

DROP POLICY IF EXISTS "Tree admins can delete shares" ON public.tree_shares;
CREATE POLICY "Tree admins can delete shares" ON public.tree_shares
  FOR DELETE TO authenticated
  USING (public.is_admin() OR public.has_tree_role(tree_id, ARRAY['admin']));

REVOKE ALL ON public.tree_shares FROM anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.tree_shares TO authenticated;
GRANT ALL ON public.tree_shares TO service_role;

NOTIFY pgrst, 'reload schema';
