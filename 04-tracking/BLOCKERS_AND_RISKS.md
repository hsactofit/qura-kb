# Qura Ecosystem — Blockers and Risks

Unresolved blockers, risks and decisions the senior needs to make. Status
vocabulary in `00-overview/STATUS_RULES.md`.

Last verified: 2026-10-20

## Blockers (stop progress until resolved)

| ID | Area | Blocker | Impact | Needed to unblock |
|---|---|---|---|---|
| B-1 | qura-kb (KB-2) | KB service scope/stack/integration not decided | KB service cannot be designed or scaffolded | Senior decision on scope, stack, and portal integration |
| B-2 | client-server (CS-9) | No live `qura_*` PostgreSQL has been migrated/verified | Real schema/constraint/JSONB/UUID behaviour unproven; blocks e2e | Provision a `qura_*` DB and run `alembic upgrade head` + checks |
| B-3 | cross (CS-13) | Invite creation (admin path) not implemented | True end-to-end signup can't run without a seeded invite | Implement admin/CLI invite creation or seed invites |
| B-4 | cross (CS-14) | Email delivery not configured | Forgot-password / notifications can't deliver outside dev (`debug_token`) | Configure an email provider |

## Risks

| ID | Area | Risk | Likelihood/Impact | Mitigation |
|---|---|---|---|---|
| R-1 | Verification | "Tests pass" is against an in-memory fake DB, not live Postgres | Med / High | Run live DB integration before claiming done (B-2) |
| R-2 | Contract drift | Frontend `API_ROUTES` include marketplace/insurer/KYC/payment routes the backend defers | Med / Med | Reconcile and mark unsupported routes (X-2) |
| R-3 | Security — PII | PAN/Aadhaar/DOB stored as plaintext typed columns | Med / High | Column-level encryption/masking (CS-15) before real PII |
| R-4 | Security — sessions | Revocation is user-level only (no per-device, no idle timeout) | Low / Med | Add `sessions` table (CS-16) |
| R-5 | Docs drift | client-panel README still says "frontend-only demo" though it is backend-wired | High / Low | Update README (CP-5) |
| R-6 | Dates | All commit dates cluster on two days; no acceptance (L3) dates exist | — / Med | Record senior acceptance explicitly going forward |
| R-7 | Branching | Both portal repos have unmerged `phase-6-7-testing-and-db-integration` ahead of `main` | Low / Med | Confirm merge/release intent |
| R-8 | External dep | Quote and policy reading depends on Claude, with OpenAI as backup | Low / Med | Portal falls back to manual entry, CRM to basic text rules with a warning (they can pick a wrong premium) |
| R-9 | CRM calls — privacy | Recordings are kept with no end date, and the audio can contain card, OTP and Aadhaar numbers even though the transcript hides them | Med / High | Decide how long to keep recordings and how customers are told (SUG-001, SUG-002 in [suggestions](SUGGESTIONS.md)) before going live |

## Decisions required from the senior

1. KB service: scope, stack, and whether it integrates with the portal (B-1).
2. Target dates for Phase 6–7 (live DB + e2e) and deferred features — all `TBD`.
3. Priority/sequence of deferred backend features (claims submit, invoices,
   coverage engine, admin invites, email, PII encryption, sessions table).
4. Whether marketplace/insurer/KYC/payment belong in Qura's backend scope or stay
   frontend-only for now (X-2).
5. Confirmation of the reported manual policy upload/download check: which
   build, demo vs live backend, and whether against a live DB.
6. Owners for currently-unowned items (most `TBD`).

## Conflicting / missing information (flagged, not resolved)

- **Frontend README vs code**: README describes a fictional demo; code is wired
  to a real backend behind `VITE_DEMO_MODE`. Treated as README being stale.
- **Phase numbering**: backend README documents Phases 1–4; the latest commit and
  the active branch imply Phases 5–7 (integration, uploads, DB/testing) without a
  README update. No single authoritative phase definition exists in-repo.
- **Senior's reported checks vs evidence**: reported upload/download verification
  could not be independently confirmed from the repositories.
- **No external issue tracker**: the repos have no GitHub Issues; all IDs in
  `ISSUE_REGISTER.md` are internal to this register.

## 2026-12-23 — Insurance Quotation Desk

See [CRM_TASK_TRACKER](CRM_TASK_TRACKER.md) (CRM-100 to CRM-119, X-4) and [ROADMAP](ROADMAP.md) M12.

### Blockers

| ID | Area | Blocker | Impact | Needed to unblock |
|---|---|---|---|---|
| B-5 | CRM-120 | No WhatsApp Business API account (owner declined WhatsApp from the CRM for now, 2026-12-23: not an active blocker) | Messages to insurer groups and customers are sent by hand (copy text or `wa.me` link) | Owner sets up a WhatsApp Business provider account |
| B-6 | X-5 | No payment-gateway account | No online payment link; staff collect payment by hand after the customer picks a quote | Owner sets up a payment-gateway account |

### Risks

| ID | Area | Risk | Likelihood/Impact | Mitigation |
|---|---|---|---|---|
| R-9 | Merge conflicts (**closed 2026-12-23**: resolved when merging the latest `main` into `feat/quotation-desk`) | Two other sessions are changing the same files: a calling suite (worktrees `Qura-crm-server-calling`, `Qura-crrm-panel-calling`) and record-lifecycle fixes (lead archive/merge, policy auto-expiry, deal closing). Expect conflicts in `prisma/schema.prisma`, `src/routes/users.ts`, `src/services/clientSync.ts`, `admin/page.tsx`, `TaskQueue.tsx`, `Sidebar.tsx`. Policy auto-expiry must leave `superseded` policies alone (a converted quotation marks the old policy `superseded`) | High / Medium | Merge one branch at a time; re-run `tsc`, `next build` and the smoke checks after each merge; check the auto-expiry query skips `superseded` |
| R-10 | Deploy order | The portal migration `0008_quote_choices` (after `0007_phone_verified_at`) must run before the CRM can import portal quote picks. Both sides check first and skip quietly if the other side's tables are missing (CRM `clientSync.ts` checks for `client.quote_choices`; portal `app/modules/quotes/service.py` `crm_quotes_ready` checks for `crm.quote_requests` / `crm.quote_offers`). So the wrong order does not crash, but picks are not imported and "My Quotes" stays empty until both are in place | Medium / Low | Run `alembic upgrade head` (client server) and `npm run db:push` (CRM) in the same release; check one pick end to end after deploy |
| R-11 | Uncommitted work (**closed 2026-12-23**: merged into `main`; the smoke, portal and fallback check scripts are saved in `tests/quotation-desk/`) | Was: all quotation-desk code uncommitted, portal changes sitting on `main`. Now committed and pushed on branch `feat/quotation-desk` in all four repos (`77a5749`, `9c41efb`, `62bf037`, `7c7086f`), so it can no longer be lost by a reset or half-shipped by an auto-deploy of `main`. Left over: the 54/54 and 18/18 check scripts are still one-off and not saved in any repo (the portal now has 9 saved API tests in `tests/test_quotes_api.py`). The remaining main risk is merge conflicts, see R-9 and R-13 | Low / Medium | Save the smoke and end-to-end scripts in the repos as tests |
| R-13 | Branch drift (**closed 2026-12-23**: merged into `main` after bringing in the latest `main`; suites re-run) | `feat/quotation-desk` was not merged while `main` keeps moving (other sessions' work). The longer it waits, the bigger the conflicts, and migration numbers can clash again (the portal migration was already renumbered from `0007` to `0008` because `main` added `0007_phone_verified_at`) | Medium / Medium | Open PRs and merge soon (X-6); before merging, rebase or merge the latest `main`, check `alembic heads` shows one head, and re-run `tsc`, `next build`, `pytest`, `vitest` and the smoke checks |
| R-12 | Schema push | The CRM uses `prisma db push` with no migration history (INFRA-9). The new tables and columns are additive, but a push against a DB changed by another branch could try to drop columns | Medium / High | Back up before `npm run db:push`; read Prisma's warnings before accepting |
