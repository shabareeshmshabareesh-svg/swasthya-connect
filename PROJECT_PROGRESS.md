# Project Progress — Swasthya Connect

## Current State
All 6 implementation milestones are complete in code, with 11/11 automated unit/integration test suites passing and a clean production build (`npm run build`). See `HACKATHON_DEMO.md` for the complete demo guide.

---

## 1. Implemented and Tested (Automated Unit/Integration Tests + Production Build)
- **Supabase Configuration & Auth Validation (`src/lib/supabase.js`, `src/services/authRegistration.js`)**
  - Strict root-URL validation (`https://<project-ref>.supabase.co`, rejecting paths such as `/rest/v1/`) before initializing the Supabase client.
  - `loginWithPassword()` (`signInWithPassword`) with clear invalid-credential and unconfirmed-email handling.
  - `registerWithSupabase()` (`signUp`) validating full name, email format, >= 8-character password, and confirmation; passes only `full_name` in metadata; signs out immediately if a session is returned; detects duplicate emails and network failures.
- **3-State Connectivity & Recovery (`src/services/networkStatus.js`, `src/components/ConnectionStatus.jsx`)**
  - Singleton listener/timer management (`online`, `offline`, `focus`, `visibilitychange`, 30s periodic checks, exponential backoff on failure).
  - `/auth/v1/health` probe treating HTTP `401`/`403`/RLS responses as server-reachable and timeouts/`5xx`/network failures as `cloud_unavailable`.
- **Atomic IndexedDB & Sync Outbox (`src/db/index.js`, `src/db/syncOutbox.js`, `src/db/guidelines.js`, `src/db/*.js`)**
  - `DB_VERSION = 6` with `households`, `patients`, `visits`, `followups`, `syncOutbox`, and `guidelines` stores.
  - Single-transaction `saveWithOutbox` and `deleteWithOutbox`, coalesced outbox keys (`entityType:localId`), stable local IDs, and `ownerUserId` / `createdInDemo` tagging.
- **Dependency-Ordered Sync Engine (`src/services/syncService.js`)**
  - Uploads in order `households -> patients -> visits -> followups`, resolving parent `remoteId`s and upserting with `onConflict: 'created_by,local_id'`.
  - Enforces `public.profiles` existence, `is_active === true`, and non-supervisor `village_id` assignment before syncing.
  - Handles `401` auth expiry, `403`/`42501` permission errors, field-level `updated_at` conflict detection + `resolveSyncConflict` (`keep_local`, `keep_server`, `merge`), exponential backoff, due-retry scheduling, and demo/cross-user isolation.
- **ASHA Workflow Completeness (`src/services/ashaWorkflowService.js`, `Patients.jsx`, `Households.jsx`, `FollowUps.jsx`, `AshaDashboard.jsx`)**
  - Patient History and Household History modals reading linked records via `src/db/*` (handling missing links safely), one-click **Mark Completed** on follow-ups with duplicate-click lock and atomic outbox queueing, and newest-first **Recent Activities** feed on `AshaDashboard.jsx` derived strictly from saved IndexedDB records.
- **Speech-to-Patient & Duplicate-Match Confirmation (`src/services/entityVoiceParsers.js`, `src/pages/Patients.jsx`)**
  - Offline Kannada & English voice parsing (handling Indic combining marks `\p{M}` and Unicode age boundaries), ambiguous household disambiguation, and `findMatchingPatients()` duplicate detection (name, household, phone, age) requiring explicit confirmation (*"Update existing"* vs *"Create new patient anyway"*).
- **AI / RAG Guideline Retrieval (`src/data/healthcareGuidelines.js`, `src/db/guidelines.js`, `src/services/guidelineRagService.js`, `src/components/GuidelineAssistant.jsx`)**
  - Kannada/English/mixed-language detection, synonym expansion, IndexedDB-cached MoHFW/NHM guideline summaries (`guidelines` store with idempotent migration from `sc_guideline_kb_v1` and `localStorage` fallback when IndexedDB is unavailable; `current` preferred over `superseded`), `verifyCitations()` anti-fabrication guard, emergency referral & dosage safety alerts, and expandable source citations integrated into `SwasthyaAi.jsx`.
  - *Honest limitation*: `healthcareGuidelines.js` stores curated summaries grounded in MoHFW/NHM references rather than full verbatim PDF documents.
- **Supervisor Intelligence Dashboard, Workers & Reports (`src/services/supervisorService.js`, `SupervisorDashboard.jsx`, `WorkersPage.jsx`, `ReportsPage.jsx`)**
  - Village-wise stats, transparent worker activity counts, filterable follow-ups, rule-based high-priority alerts with explicit reasons, clickable drill-down modals, 5 CSV exports (omitting unnecessary PII), and full localization (`supervisor.*`, `workers.*`, `reports.*`) across `en`, `kn`, `ml`, `ta`, `te` with `tcy` fallback.
- **Multilingual UI & Swasthya AI Guidance (`src/i18n/translations.js`, `src/i18n/swasthyaAiTranslations.js`)**
  - Full translations verified for `en`, `kn`, `ml`, `ta`, `te` with honest `tcy` English fallback on Login, Sync UI, and Swasthya AI 6-step guide & diagnostics.

## 2. Implemented in Code — Not Live-Tested Against Hosted Supabase / Interactive Browser
- **Live Supabase Auth & Email Confirmation**: Live sign-up, confirmation email delivery, admin activation (`is_active = true`, `village_id` assignment), and live `signInWithPassword` in a browser.
- **Live Cloud Round-Trip Sync**: End-to-end browser testing of creating households/patients/visits/follow-ups offline, reloading in Chrome/Edge PWA mode, reconnecting Wi-Fi, and inspecting live rows in Supabase PostgreSQL (blocked earlier by `.env.local` URL path and not executed interactively in a browser).
- **Supabase SQL Migrations `001`–`005`**:
  - `001_initial_schema.sql` through `004_profile_protection.sql` and `005_grant_authenticated_table_privileges.sql` are authored and reviewed; `005` must be applied in Supabase SQL Editor if `authenticated` lacks table-level `GRANT` privileges.
- **Voice-First Registration & CRUD Pages**:
  - `HouseholdVoiceForm`, `ConversationalVoiceEntry`, `Households`, `Patients`, `Visits`, `FollowUps`, and `/sync` (`SyncPage`, `SyncStatusBadge`) compile and build cleanly, but require interactive browser testing for Web Speech API microphone behavior.
- **Cloud AI Edge Functions (`visit-extract` / Swasthya Sahayak / Swasthya Mitra)**:
  - Frontend diagnostics and Edge Function invocation exist; live cloud AI responses require deploying the Edge Functions and setting server-side AI provider secrets in Supabase.

## 3. Partially Implemented / Placeholder
- **Worker-Flagged Urgent Case Column**: `001_initial_schema.sql` does not include an `is_urgent` boolean column on `visits` or `followups`; priority rules currently use overdue duration, priority health categories due soon, and missed visits. Adding an explicit `is_urgent` column is an optional additive schema change if needed.
- **SyncPage Conflict Resolution UI (`src/pages/SyncPage.jsx`)**:
  - Side-by-side Local vs Server field diffing (`ConflictCard`) with per-field selection, mandatory worker confirmation checkbox, and **Keep Local**, **Keep Server**, or **Save Resolved Fields** actions (not yet live-tested against hosted Supabase).

## 4. Planned / Not Implemented
- Client-side at-rest encryption of IndexedDB records.
- Client-side or database audit log table for clinical record changes.
- Real-data Supervisor analytics, worker management (`/workers`), and reporting (`/reports`) pages.
- Automated Playwright/browser E2E test suite (current automated tests in `tests/app.test.mjs` use in-memory IndexedDB and mocked Supabase clients).

---

## 5. Requirements Traceability Matrix

| Original Requirement | Implementation Files | Automated Tests (`tests/app.test.mjs`) | Verification Status | Remaining Work |
|---|---|---|---|---|
| **Layer 1: React PWA & Multilingual Interface** | `src/App.jsx`, `public/sw.js`, `manifest.webmanifest`, `src/i18n/translations.js`, `src/context/LocaleContext.jsx` | Login, sync, AI, supervisor, workers, reports translation coverage (`en`, `kn`, `ml`, `ta`, `te`, `tcy` fallback) | **IMPLEMENTED BUT NOT LIVE-VERIFIED** | Interactive Chrome PWA install, offline reload, and visual mobile layout check. |
| **Speech-to-Patient & Voice Entry** | `src/components/ConversationalVoiceEntry.jsx`, `src/services/entityVoiceParsers.js`, `src/pages/Patients.jsx` | Kannada/English parsing, ambiguous household handling, duplicate-match scoring | **IMPLEMENTED BUT NOT LIVE-VERIFIED** | Live Chrome Web Speech API microphone testing in English and Kannada. |
| **Layer 2: Offline IndexedDB Storage** | `src/db/index.js` (`v6`), `households.js`, `patients.js`, `visits.js`, `followups.js`, `guidelines.js` | v5→v6 upgrade preservation, CRUD, guideline migration | **IMPLEMENTED BUT NOT LIVE-VERIFIED** | Interactive browser reload persistence test; at-rest encryption (`NOT IMPLEMENTED`). |
| **Sync Queue, Retry & Conflict Resolution** | `src/db/syncOutbox.js`, `src/services/syncService.js`, `src/services/networkStatus.js`, `src/pages/SyncPage.jsx` | 3-state connectivity, order, retry/backoff, `Keep Local`/`Keep Server`/`Merge`, duplicate prevention | **IMPLEMENTED BUT NOT LIVE-VERIFIED** | Live round-trip sync and conflict resolution against hosted Supabase. |
| **Layer 3: Supabase Auth & RLS** | `src/lib/supabase.js`, `src/context/AuthContext.jsx`, `src/services/authRegistration.js`, `supabase/migrations/001`–`005` | URL validation, `loginWithPassword`, `registerWithSupabase`, inactive/unassigned/permission-denied/demo isolation | **IMPLEMENTED BUT NOT LIVE-VERIFIED** | Apply `005` in Supabase SQL Editor if needed; live ASHA/Supervisor sign-in & RLS verification. |
| **Layer 4: AI / RAG Guideline Assistant** | `src/data/healthcareGuidelines.js`, `src/db/guidelines.js`, `src/services/guidelineRagService.js`, `src/components/GuidelineAssistant.jsx`, `SwasthyaAi.jsx` | Kannada/English/mixed RAG, IndexedDB caching, citation verification, emergency & dosage safety guards | **PARTIALLY IMPLEMENTED** | Corpus contains curated MoHFW/NHM summaries rather than full official PDFs; live Edge Function synthesis not live-tested. |
| **Layer 5: Supervisor Analytics & CSV Reports** | `src/services/supervisorService.js`, `src/pages/SupervisorDashboard.jsx`, `WorkersPage.jsx`, `ReportsPage.jsx` | Village stats, worker metrics, priority rules, CSV export, demo/error isolation, 5-language keys | **IMPLEMENTED BUT NOT LIVE-VERIFIED** | Live RLS supervisor verification; optional `is_urgent` DB column (`NOT IMPLEMENTED`). |
| **ASHA Household, Patient, Visit & Follow-up Management** | `src/services/ashaWorkflowService.js`, `Households.jsx`, `Patients.jsx`, `Visits.jsx`, `FollowUps.jsx`, `AshaDashboard.jsx` | Patient/household history, one-click completion, duplicate-click lock, newest-first activities | **IMPLEMENTED BUT NOT LIVE-VERIFIED** | Interactive browser verification across all 4 pages. |
| **Offline-to-Online E2E Workflow** | Integrated across `AuthContext`, `db/*`, `syncService`, `supervisorService`, `GuidelineAssistant` | End-to-end mocked offline CRUD → sync → supervisor → RAG assertions | **IMPLEMENTED BUT NOT LIVE-VERIFIED** | Live browser + hosted Supabase end-to-end walkthrough (`HACKATHON_DEMO.md`). |
