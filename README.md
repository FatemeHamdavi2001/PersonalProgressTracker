# Personal Progress Tracker

A personal development dashboard for logging daily activities, tracking goals, reviewing progress, and getting optional AI coaching. Built with React, TypeScript, Vite, Express, Firebase, and Gemini.

## Features

- Log daily activities with duration, description, category, and goal links
- Define goals with targets, deadlines, tiers, colors, and subtasks
- Track progress with weekly reports and charts
- Persian/Jalali calendar support and Tehran time utilities
- Firebase Authentication migration with legacy-account compatibility
- Local-first storage with Firestore synchronization
- Optional Gemini AI assistant
- Dark/light themes and Persian/English interface support

## Run Locally

### Prerequisites

- Node.js 18 or later
- A Firebase project with Email/Password Authentication enabled
- Firebase Web App configuration for cloud data sync

### Setup

1. Install dependencies:

   ```bash
   npm install
   ```

2. Copy the environment template:

   ```bash
   cp .env.example .env
   ```

3. Fill in the `VITE_FIREBASE_*` values in `.env`.

4. Start the local app:

   ```bash
   npm run dev
   ```

   The local server serves both the Vite application and the `/api` endpoints.

### Optional Gemini setup

Gemini is optional during UI and feature development. If `GEMINI_API_KEY` is empty, the application remains usable and the AI assistant returns a clear unavailable message.

For a local AI-enabled run, add this server-only variable to `.env`:

```env
GEMINI_API_KEY="your-server-side-key"
```

Never use the `VITE_` prefix for this key because Vite exposes prefixed variables to the browser.

### Quality checks

```bash
npm run lint
npm run build
```

## Deployment

Deployment is intentionally kept separate from development. Once the feature work is complete, the project will be configured for the selected Vercel setup, including serverless API routing, Firebase environment variables, Gemini secrets, and production Firestore Rules.

## Live Demo

The previous live demo was hosted at:

[https://fatemehamdavi2001.github.io/Personal-Progress-Tracker/](https://fatemehamdavi2001.github.io/Personal-Progress-Tracker/)
