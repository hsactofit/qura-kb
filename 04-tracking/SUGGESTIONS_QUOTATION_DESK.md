# Suggestions: quotation desk (details)

Detail pages for the quotation-desk rows in [SUGGESTIONS](SUGGESTIONS.md). Add new ideas, and change any
status, in [SUGGESTIONS](SUGGESTIONS.md) (its template and statuses apply); write longer reasoning here.
A suggestion is not a commitment. Once accepted it gets a tracking ID in the
[issue register](ISSUE_REGISTER.md) or the [CRM task tracker](CRM_TASK_TRACKER.md).
Statuses on this page: `done` = built (shown as `built` in SUGGESTIONS), `proposed` = `new` there.

Rules: cite evidence (repo + file path), mark guesses **provisional**, and never write secrets, passwords,
private hostnames, emails or customer data (env-var names only).

Last verified: 2026-12-23 (seeded from the Insurance Quotation Desk work and web research on that date)

---

## Summary

### Done (came out of the Quotation Desk work, 2026-12-23)

All of these are built, committed and pushed on branch `feat/quotation-desk` in all four repos, then merged into `main` on
2026-12-23 and deployed to UAT (in production 2026-12-23). Verification reached: smoke tests and browser checks (see SUG-014). "Done" here means built;
the [CRM task tracker](CRM_TASK_TRACKER.md) keeps them `In Progress` until they are merged and deployed
(release step: [X-6](ISSUE_REGISTER.md)).

| ID | Title | Area | Status | Tracker |
|---|---|---|---|---|
| SUG-014 | Insurance Quotation Desk (requisition, back office, insurer quotes, comparison sheet, customer response) | CRM / back office | done | CRM-100 to CRM-104, CRM-107, CRM-117, CRM-119 |
| SUG-015 | No "verify policy" step: uploaded policies are saved at once | CRM / portal | done | CRM-108 |
| SUG-016 | Reuse a policy already on file instead of uploading again | CRM | done | CRM-109 |
| SUG-017 | Add-on choice: "had last year" vs "wants this year", gaps per insurer | CRM / back office | done | CRM-110 |
| SUG-018 | Duplicate-request warning (same vehicle / policy in last 45 days) | CRM | done | CRM-111 |
| SUG-019 | Turnaround counted in office hours only (configurable) | back office / analytics | done | CRM-112 |
| SUG-020 | Quote "valid until" date and a reminder about a day before it lapses | CRM | done | CRM-113 |
| SUG-021 | Master tracker with CSV export and Insights dashboard (incl. commission, lost reasons, remark templates) | analytics | done | CRM-105, CRM-106, CRM-114, CRM-115, CRM-116 |
| SUG-022 | Customer picks a quote in the client portal ("My Quotes") | portal | done | X-4 |

### Pending or declined

| ID | Title | Area | Effort | Dependency | Status |
|---|---|---|---|---|---|
| SUG-013 | Send WhatsApp messages automatically (WhatsApp Business API) | CRM / back office | L | Meta WhatsApp Business account + verified number; customer opt-in (SUG-025) | declined for now (owner, 2026-12-23) |
| SUG-023 | Online payment links for the chosen quote | CRM / portal | M | Payment gateway merchant account | accepted, blocked: [X-5](ISSUE_REGISTER.md) |

### New ideas (researched 2026-12-23)

| ID | Title | Area | Effort | Dependency | Status |
|---|---|---|---|---|---|
| SUG-024 | Broker disclosure block on the comparison sheet and share text | CRM / portal | S | Owner to confirm licence wording | proposed |
| SUG-025 | Record customer consent and WhatsApp opt-in | CRM / portal | M | none (needed before SUG-013) | proposed |
| SUG-026 | KYC / CKYC status shown before a request can be converted | CRM / portal | M | none for tracking; insurer or KYC provider for auto-check | proposed |
| SUG-027 | NCB check helper (expected NCB, mismatch flag, NCB certificate) | back office | S | none | proposed |
| SUG-028 | Break-in inspection tracker per insurer | back office | M | none | proposed |
| SUG-029 | Fill vehicle details from the registration number | CRM | M | RC / vehicle-data API provider | proposed |
| SUG-030 | Proper health insurance quotation fields and comparison rows | CRM / back office | M | none | proposed |
| SUG-031 | Insurer quote APIs for the busiest insurers (fewer WhatsApp groups) | back office / infra | L | Insurer partner API access | proposed |
| SUG-032 | Show "valid until" on the comparison sheet and in My Quotes | CRM / portal | S | none | proposed |
| SUG-033 | Digital proposal form after the customer picks a quote | portal / CRM | M | SUG-026 helps | proposed |
| SUG-034 | Auto-chase insurers that have not replied | back office | S | SUG-013 for auto-send, otherwise a task only | proposed |
| SUG-035 | Auto-raise renewal quotation requests ahead of expiry | CRM | M | Owner to set the lead time | proposed |
| SUG-036 | Premium breakup per quote (own damage, third party, GST, discounts) | back office / analytics | S | none | proposed |
| SUG-037 | Record of advice export for audits (what was shown, recommended, chosen) | analytics / CRM | M | Owner to confirm retention period | proposed |
| SUG-038 | Plain-language "why we recommend this" and add-on help in My Quotes | portal | S | none | proposed |

---

## Details

### Done

#### SUG-014 Insurance Quotation Desk
- **Proposed by:** owner (request in session) · **Date:** 2026-12-23 · **Area:** CRM / back office
- **What was built:** employee raises a quotation requisition; it is auto-assigned to the desk person with the
  fewest open requests among the Admin → Quotation desk assignees (if no assignees are set, among active users
  with role `BACK_OFFICE`; `pickDeskAssignee` in `src/services/quoteDesk.ts`); the desk forwards it to insurer WhatsApp
  groups (copy / open WhatsApp with prefilled text), records which insurers were asked, uploads each insurer
  quote (PDF read for premium, IDV, NCB, add-ons and add-on prices), and sends a Qura-branded comparison sheet;
  the employee shares it and records the customer's response until it is converted or lost. Every step is an
  event in a thread that replaces the internal WhatsApp back-and-forth.
- **Evidence:** `Qura-crm-server/prisma/schema.prisma` (`QuoteRequest`, `QuoteOffer`, `QuoteRequestEvent`,
  role `BACK_OFFICE`), `src/routes/quotations.ts`, `src/services/quoteDesk.ts`, `src/services/quoteExtractor.ts`;
  `Qura-crrm-panel/src/app/dashboard/quotations/` (tracker, `new/`, `[id]/`, `[id]/comparison/`, `insights/`).
- **Verification (2026-12-23, re-run on the committed code):** CRM API smoke test 54/54 (fresh throwaway Postgres
  with the production role layout), portal → CRM end-to-end 18/18, browser checks of form, detail, comparison sheet
  and portal My Quotes; type checks and builds pass (client panel vitest 31 passed, qura-client-server pytest 253
  passed plus 9 new quotes API tests). Committed and pushed on `feat/quotation-desk` (`77a5749`, `9c41efb`,
  `62bf037`, `7c7086f`); merged into `main` and deployed to UAT 2026-12-23, in production 2026-12-23. **Status:** done · **Tracker:** CRM-100 to CRM-104, CRM-107, CRM-117, CRM-119 (release: X-6)

#### SUG-015 No "verify policy" step
- Policies uploaded by staff or by clients are saved at once; the old `/dashboard/verify` page redirects to upload.
- **Status:** done · **Tracker:** CRM-108

#### SUG-016 Reuse a saved policy
- `GET /api/v1/quotations/saved-policies` lists a customer's policies on file; step 2 of the form has
  "Use this policy". Renewal tasks ("Request quotation") and Renewals rows ("Get quotes") open the form with
  the policy filled in. Evidence: `Qura-crm-server/src/routes/quotations.ts` (route `/saved-policies`),
  `QuoteRequest.previousPolicyId` in `prisma/schema.prisma`. **Status:** done · **Tracker:** CRM-109

#### SUG-017 Add-on choice
- "Had last year" / "Wants this year" table with one-line explanations; insurer add-on names mapped to standard
  names (e.g. "nil dep", "ZD" → Zero Depreciation); per insurer "Missing: X", add-on prices, "Lowest" and
  "Best with all add-ons" markers. Evidence: `COVER_OPTIONS` and `COVER_ALIASES` in
  `Qura-crm-server/src/services/quoteExtractor.ts`; `QuoteOffer.addOnPremiums`. **Status:** done · **Tracker:** CRM-110

#### SUG-018 to SUG-021 Desk extras
- Duplicate warning (409 with a link, "raise anyway"); office-hours turnaround (`officeStart`, `officeEnd`,
  `workDays` in the `quote_desk` setting, `Qura-crm-server/src/services/settings.ts`); quote validity reminders
  (`src/services/quoteReminders.ts`, runs on `RENEWAL_REMINDER_INTERVAL_MINUTES`); tracker CSV and Insights
  (`GET /api/v1/quotations/analytics`, `Qura-crrm-panel/src/app/dashboard/quotations/insights/page.tsx`).
- **Status:** done · **Tracker:** CRM-111, CRM-112, CRM-113, CRM-105, CRM-106 (also CRM-114 to CRM-116)

#### SUG-022 Customer picks a quote in the portal
- `qura-client-server`: table `client.quote_choices` (`app/db/models/quotes.py`, migration
  `alembic/versions/20261223_0008_0008_quote_choices.py`), `GET /api/client/quotes` and
  `POST /api/client/quotes/{request_id}/choose` (`app/modules/quotes/router.py`). `Qura-client-panel/src/pages/Quotes.tsx`.
  The CRM imports each pick once (`Qura-crm-server/src/services/clientSync.ts`). **Status:** done · **Tracker:** X-4

### Pending

#### SUG-013 Send WhatsApp messages automatically
- **Proposed by:** owner · **Date:** 2026-12-23 · **Area:** CRM / back office
- **Problem:** today every WhatsApp message is a `wa.me` link the person must open and send by hand
  (`Qura-crrm-panel/src/app/dashboard/quotations/[id]/page.tsx`: requisition to insurer groups and
  "WhatsApp customer"). Nothing is logged as delivered or read.
- **Proposal:** use the WhatsApp Business Platform (Cloud API) for customer messages: approved templates for
  "quotation ready", "quote expires tomorrow", "payment received"; store delivery/read status as
  `QuoteRequestEvent` rows. Keep the `wa.me` button as a fallback. Note: posting into insurer **groups** is
  not something the Business API is designed for (**provisional**); insurer requests may stay manual or move
  to email / insurer APIs (SUG-031).
- **Value:** no copy-paste, proof of sending, reminders that go out on time.
- **Effort:** L · **Dependencies:** Meta business verification and a dedicated number; customer opt-in (SUG-025);
  a template approval for each message type.
- **Status note:** the owner declined WhatsApp messages from the CRM for now (23 December 2026); see SUG-013 in [SUGGESTIONS](SUGGESTIONS.md). Kept here for reference if it is raised again. Today the `wa.me` buttons stay.
- **Research:** Meta requires opt-in that names the business; outside the 24-hour customer-service window only
  approved template messages can be sent. Per-message pricing by category (utility cheaper than marketing);
  India rates quoted by third parties, **provisional**.
  - https://developers.facebook.com/documentation/business-messaging/whatsapp/getting-opt-in
  - https://developers.facebook.com/documentation/business-messaging/whatsapp/messages/send-messages
  - https://www.messagecentral.com/en-in/blog/whatsapp-business-api-pricing
- **Status:** declined (for now)

#### SUG-023 Online payment links
- **Proposed by:** owner · **Date:** 2026-12-23 · **Area:** CRM / portal
- **Problem:** after the customer says yes (portal pick creates a "collect payment" follow-up task in
  `Qura-crm-server/src/services/clientSync.ts`) payment is collected outside Qura, with no status in the CRM.
- **Proposal:** create a payment link for the chosen quote (amount = offer premium, expiry = offer `validUntil`,
  reference = the `QR-####` number), share it in the WhatsApp text and in My Quotes, and mark the request paid
  from the gateway webhook. **Provisional:** in many cases the premium must be paid to the insurer directly
  (insurer payment page), not to the broker; check with the owner which flow applies before building.
- **Value:** faster conversion, fewer "did they pay?" calls.
- **Effort:** M · **Dependencies:** payment gateway merchant account; owner decision on who collects premium.
- **Research:** payment-link APIs support expiry, a reference ID and a "paid" webhook, e.g.
  https://razorpay.com/docs/webhooks/payment-links
- **Status:** accepted (blocked) · **Tracker:** X-5

### New ideas

#### SUG-024 Broker disclosure block on the comparison sheet and share text
- **Proposed by:** Claude session, suggestions research · **Date:** 2026-12-23 · **Area:** CRM / portal
- **Problem:** the comparison sheet footer only says premiums include GST and are subject to insurer terms
  (`Qura-crrm-panel/src/app/dashboard/quotations/[id]/comparison/page.tsx`). It does not say who Qura is
  (broker and licence details), that the figures are the insurers' own quotes, or on what basis one is
  "recommended".
- **Proposal:** a setting (Admin → Quotation desk) for a disclosure text and licence number, printed on the
  sheet, in My Quotes and at the end of the WhatsApp share text; plus one line "Recommended because: cheapest
  quote with all the add-ons you asked for" (that rule already exists in the desk logic).
- **Value:** trust and audit safety; customers see the basis of advice.
- **Effort:** S · **Dependencies:** owner to give the exact licence wording.
- **Research (provisional):** brokers in India are licensed under the IRDAI (Insurance Brokers) Regulations,
  2018 and IRDAI expects policyholder information to be clear (Master Circular on Protection of Policyholders'
  Interests, May 2024). The exact disclosure wording required on a broker's comparison has **not** been confirmed.
  - https://www.sec.gov/Archives/edgar/data/1868640/000095017024079647/rdzn-20240331.htm (describes the Brokers Regulations)
  - https://sinhapartners.com/admin_dCSWDrPNHpZyy2rx/pdf/insights_guides_pdf_445_Insurance%20insight%20June%202024.pdf
- **Status:** proposed · **Tracker:** —

#### SUG-025 Record customer consent and WhatsApp opt-in
- **Proposed by:** Claude session, suggestions research · **Date:** 2026-12-23 · **Area:** CRM / portal
- **Problem:** the CRM schema has no consent or opt-in field (no match for consent / opt-in / WhatsApp in
  `Qura-crm-server/prisma/schema.prisma` apart from a comment). The desk sends customer details (name,
  vehicle, previous policy) to insurer WhatsApp groups and messages customers on WhatsApp without a record
  that the customer agreed.
- **Proposal:** on the account: `whatsappOptIn` (yes/no, when, how: portal tick, form, verbal noted by employee)
  and a consent note for "share my details with insurers to get quotes". Show a tick box on the requisition
  form and on portal sign-up. Block automatic WhatsApp (SUG-013) for customers without opt-in.
- **Value:** needed for SUG-013; reduces privacy risk.
- **Effort:** M · **Dependencies:** none.
- **Research (provisional on dates):** the Digital Personal Data Protection Rules were notified in November 2025
  with a phased start; most obligations reported to apply from May 2027. Consent must be specific and informed.
  - https://techsum.digital/insights/dpdp-rules-timeline-what-applies-when
  - https://knm.in/blog/digital-personal-data-protection-rules-2025/
  - https://developers.facebook.com/documentation/business-messaging/whatsapp/getting-opt-in
- **Status:** proposed · **Tracker:** —

#### SUG-026 KYC / CKYC status before conversion
- **Proposed by:** Claude session, suggestions research · **Date:** 2026-12-23 · **Area:** CRM / portal
- **Problem:** a request can be marked CONVERTED without any KYC information. The portal already stores KYC
  documents with status `pending` (`qura-client-server/app/db/models/kyc.py`, no verification provider), but
  the CRM quotation flow does not show it.
- **Proposal:** show the customer's KYC state on the request (portal documents present? CKYC number recorded?),
  let the employee record the CKYC/KYC reference given by the insurer, and warn (not block) when converting
  without it.
- **Value:** fewer failed policy issuances; the insurer asks for KYC anyway.
- **Effort:** M · **Dependencies:** none for tracking; a KYC provider or insurer API for automatic checks.
- **Research:** KYC has been mandatory for general insurance (including motor and health) since 1 January 2023
  (insurer and aggregator notices; IRDAI circular itself not opened, **provisional**).
  - https://www.policybazaar.com/motor-insurance/car-insurance/articles/irdai-regulations-for-kyc-in-car-insurance/
  - https://www.icicilombard.com/travel-insurance/blogs/kyc-for-travel-insurance-made-mandatory-by-irdai-in-2023
- **Status:** proposed · **Tracker:** —

#### SUG-027 NCB check helper
- **Proposed by:** Claude session, suggestions research · **Date:** 2026-12-23 · **Area:** back office
- **Problem:** the request stores last year's NCB and whether a claim was taken (`previousNcb`, `claimTaken`
  in `QuoteRequest`), and each insurer quote has its own `ncb`, but nothing compares them. A wrong NCB in a
  quote means a wrong premium or a claim problem later.
- **Proposal:** compute the expected NCB this year (next slab if no claim, zero if a claim, unless NCB
  Protector was held), show it on the request, and flag any insurer quote whose NCB differs. Add a document
  slot for an NCB certificate / retention letter (vehicle sold, switching insurer). Warn when the old policy
  expired long ago (NCB is commonly lost after a 90-day lapse, **provisional**).
- **Value:** catches the most common premium error before the customer sees it.
- **Effort:** S · **Dependencies:** none.
- **Research:**
  - https://www.moneylife.in/article/ncb-in-car-insurance-how-no-claim-bonus-works-and-how-to-transfer-it/79633.html
  - https://cardealkaro.com/transfer-ncb-old-car-to-new-car/
- **Status:** proposed · **Tracker:** —

#### SUG-028 Break-in inspection tracker
- **Proposed by:** Claude session, suggestions research · **Date:** 2026-12-23 · **Area:** back office
- **Problem:** the request has a `breakIn` flag and "Inspection / break-in required" is a delay reason
  (`Qura-crm-server/src/services/quoteDesk.ts`), but inspections are written as free-text notes on offers
  (placeholder "e.g. inspection needed" in `[id]/page.tsx`). Nobody can see which inspections are pending.
- **Proposal:** per insurer offer: inspection needed (yes/no), status (requested, link sent, done, passed,
  failed), the insurer's self-inspection link, and the inspection reference. A filter "inspections pending" in
  the tracker and an Insights count of inspection delays.
- **Value:** break-in cases are the slowest; this makes them visible.
- **Effort:** M · **Dependencies:** none.
- **Research:** insurers and aggregators offer self-inspection by phone video for lapsed policies:
  https://www.dnaindia.com/business/report-policybazaar-s-self-inspection-video-to-renew-motor-insurance-2514694
- **Status:** proposed · **Tracker:** —

#### SUG-029 Fill vehicle details from the registration number
- **Proposed by:** Claude session, suggestions research · **Date:** 2026-12-23 · **Area:** CRM
- **Problem:** for a new customer with no policy on file, make, model, variant, fuel, cc and year are typed by
  hand (`QuoteRequest` vehicle fields). "Vehicle details mismatch" is already a listed delay reason.
- **Proposal:** a "Fetch details" button next to the registration number that calls an RC lookup provider and
  fills the vehicle fields (the employee still confirms).
- **Value:** fewer typos and fewer insurer rejections.
- **Effort:** M · **Dependencies:** paid RC/vehicle-data API provider account (env-var name to be decided);
  check the provider's data-use terms.
- **Research:** https://melento.ai/en-in/blog/rc-verification-api ;
  https://www.pbpartners.com/articles/motor-insurance/how-to-find-car-details-online-using-registration-number
- **Status:** proposed · **Tracker:** —

#### SUG-030 Proper health insurance quotation fields
- **Proposed by:** Claude session, suggestions research · **Date:** 2026-12-23 · **Area:** CRM / back office
- **Problem:** Health is a category on the form, but the request only relabels IDV as "Sum insured"
  (`Qura-crrm-panel/src/app/dashboard/quotations/new/page.tsx`); there is nowhere to record members and ages,
  pre-existing diseases, city, or portability, and the comparison rows are motor-shaped (IDV, motor add-ons).
- **Proposal:** a health section (members with age and relation, pre-existing conditions yes/no with notes,
  city, current insurer and years of continuous cover for portability) and health comparison rows (sum insured,
  room-rent limit, co-pay, waiting periods, restoration, no-claim bonus).
- **Value:** lets the desk serve health renewals the same way as motor.
- **Effort:** M · **Dependencies:** none.
- **Research:** **provisional**, not web-checked in this pass; rules on portability and waiting periods should be
  confirmed from IRDAI health regulations before building the labels.
- **Status:** proposed · **Tracker:** —

#### SUG-031 Insurer quote APIs for the busiest insurers
- **Proposed by:** Claude session, suggestions research · **Date:** 2026-12-23 · **Area:** back office / infra
- **Problem:** every quote today is requested in an insurer WhatsApp group and read from a PDF
  (`src/services/quoteExtractor.ts`). Insights already measure insurer response time, so the slowest step is known.
- **Proposal:** for the 2-3 insurers with the most requests (from the Insights insurer scorecard), ask for their
  partner/broker quote API and fetch quotes directly into `QuoteOffer`; keep WhatsApp for the rest. Watch IRDAI's
  Bima Sugam marketplace, which may become a standard way to compare and buy.
- **Value:** quotes in minutes instead of hours for the biggest insurers.
- **Effort:** L · **Dependencies:** insurer partner agreements and API credentials (env-var names only in the KB).
- **Research:** Bima Sugam launch and roll-out status is still evolving (**provisional**):
  - https://www.cnbctv18.com/personal-finance/bima-sugam-website-launch-how-insurance-platform-work-who-will-benefit-19678603.htm
  - https://www.moneycontrol.com/banking/irdai-steps-up-push-for-public-insurance-registry-bima-sugam-insurers-flag-data-concerns-article-13862715.html
- **Status:** proposed · **Tracker:** —

#### SUG-032 Show "valid until" on the comparison sheet and in My Quotes
- **Proposed by:** Claude session, suggestions research · **Date:** 2026-12-23 · **Area:** CRM / portal
- **Problem:** `QuoteOffer.validUntil` is stored and drives reminders, but it is not printed on the comparison
  sheet (`[id]/comparison/page.tsx`) or returned in the portal quotes (`qura-client-server/app/modules/quotes/service.py`,
  `Qura-client-panel/src/pages/Quotes.tsx`): no match for `validUntil` in those files.
- **Proposal:** add a "Valid until" row on the sheet and a line on each quote card in My Quotes; grey out or
  label expired quotes and stop the portal "choose" for them.
- **Value:** customers do not pick a price that no longer exists.
- **Effort:** S · **Dependencies:** none.
- **Status:** proposed · **Tracker:** —

#### SUG-033 Digital proposal form after the customer picks a quote
- **Proposed by:** Claude session, suggestions research · **Date:** 2026-12-23 · **Area:** portal / CRM
- **Problem:** after a portal pick the CRM opens a "collect payment" task, but the details the insurer needs to
  issue the policy (nominee, loan/hypothecation, PAN, address changes, photos) are collected by phone.
- **Proposal:** after "Choose", show a short form in My Quotes for those details plus document upload, saved
  to the request as documents and an event; the desk sees a checklist of what is still missing.
- **Value:** fewer calls; the request moves to issuance with everything attached.
- **Effort:** M · **Dependencies:** SUG-026 (KYC) helps; field list to be agreed with the desk.
- **Status:** proposed · **Tracker:** —

#### SUG-034 Auto-chase insurers that have not replied
- **Proposed by:** Claude session, suggestions research · **Date:** 2026-12-23 · **Area:** back office
- **Problem:** an offer stays `REQUESTED` until someone notices. The data to spot it exists (`QuoteOffer.requestedAt`,
  `receivedAt`, office-hours `workingDue` in `quoteDesk.ts`).
- **Proposal:** when an insurer has not replied within N office hours, add a line to the desk's My Day task and a
  thread event "Chase TATA AIG", with a one-tap prefilled WhatsApp text. Later, auto-send via SUG-013 / SUG-031.
- **Value:** cuts the "waiting on insurers" share shown in Insights.
- **Effort:** S · **Dependencies:** none (manual chase); SUG-013 for auto-send.
- **Status:** proposed · **Tracker:** —

#### SUG-035 Auto-raise renewal quotation requests ahead of expiry
- **Proposed by:** Claude session, suggestions research · **Date:** 2026-12-23 · **Area:** CRM
- **Problem:** renewal tasks already offer "Request quotation" and Renewals rows "Get quotes", but someone has to
  click them, so late renewals still happen.
- **Proposal:** an optional setting "auto-raise N days before expiry" that creates a `NEW` request from the policy
  on file (same path as "Use this policy"), assigned to the policy's owner as raiser; the employee only confirms
  add-ons. Skip if an open request already exists (reuse the duplicate check).
- **Value:** comparison is ready before the customer calls; fewer lapses (and fewer break-in cases).
- **Effort:** M · **Dependencies:** owner to choose the lead time and which products.
- **Status:** proposed · **Tracker:** —

#### SUG-036 Premium breakup per quote
- **Proposed by:** Claude session, suggestions research · **Date:** 2026-12-23 · **Area:** back office / analytics
- **Problem:** `QuoteOffer` stores only total `premium` and add-on prices. Customers and employees cannot see
  whether a difference comes from own-damage price, discounts or GST.
- **Proposal:** optional fields own damage, third party, add-ons total, discounts, GST, read from the PDF where
  possible (extend `quoteExtractor.ts`), shown as an expandable row on the sheet. **Provisional:** third-party
  premium for private cars is set by regulation, so differences between insurers are mostly own damage and add-ons.
- **Value:** better advice and easier negotiation with insurers.
- **Effort:** S · **Dependencies:** none.
- **Status:** proposed · **Tracker:** —

#### SUG-037 Record of advice export for audits
- **Proposed by:** Claude session, suggestions research · **Date:** 2026-12-23 · **Area:** analytics / CRM
- **Problem:** the full story of each request exists (`QuoteRequestEvent`, offers, the comparison sheet), but
  there is no single, frozen export showing what the customer was shown, what Qura recommended and what they chose.
- **Proposal:** when a request is shared, save a PDF snapshot of the comparison sheet as a document on the request;
  add a "Record of advice" download (sheet + timeline) for any closed request.
- **Value:** answers complaints and audits quickly.
- **Effort:** M · **Dependencies:** owner to confirm how long to keep these (**provisional**: retention period not researched).
- **Status:** proposed · **Tracker:** —

#### SUG-038 "Why we recommend this" and add-on help in My Quotes
- **Proposed by:** Claude session, suggestions research · **Date:** 2026-12-23 · **Area:** portal
- **Problem:** the CRM form explains each add-on in one line and the sheet marks "You asked for this" / "NOT GIVEN",
  but the portal's My Quotes page is where the customer actually decides.
- **Proposal:** reuse the same one-line add-on explanations and the recommendation reason (see SUG-024) in
  `Qura-client-panel/src/pages/Quotes.tsx`, with a "What's missing" line per quote.
- **Value:** customers choose with confidence; fewer "explain this" calls to the employee.
- **Effort:** S · **Dependencies:** none.
- **Status:** proposed · **Tracker:** —
