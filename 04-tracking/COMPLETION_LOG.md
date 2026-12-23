# Qura Ecosystem — Completion Log

Verified completed work with actual (evidence-backed) completion dates. A commit
alone is not treated as completion; each entry records the highest verification
level reached (see `00-overview/STATUS_RULES.md`). Target/planned dates live in
`ROADMAP.md`, not here.

Last verified: 2026-10-20 (CRM section added 2026-12-23)

## Important caveat on dates

All git commit dates in both portal repositories cluster on **2026-09-10**
(initial frontend demo) and **2026-10-20** (everything else). Completion dates
below are the git commit dates for the evidence commit. They reflect when code
landed, not necessarily when a feature was accepted by the senior. No independent
acceptance (L3) dates were found.

## Completed items

| Item | Repo | Completed (evidence date) | Verification | Evidence | Notes |
|---|---|---|---|---|---|
| Backend foundation (Phase 1) | client-server | 2026-10-20 | L1 (fake DB) | Commit `1c1a638`; 173 tests pass | — |
| Schema + Alembic initial + DB guard (Phase 2) | client-server | 2026-10-20 | L1 offline | Commit `1c1a638`; `test_models_metadata`, `test_migration` | Live DB apply NOT verified |
| Auth + session + CSRF (Phase 3) | client-server | 2026-10-20 | L1 (fake DB) | Commit `1c1a638`; `test_auth_*` | — |
| Profile + settings | client-server | 2026-10-20 | L1 (fake DB) | `test_profile_api.py` | — |
| Core client APIs (Phase 4) | client-server | 2026-10-20 | L1 (fake DB) | Commit `1c1a638` + API tests | Coverage analysis partial by design |
| Security-header + CSRF regression tests | client-server | 2026-10-20 | L1 | Commit `0ae39fb` | — |
| Policy upload/extract/track/confirm/download | client-server | 2026-10-20 | L1 (fake DB) | Commit `dc879f4`; `test_policies_operations.py`, `test_policies_storage.py` | Real AI extraction path NOT verified; 501 status is an honest stub |
| kyc_documents + verification backfill migrations | client-server | 2026-10-20 | Structure only | Commit `dc879f4`; migrations 0002, 0003 | Live apply NOT verified |
| Frontend client-portal UI | client-panel | 2026-09-10 | L0 (demo) | Commit `58baa37` | Full UI across all pages |
| Phase 5 backend integration (unified client, proxy, env) | client-panel | 2026-10-20 | L1 | Commit `98725d6`; `api.test.ts` | Live e2e NOT verified |
| Policy upload/preview/download wired to backend | client-panel | 2026-10-20 | L0/L1 | Commit `0c22201` | Live e2e NOT verified |
| Central project-tracking docs | qura-kb | 2026-10-20 | L1 (this deliverable) | This docs set | — |

## Written but not complete (2026-12-23)

Listed so the work is on record. These are **not** completed items: nothing is pushed, deployed or tried with real
accounts.

| Item | Repo | Code landed (local) | Verification | Evidence | Notes |
|---|---|---|---|---|---|
| CRM calling suite (CRM-23 to CRM-32) | CRM server, CRM panel | 2026-12-23 | L1 server, L0 screens | Commits `def2f46`, `7ce1660`; `test:telephony` 63 passed, 0 failed | Stand-ins only, no real call |
| CRM team, access, tasks, schedule (CRM-33 to CRM-48) | CRM server, CRM panel | 2026-12-23 | L1 server, L0 screens | Commits `41288c0`, `dbe4274`, `9648ce1`, `f826b57`; `test:team` 182 passed, 0 failed | Screens clicked through locally by Claude, not yet checked by a person |

Status per feature: [tracker](CALLING_AND_TEAM_TRACKER.md).

## Automated test evidence (captured 2026-10-20)

- **client-server**: `pytest -q` → **173 passed** (7 warnings) against the
  in-memory fake DB layer. 22 test files, ~170 `def test_` functions.
- **client-panel**: `vitest run` → **27 passed** across 4 files
  (`api.test.ts`, `insurance.service.test.ts`, `demoApi.test.ts`,
  `example.test.ts`).

## Explicitly NOT verified (do not mark complete)

- Live PostgreSQL migration apply and real constraint/JSONB/UUID behaviour.
- End-to-end SPA ↔ backend ↔ live DB flow.
- Avatar and KYC upload/download endpoints (no API tests).
- RM assignment lookup (no tests).
- Real OpenAI-compatible extraction call (tests run with extraction unconfigured).

## Senior-reported manual check (unverified by evidence here)

The senior reported personally checking policy **upload and download**. This is
recorded as a reported `L2` for the policy upload/download flow, but it is **not
independently verifiable from the repository** and no environment/run log was
found. Confirm scope (which repo/build, demo vs live backend, live DB or fake)
before treating it as accepted.

## 2026-12-23 — Insurance Quotation Desk (merged into `main`, live on UAT and in production)

This entry records work that was **built and checked, but is not complete** under STATUS_RULES: it is committed
and pushed on branch `feat/quotation-desk` in all four repos (`Qura-crm-server` `77a5749`, `Qura-crrm-panel`
`9c41efb`, `qura-client-server` `62bf037`, `Qura-client-panel` `7c7086f`), and later the same day merged into `main` on 2026-12-23 (CRM server `d199814`, CRM panel `87afaca`, portal server `6a1979f`, portal panel `c10095d`) and deployed to UAT; in production since 2026-12-23 (`prod-live`: portal server `6a1979f`, CRM server `ac22744`). The items are tracked as `In Progress` in
[CRM_TASK_TRACKER](CRM_TASK_TRACKER.md) (CRM-100 to CRM-119, X-4). Move them to the completed table above
only after the production deploy and the owner's sign-off.

While merging, one bug from combining the two lines of work was found and fixed (`d199814` includes `0752da4`):
the recent-uploads list (`GET /documents/pending`) showed managers nothing, because Prisma's `account: {}` inside an
`OR` matches no rows. The `OR` is now added only when the person's customer scope is not empty.

**What was built**
- **CRM quotation desk** (`Qura-crm-server` + `Qura-crrm-panel`, branch `feat/quotation-desk`). An employee
  raises a quotation request. It is auto-assigned to a back-office person (new role `BACK_OFFICE`). Back
  office forwards it to insurer WhatsApp groups (copy text or open WhatsApp), records which insurers were
  asked, and uploads each quote PDF (figures read automatically). Then it sends a Qura-branded comparison
  sheet. The employee shares it with the customer and records the customer's answer, until the request is
  converted (new policy filed, old one `superseded`, account becomes `CLIENT`) or lost.
- A thread of events on each request, a master tracker with turnaround columns and CSV export, and an
  Insights dashboard (workload, desk vs insurer time, insurer scorecard, by employee and branch, delay
  reasons, customer response, business won and commission, why customers did not buy).
- Add-on chooser with matching per insurer, duplicate-request warning (45 days), office-hours turnaround,
  quote "valid until" reminders, remark templates, saved-policy reuse, and "Get quotes" / "Request
  quotation" from Renewals and My Day.
- The "verify policy" step was removed. Uploaded policies are saved at once.
- **Client portal quote pick** (`qura-client-server` + `Qura-client-panel`, branch `feat/quotation-desk`,
  `62bf037` / `7c7086f`): new table `client.quote_choices` (Alembic `0008_quote_choices`, after `0007_phone_verified_at`), `GET /api/client/quotes`,
  `POST /api/client/quotes/{request_id}/choose`, a "My Quotes" page. The CRM imports each pick once.

**Checks run on 2026-12-23 (by a Claude Code session; re-run after the last fixes, on the committed code)**

| Check | Result | Notes |
|---|---|---|
| CRM API smoke test (fresh throwaway Postgres, production role layout) | 54/54 passed | One-off script, not saved in the repo |
| Portal → CRM end-to-end (production role layout: `qura_client` / `qura_crm` read-only across schemas) | 18/18 passed | One-off script, not saved in the repo |
| Duplicate policy on upload | Passed | A staff upload whose policy number belongs to another customer is refused (409 `DUPLICATE_POLICY`, nothing stored); a same-customer re-upload links the same policy |
| Quote-expiry reminder | Passed | Created once per offer and date (`quoteReminders.ts` checks offer id and date) |
| Browser checks: requisition form, request detail, comparison sheet, portal My Quotes | Passed | Done by Claude Code, not a named person, so not a human `L2` |
| `Qura-crm-server` `tsc` | OK | No unit tests in this repo |
| `Qura-crrm-panel` `next build` | OK | No tests in this repo |
| `Qura-client-panel` `tsc` + `vite build`; `vitest` | OK; **31 passed** | On the committed branch. Includes `src/services/quote.service.test.ts` (3 tests) |
| `qura-client-server` `ruff`; `pytest` | OK; **253 passed** + **9 new passed** | 253 on the merged code (with latest `main`) before the new tests; then the 9 new tests in `tests/test_quotes_api.py` passed. Fake DB layer (see STATUS_RULES); migration / metadata tests updated for `0008` |

**Update, end of 2026-12-23**: deployed to UAT and production (pseb `algoclient2`): the deploy runs applied
`alembic upgrade head` and `prisma db push`, passed the health check and set the live tag. Production: client server
`6a1979f`, CRM server `ac22744`, then `251267d` (assignment fallback: desk people → Back Office → manager → admin).
After the merge: team suite 182/182, telephony 63/63, smoke 54/54, portal pick 17/18 (the miss is the script's own
total-commission figure). The check scripts are now saved in `tests/quotation-desk/`. Full story: [QUOTATION_DESK_BUILD_RECORD](QUOTATION_DESK_BUILD_RECORD.md).

**Not verified yet**: real insurer quote PDFs with and without an OpenAI key, use by a real back-office person,
and acceptance by the owner (`L3`).
