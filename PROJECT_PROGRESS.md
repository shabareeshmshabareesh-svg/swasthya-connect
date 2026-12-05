# Project Progress — Swasthya Connect

## Current State
Core offline-first PWA, IndexedDB persistence, voice-assisted field registration, multilingual UI, Supabase email/password authentication + registration, and dependency-ordered cloud sync are implemented in code and verified with automated mocked tests and production builds.

---

## 1. Implemented and Tested (Automated Unit/Integration Tests + Production Build)
- **Supabase Configuration & Auth Validation (`src/lib/supabase.js`, `src/services/authRegistration.js`)**
  - Strict root-URL validation (`https://<project-ref>.supabase.co`, rejecting paths such as `/rest/v1/`) before initializing the Supabase client.
  - `loginWithPassword()` (`signInWithPassword`) with clear invalid-credential and unconfirmed-email handling.
  - `registerWithSupabase()` (`signUp`) validating full name, email format, >= 8-character password, and confirmation; passes only `full_name` in metadata; signs out immediately if a session is returned; detects duplicate emails and network failures.
- **3-State Connectivity & Recovery (`src/services/networkStatus.js`, `src/components/ConnectionStatus.jsx`)**
  - Singleton listener/timer management (`online`, `offline`, `focus`, `visibilitychange`, 30s periodic checks, exponential backoff on failure).
  - `/auth/v1/health` probe treating HTTP `401`/`403`/RLS responses as server-reachable and timeouts/`5xx`/network failures as `cloud_unavailable`.
- **Atomic IndexedDB & Sync Outbox (`src/db/index.js`, `src/db/syncOutbox.js`, `src/db/*.js`)**
  - `DB_VERSION = 5` with `households`, `patients`, `visits`, `followups`, and `syncOutbox` stores.
  - Single-transaction `saveWithOutbox` and `deleteWithOutbox`, coalesced outbox keys (`entityType:localId`), stable local IDs, and `ownerUserId` / `createdInDemo` tagging.
- **Dependency-Ordered Sync Engine (`src/services/syncService.js`)**
  - Uploads in order `households -> patients -> visits -> followups`, resolving parent `remoteId`s and upserting with `onConflict: 'created_by,local_id'`.
  - Enforces `public.profiles` existence, `is_active === true`, and non-supervisor `village_id` assignment before syncing.
  - Handles `401` auth expiry, `403`/`42501` permission errors, `updated_at` conflict detection, exponential backoff, due-retry scheduling, and demo/cross-user isolation.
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
- **Supervisor Dashboard & Routes (`src/pages/SupervisorDashboard.jsx`, `/workers`, `/reports`)**:
  - `SupervisorDashboard.jsx` currently displays synthetic figures from `src/data/sampleData.js` rather than live Supabase/IndexedDB queries.
  - `/workers` and `/reports` routes currently render `src/pages/Placeholder.jsx`.
- **Conflict Resolution UI (`src/pages/SyncPage.jsx`, `src/services/syncService.js`)**:
  - Server-vs-local `updated_at` conflicts are detected and surfaced with a *"Keep Local & Overwrite"* action; field-by-field diffing / 3-way merge is not implemented.

## 4. Planned / Not Implemented
- Client-side at-rest encryption of IndexedDB records.
- Client-side or database audit log table for clinical record changes.
- Real-data Supervisor analytics, worker management (`/workers`), and reporting (`/reports`) pages.
- Automated Playwright/browser E2E test suite (current automated tests in `tests/app.test.mjs` use in-memory IndexedDB and mocked Supabase clients).
