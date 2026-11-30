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
  ui/                   Primitives (Button, fields, Segmented, Modal, icons…)
  layout/               App shell, nav, ClockBar (local | work time + upcoming hours)
  dashboard/            StatusCard, MetricsGrid, BreakOverlay, TomorrowList, Scratchpad…
  tasks/                TaskCard, TaskComposer, DeadlinePicker, TaskFields
  punchclocks/ projects/ settings/ auth/
hooks/                  useDashboard (data + actions), useNow (shared 1s clock), useSettings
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
  (a shift crossing midnight stays on one day). Starting a day moves "tomorrow" tasks into today.
- **Task** — `bucket: today | tomorrow`, `status: open | done`. Open tasks carry over automatically.
- **TimeEntry / Break** — one punchclock line each. At most one is running at a time
  (starting a task pauses the other; a break pauses the task and *Back* resumes it if enabled).
- **Punchclock** — TimeEntries + Breaks of a day, merged chronologically. Export format:
  `[local start] - [local end] ([work start] - [work end]) [task]`, downloaded as `dd-mm-yyyy.txt`.
  Import accepts the old (`HH:mm - HH:mm task`) or new format and replaces the chosen day.
- All instants are stored in UTC; zones are IANA names (`Asia/Karachi`, `America/Chicago` — DST-aware).
