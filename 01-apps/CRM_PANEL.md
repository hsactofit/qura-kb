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

- **Client Portal Inbox** (`/dashboard/portal`): recent client uploads, client requests with conversation, reply / reply & resolve, sync now.
- Policy repository: PORTAL / UNVERIFIED badges, **Policy 360** modal (AI reading, docs, opportunities, claims).
- Accounts: portal badge + live portal identity (email, joined, policies, open requests).
- My Day: portal tasks link to the inbox; completing one sends the note to the client.
- Portal sign-ups arrive as leads auto-assigned to the least-loaded agent with a welcome-call task; renewal requests open RENEWAL opportunities; portal claims arrive with documents and an urgent task.

## Calling (branch `feat/smartflo-calling-suite`)

- **Calls** (`/dashboard/calls`): every call grouped by day, with its score or the reason it has none, **Score it**,
  Today / 7 days / 30 days, filters, search inside transcripts, export (managers).
- **Call page** (`/dashboard/calls/[id]`): recording, transcript, AI summary, insurance details, compliance flags,
  quality score, manager review and coaching, suggested outcome, save an unknown caller as a lead.
- **Live now** (managers): listen, whisper or join. **Performance**: team and employee numbers.
- **Setup** (admins): keys, employee ↔ Smartflo agent links, webhook addresses, call-record import, quality rules,
  calling hours.
- Incoming-call pop-up for linked employees; the dialer shows customer history, a checklist, hang up and transfer.
- Agents see their own calls, team leads their team's, managers and compliance all.

## Team, access, tasks and schedule (branch `feat/team-access-schedule`, `f826b57`, live since 2026-12-23)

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

## Insurance Quotation Desk (2026-12-23, merged into `main`, live on UAT)

See also: [QUOTATION_DESK](../02-architecture/crm/QUOTATION_DESK.md) (full design), [QUOTATION_DESK_GUIDE](../08-runbooks/QUOTATION_DESK_GUIDE.md) (how to use it), [ADR-003](../06-decisions/ADR-003-quotation-desk.md) (why).

Status: built and checked locally (`next build` OK; browser checks of the form, detail page and comparison
sheet by a Claude Code session). Committed and pushed on branch `feat/quotation-desk` (commit `9c41efb`);
**Merged into `main` 2026-12-23 and deployed to UAT; in production since 2026-12-23 (`prod-live`: portal server `6a1979f`, CRM server `ac22744`).** The request-detail Cancel button shows only to the raiser and to
SUPER_ADMIN, ADMIN and MANAGER, matching the server. No automated tests in this repo. Tracking:
[CRM_TASK_TRACKER](../04-tracking/CRM_TASK_TRACKER.md) CRM-100 to CRM-119.

**New screens** (`src/app/dashboard/quotations/`)
- `page.tsx`: master tracker (all requests, turnaround columns, filters, CSV export).
- `new/page.tsx`: requisition form. Step 2 can "Use this policy" (a policy already on file) instead of an
  upload. Add-on table (motor; other categories have their own lists since 2026-12-24): "Had last year" vs "Wants this year", with a one-line explanation of each
  add-on. Warns about a duplicate open request and allows "raise anyway". Opens prefilled from
  `?policyId=&accountId=`.
- `[id]/page.tsx`: request detail: conversation thread, copy for WhatsApp / open WhatsApp, insurers asked,
  quote uploads with add-on match ("All N wanted add-ons" / "Missing N: X, Y", "Lowest", "Best with all
  add-ons"), customer response with one-tap remark templates, convert or lost.
- `[id]/comparison/page.tsx`: Qura-branded comparison sheet, prints to PDF ("You asked for this",
  "NOT GIVEN", add-on prices).
- `insights/page.tsx`: workload, desk vs insurer time, insurer scorecard, by employee and branch, delay
  reasons, customer response, requests per day, business won and commission, why customers did not buy.

**New and changed shared code**: `src/lib/quotations.ts` (labels, add-on matching, WhatsApp requisition
text, CSV); `src/components/Sidebar.tsx` ("Quotations" entry with badge); `src/components/TaskQueue.tsx`
("Request quotation" on renewal tasks, link to the request on quotation tasks);
`src/app/dashboard/renewals/page.tsx` ("Get quotes"); `src/app/dashboard/admin/page.tsx` (`BACK_OFFICE` role,
user branch, Quotation desk settings tab with office hours and commission rates); `src/lib/api.ts` (an expired
login logs out and opens `/login`).

**No verify step**: `/dashboard/verify` now redirects to `/dashboard/documents/upload`. Other edited pages:
accounts, documents/upload, leads/[id], policies, portal, `PolicyDetailModal.tsx`, `src/lib/insurers.ts`,
`src/lib/tones.ts`.

**Env vars**: none new (`API_URL` as before).

**Known**: pre-existing lint errors (`react-hooks/set-state-in-effect`), see CRM-123 in
[ISSUE_REGISTER](../04-tracking/ISSUE_REGISTER.md).

## Forms as pages (live since 2026-12-24)

- The big popups are now pages with their own address (panel `6e2227c`, merged as `b1ee380`; shared frame `src/components/Screen.tsx`):
  add, edit and view for customers, contacts, policies, leads (also import and merge), claims, service requests, complaints, tasks and
  users, and the call review. On a quotation: ask insurers, add or edit a quote, send the comparison.
- Old links that opened a popup lead to the new page.
- "Add quote" fills in from the PDF or picture. Every insurance category has its own add-on list.
- The Opportunities & Quotes screen is gone. `/dashboard/opportunities` opens Quotations.

## Record lifecycle, import, upload and access (live since 2026-12-23)

- Edit, archive, restore and merge on leads; edit and archive on customers; edit on contacts, policies, deals and claims.
- New menu entries: Service Requests, Complaints, Suggestions.
- **Upload policies** (`/dashboard/documents/upload`, `components/policy-review/`): up to 25 PDFs, 3 read at a time. A filled policy
  card with summary, edit in place and "Next to check". Save one, or all that are ready. "Recent uploads" (30 days) reopens
  one. The `/dashboard/verify` page is deleted; `next.config.ts` sends old bookmarks here.
- **Delete and restore** (`components/BulkBar.tsx`, admins): client requests. The opportunities screen that also used it was removed on 2026-12-24.
- **Lead sources**: `lib/leadSources.ts` loads them from settings, `components/leads/SourceSelect.tsx` is the picker,
  `components/admin/LeadSourcesTab.tsx` edits them. `/dashboard/admin?tab=LEAD_SOURCES` opens that tab.
- **Empanelled companies**: `insurersFor` in `lib/quotations.ts` limits every insurer picker to the category's list.
- **Import** (`components/import/`): File, Columns, Rows, Result. Marks each column as matched by name, by AI, by you, or extra detail.
- Buttons follow `canEdit`, `canArchive` and `shared` from the server.
- Shared parts: `ConfirmDialog` (asks before anything hard to undo) and `AccountPicker` (finds a customer by name or mobile).
- Status: [tracker](../04-tracking/CRM_LIFECYCLE_TRACKER.md). For staff: [Fix or remove a record](../08-runbooks/CRM_FIX_OR_REMOVE_A_RECORD.md).
