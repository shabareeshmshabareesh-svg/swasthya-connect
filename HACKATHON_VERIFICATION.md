# Swasthya Connect — Hackathon Verification Report

Generated: 2026-12-05

## Verification Matrix

| Test | Result | Evidence | Remaining Issue |
|---|---|---|---|
| **Automated tests** | **VERIFIED** | `npm test` (`node --test tests/*.test.mjs`): **15/15 passed** using in-memory IndexedDB and mocked Supabase clients (includes PWA SW registration & cache-isolation test). | Mocked environment; does not prove live hosted Supabase RLS or browser Web Speech API. |
| **Production build** | **VERIFIED** | `npm run build` (`vite build`): **Passed** in 1.72s (`dist/index.html`, `dist/manifest.webmanifest`, `dist/sw.js` `v2`, `dist/precache-manifest.json` with `/assets/index-BN5uUyEH.css` & `/assets/index-CSYxP-PI.js`). | Bundle chunk size warning (`~1,006.30 kB`); code splitting optional post-hackathon. |
| **PWA installation** | **BLOCKED** | Root cause fixed (`registerSW.js` previously exited when `!import.meta.env.PROD`, blocking dev-mode SW on `localhost:5173`; now registers on `PROD` or `localhost`/`127.0.0.1` with `getRegistration('/')` deduplication). `dist/manifest.webmanifest`, `dist/sw.js` (`v2`), and `dist/precache-manifest.json` verified on disk; Chrome DevTools automation blocked (`DevToolsActivePort` missing). | Open `http://localhost:4173` (or `http://localhost:5173`) in Chrome manually and verify Install App + Service Worker in DevTools → Application. |
| **Offline persistence** | **NOT TESTED** *(Browser)* / **VERIFIED** *(Mocked IDB)* | Automated tests verify `DB_VERSION = 6` stores, atomic outbox writes, v5→v6 preservation, and `public/sw.js` `v2` shell caching / Supabase isolation; live Chrome offline reload not executed. | Manually test DevTools Network **Offline** + page reload on `http://localhost:4173` and `http://localhost:5173`. |
| **Online synchronization** | **NOT TESTED** *(Live)* / **VERIFIED** *(Mocked)* | Live `/auth/v1/health` returned HTTP `200`; automated tests verify dependency order (`households -> patients -> visits -> followups`), backoff, `Keep Local`/`Keep Server`/`Merge`, and duplicate prevention. | Requires live authenticated ASHA test account in Chrome against hosted Supabase. |
| **Supabase authentication** | **NOT TESTED** *(Live)* / **VERIFIED** *(Mocked)* | `.env.local` `VITE_SUPABASE_URL` shape (`https://<ref>.supabase.co/`) and `VITE_SUPABASE_ANON_KEY` presence verified; `/auth/v1/health` returned `200`; `loginWithPassword` & `registerWithSupabase` unit tests pass. | Test live `signUp`, email confirmation, admin activation + village assignment, and `signInWithPassword` in browser. |
| **RLS authorization** | **NOT TESTED** *(Live)* / **VERIFIED** *(Mocked)* | Migrations `001`–`005` reviewed; automated tests verify `42501`/`403` blocking, inactive/unassigned blocking, and demo isolation. | Ensure `005_grant_authenticated_table_privileges.sql` is applied in Supabase SQL Editor and test with separate ASHA & Supervisor accounts. |
| **Kannada voice input** | **NOT TESTED** *(Live Mic)* / **VERIFIED** *(Parser)* | Automated parser test verified Kannada extraction (`[\p{L}\p{M}]+`, Unicode age boundary, category, household). | Live Chrome Web Speech API microphone dictation requires interactive browser testing. |
| **English voice input** | **NOT TESTED** *(Live Mic)* / **VERIFIED** *(Parser)* | Automated parser test verified English extraction, ambiguous household disambiguation, and duplicate-match detection. | Live Chrome Web Speech API microphone dictation requires interactive browser testing. |
| **AI/RAG citations** | **NOT TESTED** *(Live Edge)* / **VERIFIED** *(Local RAG)* | Automated tests verified Kannada/English/mixed retrieval, IndexedDB `guidelines` caching, `verifyCitations()` anti-fabrication, insufficient-evidence, and emergency/dosage safety alerts. | Corpus stores curated MoHFW/NHM summaries (not full PDFs); live `government-assistant` Edge Function synthesis not live-tested. |
| **Supervisor analytics** | **NOT TESTED** *(Live RLS)* / **VERIFIED** *(Mocked)* | Automated tests verified village stats, worker metrics, priority rules, CSV formula-safe export (no phone/address PII), and 5-language keys. | Test live Supervisor login in Chrome against hosted Supabase to confirm cross-village RLS isolation. |

---

## Manual Chrome & Live Supabase Verification Instructions (Steps 3–9)

1. **Start preview server** (if not already running at `http://localhost:4173`):
   ```powershell
   npm run preview -- --port 4173
   ```
2. **Step 3 — Chrome PWA**: Open `http://localhost:4173` in Chrome → DevTools (**Application → Manifest / Service Workers**) → confirm `manifest.webmanifest` and `sw.js` active → click **Install App**.
3. **Steps 4–6 — ASHA Offline → Online Sync & RLS**:
   - Ensure `supabase/migrations/005_grant_authenticated_table_privileges.sql` is applied in Supabase SQL Editor.
   - Sign in as an active ASHA test account (`Online — Cloud connected`).
   - Switch DevTools **Network → Offline** (`Offline — Records saved on this device`).
   - Register 1 synthetic household, 1 synthetic patient (plus test duplicate-match prompt), 1 visit, and 1 follow-up, then click **Mark Completed** on the follow-up.
   - Reload the page while offline and verify all records and pending `syncOutbox` items remain on `/sync`.
   - Switch DevTools **Network → Online** and confirm automatic dependency-ordered sync completes with zero duplicates in Supabase.
4. **Steps 7–9 — Voice, AI/RAG & Supervisor**:
   - Test English & Kannada microphone dictation on `/patients` (or manual fallback if mic blocked).
   - On `/swasthya-ai` → **Guideline Assistant (RAG)**, test an English question, a Kannada question (`ಗರ್ಭಾವಸ್ಥೆಯಲ್ಲಿ ರಕ್ತಸ್ರಾವ ಕಂಡುಬಂದರೆ ಏನು ಮಾಡಬೇಕು?`), expandable citations, and offline retrieval.
   - Sign in as an active **Supervisor** account → verify `/dashboard`, `/workers`, `/reports` CSV download, and confirm cross-village RLS isolation.
