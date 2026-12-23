# Portal ↔ CRM sync (shared `qura_main`)

Why one database: [ADR-002](../06-decisions/ADR-002-one-database-shared-by-portal-and-crm.md).
Verified end to end with `infra/tests/e2e_policy_flow.py` (26 checks) locally and on hs-minim1 (2026-10-23).

## The flows

| What happens | Where it starts | What the other side gets | Who moves it |
|---|---|---|---|
| Client signs up (open sign-up, optional mobile) | `client.users` | Linked to an existing CRM customer with the same email/mobile, else new account + contact + lead (`source CLIENT_PORTAL`, auto-assigned to the agent with the fewest open leads) + "welcome call" task | CRM sync |
| Client uploads a policy (AI reads it) | `client.policies` + file in `client_storage` | Policy (`source CLIENT_PORTAL`) + document (`client:` key, same file) + extraction; **on file at once, no verify task** (since 2026-12-23, `clientSync.ts` `importPolicy`); open leads move to POLICY_RECEIVED | CRM sync |
| Client uploads the renewed policy, **same policy number** | Same `client.policies` row, old term in `details.previous_terms` | The same CRM policy takes the new term and document. Old term in `details.previousTerms`, `verified_at` cleared, open renewal task closed, activity `PORTAL_POLICY_RENEWED` | CRM sync |
| Staff correct its details (optional; old `/dashboard/verify` now redirects to the upload page) | `crm.policies.verified_at` (set by `POST /documents/:id/corrections`) | Portal policy takes the saved values and summary and shows as **advisor_verified** | Portal sync |
| Advisor shares insurer quotes with the client | `crm.quote_requests.shared_at` set | Portal "My Quotes" shows the request and each insurer quote | read live |
| Client picks a quote on the portal | `client.quote_choices` | Request event `CUSTOMER_CHOSE`, customer INTERESTED, pick becomes recommended, "collect payment" task for the raiser | CRM sync |
| Advisor uploads/adds a policy for a portal client | `crm.policies` on a linked account | Portal policy `policy_source=advisor`; downloadable (bytes fetched from the CRM internal endpoint); notification | Portal sync |
| Client asks: renewal / call back / question / claim help | `client.support_tickets` (+ `policy_id`) | Task in the owner's My Day + Portal Inbox (`related_type CLIENT_TICKET`); renewal also opens a RENEWAL opportunity | CRM sync |
| Advisor replies / resolves (Portal Inbox, or completing the task) | `crm.activities` type `CLIENT_REPLY`, task status | Ticket message from "<advisor> (Qura advisor)"; ticket in_progress/resolved; notifications | Portal sync |
| Client files a claim with documents | `client.claims` + `claim_documents` | Claim (INTIMATED) + documents + URGENT task for the handler | CRM sync |
| Claims desk updates status | `crm.claims.status` / remarks | Portal claim status + timeline entry + notification | Portal sync |
| Client's advisor | `crm.accounts.owner_user_id` | Portal "Your Qura advisor" card and sidebar | read live |

**Renewal or duplicate?** An upload counts as a renewal when the number and insurer are the same, the file is new, it starts later,
and it ends at least 30 days later than the policy on file. Anything else with the same number is a duplicate. The sync does not let the
older CRM term undo a renewal.

The CRM takes up a renewal while its own end date is no more than 30 days after the end of the old term, so a date corrected by staff does not
block it. A replaced policy (`superseded`) is left alone. A cancelled or lapsed one gets the new dates but keeps its status. Known
gaps: CRM-L-96 and CRM-L-97.

**Claim status Withdrawn**: the portal shows the claim as closed. The label says Rejected, with the note
"Claim withdrawn". The portal that is live today would show "in review", so deploy the portal server first (CRM-L-49 in the
[tracker](../04-tracking/CRM_LIFECYCLE_TRACKER.md)).

**Wrong document**: when staff take a portal upload out of use, the client is not told. Staff contact them.

Sync interval: 10 s each way (`QURA_CRM_SYNC_INTERVAL_SECONDS`, `CLIENT_SYNC_INTERVAL_SECONDS`).
Managers can force a CRM pass from the Portal Inbox ("Sync now").

## Link columns (change these only in a coordinated release)

| Column | Meaning |
|---|---|
| `crm.accounts.client_user_id` | portal user ↔ CRM customer |
| `crm.policies.client_policy_id`, `crm.policies.source` | CRM policy that mirrors a portal upload |
| `crm.claims.client_claim_id` | CRM claim filed on the portal |
| `client.policies.crm_policy_id`, `crm_synced_at` | portal policy ↔ CRM policy + last CRM `updated_at` applied |
| `client.claims.crm_claim_id`, `crm_synced_at` | same for claims |
| `client.ticket_messages.external_ref` | CRM activity id of a synced advisor reply |
| `crm.tasks.related_type = 'CLIENT_TICKET'`, `related_id` | task created from a portal request |
| `client.policies.details` = `crm.policies.details->'coverage'` | the full AI reading (shape in `coverage.py` / `coverage.ts`) |

Code: portal `app/modules/crm_sync/`, CRM `src/services/clientSync.ts`, `src/routes/portal.ts`.

## Files

- Portal uploads: volume `qura_client_storage`, mounted **read-only** in the CRM at `/data/client-storage`;
  CRM document `object_key` = `client:<storage_key>`.
- CRM uploads: R2 when the four `R2_*` vars are set, else volume `qura_crm_storage` (`local:` keys).
- Portal → CRM bytes: `GET /internal/documents/:id/content` with `X-Internal-Token` (shared `QURA_INTERNAL_TOKEN`),
  Docker network only; requests carrying Cloudflare headers are refused.

## AI policy reading

Since 2026-12-24 both servers read policies with Claude's small model, Haiku 5.5, and use OpenAI only if Claude has no key or
fails. The CRM reads insurer quotes the same way. Both servers read policies into the same
shape: plan, insured/members, vehicle, key features (room rent, co-pay, deductible, NCB, add-ons),
benefits, exclusions, waiting periods, claim support (helpline, email, steps) and a plain-language summary.
Without any key the portal asks the client for the main fields and the CRM
falls back to text rules; staff can correct any field later (there is no verification step since 2026-12-23).

| | CRM server | Portal server |
|---|---|---|
| Code | `src/services/documentReader.ts`, used by `quoteExtractor.ts` and `pdfExtractor.ts` | `app/modules/policies/extraction.py` |
| Claude key | `ANTHROPIC_API_KEY` (the call reviews use it too) | `QURA_ANTHROPIC_API_KEY` |
| Claude model (default `claude-haiku-5-5`) | `CLAUDE_READER_MODEL` | `QURA_ANTHROPIC_MODEL_NAME` |
| Backup key | `OPENAI_KEY` or `OPENAI_API_KEY` | `QURA_OPENAI_API_KEY` |
| Backup model | `OPENAI_READER_MODEL`, default `gpt-5.4-mini` | `QURA_OPENAI_MODEL_NAME`; set to `gpt-4.1` on hs-minim1 |

- The two apps have separate settings: a key set for the CRM is not seen by the portal.
- Excel column matching (`sheetMapper.ts`) still uses OpenAI with `OPENAI_MODEL` (default `gpt-4.1-mini`).
- In the CRM, `extractorVersion` on a read policy says who read it, for example `claude:claude-haiku-5-5`.
- If both services fail, the CRM uses basic text rules. These can pick a wrong premium, such as the amount before GST, so the
  desk sees a "please check" warning.

**How it was measured (2026-12-24).** The same few documents, read several times each: four real insurer quotes, one real policy
and two made-up ones. Personal details were masked.

| Reads | Before | `gpt-5.4-mini` | Claude Haiku 5.5 | Haiku cost per document (estimate) |
|---|---|---|---|---|
| Insurer quotes (CRM) | Add-ons often wrong (`gpt-4.1-mini`) | 32 of 32 | 40 of 40 | about 0.2 US cents |
| Policies (CRM) | 0 of 9 (`gpt-4.1-mini`) | 15 of 15 | 15 of 15 | about 0.3 US cents |
| Policies (portal) | 6 of 9 (`gpt-4.1`) | 9 of 9 | 9 of 9 | about 0.3 US cents |

The portal score is for its instructions, run through the CRM server. After the release, the live CRM read a made-up quote and
policy correctly, and the live portal a made-up policy picture. With a broken Claude key the CRM handed over to OpenAI, but
OpenAI was overloaded for 6 of 11 documents, which then fell back to the text rules. An insurer layout not yet tried is the
likeliest place for a mistake.

## Quotes shared with the client (2026-12-23)

See also: [QUOTATION_DESK](crm/QUOTATION_DESK.md) (the CRM side of this flow).

Committed and pushed on branch `feat/quotation-desk` in all four repos (`Qura-crm-server` `77a5749`,
`Qura-crrm-panel` `9c41efb`, `qura-client-server` `62bf037`, `Qura-client-panel` `7c7086f`); merged into
`main` and live since 2026-12-23. Portal migration: `0008_quote_choices`.
Verified 2026-12-23 (re-run on the committed code): portal → CRM end to end 18/18 against a DB with the production role layout
(`qura_client` / `qura_crm` read-only across schemas). Level L2 for the run; no production run yet.

| Step | Side | What happens | Code |
|---|---|---|---|
| 1 | CRM | Back office sends the comparison (`READY`); the employee records sharing with the customer (`POST /api/v1/quotations/:id/customer-update`), which sets `crm.quote_requests.shared_at` | `Qura-crm-server/src/routes/quotations.ts` |
| 2 | Portal reads | `GET /api/client/quotes` lists requests on the client's linked account (`crm.accounts.client_user_id`) with `shared_at IS NOT NULL` and status `READY`, `SHARED`, `CONVERTED` or `LOST` (newest 50), and their offers with a premium and not `DECLINED`, cheapest first | `qura-client-server/app/modules/quotes/service.py` |
| 3 | Portal writes | Client chooses: `POST /api/client/quotes/{request_id}/choose` (CSRF) inserts a row in `client.quote_choices` (`user_id`, `quote_request_id`, `offer_id`, `note`). Allowed only while the request is `READY` or `SHARED` (else 409); every pick is kept, newest wins | same module, `app/db/models/quotes.py` |
| 4 | CRM imports | Each sync pass, `syncQuoteChoices()` reads choices whose request belongs to the same linked client and that have no `crm.quote_request_events` row with `metadata->>'portalChoiceId'` = the choice id. Each is imported **once**: event `CUSTOMER_CHOSE` (metadata `portalChoiceId`, `offerId`, `insurerId`, `premium`, `customerStatus`). If the request is still `READY`/`SHARED`: status `SHARED`, `customer_status = INTERESTED`, remark, `recommended_offer_id` = the pick, and a follow-up task for the raiser due in 2 hours ("Customer chose … collect payment") | `Qura-crm-server/src/services/clientSync.ts` |

Notes:
- Each side still writes only its own schema (ADR-002). The portal reads `crm.quote_requests` / `crm.quote_offers`; the CRM reads `client.quote_choices`.
- Both sides first check the other side's tables exist (`information_schema`), so either can be deployed first; until then the
  portal returns an empty list and the CRM skips the step.
- `client.quote_choices.quote_request_id` / `offer_id` point into the `crm` schema and have no foreign key.
- Same interval as the rest of the CRM sync (`CLIENT_SYNC_INTERVAL_SECONDS`).
- Not built: sending quotes over the WhatsApp Business API and online payment links (need provider accounts).

Link columns added: `client.quote_choices.quote_request_id` → `crm.quote_requests.id`, `client.quote_choices.offer_id` →
`crm.quote_offers.id`, and `crm.quote_request_events.metadata->>'portalChoiceId'` → `client.quote_choices.id` (import key).
