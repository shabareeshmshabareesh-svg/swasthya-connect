# Swasthya Connect

Offline-first digital assistant for frontline health workers (ASHA workers, ANMs, Community Health Officers, Health Supervisors). Hackathon project.

## Stack
React 18 · Vite · JavaScript · Tailwind CSS 3 · React Router · Lucide React.
Planned: IndexedDB, Service Worker (PWA), Supabase (auth + PostgreSQL).

## Setup
Requires Node.js 18+.

```bash
npm install
npm run dev       # http://localhost:5173
npm run build     # production build into dist/
npm run preview   # serve the production build
```

## Demo login
Auth is a temporary local session (see `src/context/AuthContext.jsx`). Any email and password works.
Pick **Health Supervisor** for the supervisor dashboard; every other role opens the ASHA dashboard.

## Structure
```
public/
  icons/       icon-192.png, icon-512.png, icon.svg
  manifest.webmanifest
  sw.js        Service Worker (app shell caching only)
src/
  components/  StatCard, Sidebar, ConnectionStatus, InstallAppButton, Modal, HouseholdForm, PatientForm, VisitForm, FollowUpForm
  context/     AuthContext (temporary local session)
  data/        sampleData.js (synthetic data only)
  db/          IndexedDB helpers + data access (households, patients, visits, followups)
  layouts/     AppLayout (sidebar + top bar)
  pages/       Login, AshaDashboard, SupervisorDashboard, Households, Patients, Visits, FollowUps, Placeholder
  pwa/         registerSW.js (safe Service Worker registration)
```

See `PROJECT_PROGRESS.md` for status and the next task.

## Offline data & PWA
- **Local data**: Households, patients, visits, and follow-ups are stored in the browser's IndexedDB and work with no internet. Data stays on the device until cloud sync is built.
- **PWA & Service Worker**: `public/sw.js` caches the application shell (`index.html`, manifest, icons, and Vite-built `/assets/*` via `precache-manifest.json`) with safe cache versioning (`swasthya-connect-shell-v1`). Patient/household/visit/follow-up data is **never** cached in Cache Storage.
- **Installation**: When served over **HTTPS** or **`localhost`** (`npm run build` + `npm run preview`), supported browsers show an **Install App** button in the top bar (or browser address bar). Dismissing the prompt hides it so it does not nag repeatedly.
- **HTTPS / localhost note**: Service Workers and PWA installation require a secure context (**HTTPS** or **`http://localhost`**). Plain HTTP on a LAN IP will not register the Service Worker.

## Testing PWA & Offline Mode
1. Run `npm run build` and then `npm run preview` (serves on `http://localhost:4173`).
2. Open the app online once so the Service Worker registers and caches the app shell.
3. In browser DevTools → **Application** → **Service Workers**, check **Offline** (or disable network).
4. Reload the page and verify the app shell loads, and that Households, Patients, Visits, and Follow-ups can be viewed, created, and edited offline in IndexedDB.
5. Uncheck **Offline** and confirm local data remains intact.

## Windows note
If PowerShell blocks `npm`, run once: `Set-ExecutionPolicy -Scope CurrentUser -ExecutionPolicy RemoteSigned`. Use separate commands instead of `&&` in older PowerShell.
