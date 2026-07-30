/*
# JACOM CONNECT — Admin Delete User RPC (Migration 0015)

## Problem
The client SDK cannot call supabase.auth.admin.deleteUser() — that requires
the service role key which must never be exposed in a mobile app.

## Solution
A SECURITY DEFINER function that runs with elevated privileges on the server.
Only callers with admin_role can invoke it. Deleting from auth.users cascades
to profiles and all child tables via ON DELETE CASCADE.

## Security
- Caller must have admin_role IN ('super_admin', 'admin') — moderators/support cannot delete
- Cannot delete self
- Cannot delete another super_admin (prevents privilege escalation)
- Raises exception on any violation so the client receives a clear error
*/

CREATE OR REPLACE FUNCTION admin_delete_user(target_user_id uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  caller_role text;
  target_role text;
BEGIN
  -- Verify caller is super_admin or admin
  SELECT admin_role INTO caller_role
  FROM profiles
  WHERE id = auth.uid();

  IF caller_role NOT IN ('super_admin', 'admin') THEN
    RAISE EXCEPTION 'Insufficient privileges to delete users';
  END IF;

  -- Prevent self-deletion
  IF target_user_id = auth.uid() THEN
    RAISE EXCEPTION 'Cannot delete your own account via admin action';
  END IF;

  -- Prevent deleting another super_admin
  SELECT admin_role INTO target_role
  FROM profiles
  WHERE id = target_user_id;

  IF target_role = 'super_admin' THEN
    RAISE EXCEPTION 'Cannot delete a super_admin account';
  END IF;

  -- Delete from auth.users — cascades to profiles and all child tables
  DELETE FROM auth.users WHERE id = target_user_id;
END;
$$;

-- Revoke public execute, grant only to authenticated role
REVOKE ALL ON FUNCTION admin_delete_user(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION admin_delete_user(uuid) TO authenticated;
