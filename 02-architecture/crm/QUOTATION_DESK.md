# Quotation Desk (CRM module)

Status: **Merged into `main` 2026-12-23 and live on UAT; in production since 2026-12-23 (`prod-live`: portal server `6a1979f`, CRM server `ac22744`).** Code was built on branch `feat/quotation-desk` in all four
repos: `Qura-crm-server` (`77a5749`), `Qura-crrm-panel` (`9c41efb`), `qura-client-server` (`62bf037`) and
`Qura-client-panel` (`7c7086f`) (2026-12-23). Verification: see [Verification](#verification). Why it is built this way:
[ADR-003](../../06-decisions/ADR-003-quotation-desk.md). How to use it: [Quotation desk guide](../../08-runbooks/QUOTATION_DESK_GUIDE.md).

Last verified against code: 2026-12-23

## 1. Purpose

Renewal and new-policy quotes used to run through WhatsApp: an employee posted the customer's details in an
internal group, the back office forwarded them to insurer groups, collected PDFs, built a comparison in
Excel and sent it back. Nothing was tracked: no turnaround, no record of which insurer was asked, no
customer follow-up.

The Quotation Desk moves that whole loop into the CRM. One record per request (`QuoteRequest`, shown as
`QR-0001`), one record per insurer asked (`QuoteOffer`), and one thread of events (`QuoteRequestEvent`)
that replaces the internal WhatsApp chat. Every step is timed, so managers can see where the time goes.

## 2. Roles

| Who | How the code decides | What they can do |
|---|---|---|
| **Employee** (agent, raiser) | Any CRM user | Raise a request; answer "info needed"; share the comparison; record customer responses; cancel their own request. Sees only requests they raised or are assigned to. |
| **Back office** (desk) | Role `BACK_OFFICE`, **or** listed in Admin → Quotation desk → assignees (`isDeskUser`, `src/services/quoteDesk.ts`) | Start a request, ask for missing info, record insurers asked, add or upload insurer quotes, send the comparison, reassign. Sees all requests. |
| **Manager** | Roles `SUPER_ADMIN`, `ADMIN`, `MANAGER` (`MANAGER_ROLES`, `src/lib/roles.ts`) | Everything the desk can do, plus customer updates and cancelling on any request. Sees all requests and Insights. |
| **Admin** | Roles `SUPER_ADMIN`, `ADMIN` | Change the `quote_desk` setting (`PUT /api/v1/settings/quote_desk`). |
| **Customer** (client portal) | Portal user linked to the CRM account (`crm.accounts.client_user_id`) | See shared quotes in "My Quotes" and choose one. |

New role: `BACK_OFFICE` in `enum Role` (`prisma/schema.prisma`). New user field: `User.branch`.

## 3. End-to-end flow

```
 Employee                      Back office                        Employee / customer
 ────────                      ───────────                        ───────────────────
 Raise request ──▶ NEW ──start / forward / add quote──▶ IN_PROGRESS
                    │                                    │   ▲
                    │                 ask for missing    │   │ employee replies
                    │                 documents          ▼   │ (clock restarts)
                    │                              INFO_NEEDED (clock on hold)
                    │                                    │
                    └──────── send comparison ───────────┴──▶ READY ──first customer update──▶ SHARED
                                                                                                │
                              ◀──────── customer asks for a revision (fresh TAT) ──────────────┤
                              (back to IN_PROGRESS)                                             │
                                                                         CONVERTED ◀────────────┤
                                                                         LOST ◀─────────────────┘
 Any open request can be CANCELLED by the employee who raised it or a manager (reason required).
```

Request statuses (`QR_STATUSES`, `src/services/quoteDesk.ts`):

| Status | Panel label (`STATUS_LABEL`, `src/lib/quotations.ts`) | Group |
|---|---|---|
| `NEW` | New · not started | Desk open |
| `IN_PROGRESS` | Back office working | Desk open |
| `INFO_NEEDED` | Waiting on employee | Desk open (clock on hold) |
| `READY` | Comparison ready | With employee |
| `SHARED` | With customer | With employee |
| `CONVERTED` | Converted | Closed |
| `LOST` | Lost | Closed |
| `CANCELLED` | Cancelled | Closed |

`DESK_OPEN = NEW, IN_PROGRESS, INFO_NEEDED`; `CLOSED = CONVERTED, LOST, CANCELLED`.

Customer statuses (`CUSTOMER_STATUSES`), recorded by the employee after the comparison is ready:
`SHARED`, `CHECKING`, `REVISION_REQUESTED`, `INTERESTED`, `NOT_INTERESTED`, `FOLLOW_UP`, `CONVERTED`, `LOST`.
How they move the request:

| Customer status | Request becomes |
|---|---|
| `SHARED`, `CHECKING`, `INTERESTED`, `FOLLOW_UP` | `SHARED` (`sharedAt` set on the first update) |
| `REVISION_REQUESTED` | `IN_PROGRESS`, `revisionCount + 1`, new `requestedAt` and `dueAt` (remark required) |
| `CONVERTED` | `CONVERTED` (needs the final insurer) |
| `LOST`, `NOT_INTERESTED` | `LOST` |

Event types written to the thread: `CREATED`, `ASSIGNED`, `STARTED`, `COMMENT`, `INFO_NEEDED`,
`INFO_PROVIDED`, `FORWARDED`, `QUOTE_RECEIVED`, `COMPLETED`, `CUSTOMER_UPDATE`, `REVISION`, `REASSIGNED`,
`CANCELLED`, plus `QUOTE_EXPIRING` (`src/services/quoteReminders.ts`) and `CUSTOMER_CHOSE`
(`src/services/clientSync.ts`). The schema comment on `QuoteRequestEvent.type` lists only the first 13.

## 4. Requisition form (employee)

Page: `Qura-crrm-panel/src/app/dashboard/quotations/new/page.tsx`. API: `POST /api/v1/quotations` (multipart:
`data` = JSON fields, `previousPolicy` = PDF, `attachments` = up to 10 files).

Entry points:
- Sidebar → Quotations → **New quotation request**.
- **My Day** renewal task (`relatedType = policy`): "Request quotation" button (`src/components/TaskQueue.tsx`).
- **Renewals** row: "Get quotes" button (`src/app/dashboard/renewals/page.tsx`).
- Both open `/dashboard/quotations/new?policyId=…&accountId=…`; the form selects that saved policy at once.
  A lead page opens it with `?leadId=` ("Request quotation from back office", `src/app/dashboard/leads/[id]/page.tsx`).

Sections:

1. **Customer.** Pick an existing customer or type name + mobile. With no account, the server reuses the
   account of a contact with the same mobile, or creates a new `PROSPECT` account (audit `CREATED_FROM_QUOTATION`).
2. **Last year's policy.** Two ways:
   - **Use a saved policy.** `GET /api/v1/quotations/saved-policies?accountId=|mobile=|reg=` lists up to 20
     policies already on file for the customer (sources `CRM`, `CLIENT_PORTAL`, `IMPORT`), newest expiry first,
     leaving out `superseded` and `cancelled`. Matching is by account, by the contact's mobile, or by
     `details.registrationNumber` (exact, 6+ characters). "Use this policy" prefills every field
     (`fieldsFromPolicy`, `src/routes/quotations.ts`) and the request stores `previousPolicyId`. The detail
     page then shows that policy's PDF as the "Previous policy" document.
   - **Upload the PDF.** `POST /api/v1/quotations/read-policy` reads it (`PolicyPDFExtractorService`) and fills
     the form; it also suggests the matching customer (same policy number, else same mobile). On submit the
     PDF is stored and **filed at once as a policy** on the customer (no checking step, `verifiedAt` set;
     status `expired` if the expiry date is past, else `active`), unless a policy with that number already exists.
3. **Vehicle & policy details** (motor) or policy details (other). Expiry date is required unless
   "Breaking case / new vehicle" (`breakIn`) is ticked.
4. **Claim last year** (required yes/no). If yes, claim details or an attachment are required.
5. **Add-ons** (every category; lists in [section 7](#7-add-on-names-and-matching)). For motor, a table of the 12 standard add-ons, each with a one-line plain explanation
   (`COVER_HELP`, `src/lib/quotations.ts`), and two ticks: **Had last year** (prefilled from the policy) and
   **Wants this year**. Rows show **dropping** (had, not wanted) and **new** (wanted, not had). A summary line
   lists "Dropping from last year" and "New this year"; buttons "Same as last year", "Clear this year" and an
   "Other add-on" free-text box. Stored as `previousCoverages` (comma text) and `requiredCoverages` (array),
   both in canonical names.
6. **Remarks** and **Get quotes from** (insurer chips; defaults from settings; the desk can add more later).

Rules on submit:
- Files: PDF, JPEG, PNG, WEBP or Excel; 15 MB each; previous policy must be a PDF.
- **Duplicate warning:** see [section 10](#10-duplicate-warning).
- Assignment: `pickDeskAssignee` (section 8). An `ASSIGNED` event and a `QUOTE_PREPARE` task are created.
- An account activity `QUOTATION_REQUESTED` is logged. A linked lead moves forward to `QUOTE_IN_PROGRESS`.
- `dueAt = workingDue(requestedAt, tatHours, desk)` (office hours, section 9).

## 5. Back-office steps

Page: `src/app/dashboard/quotations/[id]/page.tsx`.

| Step | Button / API | Effect |
|---|---|---|
| Start ("Start working") | `POST /:id/start` | `NEW → IN_PROGRESS`, `startedAt` (pickup time). Only from `NEW`. |
| Forward to insurers | "Copy for WhatsApp" / "Send on WhatsApp" (opens `https://wa.me/?text=…`), then "Mark forwarded to insurers" (shown as "Insurers asked" once any insurer is ticked): `PUT /:id/insurers {insurerIds}` | Creates one `QuoteOffer` per new insurer; its `requestedAt` is the "asked" time. Unticking removes an insurer that has not quoted. Event `FORWARDED`. Also starts a `NEW` request. |
| Ask for missing info | `POST /:id/messages {kind: INFO_NEEDED, body}` | Only from `NEW`/`IN_PROGRESS`. Status `INFO_NEEDED`, `onHoldSince` set; employee gets a follow-up task. |
| Add an insurer quote | `POST /:id/offers` (multipart: `insurerId`, optional figures, `file`) | The form fills in from the PDF or picture (`POST /:id/read-quote`). A file saved with no typed premium is **read automatically** (section 6). Offer becomes `RECEIVED` (or `DECLINED`), `receivedAt` set once. Event `QUOTE_RECEIVED`. |
| Edit / delete a quote | `PATCH` / `DELETE /:id/offers/:offerId` | Fix figures, add-ons, add-on prices, `validUntil`, notes, declined flag. |
| Send comparison | `POST /:id/complete` (optional `recommendedOfferId`, `delayReason`, `note`, own `comparison` file) | Needs at least one quote with a premium, or an uploaded sheet. If past `dueAt` a **delay reason is required**. Status `READY`, `completedAt`; desk task closed; employee gets "Share quotation with customer". |
| Reassign | `POST /:id/reassign {assigneeId}` (desk or manager) | Moves the open desk task. Event `REASSIGNED`. |

The requisition text (`requisitionText`, `src/lib/quotations.ts`) copies the insurer groups' existing card
format, one field per line, including "Current Year's Required Coverages" and "Not needed this year".

Per insurer, the quotes table shows: "✓ All N wanted add-ons" or "Missing N: X, Y", add-on prices, a **Lowest**
marker (cheapest premium) and a **Best with all add-ons** marker (cheapest that gives every wanted add-on,
when it is not also the cheapest), and a validity hint ("Valid Nd more", "Valid today only", "Quote expired").

## 6. Reading insurer quote PDFs

`readQuote` (`src/services/quoteExtractor.ts`). Never throws. Reads a PDF or a picture (since 2026-12-24).

- **Filling the form.** When the desk picks a file in "Add quote", `POST /:id/read-quote` reads it and the form fills in. Nothing
  is saved until the desk saves the quote.
- **Who reads.** Claude Haiku 5.5 first, OpenAI `gpt-5.4-mini` if Claude is not set up or fails. Keys, models and test results:
  [AI policy reading](../PORTAL_CRM_SYNC.md#ai-policy-reading).
- **What is read.** Insurer, total premium (GST included), IDV, NCB %, quote number, valid-until date, and each included add-on
  with its price where shown. The page pictures are sent with the text, so ticks and columns count.
- **Checks.** Where the file has text (not a scan or picture), a figure is kept only if it is printed there. Add-on prices are
  dropped if together they exceed the premium. If the premium, the insurer or all add-ons are missing, the quote is read a second time.
- **Without any key, or if both services fail:** plain text rules read **total premium and IDV only** (IDV must be
  10,000 or more; premium 100 or more) and return a warning: "Figures read with basic text rules; please check them."
  (no key) or "The quote could not be read automatically; please check the figures." (reading failed). A picture cannot be read
  without a key.
- If no premium is found the desk sees "Premium not found in the PDF; please type it."
- Typed figures always win over read ones.

## 7. Add-on names and matching

**Other categories (since 2026-12-24).** Health, life, property, travel, personal accident and commercial have their own lists
(`COVERS_BY_CATEGORY`, `src/services/quoteExtractor.ts`), 8 to 12 add-ons each, with their own name patterns. The rest of this
section is about motor.

Twelve standard covers (`COVER_OPTIONS`), in comparison-sheet order:
Zero Depreciation, Consumables, Engine Protector, Electric Surge Secure, Loss of Personal Belongings,
Road Side Assistance, Key Cover, Return to Invoice, Tyre Secure, NCB Protector, Owner Driver PA,
Paid Driver / Passenger Cover.

`canonicalCover(name)` maps insurer wording to these names with case-insensitive patterns (`COVER_ALIASES`):

| Standard name | Matches (examples) |
|---|---|
| Zero Depreciation | zero dep, nil dep, depreciation cover/shield/waiver/reimburse, bumper to bumper, ZD |
| Consumables | consumable… |
| Engine Protector | engine, hydrostatic, gearbox |
| Electric Surge Secure | electric(al) surge, surge |
| Loss of Personal Belongings | personal belongings, personal effects, loss of personal/belong… |
| Road Side Assistance | road side, roadside, RSA, breakdown assist, 24x7 assist |
| Key Cover | key, lock and/& key |
| Return to Invoice | return to invoice, RTI, invoice price/cover |
| Tyre Secure | tyre, tire |
| NCB Protector | NCB protect, no claim bonus protect, NCB retention |
| Owner Driver PA | owner driver, CPA, compulsory PA, PA for/to owner |
| Paid Driver / Passenger Cover | paid driver, unnamed passenger, passenger PA/cover, LL to paid |

The first pattern that matches wins. Anything else is kept as written (spaces tidied). Lists are
de-duplicated and capped at 25. Canonical names are applied to the request's wanted and last-year add-ons,
to each offer's `addOns`, and to the keys of `addOnPremiums`.

Matching (`coverMatch`, `bestMatch`, `src/lib/quotations.ts`): an offer "gives" a wanted add-on when the
names are equal ignoring case. `bestMatch` = cheapest received, non-declined quote that gives every wanted
add-on; if none does, the cheapest quote.

## 8. Assignment

`pickDeskAssignee` (`src/services/quoteDesk.ts`):
- Pool = active users in `quote_desk.assigneeIds`; if that list is empty, every active `BACK_OFFICE` user.
- Pick the person with the fewest requests in `NEW`/`IN_PROGRESS`/`INFO_NEEDED`; ties go to the order in the
  assignee list (or name order).
- No one in the pool: the request stays unassigned; the first desk user to press Start takes it.

## 9. Turnaround (TAT) rules

- **Due time.** `workingDue(from, tatHours, desk)` counts only office hours in India time
  (`officeStart`–`officeEnd`, default 10:00–19:00) on `workDays` (default Monday–Saturday). Example from the
  code: a 4-hour request raised at 6 pm is due 3 working hours into the next working day.
- **On hold.** "Info needed" sets `onHoldSince`. When the employee replies (any comment from the raiser while
  on hold), the request returns to `IN_PROGRESS`, the held minutes are added to `onHoldMinutes`, and `dueAt`
  moves later by the same number of minutes. Sending the comparison or cancelling also ends a running hold.
  Note: this shift uses clock minutes, not office minutes.
- **Overdue** (open request): status is desk-open, now is past `dueAt`, and it is not on hold.
- **Late** (finished request): `completedAt > dueAt`.
- **Delay reason** (required to send a late comparison), from `DELAY_REASONS`: Insurer delayed the quote;
  Waiting for documents from the employee; Inspection / break-in required; Too many requests at the desk;
  Underwriter approval needed; Vehicle details mismatch; Other.
- **Revision.** A customer revision starts a fresh turnaround: `requestedAt = now`, new `dueAt`, `startedAt = now`,
  `onHoldMinutes = 0`, `completedAt` and `delayReason` cleared. The original request time remains only in the thread.

Turnaround figures per request (`turnaround()`, all in minutes, **clock time**, not office time):

| Figure | Formula |
|---|---|
| total | `requestedAt` → `completedAt` (or now while open) |
| onHold | `onHoldMinutes` + the running hold, if any |
| net | total − onHold |
| pickup | `requestedAt` → `startedAt` |
| insurer | earliest offer `requestedAt` → latest offer `receivedAt` |
| quotesAsked / quotesReceived | offers / offers with `receivedAt` |

## 10. Duplicate warning

On create, unless `confirmDuplicate` is true, the server looks for a request that is **not closed** and was
requested in the **last 45 days** with the same registration number (6+ characters, not `NEW`), the same saved
policy, or the same previous policy number. If found it answers **409 `DUPLICATE_REQUEST`** with the existing
request's ref, status, raiser and date. The form shows "QR-… is already open for this vehicle / policy" with
**Open QR-…** and **Raise a new one anyway** (resends with `confirmDuplicate`). Because a revision resets
`requestedAt`, a revised request counts as recent again.

Someone who may not open the existing request is told only that a colleague has one open. No
ref, name or link is shown. Other changes in that build (locks, cover, closed requests):
[API](CRM_API_CONTRACTS.md#create).

## 11. Comparison sheet

Page: `src/app/dashboard/quotations/[id]/comparison/page.tsx`. Built from the quotes entered (received,
non-declined, with a premium), cheapest first. "Download PDF / Print" uses the browser's print dialog with
flat print styles (sidebar and buttons hidden, shadows removed, colours kept).

- Header rows: Expiry Date (or BREAKING / NEW), Customer Name, and for motor: Make & Model, Vehicle No
  (or NEW), MFG Year, NCB (shows "0% (claim taken)" if a claim was taken). Non-motor: one "Insurance" line
  (category and policy type).
- One column per insurer: IDV (or Sum Insured), Total Premium, then one row per cover: every wanted cover and
  every cover any insurer included, in the standard order (names outside the 12 standard covers last). Cells
  show ✓/✗ and the add-on price when known.
- Wanted covers are marked **YOU ASKED FOR THIS**; a wanted cover an insurer leaves out shows **NOT GIVEN** (red).
- Row **ADD-ONS YOU ASKED FOR**: "2 of 3" per insurer.
- Notes row when any quote has notes. Footer: ref, prepared date, GST note.
- **Recommended** column (lime): `recommendedOfferId` if set, else `bestMatch`. See the caveat in
  [section 17](#17-limits-and-not-built).

## 12. Customer follow-up (employee)

API: `POST /:id/customer-update` (raiser or manager; only when `READY` or `SHARED`).

- "WhatsApp customer" opens `https://wa.me/<customer mobile digits>?text=…` with a message listing each quote,
  cheapest first, with IDV and either "all the add-ons you asked for" or "without X, Y", the recommended
  insurer, and, if the customer has a portal login, a pointer to "My Quotes".
- Remark templates (one tap, `REMARK_TEMPLATES` in the detail page): e.g. SHARED "Sent on WhatsApp";
  CHECKING "Checking with family"; REVISION_REQUESTED "Wants higher IDV", "Add Zero Depreciation";
  INTERESTED "Wants payment link"; NOT_INTERESTED / LOST "Cheaper elsewhere", "Renewed with dealer", "Vehicle sold".
- Next follow-up date (must be in the future) creates a follow-up task.
- **Converted:** final insurer required; final premium defaults to that insurer's quoted premium. If the new
  policy PDF is attached it is read and filed as a new `active` policy (`businessType` `RENEWAL` when there was
  a previous policy, else `NEW`; type `POLICY_PDF`; `convertedPolicyId` set). The previous policy, if `active`
  or `expired`, becomes **`superseded`**. The account's lifecycle becomes `CLIENT`. Activity `QUOTATION_CONVERTED`.
- **Lost / not interested:** reason (or the remark) saved as `lostReason`.
- The first customer update moves a linked lead forward to `QUOTE_PRESENTED`.

## 13. Client portal pick

- Table `client.quote_choices` (`qura-client-server/app/db/models/quotes.py`; migration
  `alembic/versions/20261223_0008_0008_quote_choices.py`, revision `0008_quote_choices`): `user_id`, `quote_request_id`, `offer_id`, `note`,
  `created_at`. No foreign keys into `crm`. Every pick is kept; the newest wins.
- `GET /api/client/quotes` (`app/modules/quotes/`): reads `crm.quote_requests` / `crm.quote_offers` read-only
  for the client's linked account. A request shows once `shared_at` is set (the employee's first customer
  update) and while status is `READY`, `SHARED`, `CONVERTED` or `LOST`. Only received quotes with a premium.
  Each quote lists add-ons (with price and "wanted" flag), missing wanted add-ons, validity and the
  recommended flag.
- `POST /api/client/quotes/{request_id}/choose {offer_id, note?}` (CSRF enforced). 404 if not theirs or not
  shared; 409 if the request is closed.
- Portal UI: `Qura-client-panel/src/pages/Quotes.tsx` ("My Quotes"), `src/services/quote.service.ts`. Sidebar
  badge = open requests with quotes and no choice yet (`AppSidebar.tsx`).
- CRM import (`syncQuoteChoices`, `src/services/clientSync.ts`), every `CLIENT_SYNC_INTERVAL_SECONDS`
  (default 10): each pick not yet imported (tracked by `metadata.portalChoiceId` on the event) becomes a
  `CUSTOMER_CHOSE` event. If the request is `READY` or `SHARED` it also sets status `SHARED`, customer status
  `INTERESTED`, makes the pick the recommended quote, and gives the raiser a task "Customer chose X on the
  portal, collect payment", due in 2 hours. On a closed request only the event is written.

## 14. Tasks and reminders

All tasks are `relatedType = quote_request`, priority `HIGH`. Each request keeps **at most one open
follow-up task**; a new one closes the old (`openFollowUpTask`).

| Task type | Subject starts with | Who | Created when | Due |
|---|---|---|---|---|
| `QUOTE_PREPARE` | Prepare quotation QR-… | Assigned back office | Request created (or first assigned / started) | `dueAt` |
| `QUOTE_PREPARE` | Revise quotation QR-… | Assigned back office | Customer asks for a revision | new `dueAt` |
| `QUOTE_FOLLOWUP` | Send missing details for | Raiser | Desk asks for info | now |
| `QUOTE_FOLLOWUP` | Share quotation with customer (or Share revised quotation…) | Raiser | Comparison sent | now |
| `QUOTE_FOLLOWUP` | Follow up quotation with customer | Raiser | Customer update with a next follow-up date | that date |
| `QUOTE_FOLLOWUP` | Quote expiring (Insurer): | Raiser | Reminder job (below) | earlier of `validUntil` and now + 4 h |
| `QUOTE_FOLLOWUP` | Customer chose X on the portal, collect payment: | Raiser | Portal pick imported | now + 2 h |

Tasks close automatically: desk task when the comparison is sent; follow-up when the employee answers an
info request, on revision, on converted/lost, or on cancel.

**Quote validity reminder** (`src/services/quoteReminders.ts`): runs 20 s after start, then every
`RENEWAL_REMINDER_INTERVAL_MINUTES` (default 60; 0 turns it off). It picks `RECEIVED` offers on `READY`/`SHARED`
requests whose `validUntil` is between 24 hours ago and the end of tomorrow (India time). Once per offer and
validity date (it checks for an existing reminder by offer id and date) it writes a `QUOTE_EXPIRING` event and opens the follow-up task above.

**Sidebar badge** (`GET /api/v1/quotations/summary`): my desk-open requests + my raised requests in `READY`
or `INFO_NEEDED` + my `SHARED` requests whose next follow-up is due.

## 15. Tracker and Insights

**Tracker** (`/dashboard/quotations`, `GET /api/v1/quotations`): scopes "Raised by me", "Assigned to me"
(desk), "Everyone" (desk and managers); filters At the desk (`open`), Overdue, With employee / customer
(`active` = READY+SHARED), Closed, All; search by customer, reg no, mobile or `QR-` number; branch and date
range. Up to 500 rows. **Export CSV** (`trackerCsv`) writes one row per request with every time, quote and
customer field (opens in Excel).

**Insights** (`/dashboard/quotations/insights`, `GET /api/v1/quotations/analytics?from=&to=`, desk and
managers only). Default range: last 30 days by request date. Formulas from the route:

| Metric | Formula |
|---|---|
| Requests | requests raised in the range |
| Pending at desk | status in NEW / IN_PROGRESS / INFO_NEEDED |
| Overdue now | `turnaround().overdue` |
| Avg turnaround | mean of `net` minutes over requests with `completedAt` |
| On time | (completed and not late) ÷ completed × 100, 1 decimal |
| Shared with customer | requests with `sharedAt` |
| Quote → policy (conversion) | converted ÷ shared × 100, 1 decimal |
| Waiting in desk queue | mean `pickup` over all requests |
| Waiting on insurers | mean `insurer` over completed requests |
| Back office (rest) | max(0, avg turnaround − waiting on insurers) (computed in the panel) |
| Waiting on employee | mean `onHold` over completed requests |
| By employee / branch / back office | per group: total, open, overdue, completed, late, shared, converted, avg net TAT; back office also avg pickup |
| Insurer response | per insurer: asked, received, declined, cheapest (times it had the lowest premium on a request), won (converted with it as final insurer), avg response = mean(`receivedAt` − `requestedAt`) |
| Reasons for delay | count by `delayReason` |
| Customer response | count by latest `customerStatus` |
| Business won | sum of `finalPremium` over CONVERTED requests with a final premium |
| Commission | per request round(`finalPremium` × rate ÷ 100), rate = `commissionPct[finalInsurer]`; requests with no rate counted as "untracked"; also split by insurer and by employee |
| Why customers did not buy | LOST or NOT_INTERESTED, grouped by `lostReason` (else remark, else "No reason given"), case and spaces ignored, top 15 |
| Requests per day | count and completed per day of `requestedAt` (UTC date) |

## 16. Settings

`quote_desk` in `SystemSetting` (`src/services/settings.ts`; validated in `src/routes/settings.ts`; edited in
Admin → Quotation desk, `src/app/dashboard/admin/page.tsx`). Admins only.

| Field | Default | Rule |
|---|---|---|
| `assigneeIds` | [] (falls back to all `BACK_OFFICE` users) | active CRM users |
| `tatHours` | 4 | 0.5 to 168 |
| `defaultInsurers` | TATA_AIG, BAJAJ_ALLIANZ, ICICI_LOMBARD, HDFC_ERGO, RELIANCE_GENERAL, GO_DIGIT | known insurer codes |
| `branches` | Ahmedabad | up to 50 names (offered when setting up users) |
| `officeStart` / `officeEnd` | 10:00 / 19:00 | HH:MM, end after start |
| `workDays` | 1–6 (Mon–Sat; 0 = Sunday) | at least one |
| `empanelled` | {} | category → known insurer codes. With a list, only those companies can be asked; empty = all. The usual companies are ticked if the list has them, else the whole list |
| `commissionPct` | {} | insurer code → 0 to 50 %, blank = not tracked |

Env vars used: `ANTHROPIC_API_KEY`, `CLAUDE_READER_MODEL`, `OPENAI_KEY` / `OPENAI_API_KEY`, `OPENAI_READER_MODEL`, `RENEWAL_REMINDER_INTERVAL_MINUTES`,
`CLIENT_SYNC_INTERVAL_SECONDS`.

## 17. Limits and not built

Not built (need the owner's provider accounts):
- **Automatic WhatsApp sending** (WhatsApp Business API). Today the desk and employees use `wa.me` links with
  prefilled text and send by hand; "Mark forwarded" is a manual tick.
- **Online payment links** (payment gateway). "Collect payment" is a task, not a link.

Known limits found in the code:
- The default "Recommended quote" in the Send-comparison dialog is the **cheapest** quote, and it is always
  sent, so in practice `recommendedOfferId` is set and the sheet's "cheapest with all wanted add-ons"
  fallback only applies when the desk clears it or the sheet is opened before sending. The detail page and
  WhatsApp text also fall back to the cheapest, not `bestMatch`. **Provisional** follow-up: preselect `bestMatch`.
- Turnaround minutes and insurer response times are clock time; only the due time uses office hours. A request
  raised in the evening and finished next morning shows a long "Avg turnaround" while still being on time.
- Resuming from hold shifts `dueAt` by clock minutes, not office minutes.
- A revision overwrites `requestedAt`; tracker and Insights treat it as a new request date.
- Marking Converted without attaching the new policy still supersedes the previous policy but files no new one.
- "Requests per day" groups by UTC date, so requests between 00:00 and 05:30 India time fall on the previous day.
- The portal's own "Get a Quote" request (client `quotation` request type) still becomes a plain
  `QUOTE_PREPARE` task for an agent (`REQUEST_TASK`, `clientSync.ts`), not a desk `QuoteRequest`. **Provisional** follow-up.
- ~~The detail page showed the Cancel button to desk users who cannot cancel.~~ **Fixed 2026-12-23**: the button now
  shows only to the raiser and to SUPER_ADMIN, ADMIN and MANAGER, matching the server.
- Expect merge conflicts with the calling-suite and record-lifecycle work in `prisma/schema.prisma`,
  `users.ts`, `clientSync.ts`, `admin/page.tsx`, `TaskQueue.tsx`, `Sidebar.tsx`. Policy auto-expiry must leave
  `superseded` policies alone.

Related change shipped with the desk: **no "verify policy" step**. Policies uploaded by staff or clients are
saved at once; `/dashboard/verify` redirects to `/dashboard/documents/upload`; the portal page counts recent
client uploads "for awareness only". One-off script `Qura-crm-server/scripts/close-verify-tasks.ts` closes old
open `DATA_VERIFICATION` tasks.

## 18. Deploy steps

1. `Qura-crm-server`: `npm run db:push` (Prisma `db push`; there is no migrations folder).
2. `qura-client-server`: `alembic upgrade head` (adds `client.quote_choices`).
3. Optional: `npx ts-node scripts/close-verify-tasks.ts` in `Qura-crm-server`.
4. Admin → Quotation desk: assignees, TAT hours, office hours and days, default insurers, branches, commission rates.
   Give back-office staff the `BACK_OFFICE` role and a branch.
5. Set `ANTHROPIC_API_KEY` for quote reading, and `OPENAI_API_KEY` as the backup.

## 19. File map

| Repo | File | What |
|---|---|---|
| Qura-crm-server | `prisma/schema.prisma` | `QuoteRequest`, `QuoteOffer` (`addOnPremiums`, `validUntil`), `QuoteRequestEvent`, `Document.quoteRequestId`, `Role.BACK_OFFICE`, `User.branch`, task types `QUOTE_PREPARE` / `QUOTE_FOLLOWUP` |
| | `src/routes/quotations.ts` | All endpoints, mounted at `/api/v1/quotations` (`src/index.ts`) |
| | `src/services/quoteDesk.ts` | Statuses, assignment, tasks, `turnaround`, `workingDue` |
| | `src/services/quoteExtractor.ts` | Quote PDF reading, `COVER_OPTIONS`, `canonicalCover` |
| | `src/services/quoteReminders.ts` | Quote validity reminders (started in `src/index.ts`) |
| | `src/services/settings.ts`, `src/routes/settings.ts` | `quote_desk` setting and validation |
| | `src/services/clientSync.ts` | Imports portal quote choices |
| | `src/routes/tasks.ts` | Task list resolves `quote_request` tasks to the customer |
| | `src/routes/users.ts` | `branch` on create / update user |
| | `src/routes/documents.ts`, `src/routes/portal.ts`, `scripts/close-verify-tasks.ts` | No-verify-step changes |
| Qura-crrm-panel | `src/app/dashboard/quotations/page.tsx` | Tracker + CSV |
| | `…/quotations/new/page.tsx` | Requisition form |
| | `…/quotations/[id]/page.tsx` | Detail, desk actions, thread, customer update |
| | `…/quotations/[id]/comparison/page.tsx` | Comparison sheet |
| | `…/quotations/insights/page.tsx` | Insights dashboard |
| | `src/lib/quotations.ts` | Types, labels, `bestMatch`, `requisitionText`, `trackerCsv`, `COVER_HELP` |
| | `src/components/Sidebar.tsx`, `src/components/TaskQueue.tsx`, `src/app/dashboard/renewals/page.tsx`, `src/app/dashboard/leads/[id]/page.tsx`, `src/app/dashboard/admin/page.tsx`, `src/app/dashboard/verify/page.tsx` | Entry points, badge, settings, verify redirect |
| qura-client-server | `app/db/models/quotes.py`, `alembic/versions/20261223_0008_0008_quote_choices.py`, `app/modules/quotes/` | Portal quote list and choice |
| Qura-client-panel | `src/pages/Quotes.tsx`, `src/services/quote.service.ts` (+ test), `src/components/layout/AppSidebar.tsx` | My Quotes page and badge |

## Verification

As reported by the build session, re-run on 2026-12-23 after the last fixes on the committed code: CRM API smoke
test 54/54 on a fresh throwaway Postgres with the production role layout; portal → CRM end-to-end 18/18 on a
database with the production role layout (each app read-only on the other's schema); extra checks: a staff upload
whose policy number belongs to another customer is refused (409 `DUPLICATE_POLICY`, nothing stored) and a
same-customer re-upload links the same policy; the quote-expiry reminder is created once per offer and date.
Browser checks of the form, detail page, comparison sheet and portal My Quotes; crm-server `tsc`, CRM panel
`next build`, client panel `tsc` and vitest (31 passed), qura-client-server `ruff` and pytest (253 passed on the
merged code before the new tests, plus 9 new tests in `tests/test_quotes_api.py` passed). Level: **L1** with
build-session runtime checks. No named human `L2` check and no `L3` sign-off yet. Committed and pushed on
`feat/quotation-desk` (commits above); merged into `main` and deployed to UAT 2026-12-23.
