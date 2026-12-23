# 05 - Multi-Agent Task Tracker & Development Roadmap

This document serves as the active task tracker and collaboration board for engineering teams and AI agents building **QURA INSURE CRM**.

---

## 📌 Implementation Phase Matrix & Status

| Phase | Description | Deliverables | Status |
| :--- | :--- | :--- | :--- |
| **Phase 0** | **KB & Foundation Setup** | Single source of truth documentation, DB schema, Aiven connection test. | ✅ **COMPLETED** |
| **Phase 1** | **Backend API & Database** | Node.js Express API server, Prisma/SQL migrations, seed data, JWT Auth, Account/Contact/Lead APIs. | 🔄 **IN PROGRESS** |
| **Phase 2** | **Frontend Panel & UI System** | Next.js panel, brand design system tokens, reverse proxy middleware, multi-level sidebar. | 🔄 **IN PROGRESS** |
| **Phase 3** | **Customer 360 & Lead Engine** | Customer 360 view, Lead state machine, My Day task queue. | 📅 **PLANNED** |
| **Phase 4** | **Policy Intelligence & OCR** | PDF upload to Cloudflare R2, document OCR parser, confidence verification workspace. | 📅 **PLANNED** |
| **Phase 5** | **Renewals & Telephony** | Renewal cycle generator (T-120 to T+7), Smartflo click-to-call, webhook receiver & disposition modal. | 📅 **PLANNED** |

---

## 📋 Task List & Progress Log

### Phase 0: Knowledge Base & Specs Architecture
- [x] `TASK-001`: Create `Qura-crm-kb/README.md` master overview.
- [x] `TASK-002`: Write `01-ARCHITECTURE-TECH-STACK.md` (Next.js proxy, Node.js API, Cloudflare R2, OCR, Smartflo).
- [x] `TASK-003`: Write `02-BRAND-GUIDELINES-DESIGN-SYSTEM.md` (Navy `#0A2342`, Lime `#BDF26E`, Inclusive Sans, Zalando Sans Expanded, multi-level sidebar).
- [x] `TASK-004`: Write `03-DATABASE-SCHEMA-MIGRATIONS.md` (Aiven Postgres SQL DDL, indexes, seed spec).
- [x] `TASK-005`: Write `04-API-CONTRACTS-SPECIFICATION.md` (REST envelopes, auth, policy, task, telephony endpoints).
- [x] `TASK-006`: Write `05-TASK-TRACKER-ROADMAP.md` (Multi-agent task tracking board).

### Phase 1: Backend Core (`Qura-crm-server`)
- [ ] `TASK-101`: Initialize Node.js TypeScript project in `Qura-crm-server` with Express, Prisma ORM, CORS, and dotenv.
- [ ] `TASK-102`: Set up Prisma schema targeting Aiven Postgres (`db.txt`).
- [ ] `TASK-103`: Create database migration script (`npm run db:migrate`).
- [ ] `TASK-104`: Create seed data script (`npm run db:seed`) populating admin/agent users, accounts, contacts, leads, policies, and tasks.
- [ ] `TASK-105`: Build JWT Authentication service & login endpoint (`/api/v1/auth/login`, `/api/v1/auth/me`).
- [ ] `TASK-106`: Build Accounts & Customer 360 API routes (`/api/v1/accounts`).
- [ ] `TASK-107`: Build Contacts & Leads state machine API routes (`/api/v1/leads`).
- [ ] `TASK-108`: Build Policy & Document Upload / Cloudflare R2 integration module.
- [ ] `TASK-109`: Build PDF OCR Extraction engine with confidence score scoring (`/api/v1/documents/upload`, `/extractions`).
- [ ] `TASK-110`: Build Tasks & My Day API routes (`/api/v1/tasks/my-day`).
- [ ] `TASK-111`: Build Smartflo Telephony Click-to-Call adapter & Webhook Receiver (`/api/v1/telephony/click-to-call`, `/webhooks`).

### Phase 2: Frontend Panel (`Qura-crrm-panel`)
- [ ] `TASK-201`: Initialize Next.js (App Router, TypeScript, TailwindCSS) in `Qura-crrm-panel`.
- [ ] `TASK-202`: Configure TailwindCSS with exact QURA INSURE brand color tokens (`qura-navy`, `qura-steel`, `qura-lime`, `qura-ice`, `qura-charcoal`).
- [ ] `TASK-203`: Build Next.js security middleware (`middleware.ts`) for API reverse proxy to Node backend (`http://localhost:4000`) and auth guard.
- [ ] `TASK-204`: Build modern high-end branded Login Page (Login only, no signup!).
- [ ] `TASK-205`: Build Multi-Level Collapsible Sidebar & Header layout with active state, search bar, and agent quick stats.
- [ ] `TASK-206`: Build Agent Home / My Day Dashboard view (Overdue callbacks, urgent renewals, lead queue).
- [ ] `TASK-207`: Build Customer 360 View (Accounts, contacts, active policies, activities, coverage gap matrix).
- [ ] `TASK-208`: Build Policy Intelligence Workspace & Drag-and-Drop PDF Upload with OCR side-by-side verification.
- [ ] `TASK-209`: Build Renewals Engine Workspace (T-120 to T+7 queues, automated task generation).
- [ ] `TASK-210`: Build Click-to-Call & Telephony Workspace with live call state indicator and post-call disposition drawer.

---

## 🤖 Multi-Agent Collaboration Protocol

1. **Check Out Tasks**: Update status in this document before taking ownership of a task.
2. **Commit Incremental Changes**: Ensure migrations and code edits compile cleanly before marking tasks complete.
3. **Do Not Overwrite Verified Logic**: Follow non-negotiable rules in `README.md`.

---

## Insurance Quotation Desk (added 2026-12-23)

See also: [QUOTATION_DESK](../02-architecture/crm/QUOTATION_DESK.md) (full design), [QUOTATION_DESK_GUIDE](../08-runbooks/QUOTATION_DESK_GUIDE.md) (how to use it), [ADR-003](../06-decisions/ADR-003-quotation-desk.md) (why).

Committed and pushed on branch `feat/quotation-desk` in all four repos: `Qura-crm-server` `77a5749`,
`Qura-crrm-panel` `9c41efb`, `qura-client-server` `62bf037` (branched from the latest `main`), `Qura-client-panel`
`7c7086f` (2026-12-23). **Not merged into `main` and not deployed yet.** Status and level words follow [STATUS_RULES](../00-overview/STATUS_RULES.md).

How to read the status column:
- **In Progress** means the code is written, checked locally, committed and pushed on `feat/quotation-desk`,
  but not reviewed, merged or deployed. It moves to **Completed** only after it is merged and deployed.
- **Level** is the highest level reached. The API smoke test (54/54) and the portal-to-CRM run (18/18) were
  one-off scripts run by a Claude Code session against throwaway databases. **The scripts are not saved in
  any repo.** The browser checks were also done by Claude Code, not by a named person. So no item is at a
  human `L2`, and none is at `L3`.
- `L1 (smoke)` here is a **weak L1**: the smoke and end-to-end scripts were not saved, so there is no test
  file to point to and the run cannot be repeated (see R-11). Treat it as **provisional** until the scripts are
  saved in the repos as tests. `Qura-crm-server` and `Qura-crrm-panel` have no automated tests of their own.

Shared evidence (2026-12-23, re-run after the last fixes on the committed code): crm-server `tsc` OK; CRM panel
`next build` OK; CRM API smoke test 54/54 (fresh throwaway Postgres with the production role layout); portal → CRM
end-to-end 18/18 against a DB with the production role layout (`qura_client` / `qura_crm` read-only across schemas);
extra checks: an upload whose policy number belongs to another customer is refused (409 `DUPLICATE_POLICY`, CRM-108)
and a same-customer re-upload links the same policy; the quote-expiry reminder is created once per offer and date
(CRM-113); browser checks of the form, detail page, comparison sheet and portal "My Quotes"; client panel `tsc` OK,
`vitest` 31 passed (`quote.service.test.ts` has 3); qura-client-server `ruff` OK, `pytest` 253 passed on the merged code
before the new tests, plus 9 new tests in `tests/test_quotes_api.py` passed (X-4).

| ID | Deliverable | Status | Level | Evidence (files) |
|---|---|---|---|---|
| CRM-100 | **Quotation desk core**: `QuoteRequest`, `QuoteOffer`, `QuoteRequestEvent` models; API at `/api/v1/quotations`; request statuses NEW, IN_PROGRESS, INFO_NEEDED, READY, SHARED, CONVERTED, LOST, CANCELLED; every step saved as an event; auto-assign to the least-busy desk person | In Progress | L1 (smoke 54/54) | `Qura-crm-server/prisma/schema.prisma`, `src/routes/quotations.ts`, `src/services/quoteDesk.ts` (`QR_STATUSES`, `pickDeskAssignee`, `addEvent`), `src/index.ts` (mount) |
| CRM-101 | **Requisition form**: employee raises a request (customer, vehicle, previous policy, add-ons, insurers wanted, attachments) | In Progress | L1 + browser check (Claude) | `Qura-crrm-panel/src/app/dashboard/quotations/new/page.tsx`; `POST /api/v1/quotations` |
| CRM-102 | **Back-office workflow**: start, ask the employee for missing papers (INFO_NEEDED pauses the clock), forward to insurer WhatsApp groups (copy / open WhatsApp), record insurers asked, upload each quote PDF (premium, IDV, NCB, add-ons and add-on prices read automatically), reassign, cancel | In Progress | L1 + browser check (Claude) | `quotations.ts` routes `/:id/start`, `/:id/messages`, `/:id/insurers`, `/:id/offers`, `/:id/reassign`, `/:id/cancel`; `src/services/quoteExtractor.ts` (`readQuotePdf`); panel `quotations/[id]/page.tsx` |
| CRM-103 | **Comparison sheet** (Qura branded; Expiry, Customer, Make & Model, Vehicle No, MFG Year, NCB; per insurer IDV, total premium, cover ticks; print to PDF) | In Progress | L1 + browser check (Claude) | panel `quotations/[id]/comparison/page.tsx`; `POST /:id/complete` |
| CRM-104 | **Customer follow-up**: customer statuses SHARED, CHECKING, REVISION_REQUESTED, INTERESTED, NOT_INTERESTED, FOLLOW_UP, CONVERTED, LOST; convert files the new policy and marks the old one `superseded` (only if the old one was `active` or `expired`) | In Progress | L1 (smoke) | `POST /:id/customer-update`; `quoteDesk.ts` `CUSTOMER_STATUSES` |
| CRM-105 | **Master tracker** with turnaround (TAT) columns and CSV export | In Progress | L1 + browser check (Claude) | panel `quotations/page.tsx`; CSV built in the browser (`src/lib/quotations.ts` `trackerCsv`); `GET /api/v1/quotations` |
| CRM-106 | **Insights dashboard**: workload, desk vs insurer time, insurer scorecard, by employee and branch, delay reasons, customer response, requests per day | In Progress | L1 (smoke) | `GET /api/v1/quotations/analytics`; panel `quotations/insights/page.tsx` |
| CRM-107 | **BACK_OFFICE role** and user **branch** (copied onto each request) | In Progress | L1 (smoke) | `schema.prisma` (`Role.BACK_OFFICE`, `User.branch`, `QuoteRequest.branch`); `src/routes/users.ts`; panel `admin/page.tsx` |
| CRM-108 | **No "verify policy" step**: staff and client uploads are saved at once; no verify task; `/dashboard/verify` sends you to the upload page | In Progress | L1 + browser check (Claude) | `src/routes/documents.ts`, `src/routes/portal.ts`, `src/services/clientSync.ts` (verify task removed); panel `verify/page.tsx` (redirect); one-off `scripts/close-verify-tasks.ts` closes old open verify tasks |
| CRM-109 | **Saved-policy reuse**: "Use this policy" instead of uploading; request keeps `previousPolicyId`; "Request quotation" on renewal tasks and "Get quotes" on Renewals open the form with `?policyId=&accountId=` | In Progress | L1 + browser check (Claude) | `GET /api/v1/quotations/saved-policies`; panel `new/page.tsx`, `components/TaskQueue.tsx`, `renewals/page.tsx` |
| CRM-110 | **Add-on chooser and matching** (motor): "Had last year" vs "Wants this year"; canonical add-on names; per insurer "All N wanted add-ons" / "Missing N: X, Y", add-on prices, "Lowest" and "Best with all add-ons"; sheet shows "You asked for this", "NOT GIVEN", "Add-ons you asked for: 2 of 3"; recommended = cheapest with all wanted add-ons unless the desk picks one | In Progress | L1 + browser check (Claude) | `quoteExtractor.ts` (`COVER_OPTIONS`, `canonicalCover`); `QuoteOffer.addOnPremiums`; panel `[id]/page.tsx`, `[id]/comparison/page.tsx` |
| CRM-111 | **Duplicate-request warning**: an open request for the same registration number / policy in the last 45 days returns 409 `DUPLICATE_REQUEST` with a link; "raise anyway" allowed | In Progress | L1 (smoke) | `quotations.ts` (45-day check, `conflict('DUPLICATE_REQUEST', ...)`) |
| CRM-112 | **Turnaround in office hours only** (office start/end and work days are settings) | In Progress | L1 (smoke) | `quoteDesk.ts` `workingDue`, `turnaround`; setting `quote_desk` |
| CRM-113 | **Quote validity reminders**: `QuoteOffer.validUntil`; the day before a quote lapses, the employee gets a follow-up task and the thread gets a `QUOTE_EXPIRING` note | In Progress | L1 (smoke) | `src/services/quoteReminders.ts` (`startQuoteReminders`, runs on `RENEWAL_REMINDER_INTERVAL_MINUTES`); started in `src/index.ts` |
| CRM-114 | **Remark templates**: one-tap remarks per customer status | In Progress | L0 + browser check (Claude) | panel `[id]/page.tsx` (`REMARK_TEMPLATES`) |
| CRM-115 | **Commission view**: business won and commission (premium × insurer rate set in Admin) | In Progress | L1 (smoke) | `/analytics` response; panel `insights/page.tsx`; setting `quote_desk.commissionPct` |
| CRM-116 | **Lost reasons** ("why customers did not buy") on Insights | In Progress | L1 (smoke) | `quotations.ts` analytics (`lostReasons`) |
| X-4 | **Portal quote pick**: client sees shared quotes in "My Quotes" and picks one; CRM imports each pick once (event `CUSTOMER_CHOSE`, customer INTERESTED, pick becomes recommended, "collect payment" task) | In Progress | portal→CRM e2e 18/18 (Claude) | `qura-client-server`: `app/db/models/quotes.py`, `alembic/versions/20261223_0008_0008_quote_choices.py`, `app/modules/quotes/` (`GET /api/client/quotes`, `POST /api/client/quotes/{request_id}/choose`, CSRF); `Qura-client-panel`: `src/pages/Quotes.tsx`, `src/services/quote.service.ts` (+ test); CRM `src/services/clientSync.ts` |
| CRM-117 | **WhatsApp share text**: requisition text for insurer groups (copy or `wa.me` link) and customer share text that lists add-on gaps | In Progress | L0 + browser check (Claude) | panel `src/lib/quotations.ts` (`requisitionText`), `[id]/page.tsx` |
| CRM-118 | **Expired login goes to the login page**: when the API answers 403 `INVALID_TOKEN`, the panel logs out (clears the stale cookie) and opens `/login` | In Progress | L0 | panel `src/lib/api.ts` |
| CRM-119 | **Account lifecycle set to CLIENT on conversion** | In Progress | L1 (smoke) | `quotations.ts` customer-update (sets `lifecycleStatus: 'CLIENT'`) |

Open items, remaining steps and risks: [ISSUE_REGISTER](ISSUE_REGISTER.md) (CRM-120 to CRM-123, X-5, X-6),
[ROADMAP](ROADMAP.md), [BLOCKERS_AND_RISKS](BLOCKERS_AND_RISKS.md) (R-9 to R-13). Ideas and suggestions:
[SUGGESTIONS](SUGGESTIONS.md).
