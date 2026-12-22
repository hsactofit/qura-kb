# Qura-crrm-panel — Repository Status

Internal CRM frontend. (The repo name really is spelled `crrm`.)

Last verified: 2026-10-23

- Remote: `github.com/hsactofit/Qura-crrm-panel`, branch `main` (latest `99f084a`, 2026-10-07)
- Stack: Next.js 16 (App Router), React 19, Tailwind 4, Framer Motion, Lucide
- Hosting: Render `qura-panel` today → Vercel (target). Env: `API_URL` (CRM API base URL)

## How it talks to the API

`src/proxy.ts` (Next 16 "proxy", formerly middleware) rewrites `/api/v1/*` to `API_URL`, adds
`Authorization: Bearer <token cookie>`, and gates `/dashboard/*` on the `token` cookie. Login only,
no signup.

## Screens (`src/app`)

`/login`, `/dashboard` + `my-day, leads, leads/[id], accounts, contacts, policies, documents/upload,
claims, calls, dispositions, opportunities, renewals, reminders, coverage-gaps, compliance, audit,
analytics, admin`.

## Timeline

2026-10-01: full panel built (Customer 360, leads, pipeline, admin hub, claims, reminders, collapsible sidebar).
2026-10-06: dialer modal, login redesign, Render config. 2026-10-07: Excel import screen,
lead-linked policy PDF upload, lead details.

## Known gaps

- No tests.
- Moving to Vercel needs `API_URL=https://quracrmapi.leadrizz.com` on the Vercel project.

## Sales / ops features (2026-10-23, branch `feat/unified-policy-sync`)

- **Client Portal Inbox** (`/dashboard/portal`): policies to verify, client requests with conversation, reply / reply & resolve, sync now.
- Verify page: portal badge, editable client-facing summary, AI reading preview; *Verify & Notify Client*.
- Policy repository: PORTAL / UNVERIFIED badges, **Policy 360** modal (AI reading, docs, opportunities, claims).
- Accounts: portal badge + live portal identity (email, joined, policies, open requests).
- My Day: portal tasks link to the inbox; completing one sends the note to the client.
- Portal sign-ups arrive as leads auto-assigned to the least-loaded agent with a welcome-call task; renewal requests open RENEWAL opportunities; portal claims arrive with documents and an urgent task.

## Calling (branch `feat/smartflo-calling-suite`)

- **Calls** (`/dashboard/calls`): every call with filters, search inside transcripts, export (managers).
- **Call page** (`/dashboard/calls/[id]`): recording, transcript, AI summary, insurance details, compliance flags,
  quality score, manager review and coaching, suggested outcome, save an unknown caller as a lead.
- **Live now** (managers): listen, whisper or join. **Performance**: team and employee numbers.
- **Setup** (admins): keys, employee ↔ Smartflo agent links, webhook addresses, call-record import, quality rules,
  calling hours.
- Incoming-call pop-up for linked employees; the dialer shows customer history, a checklist, hang up and transfer.
- Agents see their own calls, team leads their team's, managers and compliance all.

## Team, access, tasks and schedule (branch `feat/team-access-schedule`, `f826b57`, not pushed)

- Permissions are read from the server: `can()` and `hasTeam` in `useAuth()`.
- **Tasks**: own, team and given by me; comments, history, repeats, moving several at once.
- **Schedule**: day, week, month and team calendar. **Leave**: ask, approve, cover.
- **Renewal calls** under Calls, do-not-call decisions under Consents & DNC, notification bell in the header.
- **Settings**: users, hierarchy, access per role, working hours and holidays, handing work over.
- First sign-in asks for a new password. After a session ends, signing in returns to the same page.
- Dates and times are always India time (`src/lib/format.ts`), whatever the computer's clock says.
- On phones and small tablets the menu starts as icons.
- Status per screen: [tracker](../04-tracking/CALLING_AND_TEAM_TRACKER.md).
- Rules behind the screens: [Team, access, tasks and schedule](../02-architecture/crm/TEAM_ACCESS_AND_SCHEDULE.md).
