# Swasthya Connect

Offline-first digital assistant Progressive Web App (PWA) for frontline health workers (ASHA workers, ANMs, Community Health Officers, and Health Supervisors).

## Stack
- **Frontend**: React 19 · Vite 8 · JavaScript · Tailwind CSS 3 · React Router 7 · Lucide React
- **Local Persistence**: Browser IndexedDB (`src/db/`, `DB_VERSION = 6`) with atomic record + `syncOutbox` transactions and `guidelines` offline RAG store (`src/db/guidelines.js`)
- **Backend / Cloud**: Supabase Auth (`@supabase/supabase-js`), PostgreSQL with Row Level Security (RLS), and Supabase Edge Functions
- **Offline PWA**: Service Worker (`public/sw.js`) + `manifest.webmanifest` + install prompt (`InstallAppButton`)
- **Testing**: Node built-in test runner (`node --test tests/*.test.mjs`)

## Setup
Requires Node.js 18+ and a Supabase project (optional if running only in Local Demo Mode).

1. **Clone the repository**
   ```bash
   git clone https://github.com/shabareeshmshabareesh-svg/swasthya-connect.git
   cd swasthya-connect
   ```
2. **Install dependencies**
   ```bash
   npm install
   ```
3. **Create a local `.env.local` file** (ignored by Git; never commit secrets)
   ```env
   VITE_SUPABASE_URL=https://YOUR_PROJECT_REF.supabase.co
   VITE_SUPABASE_ANON_KEY=YOUR_SUPABASE_ANON_OR_PUBLISHABLE_KEY
   ```
   > **Important:** `VITE_SUPABASE_URL` must be your root Supabase project URL (`https://<project-ref>.supabase.co`) with **no** `/rest/v1/` or trailing API path.
4. **Run the development server**
   ```bash
   npm run dev       # http://localhost:5173
   ```
5. **Run automated tests and production build**
   ```bash
   npm test          # runs tests/app.test.mjs
   npm run build     # builds dist/
   npm run preview   # serves production build locally
   ```

## Authentication & Access Control
- **Supabase Email & Password Sign-In (`src/context/AuthContext.jsx`)**:
  - Uses `supabase.auth.signInWithPassword()` and validates `VITE_SUPABASE_URL` before initializing the client (`src/lib/supabase.js`).
  - Reads the worker's `public.profiles` row (`id`, `role`, `full_name`, `village_id`, `is_active`).
  - Blocks sign-in and cloud sync if the profile is missing, `is_active !== true`, or a non-supervisor worker has no assigned `village_id`.
  - Uses the role stored in `public.profiles` (`asha`, `anm`, `cho`, `supervisor`) — users cannot choose or elevate their cloud role.
  - Caches a verified active profile locally (`sc_cached_profile`) strictly for offline continuity when network requests fail.
- **Public Registration (`Create Account`)**:
  - Collects Full Name, Email, Password (minimum 8 characters), and Confirm Password via `supabase.auth.signUp()`.
  - Sends only `full_name` in metadata; the `handle_new_user()` trigger (`supabase/migrations/002_security_hardening.sql`) creates `role = 'asha'`, `is_active = false`, `village_id = NULL`.
  - Requires email confirmation and administrator activation + village assignment before cloud access is permitted.
- **Local Demo Mode (Offline)**:
  - Explicit **"Continue in Local Demo Mode (Offline)"** button on the login screen for offline demos without a Supabase account.
  - Strictly separated from authenticated Supabase sessions: demo records are tagged `createdInDemo: true` and are never uploaded to any user's Supabase account.

## Core Features
- **Households, Patients, Visits & Follow-ups (`/households`, `/patients`, `/visits`, `/follow-ups`)**:
  - Full CRUD backed by IndexedDB (`src/db/households.js`, `patients.js`, `visits.js`, `followups.js`) with Patient & Household History modals, one-click Follow-up completion (`ashaWorkflowService.js`), real IndexedDB Recent Activities on the ASHA Dashboard, and automatic overdue follow-up calculation.
  - Conversational voice-first registration (`HouseholdVoiceForm`, `ConversationalVoiceEntry`) alongside manual forms, with Kannada/English parsing, ambiguous household disambiguation, and possible-duplicate patient match confirmation (*"Update existing"* vs *"Create new patient anyway"*) before saving to IndexedDB.
- **Offline-First Sync & Global Status (`/sync`, `src/services/syncService.js`, `src/services/networkStatus.js`)**:
  - Every create, update, and delete updates IndexedDB and the `syncOutbox` store atomically (`saveWithOutbox` / `deleteWithOutbox`).
  - Three-state connectivity detection using `navigator.onLine`, browser events, tab focus/visibility, periodic checks, and Supabase `/auth/v1/health` probes:
    - `Online — Cloud connected`
    - `Offline — Records saved on this device`
    - `Cloud unavailable — Saved on this device`
  - Dependency-ordered sync (`households -> patients -> visits -> followups`), parent `remoteId` resolution, duplicate prevention (`onConflict: 'created_by,local_id'`), exponential backoff retry (`computeBackoffMs`), field-level `updated_at` conflict detection with side-by-side Local vs Server review and confirmed *"Keep Local"*, *"Keep Server"*, or *"Save Resolved Fields"* resolution on `/sync`, and ownership guards.
- **Multilingual UI & Voice Support**:
  - English (`en`), Kannada (`kn`), Malayalam (`ml`), Tamil (`ta`), Telugu (`te`), plus Tulu (`tcy`) with explicit English fallback notices (`src/i18n/`).
- **Swasthya AI, Swasthya Sahayak & Swasthya Mitra**:
  - `/swasthya-ai`: Three integrated modes — **AI Field Assistant** (localized 6-step guide, diagnostics, manual fallback), **Guideline Assistant (RAG)** (`src/components/GuidelineAssistant.jsx`, `src/services/guidelineRagService.js`, `src/data/healthcareGuidelines.js` with Kannada & English MoHFW/NHM guideline passages, verified source citations, emergency referral alerts, dosage safety notices, and offline cached retrieval), and **Swasthya Sahayak (Benefits)**.
  - Cloud AI extraction (`visit-extract` Edge Function) and AI-powered benefit Q&A require deployed Edge Functions, server-side AI provider secrets, and an active authenticated session; offline, manual entry and verified local scheme knowledge (`governmentKnowledgeService.js`) remain available.
- **Supervisor Intelligence Dashboard, Workers & Reports (`/dashboard`, `/workers`, `/reports`, `src/services/supervisorService.js`)**:
  - Reads authorized Supabase records scoped by `supervisor_villages` RLS (or local IndexedDB in Local Demo Mode, clearly labelled) — never substitutes sample data on errors.
  - Village-wise health statistics, transparent worker activity counts, filterable pending/overdue follow-ups, rule-based high-priority case flags with explicit reasons, clickable drill-downs, CSV exports (omitting unnecessary patient PII), and multilingual UI (`en`, `kn`, `ml`, `ta`, `te`, `tcy` fallback).
- **PWA & Offline App Shell**:
  - `public/sw.js` caches only the app shell and static `/assets/*` via `precache-manifest.json` — clinical/patient records are **never** cached in Cache Storage.

## Supabase Migrations
Located in `supabase/migrations/` (apply in order in Supabase SQL Editor):
1. `001_initial_schema.sql` — Tables, indexes, `updated_at` triggers, initial RLS policies.
2. `002_security_hardening.sql` — `SET search_path = ''` on helper functions, `handle_new_user()` locked-down provisioning, profile privilege lock.
3. `003_final_rls_hardening.sql` — Active field-worker write policies (`is_active_field_worker()`).
4. `004_profile_protection.sql` — Atomic `BEFORE UPDATE` trigger (`protect_profile_privileged_fields`) on `public.profiles`.
5. `005_grant_authenticated_table_privileges.sql` — Least-privilege table `GRANT`s for `authenticated` while revoking `PUBLIC`/`anon`.

See `HACKATHON_DEMO.md` for the full 15-step hackathon demonstration walkthrough and `PROJECT_PROGRESS.md` for verification status.

## Windows PowerShell Note
If PowerShell blocks `npm`, run once: `Set-ExecutionPolicy -Scope CurrentUser -ExecutionPolicy RemoteSigned`. Use `;` instead of `&&` in Windows PowerShell 5.1.
