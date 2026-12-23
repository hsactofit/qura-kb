# Qura Ecosystem — Central Issue Register

Single register for issues across all Qura repositories. Status values and
verification levels are defined in `00-overview/STATUS_RULES.md`.

Last verified: 2026-10-20

Conventions:
- IDs `CS-*` = client-server, `CP-*` = client-panel, `KB-*` = qura-kb,
  `X-*` = cross-repo. IDs prefixed `P-` are **provisional** (inferred
  recommendations, not official issues) — no invented owners/dates/priorities.
- "Evidence" cites repo artifacts. Dates come from git/README/test runs only.
- These IDs are internal tracking IDs created for this register; they are not
  from an external issue tracker (none was found — the repos have no GitHub
  Issues at the time of inspection).

## Completed

| ID | Repo | Area | Title | Type | Status | Priority | Owner | Created | Target | Completed | Dependencies | Evidence | Last Verified | Notes |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| CS-1 | client-server | Foundation | FastAPI app factory, envelope, errors, health, CORS, security headers, redacting logs, authz scaffold (Phase 1) | Feature | Completed | High | parthdevinnovator | 2026-10-20 | — | 2026-10-20 | — | Commit `1c1a638`; tests pass (173) | 2026-10-20 | L1 (fake DB) |
| CS-2 | client-server | Schema | SQLAlchemy models + Alembic initial schema + DB guard (Phase 2) | Feature | Completed | High | parthdevinnovator | 2026-10-20 | — | 2026-10-20 | — | Commit `1c1a638`; `test_models_metadata`, `test_migration` | 2026-10-20 | L1 offline; live DB apply unverified |
| CS-3 | client-server | Auth | Signup/signin/session/signout, invite verify, forgot/reset password; Argon2id, CSRF, enumeration resistance (Phase 3) | Feature | Completed | High | parthdevinnovator | 2026-10-20 | — | 2026-10-20 | CS-2 | Commit `1c1a638`; `test_auth_*` | 2026-10-20 | L1 (fake DB) |
| CS-4 | client-server | Profile | Profile + settings read/update | Feature | Completed | High | parthdevinnovator | 2026-10-20 | — | 2026-10-20 | CS-3 | `test_profile_api.py` | 2026-10-20 | L1 |
| CS-5 | client-server | Core APIs | Dashboard, policies read, assets/family CRUD, claims read, transactions read, notifications, support, master-data/FAQs (Phase 4) | Feature | Completed | High | parthdevinnovator | 2026-10-20 | — | 2026-10-20 | CS-3 | Commit `1c1a638`; multiple API tests | 2026-10-20 | L1 (fake DB) |
| CS-6 | client-server | Security | Security-header + CSRF regression tests; DI-scoped readiness | Task | Completed | Medium | parthdevinnovator | 2026-10-20 | — | 2026-10-20 | CS-1 | Commit `0ae39fb`; `test_security_headers`, `test_auth_session_csrf` | 2026-10-20 | L1 |
| CS-7 | client-server | Policies | Policy upload + AI extract (preview) + track + confirm + download; sha256 dedup; private storage | Feature | Completed | High | parthdevinnovator | 2026-10-20 | — | 2026-10-20 | CS-5 | Commit `dc879f4`; `test_policies_operations.py`, `test_policies_storage.py` | 2026-10-20 | L1 (fake DB); real AI path untested |
| CS-8 | client-server | Schema | `kyc_documents` migration + policy verification backfill migration | Task | Completed | High | parthdevinnovator | 2026-10-20 | — | 2026-10-20 | CS-2 | Commit `dc879f4`; migrations 0002, 0003 | 2026-10-20 | Structure only; live apply unverified |
| CP-1 | client-panel | UI | Full client-portal UI (dashboard, policies, claims, support, notifications, transactions, profile, settings, marketplace, admin, auth) | Feature | Completed | High | Mohammed Ahmed Anjarwala | 2026-09-10 | — | 2026-09-10 | — | Commit `58baa37` | 2026-10-20 | Demo UI complete |
| CP-2 | client-panel | Integration | Phase 5 backend integration: dev proxy, env config, unified API client | Feature | Completed | High | parthdevinnovator | 2026-10-20 | — | 2026-10-20 | CS-3 | Commit `98725d6`; `api.test.ts` passes | 2026-10-20 | L1; live e2e unverified |
| CP-3 | client-panel | Policies | Wire policy upload/preview/download + insurance service to backend | Feature | Completed | High | parthdevinnovator | 2026-10-20 | — | 2026-10-20 | CS-7, CP-2 | Commit `0c22201` | 2026-10-20 | L0/L1; live e2e unverified |
| KB-1 | qura-kb | Tracking | Central project-tracking documentation set | Task | Completed | High | Kiro (assisted) | 2026-10-20 | — | 2026-10-20 | — | This repo's docs | 2026-10-20 | This deliverable |

## Open / In Progress / Blocked

| ID | Repo | Area | Title | Type | Status | Priority | Owner | Created | Target | Completed | Dependencies | Evidence | Last Verified | Notes |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| CS-9 | client-server | DB | Apply + verify Alembic migrations on live `qura_*` PostgreSQL | Task | Open | High | TBD | 2026-10-20 | TBD | — | CS-2, CS-8 | README "live DB not exercised"; no apply evidence | 2026-10-20 | Branch name implies in-flight: `phase-6-7-testing-and-db-integration` |
| X-1 | cross | Integration | End-to-end verify SPA ↔ backend ↔ live DB | Task | Open | High | TBD | 2026-10-20 | TBD | — | CS-9, CP-2, CP-3 | No evidenced e2e run | 2026-10-20 | Blocks L2 for most features |
| KB-2 | qura-kb | Service | Define KB service scope, stack and integration | Decision | Blocked | High | TBD (senior) | 2026-10-20 | TBD | — | — | Near-empty repo (`32335d9`) | 2026-10-20 | Blocked on senior decision |

## Backlog / Planned

| ID | Repo | Area | Title | Type | Status | Priority | Owner | Target | Dependencies | Evidence | Notes |
|---|---|---|---|---|---|---|---|---|---|---|---|
| CS-10 | client-server | Claims | Claim submission + claim document upload pipeline | Feature | Backlog | Medium | TBD | TBD | CS-7 | README: "Claims are read-only … deferred" | Tables exist; upload handling does not |
| CS-11 | client-server | Transactions | Transaction invoice generation (`/transactions/{id}/invoice`) | Feature | Backlog | Low | TBD | TBD | CS-5 | README: deferred | — |
| CS-12 | client-server | Dashboard | Coverage/plan analysis engine + recommendations | Feature | Backlog | Medium | TBD | TBD | — | README: `coverageAnalysis.status="unavailable"` | — |
| CS-13 | client-server | Admin | Invite creation (admin/CLI path) | Feature | Backlog | Medium | TBD | TBD | CS-3 | README: "Invite creation is not implemented" | Blocks true e2e signup |
| CS-14 | client-server | Email | Email delivery for forgot-password / notifications | Feature | Backlog | Medium | TBD | TBD | — | README: "No email delivery configured" | Dev returns `debug_token` only |
| CS-15 | client-server | Security | PII-at-rest encryption/masking (PAN, Aadhaar, DOB) | Feature | Backlog | High | TBD | TBD | — | README: "PII at rest is not encrypted/masked" | Plaintext typed columns today |
| CS-16 | client-server | Sessions | `sessions` table for per-device revocation / idle timeout | Feature | Backlog | Medium | TBD | TBD | CS-2 | README: user-level revocation only | Needs Alembic migration |
| CS-17 | client-server | Support | RM-assigned ticket view + WebSocket live updates | Feature | Backlog | Low | TBD | TBD | — | README: deferred; frontend polls | `sender_profile` currently null |
| CS-18 | client-server | Reference | Seed reference/master-data + FAQ rows | Task | Backlog | Low | TBD | TBD | — | README: "Reference data is not seeded" | Later approved data migration |
| CP-4 | client-panel | Auth | Google sign-in | Feature | Backlog | Low | TBD | TBD | — | `signInWithGoogle` returns "not implemented" | Explicit stub |
| CP-5 | client-panel | Docs | Update README (stale: still "frontend-only demo") | Task | Backlog | Low | TBD | TBD | CP-2 | README vs integration commits | — |
| X-2 | cross | Contract | Reconcile frontend marketplace/insurer/KYC/payment routes vs backend (out-of-scope on backend) | Task | Backlog | Medium | TBD | TBD | — | `API_ROUTES` has routes backend defers | Frontend ahead of backend |
| KB-3 | qura-kb | Service | KB service architecture spec | Task | Backlog | Medium | TBD | TBD | KB-2 | — | After scope decision |
| KB-4 | qura-kb | Service | Scaffold KB service (structure, CI, tests) | Task | Backlog | Medium | TBD | TBD | KB-2, KB-3 | — | — |

## Provisional recommendations (inferred — confirm before adopting)

| ID | Repo | Area | Title | Type | Status | Notes |
|---|---|---|---|---|---|---|
| P-CS-1 | client-server | Tests | Add API tests for avatar + KYC upload/download | provisional | Backlog | Code exists (`profile/uploads.py`) but no endpoint tests |
| P-CS-2 | client-server | Tests | Add tests for RM assignment lookup | provisional | Backlog | No RM test file |
| P-CS-3 | client-server | Tests | Exercise real OpenAI extraction path in a sandbox | provisional | Backlog | Only the degraded/unavailable branch is tested |
| P-CP-1 | client-panel | Cleanup | Remove or repurpose unused `document.service.ts` | provisional | Backlog | localStorage demo store, no callers |
| P-CP-2 | client-panel | Data | Decide if nominees need a real backend resource | provisional | Backlog | Currently derived client-side with hardcoded share |

## Infrastructure (added 2026-10-23)

Server and pipeline details are in `03-infra/`. Migration steps are in `05-migrations/2026-10-backends-to-minim1.md`.

| ID | Area | Title | Status | Priority | Owner | Evidence / Notes |
|---|---|---|---|---|---|---|
| INFRA-1 | Server | hs-minim1 built: Colima, Postgres 16, both APIs, launchd boot/deploy/backup | Completed (L2) | High | Himanshu (Claude Code) | `03-infra/servers/hs-minim1.md`; boot path and backup/restore verified 2026-10-23 |
| INFRA-2 | CD | Auto-deploy on push to `main`: add the 3 read-only deploy keys on GitHub | Blocked (human) | High | Himanshu | Keys printed by bootstrap; deployer logs `clone failed` until added |
| INFRA-3 | Ingress | Cloudflare tunnel login + hostnames (`client-api`, `crm-api`) | Blocked (human) | High | Himanshu | `tunnel-setup.sh`; domain to confirm |
| INFRA-4 | Frontend | Client-panel `vercel.json` rewrite `/api/client/*` → tunnel; Vercel env | Open | High | TBD | Required by cookie, CSRF and CSP design; see `03-infra/services/client-server.md` |
| INFRA-5 | Frontend | Move CRM panel Render → Vercel, `API_URL=https://quracrmapi.leadrizz.com` | Open | High | TBD | |
| INFRA-6 | Data | Decide on and run the CRM data copy from Aiven `defaultdb` → `qura_crm` | Done (real data copied, see INFRA-15) | High | Himanshu | Demo data or real? |
| INFRA-7 | Backups | Off-site backup copy (rclone → R2) | Open | High | TBD | `backup.sh` supports `BACKUP_RCLONE_REMOTE` |
| INFRA-8 | Alerts | Deploy failure / service-down notifications (Slack or e-mail) | Backlog | Medium | TBD | |
| INFRA-9 | CRM | Replace `prisma db push` with `prisma migrate` (history + safe migrations) | Backlog | Medium | TBD | |
| INFRA-10 | CRM | Remove the hardcoded JWT fallback secret; stop committing `dist/` | Backlog | Medium | TBD | `src/config.ts` |
| INFRA-11 | Server | Physical reboot test of hs-minim1 | Open | Medium | Himanshu | Daemon boot path already verified without a reboot |
| INFRA-12 | Access | Confirm access to `hsactofit/Qura-crm-server` (laptop credentials got "Repository not found") | Open | High | Himanshu | |
| INFRA-13 | Client API | Upstream: the repo `Dockerfile` should copy `alembic/` + `alembic.ini`; an empty `QURA_CORS_ALLOW_ORIGINS` crashes startup | Backlog | Low | TBD | Worked around in `infra/` |

**CS-9 update (2026-10-23)**: `alembic upgrade head` (0001→0003) ran successfully against a live
Postgres 16 `qura_client` on hs-minim1, and `/health/ready` reports DB `connected`. That is L2 for
schema apply. Constraint and JSONB behaviour under real API traffic is still part of X-1.

### 2026-10-23 — Unified policy platform (portal ↔ CRM)

| ID | Area | Item | Status | Priority | Owner | Notes |
|---|---|---|---|---|---|---|
| X-2 | Product | One DB for portal + CRM, state-based sync both ways (sign-ups, uploads, verification, requests, replies, claims) | Done (L3 e2e on hs-minim1) | High | Claude | [PORTAL_CRM_SYNC](../02-architecture/PORTAL_CRM_SYNC.md) |
| CP-10 | Client panel | Open sign-up, AI policy view, verification badges, renewal/callback/question/claim-help requests, claim filing + timeline, advisor card, needs-attention dashboard; removed fake renew/nominee/schedule actions | Done (browser e2e) | High | Claude | branch `feat/unified-policy-sync` |
| CRM-20 | CRM panel | Portal Inbox, portal-aware verify with client summary, Policy 360, portal badges, My Day reply link | Done (browser e2e) | High | Claude | branch `feat/unified-policy-sync` |
| CS-10 | Client server | Migration 0004, open sign-up, rich extraction, CRM sync, POST /claims, /policies/{id}/request | Done (175 tests + e2e) | High | Claude | |
| CRM-21 | CRM server | Portal sync, /portal API, local document storage, internal doc endpoint, rich extraction | Done (e2e) | High | Claude | |
| INFRA-14 | Infra | Push the four `feat/unified-policy-sync` branches + qura-kb to `main` (otherwise the deployer will redeploy old `main` once deploy keys exist) | Open | **Urgent** | Himanshu | needs approval |
| INFRA-15 | Data | Aiven CRM data → `qura_main.crm` (needs the Aiven connection string) | Done 2026-10-23 | High | Himanshu | |
| INFRA-16 | Infra | Drop legacy `qura_client` / `qura_crm` DBs on hs-minim1 (test data only) | Open | Low | | |
| INFRA-17 | Frontend | Vercel connector is account "Ecode Dash" (GitHub Eecodedash6) with no projects/no access to hsactofit repos | Open | High | Himanshu | connect the right Vercel account or grant access |
| INFRA-18 | Secrets | Fill `QURA_OPENAI_API_KEY`, `QURA_ANTHROPIC_API_KEY` (client) and `OPENAI_API_KEY`, `R2_*`, `SMARTFLO_*`, `ELEVENLABS_API_KEY`, `ANTHROPIC_API_KEY` (CRM) on hs-minim1 | In Progress | High | Himanshu | set by 2026-12-24: the OpenAI and Claude keys of both apps, and the main Smartflo ones; not re-checked: `R2_*`, `ELEVENLABS_API_KEY` |
| X-3 | Product | No email/SMS yet: clients learn about replies via portal notifications only | Open | Medium | | |
| INFRA-19 | Data | Go-live reset: wipe all CRM + portal business data and uploads, delete every CRM login (admins too), create one new Super Admin (`infra/scripts/reset-data.sh <email> "<name>"`, backs up first) | Done 2026-11-24 14:33 IST (all counts 0; only `admin@qurainsure.com` SUPER_ADMIN; backup `predeploy/*20261124-143248*`, also copied off-server) | High | Himanshu | next: create agent logins + assignment matrix; until then new leads go to Unassigned |

### 2026-11-14 — Website enquiries → CRM leads

| ID | Area | Item | Status | Priority | Owner | Notes |
|---|---|---|---|---|---|---|
| SITE-1 | Site | `#contact` enquiry form (name, mobile, email, plan, note; honeypot, per-IP throttle) → `/api/enquiry` → CRM | Done (L3: live on qurainsure.com 2026-11-24, test enquiry became a CRM lead) | High | Claude | key in `src/lib/crm/config.server.ts` |
| CRM-22 | CRM server | `POST /api/v1/public/enquiries` (header `X-Site-Key` = `WEBSITE_LEAD_KEY`): new lead `WEBSITE_INQUIRY` + urgent first-contact task via assignment matrix; repeat enquiry adds a call-back task to the open lead; DNC suppressed | Done (L3: 2026-11-24 live test lead created, source Website inquiry, auto-assigned, follow-up task) | High | Claude | `WEBSITE_LEAD_KEY` set on hs-minim1 and matches the site |
| SITE-2 | Site | Rotate the site key: it is hard-coded in `config.server.ts` (in git). New key → `WEBSITE_LEAD_KEY` (CRM) + `QURA_CRM_SITE_KEY` (site host), drop the hard-coded fallback | Open | Medium | | change both sides together |

### 2026-12-23 — CRM calling suite, team, access, tasks and schedule

Each feature has its own line in the [tracker](CALLING_AND_TEAM_TRACKER.md). Ideas are in [suggestions](SUGGESTIONS.md).

| ID | Area | Item | Status | Priority | Owner | Notes |
|---|---|---|---|---|---|---|
| CRM-23 to CRM-32 | CRM server + panel | Calling suite: calls, log, recordings, transcripts, AI and manager review, live calls, performance, setup | In Progress (server L1, screens L0) | High | Claude | `def2f46`, `7ce1660`; `test:telephony` 63 of 63 on 2026-12-23; needs keys (INFRA-18) and real calls |
| CRM-33 to CRM-45 | CRM server + panel | Reporting line, access, tasks, schedule, leave, reminders, notifications, renewal call list, do-not-call requests, hidden numbers, sign-in rules, handover | In Progress (server L1, screens L0) | High | Claude | `41288c0`, `dbe4274`, `9648ce1`, `f826b57`; `test:team` 182 of 182 on 2026-12-23; needs a person's check |
| CRM-46 | CRM server | My Day and its badge use the server's clock for "today"; Tasks uses India time | Completed (L1) | Medium | Claude | Fixed in `dbe4274` and `f826b57`; `test:team` also passes with the server in UTC |
| CRM-47 | CRM server | `customers.viewAll` read only, new `customers.editAll`, sign-in limit per email and network address, leave approved only from above or with full scope, no leads for a colleague's customer | Completed (L1) | High | Claude | `dbe4274`; `test:team` |
| CRM-48 | CRM server | Automated tests for access rules, leave, tasks, reminders and hidden numbers | Completed (L1) | High | Claude | `scripts/e2e-team.ts` in `dbe4274` |


### 2026-12-23 — Insurance Quotation Desk: open items

The built items are tracked in [CRM_TASK_TRACKER](CRM_TASK_TRACKER.md) (CRM-100 to CRM-119, X-4). These are
the open items that remain.

| ID | Repo | Area | Title | Type | Status | Priority | Owner | Created | Target | Dependencies | Evidence | Notes |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| X-6 | cross | Release | Commit, review, merge and deploy the quotation desk (4 repos; see ROADMAP M12 steps 1–8) | Task | Completed | High | Himanshu | 2026-12-23 | 2026-12-23 | CRM-100 to CRM-119, X-4 | Step 1 done 2026-12-23: committed and pushed on `feat/quotation-desk` in all four repos: `Qura-crm-server` `77a5749`, `Qura-crrm-panel` `9c41efb`, `qura-client-server` `62bf037`, `Qura-client-panel` `7c7086f` | Merged into `main` 2026-12-23 (PRs: Qura-crm-server #1, Qura-crrm-panel #1, qura-client-server #8, Qura-client-panel #1, qura-kb #2) and deployed to UAT; both UAT deploy runs passed. Released to production 2026-12-23 (`prod-live` client server `6a1979f`, CRM server `ac22744` then `251267d`). The release task is done; what is left (Back Office role for real staff, OpenAI key, owner sign-off) is in ROADMAP M12 and [QUOTATION_DESK_BUILD_RECORD](QUOTATION_DESK_BUILD_RECORD.md) |
| CRM-120 | crm-server + crm-panel | Messaging | Send requisitions and customer messages automatically through the WhatsApp Business API (owner declined WhatsApp from the CRM for now, 2026-12-23; see SUG-013) | Feature | Declined | Medium | TBD | 2026-12-23 | TBD | Owner's WhatsApp Business provider account | Today the panel copies text or opens a `wa.me` prefilled link (`quotations/[id]/page.tsx`, `src/lib/quotations.ts` `requisitionText`) | Needs the owner's provider account |
| X-5 | cross | Payments | Online payment links for the chosen quote through a payment gateway | Feature | Blocked | Medium | TBD | 2026-12-23 | TBD | Owner's payment-gateway account | Today a portal pick only opens a "collect payment" task (`Qura-crm-server/src/services/clientSync.ts`) | Needs the owner's provider account |
| CRM-121 | crm-server | Quote reading | Quote reading is weaker without an AI key (falls back to basic text rules and shows a "please check" warning) | Issue | Completed on hs-minim1 (L1, 2026-12-24, `b331399`); pseb keys not checked | Medium | TBD | 2026-12-23 | TBD | INFRA-18 | `src/services/quoteExtractor.ts` (`readerConfigured()`, fallback to `readWithRules`) | Set `ANTHROPIC_API_KEY`, and `OPENAI_API_KEY` as backup, on pseb; try quotes from more insurers |
| CRM-122 | crm-server | Display | Insurer names in CRM-written notes appear as upper-case codes (e.g. "TATA AIG" from `TATA_AIG`) instead of the display name: portal-choice notes and quote-expiry notes | Bug | Backlog | Low | TBD | 2026-12-23 | TBD | — | `src/services/clientSync.ts` and `src/services/quoteReminders.ts` use `insurerId.replace(/_/g, ' ')`; the panel shows display names via `insurerName()` in `src/lib/quotations.ts` | Cosmetic |
| CRM-123 | crm-panel | Code quality | Pre-existing lint pattern: `setState` called inside `useEffect` (React "set-state-in-effect" rule) across panel pages | Task | Backlog | Low | TBD | 2026-12-23 | TBD | — | `npx eslint src` on 2026-12-23: 28 `react-hooks/set-state-in-effect` errors (45 problems in all); `next build` still passes | Mostly older pages (accounts, leads, claims, portal, renewals, Header, ClickToCallModal...); the new `quotations/new/page.tsx` also hits it once |

### 2026-12-23 — CRM record lifecycle

One row per group. Every issue is in the [CRM record lifecycle tracker](CRM_LIFECYCLE_TRACKER.md), with
the test results. Automatic tests pass on the released version (2026-12-23). The independent review found 18
problems, 17 of them fixed. The real AI model has never been tried with this
build. Everything marked Completed is live since 2026-12-23. Decisions: [ADR-004](../06-decisions/ADR-004-record-lifecycle.md).

| ID | Area | Item | Status | Priority | Owner | Notes |
|---|---|---|---|---|---|---|
| CRM-L-01 to 09 | Leads | Edit, archive, 30-day bin, merge, "Not a real lead" and "Duplicate", closing a lead closes its deals | Completed (L1) | TBD | TBD | live since 2026-12-23 |
| CRM-L-10 to 17 | Customers and contacts | Edit, archive, pages, add and correct contacts | Completed (L1) | TBD | TBD | live since 2026-12-23 |
| CRM-L-18 to 23 | Policies | Edit, cancel or lapse with a reason, expire by themselves | Completed (L1) | TBD | TBD | live since 2026-12-23 |
| CRM-L-24 to 28 | Deals | Edit, reason and date when lost | Completed (L1) | TBD | TBD | live since 2026-12-23 |
| CRM-L-29 to 31 | Claims | Edit, Withdrawn, remove a document | Completed (L1) | TBD | TBD | live since 2026-12-23 |
| CRM-L-32 to 36 | Service requests and complaints | New pages and endpoints | Completed (L1) | TBD | TBD | live since 2026-12-23 |
| CRM-L-37 to 43 | Users, roles, tasks, schedule | Screens for what the server can already do | Completed (L1) | TBD | `feat/team-access-schedule` (separate session) | listed here for completeness |
| CRM-L-44 to 48 | Shared UX | Customer search, confirm window, clear states, labels, Suggestions page | Completed (L1) | TBD | TBD | live since 2026-12-23 |
| CRM-L-49 | Client portal | Portal shows a withdrawn claim as closed | Completed (L1) | TBD | TBD | `qura-client-server`; deploy it before claims of portal clients are withdrawn |
| CRM-L-50 to 54 | Reports | Win rate, lost count, open deals and active policies counted correctly | Completed (L1) | TBD | TBD | live since 2026-12-23 |
| CRM-L-55 | Audit trail | All record types, plus action and date, in the filter | Completed (L1) | TBD | TBD | live since 2026-12-23 |
| CRM-L-56 to 58 | Import | Sheets with any column names, lead source, no repeats | Completed (L1) | TBD | TBD | live since 2026-12-23; AI matching not tried with the real model |
| CRM-L-59 to 61, 71 to 73 | Policy upload | Several PDFs at once, check before saving, wrong document, move a policy | Completed (L1) | TBD | TBD | live since 2026-12-23; reading not tried with the real model |
| CRM-L-62 to 70 | Access | Employees never see a colleague's records; handover closes access | Completed (L1) | TBD | TBD | live since 2026-12-23; 1037 checks over 162 endpoints pass |
| CRM-L-74 | Client portal | Renewal with the same policy number | Completed (L1) | TBD | TBD | both servers live since 2026-12-23 |
| CRM-L-75 to 94 | All | Fixes for what the independent review found | Completed (L1) | TBD | TBD | live since 2026-12-23; `scripts/e2e-review.ts` 82 of 82, `scripts/e2e-portal-sync.ts` 67 of 67 |
| CRM-L-98 | Policies | The last leftovers of the "verify policy" step are gone | Completed (L1) | TBD | TBD | live since 2026-12-23 |
| CRM-L-95 | Policies | Customer match by vehicle number reads whole tables | Open | TBD | TBD | needs a stored, indexed registration number |
| CRM-L-96, 97 | Client portal | Renewal deal stays at its first stage; two renewals between syncs keep only the latest | Open | TBD | TBD | smaller items |
| X-7 | CRM, portal | Try the real AI model on real sheets and policy PDFs | In Progress | TBD | TBD | quotes and policies tried 2026-12-24 on a few documents ([results](../02-architecture/PORTAL_CRM_SYNC.md#ai-policy-reading)); Excel sheets not yet |
| X-8 | CRM server | No npm command for four test scripts | Open | TBD | TBD | today: `npx ts-node scripts/e2e-lifecycle.ts`, also `e2e-isolation`, `e2e-portal-sync`, `e2e-review` |
| X-9 | Docs | Demo logins in the [demo walkthrough](../08-runbooks/CRM_DEMO_WALKTHROUGH.md): not confirmed that the people are fictional | Open | TBD | TBD | unconfirmed; left as they are |
