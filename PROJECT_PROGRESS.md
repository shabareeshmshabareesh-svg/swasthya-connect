# Project Progress

## Current state: Milestone 6 complete (PWA & Offline Support)

## Completed features
**Milestone 1**
- Login page (role, email, password) with temporary local session (not real auth)
- Protected routes, role-based dashboards (`supervisor` -> supervisor dashboard, others -> ASHA dashboard)
- ASHA dashboard, supervisor dashboard, responsive sidebar/top bar, working Logout
- Real online/offline badge; static "Sync not set up yet" badge (no sync exists)

**Milestone 2**
- IndexedDB wrapper (`src/db/index.js`), no dependencies
- Households module (`/households`): list, search (name/village/phone), add, edit, delete with inline confirm, validation, empty state, storage-error message
- "Load sample households" button in the empty state adds 6 synthetic records
- ASHA dashboard "Total households" now reads the real count from IndexedDB; other stats are still synthetic
- Each saved household has `pendingSync: true` so the later sync milestone knows what to upload

**Milestone 3**
- IndexedDB upgraded to `DB_VERSION = 2` with `patients` object store (`householdId` index)
- Patient data access (`src/db/patients.js`): list, count, save, delete, synthetic sample seeding linked to existing households
- Patients module (`/patients`): overview (total + health category breakdown), listing, search (patient/household), add/edit modal (`PatientForm`), delete confirmation dialog, missing-household handling
- ASHA dashboard "Registered patients" reads the real count from IndexedDB

**Milestone 4**
- IndexedDB upgraded to `DB_VERSION = 3` with `visits` object store (`patientId`, `householdId`, `visitDate`, `status` indexes) and `getById` helper
- Visit data access (`src/db/visits.js`): `listVisits`, `getVisitById`, `countVisits`, `getRecentVisits`, `saveVisit`, `deleteVisit`, `seedSampleVisits` (linked to existing patients and households, `pendingSync: true`)
- Visit Management module (`/visits`): total visits summary, recent visits card, search (patient/household), status filter, visit history table, add/edit modal (`VisitForm`), delete confirmation dialog, empty states (including missing-patient guard)
- ASHA dashboard "Total visits" reads the real count from IndexedDB and displays a "Recent visits" section

**Milestone 5**
- IndexedDB upgraded to `DB_VERSION = 4` with `followups` object store (`patientId`, `householdId`, `visitId`, `scheduledDate`, `status` indexes)
- Follow-up data access (`src/db/followups.js`): `listFollowUps`, `getFollowUpById`, `saveFollowUp`, `deleteFollowUp`, `countFollowUps`, `getUpcomingFollowUps`, `getOverdueFollowUps`, `getFollowUpsByPatient`, `seedSampleFollowUps` (with automatic overdue resolution that never marks `Completed` or `Cancelled` as overdue, and `pendingSync: true`)
- Follow-up Management module (`/follow-ups`): total, pending, overdue, and completed summary cards, upcoming follow-ups section, search (patient/household), status filter, follow-up table, add/edit modal (`FollowUpForm` with optional visit linking and duplicate active visit-link guard), delete confirmation dialog, empty states
- ASHA dashboard "Pending follow-ups" stat and "Follow-ups overview" (overdue & upcoming) read real IndexedDB records

**Milestone 6**
- Web App Manifest (`public/manifest.webmanifest`) with name `Swasthya Connect`, short name `Swasthya`, `standalone` display, healthcare green theme (`#0b3326`), surface background (`#f4f6f5`), and PNG/SVG icons (`public/icons/icon-192.png`, `icon-512.png`, `icon.svg`)
- Service Worker (`public/sw.js`) + build-time `precache-manifest.json` plugin in `vite.config.js`: caches app shell & static `/assets/*`, handles offline navigation fallback to `/index.html`, cleans up outdated caches via `CACHE_VERSION`, and never caches patient/household data in Cache Storage
- Safe SW registration (`src/pwa/registerSW.js`) in production builds
- Install prompt experience (`src/components/InstallAppButton.jsx`) in `AppLayout`: detects standalone mode, handles `beforeinstallprompt` & `appinstalled`, and remembers dismissal in `localStorage`
- Enhanced `ConnectionStatus` (`src/components/ConnectionStatus.jsx`) with `role="status"` and connectivity tooltip

## Files
- Config: `package.json`, `vite.config.js`, `tailwind.config.js`, `postcss.config.js`, `index.html`, `.gitignore`
- `public/`: `manifest.webmanifest`, `sw.js`, `icons/icon-192.png`, `icons/icon-512.png`, `icons/icon.svg`
- `src/main.jsx`, `src/App.jsx`, `src/index.css`
- `src/pwa/registerSW.js`
- `src/context/AuthContext.jsx`, `src/data/sampleData.js` (synthetic)
- `src/db/index.js` (IndexedDB helpers), `src/db/households.js`, `src/db/patients.js`, `src/db/visits.js`, `src/db/followups.js`
- `src/components/`: StatCard, Sidebar, ConnectionStatus, InstallAppButton, Modal, HouseholdForm, PatientForm, VisitForm, FollowUpForm
- `src/layouts/AppLayout.jsx`
- `src/pages/`: Login, AshaDashboard, SupervisorDashboard, Households, Patients, Visits, FollowUps, Placeholder

## Dependencies
react, react-dom, react-router-dom, lucide-react; dev: vite, @vitejs/plugin-react, tailwindcss@3, postcss, autoprefixer

## Architecture
SPA. UI components call data-access modules in `src/db/`, which use the IndexedDB helpers. Pages never touch IndexedDB directly. New stores: add to `onupgradeneeded` in `src/db/index.js` and bump `DB_VERSION`. Supabase will later be added as a sync layer reading `pendingSync` records, without changing the page components.

## Pending features
Real offline sync (Supabase auth/backend), Workers and Reports pages, Settings.

## Known limitations
- Auth is a placeholder, not secure
- Offline data lives only in this browser; clearing site data deletes it
- Service Worker and PWA installation require HTTPS or `localhost` (and production build via `npm run build` + `npm run preview`)
- Not covered by automated tests; verified by build only (manual browser check by the developer)

## Commands
`npm install` · `npm run dev` · `npm run build` · `npm run preview`
(Windows PowerShell: if scripts are blocked, run `Set-ExecutionPolicy -Scope CurrentUser -ExecutionPolicy RemoteSigned` once.)

## Exact next task
Milestone 7: Supabase integration & offline synchronization (pending user direction).
