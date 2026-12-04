-- Swasthya Connect — Milestone 7B: Initial PostgreSQL Schema & Row Level Security
-- Safe to review and apply manually in Supabase SQL Editor or via `supabase db push`.
-- Does NOT insert any real or personal patient data.

CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- ============================================================================
-- 1. Core Tables
-- ============================================================================

CREATE TABLE IF NOT EXISTS public.villages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  district TEXT NOT NULL,
  state TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name TEXT NOT NULL,
  role TEXT NOT NULL CHECK (role IN ('asha', 'anm', 'cho', 'supervisor')),
  phone TEXT NOT NULL DEFAULT '',
  village_id UUID REFERENCES public.villages(id) ON DELETE SET NULL,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Mapping table so supervisors can monitor multiple assigned villages/areas
-- (profiles.village_id only holds a single primary village).
CREATE TABLE IF NOT EXISTS public.supervisor_villages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  supervisor_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  village_id UUID NOT NULL REFERENCES public.villages(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (supervisor_id, village_id)
);

-- Mirrors IndexedDB store: households
CREATE TABLE IF NOT EXISTS public.households (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  local_id TEXT NOT NULL,
  head_name TEXT NOT NULL,
  village_name TEXT NOT NULL,
  village_id UUID REFERENCES public.villages(id) ON DELETE SET NULL,
  address TEXT NOT NULL DEFAULT '',
  members INTEGER NOT NULL DEFAULT 1 CHECK (members >= 1),
  phone TEXT NOT NULL DEFAULT '',
  notes TEXT NOT NULL DEFAULT '',
  created_by UUID NOT NULL REFERENCES public.profiles(id) ON DELETE RESTRICT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (created_by, local_id)
);

-- Mirrors IndexedDB store: patients
CREATE TABLE IF NOT EXISTS public.patients (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  local_id TEXT NOT NULL,
  household_id UUID NOT NULL REFERENCES public.households(id) ON DELETE CASCADE,
  full_name TEXT NOT NULL,
  age INTEGER NOT NULL CHECK (age >= 0 AND age <= 120),
  gender TEXT NOT NULL CHECK (gender IN ('Female', 'Male', 'Other')),
  phone_number TEXT NOT NULL DEFAULT '',
  date_of_birth DATE,
  health_category TEXT NOT NULL,
  address TEXT NOT NULL DEFAULT '',
  notes TEXT NOT NULL DEFAULT '',
  created_by UUID NOT NULL REFERENCES public.profiles(id) ON DELETE RESTRICT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (created_by, local_id)
);

-- Mirrors IndexedDB store: visits
CREATE TABLE IF NOT EXISTS public.visits (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  local_id TEXT NOT NULL,
  patient_id UUID NOT NULL REFERENCES public.patients(id) ON DELETE CASCADE,
  household_id UUID NOT NULL REFERENCES public.households(id) ON DELETE CASCADE,
  visit_date DATE NOT NULL,
  visit_type TEXT NOT NULL,
  observations TEXT NOT NULL,
  action_taken TEXT NOT NULL,
  follow_up_date DATE,
  status TEXT NOT NULL CHECK (status IN ('Completed', 'Scheduled', 'Follow-up Required', 'Missed')),
  created_by UUID NOT NULL REFERENCES public.profiles(id) ON DELETE RESTRICT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (created_by, local_id)
);

-- Mirrors IndexedDB store: followups (IndexedDB scheduledDate maps to due_date)
CREATE TABLE IF NOT EXISTS public.followups (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  local_id TEXT NOT NULL,
  patient_id UUID NOT NULL REFERENCES public.patients(id) ON DELETE CASCADE,
  household_id UUID NOT NULL REFERENCES public.households(id) ON DELETE CASCADE,
  visit_id UUID REFERENCES public.visits(id) ON DELETE SET NULL,
  due_date DATE NOT NULL,
  reason TEXT NOT NULL,
  notes TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL CHECK (status IN ('Pending', 'Completed', 'Overdue', 'Cancelled')),
  completed_date DATE,
  created_by UUID NOT NULL REFERENCES public.profiles(id) ON DELETE RESTRICT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (created_by, local_id)
);

-- ============================================================================
-- 2. Indexes
-- ============================================================================

CREATE INDEX IF NOT EXISTS idx_profiles_village_id ON public.profiles(village_id);
CREATE INDEX IF NOT EXISTS idx_profiles_role ON public.profiles(role);

CREATE INDEX IF NOT EXISTS idx_supervisor_villages_supervisor_id ON public.supervisor_villages(supervisor_id);
CREATE INDEX IF NOT EXISTS idx_supervisor_villages_village_id ON public.supervisor_villages(village_id);

CREATE INDEX IF NOT EXISTS idx_households_created_by ON public.households(created_by);
CREATE INDEX IF NOT EXISTS idx_households_village_id ON public.households(village_id);
CREATE INDEX IF NOT EXISTS idx_households_local_id ON public.households(local_id);

CREATE INDEX IF NOT EXISTS idx_patients_household_id ON public.patients(household_id);
CREATE INDEX IF NOT EXISTS idx_patients_created_by ON public.patients(created_by);
CREATE INDEX IF NOT EXISTS idx_patients_local_id ON public.patients(local_id);

CREATE INDEX IF NOT EXISTS idx_visits_patient_id ON public.visits(patient_id);
CREATE INDEX IF NOT EXISTS idx_visits_household_id ON public.visits(household_id);
CREATE INDEX IF NOT EXISTS idx_visits_created_by ON public.visits(created_by);
CREATE INDEX IF NOT EXISTS idx_visits_visit_date ON public.visits(visit_date);
CREATE INDEX IF NOT EXISTS idx_visits_status ON public.visits(status);

CREATE INDEX IF NOT EXISTS idx_followups_patient_id ON public.followups(patient_id);
CREATE INDEX IF NOT EXISTS idx_followups_household_id ON public.followups(household_id);
CREATE INDEX IF NOT EXISTS idx_followups_visit_id ON public.followups(visit_id);
CREATE INDEX IF NOT EXISTS idx_followups_created_by ON public.followups(created_by);
CREATE INDEX IF NOT EXISTS idx_followups_due_date ON public.followups(due_date);
CREATE INDEX IF NOT EXISTS idx_followups_status ON public.followups(status);

-- ============================================================================
-- 3. Updated-At Trigger
-- ============================================================================

CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

CREATE TRIGGER trg_profiles_updated_at
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TRIGGER trg_households_updated_at
  BEFORE UPDATE ON public.households
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TRIGGER trg_patients_updated_at
  BEFORE UPDATE ON public.patients
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TRIGGER trg_visits_updated_at
  BEFORE UPDATE ON public.visits
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TRIGGER trg_followups_updated_at
  BEFORE UPDATE ON public.followups
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ============================================================================
-- 4. RLS Helper Functions (SECURITY DEFINER to avoid recursive RLS checks)
-- ============================================================================

CREATE OR REPLACE FUNCTION public.is_active_user()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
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
SET search_path = public
AS $$
  SELECT role FROM public.profiles
  WHERE id = auth.uid() AND is_active = true;
$$;

CREATE OR REPLACE FUNCTION public.is_supervisor_for_village(target_village_id UUID)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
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
SET search_path = public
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
-- 5. Enable Row Level Security (RLS) on Every Table
-- ============================================================================

ALTER TABLE public.villages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.supervisor_villages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.households ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.patients ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.visits ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.followups ENABLE ROW LEVEL SECURITY;

-- ============================================================================
-- 6. RLS Policies (No permissive USING(true) / WITH CHECK(true) policies)
-- ============================================================================

-- villages: users can view their own assigned village; supervisors can view assigned villages
CREATE POLICY villages_select_authorized
  ON public.villages FOR SELECT
  TO authenticated
  USING (
    public.is_active_user() AND (
      id = (SELECT village_id FROM public.profiles WHERE id = auth.uid())
      OR public.is_supervisor_for_village(id)
    )
  );

-- profiles: users can view their own profile; supervisors can view workers in their assigned villages
CREATE POLICY profiles_select_self_or_supervised
  ON public.profiles FOR SELECT
  TO authenticated
  USING (
    id = auth.uid()
    OR public.is_supervisor_for_village(village_id)
  );

-- profiles: users can update only their own non-privilege fields (role/is_active cannot be self-escalated)
CREATE POLICY profiles_update_self
  ON public.profiles FOR UPDATE
  TO authenticated
  USING (id = auth.uid() AND is_active = true)
  WITH CHECK (
    id = auth.uid()
    AND role = public.current_user_role()
    AND is_active = true
  );

-- supervisor_villages: supervisors can read only their own village assignments
CREATE POLICY supervisor_villages_select_own
  ON public.supervisor_villages FOR SELECT
  TO authenticated
  USING (supervisor_id = auth.uid() AND public.current_user_role() = 'supervisor');

-- households: workers manage their own; supervisors can view households in assigned villages/workers
CREATE POLICY households_select_authorized
  ON public.households FOR SELECT
  TO authenticated
  USING (
    public.is_active_user() AND (
      created_by = auth.uid()
      OR public.is_supervisor_for_village(village_id)
      OR public.is_supervisor_for_worker(created_by)
    )
  );

CREATE POLICY households_insert_own
  ON public.households FOR INSERT
  TO authenticated
  WITH CHECK (
    public.is_active_user() AND created_by = auth.uid()
  );

CREATE POLICY households_update_own
  ON public.households FOR UPDATE
  TO authenticated
  USING (public.is_active_user() AND created_by = auth.uid())
  WITH CHECK (public.is_active_user() AND created_by = auth.uid());

CREATE POLICY households_delete_own
  ON public.households FOR DELETE
  TO authenticated
  USING (public.is_active_user() AND created_by = auth.uid());

-- patients: workers manage their own (linked to their own household); supervisors view assigned areas
CREATE POLICY patients_select_authorized
  ON public.patients FOR SELECT
  TO authenticated
  USING (
    public.is_active_user() AND (
      created_by = auth.uid()
      OR EXISTS (
        SELECT 1 FROM public.households h
        WHERE h.id = household_id
          AND (public.is_supervisor_for_village(h.village_id) OR public.is_supervisor_for_worker(h.created_by))
      )
    )
  );

CREATE POLICY patients_insert_own
  ON public.patients FOR INSERT
  TO authenticated
  WITH CHECK (
    public.is_active_user()
    AND created_by = auth.uid()
    AND EXISTS (
      SELECT 1 FROM public.households h
      WHERE h.id = household_id AND h.created_by = auth.uid()
    )
  );

CREATE POLICY patients_update_own
  ON public.patients FOR UPDATE
  TO authenticated
  USING (public.is_active_user() AND created_by = auth.uid())
  WITH CHECK (
    public.is_active_user()
    AND created_by = auth.uid()
    AND EXISTS (
      SELECT 1 FROM public.households h
      WHERE h.id = household_id AND h.created_by = auth.uid()
    )
  );

CREATE POLICY patients_delete_own
  ON public.patients FOR DELETE
  TO authenticated
  USING (public.is_active_user() AND created_by = auth.uid());

-- visits: workers manage their own (linked to their own patient/household); supervisors view assigned areas
CREATE POLICY visits_select_authorized
  ON public.visits FOR SELECT
  TO authenticated
  USING (
    public.is_active_user() AND (
      created_by = auth.uid()
      OR EXISTS (
        SELECT 1 FROM public.households h
        WHERE h.id = household_id
          AND (public.is_supervisor_for_village(h.village_id) OR public.is_supervisor_for_worker(h.created_by))
      )
    )
  );

CREATE POLICY visits_insert_own
  ON public.visits FOR INSERT
  TO authenticated
  WITH CHECK (
    public.is_active_user()
    AND created_by = auth.uid()
    AND EXISTS (
      SELECT 1 FROM public.patients p
      WHERE p.id = patient_id AND p.household_id = household_id AND p.created_by = auth.uid()
    )
  );

CREATE POLICY visits_update_own
  ON public.visits FOR UPDATE
  TO authenticated
  USING (public.is_active_user() AND created_by = auth.uid())
  WITH CHECK (
    public.is_active_user()
    AND created_by = auth.uid()
    AND EXISTS (
      SELECT 1 FROM public.patients p
      WHERE p.id = patient_id AND p.household_id = household_id AND p.created_by = auth.uid()
    )
  );

CREATE POLICY visits_delete_own
  ON public.visits FOR DELETE
  TO authenticated
  USING (public.is_active_user() AND created_by = auth.uid());

-- followups: workers manage their own (linked to their own patient/household); supervisors view assigned areas
CREATE POLICY followups_select_authorized
  ON public.followups FOR SELECT
  TO authenticated
  USING (
    public.is_active_user() AND (
      created_by = auth.uid()
      OR EXISTS (
        SELECT 1 FROM public.households h
        WHERE h.id = household_id
          AND (public.is_supervisor_for_village(h.village_id) OR public.is_supervisor_for_worker(h.created_by))
      )
    )
  );

CREATE POLICY followups_insert_own
  ON public.followups FOR INSERT
  TO authenticated
  WITH CHECK (
    public.is_active_user()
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

CREATE POLICY followups_update_own
  ON public.followups FOR UPDATE
  TO authenticated
  USING (public.is_active_user() AND created_by = auth.uid())
  WITH CHECK (
    public.is_active_user()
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

CREATE POLICY followups_delete_own
  ON public.followups FOR DELETE
  TO authenticated
  USING (public.is_active_user() AND created_by = auth.uid());
