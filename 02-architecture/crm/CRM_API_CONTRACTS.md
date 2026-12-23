# 04 - API Contracts & Endpoint Specification

All backend endpoints are scoped under `/api/v1/` and return consistent JSON structures.

---

## 📩 Standard API Response Envelopes

### Success Response (`HTTP 200 / 201`)

```json
{
  "success": true,
  "data": {
    "id": "9b1deb4d-3b7d-4bad-9bdd-2b0d7b3dcb6d",
    "display_name": "Acme Logistics Pvt Ltd",
    "type": "COMPANY"
  },
  "meta": {
    "page": 1,
    "limit": 20,
    "total": 1
  }
}
```

### Error Envelope (`HTTP 400 / 401 / 403 / 404 / 500`)

```json
{
  "success": false,
  "error": {
    "code": "TELEPHONY_TEMPORARILY_UNAVAILABLE",
    "message": "Calling is temporarily unavailable. Your task has been preserved.",
    "request_id": "req-9812401",
    "retryable": true,
    "details": []
  }
}
```

---

## 🛣 Core REST Endpoint Groups

> **Who can call what** (live since 2026-12-23): lists return only records the user may see, and
> some actions need a permission. Rules and the endpoints for team, schedule, leave, notifications, task editing,
> do-not-call requests, the renewal call list and user handover are in [Team, access, tasks and schedule](TEAM_ACCESS_AND_SCHEDULE.md).

### 🔑 Auth & Session APIs
- `POST /api/v1/auth/login`: Authenticate internal user (Email + Password) -> Sets HTTP-only JWT cookie & returns user object.
- `GET /api/v1/auth/me`: Get currently logged-in user profile, data scope & permissions.
- `POST /api/v1/auth/change-password`: Choose a new password; signs out every other device.
- `POST /api/v1/auth/logout`: Clear session cookies.

> **Record lifecycle** (live since 2026-12-23): items marked **(RL)** below are written and
> pass the automatic tests. Status: [tracker](../../04-tracking/CRM_LIFECYCLE_TRACKER.md). Why:
> [ADR-004](../../06-decisions/ADR-004-record-lifecycle.md). Common rules are under [Record lifecycle rules](#record-lifecycle-rules).

### 🏢 Account & Customer 360 APIs
- `GET /api/v1/accounts?search=&type=`: List accounts. Without `page` it returns at most 500.
  **(RL)** adds `view=live|archived`, `page` and `limit`, with `meta { page, limit, total }`. Each row has `shared` and `canEdit`.
- `GET /api/v1/accounts/options?search=` **(RL)**: up to 20 customers for pickers: `id, displayName, type, mobile, policies, canEdit`.
- `POST /api/v1/accounts`: Create new account.
- `GET /api/v1/accounts/:id`: Get complete Customer 360 profile (policies, contacts, activities, coverage gap matrix). **(RL)** adds service requests, complaints, `shared`, `canEdit` and `canArchive`. When `shared` is true, only the reader's own records are in the answer and the owner is `null`.
- `PATCH /api/v1/accounts/:id` **(RL)**: `displayName, legalName, gstin, type, ownerUserId` (owner needs `leads.assign` or `tasks.assign`; the present and the new owner must both be in the user's team). The old owner's policies on this customer move too, with their open tasks. Listed here before, but not built until now. An archived customer: `409 ACCOUNT_ARCHIVED`.
- `POST /api/v1/accounts/:id/archive` `{ reason }`, `POST …/restore` **(RL)**: only the owner, the people above, or a role with `customers.editAll`, else `403`. `409 ACCOUNT_IN_USE` with counts while there are live leads, open deals, active policies, open claims, requests, complaints or quotations. Open tasks are cancelled. There is no delete. New work (also a claim, request, complaint or quotation) restores an archived customer.

### 👤 Contact & Channel APIs
- `GET /api/v1/compliance/contacts`: List contacts (there is no `GET /contacts`). **(RL)** adds `search, page, limit` and `canEdit` on each row.
- `POST /api/v1/contacts` **(RL)**: `accountId, name, mobile, email?, designation?`.
- `PATCH /api/v1/contacts/:id` **(RL)**: `name, mobile, email, designation, preferredLanguage, isPrimary` (one primary per account).
- `DELETE /api/v1/contacts/:id` **(RL)**, admin only: `409 CONTACT_IN_USE` for the only or primary contact, one on the do-not-call list, or one with leads, calls, deals or open tasks.

### 🎯 Lead Lifecycle APIs
- `GET /api/v1/leads`: List leads with status state filter. **(RL)** adds `view=live|archived|bin` (default `live`; `bin` is admin only).
- `POST /api/v1/leads`: Intake lead (applies duplicate matching service).
- `PATCH /api/v1/leads/:id/status`: Advance lead status state machine (`NEW` -> `ATTEMPTING_CONTACT` -> `CONNECTED` -> `ACTIVE_OPPORTUNITY`, etc.). **(RL)** closing a lead closes its open deals: `WON` -> `CLOSED_WON`, others -> `CLOSED_LOST` with `lostReason` and `closedAt`. `INVALID` and `DUPLICATE` do not need a reason. Reopening a lead does not reopen its deals.
- `PATCH /api/v1/leads/:id` **(RL)**: `name, mobile, email, productInterest, source`. Name, mobile and email are saved on the contact. A mobile that belongs to another contact: `409 DUPLICATE_CONTACT`, with `{ accountId }` only if the user may see that customer. On the do-not-call list: `409 CONTACT_SUPPRESSED`. Somebody else saved first: `409 LEAD_CHANGED`.
- `POST /api/v1/leads/archive` `{ leadIds[], reason }`, `POST /api/v1/leads/restore` `{ leadIds[] }` **(RL)** -> `{ updated }`. Archiving cancels open tasks and keeps the status. Restoring from the bin is admin only.
- `POST /api/v1/leads/delete` `{ leadIds[] }` **(RL)**, admin only -> `{ deleted, skipped: [{ id, name, reason }] }`. Leads with calls, documents, deals or quotations are skipped.
- `POST /api/v1/leads/:id/merge` `{ intoLeadId }` **(RL)** -> the lead that is kept. Both must be visible, and share a contact or mobile unless the user has `leads.assign`. The source becomes `DUPLICATE`, is archived and gets `mergedIntoId`. Its quotations move too. A won source, or a closed target while the source is open, is refused (`LEAD_CLOSED`).
- `PATCH /api/v1/leads/reassign-bulk`: **(RL)** the lead's open deals, open quotations and their follow-up tasks move too. The customer moves if nobody owns it, or if it belonged to the old person and they have nothing else open on it.
- `GET /api/v1/leads/:id` still opens an archived lead, and a deleted one for admins. Any change except restore: `409 LEAD_ARCHIVED`.

### Sheet import (RL)

Files: `.xlsx`, `.csv`, `.tsv`; up to 10 MB, 5,000 rows a sheet and 300 columns. The old `.xls` is refused. The column names may
be in any of the first 20 rows, or missing.

| Endpoint | Body | Answer |
|---|---|---|
| `POST /api/v1/leads/import/parse` | multipart `file`, `raw=1` | `{ fileName, sheets[{ name, kind, importable, problem, columns[{ header, label, field, by, mappedTo }], rows, validCount }], ai, fields }`. Saves nothing |
| `POST /api/v1/leads/import/preview` | up to 500 rows | The rows as they would be saved, each with `error` if it would be skipped, and `agent` when the sheet names a CRM user. Saves nothing |
| `POST /api/v1/leads/import` | up to 50 rows, `columns`, `kind`, `source`, `assignedTo`, `matchCallers` (on unless `false`; needs `leads.assign`; only people you may assign to) | What was added and what was skipped, with the reason. Imports run one at a time: a second one waits |

- `by` is `name` (known column name) or `ai`. `ai` for the whole file is `not_needed`, `used`, `off` (no key) or `failed`.
- `kind` is `leads` or `policies`. Rows need a name and a mobile. Policies also need the policy number. A sheet with both a policy number and a closure date column starts as `policies`.
- **Fields:** `name mobile email source product regNo make model fuelType chassisNo engineNo regDate expiryDate insurer premium
  policyNumber closureDate caller nextFollowUp callStatus remarks fatherName address`. Anything else is kept in `details.other`.
- **Lead source:** `WHATSAPP_INTEGRATION PARTNER_REFERRAL CUSTOMER_REFERRAL WALK_IN WEBSITE_INQUIRY MANUAL_ENTRY`, or
  `EXCEL_IMPORT` when nothing is chosen. The row's own source wins. The one picked for the file fills the gaps.
- A row for a colleague's customer is skipped with the [neutral message](#record-lifecycle-rules).

### 💼 Opportunity (Deal) APIs
- `GET /api/v1/opportunities`, `POST /api/v1/opportunities`: List and create. `?view=deleted` lists the deleted ones (admins).
- `POST /api/v1/opportunities/delete` and `/restore` (admins): `{ ids }`, up to 500. Returns `{ updated }`. An unknown id changes nothing (404). Audited.
- `GET /api/v1/quotations?status=deleted` (admins), `POST /api/v1/quotations/delete` and `/restore` (admins): `{ ids }`. A deleted quotation answers 404 everywhere else.
- `GET /api/v1/portal/requests?status=deleted` (admins), `POST /api/v1/portal/requests/delete` and `/restore` (admins): `{ ids }` are the task ids. An open request is cancelled, and reopened on restore. The portal itself is not changed.
- `PATCH /api/v1/opportunities/:id` **(RL)**: `categoryId, type, estimatedPremium, expectedCloseDate, ownerUserId`.
- `PATCH /api/v1/opportunities/:id/stage`: `{ stage, estimatedPremium? }`. **(RL)** adds `lostReason`, required for `CLOSED_LOST`. `closedAt` is set on closing and cleared on reopening.

### 📜 Policy Intelligence & Document APIs
- `GET /api/v1/policies`: List policies (with expiry date filters).
- `POST /api/v1/policies`: Create policy manually.
- `PATCH /api/v1/policies/:id` **(RL)**: `policyNumber, insurerId, categoryId, startDate, expiryDate, premium, sumInsured, ownerUserId, accountId`. Expiry must be after the start (also when adding). `accountId` moves the policy to another customer: `409 POLICY_IN_USE` if it has claims, requests, complaints or a lead's deal, came from the portal, or its customer uses the portal. The status follows the expiry date only when it is `active` or `expired`.
- `PATCH /api/v1/policies/:id/status` **(RL)**: `{ status: active | cancelled | lapsed, reason }`. `superseded` is written elsewhere and never overwritten automatically.
- `POST /api/v1/documents/upload`: Reads a policy PDF and saves the policy at once. The panel now uses `read` and `save` below.
- `GET /api/v1/documents/:id/extractions`: Fetch OCR extraction candidate fields and confidence scores.
- `POST /api/v1/documents/:id/corrections`: Save corrected details. The old name, `/verify`, still answers. Nothing waits for verification.

**Upload in two steps (RL).** PDF only, up to 15 MB. An upload is a policy as soon as it is saved.

| Endpoint | Body | Answer |
|---|---|---|
| `POST /api/v1/documents/read` | multipart `file` | `{ fileName, checksum, fields, doubts, scanned, warning, extractorVersion, duplicate, customer }`. **Stores nothing.** `doubts` says why a field needs a look |
| `POST /api/v1/documents/match` | `{ policyNumber?, mobile?, registrationNumber?, insuredName? }` | `{ duplicate, customer }` again, after a correction |
| `POST /api/v1/documents/save` | multipart `file` and `data` = `{ policy, leadId \| accountId \| newCustomer { type, name, mobile, email } }` | `201 { policy, account, documentId, viewUrl, addedToExisting }`, `200` if it was already saved |
| `POST /api/v1/documents/:id/reject` | `{ reason }` | "Wrong document": the policy made from it is cancelled, its number is free again and its renewal task and deal close. If it came from a sale, last year's policy counts again. The file is kept |
| `GET /api/v1/documents/:id/file` | | The PDF |

- `customer` is `{ candidates[{ id, displayName, mobile, archived, doNotCall, by, sure }], restricted }`. `restricted` means a match
  exists that the user may not see. `duplicate` has ids only for a customer the user may see.
- Number, insurer, category and expiry date are required. The server checks everything again.
- Same number at the same customer: the PDF is added to that policy and its details stay. At another customer:
  `409 DUPLICATE_POLICY` before anything is stored.
- Other errors: `413 FILE_TOO_LARGE`, `422 PDF_LOCKED`, `422 PDF_DAMAGED`, `409 DUPLICATE_CONTACT`, `409 POLICY_IN_USE` (reject with
  claims, requests or complaints), `409 WRONG_DOCUMENT` (already rejected).

### 🛡 Claim APIs
- `GET /api/v1/claims`, `POST /api/v1/claims`, `PATCH /api/v1/claims/:id/status`, `POST /api/v1/claims/:id/documents`, `GET /api/v1/claims/documents/:documentId/url`.
- `PATCH /api/v1/claims/:id` **(RL)**: `claimedAmount, claimType, incidentDate, surveyorName, handlerUserId, remarks`. Open claims only (`CLAIM_CLOSED`). The claimed amount cannot be below the approved one. The list has `canEdit`.
- Status `WITHDRAWN` **(RL)**: from any open status, `remarks` required, then closed like `REJECTED`.
- `DELETE /api/v1/claims/documents/:documentId` **(RL)**, admin only: not when the claim is closed.

### 🧾 Service requests, complaints and suggestions (RL, all new)

| | Service requests `/api/v1/tickets` | Complaints `/api/v1/grievances` |
|---|---|---|
| List, open | `GET ?status=&owner=mine\|all&page=`, `GET /:id` | same |
| Create | `POST { accountId, ticketType, subject, description?, priority?, policyId?, dueAt?, ownerUserId? }` | `POST` with `category` instead of `ticketType`. Due in 14 days unless `dueAt` is given |
| Change | `PATCH /:id`, same fields and `status`. `RESOLVED` needs `resolution` | `PATCH /:id`, same fields and `status`. `RESOLVED` needs `resolution` |
| Type or category | `ENDORSEMENT NAME_CHANGE VEHICLE_TRANSFER POLICY_COPY ADDRESS_CHANGE NOMINEE_CHANGE CANCELLATION OTHER` | `CLAIM POLICY_SERVICE MIS_SELLING REFUND STAFF_BEHAVIOUR DELAY OTHER` |
| Status | `OPEN IN_PROGRESS WAITING_CUSTOMER RESOLVED CANCELLED` | `OPEN IN_PROGRESS ESCALATED RESOLVED REJECTED` |

These tickets are not the client portal's requests (`client.support_tickets`), which stay in the Portal Inbox.

- `GET /api/v1/suggestions?status=`, `POST { kind, title, body?, page? }`: Ideas and problems about the CRM itself. Kinds: `IDEA PROBLEM`.
- `POST /api/v1/suggestions/:id/vote`: Add or remove your vote.
- `PATCH /api/v1/suggestions/:id`: `title, body` by the author while `NEW`; `status, reply` by admins, which notifies the author.
- `DELETE /api/v1/suggestions/:id`: By the author while `NEW`, or by admins.

### Record lifecycle rules

- **Who:** people edit and archive their own work and their team's. `customers.viewAll` is read only. Only `SUPER_ADMIN` and
  `ADMIN` delete leads, contacts and claim documents. Rules: [combined build](TEAM_ACCESS_AND_SCHEDULE.md#changes-in-the-combined-build-live-since-2026-12-23).
- **What the screen may offer:** `shared` (you see only your own records on this customer), `canEdit`, `canArchive`. The server
  checks again on every change.
- **A colleague's customer** is refused everywhere with one neutral message, without a name or id: "This customer already belongs
  to another employee. Ask your manager to assign them to you."
- **Handover:** `POST /api/v1/users/:id/handover` also moves open requests, complaints and quotations. `GET …/workload` counts
  `leads, tasks, customers, policies, opportunities, claims, tickets, grievances, quotations, reports`.
- **PATCH:** a missing field is unchanged. `null` or `''` clears an optional field. If nothing changed, it returns 200 and writes no audit row.
- **Audit:** every create, edit, archive, restore and delete. Edits store `{ field: { from, to } }` for the changed fields only.
- **People to assign to:** `GET /api/v1/leads/users`.

### ⚡ Tasks & My Day Queue APIs
- `GET /api/v1/tasks/my-day`: Get prioritized task list for logged-in agent (overdue callbacks, urgent renewals, new leads first-contact SLA).
- `PATCH /api/v1/tasks/:id/complete`: Complete task with mandatory completion reason / activity link. A repeating task creates the next one.
- List, edit, bulk move, cancel, comments: [endpoints](TEAM_ACCESS_AND_SCHEDULE.md#endpoints-all-under-apiv1).

### 📞 Telephony & Smartflo Integration APIs
- `POST /api/v1/telephony/click-to-call`: Initiate outbound click-to-call.
- `POST /api/v1/integrations/smartflo/webhooks?event=…`: Smartflo webhook receiver (`RECEIVED`, `AGENT_RINGING`, `AGENT_ANSWERED`, `CONNECTED`, `MISSED_CUSTOMER`, `ENDED`). Secret in `X-Smartflo-Secret`.
- `GET /api/v1/telephony/calls`, `/calls/:id`, `/calls/export`: call log, full call, CSV (`calls.export`).
- `GET|POST /api/v1/telephony/calls/:id/recording`: play (supports ranges) or upload a recording.
- `POST /api/v1/telephony/calls/:id/analyse`, `PUT …/review`, `POST …/review/acknowledge`: AI review, manager review, employee confirmation.
- `POST /api/v1/telephony/calls/:id/hangup`, `…/transfer`, `…/link`: end, transfer, attach to a lead.
- `GET /api/v1/telephony/live`, `POST …/live/join` (`LISTEN`, `WHISPER`, `BARGE`): live board (`calls.live`).
- `GET /api/v1/telephony/analytics`, `/incoming`, `/customer/:contactId`, `/colleagues`.
- `GET /api/v1/telephony/setup`, `/setup/agents`, `PUT /setup/users/:id`, `POST /setup/sync`, `/setup/retry-failed` (admins).
- `POST /api/v1/telephony/calls/:id/disposition`: Save business disposition after call completion (creates next task or updates opportunity stage).

---

## 📞 Example Outbound Click-to-Call Request

`POST /api/v1/telephony/click-to-call`
Headers: `Idempotency-Key: 550e8400-e29b-41d4-a716-446655440000`

```json
{
  "contact_id": "b3e1c667-27e1-450f-90e6-b6033878b19a",
  "related_type": "opportunity",
  "related_id": "a1f2c3d4-e5f6-7890-abcd-ef1234567890",
  "purpose": "RENEWAL_SERVICE"
}
```

Response:
```json
{
  "success": true,
  "data": {
    "crm_call_id": "call-77123-uuid",
    "status": "REQUESTED",
    "message": "Call initiated. Ringing agent leg..."
  }
}
```

---

## Quotation desk API (`/api/v1/quotations`, 2026-12-23)

Source: `Qura-crm-server/src/routes/quotations.ts` (mounted in `src/index.ts`), helpers in `src/services/quoteDesk.ts`,
`src/services/quoteExtractor.ts`. Committed and pushed on branch `feat/quotation-desk` (commit `77a5749`), **merged into `main`
2026-12-23 (`d199814`) and deployed to UAT; in production 2026-12-23**. API smoke test 54/54 against a fresh throwaway Postgres with the production role layout (re-run 2026-12-23 on the
committed code). Tables: [CRM_DATABASE_SCHEMA → Quotation desk tables](CRM_DATABASE_SCHEMA.md#quotation-desk-tables-2026-12-23).

Errors use the envelope actually produced by `src/lib/http.ts`: `{ "success": false, "error": { "code", "message", "details" } }`
(`request_id` / `retryable` shown above are not set by this code). Validation errors are `400 INVALID_INPUT`.

### Who may do what

Every route needs a logged-in CRM user (`authenticateToken`, JWT cookie). On top of that:

| Role in the request | Who counts | Used by |
|---|---|---|
| **See all** (`canSeeAll`) | `SUPER_ADMIN`, `ADMIN`, `MANAGER`, any `BACK_OFFICE` user, or a user listed in `quote_desk.assigneeIds` | list scope `all`, `analytics`, `reassign` |
| **Desk** (`assertDesk`) | the assigned person, any desk user (as above), or a manager | `start`, `INFO_NEEDED` messages, `insurers`, `offers`, `complete` |
| **Raiser** (`assertRaiser`) | the employee who raised it, or a manager | `customer-update`, `cancel` |
| **Can open one request** (`loadRequest`) | see-all users, the raiser, or the assignee; anyone else gets `403 FORBIDDEN` | every `/:id` route |

Closed requests (`CONVERTED`, `LOST`, `CANCELLED`) reject desk edits with `409 REQUEST_CLOSED`.
Multipart routes send structured fields either as normal form fields or as one JSON string in a `data` field.
Uploads: PDF, JPEG, PNG, WebP, XLSX, XLS; max 15 MB each, 12 files per request. A PDF is recognised by the `%PDF` marker in the first 1 KB.
Single-request responses (`GET /:id` and every action) return the full request: all columns plus `ref` (`QR-0001`),
`account`, `raisedBy` (with `branch`), `assignedTo`, `offers[]`, `events[]` (with `actor`), `documents[]` (each with `viewUrl`;
a request raised from a saved policy also lists that policy's PDF as `QR_PREVIOUS_POLICY`), `previousPolicy`, and
`times` = `{ totalMinutes, onHoldMinutes, netMinutes, pickupMinutes, insurerMinutes, overdue, late, quotesReceived, quotesAsked }`.

### Reference and form helpers

| Method + path | Body / query | Response `data` | Notes |
|---|---|---|---|
| `GET /options` | — | `{ coverOptions, policyTypes, customerStatuses, delayReasons, defaultInsurers, tatHours, deskUsers[{id,name}], isDesk, seeAll, myBranch }` | Form choices and who the desk is |
| `POST /read-policy` | multipart `file` (PDF) | `{ warning, account: {id,displayName} \| null, fields: {customerName, customerMobile, categoryId, previousInsurer, previousPolicyNumber, previousPremium, previousIdv, policyExpiryDate, vehicleMake, vehicleModel, vehicleVariant, registrationNumber, manufacturingYear, fuelType, cubicCapacity, previousNcb, previousCoverages, previousAddOns[], planName} }` | Reads last year's policy into the form; `account` = existing customer matched by policy number or mobile. `400` if not a PDF |
| `GET /saved-policies?accountId=\|mobile=\|reg=` | query | `{ account, policies: [{ id, accountId, source, insurerId, policyNumber, categoryId, expiryDate, premium, status, document: {id,name,viewUrl} \| null, fields: {…same as read-policy} }] }` | Policies already on file (staff upload, portal upload, import), newest expiry first, max 20; `superseded` and `cancelled` left out. `reg` needs ≥ 6 characters and matches `policies.details.registrationNumber` |

### Create

`POST /` — multipart: `data` (JSON fields), `previousPolicy` (one PDF, optional), `attachments` (up to 10). JSON also accepted.

Fields: `customerName` (required, ≤ 200), `customerMobile`, `accountId`, `leadId`, `previousPolicyId` (a saved policy; ignored
when a `previousPolicy` file is sent), `categoryId` (default `MOTOR`), `policyType`, `vehicleMake`, `vehicleModel`, `vehicleVariant`,
`registrationNumber`, `manufacturingYear`, `fuelType`, `cubicCapacity`, `previousInsurer`, `previousPolicyNumber`, `previousPremium`,
`previousIdv`, `policyExpiryDate` (required unless `breakIn`), `breakIn`, `claimTaken`, `claimDetails`, `previousNcb`, `requiredIdv`,
`previousCoverages` (list or text), `requiredCoverages[]`, `insurersRequested[]` (insurer codes), `remarks`, `confirmDuplicate`.

What it does: finds or creates the customer (by `accountId`, the lead's account, the saved policy's account, or the mobile; else a
new `INDIVIDUAL` account `PROSPECT`), picks the back-office person (`pickDeskAssignee`: fewest open requests among
`quote_desk.assigneeIds`, else among active `BACK_OFFICE` users), sets `due_at` with office hours, files an uploaded previous
policy as a policy straight away (no checking step), stores attachments (`QR_CLAIM` if a claim was taken, else `QR_SUPPORTING`),
writes `CREATED` / `ASSIGNED` events, opens the desk's `QUOTE_PREPARE` task, logs a `QUOTATION_REQUESTED` activity and moves the
lead to `QUOTE_IN_PROGRESS`.

Response `201`: `{ id, ref, assignedToId }`.

Errors: `400` (missing name / expiry, bad mobile, claim taken without details or attachment, saved policy of another customer,
unknown insurer code), `404` (customer, lead, saved policy), and:

```json
{
  "success": false,
  "error": {
    "code": "DUPLICATE_REQUEST",
    "message": "QR-0012 is already open for this vehicle / policy.",
    "details": { "duplicate": { "id": "…", "ref": "QR-0012", "status": "IN_PROGRESS", "raisedBy": "<employee name>", "requestedAt": "…" } }
  }
}
```

`409 DUPLICATE_REQUEST` is returned when a request that is not closed, raised in the last 45 days, has the same registration
number (≥ 6 chars, not `NEW`), the same saved policy, or the same previous policy number. Send `confirmDuplicate: true` to raise anyway.
**Added with the record lifecycle work (live since 2026-12-23):**

- `GET /`: filters such as `raisedBy` only narrow what the person may see. Closed requests leave the raiser's list when the customer
  has moved to a colleague. The desk keeps what it worked on.
- `POST /`: the lead must be visible, in use and belong to that customer. A saved policy must be visible (`404` otherwise).
- Raiser actions also work for the person covering on leave, and for the people above.
- Every step that changes a request locks it. If it was changed since it was read: `409 REQUEST_CHANGED`. Reload and try again.
- A policy counts as active until the end of its last day in India.

Someone who may not open that request gets a neutral message without `details`: "A colleague
already has a quotation open for this vehicle or policy. Ask your manager."

### Lists and dashboards

| Method + path | Query | Response `data` |
|---|---|---|
| `GET /` | `scope=mine\|desk\|all` (default `all` for see-all users, else `mine`; non-see-all users only ever get their own or assigned), `status=open\|ready\|active\|closed\|overdue\|all\|<STATUS>`, `q` (name, reg no, mobile, `QR-n`), `branch`, `raisedBy`, `assignee`, `from`, `to` (bare date = whole day) | Up to 500 rows: request columns + `raisedBy`, `assignedTo`, `offers` (summary), `ref`, `hasComparisonFile`, `times`. The panel builds the CSV export from this |
| `GET /summary` | — | `{ deskOpen, overdue, toShare, followUps, badge }` for the signed-in user (sidebar badge) |
| `GET /analytics` | `from`, `to` (default last 30 days) | `{ from, to, totals {…, lost, conversionPct, onTimePct, avgPickupMinutes, avgInsurerMinutes, avgOnHoldMinutes}, byEmployee, byBranch, byDesk, byInsurer [{insurerId, asked, received, declined, cheapest, won, avgResponseMinutes}], delayReasons, revenue {premium, commission, policies, untracked, byInsurer, byEmployee}, lostReasons, customerStatuses, daily }`. See-all users only, else `403` |

### One request

| Method + path | Who | Body | Effect / errors |
|---|---|---|---|
| `GET /:id` | can open | — | Full request |
| `POST /:id/start` | desk | — | `NEW` → `IN_PROGRESS`, records `started_at`, assigns to caller if unassigned. `409 ALREADY_STARTED` |
| `POST /:id/messages` | can open (desk for `INFO_NEEDED`) | multipart or JSON: `body`, `kind` = `COMMENT` \| `INFO_NEEDED`, `attachments` | `INFO_NEEDED`: only in `NEW`/`IN_PROGRESS` (`409 NOT_IN_PROGRESS`), puts the clock on hold and gives the raiser a follow-up task. A raiser's reply while on hold → `INFO_PROVIDED`, back to `IN_PROGRESS`, due time moved by the hold. `400` if empty |
| `PUT /:id/insurers` | desk, open | `{ insurerIds[] }` | Records the insurers the request was forwarded to (`FORWARDED` event); unticking removes an insurer that has not quoted. `NEW` → `IN_PROGRESS` |
| `POST /:id/read-quote` | desk, open | multipart `file` (PDF or picture) | The figures in an insurer's quote, to fill the form: `insurerId, premium, idv, ncb, quoteNumber, validUntil, addOns[], addOnPremiums{}, warning?`. Saves nothing |
| `POST /:id/offers` | desk, open | multipart: `insurerId`, `premium`, `idv`, `ncb`, `addOns` (list or JSON text), `addOnPremiums` (object or JSON text), `validUntil`, `quoteNumber`, `notes`, `declined`; `file` | Adds or updates that insurer's quote. A PDF without a typed premium is read automatically (`readQuotePdf`: OpenAI when the `OPENAI_API_KEY` / `OPENAI_KEY` env var is set, else text rules). Add-on names are made standard. Response: full request + `readWarning` |
| `PATCH /:id/offers/:offerId` | desk, open | JSON, same fields; `declined` true/false | Edits a quote. `404` unknown offer |
| `DELETE /:id/offers/:offerId` | desk, open | — | Removes an insurer row |
| `POST /:id/complete` | desk | multipart: `recommendedOfferId`, `delayReason`, `note`; `comparison` file (optional) | → `READY`, sets `completed_at`, closes `QUOTE_PREPARE`, opens the raiser's "share quotation" task. `400` with no quote and no file, or past due without `delayReason`; `409 NOT_IN_PROGRESS` if already sent |
| `POST /:id/customer-update` | raiser | multipart: `customerStatus` (required), `remark`, `nextFollowUpAt`, `finalInsurer`, `finalPremium`, `lostReason`; `policy` (new policy PDF) | Sets `shared_at` on first use and status `SHARED`. `REVISION_REQUESTED` (remark required) → back to `IN_PROGRESS` with a fresh due time and a "revise" desk task. `CONVERTED` → files the new policy (from the PDF), marks the previous policy `superseded` (only if it was `active` or `expired`), account `lifecycle_status = CLIENT`. `LOST` / `NOT_INTERESTED` → `LOST`. `409 NOT_READY` while the desk still has it, `409 REQUEST_CLOSED` |
| `POST /:id/reassign` | see-all, open | `{ assigneeId }` | Moves the request and its open desk task. `400` inactive user |
| `POST /:id/cancel` | raiser, open | `{ reason }` (required) | → `CANCELLED`, closes its tasks |

### Changed endpoints (same branch)

| Endpoint | Change |
|---|---|
| `GET /api/v1/settings` | Adds `quote_desk` and `lead_sources` to the response |
| `PUT /api/v1/settings/lead_sources` (admins) | `[{ code, name, active }]`. A row without `code` is new and gets one. Saved codes cannot be left out, only renamed or switched off. Names are unique and at least one is active |
| `PUT /api/v1/settings/quote_desk` (admins) | New key. Validates: `assigneeIds` active users; `tatHours` 0.5–168; `defaultInsurers` and `commissionPct` keys known insurer codes; commission 0–50 %; `officeStart`/`officeEnd` `HH:MM` with end after start; `workDays` 0–6, at least one; `branches` max 50; `empanelled` is category → insurer codes (left out = keeps what is saved). `POST /quotations`, `PUT /quotations/:id/insurers` and a new insurer on `POST /quotations/:id/offers` answer 400 for a company outside the category's list. Shape in [CRM_DATABASE_SCHEMA](CRM_DATABASE_SCHEMA.md#system_settings-key-quote_desk) |
| `POST/PATCH /api/v1/users` | Accept and return `branch` |
| `POST /api/v1/documents/upload` | **No verify step.** The policy is created at once from what was read (or linked to an existing policy with the same number), `verified_at` set; response adds `policy`. Lead moves to `POLICY_RECEIVED`. The `%PDF` marker may be anywhere in the first 1 KB |
| `GET /api/v1/documents/pending` | Now means "recent policy uploads, last 30 days" (max 30), a shortcut to reopen and correct one; nothing waits on it. `?source=CLIENT_PORTAL` = portal uploads only |
| `POST /api/v1/documents/:id/corrections` (old name: `/verify`) | Kept for compatibility but now means **save details**: creates the policy for an old upload without one, otherwise updates it (no `409 ALREADY_VERIFIED`). Audit `DETAILS_SAVED`, activity `POLICY_UPDATED` |
| `GET /api/v1/portal/summary` | `pendingReviews` now counts policies clients uploaded on the portal in the last 7 days (awareness only), not unverified documents |
| `GET /api/v1/tasks/…` | Tasks with `related_type = 'quote_request'` are enriched with the request's customer name and phone |
