# qura-client-server — Repository Status

Client-portal backend API.

Last verified: 2026-10-20

- Remote: `github.com/hsactofit/qura-client-server`
- Current branch inspected: `phase-6-7-testing-and-db-integration` (ahead of `origin/main`)
- Stack: Python 3.12, FastAPI, SQLAlchemy 2.x (async + asyncpg), Alembic, PostgreSQL, Pydantic
- Tracking boundary: **inspect only — not modified**

## Purpose and responsibilities

Dedicated backend for the Qura Insurance Client Portal: authentication, user
profile/settings, policies (incl. document upload/extract/download), assets,
family, claims (read), transactions (read), notifications, support tickets,
reference/master data, KYC document upload, avatar upload, and RM lookup. Exposes
a versioned `/api/client` API using a `{success, message, data}` envelope. It is
independent of `arham-secure-server` and connects only to a `qura_*` database.

## Architecture

- FastAPI app factory (`app/main.py`) wiring per-feature routers under
  `/api/client`.
- Modular services in `app/modules/<feature>/` (router + service + schemas +
  mappers).
- Async SQLAlchemy models in `app/db/models/`; Alembic is the sole schema
  authority (`alembic/versions/`).
- Core cross-cutting code in `app/core/` (config, sessions, CSRF, passwords,
  errors/envelope, logging with redaction, security headers, storage, uploads).
- A database-target guard that refuses non-`qura_` databases.

## Delivery timeline (from git history)

| Date | Commit | Summary |
|---|---|---|
| 2026-10-20 | `22d4fd4` | Initial README |
| 2026-10-20 | `1c1a638` | Phases 1–4: FastAPI foundation, schema, auth, core client APIs |
| 2026-10-20 | `0ae39fb` | Security-header + CSRF regression tests; DI-scoped readiness |
| 2026-10-20 | `dc879f4` | Avatar/KYC uploads, RM retrieval, policy storage; kyc_documents migration |

All commits are dated 2026-10-20 in git. The README narrates Phases 1–4; the
latest commit adds upload/extraction/RM work beyond that narration.

## Implemented and verified (L1 — automated tests pass)

Verified by running the suite: **173 tests passed** (`pytest -q`, 2026-10-20)
against the in-memory fake DB layer (`tests/fakes.py`). This does **not** exercise
live PostgreSQL.

- App foundation: envelope, central error handling, health/readiness, CORS,
  security headers, redacting logger, default-deny authorization.
- Auth (Phase 3): signup (invite-only), signin, session bootstrap, signout,
  invite verify, forgot/reset password. Argon2id passwords; opaque signed session
  cookie; double-submit CSRF; enumeration resistance; mass-assignment protection.
- Profile/settings read + update.
- Core client reads/writes (Phase 4): dashboard, policies list/detail, assets
  CRUD, family CRUD, claims (read), transactions (read, paginated), notifications,
  support tickets, master-data/FAQs.
- Policy operations (latest): `extract` (preview, persists nothing),
  `upload` (extract+merge+store with sha256 dedup, user-precedence merge,
  storage/DB compensation), `track`, `confirm`, `download` (ownership-enforced
  stream). `status` is an intentional 501 (no insurer integration).
- Upload primitives: content sniffing by magic bytes, size cap, private storage
  with path-traversal guard (unit-tested in `test_policies_storage.py`).

## Implemented but NOT verified (L0/L1 code only; no runtime check)

- **Avatar upload/download** and **KYC document upload/list/download** — fully
  coded (`app/modules/profile/uploads.py`, `router.py`) but have **no dedicated
  API tests**; the underlying storage/sniffing primitives are unit-tested.
- **RM assignment lookup** (`app/modules/rm/`) — derives the RM from the client's
  most recent support ticket with an assigned RM; **no RM test file**.
- **Real AI extraction path** (`app/modules/policies/extraction.py`): Claude Haiku first, OpenAI as backup
  ([details](../02-architecture/PORTAL_CRM_SYNC.md#ai-policy-reading)). `tests/test_policy_reader.py` uses a stand-in for
  Claude. On 2026-12-24 the live server read one made-up policy picture correctly; no real client upload has been checked.
- **Live PostgreSQL** — no `alembic upgrade head` against a real DB evidenced;
  real constraint/JSONB/UUID behaviour unverified. Migration *structure* is
  checked offline (`test_migration.py`, `test_env_alembic.py`).
- **End-to-end with the frontend** — contract matched and backend-tested, but no
  evidenced run of the SPA against this backend.

## Alembic migrations

1. `20261020_0001_0001_initial_schema` — full initial schema (users, profiles,
   policies incl. `verification_status`, stored_files, claims, assets, family,
   transactions, notifications/announcements, support, reference, audit).
2. `20261020_0002_0002_backfill_policy_verification_status` — idempotent backfill
   for DBs stamped at 0001 before the column existed; downgrade is a no-op.
3. `20261020_0003_0003_kyc_documents` — creates `kyc_documents`
   (unique per user+doc_type, status default `pending`).
4. `20261023_0004_0004_crm_sync`, 5. `20261030_0005_0005_callback_requests`, 6. `20261030_0006_0006_policy_number_per_user`
   (files in `alembic/versions/`; not described here).
7. `20261125_0007_0007_phone_verified_at` (phone sign-in; on `main`; not described here).
8. `20261223_0008_0008_quote_choices` — creates `quote_choices` (2026-12-23, branch `feat/quotation-desk`, commit
   `62bf037`, merged into `main` as `6a1979f` and applied on UAT 2026-12-23; see [Quotes module](#quotes-module-2026-12-23-branch-featquotation-desk)).

## Known limitations / deferred (from README + code)

- Coverage/plan analysis on `/dashboard` is partial (returns `unavailable`).
- Claims are read-only; claim submission + document upload deferred.
- Transaction invoices deferred.
- Policy live status/track against an insurer is a 501 stub (no insurer integration).
- Support RM-assigned view and WebSocket live updates deferred (frontend polls).
- Reference/FAQ data is not seeded (empty tables return empty lists).
- No `sessions` table → revocation is user-level, not per-device.
- Invite creation (admin path) not implemented; email delivery not configured
  (dev returns `debug_token` only).
- PII (`pan_number`, `aadhaar_number`, `date_of_birth`) stored as plaintext
  typed columns; no column-level encryption/masking.

## Outstanding work (next actions)

- Run migrations against a live `qura_*` PostgreSQL and verify schema/constraints (L2).
- Add API tests for avatar + KYC endpoints and for RM lookup.
- Check the AI reading on real client uploads.
- Implement claim submission + document upload pipeline.
- Implement transaction invoice generation.
- Add admin invite creation and email delivery.
- Decide on PII-at-rest encryption/masking.
- Integrate end-to-end with the SPA and confirm (L2/L3).

## Environment variables (keys only — no values)

`QURA_ENVIRONMENT`, `QURA_APP_NAME`, `QURA_API_PREFIX`, `QURA_HOST`, `QURA_PORT`,
`QURA_DATABASE_NAME_PREFIX`, `QURA_DATABASE_ECHO`, `QURA_DATABASE_POOL_SIZE`,
`QURA_DATABASE_MAX_OVERFLOW`, `QURA_DATABASE_POOL_TIMEOUT_SECONDS`,
`QURA_SESSION_SECRET`, `QURA_SESSION_COOKIE_NAME`, `QURA_CSRF_COOKIE_NAME`,
`QURA_SESSION_MAX_AGE_SECONDS`, `QURA_PASSWORD_RESET_TTL_SECONDS`,
`QURA_CORS_ALLOW_ORIGINS`, `QURA_CORS_ALLOW_CREDENTIALS`, `QURA_LOG_LEVEL`,
`QURA_LOG_JSON`, `QURA_STORAGE_DIR`, `QURA_UPLOAD_MAX_BYTES`,
`QURA_OPENAI_API_KEY`, `QURA_OPENAI_API_BASE`, `QURA_OPENAI_MODEL_NAME`,
`QURA_OPENAI_TIMEOUT_SECONDS`, `QURA_ANTHROPIC_API_KEY`, `QURA_ANTHROPIC_MODEL_NAME`.
(`QURA_DATABASE_URL` is documented in the README; the DSN itself is a secret and
is not reproduced here.)

## Quotes module (2026-12-23, branch `feat/quotation-desk`)

Committed and pushed on branch `feat/quotation-desk` (commit `62bf037`, branched from the latest `main`, which
includes phone/social sign-in and delete-account). **Merged into `main` 2026-12-23 (`6a1979f`) and deployed to UAT; in production since 2026-12-23 (`prod-live`: portal server `6a1979f`, CRM server `ac22744`).**

Lets the client see the insurer quotes their advisor shared from the CRM quotation desk and pick one.
Flow and sync details: [PORTAL_CRM_SYNC → Quotes shared with the client](../02-architecture/PORTAL_CRM_SYNC.md#quotes-shared-with-the-client-2026-12-23).

| Endpoint | Auth | Request | Response `data` |
|---|---|---|---|
| `GET /api/client/quotes` | signed-in client | — | List of shared quotations: `id`, `ref` (`QR-0001`), `status`, `open` (still `READY`/`SHARED`), `insurance`, `policy_type`, `vehicle`, `registration_number`, `expiry_date`, `wanted_add_ons`, `shared_at`, `final_insurer`, `quotes[]` (`id`, `insurer`, `premium`, `idv`, `ncb`, `add_ons[{name, premium, wanted}]`, `missing[]`, `valid_until`, `recommended`), `chosen` (`offer_id`, `note`, `at`) or null |
| `POST /api/client/quotes/{request_id}/choose` | signed-in client + CSRF header | `{ "offer_id": "...", "note": "optional, max 500" }` | The refreshed list; message "Your advisor has been told". `404` if the request/offer is not the client's, not shared, declined or has no premium; `409` if the quotation is already closed |

- Code: `app/modules/quotes/router.py`, `app/modules/quotes/service.py`; router registered in `app/main.py`.
- Reads `crm.quote_requests`, `crm.quote_offers` and `crm.accounts` read-only (raw SQL, per ADR-002); returns an empty list if
  those tables do not exist yet. Only requests with `shared_at` set on the client's linked account are shown.
- Writes only `client.quote_choices` (model `app/db/models/quotes.py`, `QuoteChoice`): `id`, `user_id` (FK `users.id`,
  ON DELETE CASCADE), `quote_request_id`, `offer_id` (no FK, they point into `crm`), `note` (text, null), `created_at`.
  Indexes on `user_id` and `quote_request_id`. Every pick is kept; the newest is the client's current choice.
- Migration **`20261223_0008_0008_quote_choices`** (revision `0008_quote_choices`, down-revision `0007_phone_verified_at`):
  one new table, non-destructive. Deploy with `alembic upgrade head`.
- Tests: `tests/test_migration.py` (migration 0008 added to the table-migration list),
  `tests/test_models_metadata.py` (`quote_choices` expected), `tests/test_env_alembic.py` (table count), and a new
  `tests/test_quotes_api.py` (9 tests) for the quotes endpoints. The endpoints were also exercised in the portal→CRM
  end-to-end run (18/18, re-run 2026-12-23 on the committed code).
- Checks run 2026-12-23: `ruff` clean; `pytest` 253 passed on the merged code before the new tests were added, plus the
  9 new tests in `tests/test_quotes_api.py` passed (L1, in-memory fake DB; the quotes SQL against real Postgres is covered
  only by the end-to-end run).

## Renewals and withdrawn claims (live since 2026-12-23)

- **Renewal with the same policy number** (`app/modules/policies/service.py`, `coverage.py`): the same policy gets the new term instead
  of a "duplicate" answer. The old term is kept in `details.previous_terms` and never sent to the browser. The answer has
  `renewed_from` (a date) and the message "Policy renewed". When it counts as a renewal:
  [sync](../02-architecture/PORTAL_CRM_SYNC.md#the-flows).
- **Withdrawn claims** show as closed, with the note "Claim withdrawn".
- No new migration. `pytest`: 275 passed (L1).

### No verification step for uploads (2026-12-23)

The CRM no longer creates a "verify policy" task for portal uploads; the policy is on file at once. This repo was not changed
for it: `app/modules/crm_sync/service.py` still sets `verification_status = advisor_verified` when the CRM policy has
`verified_at`. In the CRM `verified_at` is now set at once for policies staff add or upload (`documents.ts`, `policies.ts`) and for the new policy filed when a quotation is converted (`quotations.ts`), and when staff save corrections; policies imported from portal uploads (`clientSync.ts` `importPolicy`) do not get it. So CRM-added policies show as advisor-verified on the portal, and the client's own uploads stay `self_reported` ("Saved") until staff save corrections. The client panel shows "Saved" for an uploaded document instead of
"Under review" (see [CLIENT_PANEL](CLIENT_PANEL.md)).
