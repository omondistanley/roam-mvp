# 🌍 Roam

> Social planning, zero friction. Describe a plan in plain English → AI enriches it → schedule with friends → they RSVP from a web link, no app required.

---

## Table of Contents

1. [Architecture Overview](#1-architecture-overview)
2. [Repository Structure](#2-repository-structure)
3. [Stack](#3-stack)
4. [End-to-End Workflow](#4-end-to-end-workflow)
5. [Data Model](#5-data-model)
6. [AI Pipeline](#6-ai-pipeline)
7. [Auth System](#7-auth-system)
8. [Environment Variables](#8-environment-variables)
9. [Local Development Setup](#9-local-development-setup)
10. [Testing Guide](#10-testing-guide)
11. [Deployment](#11-deployment)
12. [iOS Native Modules](#12-ios-native-modules)
13. [CI/CD](#13-cicd)

---

## 1. Architecture Overview

```
┌─────────────────────────────────────────────────────────────────┐
│                        Mobile App (Expo RN)                     │
│  useAuth → useIdeas → useIngest → useNotifications              │
│  Screens: Home · Plans · Inbox · Profile · Ideas · Map          │
└────────────────────┬────────────────────────────────────────────┘
                     │ HTTPS (Bearer Firebase ID token)
                     ▼
┌─────────────────────────────────────────────────────────────────┐
│                    FastAPI  :8080                                │
│  AuthMiddleware → routes → services                             │
│                                                                 │
│  POST /ideas ──► groq_parse ──► groq_classify ──► google_places │
│  POST /ingest/reel ──► yt-dlp ──► groq_vision ──► groq_classify │
│  GET  /join/:slug  (public — no auth)                           │
└──────┬─────────────────────────────────────────────────────────┘
       │ asyncpg
       ▼
┌──────────────────────┐    ┌──────────────────────────────────────┐
│  Supabase Postgres   │    │  External Services                   │
│  8 tables, Alembic   │    │  • Groq  (LLM)                       │
│  migrations          │    │  • Google Maps / Places / Calendar   │
└──────────────────────┘    │  • Firebase Auth                     │
                            │  • Resend  (transactional email)     │
                            │  • Expo Push  (push notifications)   │
                            └──────────────────────────────────────┘

┌─────────────────────────────────────────────────────────────────┐
│  Web Invite Page  (Cloudflare Pages)                            │
│  /join/:slug  →  GET /join/:slug  →  POST /join/:slug/rsvp      │
└─────────────────────────────────────────────────────────────────┘
```

---

## 2. Repository Structure

```
roam-mvp/
├── package.json                    # Yarn workspaces root
├── turbo.json                      # Turborepo pipeline
├── .env.example                    # All env vars documented
│
├── apps/
│   ├── api/                        # FastAPI backend
│   │   ├── Dockerfile
│   │   ├── requirements.txt
│   │   ├── alembic.ini
│   │   ├── alembic/versions/
│   │   │   └── 001_initial_schema.py
│   │   └── app/
│   │       ├── main.py             # FastAPI app + lifespan guard
│   │       ├── config.py           # Settings (pydantic-settings)
│   │       ├── database.py         # Async SQLAlchemy engine
│   │       ├── middleware/auth.py  # Firebase verify + dev bypass
│   │       ├── models/             # SQLAlchemy ORM models
│   │       ├── schemas/            # Pydantic v2 request/response
│   │       ├── services/           # Business logic
│   │       │   ├── groq_parse.py   # Stage 1 AI parse
│   │       │   ├── groq_classify.py# Stage 2 AI classify
│   │       │   ├── groq_command.py # NLP command bar
│   │       │   ├── groq_vision.py  # Reel thumbnail analysis
│   │       │   ├── google_places.py
│   │       │   ├── scheduling.py   # FreeBusy slot scoring
│   │       │   ├── reel_ingest.py  # yt-dlp pipeline
│   │       │   ├── expo_push.py
│   │       │   └── resend_email.py
│   │       └── routes/             # HTTP handlers
│   │           ├── ideas.py        # Core CRUD + AI pipeline
│   │           ├── users.py
│   │           ├── buckets.py
│   │           ├── invites.py
│   │           ├── scheduling.py
│   │           ├── ingest.py
│   │           ├── notifications.py
│   │           └── join.py         # Public RSVP (no auth)
│   │
│   ├── mobile/                     # Expo React Native
│   │   ├── app.json
│   │   ├── app/
│   │   │   ├── _layout.tsx         # Root layout + auth guard
│   │   │   ├── (auth)/             # login.tsx · onboard.tsx
│   │   │   ├── (tabs)/             # index · plans · inbox · profile
│   │   │   ├── ideas/
│   │   │   │   ├── new.tsx
│   │   │   │   └── [id]/           # index · schedule · share
│   │   │   ├── ingest.tsx
│   │   │   └── map.tsx
│   │   └── src/
│   │       ├── config.ts
│   │       ├── store/authStore.ts  # Zustand
│   │       ├── api/                # client + 7 API modules
│   │       ├── hooks/              # useAuth · useIdeas · useNotifications · useIngest
│   │       └── components/         # 7 reusable components
│   │
│   └── web/                        # Web invite page
│       ├── src/
│       │   ├── api/join.ts
│       │   ├── components/         # InviteCard · TaskCard · RSVPButtons
│       │   └── pages/join/[slug].tsx
│       ├── tailwind.config.js
│       └── wrangler.toml
│
├── packages/
│   ├── types/src/                  # Shared TS interfaces
│   │   ├── user.ts · idea.ts · notification.ts · schedule.ts
│   │   └── index.ts
│   └── utils/src/                  # Shared helpers
│       ├── slugGenerator.ts
│       ├── dateUtils.ts
│       └── tagNormaliser.ts
│
├── ios/                            # Swift native modules
│   ├── RoamKeychain/               # Keychain token storage
│   ├── RoamAppleAuth/              # Apple Sign-In
│   ├── RoamWidget/                 # WidgetKit home screen widget
│   └── RoamShareExtension/         # Share-sheet → POST /ingest/reel
│
└── .github/workflows/
    ├── api.yml                     # pytest → Docker → Cloud Run
    ├── mobile.yml                  # EAS Build
    └── web.yml                     # Vite build → Cloudflare Pages
```

---

## 3. Stack

| Layer | Technology |
|---|---|
| Mobile | React Native (Expo SDK 51), Expo Router v3, TypeScript |
| State | Zustand (`authStore`) |
| Web | React 18, Tailwind CSS v3, Vite 5, Cloudflare Pages |
| Backend | FastAPI (Python 3.12), SQLAlchemy 2 (async), Pydantic v2 |
| Migrations | Alembic |
| Database | Supabase Postgres (RLS disabled — API-only access) |
| Realtime | Supabase Realtime (reel ingest progress) |
| Auth | Firebase Auth — Google OAuth, Phone OTP, Apple Sign-In |
| AI — Parse | Groq `llama-3.3-70b-versatile` (temp 0.1) |
| AI — Classify | Groq `llama-3.3-70b-versatile` (temp 0.0) |
| AI — Vision | Groq `llama-4-scout-17b-16e-instruct` |
| Reel ingest | yt-dlp (async subprocess) |
| Email | Resend |
| Push | Expo Push Notifications (httpx POST) |
| Maps | Google Maps SDK, Google Places Text Search |
| Calendar | Google Calendar FreeBusy API |
| iOS Native | Swift — Keychain, AuthenticationServices, WidgetKit |
| CI/CD | GitHub Actions, EAS Build, Cloud Run, Cloudflare Pages |

---

## 4. End-to-End Workflow

### 4.1 User Creates a Plan

```
User types:  "Ramen with @sam and @alex this Saturday, I'll book,
              Sam brings drinks"
       │
       ▼ POST /ideas { raw_text: "..." }
       │
       ├── Stage 1: groq_parse  (llama-3.3-70b, temp=0.1)
       │   Returns ParsedIdea:
       │     refined_title      = "Ramen Run"
       │     category           = "food"
       │     invitees           = ["@sam", "@alex"]
       │     task_assignments   = [{ user: "owner", task: "book the place" },
       │                           { user: "@sam",  task: "bring drinks" }]
       │     specific_datetime  = "this Saturday"
       │     search_query       = "ramen restaurant"
       │
       ├── Stage 2: groq_classify  (llama-3.3-70b, temp=0.0)
       │   Returns MLExtraction:
       │     activity_type = "dining"
       │     effort_level  = "low"
       │     suggested_tags = ["food", "ramen", "casual"]
       │
       ├── google_places(search_query) → lat/lng/place_id
       │
       ├── INSERT ideas (slug = "ramen-run-mar14-k9x2")
       ├── INSERT ml_extractions
       ├── INSERT idea_shares (organizer row for creator)
       │
       └── Response: full Idea + ai_data merged
```

If Groq fails at any point, the idea is saved with `ai_enriched=false` — the app keeps working.

---

### 4.2 Inviting Friends

```
POST /ideas/:id/invites { invitees: [{ username: "@sam" }] }
       │
       ├── Lookup user by username
       ├── INSERT idea_shares (role="viewer", rsvp_status="pending")
       ├── Send push notification to invitee (if expo_push_token set)
       ├── Send invite email via Resend
       └── Return updated IdeaShare[]
```

The invite email contains a link: `https://join.roam.app/join/{slug}`

---

### 4.3 Web RSVP (no app needed)

```
GET  /join/{slug}      →  JoinPageOut (title, organizer, attendees, task_for_viewer)
POST /join/{slug}/rsvp →  RSVPResponse (success, message, add_to_cal_link)
       │
       ├── Updates idea_shares.rsvp_status for the matching invitee
       ├── Sends push to organizer ("Sam is in!")
       └── Returns Google Calendar deep link if plan has a datetime
```

The web page is a static SPA deployed to Cloudflare Pages. It requires no auth from the RSVP respondent — their phone/name are optionally collected in the POST body.

---

### 4.4 Scheduling

```
GET /ideas/:id/schedule/slots
       │
       ├── Scan next 7 days × 30-min steps × 7AM–11PM
       ├── Google Calendar FreeBusy for all accepted attendees
       └── Score each slot:
             base         +50
             weekend      +30
             recency      -3 per day out
             sweet-spot   +5  (11AM–2PM or 6PM–9PM)
             all free     +20
             venue open   +10
           → Return top 5 { datetime, score, icon, note }

POST /ideas/:id/schedule/confirm { datetime }
       │
       ├── Creates Google Calendar event for organizer
       └── Returns { calendar_event_id }
```

---

### 4.5 Reel Ingest

```
POST /ingest/reel { reel_url: "https://tiktok.com/..." }
       │
       └── Returns IngestJob immediately (status="queued")
           Background task runs:
             1. yt-dlp  → caption, hashtags, thumbnail URL, transcript
             2. groq_vision (llama-4-scout-17b) → activity_hint, location_hint
             3. groq_classify (seeded with vision output) → MLExtraction
             4. google_places(location_hint) → lat/lng
             5. INSERT ideas + ml_extractions
             6. UPDATE reel_ingest_jobs status="done"
             7. expo_push → "Your reel was turned into a plan! 🎬"

Mobile polls GET /ingest/jobs/:id every 3s (useIngest hook).
Supabase Realtime also broadcasts row updates for live progress.
```

---

### 4.6 Natural Language Commands

```
POST /ideas/:id/command { text: "remove @sam" }
       │
       ├── groq_command seeded with current plan state
       └── Returns action JSON, e.g.:
             { action: "remove_person", username: "@sam" }
             { action: "update_time", datetime: "2024-03-16T19:00:00" }
             { action: "cancel_plan" }
             { action: "show_ai_data" }
```

The `CommandBar` component in mobile submits free-text and the API mutates the plan accordingly.

---

## 5. Data Model

```
users
  id · firebase_uid · username · email · display_name
  photo_url · expo_push_token · is_onboarded · city · created_at

buckets
  id · owner_id → users · name · emoji · sort_order · created_at

ideas
  id · owner_id → users · title · notes
  location_name · lat · lng · place_id
  tags text[] · plan_type (solo|friends|date)
  estimated_minutes · suggested_times jsonb · invitees jsonb
  calendar_event_id · bucket_id → buckets
  status (saved|planned|done|cancelled) · rating · reel_url
  slug UNIQUE · ai_enriched bool · created_at

idea_shares                           ← join table: who's on a plan
  id · idea_id → ideas · user_id → users
  role (organizer|collaborator|viewer)
  rsvp_status (pending|accepted|declined|unknown)
  task text · created_at
  UNIQUE(idea_id, user_id)

ml_extractions                        ← AI output, 1:1 with ideas
  id · idea_id → ideas
  activity_type · effort_level · context
  constraints jsonb · location_suggestion jsonb
  suggested_tags text[] · confidence jsonb
  raw_model_output jsonb · model_name · created_at

reel_ingest_jobs
  id · owner_id → users · platform (tiktok|instagram)
  reel_url · raw_payload jsonb
  status (queued|processing|done|failed) · error
  idea_id → ideas nullable · created_at

notifications
  id · user_id → users · type · idea_id → ideas nullable
  text · read bool · created_at

otp_tokens                            ← phone OTP, TTL-enforced
  id · phone UNIQUE · token · expires_at
```

---

## 6. AI Pipeline

### Models used

| Stage | Model | Temp | Purpose |
|---|---|---|---|
| Parse | `llama-3.3-70b-versatile` | 0.1 | Extract structured plan from free text |
| Classify | `llama-3.3-70b-versatile` | 0.0 | Enrich with activity type, effort, tags |
| Command | `llama-3.3-70b-versatile` | 0.1 | NLP → action JSON |
| Vision | `llama-4-scout-17b-16e-instruct` | 0.2 | Reel thumbnail → activity/location hint |

### Graceful degradation

Every Groq call is wrapped in `try/except`. If any stage fails:
- The idea is saved with `ai_enriched=false`
- A background retry job is queued every 15 minutes
- The user sees their plan immediately — the AI enrichment appears when it's ready

---

## 7. Auth System

### How it works

```
Mobile                         API
  │                             │
  │── Firebase ID token ────────►│
  │                             │ middleware/auth.py
  │                             │   verify_id_token(token)
  │                             │   upsert users row (first seen)
  │                             │   request.state.user = {...}
  │                             │
  │◄──────────── response ──────│
```

### Dev bypass

Set `AUTH_ENABLED=false` (API) and `EXPO_PUBLIC_AUTH_ENABLED=false` (mobile).

- **API**: All requests receive a stub user `{ id: "dev-user-001", ... }`. Firebase is never called.
- **Mobile**: `useAuth` returns `DEV_STUB_SESSION` immediately. A "Skip Auth (dev)" button appears on the login screen.
- **Startup guard**: If `AUTH_ENABLED=false` and `ENVIRONMENT=production`, the API refuses to start with a `RuntimeError`. This prevents accidental production bypass.

### Token storage (iOS)

Firebase ID tokens are stored in the iOS Keychain via the `RoamKeychain` Swift native module — not in `AsyncStorage`. On Android, `expo-secure-store` is used.

### 401 retry

The API client (`src/api/client.ts`) catches 401 responses, forces a Firebase token refresh (`getIdToken(true)`), and retries the request once. Concurrent retries are deduplicated with a shared promise.

---

## 8. Environment Variables

### `apps/api/.env`

```bash
# Database
DATABASE_URL=postgresql+asyncpg://user:pass@host:5432/roam
SUPABASE_URL=https://xxx.supabase.co
SUPABASE_SERVICE_ROLE_KEY=eyJ...

# Firebase Auth
FIREBASE_PROJECT_ID=roam-prod
FIREBASE_PRIVATE_KEY="-----BEGIN PRIVATE KEY-----\n..."
FIREBASE_CLIENT_EMAIL=firebase-adminsdk@roam-prod.iam.gserviceaccount.com

# AI
GROQ_API_KEY=gsk_...

# Google
GOOGLE_MAPS_API_KEY=AIza...
GOOGLE_CLIENT_ID=...
GOOGLE_CLIENT_SECRET=...

# Email
RESEND_API_KEY=re_...
RESEND_FROM_EMAIL=invites@roam.app

# Feature flags
AUTH_ENABLED=true           # Set false for local dev only
ENVIRONMENT=development     # development | production
```

### `apps/mobile/.env`

```bash
EXPO_PUBLIC_API_BASE_URL=http://localhost:8080
EXPO_PUBLIC_SUPABASE_URL=https://xxx.supabase.co
EXPO_PUBLIC_GOOGLE_MAPS_API_KEY=AIza...
EXPO_PUBLIC_FIREBASE_CONFIG={"apiKey":"...","authDomain":"...","projectId":"..."}
EXPO_PUBLIC_AUTH_ENABLED=true   # Set false for local dev only
```

---

## 9. Local Development Setup

### Prerequisites

- Node 20+ with Yarn
- Python 3.12
- A running Postgres instance (or Supabase local)
- Expo Go or a simulator/emulator

### 1. Clone and install

```bash
git clone https://github.com/your-org/roam-mvp
cd roam-mvp
yarn install
```

### 2. Set up the API

```bash
cd apps/api
cp .env.example .env

# Edit .env — set DATABASE_URL to your local Postgres, AUTH_ENABLED=false

pip install -r requirements.txt
alembic upgrade head        # Creates all 8 tables

# Start the server
uvicorn app.main:app --reload --port 8080
# → http://localhost:8080/docs  (Swagger UI)
```

### 3. Set up the mobile app

```bash
cd apps/mobile
cp .env.example .env

# Edit .env — set EXPO_PUBLIC_API_BASE_URL=http://localhost:8080
#              set EXPO_PUBLIC_AUTH_ENABLED=false

npx expo start
# Press 'i' for iOS simulator, 'a' for Android emulator
```

### 4. Set up the web page

```bash
cd apps/web
cp .env.example .env    # or create with VITE_API_BASE_URL=http://localhost:8080

npm install
npm run dev
# → http://localhost:5173/join/test-slug
```

### 5. Workspace scripts (from root)

```bash
yarn dev:api      # FastAPI with --reload
yarn dev:mobile   # Expo start
yarn dev:web      # Vite dev server
yarn type-check   # TypeScript check all packages
yarn build        # Build all (Turborepo)
```

---

## 10. Testing Guide

### 10.1 API — Backend smoke tests

```bash
cd apps/api
AUTH_ENABLED=false uvicorn app.main:app --port 8080 &

# Health check
curl http://localhost:8080/health
# → {"status":"ok"}

# Interactive docs
open http://localhost:8080/docs
```

### 10.2 API — Idea creation pipeline

```bash
# Create a plan (AUTH_ENABLED=false — no token needed in dev)
curl -X POST http://localhost:8080/ideas \
  -H "Content-Type: application/json" \
  -d '{"raw_text": "Ramen with Sam this Saturday, I will book"}'

# Expected response (trimmed):
# {
#   "id": "...",
#   "title": "Ramen with Sam",
#   "ai_enriched": true,
#   "ai_data": { "activity_type": "dining", "suggested_tags": ["food","ramen"] },
#   "slug": "ramen-with-sam-mar14-xxxx",
#   "suggested_times": [...],
#   "invitees": [{ "username": "@sam" }]
# }
```

### 10.3 API — Web RSVP flow

```bash
# 1. Get the join page (public — no auth)
curl http://localhost:8080/join/{slug}
# → { "title": "Ramen with Sam", "organizer_username": "@dev", ... }

# 2. RSVP yes
curl -X POST http://localhost:8080/join/{slug}/rsvp \
  -H "Content-Type: application/json" \
  -d '{"response": "yes", "name": "Alex"}'
# → { "success": true, "message": "You're in!", "add_to_cal_link": "https://..." }
```

### 10.4 API — Reel ingest

```bash
# Submit a reel URL
curl -X POST http://localhost:8080/ingest/reel \
  -H "Content-Type: application/json" \
  -d '{"reel_url": "https://www.tiktok.com/@food/video/123"}'
# → { "id": "job-xxx", "status": "queued" }

# Poll until done
curl http://localhost:8080/ingest/jobs/job-xxx
# → { "status": "done", "idea_id": "..." }
```

### 10.5 API — E2E tests (pytest)

```bash
cd apps/api
export AUTH_ENABLED=false
export DATABASE_URL=postgresql+asyncpg://roam:roam@localhost:5432/roam_test  # or your test DB
alembic upgrade head
pip install -r requirements-dev.txt
pytest tests/ -v
```

> See **[docs/E2E_TESTING.md](docs/E2E_TESTING.md)** for full E2E guide (API + Web + flows).

### 10.6 Mobile — Dev bypass flow

1. Start the API with `AUTH_ENABLED=false` and `EXPO_PUBLIC_AUTH_ENABLED=false`
2. Launch the Expo app (`npx expo start`)
3. On the login screen, tap **"Skip Auth (dev)"**
4. You're logged in as `Dev User (@dev)` and land on the Home tab
5. Tap **"+ New Plan"** → type any text → tap **"✨ Create Plan"**
6. You should see the AI parse result card with extracted title, location, tags, invitees
7. Tap **"Open plan →"** to go to the plan detail screen

### 10.7 Mobile — Full feature checklist

| Feature | How to test |
|---|---|
| Create plan | Home → "+ New Plan" → describe plan in English |
| AI enrichment | Check result card for `ai_enriched: true`, extracted fields |
| Invite | Plan detail → "👥 Invite" → type `@dev` or any username |
| Schedule slots | Plan detail → "📅 Schedule" → see scored slots |
| Command bar | Plan detail → type "remove @dev" → verify mutation |
| Reel ingest | "🎬 From Reel" → paste any TikTok/Instagram URL → watch progress |
| Notifications | Inbox tab → notifications from invites/RSVPs |
| Map | Home → 🗺️ button → see ideas with locations pinned |
| Profile | Profile tab → edit display name → save |

### 10.8 Web invite page

```bash
# With API running, create a plan to get a slug, then:
open http://localhost:5173/join/{slug}
```

Expected flow:
1. Hero card renders: title, organizer, datetime, attendees
2. If the invitee has a task, the pink task card appears
3. Click **"✅ I'm in!"** → success screen with Google Calendar link
4. Click **"Can't make it"** → decline screen

### 10.8b Web E2E tests (Playwright)

```bash
# 1. Start API: cd apps/api && AUTH_ENABLED=false uvicorn app.main:app --port 8080
# 2. Install and run Playwright:
cd apps/web
npm install
npx playwright install
npm run test:e2e
```

### 10.9 Database inspection

```bash
# Connect to your local Postgres
psql $DATABASE_URL

-- Check tables were created
\dt

-- Inspect a plan
SELECT id, title, slug, ai_enriched, status FROM ideas LIMIT 5;

-- Check AI extractions
SELECT idea_id, activity_type, effort_level, suggested_tags FROM ml_extractions;

-- Check who's attending a plan
SELECT u.username, s.role, s.rsvp_status, s.task
FROM idea_shares s JOIN users u ON s.user_id = u.id
WHERE s.idea_id = '<idea_id>';
```

### 10.10 Alembic migrations

```bash
cd apps/api

# Apply all migrations
alembic upgrade head

# Roll back the last migration
alembic downgrade -1

# Roll back everything
alembic downgrade base

# Check current revision
alembic current

# Generate a new migration (after editing models)
alembic revision --autogenerate -m "add column foo"
```

---

## 11. Deployment

### API → Google Cloud Run

```bash
# Build and push Docker image
docker build -t gcr.io/YOUR_PROJECT/roam-api apps/api
docker push gcr.io/YOUR_PROJECT/roam-api

# Deploy
gcloud run deploy roam-api \
  --image gcr.io/YOUR_PROJECT/roam-api \
  --region us-central1 \
  --allow-unauthenticated \
  --set-env-vars ENVIRONMENT=production
```

Or just push to `main` — GitHub Actions handles it automatically.

**Required GCP Secrets Manager secrets:**

```
roam-db-url
roam-supabase-url
roam-supabase-key
roam-firebase-project
roam-firebase-key
roam-firebase-email
roam-groq-key
roam-google-maps-key
roam-resend-key
roam-resend-from
```

### Mobile → EAS Build

```bash
cd apps/mobile

# Preview build (internal testing)
eas build --platform all --profile preview

# Production build (App Store + Play Store)
eas build --platform all --profile production

# Submit to stores
eas submit --platform ios
eas submit --platform android
```

### Web → Cloudflare Pages

```bash
cd apps/web
npm run build           # outputs to dist/
wrangler pages deploy dist --project-name roam-web
```

---

## 12. iOS Native Modules

All Swift modules use React Native's `RCT_EXTERN_MODULE` bridge pattern.

| Module | Location | Purpose |
|---|---|---|
| `RoamKeychain` | `ios/RoamKeychain/` | Stores/retrieves Firebase ID token in iOS Keychain. Used instead of AsyncStorage for security. |
| `RoamAppleAuth` | `ios/RoamAppleAuth/` | Implements Apple Sign-In using `AuthenticationServices`. Handles SHA-256 nonce generation and identity token extraction. |
| `RoamWidget` | `ios/RoamWidget/` | WidgetKit small/medium widget showing the next upcoming plan. Reads from App Group `UserDefaults` (shared with main app). |
| `RoamShareExtension` | `ios/RoamShareExtension/` | Receives shared URLs (TikTok/Instagram) from iOS share sheet. Reads Keychain token and POSTs to `POST /ingest/reel` directly — no app launch needed. |

### Accessing from JS

```typescript
import { NativeModules } from 'react-native';

// Token storage
NativeModules.RoamKeychain.setToken(token);
const token = await NativeModules.RoamKeychain.getToken();
NativeModules.RoamKeychain.deleteToken();

// Apple Sign-In
const result = await NativeModules.RoamAppleAuth.signIn();
// result = { identityToken, nonce, email?, fullName? }
```

---

## 13. CI/CD

### `api.yml` — API pipeline

Triggers on push to `main` (or PRs) when `apps/api/**` changes.

```
push to main
    │
    ├── test job
    │     Spin up Postgres service container
    │     pip install -r requirements.txt
    │     pytest -v  (AUTH_ENABLED=false, in-memory DB)
    │
    └── build-and-deploy job  (only on main, after tests pass)
          docker build apps/api
          docker push gcr.io/PROJECT/roam-api:SHA
          gcloud run deploy  (injects secrets from GCP Secret Manager)
```

**Required GitHub Secrets:**
- `GCP_PROJECT_ID` — GCP project
- `GCP_SA_KEY` — Service account JSON with Cloud Run + GCR permissions

### `mobile.yml` — EAS Build

Triggers on push to `main` when `apps/mobile/**` or `packages/**` changes.
Also supports manual dispatch with selectable platform and profile.

```
push to main  (or workflow_dispatch)
    │
    └── yarn install (workspace root)
        eas build --platform all --profile preview --non-interactive
```

**Required GitHub Secrets:**
- `EXPO_TOKEN` — Expo access token

### `web.yml` — Web deploy

Triggers on push to `main` when `apps/web/**` or `packages/**` changes.

```
push to main
    │
    ├── yarn install
    ├── vite build  (VITE_API_BASE_URL injected from secrets)
    └── cloudflare/pages-action → roam-web project
```

**Required GitHub Secrets:**
- `CLOUDFLARE_API_TOKEN`
- `CLOUDFLARE_ACCOUNT_ID`
- `VITE_API_BASE_URL`

---

## Slug Format

Plan share links use a human-readable slug:

```
{plan-name-kebab}-{mon}{dd}-{4char-random}

Examples:
  ramen-run-mar14-k9x2
  rooftop-drinks-apr02-mx7q
  hike-in-the-peaks-jun21-b3nf
```

Generated in Python (ideas route) and TypeScript (`packages/utils/slugGenerator.ts`).

---

## Feature Flags

| Flag | Default | Effect |
|---|---|---|
| `AUTH_ENABLED` (API) | `true` | `false` → inject dev stub user, skip Firebase |
| `EXPO_PUBLIC_AUTH_ENABLED` (mobile) | `true` | `false` → show "Skip Auth" button, use stub session |

> **Important:** The API startup guard (`app/main.py` lifespan) raises a `RuntimeError` if `AUTH_ENABLED=false` and `ENVIRONMENT=production`. This prevents the bypass from ever reaching production.
