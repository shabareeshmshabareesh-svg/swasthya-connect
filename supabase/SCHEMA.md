# Swasthya Connect — Supabase PostgreSQL Schema

Migration files:
1. `supabase/migrations/001_initial_schema.sql`
2. `supabase/migrations/002_security_hardening.sql`
3. `supabase/migrations/003_final_rls_hardening.sql`
4. `supabase/migrations/004_profile_protection.sql`

> **Note:** This schema is prepared for future cloud synchronization (Milestone 7C+). It does **not** alter existing IndexedDB stores or client-side authentication yet.

---

## 1. Tables & Purpose

| Table | Purpose |
| :--- | :--- |
| `public.villages` | Master list of villages/clusters (`name`, `district`, `state`). |
| `public.profiles` | Health worker & supervisor profiles linked 1:1 to `auth.users(id)`, storing `full_name`, `role` (`asha`, `anm`, `cho`, `supervisor`), `phone`, `village_id`, and `is_active`. |
| `public.supervisor_villages` | Many-to-many mapping between supervisors (`supervisor_id`) and assigned `villages` (`village_id`), enabling area-scoped supervision across multiple villages. |
| `public.households` | Cloud mirror of the IndexedDB `households` store, owned by `created_by`. |
| `public.patients` | Cloud mirror of the IndexedDB `patients` store, linked to `households(id)`. |
| `public.visits` | Cloud mirror of the IndexedDB `visits` store, linked to `patients(id)` and `households(id)`. |
| `public.followups` | Cloud mirror of the IndexedDB `followups` store, linked to `patients(id)`, `households(id)`, and optionally `visits(id)`. |

---

## 2. Relationships

- **Villages → Profiles**: One village can have multiple field workers (`profiles.village_id -> villages.id`).
- **Supervisors ↔ Villages**: One supervisor can monitor multiple villages via `supervisor_villages(supervisor_id, village_id)`.
- **Profiles → Households**: One ASHA/field worker manages multiple households (`households.created_by -> profiles.id`).
- **Households → Patients**: One household contains multiple patients (`patients.household_id -> households.id`, `ON DELETE CASCADE`).
- **Patients → Visits**: One patient can have multiple visits (`visits.patient_id -> patients.id`, `ON DELETE CASCADE`).
- **Patients / Visits → Follow-ups**: One patient can have multiple follow-ups (`followups.patient_id -> patients.id`), optionally linked to a specific visit (`followups.visit_id -> visits.id`, `ON DELETE SET NULL`).

---

## 3. Offline-to-Cloud Mapping (`local_id`)

Every synced entity table (`households`, `patients`, `visits`, `followups`) includes:
- `id UUID PRIMARY KEY` — Server-generated UUID.
- `local_id TEXT NOT NULL` — The client-side `id` generated in IndexedDB (`crypto.randomUUID()`).
- `UNIQUE (created_by, local_id)` — Guarantees idempotent upserts during offline-to-cloud sync so re-uploading a `pendingSync: true` record never creates duplicate cloud rows.

### IndexedDB → PostgreSQL Field Mapping

| Store / Table | IndexedDB Field | PostgreSQL Column |
| :--- | :--- | :--- |
| `households` | `id`, `headName`, `village`, `address`, `members`, `phone`, `notes`, `createdAt`, `updatedAt` | `local_id`, `head_name`, `village_name` (+ `village_id`), `address`, `members`, `phone`, `notes`, `created_at`, `updated_at` |
| `patients` | `id`, `householdId`, `fullName`, `age`, `gender`, `phoneNumber`, `dateOfBirth`, `healthCategory`, `address`, `notes`, `createdAt`, `updatedAt` | `local_id`, `household_id`, `full_name`, `age`, `gender`, `phone_number`, `date_of_birth`, `health_category`, `address`, `notes`, `created_at`, `updated_at` |
| `visits` | `id`, `patientId`, `householdId`, `visitDate`, `visitType`, `observations`, `actionTaken`, `followUpDate`, `status`, `createdAt`, `updatedAt` | `local_id`, `patient_id`, `household_id`, `visit_date`, `visit_type`, `observations`, `action_taken`, `follow_up_date`, `status`, `created_at`, `updated_at` |
| `followups` | `id`, `patientId`, `householdId`, `visitId`, `scheduledDate`, `reason`, `notes`, `status`, `completedDate`, `createdAt`, `updatedAt` | `local_id`, `patient_id`, `household_id`, `visit_id`, `due_date`, `reason`, `notes`, `status`, `completed_date`, `created_at`, `updated_at` |

*(Note: `pendingSync` is a local-only IndexedDB flag and is not stored in PostgreSQL.)*

---

## 4. Role-Based Access & Row Level Security (RLS)

RLS is enabled on **all 7 tables** with **no** permissive `USING (true)` or `WITH CHECK (true)` policies:

- **Active account check**: `public.is_active_user()` ensures deactivated users (`is_active = false`) lose access.
- **Field workers (`asha`, `anm`, `cho`)**:
  - `public.is_active_field_worker()` (`003_final_rls_hardening.sql`) restricts all `INSERT`, `UPDATE`, and `DELETE` operations on `households`, `patients`, `visits`, and `followups` to active field workers (`role IN ('asha', 'anm', 'cho')`) for records where `created_by = auth.uid()`.
  - `households` `INSERT`/`UPDATE` policies restrict `village_id` strictly to `NULL` or `public.current_user_village_id()`.
  - `INSERT` / `UPDATE` policies on `patients`, `visits`, and `followups` also verify that the referenced parent `household_id`, `patient_id`, and `visit_id` belong to `auth.uid()` (preventing cross-worker record linking).
- **Supervisors (`supervisor`)**:
  - Strict **READ-ONLY** access to clinical records: can `SELECT` worker profiles, `households`, `patients`, `visits`, and `followups` only for villages/workers assigned to them via `public.supervisor_villages`.
  - Cannot `INSERT`, `UPDATE`, or `DELETE` any clinical records (`households`, `patients`, `visits`, `followups`).
- **Privilege protection (`002` & `004`)**:
  - `profiles_update_self` RLS `WITH CHECK` locks `role`, `village_id`, and `is_active`.
  - `trg_profiles_protect_privileged_fields` (`BEFORE UPDATE` trigger in `004_profile_protection.sql`) atomically blocks `authenticated` sessions from modifying `role`, `is_active`, `village_id`, `id`, or `created_at` while still allowing `full_name` / `phone` updates and allowing `service_role` / SQL Editor administrative updates.
- **Function hardening (`002` & `003`)**:
  - All trigger and `SECURITY DEFINER` helper functions (`set_updated_at`, `is_active_user`, `is_active_field_worker`, `current_user_role`, `current_user_village_id`, `is_supervisor_for_village`, `is_supervisor_for_worker`, `handle_new_user`) pin `SET search_path = ''` and use schema-qualified references (`public.*`, `pg_catalog.*`, `auth.uid()`).
  - `EXECUTE` is revoked from `PUBLIC` and `anon` (and from `authenticated` for trigger functions), and granted only to `authenticated` for RLS helpers.
- **Secure profile provisioning (`002_security_hardening.sql`)**:
  - `on_auth_user_created` (`handle_new_user`) inserts a `profiles` row with `role = 'asha'` and `is_active = false`, never reading `role` from user metadata.
  - Account activation (`is_active = true`), `village_id` assignment, and role promotion (`anm`, `cho`, `supervisor`) require an authorized administrative SQL / service-role action.

### Role vs. Permission Matrix (Active Users)

| Table | `asha` / `anm` / `cho` | `supervisor` |
| :--- | :--- | :--- |
| `villages` | `SELECT` own assigned village | `SELECT` assigned villages (`supervisor_villages`) |
| `profiles` | `SELECT` own; `UPDATE` own (`full_name`, `phone` only) | `SELECT` own + workers in assigned villages; `UPDATE` own (`full_name`, `phone` only) |
| `supervisor_villages` | None | `SELECT` own assignments |
| `households` | `SELECT` / `INSERT` / `UPDATE` / `DELETE` own (`village_id` = own or `NULL`) | `SELECT` only in assigned villages/workers (no write) |
| `patients` | `SELECT` / `INSERT` / `UPDATE` / `DELETE` own (parent household owned) | `SELECT` only in assigned villages/workers (no write) |
| `visits` | `SELECT` / `INSERT` / `UPDATE` / `DELETE` own (parent patient/household owned) | `SELECT` only in assigned villages/workers (no write) |
| `followups` | `SELECT` / `INSERT` / `UPDATE` / `DELETE` own (parent patient/visit owned) | `SELECT` only in assigned villages/workers (no write) |

---

## 5. Applying the Migrations Manually

1. Open your Supabase project dashboard (**Mumbai** region).
2. Go to **SQL Editor** → **New query**.
3. Run `supabase/migrations/001_initial_schema.sql` first.
4. Run `supabase/migrations/002_security_hardening.sql` second.
5. Run `supabase/migrations/003_final_rls_hardening.sql` third.
6. Run `supabase/migrations/004_profile_protection.sql` fourth.
7. Verify in **Table Editor**, **Database → Functions**, and **Authentication → Policies** that all 7 tables exist, RLS is enabled on each, and triggers/policies match.
