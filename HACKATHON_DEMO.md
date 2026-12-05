# Swasthya Connect — Hackathon Demo & Architecture Guide

## 1. Project Overview
**Swasthya Connect** is an offline-first Progressive Web App (PWA) built for frontline health workers (**ASHA**, **ANM**, **CHO**) and **Health Supervisors**. It enables field workers to register households, patients, visits, and follow-ups offline in IndexedDB (via voice or manual entry), automatically synchronize with Supabase PostgreSQL when connectivity returns, inspect real supervisor analytics, and query approved MoHFW/NHM healthcare guidelines in English and Kannada.

## 2. Five-Layer Architecture
1. **Layer 1 — Frontend (React PWA)**: React 19, Vite 8, Tailwind CSS 3, React Router 7, Lucide React, Web Speech API (`useSpeechInput` / `useTextToSpeech`), Service Worker (`public/sw.js`), and `manifest.webmanifest`.
2. **Layer 2 — Offline Data Layer (IndexedDB `DB_VERSION = 5`)**: `src/db/` (`households`, `patients`, `visits`, `followups`, `syncOutbox`) with atomic single-transaction `saveWithOutbox` and `deleteWithOutbox` operations.
3. **Layer 3 — Backend (Supabase)**: Email/password Auth (`signInWithPassword`, `signUp`), PostgreSQL with Row Level Security (RLS), `public.profiles` role/activation/village checks, and Supabase Edge Functions.
4. **Layer 4 — AI / RAG**: `src/data/healthcareGuidelines.js`, `src/services/guidelineRagService.js`, `src/components/GuidelineAssistant.jsx`, `GovernmentBenefitsChat.jsx`, and `SwasthyaMitra.jsx`.
5. **Layer 5 — Analytics Engine**: `src/services/supervisorService.js`, `SupervisorDashboard.jsx`, `WorkersPage.jsx`, and `ReportsPage.jsx` (CSV exports).

## 3. Database Structure
- **PostgreSQL (`supabase/migrations/001`–`005`)**:
  - `public.villages`, `public.profiles`, `public.supervisor_villages`, `public.households`, `public.patients`, `public.visits`, `public.followups`.
  - Unique idempotency constraint `UNIQUE (created_by, local_id)` on all 4 clinical tables.
  - `handle_new_user()` trigger provisions new sign-ups as `role = 'asha'`, `is_active = false`, `village_id = NULL`.
  - `protect_profile_privileged_fields` trigger prevents users from self-escalating `role`, `is_active`, or `village_id`.
- **IndexedDB (`swasthya-connect`, `DB_VERSION = 5`)**:
  - Stores: `households`, `patients`, `visits`, `followups`, `syncOutbox`.
  - `public/sw.js` caches only app shell and `/assets/*`; clinical records are never stored in Cache Storage.

## 4. Offline Synchronization & Conflict Resolution
- **Atomic Outbox**: Every local create/update/delete writes to IndexedDB and `syncOutbox` in one transaction (`runMulti`), coalescing repeated edits under `entityType:localId`.
- **Dependency Order**: `households -> patients -> visits -> followups`, resolving parent `remoteId`s before child uploads and upserting with `onConflict: 'created_by,local_id'`.
- **3-State Connectivity (`src/services/networkStatus.js`)**:
  - `Online — Cloud connected` (green)
  - `Offline — Records saved on this device` (red)
  - `Cloud unavailable — Saved on this device` (amber, with exponential backoff probe retries)
- **Conflict Resolution (`/sync`)**: When `remote.updated_at > local.lastSyncedAt` and clinical fields differ, `SyncPage.jsx` displays Local vs Server values side by side and requires explicit confirmation for **Keep Local**, **Keep Server**, or **Save Resolved Fields** (`merge`).

## 5. AI / RAG Guideline Retrieval
- **Pipeline**: Question -> Language Detection (`en`, `kn`, `mixed`) -> Synonym/Query Normalization -> Passage Retrieval (preferring `current` over `superseded`) -> Citation Verification (`verifyCitations` strips any ungrounded IDs) -> Emergency/Dosage Safety Check -> Display.
- **Offline Support**: Approved guideline summaries are cached locally (`sc_guideline_kb_v1`) so workers can search guidelines and view citations even when offline.

## 6. Environment Setup & Commands
```bash
npm install
```
Create `.env.local` (never commit):
```env
VITE_SUPABASE_URL=https://YOUR_PROJECT_REF.supabase.co
VITE_SUPABASE_ANON_KEY=YOUR_SUPABASE_ANON_OR_PUBLISHABLE_KEY
```
Run tests and production build:
```bash
npm test
npm run build
npm run preview   # http://localhost:4173
```

## 7. Demonstration Sequence (Synthetic Data Only)
- **A–F (ASHA Offline)**: Sign in as ASHA (or Local Demo Mode), disconnect internet, register a synthetic household (`Sample Head A`) and patient (`Sample Patient A`), test duplicate-patient detection, record a visit and overdue follow-up, close/reopen or reload the app, and verify all records remain in IndexedDB and `/sync`.
- **G–H (Auto-Sync)**: Reconnect internet, verify status transitions to `Online — Cloud connected`, and confirm automatic dependency-ordered sync updates the `Last synced` timestamp with zero duplicates.
- **I–K (Supervisor)**: Sign in as Supervisor, inspect village stats, worker activity, high-priority cases, and overdue follow-ups on `/dashboard`, `/workers`, and export a CSV on `/reports`.
- **L–O (Multilingual RAG)**: Open `/swasthya-ai` → **Guideline Assistant (RAG)**, ask an English question and a Kannada question (`ಗರ್ಭಾವಸ್ಥೆಯಲ್ಲಿ ರಕ್ತಸ್ರಾವ ಕಂಡುಬಂದರೆ ಏನು ಮಾಡಬೇಕು?`), expand the cited MoHFW/NHM source passage, then test offline retrieval.

## 8. Known Limitations
- Local guideline RAG uses curated MoHFW/NHM guideline summaries cached in `localStorage`, not full verbatim PDF documents.
- `001_initial_schema.sql` has no `is_urgent` boolean column on `visits`/`followups`; priority rules use overdue days, priority health categories due soon, and missed visits.
- IndexedDB records are not encrypted at rest.
- Automated tests (`tests/app.test.mjs`) use in-memory IndexedDB and mocked Supabase clients.
