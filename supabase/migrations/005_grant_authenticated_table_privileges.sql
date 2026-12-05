-- Swasthya Connect — Least-Privilege Table Grants Migration (005)
-- Safe and idempotent. Does NOT weaken or alter any existing RLS policies.
-- Fixes PostgreSQL 42501 ("permission denied for table profiles") when tables
-- were created without default authenticated role table privileges.

-- Ensure anon and PUBLIC have no direct table access.
REVOKE ALL ON TABLE
  public.villages,
  public.profiles,
  public.supervisor_villages,
  public.households,
  public.patients,
  public.visits,
  public.followups
FROM PUBLIC, anon;

-- Grant schema usage to authenticated sessions.
GRANT USAGE ON SCHEMA public TO authenticated;

-- Read-only reference tables (row access enforced by RLS).
GRANT SELECT ON TABLE public.villages, public.supervisor_villages TO authenticated;

-- Profiles: authenticated users can read (filtered by profiles_select_self_or_supervised)
-- and update allowed fields (filtered by profiles_update_self + trg_profiles_protect_privileged_fields).
GRANT SELECT, UPDATE ON TABLE public.profiles TO authenticated;

-- Clinical tables: active field workers & supervisors (enforced by 001/003 RLS policies).
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE
  public.households,
  public.patients,
  public.visits,
  public.followups
TO authenticated;
