# Qura-client-panel — Repository Status

Client-portal frontend SPA.

Last verified: 2026-10-20

- Remote: `github.com/hsactofit/Qura-client-panel`
- Current branch inspected: `phase-6-7-testing-and-db-integration` (ahead of `origin/main`)
- Stack: React 18, Vite, TypeScript, Tailwind, shadcn/ui, Vitest
- Tracking boundary: **inspect only — not modified**

## Purpose and responsibilities

The customer-facing single-page app for the Qura client portal: auth, dashboard,
policies (incl. upload/preview/download), claims, support, notifications,
transactions, profile, settings, FAQs, an insurance marketplace purchase funnel,
and an admin user-management console. It talks to `qura-client-server` over
`/api/client` using the shared `{success, message, data}` envelope, session
cookie, and CSRF header.

## Architecture

- A single transport client `src/lib/api.ts` (`APIClient`) is the one chokepoint
  for all HTTP. It sends `credentials: 'include'`, attaches `X-CSRF-Token` on
  mutations, and classifies session-auth errors for global sign-out.
- `src/constants/apiRoutes.ts` is the full backend route map + base-URL
  normalization (coerces to end in `/api/client`).
- Typed service wrappers: `insurance.service.ts` (purchase funnel + policy
  upload/extract/track/confirm/download + assets), `notification.service.ts`,
  and `document.service.ts` (unused legacy localStorage store).
- `src/contexts/AuthContext.tsx` manages auth; it does **not** cache the user in
  localStorage (a deliberate security fix).
- **Demo toggle**: `DEMO_MODE = import.meta.env.VITE_DEMO_MODE === 'true'`. When
  true, the identical feature code is served by `src/demo/demoApi.ts` fixtures
  (fail-closed 503 for unmapped routes). When false (dev default), all features
  hit the real backend.

## Delivery timeline (from git history)

| Date | Commit | Summary |
|---|---|---|
| 2026-09-10 | `0979a87` | Initial commit |
| 2026-09-10 | `58baa37` | Create Qura frontend demo (full UI, ~163 files) |
| 2026-09-10 | `5d400ff` | Refine demo login presentation |
| 2026-10-20 | `98725d6` | Phase 5: integrate frontend with Qura backend (dev proxy, env config) |
| 2026-10-20 | `0c22201` | Integrate policy upload/preview/download + insurance service with backend |

## Implemented and verified (L1 — automated tests pass)

Verified by running the suite: **27 tests passed** across 4 files
(`vitest run`, 2026-10-20), in `jsdom` with stubbed `fetch`:
- `src/lib/api.test.ts` — transport client: session-auth error classification,
  global sign-out, credentials + CSRF header on mutations.
- `src/services/insurance.service.test.ts` — `isMotorProduct` classifier.
- `src/demo/demoApi.test.ts` — demo adapter lifecycle, fail-closed 503, no real
  contact data.
- `src/test/example.test.ts` — sample.

Tests cover the transport and the demo adapter; they do **not** exercise the
feature screens end-to-end against a live backend.

## Implemented and integrated (L0 — wired to backend, not runtime-verified here)

With `VITE_DEMO_MODE=false` all of these route to the real backend via `api` +
`API_ROUTES` (no evidenced live end-to-end run in this analysis):
- Auth (email/password), dashboard, policies list.
- Policy **upload** (`UploadPolicyModal` → `extractPolicy` then `uploadPolicy`),
  **preview** (`PolicyPreviewModal` → `/policies/{id}` + download),
  **download** (`DownloadPolicyModal` → `downloadPolicy` blob stream),
  **status polling + confirm** (`insurance/PolicyStatus.tsx`).
- Claims, support (incl. WebSocket routes), notifications, transactions, profile,
  settings, FAQs, assets CRUD, family CRUD, master data.
- Marketplace funnel (quotes → KYC → proposal → payment) and admin user
  management are wired to routes in `API_ROUTES`.

## Known gaps / stubs

- **Google sign-in** is an explicit stub: `signInWithGoogle` returns
  `Error("Google Sign In not implemented")`.
- **Nominees** in `PeopleManagement.tsx` are derived client-side from policy
  fields (hardcoded 100% share, empty DOB); in-file comment notes "backend
  doesn't return this yet". Family CRUD itself is a real backend resource.
- **`document.service.ts`** is a localStorage-backed demo store with **no
  callers** — legacy/dead code; real document flows go through
  `insurance.service`.
- The demo path (`demoApi.ts`) is by-design fictional data; it must not be
  mistaken for live behaviour.
- Several marketplace/insurer routes (plans, quotes, KYC, proposals, payments,
  PAN verify, vehicle lookup) exist in `API_ROUTES` on the frontend; their
  backend counterparts are **out of scope / not implemented** in
  `qura-client-server` (which documents marketplace/insurer features as deferred).
  This is a frontend-ahead-of-backend gap to confirm.

## Outstanding work (next actions)

- Run the SPA against the live backend + live PostgreSQL and verify core flows (L2).
- Reconcile frontend `API_ROUTES` (marketplace/insurer/KYC/payments) against
  backend availability; mark truly unsupported routes clearly.
- Implement Google sign-in or remove the stub.
- Decide whether nominees need a dedicated backend resource.
- Remove or repurpose the unused `document.service.ts`.

## Environment variables (keys only — no values)

`VITE_API_BASE_URL`, `VITE_DEMO_MODE`.
(Dev/demo variants live in `.env.development` and `.env.demo`.)

## Notes

The repo README still describes the app as a frontend-only demo with fictional
session data; the code has since been wired to the real backend behind the
`VITE_DEMO_MODE` toggle. The README is therefore stale relative to the Phase 5 /
integration commits — flagged in `BLOCKERS_AND_RISKS.md`.

## Policyholder features (2026-10-23, branch `feat/unified-policy-sync`)

- Open sign-up (mobile optional, used to match the CRM customer).
- Upload a policy: AI reads it (plan, members, vehicle, benefits, exclusions, waiting periods, claim help, summary); badge *Under review* → *Verified by Qura*.
- Policies added by the advisor appear automatically (*Added by your advisor*) and download.
- Policy details in plain language; renewal countdown; requests to the advisor: renewal options, call back, question, claim help.
- File a claim with documents; status timeline from the claims desk.
- Dashboard: needs-attention (renewals ≤60 days, reviews, open requests), advisor card, cover gaps → talk to advisor.
- Support shows advisor replies by name; notifications for verification, new policies, replies, claim updates.
- Vercel: `vercel.json` rewrites `/api/client/*` → `https://quraapi.leadrizz.com`.

## My Quotes (2026-12-23, branch `feat/quotation-desk`)

The client sees the insurer quotes their advisor shared and picks one. Backend: `qura-client-server` quotes module
([CLIENT_SERVER](CLIENT_SERVER.md#quotes-module-2026-12-23-branch-featquotation-desk)). Committed and pushed on branch
`feat/quotation-desk` (commit `7c7086f`); **not merged into `main` and not deployed**.

- **Page** `src/pages/Quotes.tsx`, route `/quotes`, title "My Quotes" (`src/App.tsx`, `AppLayout.tsx`). One card per shared
  quotation (vehicle and registration, or policy type) with each insurer's premium, IDV, NCB, add-ons (with price where known,
  marked if the client asked for it), add-ons missing, and "Price valid till …". Badges: advisor's recommendation,
  "Best value" (cheapest quote with every wanted add-on, else the cheapest: `bestFit()`), "Waiting for your choice", "Closed".
  "Choose <insurer>" with an optional note for the advisor; after choosing: "Your choice · your advisor will call you".
  Empty state: "No quotes yet. When your advisor shares insurer quotes with you, they appear here."
- **Sidebar** `src/components/layout/AppSidebar.tsx`: "My Quotes" item with a badge = quotations still open, not yet chosen,
  with at least one quote. Loaded on each page change.
- **Service** `src/services/quote.service.ts` (`quoteService.list()`, `quoteService.choose(requestId, offerId, note)`, types
  `SharedQuotation` / `InsurerQuote`, `bestFit()`); routes `API_ROUTES.QUOTES.LIST` / `CHOOSE` in `src/constants/apiRoutes.ts`.
- **Test** `src/services/quote.service.test.ts`: 3 tests for `bestFit` (cheapest with all wanted add-ons; fallback to cheapest; no quotes).

## "Saved" instead of "Under review" (2026-12-23)

Policies are no longer checked before they count (the CRM saves them at once, no verify task). Wording changed:

| Where | Before | Now |
|---|---|---|
| Trust badge for an uploaded document (`src/lib/policyView.ts` `trustBadge`) | "Under review" (blue, waiting) | **"Saved"** (green): "Saved from your policy document. Your Qura advisor has a copy too." |
| No document yet | "Upload the policy document so your advisor can verify it." | "Upload the policy document to keep a copy here and see the full cover details." |
| Upload modal text and toast | "…a Qura advisor verifies the details" / "Your Qura advisor will verify it shortly." | "We read it and save it for you straight away…" / "Policy saved" |
| Dashboard, Policies page, protection meter | "being verified by Qura" | "still in progress" / "is being processed" (now only for policies with status `pending`, e.g. being issued) |

"Verified by Qura" / "Added by your advisor" still show when the portal policy is `advisor_verified` (the CRM policy has `verified_at`:
added or uploaded by staff, filed from a converted quotation, or details saved by staff in the CRM). `src/lib/protectionScore.test.ts` updated: an uploaded self-reported policy counts as covered with nothing
waiting; a `pending` policy is flagged in progress.

Checks run 2026-12-23: `tsc` and `vite build` OK; `vitest` 31 passed (L1; re-run on the committed branch). Browser check of
My Quotes against the local portal API and CRM data (L2, 2026-12-23). Committed on `feat/quotation-desk` (`7c7086f`); not
merged or deployed.

## Uploading several policies (2026-12-23, combined build, not committed)

- Up to 10 files at once (PDF, JPG, PNG or WebP, 15 MB each), 2 read at a time. Each has its own status.
- A filled review card with "Next to check". Save one, or all that are ready. If reading is off, the client types the details.
- Duplicates and renewals are explained. A renewal with the same policy number updates the policy.
- Code: `src/components/policies/upload/`. `vitest`: 73 passed on the combined build (L1). Not deployed.
- Reading with the real AI model has not been tried.
