# Suggestions

Anyone in the company can add an idea here. It does not need to be technical or complete.

Last updated: 2026-12-23

## How to add one

1. Check the two tables below. If your idea is there, add your reason to that row.
2. Copy the template row and use the next free number.
3. Paste it at the end of **Open suggestions** and fill it in. Set the status to `new`.
4. Save it in this repo. If you do not use GitHub, send the filled row to a CRM administrator, who can add it for you.

Do not write customer names, phone numbers, policy numbers or passwords.

### Template (copy and fill)

```
| SUG-000 | What is needed | Who it helps | Why | Suggested by (team or role) | YYYY-MM-DD | new |
```

Ids run SUG-001, SUG-002 and so on. Never reuse a number.

### Status

| Status | Meaning |
|---|---|
| `new` | Added, not looked at yet |
| `accepted` | Good idea, no date yet |
| `planned` | Will be built. Add its `CRM-…` id |
| `built` | Done. Move it to **Decided** with the `CRM-…` id |
| `declined` | Will not be done now. Move it to **Decided** with the reason |

The owner decides. A declined idea can be raised again if something has changed.

## Open suggestions

These first entries came from reading the code and documents. They are ideas, not promises.

| ID | What is needed | Who it helps | Why | Suggested by | Date | Status |
|---|---|---|---|---|---|---|
| SUG-001 | A rule for how long call recordings are kept, with automatic deletion | Customers, compliance | Nothing deletes recordings today, and the audio can contain card or OTP numbers | review | 2026-12-23 | new |
| SUG-002 | Silence spoken card, OTP and Aadhaar numbers in the audio too | Customers, compliance | Only the transcript is cleaned today | review | 2026-12-23 | new |
| SUG-003 | Email for important notices (leave decisions, overdue tasks, do-not-call requests) | Managers, employees | Notices show only inside the CRM, so someone away from it misses them | review | 2026-12-23 | new |
| SUG-004 | Warn when leave is approved without a cover | Managers, customers | Work for existing customers still goes to the person who is away, and no colleague sees it | review | 2026-12-23 | new |
| SUG-005 | Half-day leave | Employees | Leave is in whole days only | review | 2026-12-23 | new |
| SUG-006 | Leave types and yearly balances | Employees, managers | Leave has dates and a note, but not how many days are left | review | 2026-12-23 | new |
| SUG-007 | Let the person covering for a manager see the whole team's work | Managers | Cover for a manager shows only the manager's own records | review | 2026-12-23 | new |
| SUG-008 | Split a handover between several colleagues | Managers | A handover moves everything to one person | review | 2026-12-23 | new |
| SUG-009 | A second step at sign-in for administrators | Everyone | One password opens every customer record | review | 2026-12-23 | new |
| SUG-010 | "Forgot password" on the sign-in page | Employees, administrators | Only an administrator can reset a password today | review | 2026-12-23 | new |
| SUG-011 | Match renewal calls to employees by language | Agents, customers | The call list has the customer's preferred language, but employees have none recorded | review | 2026-12-23 | new |
| SUG-012 | Remove old notices automatically | Administrators | Notices are never deleted, so the table only grows | review | 2026-12-23 | new |
| SUG-023 | Online payment links for the chosen quote | Customers, agents | Payment is collected outside Qura with no status in the CRM; needs a payment gateway account and a decision on who collects the premium ([details](SUGGESTIONS_QUOTATION_DESK.md)) | quotation desk work | 2026-12-23 | accepted |
| SUG-024 | Broker disclosure on the comparison sheet and share text | Customers, compliance | The sheet does not say Qura is a broker or which insurers were asked; needs the exact licence wording ([details](SUGGESTIONS_QUOTATION_DESK.md)) | quotation desk research | 2026-12-23 | new |
| SUG-025 | Record customer consent and WhatsApp opt-in | Customers, compliance | No record of consent today; needed before any automatic WhatsApp ([details](SUGGESTIONS_QUOTATION_DESK.md)) | quotation desk research | 2026-12-23 | new |
| SUG-026 | KYC / CKYC status before a request is converted | Agents, compliance | Conversion does not check KYC ([details](SUGGESTIONS_QUOTATION_DESK.md)) | quotation desk research | 2026-12-23 | new |
| SUG-027 | NCB check helper (expected NCB, mismatch flag) | Back office | A wrong NCB changes the premium and can void the claim discount ([details](SUGGESTIONS_QUOTATION_DESK.md)) | quotation desk research | 2026-12-23 | new |
| SUG-028 | Break-in inspection tracker per insurer | Back office | Break-in cases wait on inspections that are not tracked ([details](SUGGESTIONS_QUOTATION_DESK.md)) | quotation desk research | 2026-12-23 | new |
| SUG-029 | Fill vehicle details from the registration number | Agents | Make, model and year are typed by hand; needs a vehicle-data provider ([details](SUGGESTIONS_QUOTATION_DESK.md)) | quotation desk research | 2026-12-23 | new |
| SUG-030 | Proper health insurance quotation fields and comparison rows | Agents, back office | The desk is built around motor; health needs members, ages, sum insured, waiting periods ([details](SUGGESTIONS_QUOTATION_DESK.md)) | quotation desk research | 2026-12-23 | new |
| SUG-031 | Insurer quote APIs for the busiest insurers | Back office | Quotes come through WhatsApp groups; needs insurer partner access ([details](SUGGESTIONS_QUOTATION_DESK.md)) | quotation desk research | 2026-12-23 | new |
| SUG-032 | Show "valid until" on the comparison sheet | Customers | The date is in the CRM and My Quotes but not on the printed sheet ([details](SUGGESTIONS_QUOTATION_DESK.md)) | quotation desk research | 2026-12-23 | new |
| SUG-033 | Digital proposal form after the customer picks a quote | Customers, agents | The proposal is filled outside Qura ([details](SUGGESTIONS_QUOTATION_DESK.md)) | quotation desk research | 2026-12-23 | new |
| SUG-034 | Chase insurers that have not replied | Back office | No reminder when an insurer is slow ([details](SUGGESTIONS_QUOTATION_DESK.md)) | quotation desk research | 2026-12-23 | new |
| SUG-035 | Raise renewal quotation requests ahead of expiry automatically | Agents | Today someone must click "Get quotes" on each renewal ([details](SUGGESTIONS_QUOTATION_DESK.md)) | quotation desk research | 2026-12-23 | new |
| SUG-036 | Premium breakup per quote (own damage, third party, GST, discounts) | Back office, customers | Only the total premium is compared ([details](SUGGESTIONS_QUOTATION_DESK.md)) | quotation desk research | 2026-12-23 | new |
| SUG-037 | Record of advice export for audits | Compliance | What was shown, recommended and chosen is in the CRM but not exportable per customer ([details](SUGGESTIONS_QUOTATION_DESK.md)) | quotation desk research | 2026-12-23 | new |
| SUG-038 | "Why we recommend this" and add-on help in My Quotes | Customers | Customers see prices but not the reason for the advisor's pick ([details](SUGGESTIONS_QUOTATION_DESK.md)) | quotation desk research | 2026-12-23 | new |
| SUG-039 | A "Withdrawn" label for claims on the client portal | Customers | The portal shows a claim the customer dropped as Rejected, with a note | record lifecycle work | 2026-12-23 | new |
| SUG-040 | Merge two customers who are the same person | Agents, managers | Two leads can be merged, two customers cannot | record lifecycle work | 2026-12-23 | new |
| SUG-041 | Remember how a sheet's columns were matched | Agents, managers | The same partner sends the same sheet every time, and it is matched again each time | record lifecycle work | 2026-12-23 | new |
| SUG-042 | Tell the client when their upload was the wrong document | Customers | Staff have to contact the client themselves today | record lifecycle work | 2026-12-23 | new |

## Decided

| ID | What was asked | Who it helps | Why | Suggested by | Date | Status | Reason or result |
|---|---|---|---|---|---|---|---|
| SUG-013 | WhatsApp messages from the CRM | Agents, customers | Reach customers without a call | review | 2026-12-23 | declined | Owner's decision, 23 December 2026. Declined for now. Notes on how it could work, if raised again: [details](SUGGESTIONS_QUOTATION_DESK.md) |
| SUG-014 | Insurance Quotation Desk (request, back office, insurer quotes, comparison sheet, customer follow-up) | Agents, back office, customers | Owner's request, quotation desk work | owner | 2026-12-23 | built | CRM-100 to CRM-104, CRM-107, CRM-117, CRM-119; merged into `main` 2026-12-23, live on UAT, in production 2026-12-23. [details](SUGGESTIONS_QUOTATION_DESK.md) |
| SUG-015 | No "verify policy" step: uploads are saved at once | Agents, back office, customers | Owner's request, quotation desk work | owner | 2026-12-23 | built | CRM-108; merged into `main` 2026-12-23, live on UAT, in production 2026-12-23. [details](SUGGESTIONS_QUOTATION_DESK.md) |
| SUG-016 | Reuse a policy already on file instead of uploading again | Agents, back office, customers | Owner's request, quotation desk work | owner | 2026-12-23 | built | CRM-109; merged into `main` 2026-12-23, live on UAT, in production 2026-12-23. [details](SUGGESTIONS_QUOTATION_DESK.md) |
| SUG-017 | Add-on choice: had last year vs wants this year, gaps per insurer | Agents, back office, customers | Owner's request, quotation desk work | owner | 2026-12-23 | built | CRM-110; merged into `main` 2026-12-23, live on UAT, in production 2026-12-23. [details](SUGGESTIONS_QUOTATION_DESK.md) |
| SUG-018 | Duplicate-request warning | Agents, back office, customers | Owner's request, quotation desk work | owner | 2026-12-23 | built | CRM-111; merged into `main` 2026-12-23, live on UAT, in production 2026-12-23. [details](SUGGESTIONS_QUOTATION_DESK.md) |
| SUG-019 | Due time counted in office hours | Agents, back office, customers | Owner's request, quotation desk work | owner | 2026-12-23 | built | CRM-112; merged into `main` 2026-12-23, live on UAT, in production 2026-12-23. [details](SUGGESTIONS_QUOTATION_DESK.md) |
| SUG-020 | Quote "valid until" and an expiry reminder | Agents, back office, customers | Owner's request, quotation desk work | owner | 2026-12-23 | built | CRM-113; merged into `main` 2026-12-23, live on UAT, in production 2026-12-23. [details](SUGGESTIONS_QUOTATION_DESK.md) |
| SUG-021 | Tracker, CSV, Insights with commission and reasons customers did not buy | Agents, back office, customers | Owner's request, quotation desk work | owner | 2026-12-23 | built | CRM-105, CRM-106, CRM-114 to CRM-116; merged into `main` 2026-12-23, live on UAT, in production 2026-12-23. [details](SUGGESTIONS_QUOTATION_DESK.md) |
| SUG-022 | Customer picks a quote in the client portal (My Quotes) | Agents, back office, customers | Owner's request, quotation desk work | owner | 2026-12-23 | built | X-4; merged into `main` 2026-12-23, live on UAT, in production 2026-12-23. [details](SUGGESTIONS_QUOTATION_DESK.md) |
