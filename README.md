# Personal Progress Tracker

![Status](https://img.shields.io/badge/status-:construction:%20In%20Development-orange?style=for-the-badge)

A personal development dashboard for logging daily activities, tracking goals, reviewing progress, and getting optional AI coaching. The app itself is titled **You Can Do it** and is built with React, TypeScript, Vite, Express, Firebase, and Gemini.

> 🚧 **In Development.** The app runs and is usable, but features, data model, and deployment are still being shaped. Expect incomplete flows and breaking changes.

[![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=white)](https://react.dev)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.8-3178C6?logo=typescript&logoColor=white)](https://www.typescriptlang.org)
[![Vite](https://img.shields.io/badge/Vite-6-646CFF?logo=vite&logoColor=white)](https://vite.dev)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-4-06B6D4?logo=tailwindcss&logoColor=white)](https://tailwindcss.com)
[![Firebase](https://img.shields.io/badge/Firebase-Auth_%26_Firestore-FFCA28?logo=firebase&logoColor=black)](https://firebase.google.com)
[![Express](https://img.shields.io/badge/Express-4-000000?logo=express&logoColor=white)](https://expressjs.com)
[![Gemini API](https://img.shields.io/badge/Gemini_API-@google/genai-8E75B2?logo=googlegemini&logoColor=white)](https://ai.google.dev)

## Live Demo

Production preview: [personal-progress-tracker-nu.vercel.app](https://personal-progress-tracker-nu.vercel.app/)

The legacy GitHub Pages URL (`fatemehamdavi2001.github.io/PersonalProgressTracker`) currently serves the unbuilt `index.html` from the repository root, so it opens blank. Fixing that deployment is on the roadmap.

## Features

- Log daily activities with duration, description, category, and goal links
- Define goals with hours or days targets, deadlines, tiers (daily, monthly, yearly), colors, categories, and subtasks
- Track progress with weekly and monthly reports, charts, and a printable monthly PDF report
- GitHub-style consistency heatmap with daily intensity levels, hover/tap day details, and streak tracking (current streak, best streak, active days)
- XP and level system with animated level progress and bilingual achievement badges (First Step, 3-Day Spark, 7-Day Streak, 30-Day Habit, Deep Focus, Goal Finisher, Consistent Builder)
- Pomodoro timer that logs the finished session as an activity
- Daily checklist widget
- Persian (Jalali) calendar widgets and date picker, plus a Tehran clock
- Firebase Authentication (username + password and Google sign in) with one-time migration of legacy accounts
- Firestore sync with a local storage cache, so data survives offline reloads
- Optional Gemini AI assistant, protected by Firebase ID token verification on the server
- Admin panel with user management, audit log export to Excel, and Gemini key configuration
- Dark and light themes, Persian (RTL) and English interface

## Project Structure

```text
PersonalProgressTracker/
├── src/
│   ├── App.tsx                 # Main dashboard and routing between views
│   ├── main.tsx                # React entry point
│   ├── index.css               # Tailwind CSS and global styles
│   ├── components/             # Widgets and modals (reports, calendar, Pomodoro, AI chat, admin panel, ...)
│   ├── hooks/                  # useAuth, useUserData, useGoals, useActivities, useCategories, useAiChat
│   ├── services/               # userService (Auth + Firestore) and unit tests
│   ├── lib/firebase.ts         # Firebase app, Auth, and Firestore initialization
│   ├── types/                  # Shared TypeScript types (tracker, user, theme)
│   └── utils/                  # Jalali date helpers, Excel export, translations, motivation texts, gamification (heatmap, streaks, XP, badges)
├── server.ts                   # Express API (/api/chat, /api/admin/config) and static serving of dist/
├── firestore.rules             # Firestore Security Rules
├── firebase-blueprint.json     # Firestore data model description
├── docs/                       # Setup checklists and test notes (Persian)
├── .env.example                # Environment variable template
├── index.html                  # Vite HTML entry (RTL, dark by default)
├── metadata.json               # App metadata
├── vite.config.ts              # Vite + React + Tailwind configuration
└── tsconfig.json               # TypeScript configuration
```

## Getting Started

### Prerequisites

- Node.js 18 or later and npm
- A Firebase project with Email/Password and Google Authentication enabled
- Firebase Web App configuration for Auth and Firestore sync
- Optional: a Gemini API key for the AI assistant

### Setup

1. Install dependencies:

   ```bash
   npm install
   ```

2. Copy the environment template and fill it in:

   ```bash
   cp .env.example .env
   ```

3. Set the `VITE_FIREBASE_*` values in `.env` from your Firebase project settings.

4. Preview the built app locally:

   ```bash
   npm run build
   npm run preview
   ```

   Note: `npm run dev` runs `tsx server.ts`, starts the Express API, and attaches Vite middleware so the frontend and `/api/*` share one port (`http://localhost:3000` by default, or `PORT`). `npm start` serves the built `dist/` folder and the API on the same port. On Vercel the default export runs as a serverless function instead of calling `listen()`.

### Available Scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Starts Express with Vite middleware (frontend + API on one port, default 3000) |
| `npm run build` | Builds the Vite frontend and bundles `server.ts` to `dist/server.cjs` |
| `npm run start` | Starts `dist/server.cjs`, serving `dist/` and the API in production |
| `npm run preview` | Serves the built frontend with Vite preview |
| `npm run lint` | Type checks with `tsc --noEmit` |
| `npm run test` | Runs the Node test runner on `src/services/*.test.ts` and `src/utils/*.test.ts` |
| `npm run clean` | Removes `dist` and `server.js` |

### Environment Variables

All variables are listed in [`.env.example`](.env.example). Never commit a real `.env` file.

| Variable | Scope | Purpose |
| --- | --- | --- |
| `VITE_FIREBASE_API_KEY` | Client | Firebase Web App API key |
| `VITE_FIREBASE_AUTH_DOMAIN` | Client | Firebase Auth domain |
| `VITE_FIREBASE_PROJECT_ID` | Client | Firebase project ID |
| `VITE_FIREBASE_STORAGE_BUCKET` | Client | Firebase storage bucket |
| `VITE_FIREBASE_MESSAGING_SENDER_ID` | Client | Firebase messaging sender ID |
| `VITE_FIREBASE_APP_ID` | Client | Firebase app ID |
| `VITE_FIRESTORE_DATABASE_ID` | Client | Firestore database ID (defaults to `(default)`) |
| `GEMINI_API_KEY` | Server only | Gemini key for `/api/chat`; never prefix with `VITE_` |
| `ADMIN_SETUP_TOKEN` | Server only | Token required by `POST /api/admin/config` |
| `FIREBASE_CLIENT_EMAIL` | Server only | Admin SDK service account email for ID token verification |
| `FIREBASE_PRIVATE_KEY` | Server only | Admin SDK service account private key (newlines escaped as `\n`) |
| `APP_URL` | Server | Public base URL of the deployment |

Gemini is optional. If no key is configured, the rest of the app still works and the AI assistant returns a clear unavailable message. Without `FIREBASE_CLIENT_EMAIL` and `FIREBASE_PRIVATE_KEY`, `/api/chat` fails closed and rejects requests with 401.

## Database & Health Check

The browser client and the server API use the same Firestore database ID (`VITE_FIRESTORE_DATABASE_ID`, default `(default)`). Both sides read the same `VITE_FIREBASE_*` values, while the server uses `FIREBASE_CLIENT_EMAIL` and `FIREBASE_PRIVATE_KEY` (Firebase Admin SDK) to verify ID tokens for `/api/chat`.

A read-only health probe is available at `GET /api/health`. It returns only booleans and the database ID, never key values, emails, or tokens:

```json
{
  "ok": true,
  "firebaseClientConfigured": true,
  "firebaseAdminConfigured": true,
  "geminiConfigured": true,
  "databaseId": "(default)"
}
```

Required Vercel environment variable names (set values in the Vercel dashboard, never in the repository):

| Group | Variable names |
| --- | --- |
| Firebase client | `VITE_FIREBASE_API_KEY`, `VITE_FIREBASE_AUTH_DOMAIN`, `VITE_FIREBASE_PROJECT_ID`, `VITE_FIREBASE_STORAGE_BUCKET`, `VITE_FIREBASE_MESSAGING_SENDER_ID`, `VITE_FIREBASE_APP_ID` |
| Firestore database | `VITE_FIRESTORE_DATABASE_ID` (optional, defaults to `(default)`) |
| Firebase Admin | `FIREBASE_CLIENT_EMAIL`, `FIREBASE_PRIVATE_KEY` |
| Server secrets | `GEMINI_API_KEY`, `ADMIN_SETUP_TOKEN` |

If the three required Firebase client values are missing, the UI shows a setup notice instead of a blank screen and keeps data in the browser cache until the connection is configured.

## Security Notes

- No secrets are committed. `.env` files are ignored and only the empty `.env.example` is tracked.
- Firestore rules live in [`firestore.rules`](firestore.rules):
  - `users/{userId}` is readable only by its owner or an admin; listing users is admin only.
  - Client side profile creation is restricted to `role == 'user'` and `authUid == request.auth.uid`, so a user cannot self assign admin.
  - Owners cannot change their username, auth UID, or role on update.
  - `usernames/{username}` allows public point reads for the availability check, while listing stays admin only.
- `/api/chat` requires a valid Firebase ID token, validates message count and shape, allowlists Gemini model names, rate limits each user to 20 requests per minute, and keeps the Gemini key server side.
- `POST /api/admin/config` requires `ADMIN_SETUP_TOKEN` compared in constant time.

Known security and hygiene follow ups, tracked for later:

- Public `get` on `usernames/{username}` reveals whether a username exists and maps it to a UID. It is intentional for sign up but could move behind an API check if abuse appears.
- `firebase-blueprint.json` still lists the legacy plaintext `password` field from before the Firebase Auth migration. New accounts never store passwords, and the client strips the field, but the schema description should be cleaned up once legacy accounts finish migrating.
- The legacy login compatibility path compares a password stored on old documents; remove it after migration completes.

## Deployment

The app is currently deployed on Vercel. `server.ts` exports the Express app as the default export, so Vercel can run it as a serverless function while serving the built frontend from `dist/`. Note: the current Vercel project serves the built frontend as a static site and does not expose `server.ts` under `/api/*` yet; wiring the Express app as a Vercel function (or behind a rewrite) is still required for `GET /api/health` and `/api/chat` to respond on the deployed domain.

For server side Firebase Auth on Vercel, set `FIREBASE_CLIENT_EMAIL` and `FIREBASE_PRIVATE_KEY` in the project environment variables. See [`docs/vercel-firebase-admin-env.md`](docs/vercel-firebase-admin-env.md) for details.

## Roadmap / Work in Progress

- [x] Wire `npm run dev` so Vite middleware and the API run together locally
- [ ] Retire the legacy GitHub Pages deployment (currently blank) and point the repository homepage to the Vercel preview
- [ ] Complete end-to-end verification of Google sign in using [`docs/google-login-checklist.md`](docs/google-login-checklist.md)
- [ ] Deploy the latest `firestore.rules` to production and re-run the rules checks
- [ ] Remove the legacy password field and migration path after all accounts have moved to Firebase Auth
- [x] Add unit tests for gamification (heatmap, streaks, XP, levels, badges) alongside the auth error and API gate tests
- [ ] Polish the UI states and finish remaining responsive layout details

## Docs

- [`docs/google-login-checklist.md`](docs/google-login-checklist.md): manual Google sign in test checklist (Persian)
- [`docs/firestore-rules-test-results.md`](docs/firestore-rules-test-results.md): Firestore Rules test results (Persian)
- [`docs/vercel-firebase-admin-env.md`](docs/vercel-firebase-admin-env.md): server side Firebase Admin environment setup on Vercel (Persian)

---

پروژه هنوز در حال توسعه است و ممکن است بعضی بخش‌ها ناقص یا در حال تغییر باشند.
