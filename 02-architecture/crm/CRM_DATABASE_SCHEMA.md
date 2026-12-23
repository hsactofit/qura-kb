# 03 - Database Schema, Indexing & Migration Strategy

This document details the PostgreSQL database schema for **QURA INSURE CRM** (schema `crm` in the shared `qura_main` database, see [ADR-002](../../06-decisions/ADR-002-one-database-shared-by-portal-and-crm.md); connection string comes from the `DATABASE_URL` env var and is never written here).

> The DDL below is the original design sketch. The source of truth is `Qura-crm-server/prisma/schema.prisma`.
> The quotation desk tables (2026-12-23) are documented from that file in [Quotation desk tables](#quotation-desk-tables-2026-12-23) at the end.

---

## 🗄 Core Database Entities Summary

The system consists of 20+ core tables using UUID/ULID primary keys:

| Table Name | Primary Purpose | Key Foreign Keys & Indexing |
| :--- | :--- | :--- |
| `users` | Internal CRM users, agents, managers | `email` (Unique), `role`, `manager_id` (who they report to) |
| `accounts` | Customer accounts (Individual, Household, Corporate) | `owner_user_id`, `lower(display_name)` |
| `contacts` | Individual contact details & channels | `account_id`, `mobile_e164`, `lower(email)` |
| `contact_channels` | Normalized phone/email endpoints | `contact_id`, `normalized_value` |
| `leads` | Inbound lead intake state machine | `account_id`, `contact_id`, `status`, `assigned_to` |
| `insurance_needs` | Account coverage gap matrix | `account_id`, `category_id`, `state` |
| `policies` | First-class policy objects | `account_id`, `policy_number`, `expiry_date`, `status` |
| `policy_parties` | Policyholder/Insured/Nominee roles | `policy_id`, `contact_id` |
| `policy_assets` | Vehicles, properties, assets linked to policies | `policy_id`, `asset_id` |
| `assets` | Physical/corporate assets insured | `account_id`, `type` |
| `documents` | Private PDF policy documents stored in Cloudflare R2 | `account_id`, `policy_id`, `checksum`, `object_key` |
| `document_extractions` | OCR candidate extractions & review state | `document_id`, `status` (`pending`, `needs_review`, `verified`) |
| `opportunities` | Sales & renewal pipeline opportunities | `account_id`, `contact_id`, `owner`, `stage`, `expected_close_date` |
| `quotes` | Versioned insurer quotes | `opportunity_id`, `insurer_id`, `version` |
| `tasks` | Action queue tasks (Calls, Renewals, Followups) | `owner`, `due_at`, `status`, `priority` |
| `activities` | Timeline log of all customer interactions | `account_id`, `contact_id`, `actor_user_id` |
| `calls` | Smartflo telephony call records | `crm_ref_id`, `smartflo_ref_id`, `smartflo_call_id`, `status` |
| `dispositions` | Business call outcome taxonomy | `code` (Unique), `requires_next_task` |
| `consents` | Opt-in consent register | `contact_id`, `channel`, `purpose` |
| `dnc_requests` | Do-not-call requests waiting for a decision. The do-not-call list itself is `contacts.dnc_at` | `contact_id`, `call_id` (Unique), `status` |
| `task_comments` | Comments on tasks | `task_id`, `user_id` |
| `leaves` | Leave and cover | `user_id`, `cover_user_id`, `status` |
| `notifications` | In-app notices | `user_id`, `read_at` |
| `call_transcripts`, `call_analyses`, `call_reviews` | Transcript, AI review and manager review of a call | `call_id` (Unique) |
| `telephony_events` | Raw Smartflo webhooks and retry queue | `ref_id`, `processed_at` |
| `grievances` | Complaint & escalation records | `account_id`, `due_at`, `status`, `owner_user_id`, `policy_id` |
| `servicing_tickets` | Service requests (name change, policy copy, endorsement) | `account_id`, `due_at`, `status`, `owner_user_id`, `policy_id` |
| `suggestions`, `suggestion_votes` | Staff ideas and problems about the CRM, and votes | `user_id`, `status`; one vote per user |
| `audit_events` | Immutable business & security audit trail | `entity_type`, `entity_id`, `actor_user_id`, `timestamp` |

---

There is no `teams` table: a team is everyone below a person in `users.manager_id`. New columns on `users` and `tasks`, and
the settings keys, are listed in [Team, access, tasks and schedule](TEAM_ACCESS_AND_SCHEDULE.md#database). These, and the call tables above, are
live since 2026-12-23.

---

## Record lifecycle fields and statuses

Live since 2026-12-23. Source: `prisma/schema.prisma`. The SQL further down is the
first design and does not have these. Why: [ADR-004](../../06-decisions/ADR-004-record-lifecycle.md).

| Table | New columns | Meaning |
|---|---|---|
| `leads` | `archived_at`, `archived_by_id`, `archive_reason` | Out of the daily lists, status kept |
| `leads` | `deleted_at`, `deleted_by_id` | In the bin. Removed for good after 30 days |
| `leads` | `merged_into_id` | The lead this one was merged into |
| `accounts` | `archived_at`, `archived_by_id`, `archive_reason` | As for leads. Customers have no delete |
| `opportunities` | `lost_reason`, `closed_at` | Why and when a deal closed |
| `opportunities`, `tasks`, `quote_requests` | `deleted_at` | Deleted by an admin (2026-12-24). Hidden, never erased. On `tasks` it is used for client requests only |
| `servicing_tickets` | `description`, `policy_id`, `owner_user_id`, `created_by_id`, `resolved_at`, `updated_at` | |
| `grievances` | `subject`, `description`, `priority`, `policy_id`, `owner_user_id`, `created_by_id`, `resolved_at`, `updated_at` | |

| Status list | All values | New | Closed values |
|---|---|---|---|
| `LeadStatus` | `NEW ATTEMPTING_CONTACT CONNECTED NEED_DISCOVERY POLICY_REQUESTED POLICY_RECEIVED FUTURE_RENEWAL ACTIVE_OPPORTUNITY QUOTE_IN_PROGRESS QUOTE_PRESENTED NEGOTIATION DOCUMENTATION PAYMENT_PENDING ISSUANCE_PENDING WON LOST NOT_INTERESTED DNC DORMANT INVALID DUPLICATE` | `INVALID` (not a real lead), `DUPLICATE` | `WON LOST NOT_INTERESTED DNC INVALID DUPLICATE`. Lost sales are only `LOST NOT_INTERESTED DNC` |
| `ClaimStatus` | `INTIMATED DOCUMENTS_PENDING SURVEYOR_ASSIGNED SUBMITTED_TO_INSURER UNDER_REVIEW APPROVED REJECTED SETTLED WITHDRAWN` | `WITHDRAWN` | `REJECTED SETTLED WITHDRAWN` |
| `PolicyStatus` | `draft active expired cancelled lapsed superseded unknown` | none | |
| Deal `stage` (text) | `QUALIFICATION NEEDS_ANALYSIS QUOTE_SENT NEGOTIATION CLOSED_WON CLOSED_LOST` | none | `CLOSED_WON CLOSED_LOST` |
| Suggestion `status` (text) | `NEW PLANNED IN_PROGRESS DONE DECLINED` | all | |

Import, upload, renewals and access need no new columns. They use these JSON values:

| Where | Key | Meaning |
|---|---|---|
| `leads.details` | `other` | `[{ label, value }]`: sheet columns the CRM has no field for, and the sheet's own wording of the source |
| `policies.details` | `previousTerms` | Earlier terms of a policy the client renewed with the same number |
| `policies.details` | `wrongDocument` | Set when the PDF was the wrong one. The policy is cancelled and `policy_number` is empty |
| `client.policies.details` | `previous_terms` | The same on the portal side. Not sent to the browser |

`policies.verified_at` is set when staff save a policy. A renewal from the portal clears it until staff save it again. Nothing waits for it.

New indexes: `leads (archived_at, deleted_at)`; `servicing_tickets` and `grievances` each on `(owner_user_id, status, due_at)` and
`(account_id)`; `suggestions (status, created_at)`.

---

## 📐 Complete SQL DDL Schema Definition

> This is the original design. The current schema is `prisma/schema.prisma` in `Qura-crm-server`.

```sql
-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Users & Teams
CREATE TABLE users (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    email VARCHAR(255) UNIQUE NOT NULL,
    name VARCHAR(255) NOT NULL,
    role VARCHAR(50) NOT NULL DEFAULT 'AGENT', -- SUPER_ADMIN, ADMIN, MANAGER, TEAM_LEAD, AGENT, COMPLIANCE
    smartflo_agent_id VARCHAR(100),
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE accounts (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    type VARCHAR(50) NOT NULL, -- INDIVIDUAL, HOUSEHOLD, COMPANY
    display_name VARCHAR(255) NOT NULL,
    legal_name VARCHAR(255),
    gstin VARCHAR(50),
    owner_user_id UUID REFERENCES users(id),
    lifecycle_status VARCHAR(50) NOT NULL DEFAULT 'PROSPECT',
    source_id VARCHAR(100),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE contacts (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    account_id UUID REFERENCES accounts(id) ON DELETE CASCADE,
    first_name VARCHAR(100) NOT NULL,
    last_name VARCHAR(100),
    mobile_e164 VARCHAR(20) NOT NULL,
    email VARCHAR(255),
    designation VARCHAR(100),
    preferred_language VARCHAR(50) DEFAULT 'English',
    is_primary BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE leads (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    source VARCHAR(100) NOT NULL,
    account_id UUID REFERENCES accounts(id),
    contact_id UUID REFERENCES contacts(id),
    status VARCHAR(50) NOT NULL DEFAULT 'NEW', -- NEW, ATTEMPTING_CONTACT, CONNECTED, NEED_DISCOVERY, POLICY_REQUESTED, POLICY_RECEIVED, FUTURE_RENEWAL, ACTIVE_OPPORTUNITY, WON, LOST, DNC
    product_interest VARCHAR(100),
    assigned_to UUID REFERENCES users(id),
    captured_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    converted_at TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE policies (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    account_id UUID REFERENCES accounts(id) ON DELETE CASCADE,
    insurer_id VARCHAR(100) NOT NULL,
    product_id VARCHAR(100) NOT NULL,
    policy_number VARCHAR(100),
    category_id VARCHAR(50) NOT NULL, -- MOTOR, HEALTH, LIFE, PROPERTY, MARINE, GROUP_HEALTH
    business_type VARCHAR(50) DEFAULT 'EXTERNAL_EXISTING', -- EXTERNAL_EXISTING, QURA_ISSUED, IMPORTED_LEGACY
    start_date DATE,
    expiry_date DATE,
    premium NUMERIC(12,2),
    currency VARCHAR(10) DEFAULT 'INR',
    sum_insured NUMERIC(14,2),
    status VARCHAR(50) NOT NULL DEFAULT 'active', -- draft, active, expired, cancelled, lapsed
    owner_user_id UUID REFERENCES users(id),
    verified_at TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE documents (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    account_id UUID REFERENCES accounts(id) ON DELETE CASCADE,
    policy_id UUID REFERENCES policies(id) ON DELETE SET NULL,
    type VARCHAR(50) NOT NULL DEFAULT 'POLICY_PDF',
    object_key VARCHAR(500) NOT NULL,
    mime VARCHAR(100) NOT NULL,
    size_bytes BIGINT NOT NULL,
    checksum VARCHAR(100),
    uploaded_by UUID REFERENCES users(id),
    classification VARCHAR(100),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE document_extractions (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    document_id UUID REFERENCES documents(id) ON DELETE CASCADE,
    extractor_version VARCHAR(50) NOT NULL,
    raw_json JSONB,
    normalized_json JSONB,
    confidence_json JSONB,
    status VARCHAR(50) NOT NULL DEFAULT 'pending', -- pending, needs_review, verified, rejected
    reviewed_by UUID REFERENCES users(id),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE opportunities (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    account_id UUID REFERENCES accounts(id) ON DELETE CASCADE,
    contact_id UUID REFERENCES contacts(id),
    type VARCHAR(50) NOT NULL DEFAULT 'NEW', -- NEW, RENEWAL, CROSS_SELL
    category_id VARCHAR(50) NOT NULL,
    stage VARCHAR(50) NOT NULL DEFAULT 'QUALIFICATION',
    owner_user_id UUID REFERENCES users(id),
    expected_close_date DATE,
    estimated_premium NUMERIC(12,2),
    source_policy_id UUID REFERENCES policies(id),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE tasks (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    type VARCHAR(50) NOT NULL, -- CALL, CALLBACK, POLICY_DOCUMENT_FOLLOWUP, QUOTE_PREPARE, RENEWAL_ACTION
    subject VARCHAR(255) NOT NULL,
    due_at TIMESTAMP WITH TIME ZONE NOT NULL,
    owner_user_id UUID REFERENCES users(id),
    related_type VARCHAR(50), -- account, contact, lead, policy, opportunity
    related_id UUID,
    status VARCHAR(50) NOT NULL DEFAULT 'PENDING', -- PENDING, IN_PROGRESS, COMPLETED, CANCELLED, OVERDUE
    priority VARCHAR(20) NOT NULL DEFAULT 'NORMAL', -- LOW, NORMAL, HIGH, URGENT
    completed_at TIMESTAMP WITH TIME ZONE,
    completion_reason VARCHAR(255),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE calls (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    direction VARCHAR(20) NOT NULL, -- OUTBOUND, INBOUND
    provider VARCHAR(50) DEFAULT 'SMARTFLO',
    crm_ref_id VARCHAR(100) UNIQUE NOT NULL,
    smartflo_ref_id VARCHAR(100),
    smartflo_call_id VARCHAR(100),
    account_id UUID REFERENCES accounts(id),
    contact_id UUID REFERENCES contacts(id),
    user_id UUID REFERENCES users(id),
    started_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    answered_at TIMESTAMP WITH TIME ZONE,
    ended_at TIMESTAMP WITH TIME ZONE,
    status VARCHAR(50) NOT NULL DEFAULT 'REQUESTED', -- REQUESTED, ACCEPTED, AGENT_RINGING, CUSTOMER_RINGING, CONNECTED, ENDED, MISSED_CUSTOMER, RECONCILED, DISPOSITION_PENDING, COMPLETE
    disposition_code VARCHAR(100),
    duration_sec INT DEFAULT 0,
    recording_url TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE audit_events (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    entity_type VARCHAR(50) NOT NULL,
    entity_id UUID NOT NULL,
    action VARCHAR(50) NOT NULL, -- CREATE, UPDATE, DELETE, UPLOAD, EXPORT, DISPOSITION
    actor_user_id UUID REFERENCES users(id),
    source VARCHAR(50) DEFAULT 'USER', -- USER, SYSTEM, SMARTFLO, IMPORT
    request_id VARCHAR(100),
    field_diff JSONB,
    timestamp TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);
```

---

## ⚡ Mandatory Database Indexes

```sql
CREATE INDEX idx_contacts_mobile ON contacts(mobile_e164);
CREATE INDEX idx_contacts_email ON contacts(lower(email));
CREATE INDEX idx_accounts_name ON accounts(lower(display_name));
CREATE INDEX idx_policies_number ON policies(policy_number);
CREATE INDEX idx_policies_expiry ON policies(expiry_date, status);
CREATE INDEX idx_opportunities_owner ON opportunities(owner_user_id, stage);
CREATE INDEX idx_tasks_owner_due ON tasks(owner_user_id, status, due_at);
CREATE INDEX idx_calls_crm_ref ON calls(crm_ref_id);
CREATE INDEX idx_calls_smartflo_id ON calls(smartflo_call_id);
CREATE INDEX idx_audit_entity ON audit_events(entity_type, entity_id);
```

---

## 🚀 Migration & Seed Data Workflow

- **Migration Command**: `npm run db:migrate` (since 2026-12-23 an alias of `npm run db:push` = `prisma db push`; there is no migrations folder. It runs against the database in the `DATABASE_URL` env var, schema `crm`).
- **Seed Command**: `npm run db:seed` (Populates initial roles, demo admin/agent users, insurance product catalog, sample leads, policies, and My Day tasks).

---

## Quotation desk tables (2026-12-23)

Source: `Qura-crm-server/prisma/schema.prisma`, branch `feat/quotation-desk` (commit `77a5749`; **merged into `main` 2026-12-23** as `d199814`)
(verification level L2 for the feature as a whole: API smoke test 54/54 on a fresh throwaway Postgres with the production role
layout and browser checks, re-run 2026-12-23; not deployed). Tracking: `CRM-` quotation desk. Business flow: an employee raises a quotation request, the back office collects
insurer quotes and sends a comparison, the employee records what the customer said until it is converted or lost.

Prisma uses camelCase field names; the database column names are the `@map` names shown below.
All ids are UUID (`@db.Uuid`). Types: `text` = Prisma `String`, `float8` = `Float`, `text[]` = `String[]`.

### Changed tables

| Table | Change | Meaning |
|---|---|---|
| `users` (`User`) | new column `branch` text, null | Branch / location the user works from (e.g. "Ahmedabad"). Copied onto each quotation request they raise. Set in Admin → Users (`POST/PATCH /api/v1/users`, max 80 chars). |
| enum `Role` | new value `BACK_OFFICE` | Back-office (quotation desk) person. Order now: SUPER_ADMIN, ADMIN, MANAGER, AGENT, BACK_OFFICE, COMPLIANCE. |
| `documents` (`Document`) | new column `quote_request_id` uuid, null, FK → `quote_requests.id` ON DELETE CASCADE, index | The quotation request a file belongs to. Document `type` values used by the desk: `QR_PREVIOUS_POLICY`, `QR_CLAIM`, `QR_SUPPORTING`, `QR_QUOTE`, `QR_COMPARISON`, `QR_NEW_POLICY` (re-typed to `POLICY_PDF` once filed as the new policy). Storage key prefix `quotations/<accountId>/<requestId>/`. |
| `accounts`, `policies` | relation only (no column) | `Account.quoteRequests`; `Policy.quoteRequests` (requests raised from that policy, relation `QuoteRequestPreviousPolicy`). |

Enum values the desk relies on that already existed: `PolicyStatus.superseded` (previous policy after a conversion),
`TaskType.QUOTE_PREPARE` / `QUOTE_FOLLOWUP`, `LeadStatus.QUOTE_IN_PROGRESS` / `QUOTE_PRESENTED`.
Tasks link to a request with `related_type = 'quote_request'`, `related_id = quote_requests.id`.

### `quote_requests` (`QuoteRequest`)

One quotation request ("Quotation Requisition Form") and its whole life; also the master-tracker row.

| Column | Type | Null | Default | Meaning |
|---|---|---|---|---|
| `id` | uuid | no | uuid() | PK |
| `number` | int | no | autoincrement, unique | Human reference, shown as `QR-0001` (`refNo()` in `quoteDesk.ts`) |
| `account_id` | uuid | no | | FK → `accounts.id` ON DELETE CASCADE. Customer (existing, or created from name + mobile) |
| `lead_id` | uuid | yes | | Lead it was raised from (no FK relation in Prisma) |
| `previous_policy_id` | uuid | yes | | FK → `policies.id`. Last year's policy: a saved policy picked in the form, or the policy filed from the uploaded PDF |
| `raised_by_id` | uuid | no | | FK → `users.id`. Employee who raised it |
| `assigned_to_id` | uuid | yes | | FK → `users.id`. Back-office person (null = no desk person configured) |
| `branch` | text | yes | | Raiser's branch at the time of the request |
| `status` | text | no | `NEW` | `NEW`, `IN_PROGRESS`, `INFO_NEEDED`, `READY`, `SHARED`, `CONVERTED`, `LOST`, `CANCELLED` |
| `customer_name` | text | no | | |
| `customer_mobile` | text | yes | | E.164 |
| `insurance_category` | text | no | `MOTOR` | `MOTOR` or `NON_MOTOR` |
| `category_id` | text | no | `MOTOR` | Product category (MOTOR, HEALTH, ...) |
| `policy_type` | text | yes | | Comprehensive, Third party, Own damage, ... (list in `POLICY_TYPES`) |
| `vehicle_make`, `vehicle_model`, `vehicle_variant` | text | yes | | |
| `registration_number` | text | yes | | Upper case, spaces and dashes removed |
| `manufacturing_year`, `fuel_type`, `cubic_capacity` | text | yes | | |
| `previous_insurer` | text | yes | | Insurer code when known, else as typed |
| `previous_policy_number` | text | yes | | |
| `previous_premium`, `previous_idv` | float8 | yes | | |
| `policy_expiry_date` | timestamp | yes | | Required unless `break_in` |
| `break_in` | bool | no | false | No expiry date: lapsed ("breaking") policy or brand-new vehicle |
| `claim_taken` | bool | yes | | Claim last year (needs details or an attachment) |
| `claim_details` | text | yes | | |
| `previous_ncb` | text | yes | | |
| `required_idv` | float8 | yes | | |
| `previous_coverages` | text | yes | | Last year's add-ons, comma-separated standard names |
| `required_coverages` | text[] | no | `{}` | Add-ons wanted this year (standard names, see `quoteExtractor.ts` `COVER_OPTIONS`) |
| `remarks` | text | yes | | |
| `insurers_requested` | text[] | no | `{}` | Insurer codes the employee wants; falls back to the `quote_desk.defaultInsurers` setting |
| `requested_at` | timestamp | no | now() | Clock start (reset on a revision) |
| `due_at` | timestamp | no | | Due time counted in office hours only (`workingDue()`); moved forward by time on hold |
| `started_at` | timestamp | yes | | Desk picked it up (pickup time) |
| `on_hold_since` | timestamp | yes | | Set while `INFO_NEEDED` (waiting on the employee) |
| `on_hold_minutes` | int | no | 0 | Total time on hold |
| `completed_at` | timestamp | yes | | Comparison sent (`READY`) |
| `delay_reason` | text | yes | | Required when sent after `due_at` |
| `revision_count` | int | no | 0 | Customer asked for a revision |
| `recommended_offer_id` | uuid | yes | | `quote_offers.id` the desk (or the customer's portal pick) recommends; no FK |
| `customer_status` | text | yes | | `SHARED`, `CHECKING`, `REVISION_REQUESTED`, `INTERESTED`, `NOT_INTERESTED`, `FOLLOW_UP`, `CONVERTED`, `LOST` |
| `customer_remark`, `customer_remark_at` | text, timestamp | yes | | Latest remark (shown in the tracker) |
| `next_follow_up_at` | timestamp | yes | | |
| `shared_at` | timestamp | yes | | First time the employee recorded sharing with the customer. **The client portal shows the request only once this is set.** |
| `closed_at` | timestamp | yes | | CONVERTED / LOST / CANCELLED |
| `final_insurer`, `final_premium` | text, float8 | yes | | On conversion |
| `lost_reason` | text | yes | | |
| `converted_policy_id` | uuid | yes | | New policy filed on conversion; no FK |
| `created_at`, `updated_at` | timestamp | no | now() / @updatedAt | |

Indexes: `(status, due_at)`, `(raised_by_id, status)`, `(assigned_to_id, status)`, `(requested_at)`; unique `number`.

### `quote_offers` (`QuoteOffer`)

One insurance company on a request: when it was asked, when its quote came, what it offers.

| Column | Type | Null | Default | Meaning |
|---|---|---|---|---|
| `id` | uuid | no | uuid() | PK |
| `quote_request_id` | uuid | no | | FK → `quote_requests.id` ON DELETE CASCADE |
| `insurer_id` | text | no | | Insurer code (`INSURER_CODES` in `pdfExtractor.ts`; `KIWI_GENERAL` added in this change) |
| `requested_at` | timestamp | no | now() | Forwarded to this insurer |
| `received_at` | timestamp | yes | | Quote (or refusal) arrived |
| `status` | text | no | `REQUESTED` | `REQUESTED`, `RECEIVED`, `DECLINED` |
| `premium`, `idv` | float8 | yes | | |
| `ncb` | text | yes | | |
| `add_ons` | text[] | no | `{}` | Covers included (standard names) |
| `add_on_premiums` | jsonb | yes | | Price per add-on where shown, e.g. `{"Zero Depreciation": 4200}` (rupees, rounded) |
| `valid_until` | timestamp | yes | | Quote validity; drives the "quote expiring" reminder |
| `quote_number` | text | yes | | |
| `notes` | text | yes | | |
| `document_id` | uuid | yes | | FK → `documents.id`. The insurer's quote file |
| `created_at`, `updated_at` | timestamp | no | | |

Unique: `(quote_request_id, insurer_id)` (one row per insurer per request).

### `quote_request_events` (`QuoteRequestEvent`)

The request's conversation and history (replaces the internal WhatsApp back-and-forth).

| Column | Type | Null | Meaning |
|---|---|---|---|
| `id` | uuid | no | PK |
| `quote_request_id` | uuid | no | FK → `quote_requests.id` ON DELETE CASCADE |
| `actor_user_id` | uuid | yes | FK → `users.id`; null for system events (assignment, portal pick, reminders) |
| `type` | text | no | `CREATED`, `ASSIGNED`, `STARTED`, `COMMENT`, `INFO_NEEDED`, `INFO_PROVIDED`, `FORWARDED`, `QUOTE_RECEIVED`, `COMPLETED`, `CUSTOMER_UPDATE`, `REVISION`, `REASSIGNED`, `CANCELLED`, plus (in code, not in the schema comment) `CUSTOMER_CHOSE` (portal pick, `clientSync.ts`) and `QUOTE_EXPIRING` (`quoteReminders.ts`) |
| `body` | text | yes | Message / note |
| `metadata` | jsonb | yes | Per type, e.g. `{insurerIds}`, `{insurerId, premium}`, `{documentIds}`, `{customerStatus, nextFollowUpAt, finalInsurer, finalPremium}`, `{portalChoiceId, offerId, insurerId, premium, customerStatus}`, `{offerId, insurerId, validUntil}` |
| `created_at` | timestamp | no | |

Index: `(quote_request_id, created_at)`.

The `metadata->>'portalChoiceId'` value is the import key for portal picks: a `client.quote_choices` row is imported once,
when no event on that request carries its id (see [PORTAL_CRM_SYNC](../PORTAL_CRM_SYNC.md#quotes-shared-with-the-client-2026-12-23)).

### `system_settings` key `quote_desk`

Stored as JSON in `system_settings.value` (key `quote_desk`); shape `QuoteDeskSetting` in `src/services/settings.ts`,
validated by `PUT /api/v1/settings/quote_desk` (`src/routes/settings.ts`). Fields missing from a saved value get the defaults.

| Field | Type | Default | Meaning |
|---|---|---|---|
| `assigneeIds` | uuid[] | `[]` | Back-office people who get new requests (least busy first). Empty = any active `BACK_OFFICE` user. Must be active users |
| `tatHours` | number | 4 | Target turnaround, request → comparison, in office hours (0.5–168) |
| `defaultInsurers` | insurer code[] | TATA_AIG, BAJAJ_ALLIANZ, ICICI_LOMBARD, HDFC_ERGO, RELIANCE_GENERAL, GO_DIGIT | Ticked by default on a new request |
| `branches` | string[] | `["Ahmedabad"]` | Branch names offered when setting up users (max 50) |
| `officeStart`, `officeEnd` | "HH:MM" | `10:00`, `19:00` | Office hours, India time; end must be after start |
| `workDays` | int[] | `[1,2,3,4,5,6]` | 0 = Sunday … 6 = Saturday; at least one |
| `commissionPct` | {insurer code: number} | `{}` | Commission % of premium per insurer (0–50, 2 decimals); blank = not tracked. Used by the Insights "business won" figures |

### Applying the change

There is no Prisma migrations folder; the schema is pushed. On the CRM server: `npm run db:push` (= `prisma db push`;
`db:migrate` is an alias of the same command). It adds the enum value, the two columns and the three tables; nothing is dropped.
New `crm` tables become readable by the portal role through the existing default privileges in
`infra/postgres/shared-db.sql` (as long as the push runs as the `crm` schema owner role) — **provisional**: confirmed on a
test DB with the production role layout (portal→CRM end-to-end 18/18, 2026-12-23), not yet on hs-minim1.

### `system_settings` key `lead_sources`

A list of `{ code, name, active }` (`LeadSource` in `src/services/settings.ts`). `leads.source` holds the code. The system also
writes `EXCEL_IMPORT`, `BULK_CSV_IMPORT`, `POLICY_UPLOAD` and `INBOUND_CALL`, which are not in the list. `quote_desk` also has
`empanelled`: category code → insurer codes. A category that is missing offers every company.
