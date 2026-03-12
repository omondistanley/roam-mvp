# Wireframe vs Current Implementation Comparison

This document compares the **static wireframe** (and the wireframe-alignment plan) with the **current Roam web + API implementation** to identify alignment and remaining improvement areas.

---

## Summary Table

| Area | Wireframe / Plan | Current Implementation | Status |
|------|------------------|------------------------|--------|
| **Event cards → Manage** | Click any (non-past) event card to manage: edit, add/remove people, change time/location, cancel, delete | Click card → Idea detail with "Manage event" header; editable time, attending list (add/remove), reschedule, share link, plan status, cancel plan, delete plan | ✅ Aligned |
| **Idea detail** | Tabs: Manage \| AI data \| Notes; attending with @username/name + RSVP; status; rating; share link; command bar | Implemented; Cancel/Delete for non-past; cancelled badge; currentUser "(you)" | ✅ Aligned |
| **Login** | Google + Phone tabs; dev bypass when auth disabled | Google + Phone UI; dev bypass kept | ✅ Aligned |
| **Home** | Inbox link + unread; hero "tap to manage"; Drop a reel; command bar | Inbox + unread badge; "next up · tap to manage"; Drop a reel card; command bar | ✅ Aligned |
| **New plan** | Chat-style log; result with ai_data; Edit; "Say more or edit" | Chat-style messages; result with ai_data; Edit → idea detail; command input | ✅ Aligned |
| **Plans** | Upcoming / Past / Calendar / Map; "Tap to manage event" on cards | Tabs + calendar grid; "Tap to manage event" on non-past cards | ✅ Aligned |
| **Schedule** | Invitees chips; hybrid manual + FreeBusy | Friends/invitees section; backend hybrid FreeBusy + manual | ✅ Aligned |
| **Profile** | Pills (interests); friends; Connected (Calendar, Auth) | Interests pills (backend + frontend); friends from shares; Connected section | ✅ Aligned |
| **Join page** | Task prominence; post-RSVP CTA; Roam auto-add vs guest add-to-cal link | Task prominent; CTA; Roam auto-add when token; guest gets add_to_cal_link | ✅ Aligned |
| **Map** | List + Open in Maps (no visual map) | Kept as-is | ✅ Aligned |
| **Ingest** | Route + URL input + pipeline status + View idea | `/ingest` + IngestScreen + submit/poll + success/error | ✅ Aligned |
| **Share** | Invitees @username vs name; recent edits optional | Invitee display; recent edits if data available | ✅ Aligned |
| **Inbox** | Unread count in header | Unread in AppShell | ✅ Aligned |
| **Light/Dark** | Toggle; persist; data-theme | ThemeContext; toggle in header; light/dark palettes | ✅ Aligned |
| **Backend** | confirmed_datetime; interests; hybrid scheduler; calendar auto-add; delete idea; status cancelled | All present | ✅ Aligned |

---

## 1. Event Cards and Manage Event Flow

| Wireframe / Plan | Current | Notes |
|------------------|--------|--------|
| Click event card (new, planned, or under planning; not passed) → manage | Click card → `/ideas/:id` (Idea detail) | ✅ |
| Manage = edit, add/remove people, change times/locations, delete or cancel | Header "manage event"; editable time; attending list with add/remove; reschedule; share link; plan status; **Cancel plan** and **Delete plan** for non-past; delete only for past/cancelled | ✅ Implemented in this pass |
| Only allow manage for events that have not yet passed | `isPastIdea(idea)` used to show/hide Cancel and Delete; past/cancelled show only Delete | ✅ |

---

## 2. Idea Detail (Manage Event Screen)

| Wireframe / Plan | Current | Notes |
|------------------|--------|--------|
| Hero: title, editable time, chips (Reschedule, Share link, Invite page) | Same | ✅ |
| Tabs: Manage \| AI data \| Notes | Same | ✅ |
| Manage: attending list with @username or name, RSVP status, add person, role, remove | Same; `isYou(inv)` shows "(you)"; status dot (accepted/declined/pending) | ✅ |
| Plan status: Saved / Planned / Done | Same; **Cancelled** shown in badge when status is cancelled | ✅ |
| Cancel plan / Delete plan | **Cancel plan** → status cancelled; **Delete plan** → confirm then DELETE + redirect to /home | ✅ |
| Rating when Done | 1–5 stars, saved via update | ✅ |
| Share link box + copy | Same | ✅ |
| Command bar | Same; placeholder suggests "take @sam off", "change to 8pm", "cancel" | ✅ |
| AI data tab | Read-only ai_data fields | ✅ |
| Notes tab | Textarea + save; tags | ✅ |

---

## 3. Login

| Wireframe / Plan | Current | Notes |
|------------------|--------|--------|
| Google and Phone tabs | Implemented | ✅ |
| Dev bypass when AUTH_ENABLED=false | Kept | ✅ |
| Footer (Firebase · Google) | Present | ✅ |

---

## 4. Home

| Wireframe / Plan | Current | Notes |
|------------------|--------|--------|
| Inbox in header with unread badge | AppShell inbox + count from notifications | ✅ |
| Hero card "next up · tap to manage" | Same | ✅ |
| Drop a reel promo → /ingest | Card → /ingest | ✅ |
| Command bar → /ideas/new | Same | ✅ |

---

## 5. New Plan

| Wireframe / Plan | Current | Notes |
|------------------|--------|--------|
| Chat-style message list | Implemented | ✅ |
| Result card with ai_data (category, effort, context) | Same | ✅ |
| Edit → idea detail | Same | ✅ |
| "Say more or edit" input → ideas.command | Same | ✅ |

---

## 6. Plans

| Wireframe / Plan | Current | Notes |
|------------------|--------|--------|
| Tabs: Upcoming, Past, Calendar, Map | Same; Map → /map | ✅ |
| Calendar tab: month grid, marked days, click → idea | Same | ✅ |
| "Tap to manage event" on non-past cards | Added for upcoming cards when `!isPastIdea(idea)` | ✅ |

---

## 7. Schedule

| Wireframe / Plan | Current | Notes |
|------------------|--------|--------|
| Invitees/friends chips (avatar, @username/name, status) | Friends section from invites list | ✅ |
| Hybrid: manual availability + Google Calendar FreeBusy | Backend merges manual + FreeBusy; filters slots by busy | ✅ |

---

## 8. Profile

| Wireframe / Plan | Current | Notes |
|------------------|--------|--------|
| Interests pills (backend + frontend) | User.interests; GET/PATCH me; pills with add/remove | ✅ |
| Friends from collaborators | Derived from ideas + shares | ✅ |
| Connected: Google Calendar, Auth | Static "Not connected" / "Active" | ✅ |

---

## 9. Join Page

| Wireframe / Plan | Current | Notes |
|------------------|--------|--------|
| Task prominence when task present | TaskCard / prominent block | ✅ |
| Post-RSVP: Roam users → auto-add; guests → add-to-cal link | Backend auto-add when token; frontend shows link for guests | ✅ |
| CTA "Get the app" etc. | Present | ✅ |

---

## 10. Map, Ingest, Share, Inbox, Theme

| Area | Status |
|------|--------|
| Map | List + "Open in Maps" only (no visual map) ✅ |
| Ingest | Route, URL submit, poll, success/fail, View idea ✅ |
| Share | Invitees @username/name; optional recent edits ✅ |
| Inbox | Unread count in header ✅ |
| Light/Dark | ThemeContext, toggle, localStorage, data-theme ✅ |

---

## 11. Backend

| Feature | Status |
|---------|--------|
| IdeaUpdate.confirmed_datetime | ✅ |
| User.interests + GET/PATCH me | ✅ |
| Scheduler: hybrid manual + FreeBusy; filter slots by busy | ✅ |
| Calendar auto-add on RSVP for Roam user with token | ✅ |
| DELETE /ideas/:id (soft delete) | ✅ |
| status = cancelled | ✅ |

---

## 12. E2E Testing

| Scope | Current | Notes |
|-------|--------|--------|
| App flow (login, onboard, home) | app-flow.spec.ts | ✅ |
| Join page (slug, RSVP) | join.spec.ts | ✅ |
| **Manage event** (open from card, manage screen, cancel, delete, plans "tap to manage") | **manage-event.spec.ts** | ✅ Added |
| API: ideas CRUD, list, filter, update cancelled, delete | test_ideas_e2e.py | ✅ Extended |

---

## Recommended Next Steps (Optional)

1. **Location edit on idea detail**  
   Wireframe implies editing location; currently time is editable and command bar can handle "change location". Consider explicit location field edit in Manage tab if product priority.

2. **Recent edits on Share/Idea detail**  
   Plan marks this as optional; if we add an activity/audit API later, surface "last N edits" in Share and Manage.

3. **GET /notifications/unread-count**  
   Optional backend endpoint to avoid loading full list for badge; frontend can keep deriving from list until then.

4. **Wireframe.html**  
   Kept for review/comparison only; not loaded or used at runtime.

---

*Last updated after adding manage-event flow (Cancel/Delete, isPast, "Manage event" header, "Tap to manage event" on plans), E2E manage-event.spec.ts, API tests for cancelled and delete, and this comparison doc.*
