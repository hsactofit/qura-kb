# Quotation desk: build and release record (2026-12-23)

One page for everything about the quotation desk work: what the owner asked for, what was decided, what was built,
how it was released, what went wrong, and how to check it again. The details live in the linked pages; this page
ties them together.

Status: **merged, live on UAT and in production.** Not yet `L3` (owner's sign-off after real use).

## 1. What the owner asked for

In the owner's words, summarised:

1. A quotation module for the CRM, built from the client's requirement: an employee raises a requisition → back
   office → insurers → quotes → a Qura-branded comparison → customer follow-up, with a tracker and turnaround times.
   Reference material (sample quotes, policies, the requirement) was in the owner's `Todo` folder.
2. **"Super simple, easy and workable"** for the back office and all the back-and-forth.
3. **Never say a policy needs verifying.** Whether the client uploads it in the portal or an employee uploads it in
   the CRM, it is saved at once.
4. **If a policy is already saved, don't ask for it again.** Reuse it.
5. **Motor add-ons:** if a customer wants, say, 5 add-ons, let the employee pick which ones, and show what each insurer
   actually gives.
6. Research and suggest more features, then build the agreed ones (the owner agreed to all the suggestions).
7. Track everything and save it to this KB, open for suggestions from anyone. Use several specialised agents to go faster.
8. Commit, handle the incoming changes from other work, use the `hsactofit` GitHub login, and do it all without the
   owner having to step in.
9. **No co-author lines on commits.**
10. Merge it ("I do not want to be in this"), then put it live, all of `main`.
11. Both servers deploy automatically, so **no manual admin setup** should be needed for the desk to work.

## 2. Decisions

| Decision | Why | Where |
|---|---|---|
| New role `BACK_OFFICE`; requests go to the least-busy desk person | One clear owner for each request | [ADR-003](../06-decisions/ADR-003-quotation-desk.md) |
| Removed the "verify policy" step everywhere (staff and portal uploads) | Owner's rule 3 | CRM-108 |
| "Use this policy" reuses a saved policy instead of a new upload | Owner's rule 4 | CRM-109 |
| Add-on chooser: "Had last year" vs "Wants this year"; per insurer "All N wanted" / "Missing N" | Owner's rule 5 | CRM-110 |
| WhatsApp by copy text or `wa.me` link, not the WhatsApp Business API | Owner declined the API for now | CRM-120, SUG-013 |
| Online payment links left out | Needs the owner's payment-gateway account | X-5 |
| Turnaround counted in office hours only (10:00–19:00, Mon–Sat by default) | Fair TAT for the desk | CRM-112 |
| **Assignment fallback:** designated desk people → anyone with `BACK_OFFICE` → a manager → an admin | Owner's rule 11: with no setup, a request must never wait with nobody | `pickDeskAssignee` in `Qura-crm-server/src/services/quoteDesk.ts`; [guide](../08-runbooks/QUOTATION_DESK_GUIDE.md) |
| Ship **all** of `main` to production, including the other sessions' calling suite, team access and record-lifecycle work | Owner chose "Yes, all of main" | Release table below |
| `prod-live` is only fast-forwarded, never forced, and only on the owner's go-ahead | Production safety | [server page](../03-infra/servers/pseb-algoclient2.md) |

## 3. What was built

Full feature list with file paths: [CRM_TASK_TRACKER](CRM_TASK_TRACKER.md) (CRM-100 to CRM-119, X-4). Design:
[QUOTATION_DESK](../02-architecture/crm/QUOTATION_DESK.md). How staff use it:
[QUOTATION_DESK_GUIDE](../08-runbooks/QUOTATION_DESK_GUIDE.md). Ideas: [SUGGESTIONS_QUOTATION_DESK](SUGGESTIONS_QUOTATION_DESK.md).

In short: requisition form, back-office workflow with quote PDF reading, Qura-branded comparison sheet, customer
follow-up up to convert or lost, master tracker with TAT and CSV, Insights dashboard (workload, insurer scorecard,
commission, lost reasons), add-on chooser, duplicate-request warning, quote-expiry reminders, remark templates,
WhatsApp share text, saved-policy reuse, portal "My Quotes" pick, and the assignment fallback.

## 4. Release history

| When (2026-12-23) | What | Commits | Result |
|---|---|---|---|
| Commit and push | Branch `feat/quotation-desk` in four repos | crm-server `77a5749`, crm-panel `9c41efb`, client-server `62bf037`, client-panel `7c7086f` | Pushed |
| Bring in latest `main` | Merged `origin/main` into the CRM branches; conflicts resolved | crm-server `b6cad39`, crm-panel `affe13f` | Suites re-run (section 6) |
| Bug fix found while merging | Recent uploads list showed managers nothing | crm-server `0752da4` | Fixed (section 5) |
| Pull requests merged | Qura-crm-server #1, Qura-crrm-panel #1, qura-client-server #8, Qura-client-panel #1, qura-kb #2 | crm-server `d199814`, crm-panel `87afaca`, client-server `6a1979f`, client-panel `c10095d`, kb `9d0d604` | UAT auto-deployed; panels deployed by Vercel |
| First production release | `prod-live` fast-forwarded in both servers | client-server `6a1979f`, crm-server `ac22744` | Deploy runs: health OK, live tag set |
| Assignment fallback | Qura-crm-server PR #2 | crm-server `251267d` | UAT OK |
| Second production release | CRM `prod-live` → `251267d` (also carries record lifecycle: archive/restore, Excel lead import, bulk policy upload; and the test call) | crm-server `251267d` | Deploy run 51287222592: "OK live tag" |
| KB | PRs #3, #4, #5, and this record | — | Merged |

The production and UAT addresses cannot be reached from the developer's Mac, so deploys were confirmed from the
GitHub Actions deploy log (`gh run view --log`, look for `OK live tag`). The Vercel panels' backends answered `401`
on the new endpoints, which shows they exist.

## 5. Problems found and fixed

| Problem | Cause | Fix |
|---|---|---|
| Managers saw no recent uploads (`GET /documents/pending`) after the merge | Prisma: `account: {}` inside an `OR` matches no rows | Add the `OR` only when the person's customer scope is not empty (`0752da4`) |
| Requests could wait with nobody if no one had the Back Office role | Assignment looked only at desk people and `BACK_OFFICE` | Fallback to manager, then admin (`251267d`) |
| Check scripts failed after the merge | `main` now forces new users to change their password and refuses weak ones | Scripts changed, not the app |
| `tsc` errors after pulling `main` | Stale Prisma client | `npm ci` then `npx prisma generate` |
| Team suite failed at first | Empty scratch database | Run the seed first |
| Suites tested old code | `test:team` and `test:telephony` start `dist/`, not `src/` | `npm run build` before the suites |
| Push to `prod-live` failed with a bad refspec | zsh reads `$C:r…` as a modifier | Write `"${C}:refs/heads/prod-live"` |

## 6. Checks

| Check | Result |
|---|---|
| `npm run test:team` (merged code) | 182/182 |
| `npm run test:telephony` (merged code) | 63/63 |
| Quotation smoke ([script](../tests/quotation-desk/smoke.mjs)) | 54/54, also after the fallback change |
| Portal → CRM pick ([script](../tests/quotation-desk/portal-e2e.mjs)) | 17/18 on merged code (18/18 before). The miss is the script's own total-commission figure; per insurer (2,150) is right |
| Fallback ([script](../tests/quotation-desk/fallback.mjs)) | With no Back Office user, the request went to a manager and the task was made |
| CRM server `tsc`; CRM panel `next build` | OK |
| Client server `pytest` / client panel `vitest` | 253 + 9 new passed / 31 passed (before merge, see [COMPLETION_LOG](COMPLETION_LOG.md)) |
| Browser checks (form, detail, comparison sheet, My Quotes) | Done by Claude Code, so not a human `L2` |

## How to test it locally

Use a throwaway database only. Never point these at UAT or production.

1. Start Postgres: `docker run -d --name qr-test-pg -e POSTGRES_PASSWORD=<any> -p 127.0.0.1:55499:5432 postgres:16-alpine`.
2. Create the roles `qura_client` and `qura_crm` (local throwaway passwords), then apply the shared layout:
   `git -C qura-kb show origin/main:infra/postgres/shared-db.sql | psql ...`.
3. CRM server: `DATABASE_URL="postgresql://qura_crm:<pw>@127.0.0.1:55499/qura_main?schema=crm"`, then
   `npm ci`, `npx prisma generate`, `npx prisma db push`, run the seed, `npm run build`.
4. Start it: `PORT=4555 JWT_SECRET=<32+ chars> node dist/src/index.js`.
5. Run `npm run test:team`, `npm run test:telephony`, and the scripts in
   [tests/quotation-desk](../tests/quotation-desk/README.md).
6. Stop and remove only your own container and server process when done.

## 7. Working rules from this work

- No co-author lines on commits.
- Use the `hsactofit` GitHub login (`gh`).
- `main` deploys to UAT; `prod-live` deploys to production. Move `prod-live` only with the owner's go-ahead, by
  fast-forward only.
- Merging to `main` also deploys both panels on Vercel.
- `Qura-crm-server` tracks `dist/` in git: commit only the built files that belong to your change.
- Other Claude sessions may be working in the same repos at the same time. Merge one branch at a time and re-run the suites.

## 8. What is left (owner's choice, nothing is blocked)

| Item | Why | Tracking |
|---|---|---|
| Give real back-office staff the **Back Office** role | Until then, new requests go to a manager (the fallback) | CRM-107 |
| Optional Admin → Quotation desk settings (desk people, TAT, office hours, insurers, branches, commission rates) | Defaults work without them | ROADMAP M12 step 6 |
| OpenAI key on the CRM server | Better reading of insurer quote PDFs | CRM-121 |
| Close old "Verify policy" tasks (`scripts/close-verify-tasks.ts`) | Old tasks from before the change | CRM-108 |
| Try with real quotes and a real back-office person; owner signs off | `L2` → `L3` | ROADMAP M12 step 8 |
| Small fixes: insurer codes in notes (CRM-122), panel lint pattern (CRM-123) | Cosmetic / code quality | ISSUE_REGISTER |
