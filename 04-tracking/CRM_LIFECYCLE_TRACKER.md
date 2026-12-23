# CRM record lifecycle tracker

Every problem found with correcting, closing, archiving and deleting records in the CRM, with importing and uploading, and
with who sees what. It also says what is being done about each one.
Why it works this way: [ADR-004](../06-decisions/ADR-004-record-lifecycle.md).
How staff use it: [Fix or remove a record](../08-runbooks/CRM_FIX_OR_REMOVE_A_RECORD.md).

Last verified: 2026-12-23. The problems were found by reading the original code (server `41288c0`, panel `9648ce1`), not by
running it. Status words are in [STATUS_RULES](../00-overview/STATUS_RULES.md).

## Where it stands

**Live since 2026-12-23, 12:36 IST.** Released in this order, each server confirmed healthy first:

| Repo | Commit on `main` | Where |
|---|---|---|
| `qura-client-server` | `f039f7a` | hs-minim1, database backed up first |
| `Qura-crm-server` | `6c3823b` | hs-minim1, database backed up first. The schema change only adds columns, tables and statuses |
| `Qura-crrm-panel` | `8a8bfc3` | Vercel |
| `Qura-client-panel` | `e394067` | Vercel |

**2026-12-24:** CRM-L-99 to CRM-L-104 are live: CRM server `8ea8d9c` and portal server `87dc5c1` on hs-minim1, CRM panel `071af6c`
on Vercel. CRM-L-105 to 108 are live too: CRM server `b331399` and portal server `766ed27` on hs-minim1, CRM panel `b1ee380`.
The pseb test site has both server versions; pseb production does not.

**To do next (as of 2026-12-24):**

| What | Who | Note |
|---|---|---|
| Enter the empanelled companies for each category | Atharva has the list; an administrator enters it | Settings → Quotation desk. Until then every category offers all companies. A company that is not among the 28 known insurers must first be added in the code |
| Release the latest `main` of both servers to pseb production | DevOps team | Check there first: the AI keys (`ANTHROPIC_API_KEY` for the CRM, `QURA_ANTHROPIC_API_KEY` for the portal, and the OpenAI ones) and the slow image download. hs-minim1 stays the live setup until then |
| Try "Add quote" with a real quote from an insurer not tried yet, and compare the add-ons | Back office | Only four real quotes were tested |
| Try the new features on the live site | The team | So far tested on made-up data only. Most useful: import a real Excel with agent names |
| Decide whether old opportunities should be cleared | Owner | They are still saved, but no screen shows them since the Opportunities & Quotes screen was removed. `POST /opportunities/delete` still works |

| Check (automatic, on the released version, 2026-12-23) | Result |
|---|---|
| CRM server, main flows (`scripts/e2e.ts`) | 93 of 93 |
| CRM server, record lifecycle (`scripts/e2e-lifecycle.ts`) | 292 of 292 |
| CRM server, who sees what (`scripts/e2e-isolation.ts`) | 1037 checks over 162 endpoints, 0 failures |
| CRM server, portal sync (`scripts/e2e-portal-sync.ts`, new) | 67 of 67 |
| CRM server, what the review found (`scripts/e2e-review.ts`, new) | 82 of 82 |
| CRM server, team (`scripts/e2e-team.ts`) | 182 of 182 |
| CRM server, telephony | 70 of 70 |
| Portal server (`pytest`) | 275 passed |
| Portal panel (`vitest`) | 73 passed |
| CRM panel | Type check and build pass. 34 pages open without errors at desktop and phone width, on test data (admin) |
| CRM server, the four requests of 2026-12-24 (`scripts/e2e-requests.ts`, new) | 82 of 82 on 2026-12-24, with quotation delete. The other seven server suites passed again that day |
| Upgrade of older databases | Three older schemas upgrade with row counts unchanged |

**Not done yet:**

- The real AI model has never been tried for matching Excel columns (X-7). Reading quotes and policies was tried on 2026-12-24.
- No person has signed off the live screens yet, so rows are at level L1.
- Python lint (`ruff`) of the portal server did not run on the last build. It was clean before the last text change.

**Independent review:** it found 18 problems. 17 are fixed in the server. The open one is CRM-L-95. Some problems took more than one
row below.

| Work | Where | Rows |
|---|---|---|
| Record lifecycle, import, upload, access | In `main` and live | All rows, except those below |
| Users, roles, tasks and schedule | `feat/team-access-schedule`, live since 2026-12-23. Its own status is in the [calling and team tracker](CALLING_AND_TEAM_TRACKER.md) | CRM-L-37 to CRM-L-43 |

## Issues

| ID | Area | What was wrong | Why it happened | The fix | Status |
|---|---|---|---|---|---|
| **Leads** | | | | | |
| CRM-L-01 | Leads | A wrong name, mobile, email, product or source could not be corrected | No edit endpoint and no form. Only status, notes, follow-up and owner could change | Edit lead. The name, mobile and email are saved on the contact | Completed (L1) |
| CRM-L-02 | Leads | Old or useless leads could not be put away | A lead had no archive field | Archive with a reason, and restore. The status is kept | Completed (L1) |
| CRM-L-03 | Leads | Test entries and mistakes could not be deleted | No delete endpoint | Admins delete to a 30-day bin | Completed (L1) |
| CRM-L-04 | Leads | A plain delete would have lost calls, documents and deals | They point to the lead | Leads with any of these are skipped, with the reason shown. Archive them | Completed (L1) |
| CRM-L-05 | Leads | A wrong number had to be marked Lost | "Wrong number / invalid lead" was a loss reason, not a status | New status "Not a real lead", closed but not lost | Completed (L1) |
| CRM-L-06 | Leads | The same enquiry twice could not be joined | Duplicates were only stopped when adding a lead, and that check can be skipped | Merge. Calls, documents, deals, open tasks and history move to the lead you keep. The other becomes "Duplicate" and is archived | Completed (L1) |
| CRM-L-07 | Leads | Closing a lead left its deals open | The status change cancelled tasks but did not touch deals | Won closes them as won. Any other closed status closes them as lost, with the reason and date | Completed (L1) |
| CRM-L-08 | Leads | Agents could not select several leads | The tick boxes were shown to managers only, for reassigning | Archive and restore work on several leads. Reassigning still needs permission | Completed (L1) |
| CRM-L-09 | Leads | Leads put away could come back through search, counts, tasks or a repeat enquiry | About twenty places read leads, each with its own filter | One shared filter for leads in use | Completed (L1) |
| **Customers and contacts** | | | | | |
| CRM-L-10 | Customers | Name, legal name, GSTIN, type and owner could not be corrected | The API document listed an edit endpoint, but it was never built | Edit customer. Changing the owner needs permission to assign | Completed (L1) |
| CRM-L-11 | Customers | An old customer could not be put away | No archive field | Archive with a reason, and restore, by its owner or someone above them. Refused while there are live leads, open deals, active policies, open claims, requests or complaints. New work brings an archived customer back | Completed (L1) |
| CRM-L-12 | Customers | Only the first 500 customers were listed, with no sign that there were more | Fixed limit and no pages | Pages with a total | Completed (L1) |
| CRM-L-13 | Customers | Adding a customer left no audit entry | The create code did not write one | Every add, edit, archive and restore is audited | Completed (L1) |
| CRM-L-14 | Customers | The customer page did not show service requests or complaints | The page never read those two tables | Both are listed on the customer page | Completed (L1) |
| CRM-L-15 | Contacts | A second person could not be added to a customer | A contact was only made together with a customer or a lead | Add contact | Completed (L1) |
| CRM-L-16 | Contacts | A wrong mobile or email could not be corrected | No edit endpoint | Edit contact. A number that belongs to someone else is refused. The customer is named only if you may see them | Completed (L1) |
| CRM-L-17 | Contacts | The main contact could not be changed, and a wrong contact could not be removed | No endpoint. New contacts are "main" by default | One main contact per customer. An admin can remove a contact that is not the main or only one and has no leads, calls, deals or open tasks | Completed (L1) |
| **Policies** | | | | | |
| CRM-L-18 | Policies | A wrong number, insurer, date, premium or sum insured could not be corrected | No edit endpoint. The policy window was read-only | Edit policy | Completed (L1) |
| CRM-L-19 | Policies | A policy could not be cancelled or marked lapsed | The list could filter by these statuses, but nothing could set them | Change status, with a reason | Completed (L1) |
| CRM-L-20 | Policies | Policies stayed active after the expiry date | The status was worked out once, when the policy was saved from a PDF, an import or the portal | Hourly job marks them expired | Completed (L1) |
| CRM-L-21 | Policies | A policy typed in by hand was active even if the expiry date had passed | Manual entry did not set a status | The hourly job corrects it. After an edit, the status follows the new expiry date | Completed (L1) |
| CRM-L-22 | Policies | A typed policy could expire before it started | Only the PDF check compared the two dates | Expiry must be after the start, when adding and when editing | Completed (L1) |
| CRM-L-23 | Policies | Adding a policy by hand left no audit entry | The create code did not write one | Every add and edit is audited | Completed (L1) |
| **Deals** | | | | | |
| CRM-L-24 | Deals | Product, type, expected close date and owner could not be changed | Only the stage had an endpoint | Edit deal | Completed (L1) |
| CRM-L-25 | Deals | A deal could be lost without saying why | There was no field for a reason | A reason is required to mark a deal lost | Completed (L1) |
| CRM-L-26 | Deals | Nobody could tell when a deal closed | There was no closing date | Closing date is saved, and cleared if the deal is reopened | Completed (L1) |
| CRM-L-27 | Deals | One wrong click in the stage list closed a deal | The list saved at once, without asking | Lost asks for the reason first | Completed (L1) |
| CRM-L-28 | Deals | Adding a deal left no audit entry | The create code did not write one | Every add and edit is audited | Completed (L1) |
| **Claims** | | | | | |
| CRM-L-29 | Claims | Amount, type, incident date, surveyor, handler and remarks could not be corrected | Only the status had an endpoint | Edit claim | Completed (L1) |
| CRM-L-30 | Claims | A claim the customer dropped had to be marked Rejected | There was no status for it | New status "Withdrawn", from any open status. Remarks are required | Completed (L1) |
| CRM-L-31 | Claims | A wrong document stayed on the claim | No delete for claim documents | An admin can remove a document while the claim is open | Completed (L1) |
| **Service requests and complaints** | | | | | |
| CRM-L-32 | Service requests | A request such as a name change or a policy copy could not be recorded | The table existed, but there was no endpoint and no screen. Only the demo data used it | Service Requests page: add, edit, assign, resolve, cancel | Completed (L1) |
| CRM-L-33 | Service requests | No owner, policy, description or closing date | The table was too small | New fields | Completed (L1) |
| CRM-L-34 | Complaints | A complaint could not be recorded | The table existed, but nothing used it | Complaints page: add, edit, assign, escalate, resolve, reject | Completed (L1) |
| CRM-L-35 | Complaints | No subject, priority, owner or policy | The table was too small | New fields. The due date is 14 days ahead unless changed | Completed (L1) |
| CRM-L-36 | Both | They would stay behind when an employee leaves | Handover did not know about them | Handover moves open requests and complaints too | Completed (L1) |
| **Users** (`feat/team-access-schedule`) | | | | | |
| CRM-L-37 | Users | A name could not be corrected on screen, and a sign-in email not at all | The server accepts a new name but the screen has no field. The server ignores email | Owner: `feat/team-access-schedule` | Completed (L1) |
| CRM-L-38 | Users | One click deactivated a person, with their work left behind | The button saved at once. Handover exists on the server but had no screen | Owner: `feat/team-access-schedule` | Completed (L1) |
| CRM-L-39 | Users | Password reset and "sign out everywhere" could not be used | On the server, no screen | Owner: `feat/team-access-schedule` | Completed (L1) |
| CRM-L-40 | Roles | What each role sees and may do could not be changed on screen | On the server, no screen. Several screens still check for "manager" instead of the permission | Owner: `feat/team-access-schedule` | Completed (L1) |
| CRM-L-41 | Tasks | A task could not be edited, moved or cancelled on screen | On the server, no screen. The menu entry opened a page that did not exist | Owner: `feat/team-access-schedule` | Completed (L1) |
| CRM-L-42 | Schedule | No calendar, leave or cover on screen | On the server, no screen. The menu entry opened a page that did not exist | Owner: `feat/team-access-schedule` | Completed (L1) |
| CRM-L-43 | Notifications | New notices could not be read | On the server, no bell on screen | Owner: `feat/team-access-schedule` | Completed (L1) |
| **Shared UX** | | | | | |
| CRM-L-44 | Shared | Forms loaded every customer into one long list, and only the first 500 | One shared list was used for deals, policies and claims | Search by name or mobile and choose from up to 20 | Completed (L1) |
| CRM-L-45 | Shared | No standard "are you sure?" step | There was no shared confirm window | One confirm window that says what will happen and can ask for a reason | Completed (L1) |
| CRM-L-46 | Shared | When a list failed to load, it could look empty | The error was a short message that disappears | Clear loading, empty and error states in each list | Completed (L1) |
| CRM-L-47 | Shared | Most form labels were not tied to their fields, which makes forms harder with a screen reader | Labels were plain text next to the field | Labels tied to fields | Completed (L1) |
| CRM-L-48 | Shared | Staff could not report a problem or idea inside the CRM | No such page | Suggestions page: send, vote, get a reply | Completed (L1) |
| CRM-L-49 | Client portal | A withdrawn claim would show to the client as "in review: Claim updated" | The portal's list of claim statuses does not have Withdrawn, so it uses its default (`crm_sync/service.py`) | Shown as closed with the note "Claim withdrawn". The label still says Rejected until the portal has its own word for it | Completed (L1) |
| **Reports** | | | | | |
| CRM-L-50 | Reports | The win rate was too low | Wrong numbers and duplicates were counted as lost | "Not a real lead" and "Duplicate" are left out | Completed (L1) |
| CRM-L-51 | Reports | Each person's lost count would include the two new closed statuses | The team table counts every closed lead that is not won as lost | Only Lost, Not interested and Do not call count as lost | Completed (L1) |
| CRM-L-52 | Reports | The value of open deals was too high | Deals of closed leads stayed open (CRM-L-07) | Closing a lead closes its deals | Completed (L1) |
| CRM-L-53 | Reports | Active policies and premium included policies past their expiry date | The report counts by status, and the status was not updated (CRM-L-20) | Hourly job marks them expired | Completed (L1) |
| CRM-L-54 | Reports | Archived and deleted leads must not count | Archive and bin are new | Reports use the shared filter (CRM-L-09) | Completed (L1) |
| CRM-L-55 | Audit trail | Changes to customers, requests and complaints cannot be picked in the filter | The filter has a fixed list of eight record types | Add the new types, plus action and date filters | Completed (L1) |
| **Imports and uploads** (requested 2026-12-23) | | | | | |
| CRM-L-56 | Import | Only sheets with a "Customer Name" column could be imported | Headers were matched against a fixed list | Any headers: known names first, then AI suggests for the rest, and the person checks the matches. AI sees headers and masked samples, never customer details. Columns without a field are kept as extra details | Completed (L1) |
| CRM-L-57 | Import | The lead source in a sheet (e.g. "Case Source") was only kept as a note | Source had no matching column | Source picker for the file, and a source column wins row by row | Completed (L1) |
| CRM-L-58 | Import | Importing the same sheet again could bring back archived won leads and count them twice | Archived leads were left out of the repeat check | Archived closed leads still block a repeat | Completed (L1) |
| CRM-L-59 | Policies | Policy PDFs could only be uploaded one at a time, in the CRM and the portal | One-file screens | Several at once, each with its own status: up to 25 in the CRM, up to 10 on the portal | Completed (L1) |
| CRM-L-60 | Policies | The filled-in policy form was a long list of boxes | No review screen | Filled policy card with a plain-words summary, edit in place and "Next to check", on the CRM and the portal | Completed (L1) |
| CRM-L-61 | Policies | A PDF whose policy number is on another customer could be linked to that customer's policy | The upload matched on policy number alone | Refused with a neutral message | Completed (L1) |
| **Access** | | | | | |
| CRM-L-62 | Access | An employee must never see a colleague's records; admins see everything | Rule set by the owner on 2026-12-23 | One rule for all endpoints. Tested as one employee against another's records (162 endpoints) | Completed (L1) |
| CRM-L-63 | Policies | Moving a policy could leave the old customer's copy open to them on the portal | The portal keeps its own copy | A policy of a portal customer cannot be moved | Completed (L1) |
| CRM-L-64 | Access | Adding a lead with a colleague's customer's number opened that customer | The number was reused without checking access | Refused with a neutral message (`feat/team-access-schedule`) | Completed (L1) |
| CRM-L-65 | Access | After a handover the old employee could still open the customer | Closed leads, past calls, uploads and created tasks still gave access | Only current work gives access | Completed (L1) |
| CRM-L-66 | Access | Two employees on one customer saw and could change each other's work | Access was decided for the whole customer | Each sees only their own work on it; the owner and managers see all | Completed (L1) |
| CRM-L-67 | Access | Some warnings named a colleague's customer, and leave dates were visible to all | Messages and the calendar did not check who was asking | Neutral messages, leave dates for managers and cover only | Completed (L1) |
| CRM-L-68 | Access | An employee could archive or restore a customer that belongs to a colleague | The first version of archiving let anyone who could see it do it | Only the owner, the people above them, or a role that may change every customer | Completed (L1) |
| CRM-L-69 | Access | Quotation requests stayed with an employee who left | Handover did not know about the quotation desk | Handover moves open quotations, both raised and assigned | Completed (L1) |
| CRM-L-70 | Access | The panel offered buttons that the server then refused | The panel guessed who may change a record | The server sends `canEdit`, `canArchive` and `shared`, and the screens follow them | Completed (L1) |
| **More on policies and imports** | | | | | |
| CRM-L-71 | Policies | A policy saved from the wrong PDF could not be taken back | There was only "correct the details" | "Wrong document" cancels the policy, frees its number and keeps the file | Completed (L1) |
| CRM-L-72 | Policies | A policy saved under the wrong customer could not be moved | The customer could not be changed | Edit policy can move it. Refused if it has claims, requests or complaints, or a portal customer is involved | Completed (L1) |
| CRM-L-73 | Policies | A PDF was stored before anyone had looked at what was read | Reading and saving were one step | Read first, check, then save. Once saved it is a policy, with no verification step | Completed (L1) |
| CRM-L-74 | Client portal | A client who renewed with the same policy number was told it was a duplicate | The number was the only check | A later term with the same number renews the policy, on the portal and in the CRM. The old term is kept | Completed (L1) |
| **Found by the independent review** (2026-12-23) | | | | | |
| CRM-L-75 | Quotations | Filtering the quotation list by employee showed a colleague's requests | The filter replaced the access rule | The filter only narrows what the person may see | Completed (L1) |
| CRM-L-76 | Leads | A lead moved to a colleague left its open deals and quotations behind | Only the lead and its tasks moved | Open deals, open quotations and their follow-up tasks move too. A deal already won stays with whoever won it | Completed (L1) |
| CRM-L-77 | Access | Giving out a lead of a customer nobody owns left the customer without an owner | Only customers of the old person moved | The person who gets the lead becomes the owner | Completed (L1) |
| CRM-L-78 | Client portal | A renewal on the portal could bring back a replaced or cancelled policy, or be missed after staff corrected the end date | The sync looked only at the dates | A replaced policy is left alone. A cancelled or lapsed one keeps that status. An end date that staff moved up to 30 days later is accepted | Completed (L1) |
| CRM-L-79 | Access | A former agent could still open closed leads, closed quotations and unanswered calls after the customer moved | Closed work stayed with the person who did it | They close with the customer. Calls the person made or answered stay in their history | Completed (L1) |
| CRM-L-80 | Quotations | Two clicks at once could file a sale twice | Steps did not wait for each other | Each step locks the request. The second gets `409 REQUEST_CHANGED` | Completed (L1) |
| CRM-L-81 | Import | The same sheet imported twice at once could add everything twice | Two imports did not see each other | Imports run one at a time. The second waits, then skips the repeats | Completed (L1) |
| CRM-L-82 | Access | A team lead could take over a customer owned outside the team | Only the new owner was checked | The present owner must be in the team too | Completed (L1) |
| CRM-L-83 | Quotations | A request could be raised on a colleague's lead, or on a lead of another customer | The lead was not checked | The lead must be yours, in use, and belong to that customer | Completed (L1) |
| CRM-L-84 | Quotations | Someone covering for a colleague on leave could not work on their quotations | Only the person who raised it was accepted | The cover can answer and record what the customer said. The request stays with the absent person | Completed (L1) |
| CRM-L-85 | Access | Saving a shared customer without a change showed who owns it | That answer skipped the access rule | The owner is hidden there too | Completed (L1) |
| CRM-L-86 | Customers | A customer with an open quotation could be archived | Quotations were not counted | Archiving is refused, and says so | Completed (L1) |
| CRM-L-87 | Customers | A new claim, request, complaint or quotation on an archived customer left the customer archived | Only leads and policies brought them back | Any new work brings the customer back | Completed (L1) |
| CRM-L-88 | Quotations | Merging a lead left its quotations behind, and a lead with a quotation could go to the bin | Merge and bin did not know about quotations | Merge moves them. The bin skips such a lead, with the reason | Completed (L1) |
| CRM-L-89 | Quotations | A policy filed from a quotation could count as expired on its last day | The day was taken in UTC | The last day counts in full, in India time | Completed (L1) |
| CRM-L-90 | Quotations | A colleague's policy could be linked as last year's policy | The policy was not checked | Only a policy you may see can be linked | Completed (L1) |
| CRM-L-91 | Quotations | Marking a sale's PDF as wrong left the new policy active and last year's replaced | "Wrong document" did not know about sales | The new policy is cancelled and last year's counts again | Completed (L1) |
| CRM-L-92 | Access | After a customer got a new owner, the old one kept the policies, and so the access | Only the customer moved | The old owner's policies on it move too, with their open tasks | Completed (L1) |
| CRM-L-93 | Quotations | Searching quotations by phone number crashed | A long number was read as a request number | Long numbers are looked up as a phone only | Completed (L1) |
| CRM-L-94 | Policies | Without AI, the customer's mobile was not read from the PDF | The text rules did not look for it | A number labelled "Mobile" is read | Completed (L1) |
| CRM-L-98 | Policies | `/dashboard/verify` and "check policy details" tasks were still around after the step was dropped | Only the menu link and the task creation had been removed | The page is deleted and old bookmarks open the upload page. The endpoint is now `POST /documents/:id/corrections` (`/verify` still answers for old screens). Open old tasks close by themselves within the hour | Completed (L1) |
| **Asked for by the team, 2026-12-24** | | | | | |
| CRM-L-99 | Opportunities, Client Requests | Old entries could not be cleared | There was no delete | Admins delete one or several, and restore them from "Deleted". Nothing is erased. Leads, policies and quotations stay. A deleted renewal deal is not raised again by the reminders. A deleted client request stays visible to the client on the portal, and a new message from them comes in as new work. The Opportunities & Quotes screen was removed later the same day (panel `b1ee380`), so deals can now be deleted or restored only through the API | Completed (L1) |
| CRM-L-100 | Quotations | Every insurer was offered for every category | There was no list per category | Settings → Quotation desk → "Empanelled companies by category". Once a category has a list, only those companies can be asked. Without a list all are offered. **The lists still have to be entered** | Completed (L1), data pending |
| CRM-L-101 | Leads | The sources were fixed in the code, without fresh lead, renewal or management reference | The list was a constant in the panel | Settings → Lead sources: add, rename, switch off. Leads show their source and can be filtered by it | Completed (L1) |
| CRM-L-102 | Import | Rows did not always go to the agent named in the sheet | Few column names were known, only first names matched, and only when leads were shared automatically | More column names, and matching on full name, unique first name, initials or email. The check step shows who gets each row and which names match nobody | Completed (L1) |
| CRM-L-103 | Quotations | A quotation could only be cancelled, not removed | There was no delete | Admins delete one or several and restore them from "Deleted". Hidden from the lists, dashboard, badge, reminders and the client's My Quotes. Open tasks close, and come back on restore. A policy already issued stays | Completed (L1) |
| CRM-L-104 | Menu | The sidebar was long | Every section was always open | Each section folds. The browser remembers it. A folded section shows its waiting count and the page you are on | Completed (L1) |
| CRM-L-105 | Quotations | The desk typed every figure of an insurer's quote | The file was only read after saving, and only if no premium was typed | "Add quote" fills in from the PDF or picture before saving | Completed (L1) |
| CRM-L-106 | Quotations | Only motor had an add-on list | The list was made for motor | Health, life, property, travel, personal accident and commercial have their own lists | Completed (L1) |
| CRM-L-107 | Whole CRM | Big forms opened in cramped popups | They were built as popups | They are pages with their own address; old links still work | Completed (L1) |
| CRM-L-108 | Quotations, Policies, Client portal | Add-ons and policy details were often read wrongly | An older OpenAI model, reading mostly the text | Claude Haiku reads the page as well as the text, OpenAI is the backup. [Results](../02-architecture/PORTAL_CRM_SYNC.md#ai-policy-reading) | Completed (L1); few real documents tried |
| **Still open** | | | | | |
| CRM-L-95 | Policies | Finding a customer by vehicle number reads whole tables, so it gets slower as they grow | The number is inside the JSON details, without an index | Store the registration number in its own indexed column (from the review, not fixed) | Open |
| CRM-L-96 | Client portal | After a client uploads a renewal, an open renewal deal stays at its first stage (`QUALIFICATION`) | The sync closes the renewal task but not the deal | To be decided. Until then, close the deal by hand | Open |
| CRM-L-97 | Client portal | Two renewals of one policy between two syncs leave only the latest in the CRM history | The CRM keeps the term it had, not the one in between | To be decided. The portal keeps every term | Open |

Never reuse a number. New issues start at CRM-L-109.
