-- Swasthya Connect — Security Hardening Migration (002)
-- Safe to apply immediately after 001_initial_schema.sql.
-- Does NOT execute automatically and does NOT alter clinical data.

-- ============================================================================
-- 1. Harden Trigger & RLS Helper Functions (SET search_path = '' + FQN)
-- ============================================================================

-- Security fix: Pin search_path to '' so search-path shadowing cannot hijack
-- object resolution inside trigger or SECURITY DEFINER functions.
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = ''
AS $$
BEGIN
  NEW.updated_at = pg_catalog.now();
  RETURN NEW;
END;
$$;

CREATE OR REPLACE FUNCTION public.is_active_user()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.profiles
    WHERE id = auth.uid() AND is_active = true
  );
$$;

CREATE OR REPLACE FUNCTION public.current_user_role()
RETURNS TEXT
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT role FROM public.profiles
  WHERE id = auth.uid() AND is_active = true;
$$;

-- New helper: Returns the authenticated active user's assigned village_id
-- without exposing direct profile subqueries inside RLS policies.
CREATE OR REPLACE FUNCTION public.current_user_village_id()
RETURNS UUID
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT village_id FROM public.profiles
  WHERE id = auth.uid() AND is_active = true;
$$;

CREATE OR REPLACE FUNCTION public.is_supervisor_for_village(target_village_id UUID)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT target_village_id IS NOT NULL AND EXISTS (
    SELECT 1
    FROM public.profiles p
    JOIN public.supervisor_villages sv ON sv.supervisor_id = p.id
    WHERE p.id = auth.uid()
      AND p.role = 'supervisor'
      AND p.is_active = true
      AND sv.village_id = target_village_id
  );
$$;

CREATE OR REPLACE FUNCTION public.is_supervisor_for_worker(worker_id UUID)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.profiles sup
    JOIN public.supervisor_villages sv ON sv.supervisor_id = sup.id
    JOIN public.profiles w ON w.id = worker_id AND w.village_id = sv.village_id
    WHERE sup.id = auth.uid()
      AND sup.role = 'supervisor'
      AND sup.is_active = true
  );
$$;

-- ============================================================================
-- 2. Restrict Function EXECUTE Privileges (Least Privilege)
-- ============================================================================

-- Trigger functions do not need to be callable via RPC by PUBLIC/anon/authenticated.
REVOKE ALL ON FUNCTION public.set_updated_at() FROM PUBLIC, anon, authenticated;

-- RLS helper functions are only needed by authenticated sessions.
REVOKE ALL ON FUNCTION public.is_active_user() FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.current_user_role() FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.current_user_village_id() FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.is_supervisor_for_village(UUID) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.is_supervisor_for_worker(UUID) FROM PUBLIC, anon;

GRANT EXECUTE ON FUNCTION public.is_active_user() TO authenticated;
GRANT EXECUTE ON FUNCTION public.current_user_role() TO authenticated;
GRANT EXECUTE ON FUNCTION public.current_user_village_id() TO authenticated;
GRANT EXECUTE ON FUNCTION public.is_supervisor_for_village(UUID) TO authenticated;
GRANT EXECUTE ON FUNCTION public.is_supervisor_for_worker(UUID) TO authenticated;

-- ============================================================================
-- 3. Lock village_id on Self-Profile Updates & Use Helper on villages
-- ============================================================================

-- Security fix: Prevent users from changing their own village_id (in addition to
-- locking role and is_active) so they cannot expand village read/roster scope.
DROP POLICY IF EXISTS profiles_update_self ON public.profiles;
CREATE POLICY profiles_update_self
  ON public.profiles FOR UPDATE
  TO authenticated
  USING (id = auth.uid() AND is_active = true)
  WITH CHECK (
    id = auth.uid()
    AND role = public.current_user_role()
    AND village_id IS NOT DISTINCT FROM public.current_user_village_id()
    AND is_active = true
  );

-- Replace direct profile subquery with SECURITY DEFINER helper.
DROP POLICY IF EXISTS villages_select_authorized ON public.villages;
CREATE POLICY villages_select_authorized
  ON public.villages FOR SELECT
  TO authenticated
  USING (
    public.is_active_user() AND (
      id = public.current_user_village_id()
      OR public.is_supervisor_for_village(id)
    )
  );

-- ============================================================================
-- 4. Restrict Household Village Assignment to Authorized Villages
-- ============================================================================

-- Security fix: Prevent field workers from tagging households with another
-- village's UUID, which would expose records to an unrelated supervisor.
DROP POLICY IF EXISTS households_insert_own ON public.households;
CREATE POLICY households_insert_own
  ON public.households FOR INSERT
  TO authenticated
  WITH CHECK (
    public.is_active_user()
    AND created_by = auth.uid()
    AND (
      village_id IS NULL
      OR village_id = public.current_user_village_id()
      OR public.is_supervisor_for_village(village_id)
    )
  );

DROP POLICY IF EXISTS households_update_own ON public.households;
CREATE POLICY households_update_own
  ON public.households FOR UPDATE
  TO authenticated
  USING (public.is_active_user() AND created_by = auth.uid())
  WITH CHECK (
    public.is_active_user()
    AND created_by = auth.uid()
    AND (
      village_id IS NULL
      OR village_id = public.current_user_village_id()
      OR public.is_supervisor_for_village(village_id)
    )
  );

-- ============================================================================
-- 5. Secure auth.users Profile Provisioning (Admin Activation Required)
-- ============================================================================

-- Security fix: Automatically create a locked-down profile for new auth.users:
-- - Default role is always 'asha' (never reads role from raw_user_meta_data).
-- - Default is_active is false; activation, village assignment, and role
--   promotion require an authorized administrative SQL / service-role action.
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  INSERT INTO public.profiles (id, full_name, role, is_active)
  VALUES (
    NEW.id,
    COALESCE(
      NULLIF(pg_catalog.btrim(NEW.raw_user_meta_data->>'full_name'), ''),
      pg_catalog.split_part(COALESCE(NEW.email, 'Worker'), '@', 1)
    ),
    'asha',
    false
  )
  ON CONFLICT (id) DO NOTHING;
  RETURN NEW;
END;
$$;

REVOKE ALL ON FUNCTION public.handle_new_user() FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();
