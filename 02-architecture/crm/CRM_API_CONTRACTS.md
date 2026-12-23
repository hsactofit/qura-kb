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

> **Who can call what** (branch `feat/team-access-schedule`, not live yet): lists return only records the user may see, and
> some actions need a permission. Rules and the endpoints for team, schedule, leave, notifications, task editing,
> do-not-call requests, the renewal call list and user handover are in [Team, access, tasks and schedule](TEAM_ACCESS_AND_SCHEDULE.md).

### 🔑 Auth & Session APIs
- `POST /api/v1/auth/login`: Authenticate internal user (Email + Password) -> Sets HTTP-only JWT cookie & returns user object.
- `GET /api/v1/auth/me`: Get currently logged-in user profile, data scope & permissions.
- `POST /api/v1/auth/change-password`: Choose a new password; signs out every other device.
- `POST /api/v1/auth/logout`: Clear session cookies.

### 🏢 Account & Customer 360 APIs
- `GET /api/v1/accounts`: List accounts (with filters, pagination, search).
- `POST /api/v1/accounts`: Create new account.
- `GET /api/v1/accounts/:id`: Get complete Customer 360 profile (policies, contacts, activities, coverage gap matrix).
- `PATCH /api/v1/accounts/:id`: Update account details.

### 👤 Contact & Channel APIs
- `GET /api/v1/contacts`: List contacts.
- `POST /api/v1/contacts`: Create contact linked to an account.

### 🎯 Lead Lifecycle APIs
- `GET /api/v1/leads`: List leads with status state filter.
- `POST /api/v1/leads`: Intake lead (applies duplicate matching service).
- `PATCH /api/v1/leads/:id/status`: Advance lead status state machine (`NEW` -> `ATTEMPTING_CONTACT` -> `CONNECTED` -> `ACTIVE_OPPORTUNITY`, etc.).

### 📜 Policy Intelligence & Document APIs
- `GET /api/v1/policies`: List policies (with expiry date filters).
- `POST /api/v1/policies`: Create policy manually.
- `POST /api/v1/documents/upload`: Upload policy PDF document (saves to Cloudflare R2 & enqueues OCR extraction).
- `GET /api/v1/documents/:id/extractions`: Fetch OCR extraction candidate fields and confidence scores.
- `POST /api/v1/documents/:id/verify`: Human verification endpoint (approves extracted policy fields and creates/verifies policy object).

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
2026-12-23 (`d199814`) and deployed to UAT; production not yet**. API smoke test 54/54 against a fresh throwaway Postgres with the production role layout (re-run 2026-12-23 on the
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
| `GET /api/v1/settings` | Adds `quote_desk` to the response |
| `PUT /api/v1/settings/quote_desk` (admins) | New key. Validates: `assigneeIds` active users; `tatHours` 0.5–168; `defaultInsurers` and `commissionPct` keys known insurer codes; commission 0–50 %; `officeStart`/`officeEnd` `HH:MM` with end after start; `workDays` 0–6, at least one; `branches` max 50. Shape in [CRM_DATABASE_SCHEMA](CRM_DATABASE_SCHEMA.md#system_settings-key-quote_desk) |
| `POST/PATCH /api/v1/users` | Accept and return `branch` |
| `POST /api/v1/documents/upload` | **No verify step.** The policy is created at once from what was read (or linked to an existing policy with the same number), `verified_at` set; response adds `policy`. Lead moves to `POLICY_RECEIVED`. The `%PDF` marker may be anywhere in the first 1 KB |
| `GET /api/v1/documents/pending` | Now means "recent policy uploads, last 30 days" (max 30), a shortcut to reopen and correct one; nothing waits on it. `?source=CLIENT_PORTAL` = portal uploads only |
| `POST /api/v1/documents/:id/verify` | Kept for compatibility but now means **save details**: creates the policy for an old upload without one, otherwise updates it (no `409 ALREADY_VERIFIED`). Audit `DETAILS_SAVED`, activity `POLICY_UPDATED` |
| `GET /api/v1/portal/summary` | `pendingReviews` now counts policies clients uploaded on the portal in the last 7 days (awareness only), not unverified documents |
| `GET /api/v1/tasks/…` | Tasks with `related_type = 'quote_request'` are enriched with the request's customer name and phone |
