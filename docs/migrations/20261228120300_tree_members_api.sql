-- Per-tree membership management helpers. A tree admin (or a global admin)
-- can list the members of a tree with their email and add an existing account
-- to the tree by email. Direct inserts/updates/deletes on tree_members are
-- already allowed by the table policies in 20261228120000_add_multi_tree.sql.
--
-- Safe to run more than once.

CREATE OR REPLACE FUNCTION public.get_tree_members(p_tree_id uuid)
RETURNS TABLE (
  user_id uuid,
  email text,
  role public.user_role_enum,
  created_at timestamptz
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
  SELECT tm.user_id, au.email::text, tm.role, tm.created_at
  FROM public.tree_members tm
  JOIN auth.users au ON au.id = tm.user_id
  WHERE tm.tree_id = p_tree_id
  ORDER BY tm.created_at, tm.user_id;
END;
$$;

CREATE OR REPLACE FUNCTION public.add_tree_member_by_email(
  p_tree_id uuid,
  p_email text,
  p_role public.user_role_enum DEFAULT 'member'::public.user_role_enum
)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  target_id uuid;
BEGIN
  IF NOT public.has_tree_role(p_tree_id, ARRAY['admin']) THEN
    RAISE EXCEPTION 'Access denied.' USING ERRCODE = '42501';
  END IF;

  SELECT au.id INTO target_id
  FROM auth.users au
  WHERE lower(au.email) = lower(trim(p_email))
  LIMIT 1;

  IF target_id IS NULL THEN
    RAISE EXCEPTION 'user_not_found' USING ERRCODE = 'P0002';
  END IF;

  IF p_role IS DISTINCT FROM 'admin'::public.user_role_enum AND EXISTS (
    SELECT 1 FROM public.tree_members
    WHERE tree_id = p_tree_id AND user_id = target_id
      AND role = 'admin'::public.user_role_enum
  ) AND (
    SELECT count(*) FROM public.tree_members
    WHERE tree_id = p_tree_id AND role = 'admin'::public.user_role_enum
  ) <= 1 THEN
    RAISE EXCEPTION 'last_admin' USING ERRCODE = 'P0001';
  END IF;

  INSERT INTO public.tree_members (tree_id, user_id, role)
  VALUES (p_tree_id, target_id, p_role)
  ON CONFLICT (tree_id, user_id)
  DO UPDATE SET role = EXCLUDED.role;

  RETURN target_id;
END;
$$;

REVOKE ALL ON FUNCTION public.get_tree_members(uuid) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.add_tree_member_by_email(uuid, text, public.user_role_enum) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_tree_members(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.add_tree_member_by_email(uuid, text, public.user_role_enum) TO authenticated;

NOTIFY pgrst, 'reload schema';
