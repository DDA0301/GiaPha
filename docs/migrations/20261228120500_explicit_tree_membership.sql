-- Tree access is explicit: approving or activating an account must not add it
-- to any family tree automatically. An administrator grants access per tree
-- from "Manage trees & families". Until then the approved account sees a
-- no-access screen and no tree data (RLS already denies rows without a
-- membership).
--
-- Existing memberships are left unchanged so assignments made before this
-- migration are not lost.
--
-- Safe to run more than once.

DROP TRIGGER IF EXISTS tr_profiles_sync_tree ON public.profiles;
DROP FUNCTION IF EXISTS public.sync_tree_membership();

NOTIFY pgrst, 'reload schema';
