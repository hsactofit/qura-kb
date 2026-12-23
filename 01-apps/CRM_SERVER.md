# Qura-crm-server — Repository Status

Internal CRM backend API.

Last verified: 2026-10-23 (calling, team and access parts: 2026-12-23)

- Remote: `github.com/hsactofit/Qura-crm-server`. **Note**: on 2026-10-23 the laptop's GitHub
  credentials got "Repository not found" for this repo (renamed, transferred or access changed?), while
  the other repos fetched fine. Needs confirming.
- Branch: `main` (latest `5051242`, 2026-10-07)
- Stack: Node 22, Express 5, TypeScript, Prisma 5 (PostgreSQL), JWT (HttpOnly cookie), multer, pdf-parse, exceljs, AWS S3 SDK (Cloudflare R2)
- Runtime: hs-minim1 → [03-infra/services/crm-server.md](../03-infra/services/crm-server.md)
- Spec docs: [02-architecture/crm/](../02-architecture/crm/)

## Purpose

The "Insurance Revenue Operating System" for agents, managers, compliance and admins: leads, accounts,
contacts, policies, claims, opportunities, renewals, tasks/My Day, calls/dispositions, compliance,
audit, analytics, settings.

## Modules (from `src/routes`, `src/services`)

Routes: `auth, users, accounts, leads, policies, documents, claims, opportunities, renewals, tasks,
telephony, callCenter, compliance, analytics, search, settings, portal, publicEnquiries, team, schedule,
notifications`.
Services: `leadImport` (Excel), `leadTracking`, `pdfExtractor` (OpenAI, with text-rule fallback),
`r2Storage`, `smartfloAdapter`, `callEvents` (webhooks → calls), `callSync` (call records), `callPipeline`
(recording → transcript → review), `speechToText`, `callAnalysis` (Claude), `callAccess`, `settings`, `access` (data scope
and permissions), `workSchedule`, `workReminders`, `notify`, `dnc`.
Prisma models (26): User, Account, Contact, Lead, Policy, Claim, ServicingTicket, Document,
DocumentExtraction, Opportunity, Quote, Task, Activity, Call, CallTranscript, CallAnalysis,
CallReview, TelephonyEvent, Disposition, Grievance, AuditEvent, SystemSetting, TaskComment, Leave, Notification,
DncRequest.

Team, access, tasks, leave and notifications (branch `feat/team-access-schedule`, commit `dbe4274`, live
since 2026-12-23): [how it works](../02-architecture/crm/TEAM_ACCESS_AND_SCHEDULE.md),
[status](../04-tracking/CALLING_AND_TEAM_TRACKER.md).

## Delivery timeline (git)

| Date | Commit | Summary |
|---|---|---|
| 2026-10-01 | `b10c576` | Backend with Prisma, Aiven, R2, PDF parser, Smartflo |
| 2026-10-01 | `4fa6863`, `18ccfb6`, `01a9dcc`, `2370188`, `22942b3` | Renewals, opportunities, compliance, claims, bulk leads, opportunity stage, reassign + follow-up tasks |
| 2026-10-06 | `73133b3` … `0b78b14` | Users/settings routes, Smartflo improvements, Render deploy fixes |
| 2026-10-07 | `5051242` | Excel lead/policy import, OpenAI PDF extraction, R2 env names |

## Verification

- L2 (2026-10-23): builds from source and runs healthy on Postgres 16 (`prisma db push`, 18 tables) on hs-minim1.
- `npm run test:telephony` covers the calling suite against stand-ins for Smartflo, ElevenLabs and Claude, on an
  empty scratch database. Not yet checked against the real services.
- `npm run test:e2e` (lead → call → follow-up → close + permissions) exists. Not yet run against hs-minim1.
- `npm run test:team` covers team, access, tasks, leave, sign-in and hidden numbers in the same way.
- Latest results: [tracker](../04-tracking/CALLING_AND_TEAM_TRACKER.md#test-runs). No unit tests.

## Known gaps / risks

- Hardcoded JWT fallback secret in `src/config.ts` when `JWT_SECRET` is unset.
- `db:migrate` is `prisma db push`, so there is no migration history.
- `dist/` is committed (the infra Dockerfile rebuilds it).
- The seed script resets seeded users' passwords to `password123`. Never run it on production.
- Smartflo calling is built (branch `feat/smartflo-calling-suite`) but waits for keys; payloads follow Smartflo's
  documentation and still need a real call to confirm. R2 uploads need real credentials.
- `Qura-crm-kb/05` task tracker is stale: tasks are unchecked though the code exists.

## Insurance Quotation Desk (2026-12-23, merged into `main`, live on UAT)

See also: [QUOTATION_DESK](../02-architecture/crm/QUOTATION_DESK.md) (full design), [QUOTATION_DESK_GUIDE](../08-runbooks/QUOTATION_DESK_GUIDE.md) (how to use it), [ADR-003](../06-decisions/ADR-003-quotation-desk.md) (why).

Status: built and checked locally (`tsc` OK, API smoke test 54/54 on a fresh throwaway Postgres with the production
role layout, portal → CRM run 18/18; re-run 2026-12-23 on the committed code). Committed and pushed on branch
`feat/quotation-desk` (commit `77a5749`); **Merged into `main` 2026-12-23 and deployed to UAT; in production since 2026-12-23 (`prod-live`: portal server `6a1979f`, CRM server `ac22744`).** Tracking: [CRM_TASK_TRACKER](../04-tracking/CRM_TASK_TRACKER.md)
CRM-100 to CRM-119, X-4.

**New files**
- `src/routes/quotations.ts`, mounted at `/api/v1/quotations` (`src/index.ts`). Endpoints: `GET /options`,
  `POST /read-policy`, `GET /saved-policies`, `POST /` (raise; 409 `DUPLICATE_REQUEST` if the same vehicle
  or policy has an open request from the last 45 days), `GET /`, `GET /summary` (sidebar badge),
  `GET /analytics` (Insights), `GET /:id`, `POST /:id/start`, `POST /:id/messages`, `PUT /:id/insurers`,
  `POST /:id/offers`, `PATCH /:id/offers/:offerId`, `DELETE /:id/offers/:offerId`, `POST /:id/complete`,
  `POST /:id/customer-update`, `POST /:id/reassign`, `POST /:id/cancel`.
- `src/services/quoteDesk.ts`: request statuses (`QR_STATUSES`), customer statuses, delay reasons,
  `QR-0001` style numbers, least-busy desk assignee, events, desk and follow-up tasks, turnaround, and
  `workingDue` (due time counted in office hours only).
- `src/services/quoteExtractor.ts`: reads insurer quotes, PDF or picture (insurer, premium, IDV, NCB, valid-until, add-ons, add-on prices);
  canonical add-on names (`canonicalCover`). Add-on lists per category
  (`COVERS_BY_CATEGORY`). Reads through `documentReader.ts`: Claude Haiku, then OpenAI, else basic text rules
  ([details](../02-architecture/PORTAL_CRM_SYNC.md#ai-policy-reading)).
- `src/services/quoteReminders.ts`: **background job**. Started from `src/index.ts`; runs on the renewal
  reminder interval. The day before an insurer quote's "valid until" date, it opens a follow-up task for
  the employee and adds a `QUOTE_EXPIRING` note to the request. It checks for an existing reminder by offer id
  and date, so each offer gets one reminder per date (checked 2026-12-23).
- `scripts/close-verify-tasks.ts`: one-off, closes old open "Verify policy" tasks.

**Changed files**: `prisma/schema.prisma`, `src/index.ts`, `src/routes/documents.ts`, `src/routes/portal.ts`,
`src/routes/settings.ts`, `src/routes/tasks.ts`, `src/routes/users.ts`, `src/services/clientSync.ts`,
`src/services/pdfExtractor.ts`, `src/services/settings.ts`.

**Database (Prisma)**: new models `QuoteRequest` (`quote_requests`), `QuoteOffer` (`quote_offers`, with
`addOnPremiums` and `validUntil`), `QuoteRequestEvent` (`quote_request_events`); new `Document.quoteRequestId`;
new role `BACK_OFFICE`; new `User.branch`. Converting a request files the new policy, marks the previous
policy `superseded` (if it was `active` or `expired`) and sets the account lifecycle to `CLIENT`.

**Setting** `quote_desk` (Admin → Quotation desk): `assigneeIds`, `tatHours` (default 4), `defaultInsurers`,
`branches`, `officeStart` / `officeEnd` (default 10:00–19:00), `workDays` (default Mon–Sat),
`commissionPct` (per insurer). Read and saved through `src/routes/settings.ts`.

**No "verify policy" step any more**: policies uploaded by staff or by clients on the portal are saved at
once. Portal sync no longer creates verify tasks. `POST /documents/:id/corrections` saves changes (`/verify` still answers).
Open old verify tasks are cancelled by the hourly clean-up (`recordCleanup.ts`).
Staff upload (`src/routes/documents.ts`) refuses a PDF whose read policy number already belongs to a different
customer (409 `DUPLICATE_POLICY`, nothing stored); a re-upload for the same customer links to that customer's
existing policy (checked 2026-12-23).

**Portal quote picks**: `src/services/clientSync.ts` reads `client.quote_choices` (skips quietly if that
table does not exist yet) and imports each pick once: event `CUSTOMER_CHOSE`, customer status `INTERESTED`,
the pick becomes the recommended quote, and a "collect payment" follow-up task is opened.

**Env vars (names only)**: `ANTHROPIC_API_KEY`, `CLAUDE_READER_MODEL` (quote and policy reading);
`OPENAI_API_KEY` or `OPENAI_KEY`, `OPENAI_READER_MODEL` (backup reader); `OPENAI_MODEL` (Excel column matching);
`RENEWAL_REMINDER_INTERVAL_MINUTES` (also drives quote reminders); `CLIENT_SYNC_INTERVAL_SECONDS` (portal
sync, incl. quote picks). The two reader model settings are optional (added 2026-12-24).

**Deploy**: `npm run db:push`, then set up Admin → Quotation desk. See
[ROADMAP](../04-tracking/ROADMAP.md) M12.

## Record lifecycle, import, upload and access (live since 2026-12-23)

- New routes: `contacts, tickets, grievances, suggestions, policyUploads`. New services: `recordCleanup` (hourly), `servicing`,
  `policyUpload`, `sheetMapper`. `access` decides who sees what, for every route. New models: Suggestion,
  SuggestionVote.
- [Decisions](../06-decisions/ADR-004-record-lifecycle.md), [how it works](../02-architecture/crm/CRM_ARCHITECTURE.md#record-lifecycle),
  [status and test results](../04-tracking/CRM_LIFECYCLE_TRACKER.md#where-it-stands).
- Tests: `scripts/e2e-lifecycle.ts`, `e2e-isolation.ts` (one employee against another's records), `e2e-portal-sync.ts` and
  `e2e-review.ts` (what the review found). Run them with
  `npx ts-node`, on a throwaway database only.
- AI for matching sheet columns and reading PDFs uses the same OpenAI settings as before. It has not been tried with the real model.
