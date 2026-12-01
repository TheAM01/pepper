# Pepper

Everyday remote-work companion: day punch-in, task timers, breaks, a punchclock history,
a next-day todo, quick notes and a dual (local / work) clock.

## Setup

```bash
cp .env.example .env.local   # fill MONGODB_URI, ADMIN_USERNAME, ADMIN_PASSWORD, SESSION_SECRET
npm install
npm run dev                  # http://localhost:3000/app
```

## Architecture

```
app/                    Routes only — thin pages and route handlers
  api/**/route.ts       REST endpoints; each is a one-liner calling a service via `route()`
  app/                  Dashboard (/app), punchclocks, projects, settings
  login/
components/
  ui/                   Primitives (Button/Badge via cva, Card, fields, IconChip, states, icons → lucide)
  layout/               Sidebar (collapsible, scoped palette), PageHeader/PageBody, ClockBar
  timeline/             Session rows, add-session form, inline time edits (shared by Today + Punchclocks)
  dashboard/            StatusCard, MetricsGrid, BreakOverlay, TomorrowList, Scratchpad…
  tasks/                TaskCard, TaskComposer, DeadlinePicker, TaskFields
  punchclocks/ projects/ settings/ auth/
hooks/                  useDashboard (data + actions), useTimeline (punchclock corrections), useNow, useSettings
lib/
  auth/                 HMAC-signed session cookie (Web Crypto), credential check
  http/                 `route()` wrapper: auth, DB connect, zod + error → JSON
  db/ models/           Mongoose connection + one model per resource
  services/             All business logic (server-only)
  validation/           zod request schemas
  time/                 Pure, isomorphic time-zone / schedule / duration / payday helpers
  punchclock/           Pure format + parse of punchclock text (used client & server)
  metrics.ts            Live day metrics derived from the dashboard payload
proxy.ts                Optimistic auth redirect (handlers re-verify)
types/api.ts            DTOs shared between server and client
```

### Domain rules

- **Day** — opened by *Start day*, closed by *End day*. Keyed by the **local date at start**
  (a shift crossing midnight stays on one day). Ending a day keeps its tasks with that day; the next day starts with a clean list.
- **Start-of-day task** — Start day on a new date creates the task named in Settings (default
  "Dev Team Scrum") and starts its timer. Leave the setting empty to turn it off.
- **Past days** — `/app?date=YYYY-MM-DD` (the day arrows/date picker in the Today header, or
  *Open day* on Punchclocks) shows a day as it was: tasks, breaks, punchclock and summary.
  The Summary card's *Copy* gives `Task - 1h 05m` lines in the order tasks were worked on.
- **Task** — `bucket: today | tomorrow` (shown as To do), `dayId` (the day a today task is on), `status: open | done`. To do is never emptied automatically; move tasks into today yourself.
- **TimeEntry / Break** — one punchclock line each. At most one is running at a time
  (starting a task pauses the other; a break pauses the task and *Back* resumes it if enabled).
- **Punchclock** — TimeEntries + Breaks of a day, merged chronologically. Export format:
  `[local start] - [local end] ([work start] - [work end]) [task]`, downloaded as `dd-mm-yyyy.txt`.
  Import accepts the old (`HH:mm - HH:mm task`) or new format and replaces the chosen day.
  An end of `NOW` marks a running entry (only the last line): importing it reopens or starts
  the day and keeps that timer/break running. Exports write `NOW` for a running entry too.
  Tasks an import creates are marked `origin: import` and are removed again when the day is deleted or
  re-imported (unless you edited them).
- **Corrections** — day start/end, any session's times (including a running timer's start) and
  missed sessions/breaks are editable from Today and Punchclocks. The edited session wins:
  overlapping neighbours are trimmed, split or removed (`lib/services/timeline.service.ts`).
- **Design** — tokens and component patterns follow `DASHBOARD_DESIGN_GUIDELINES.md`; all colors
  live as HSL triples in `app/globals.css`.
- All instants are stored in UTC; zones are IANA names (`Asia/Karachi`, `America/Chicago` — DST-aware).
