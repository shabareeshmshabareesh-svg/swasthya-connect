-- Swasthya Connect — Profile Privileged-Field Protection Migration (004)
-- Safe to apply immediately after 001_initial_schema.sql, 002_security_hardening.sql,
-- and 003_final_rls_hardening.sql.
-- Adds an atomic BEFORE UPDATE trigger on public.profiles as defense-in-depth
-- alongside profiles_update_self, preventing authenticated users from changing
-- role, is_active, village_id, id, or created_at while allowing full_name/phone
-- updates and preserving administrative updates via SQL Editor / service_role.

CREATE OR REPLACE FUNCTION public.protect_profile_privileged_fields()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = ''
AS $$
BEGIN
  -- Enforce immutability only for client 'authenticated' sessions.
  -- Administrative SQL Editor sessions (postgres/supabase_admin) and
  -- backend service_role requests bypass this check to activate/assign users.
  IF auth.role() = 'authenticated' OR current_user = 'authenticated' THEN
    IF NEW.role IS DISTINCT FROM OLD.role THEN
      RAISE EXCEPTION 'Only administrators may change profile role.' USING ERRCODE = '42501';
    END IF;
    IF NEW.is_active IS DISTINCT FROM OLD.is_active THEN
      RAISE EXCEPTION 'Only administrators may change profile active status.' USING ERRCODE = '42501';
    END IF;
    IF NEW.village_id IS DISTINCT FROM OLD.village_id THEN
      RAISE EXCEPTION 'Only administrators may change profile village assignment.' USING ERRCODE = '42501';
    END IF;
    IF NEW.id IS DISTINCT FROM OLD.id OR NEW.created_at IS DISTINCT FROM OLD.created_at THEN
      RAISE EXCEPTION 'Immutable profile fields cannot be modified.' USING ERRCODE = '42501';
    END IF;
  END IF;

  RETURN NEW;
END;
$$;

REVOKE ALL ON FUNCTION public.protect_profile_privileged_fields() FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS trg_profiles_protect_privileged_fields ON public.profiles;
CREATE TRIGGER trg_profiles_protect_privileged_fields
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.protect_profile_privileged_fields();
