-- Swasthya Connect — Final RLS Hardening Migration (003)
-- Safe to apply immediately after 001_initial_schema.sql and 002_security_hardening.sql.
-- Enforces strict READ-ONLY clinical access for supervisors and restricts
-- INSERT / UPDATE / DELETE on clinical tables to active field workers ('asha', 'anm', 'cho').
-- Does NOT execute automatically and does NOT modify React/auth files.

-- ============================================================================
-- 1. Field Worker Role Helper (SECURITY DEFINER + SET search_path = '')
-- ============================================================================

CREATE OR REPLACE FUNCTION public.is_active_field_worker()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.profiles
    WHERE id = auth.uid()
      AND is_active = true
      AND role IN ('asha', 'anm', 'cho')
  );
$$;

REVOKE ALL ON FUNCTION public.is_active_field_worker() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.is_active_field_worker() TO authenticated;

-- ============================================================================
-- 2. Households: Field-Worker-Only Write Policies + Strict Village Check
-- ============================================================================

-- Remove supervisor village exception and require active field worker role.
DROP POLICY IF EXISTS households_insert_own ON public.households;
CREATE POLICY households_insert_own
  ON public.households FOR INSERT
  TO authenticated
  WITH CHECK (
    public.is_active_field_worker()
    AND created_by = auth.uid()
    AND (
      village_id IS NULL
      OR village_id = public.current_user_village_id()
    )
  );

DROP POLICY IF EXISTS households_update_own ON public.households;
CREATE POLICY households_update_own
  ON public.households FOR UPDATE
  TO authenticated
  USING (public.is_active_field_worker() AND created_by = auth.uid())
  WITH CHECK (
    public.is_active_field_worker()
    AND created_by = auth.uid()
    AND (
      village_id IS NULL
      OR village_id = public.current_user_village_id()
    )
  );

DROP POLICY IF EXISTS households_delete_own ON public.households;
CREATE POLICY households_delete_own
  ON public.households FOR DELETE
  TO authenticated
  USING (public.is_active_field_worker() AND created_by = auth.uid());

-- ============================================================================
-- 3. Patients: Field-Worker-Only Write Policies + Parent Ownership Check
-- ============================================================================

DROP POLICY IF EXISTS patients_insert_own ON public.patients;
CREATE POLICY patients_insert_own
  ON public.patients FOR INSERT
  TO authenticated
  WITH CHECK (
    public.is_active_field_worker()
    AND created_by = auth.uid()
    AND EXISTS (
      SELECT 1 FROM public.households h
      WHERE h.id = household_id AND h.created_by = auth.uid()
    )
  );

DROP POLICY IF EXISTS patients_update_own ON public.patients;
CREATE POLICY patients_update_own
  ON public.patients FOR UPDATE
  TO authenticated
  USING (public.is_active_field_worker() AND created_by = auth.uid())
  WITH CHECK (
    public.is_active_field_worker()
    AND created_by = auth.uid()
    AND EXISTS (
      SELECT 1 FROM public.households h
      WHERE h.id = household_id AND h.created_by = auth.uid()
    )
  );

DROP POLICY IF EXISTS patients_delete_own ON public.patients;
CREATE POLICY patients_delete_own
  ON public.patients FOR DELETE
  TO authenticated
  USING (public.is_active_field_worker() AND created_by = auth.uid());

-- ============================================================================
-- 4. Visits: Field-Worker-Only Write Policies + Parent Ownership Check
-- ============================================================================

DROP POLICY IF EXISTS visits_insert_own ON public.visits;
CREATE POLICY visits_insert_own
  ON public.visits FOR INSERT
  TO authenticated
  WITH CHECK (
    public.is_active_field_worker()
    AND created_by = auth.uid()
    AND EXISTS (
      SELECT 1 FROM public.patients p
      WHERE p.id = patient_id AND p.household_id = household_id AND p.created_by = auth.uid()
    )
  );

DROP POLICY IF EXISTS visits_update_own ON public.visits;
CREATE POLICY visits_update_own
  ON public.visits FOR UPDATE
  TO authenticated
  USING (public.is_active_field_worker() AND created_by = auth.uid())
  WITH CHECK (
    public.is_active_field_worker()
    AND created_by = auth.uid()
    AND EXISTS (
      SELECT 1 FROM public.patients p
      WHERE p.id = patient_id AND p.household_id = household_id AND p.created_by = auth.uid()
    )
  );

DROP POLICY IF EXISTS visits_delete_own ON public.visits;
CREATE POLICY visits_delete_own
  ON public.visits FOR DELETE
  TO authenticated
  USING (public.is_active_field_worker() AND created_by = auth.uid());

-- ============================================================================
-- 5. Follow-ups: Field-Worker-Only Write Policies + Parent Ownership Check
-- ============================================================================

DROP POLICY IF EXISTS followups_insert_own ON public.followups;
CREATE POLICY followups_insert_own
  ON public.followups FOR INSERT
  TO authenticated
  WITH CHECK (
    public.is_active_field_worker()
    AND created_by = auth.uid()
    AND EXISTS (
      SELECT 1 FROM public.patients p
      WHERE p.id = patient_id AND p.household_id = household_id AND p.created_by = auth.uid()
    )
    AND (
      visit_id IS NULL
      OR EXISTS (
        SELECT 1 FROM public.visits v
        WHERE v.id = visit_id AND v.patient_id = patient_id AND v.created_by = auth.uid()
      )
    )
  );

DROP POLICY IF EXISTS followups_update_own ON public.followups;
CREATE POLICY followups_update_own
  ON public.followups FOR UPDATE
  TO authenticated
  USING (public.is_active_field_worker() AND created_by = auth.uid())
  WITH CHECK (
    public.is_active_field_worker()
    AND created_by = auth.uid()
    AND EXISTS (
      SELECT 1 FROM public.patients p
      WHERE p.id = patient_id AND p.household_id = household_id AND p.created_by = auth.uid()
    )
    AND (
      visit_id IS NULL
      OR EXISTS (
        SELECT 1 FROM public.visits v
        WHERE v.id = visit_id AND v.patient_id = patient_id AND v.created_by = auth.uid()
      )
    )
  );

DROP POLICY IF EXISTS followups_delete_own ON public.followups;
CREATE POLICY followups_delete_own
  ON public.followups FOR DELETE
  TO authenticated
  USING (public.is_active_field_worker() AND created_by = auth.uid());
