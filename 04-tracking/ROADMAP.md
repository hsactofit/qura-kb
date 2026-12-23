# Qura Ecosystem — Roadmap

Planned work, milestones, dependencies and target dates across the three Qura
repositories. Target dates are separate from actual completion (see
`COMPLETION_LOG.md`). Use `TBD` where no date is agreed. Status vocabulary is in
`00-overview/STATUS_RULES.md`.

Last verified: 2026-10-20 (M10 and M11 added 2026-12-23)

## Milestones

| Milestone | Scope | Status | Target | Actual | Evidence |
|---|---|---|---|---|---|
| M1 Backend foundation + schema (Phases 1–2) | client-server | Completed | — | 2026-10-20 | Commit `1c1a638` |
| M2 Auth + profile (Phase 3) | client-server | Completed | — | 2026-10-20 | `test_auth_*`, `test_profile_api` |
| M3 Core client APIs (Phase 4) | client-server | Completed | — | 2026-10-20 | Commit `1c1a638` + tests |
| M4 Frontend UI | client-panel | Completed | — | 2026-09-10 | Commit `58baa37` |
| M5 Frontend↔backend integration (Phase 5) | cross | Completed (code); e2e not verified | — | 2026-10-20 | Commits `98725d6`, `0c22201` |
| M6 Policy documents + uploads (upload/extract/download, avatar, KYC, RM) | cross | Completed (code, L1); runtime not verified | — | 2026-10-20 | Commit `dc879f4` |
| M7 Live DB + end-to-end verification (Phases 6–7) | cross | In Progress | TBD | — | Active branch `phase-6-7-testing-and-db-integration`; no e2e evidence |
| M8 Deferred portal features (claims submit, invoices, coverage engine, admin invites, email, PII encryption, sessions table) | client-server | Planned/Backlog | TBD | — | README deferred list |
| M9 KB service definition + scaffold | qura-kb | Blocked (needs scope decision) | TBD | — | Near-empty repo |
| M10 CRM calling suite (Smartflo, transcripts, AI review) | CRM server + panel | In Progress: tested with stand-ins; no real call yet | TBD | — | Commits `def2f46`, `7ce1660`; local, not pushed |
| M11 CRM team, access, tasks and schedule | CRM server + panel | In Progress: written and tested locally; not checked by a person | TBD | — | Commits `dbe4274`, `f826b57`; local, not pushed |
| M12 Insurance Quotation Desk (CRM + portal quote pick) | cross | In Progress (merged into `main` 2026-12-23, live on UAT; in production since 2026-12-23) | TBD | — | [CRM_TASK_TRACKER](CRM_TASK_TRACKER.md) CRM-100 to CRM-119, X-4 |

M11 is built on M10, so M10 merges first. Details and the go-live list: [tracker](CALLING_AND_TEAM_TRACKER.md). New ideas:
[suggestions](SUGGESTIONS.md).

## Dependency graph (milestone level)

```
M1 ─► M2 ─► M3 ─► M5 ─┐
              M4 ─────┤► M5 ─► M6 ─► M7 ─► (production readiness)
                                     │
                                     └─► M8 (deferred features, parallelizable)

M9 (KB service) depends on a senior scope decision; largely independent of M1–M8,
   but its project-tracking role references their status.
```

## Phase 6–7 (current focus) — testing and DB integration

Target dates: **TBD**. Work items:
- CS-9: apply + verify Alembic migrations on a live `qura_*` PostgreSQL.
- X-1: end-to-end verification of SPA ↔ backend ↔ live DB.
- P-CS-1/P-CS-2/P-CS-3: fill test gaps (avatar/KYC, RM, real extraction).
- CP-5: update the stale frontend README.
- X-2: reconcile frontend routes that the backend defers.

## Deferred portal features (M8 — Backlog/Planned, all target TBD)

Claim submission + document upload (CS-10), transaction invoices (CS-11),
coverage/plan engine (CS-12), admin invite creation (CS-13), email delivery
(CS-14), PII-at-rest encryption/masking (CS-15), `sessions` table (CS-16), RM
view + WebSocket (CS-17), reference/FAQ seeding (CS-18), Google sign-in (CP-4).

## KB service (M9 — Blocked, target TBD)

Blocked on KB-2 (scope/stack decision). Then KB-3 (architecture spec) and KB-4
(scaffold). Current agreed scope is architecture + project tracking only;
insurance knowledge features are explicitly deferred.

## Cross-repository dependencies

- Frontend features depend on the backend `/api/client` contract (CP-2, CP-3 → CS-3/CS-5/CS-7).
- End-to-end verification (X-1) depends on a live DB (CS-9).
- Full signup e2e depends on admin invite creation (CS-13).
- Frontend marketplace/insurer flows depend on backend features currently out of
  scope (X-2) — a frontend-ahead-of-backend gap.
- KB service work (M9) depends on senior decisions, not on portal code.

## Known unknowns (target dates)

Every forward-looking target date in this roadmap is **TBD** — no agreed dates
were found in the repositories or provided by the senior. See
`BLOCKERS_AND_RISKS.md` for the decisions needed to set them.

## Insurance Quotation Desk (M12, added 2026-12-23)

Built and checked locally on 2026-12-23 (see [COMPLETION_LOG](COMPLETION_LOG.md)); committed and pushed the same day on
branch `feat/quotation-desk` in all four repos, then merged into `main` on 2026-12-23 (CRM server `d199814`, CRM panel `87afaca`, portal server `6a1979f`, portal panel `c10095d`) and deployed to UAT; in production since 2026-12-23 (`prod-live`: portal server `6a1979f`, CRM server `ac22744`, then `251267d` with the assignment fallback). Full record: [QUOTATION_DESK_BUILD_RECORD](QUOTATION_DESK_BUILD_RECORD.md). Remaining steps, in
order. Target dates are **TBD**.

| Step | What to do | Status | Tracking |
|---|---|---|---|
| 1 | Commit and push the work on `feat/quotation-desk` in all four repos (`Qura-crm-server` `77a5749`, `Qura-crrm-panel` `9c41efb`, `qura-client-server` `62bf037`, `Qura-client-panel` `7c7086f`) | Done (2026-12-23) | X-6, R-11 |
| 2 | Open pull requests, review and merge `feat/quotation-desk` in the four repos (expect conflicts with the calling-suite and record-lifecycle work; bring in the latest `main` first) | Done (2026-12-23): latest `main` merged in first; team suite 182/182, telephony 63/63, quotation smoke 54/54 on the merged code | X-6, R-9, R-13 |
| 3 | Deploy the client server first and run `alembic upgrade head` (migration `0008_quote_choices` adds `client.quote_choices`) | Done on UAT (2026-12-23, deploy run applied it); production done 2026-12-23 | R-10 |
| 4 | Deploy the CRM server and run `npm run db:push` (Prisma `db push`; there is no migrations folder) | Done on UAT (2026-12-23); production done 2026-12-23 | INFRA-9 |
| 5 | One-off: run `scripts/close-verify-tasks.ts` in `Qura-crm-server` to close the old "Verify policy" tasks | Open | CRM-108 |
| 6 | In the CRM, open Admin → Quotation desk and set: assignees, TAT hours, office hours and work days, default insurers, branches, commission rates. Give back-office staff the `BACK_OFFICE` role and set each user's branch | Optional since `251267d`: with no setup, requests go to Back Office, else a manager, else an admin. Still Open: give real staff the `BACK_OFFICE` role | CRM-107, CRM-112, CRM-115 |
| 7 | Set the AI keys on the CRM server for quote reading (`ANTHROPIC_API_KEY`, and `OPENAI_API_KEY` as backup) | Done on hs-minim1 (2026-12-24); Open on pseb | CRM-121, INFRA-18 |
| 8 | Try it with real insurer quote PDFs and a real back-office person, then get the owner's sign-off (`L2` → `L3`) | Open | — |
| 9 | Send WhatsApp messages automatically through the WhatsApp Business API (today: copy text or `wa.me` links) | Declined for now by the owner (SUG-013) | CRM-120 |
| 10 | Online payment links through a payment gateway | Blocked (needs the owner's provider account) | X-5 |

Ideas and requests from users go in the suggestions backlog: [SUGGESTIONS](SUGGESTIONS.md).
