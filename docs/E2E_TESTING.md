# End-to-End Testing Guide — Roam

This guide explains how to run and write **end-to-end (E2E)** tests for the entire Roam project: API, web app, and full user flows.

---

## 1. What we mean by E2E

| Layer | What is tested | Tools |
|-------|----------------|-------|
| **API E2E** | HTTP endpoints with real app + DB (no mocks). Auth bypass, real requests. | pytest + FastAPI `TestClient` |
| **Web E2E** | Browser: login → home → create plan → join page → RSVP. Real UI. | Playwright |
| **Full E2E** | API + Web together: start API + web app, Playwright drives browser against live stack. | Playwright + running servers |

---

## 2. Prerequisites

- **API:** Python 3.12, `pip install -r apps/api/requirements.txt` and dev deps (see below).
- **Database:** Postgres (local or CI). Set `DATABASE_URL` (e.g. `postgresql+asyncpg://roam:roam@localhost:5432/roam_test`).
- **Web E2E:** Node 18+, `cd apps/web && npm install` then `npx playwright install`.

---

## 3. API E2E Tests (pytest)

### 3.1 Setup

```bash
cd apps/api
pip install pytest httpx pytest-asyncio
# Or add to requirements-dev.txt and: pip install -r requirements-dev.txt
```

**Environment (local):**

```bash
export AUTH_ENABLED=false
export DATABASE_URL=postgresql+asyncpg://roam:roam@localhost:5432/roam_test
export ENVIRONMENT=test
# Optional: GROQ_API_KEY, GOOGLE_MAPS_API_KEY, etc. (can be dummy for most tests)
```

**Apply migrations:**

```bash
alembic upgrade head
```

### 3.2 Run API E2E

```bash
cd apps/api
pytest tests/ -v
# With coverage:
pytest tests/ -v --cov=app --cov-report=term-missing
# Single file:
pytest tests/test_join_e2e.py -v
```

### 3.3 What API E2E covers

- **Join flow:** `GET /join/{slug}` → returns plan + invitees; `POST /join/{slug}/rsvp` with `name`/`response` → updates or creates IdeaShare, returns `add_to_cal_link`.
- **Ideas:** Create idea (with dev user), list ideas, get by id, slug present.
- **Scheduling:** `POST /schedule` with `idea_id` → returns slots (manual availability or scoring).
- **Invites:** List invites for idea, create invite (by username), guest invite.
- **Notifications:** List, mark read; include `idea_id` for navigation.
- **Profile:** `GET /users/me`, `GET /users/me/stats`.

Tests use the **same FastAPI app** and **real database** (no mocked DB). Auth is disabled so the dev stub user is used.

---

## 4. Web E2E Tests (Playwright)

### 4.1 Setup

```bash
cd apps/web
npm install -D @playwright/test
npx playwright install
```

### 4.2 Run Web E2E

**Option A — Against already-running API + web**

1. Start API: `cd apps/api && uvicorn app.main:app --reload --port 8080` (with `AUTH_ENABLED=false`).
2. Start web: `cd apps/web && npm run dev` (port 5173).
3. Run Playwright:

```bash
cd apps/web
npx playwright test
# With UI:
npx playwright test --ui
# Headed (see browser):
npx playwright test --headed
```

**Option B — Playwright starts web (API still must be running)**

Set in `playwright.config.ts`:

- `webServer`: run `npm run dev` and wait for port 5173.
- Tests assume API at `http://localhost:8080`.

### 4.3 What Web E2E covers

- **Join page:** Open `/join/{slug}`, see title/organizer/invitees, enter name, click “I’m in” → success + add to calendar link.
- **App flow:** Open `/login` → “Skip auth” → onboard (name, username) → Home → see plans (or empty state) → open a plan → navigate to schedule/share.
- **Profile:** Open profile → see stats and past plans.

Use `page.goto('/join/...')` and `VITE_API_BASE_URL=http://localhost:8080` so the SPA talks to your local API.

---

## 5. Full E2E (API + Web together)

1. **Start Postgres** (if not already): e.g. Docker or local.
2. **Apply migrations:** `cd apps/api && alembic upgrade head`.
3. **Start API:** `AUTH_ENABLED=false DATABASE_URL=... uvicorn app.main:app --port 8080`.
4. **Start web:** `cd apps/web && npm run dev`.
5. **Run API pytest:** `cd apps/api && pytest tests/ -v`.
6. **Run Playwright:** `cd apps/web && npx playwright test`.

For CI, you can add a job that starts API + web in the background, then runs API tests then Playwright (see below).

---

## 6. Key user flows to test (checklist)

| Flow | API E2E | Web E2E |
|------|---------|---------|
| Create plan (idea) | ✅ POST /ideas, slug returned | ✅ Login → Home → New Plan (if implemented) |
| Join page load | ✅ GET /join/{slug}, invitees, task_for_viewer | ✅ Open /join/{slug}, see title, who’s in |
| RSVP (guest) | ✅ POST rsvp with name → IdeaShare updated | ✅ Enter name, “I’m in” → success + cal link |
| RSVP (with token) | ✅ GET with ?token= → task_for_viewer | Optional: open link with token |
| List ideas (home) | ✅ GET /ideas, filter active | ✅ Home shows cards |
| Schedule slots | ✅ POST /schedule → slots | ✅ Plan → Schedule → see slots |
| Manual availability | ✅ POST /ideas/{id}/availability | Optional: submit slots then find slots |
| Invitees with @handle | ✅ GET /ideas/{id}/invites, guest_display_name | ✅ Detail shows @username / guest name |
| Notifications | ✅ GET /notifications, idea_id | ✅ Inbox → tap → navigate to plan |
| Profile stats | ✅ GET /users/me/stats | ✅ Profile shows counts |
| Done plans on profile | ✅ GET /ideas?status=done | ✅ Profile “Past plans” |

---

## 7. CI (GitHub Actions)

- **API:** Already runs `pytest -v` in `api.yml` with Postgres service and `AUTH_ENABLED=false`.
- **Web E2E:** Add a job (e.g. in `web.yml` or new `e2e.yml`) that:
  1. Starts Postgres (if not shared with API job).
  2. Starts API (background) with test DB.
  3. Runs `pytest tests/` in apps/api.
  4. Starts web app (background), then `npx playwright install --with-deps` and `npx playwright test`.
  5. Optionally uploads Playwright report/artifacts on failure.

---

## 8. Troubleshooting

- **401 on API requests:** Ensure `AUTH_ENABLED=false` (and no Bearer token required for dev stub).
- **Join page 404:** Create an idea first (via API or app) to get a slug; use that slug in `GET /join/{slug}` and in Playwright.
- **DB schema:** Run `alembic upgrade head` before API E2E. If you use a fresh DB, run migrations once per test run or in CI.
- **Playwright timeouts:** Increase `timeout` in config or in test; ensure API and web are up and `VITE_API_BASE_URL` points to the running API.

---

## 9. File layout

```
roam-mvp/
├── docs/
│   └── E2E_TESTING.md          # This guide
├── apps/
│   ├── api/
│   │   ├── tests/
│   │   │   ├── conftest.py      # TestClient, test fixtures
│   │   │   ├── test_join_e2e.py
│   │   │   ├── test_ideas_e2e.py
│   │   │   └── test_scheduling_e2e.py
│   │   └── requirements.txt     # add pytest, httpx
│   └── web/
│       ├── e2e/
│       │   ├── join.spec.ts
│       │   └── app-flow.spec.ts
│       └── playwright.config.ts
└── .github/workflows/
    └── api.yml                  # already runs pytest
```
