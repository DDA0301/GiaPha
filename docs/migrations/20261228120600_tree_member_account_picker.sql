-- Explicit tree access + account picker for adding tree members.
--
-- Re-asserts the removal of the old auto-membership trigger (in case this
-- migration runs without 20261228120500), lists approved accounts that can
-- still be added to a tree, and adds a member by user id instead of email.
-- The role is passed as text so the RPC does not depend on enum parameter
-- resolution in PostgREST.
--
-- Existing memberships are left unchanged.
--
-- Safe to run more than once.

DROP TRIGGER IF EXISTS tr_profiles_sync_tree ON public.profiles;
DROP FUNCTION IF EXISTS public.sync_tree_membership();

CREATE OR REPLACE FUNCTION public.get_tree_assignable_users(p_tree_id uuid)
RETURNS TABLE (
  user_id uuid,
  email text
)
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  IF NOT public.has_tree_role(p_tree_id, ARRAY['admin']) THEN
    RAISE EXCEPTION 'Access denied.' USING ERRCODE = '42501';
  END IF;

  RETURN QUERY
  SELECT au.id, au.email::text
  FROM auth.users au
  JOIN public.profiles p ON p.id = au.id
  WHERE p.is_active = true
    AND p.locked_at IS NULL
    AND p.role <> 'admin'::public.user_role_enum
    AND au.email IS NOT NULL
    AND NOT EXISTS (
      SELECT 1
      FROM public.tree_members tm
      WHERE tm.tree_id = p_tree_id
        AND tm.user_id = au.id
    )
  ORDER BY lower(au.email::text), au.id;
END;
$$;

CREATE OR REPLACE FUNCTION public.add_tree_member_by_user_id(
  p_tree_id uuid,
  p_user_id uuid,
  p_role text DEFAULT 'member'
)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_role public.user_role_enum;
  v_active boolean;
  v_locked_at timestamptz;
BEGIN
  IF NOT public.has_tree_role(p_tree_id, ARRAY['admin']) THEN
    RAISE EXCEPTION 'Access denied.' USING ERRCODE = '42501';
  END IF;

  IF p_role IS NULL OR p_role NOT IN ('admin', 'editor', 'member') THEN
    RAISE EXCEPTION 'invalid_role' USING ERRCODE = '22023';
  END IF;
  v_role := p_role::public.user_role_enum;

  SELECT p.is_active, p.locked_at
  INTO v_active, v_locked_at
  FROM public.profiles p
  WHERE p.id = p_user_id;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'user_not_found' USING ERRCODE = 'P0002';
  END IF;

  IF NOT v_active OR v_locked_at IS NOT NULL THEN
    RAISE EXCEPTION 'user_not_approved' USING ERRCODE = 'P0001';
  END IF;

  IF v_role IS DISTINCT FROM 'admin'::public.user_role_enum
     AND EXISTS (
       SELECT 1 FROM public.tree_members
       WHERE tree_id = p_tree_id
         AND user_id = p_user_id
         AND role = 'admin'::public.user_role_enum
     )
     AND (
       SELECT count(*) FROM public.tree_members
       WHERE tree_id = p_tree_id
         AND role = 'admin'::public.user_role_enum
     ) <= 1 THEN
    RAISE EXCEPTION 'last_admin' USING ERRCODE = 'P0001';
  END IF;

  INSERT INTO public.tree_members (tree_id, user_id, role)
  VALUES (p_tree_id, p_user_id, v_role)
  ON CONFLICT (tree_id, user_id)
  DO UPDATE SET role = EXCLUDED.role;

  RETURN p_user_id;
END;
$$;

REVOKE ALL ON FUNCTION public.get_tree_assignable_users(uuid) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.add_tree_member_by_user_id(uuid, uuid, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_tree_assignable_users(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.add_tree_member_by_user_id(uuid, uuid, text) TO authenticated;

NOTIFY pgrst, 'reload schema';
