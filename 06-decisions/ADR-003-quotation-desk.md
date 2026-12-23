# ADR-003 — Quotation desk inside the CRM

Status: **Proposed** (2026-12-23) · Built, committed and pushed on branch `feat/quotation-desk` in the CRM and
portal repos; merged into `main` on 2026-12-23 (CRM server `d199814`, CRM panel `87afaca`, portal server `6a1979f`, portal panel `c10095d`) and deployed to UAT; in production since 2026-12-23 (`prod-live`: portal server `6a1979f`, CRM server `ac22744`); not signed off. Builds on [ADR-002](ADR-002-one-database-shared-by-portal-and-crm.md).
Module doc: [02-architecture/crm/QUOTATION_DESK.md](../02-architecture/crm/QUOTATION_DESK.md).

## Context

Renewal and new-business quotations ran on WhatsApp. An employee posted the customer card in an internal
group; a back-office person forwarded it to each insurer's group, collected quote PDFs, typed a comparison
in Excel and sent it back; the employee then chased the customer. Nobody could say how long a quote took,
which insurer was slow, which requests were stuck, why customers did not buy, or what commission the desk
brought in. Insurers name the same add-on in different ways, so comparisons were checked by eye.

At the same time, policies uploaded by clients on the portal waited in a "verify policy" queue before the
CRM treated them as real, which blocked renewals and quotations on that same policy.

## Decisions

1. **One quotation desk inside the CRM, not WhatsApp groups.** Each request is a record (`QuoteRequest`,
   `QR-0001`) with one row per insurer asked (`QuoteOffer`) and a thread of events (`QuoteRequestEvent`) that
   replaces the internal chat. New role `BACK_OFFICE`; requests go to the least-busy desk person
   (`pickDeskAssignee`). Tasks in My Day drive each step.
   *Why:* every step gets a timestamp and an owner, so turnaround, workload and insurer speed can be measured.

2. **No policy verification step.** A policy uploaded by staff, by a client on the portal, or through the
   requisition form is saved at once (`verifiedAt` set). The verify page redirects to the upload page; a
   one-off script closes old verify tasks.
   *Why:* the queue held up renewals and quotations on policies that were already uploaded; staff can still
   correct a policy's details afterwards (the old verify action now just saves corrections), and the quotation
   flow needs the policy usable at once ("Use this policy").

3. **The portal writes only its own schema; the CRM pulls quote choices.** The portal reads
   `crm.quote_requests` / `crm.quote_offers` read-only and writes the customer's pick to
   `client.quote_choices`. The CRM sync loop imports each pick once (keyed by the pick id on the event).
   *Why:* keeps ADR-002's rule (each app writes only its own schema, state-based sync, nothing lost on restart).

4. **Canonical add-on names.** Twelve standard covers (`COVER_OPTIONS`) and one alias table
   (`canonicalCover`, `src/services/quoteExtractor.ts`) applied to what the employee asks for, to last year's
   policy, and to every insurer quote (including add-on prices).
   *Why:* "wanted vs given" checks, "Missing: X", "NOT GIVEN" and "best with all add-ons" only work if names
   compare exactly.

5. **Due time counted in office hours.** The due time is computed with `workingDue` from configurable
   office hours and working days (India time). Time waiting on the employee for documents is on hold and moves
   the due time. A late comparison needs a delay reason.
   *Why:* a request raised at 6 pm should not be "late" at 10 pm; the desk should be measured only on time it
   could work.

6. **`wa.me` links until the WhatsApp Business API.** The CRM builds the insurer requisition and the customer
   message and opens WhatsApp with the text prefilled; a person presses send and ticks "Mark forwarded".
   *Why:* the Business API needs the owner's provider account, template approval and cost decisions. Links
   work today with no setup.

7. **Commission rates as a setting.** `quote_desk.commissionPct` (insurer → % of premium) is edited in Admin;
   Insights computes commission = final premium × rate, and counts conversions with no rate as "untracked".
   *Why:* rates change by insurer and over time; keeping them as data avoids code releases.

## Alternatives considered

| Alternative | Why not |
|---|---|
| Keep WhatsApp, log results in a shared sheet | Double entry; no timestamps per step; no link to the customer, policy or tasks. |
| Use the existing Opportunities / Quotes pipeline | Built for agent-owned deals, with no hand-off to a back office, no per-insurer rows and no turnaround clock. |
| Keep the verify queue, but skip it for quotations | Two kinds of "saved" policy would confuse staff and reports. |
| Let the portal write into `crm` tables, or call a CRM API | Breaks ADR-002 (no cross-schema writes); an API call adds a failure path the sync loop already avoids. |
| Fuzzy matching of add-on names at compare time | Hard to explain and test; one alias table is visible and easy to extend. |
| 24 × 7 turnaround clock | Makes evening requests look late and hides real desk performance. |
| WhatsApp Business API now | Needs provider account and approvals not yet available (see [Limits](../02-architecture/crm/QUOTATION_DESK.md#17-limits-and-not-built)). |
| Commission from the `product_categories` setting's `commissionPct` | That rate is per product category, not per insurer; the desk needs per-insurer rates. |

## Consequences

- One place to see every quotation, with a master tracker, CSV export and an Insights dashboard.
- New DB objects: `crm.quote_requests`, `crm.quote_offers`, `crm.quote_request_events`,
  `crm.documents.quote_request_id`, `Role.BACK_OFFICE`, `User.branch` (via `prisma db push`), and
  `client.quote_choices` (Alembic `0008_quote_choices`). Both must be applied before the code runs.
- The portal now depends on CRM column names in `quote_requests` / `quote_offers`; renaming them needs a
  coordinated release (flow documented in [PORTAL_CRM_SYNC.md](../02-architecture/PORTAL_CRM_SYNC.md#quotes-shared-with-the-client-2026-12-23)).
- Converting a request supersedes the previous policy. Any automatic policy-expiry job must leave `superseded`
  policies alone.
- Sending on WhatsApp is still manual, so "insurers asked" times are only as accurate as when the desk ticks
  "Mark forwarded".
- Quote reading is best with an OpenAI key; without it the desk types more figures by hand.
- Turnaround figures in minutes are clock time, while due times use office hours (see the module doc's limits).
- Merge conflicts are expected with the calling-suite and record-lifecycle branches in shared files.
