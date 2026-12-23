# CRM record lifecycle tracker

Every problem found with correcting, closing, archiving and deleting records in the CRM, with importing and uploading, and
with who sees what. It also says what is being done about each one.
Why it works this way: [ADR-004](../06-decisions/ADR-004-record-lifecycle.md).
How staff use it: [Fix or remove a record](../08-runbooks/CRM_FIX_OR_REMOVE_A_RECORD.md).

Last verified: 2026-12-23. The problems were found by reading the original code (server `41288c0`, panel `9648ce1`), not by
running it. Status words are in [STATUS_RULES](../00-overview/STATUS_RULES.md).

## Where it stands

**Nothing here is live, except CRM-L-37 to CRM-L-43.** The fixes are written and combined with the team and quotation desk work
in one build. Every row stays In Progress until the browser check is finished.

| Check (automatic, on the combined build, 2026-12-23) | Result |
|---|---|
| CRM server, main flows (`scripts/e2e.ts`) | 93 of 93 |
| CRM server, record lifecycle (`scripts/e2e-lifecycle.ts`) | 292 of 292 |
| CRM server, who sees what (`scripts/e2e-isolation.ts`) | 1037 checks over 162 endpoints, 0 failures |
| CRM server, portal sync (`scripts/e2e-portal-sync.ts`, new) | 67 of 67 |
| CRM server, what the review found (`scripts/e2e-review.ts`, new) | 82 of 82 |
| CRM server, team (`scripts/e2e-team.ts`) | 182 of 182 |
| CRM server, telephony | 63 of 63 |
| Portal server (`pytest`) | 275 passed |
| Portal panel (`vitest`) | 73 passed |
| CRM panel | Type check and build pass |

**Not done yet:**

- The browser check of the CRM screens is still running.
- The real AI model has never been tried with this build, for matching columns or for reading policies.
- Nothing is committed or deployed. The owner has not approved either yet.

**Independent review:** it found 18 problems. 17 are fixed in the server. The open one is CRM-L-95. Some problems took more than one
row below.

| Work | Where | Rows |
|---|---|---|
| Record lifecycle, import, upload, access | The combined build, not committed | All rows, except those below |
| Users, roles, tasks and schedule | `feat/team-access-schedule`, live since 2026-12-23. Its own status is in the [calling and team tracker](CALLING_AND_TEAM_TRACKER.md) | CRM-L-37 to CRM-L-43 |

## Issues

| ID | Area | What was wrong | Why it happened | The fix | Status |
|---|---|---|---|---|---|
| **Leads** | | | | | |
| CRM-L-01 | Leads | A wrong name, mobile, email, product or source could not be corrected | No edit endpoint and no form. Only status, notes, follow-up and owner could change | Edit lead. The name, mobile and email are saved on the contact | In Progress |
| CRM-L-02 | Leads | Old or useless leads could not be put away | A lead had no archive field | Archive with a reason, and restore. The status is kept | In Progress |
| CRM-L-03 | Leads | Test entries and mistakes could not be deleted | No delete endpoint | Admins delete to a 30-day bin | In Progress |
| CRM-L-04 | Leads | A plain delete would have lost calls, documents and deals | They point to the lead | Leads with any of these are skipped, with the reason shown. Archive them | In Progress |
| CRM-L-05 | Leads | A wrong number had to be marked Lost | "Wrong number / invalid lead" was a loss reason, not a status | New status "Not a real lead", closed but not lost | In Progress |
| CRM-L-06 | Leads | The same enquiry twice could not be joined | Duplicates were only stopped when adding a lead, and that check can be skipped | Merge. Calls, documents, deals, open tasks and history move to the lead you keep. The other becomes "Duplicate" and is archived | In Progress |
| CRM-L-07 | Leads | Closing a lead left its deals open | The status change cancelled tasks but did not touch deals | Won closes them as won. Any other closed status closes them as lost, with the reason and date | In Progress |
| CRM-L-08 | Leads | Agents could not select several leads | The tick boxes were shown to managers only, for reassigning | Archive and restore work on several leads. Reassigning still needs permission | In Progress |
| CRM-L-09 | Leads | Leads put away could come back through search, counts, tasks or a repeat enquiry | About twenty places read leads, each with its own filter | One shared filter for leads in use | In Progress |
| **Customers and contacts** | | | | | |
| CRM-L-10 | Customers | Name, legal name, GSTIN, type and owner could not be corrected | The API document listed an edit endpoint, but it was never built | Edit customer. Changing the owner needs permission to assign | In Progress |
| CRM-L-11 | Customers | An old customer could not be put away | No archive field | Archive with a reason, and restore, by its owner or someone above them. Refused while there are live leads, open deals, active policies, open claims, requests or complaints. New work brings an archived customer back | In Progress |
| CRM-L-12 | Customers | Only the first 500 customers were listed, with no sign that there were more | Fixed limit and no pages | Pages with a total | In Progress |
| CRM-L-13 | Customers | Adding a customer left no audit entry | The create code did not write one | Every add, edit, archive and restore is audited | In Progress |
| CRM-L-14 | Customers | The customer page did not show service requests or complaints | The page never read those two tables | Both are listed on the customer page | In Progress |
| CRM-L-15 | Contacts | A second person could not be added to a customer | A contact was only made together with a customer or a lead | Add contact | In Progress |
| CRM-L-16 | Contacts | A wrong mobile or email could not be corrected | No edit endpoint | Edit contact. A number that belongs to someone else is refused. The customer is named only if you may see them | In Progress |
| CRM-L-17 | Contacts | The main contact could not be changed, and a wrong contact could not be removed | No endpoint. New contacts are "main" by default | One main contact per customer. An admin can remove a contact that is not the main or only one and has no leads, calls, deals or open tasks | In Progress |
| **Policies** | | | | | |
| CRM-L-18 | Policies | A wrong number, insurer, date, premium or sum insured could not be corrected | No edit endpoint. The policy window was read-only | Edit policy | In Progress |
| CRM-L-19 | Policies | A policy could not be cancelled or marked lapsed | The list could filter by these statuses, but nothing could set them | Change status, with a reason | In Progress |
| CRM-L-20 | Policies | Policies stayed active after the expiry date | The status was worked out once, when the policy was saved from a PDF, an import or the portal | Hourly job marks them expired | In Progress |
| CRM-L-21 | Policies | A policy typed in by hand was active even if the expiry date had passed | Manual entry did not set a status | The hourly job corrects it. After an edit, the status follows the new expiry date | In Progress |
| CRM-L-22 | Policies | A typed policy could expire before it started | Only the PDF check compared the two dates | Expiry must be after the start, when adding and when editing | In Progress |
| CRM-L-23 | Policies | Adding a policy by hand left no audit entry | The create code did not write one | Every add and edit is audited | In Progress |
| **Deals** | | | | | |
| CRM-L-24 | Deals | Product, type, expected close date and owner could not be changed | Only the stage had an endpoint | Edit deal | In Progress |
| CRM-L-25 | Deals | A deal could be lost without saying why | There was no field for a reason | A reason is required to mark a deal lost | In Progress |
| CRM-L-26 | Deals | Nobody could tell when a deal closed | There was no closing date | Closing date is saved, and cleared if the deal is reopened | In Progress |
| CRM-L-27 | Deals | One wrong click in the stage list closed a deal | The list saved at once, without asking | Lost asks for the reason first | In Progress |
| CRM-L-28 | Deals | Adding a deal left no audit entry | The create code did not write one | Every add and edit is audited | In Progress |
| **Claims** | | | | | |
| CRM-L-29 | Claims | Amount, type, incident date, surveyor, handler and remarks could not be corrected | Only the status had an endpoint | Edit claim | In Progress |
| CRM-L-30 | Claims | A claim the customer dropped had to be marked Rejected | There was no status for it | New status "Withdrawn", from any open status. Remarks are required | In Progress |
| CRM-L-31 | Claims | A wrong document stayed on the claim | No delete for claim documents | An admin can remove a document while the claim is open | In Progress |
| **Service requests and complaints** | | | | | |
| CRM-L-32 | Service requests | A request such as a name change or a policy copy could not be recorded | The table existed, but there was no endpoint and no screen. Only the demo data used it | Service Requests page: add, edit, assign, resolve, cancel | In Progress |
| CRM-L-33 | Service requests | No owner, policy, description or closing date | The table was too small | New fields | In Progress |
| CRM-L-34 | Complaints | A complaint could not be recorded | The table existed, but nothing used it | Complaints page: add, edit, assign, escalate, resolve, reject | In Progress |
| CRM-L-35 | Complaints | No subject, priority, owner or policy | The table was too small | New fields. The due date is 14 days ahead unless changed | In Progress |
| CRM-L-36 | Both | They would stay behind when an employee leaves | Handover did not know about them | Handover moves open requests and complaints too | In Progress |
| **Users** (`feat/team-access-schedule`) | | | | | |
| CRM-L-37 | Users | A name could not be corrected on screen, and a sign-in email not at all | The server accepts a new name but the screen has no field. The server ignores email | Owner: `feat/team-access-schedule` | In Progress |
| CRM-L-38 | Users | One click deactivated a person, with their work left behind | The button saved at once. Handover exists on the server but had no screen | Owner: `feat/team-access-schedule` | In Progress |
| CRM-L-39 | Users | Password reset and "sign out everywhere" could not be used | On the server, no screen | Owner: `feat/team-access-schedule` | In Progress |
| CRM-L-40 | Roles | What each role sees and may do could not be changed on screen | On the server, no screen. Several screens still check for "manager" instead of the permission | Owner: `feat/team-access-schedule` | In Progress |
| CRM-L-41 | Tasks | A task could not be edited, moved or cancelled on screen | On the server, no screen. The menu entry opened a page that did not exist | Owner: `feat/team-access-schedule` | In Progress |
| CRM-L-42 | Schedule | No calendar, leave or cover on screen | On the server, no screen. The menu entry opened a page that did not exist | Owner: `feat/team-access-schedule` | In Progress |
| CRM-L-43 | Notifications | New notices could not be read | On the server, no bell on screen | Owner: `feat/team-access-schedule` | In Progress |
| **Shared UX** | | | | | |
| CRM-L-44 | Shared | Forms loaded every customer into one long list, and only the first 500 | One shared list was used for deals, policies and claims | Search by name or mobile and choose from up to 20 | In Progress |
| CRM-L-45 | Shared | No standard "are you sure?" step | There was no shared confirm window | One confirm window that says what will happen and can ask for a reason | In Progress |
| CRM-L-46 | Shared | When a list failed to load, it could look empty | The error was a short message that disappears | Clear loading, empty and error states in each list | In Progress |
| CRM-L-47 | Shared | Most form labels were not tied to their fields, which makes forms harder with a screen reader | Labels were plain text next to the field | Labels tied to fields | In Progress |
| CRM-L-48 | Shared | Staff could not report a problem or idea inside the CRM | No such page | Suggestions page: send, vote, get a reply | In Progress |
| CRM-L-49 | Client portal | A withdrawn claim would show to the client as "in review: Claim updated" | The portal's list of claim statuses does not have Withdrawn, so it uses its default (`crm_sync/service.py`) | Shown as closed with the note "Claim withdrawn". The label still says Rejected until the portal has its own word for it | In Progress |
| **Reports** | | | | | |
| CRM-L-50 | Reports | The win rate was too low | Wrong numbers and duplicates were counted as lost | "Not a real lead" and "Duplicate" are left out | In Progress |
| CRM-L-51 | Reports | Each person's lost count would include the two new closed statuses | The team table counts every closed lead that is not won as lost | Only Lost, Not interested and Do not call count as lost | In Progress |
| CRM-L-52 | Reports | The value of open deals was too high | Deals of closed leads stayed open (CRM-L-07) | Closing a lead closes its deals | In Progress |
| CRM-L-53 | Reports | Active policies and premium included policies past their expiry date | The report counts by status, and the status was not updated (CRM-L-20) | Hourly job marks them expired | In Progress |
| CRM-L-54 | Reports | Archived and deleted leads must not count | Archive and bin are new | Reports use the shared filter (CRM-L-09) | In Progress |
| CRM-L-55 | Audit trail | Changes to customers, requests and complaints cannot be picked in the filter | The filter has a fixed list of eight record types | Add the new types, plus action and date filters | In Progress |
| **Imports and uploads** (requested 2026-12-23) | | | | | |
| CRM-L-56 | Import | Only sheets with a "Customer Name" column could be imported | Headers were matched against a fixed list | Any headers: known names first, then AI suggests for the rest, and the person checks the matches. AI sees headers and masked samples, never customer details. Columns without a field are kept as extra details | In Progress |
| CRM-L-57 | Import | The lead source in a sheet (e.g. "Case Source") was only kept as a note | Source had no matching column | Source picker for the file, and a source column wins row by row | In Progress |
| CRM-L-58 | Import | Importing the same sheet again could bring back archived won leads and count them twice | Archived leads were left out of the repeat check | Archived closed leads still block a repeat | In Progress |
| CRM-L-59 | Policies | Policy PDFs could only be uploaded one at a time, in the CRM and the portal | One-file screens | Several at once, each with its own status: up to 25 in the CRM, up to 10 on the portal | In Progress |
| CRM-L-60 | Policies | The filled-in policy form was a long list of boxes | No review screen | Filled policy card with a plain-words summary, edit in place and "Next to check", on the CRM and the portal | In Progress |
| CRM-L-61 | Policies | A PDF whose policy number is on another customer could be linked to that customer's policy | The upload matched on policy number alone | Refused with a neutral message | In Progress |
| **Access** | | | | | |
| CRM-L-62 | Access | An employee must never see a colleague's records; admins see everything | Rule set by the owner on 2026-12-23 | One rule for all endpoints. Tested as one employee against another's records (162 endpoints) | In Progress |
| CRM-L-63 | Policies | Moving a policy could leave the old customer's copy open to them on the portal | The portal keeps its own copy | A policy of a portal customer cannot be moved | In Progress |
| CRM-L-64 | Access | Adding a lead with a colleague's customer's number opened that customer | The number was reused without checking access | Refused with a neutral message (`feat/team-access-schedule`) | In Progress |
| CRM-L-65 | Access | After a handover the old employee could still open the customer | Closed leads, past calls, uploads and created tasks still gave access | Only current work gives access | In Progress |
| CRM-L-66 | Access | Two employees on one customer saw and could change each other's work | Access was decided for the whole customer | Each sees only their own work on it; the owner and managers see all | In Progress |
| CRM-L-67 | Access | Some warnings named a colleague's customer, and leave dates were visible to all | Messages and the calendar did not check who was asking | Neutral messages, leave dates for managers and cover only | In Progress |
| CRM-L-68 | Access | An employee could archive or restore a customer that belongs to a colleague | The first version of archiving let anyone who could see it do it | Only the owner, the people above them, or a role that may change every customer | In Progress |
| CRM-L-69 | Access | Quotation requests stayed with an employee who left | Handover did not know about the quotation desk | Handover moves open quotations, both raised and assigned | In Progress |
| CRM-L-70 | Access | The panel offered buttons that the server then refused | The panel guessed who may change a record | The server sends `canEdit`, `canArchive` and `shared`, and the screens follow them | In Progress |
| **More on policies and imports** | | | | | |
| CRM-L-71 | Policies | A policy saved from the wrong PDF could not be taken back | There was only "correct the details" | "Wrong document" cancels the policy, frees its number and keeps the file | In Progress |
| CRM-L-72 | Policies | A policy saved under the wrong customer could not be moved | The customer could not be changed | Edit policy can move it. Refused if it has claims, requests or complaints, or a portal customer is involved | In Progress |
| CRM-L-73 | Policies | A PDF was stored before anyone had looked at what was read | Reading and saving were one step | Read first, check, then save. Once saved it is a policy, with no verification step | In Progress |
| CRM-L-74 | Client portal | A client who renewed with the same policy number was told it was a duplicate | The number was the only check | A later term with the same number renews the policy, on the portal and in the CRM. The old term is kept | In Progress |
| **Found by the independent review** (2026-12-23) | | | | | |
| CRM-L-75 | Quotations | Filtering the quotation list by employee showed a colleague's requests | The filter replaced the access rule | The filter only narrows what the person may see | In Progress |
| CRM-L-76 | Leads | A lead moved to a colleague left its open deals and quotations behind | Only the lead and its tasks moved | Open deals, open quotations and their follow-up tasks move too. A deal already won stays with whoever won it | In Progress |
| CRM-L-77 | Access | Giving out a lead of a customer nobody owns left the customer without an owner | Only customers of the old person moved | The person who gets the lead becomes the owner | In Progress |
| CRM-L-78 | Client portal | A renewal on the portal could bring back a replaced or cancelled policy, or be missed after staff corrected the end date | The sync looked only at the dates | A replaced policy is left alone. A cancelled or lapsed one keeps that status. An end date that staff moved up to 30 days later is accepted | In Progress |
| CRM-L-79 | Access | A former agent could still open closed leads, closed quotations and unanswered calls after the customer moved | Closed work stayed with the person who did it | They close with the customer. Calls the person made or answered stay in their history | In Progress |
| CRM-L-80 | Quotations | Two clicks at once could file a sale twice | Steps did not wait for each other | Each step locks the request. The second gets `409 REQUEST_CHANGED` | In Progress |
| CRM-L-81 | Import | The same sheet imported twice at once could add everything twice | Two imports did not see each other | Imports run one at a time. The second waits, then skips the repeats | In Progress |
| CRM-L-82 | Access | A team lead could take over a customer owned outside the team | Only the new owner was checked | The present owner must be in the team too | In Progress |
| CRM-L-83 | Quotations | A request could be raised on a colleague's lead, or on a lead of another customer | The lead was not checked | The lead must be yours, in use, and belong to that customer | In Progress |
| CRM-L-84 | Quotations | Someone covering for a colleague on leave could not work on their quotations | Only the person who raised it was accepted | The cover can answer and record what the customer said. The request stays with the absent person | In Progress |
| CRM-L-85 | Access | Saving a shared customer without a change showed who owns it | That answer skipped the access rule | The owner is hidden there too | In Progress |
| CRM-L-86 | Customers | A customer with an open quotation could be archived | Quotations were not counted | Archiving is refused, and says so | In Progress |
| CRM-L-87 | Customers | A new claim, request, complaint or quotation on an archived customer left the customer archived | Only leads and policies brought them back | Any new work brings the customer back | In Progress |
| CRM-L-88 | Quotations | Merging a lead left its quotations behind, and a lead with a quotation could go to the bin | Merge and bin did not know about quotations | Merge moves them. The bin skips such a lead, with the reason | In Progress |
| CRM-L-89 | Quotations | A policy filed from a quotation could count as expired on its last day | The day was taken in UTC | The last day counts in full, in India time | In Progress |
| CRM-L-90 | Quotations | A colleague's policy could be linked as last year's policy | The policy was not checked | Only a policy you may see can be linked | In Progress |
| CRM-L-91 | Quotations | Marking a sale's PDF as wrong left the new policy active and last year's replaced | "Wrong document" did not know about sales | The new policy is cancelled and last year's counts again | In Progress |
| CRM-L-92 | Access | After a customer got a new owner, the old one kept the policies, and so the access | Only the customer moved | The old owner's policies on it move too, with their open tasks | In Progress |
| CRM-L-93 | Quotations | Searching quotations by phone number crashed | A long number was read as a request number | Long numbers are looked up as a phone only | In Progress |
| CRM-L-94 | Policies | Without AI, the customer's mobile was not read from the PDF | The text rules did not look for it | A number labelled "Mobile" is read | In Progress |
| **Still open** | | | | | |
| CRM-L-95 | Policies | Finding a customer by vehicle number reads whole tables, so it gets slower as they grow | The number is inside the JSON details, without an index | Store the registration number in its own indexed column (from the review, not fixed) | Open |
| CRM-L-96 | Client portal | After a client uploads a renewal, an open renewal deal stays at its first stage (`QUALIFICATION`) | The sync closes the renewal task but not the deal | To be decided. Until then, close the deal by hand | Open |
| CRM-L-97 | Client portal | Two renewals of one policy between two syncs leave only the latest in the CRM history | The CRM keeps the term it had, not the one in between | To be decided. The portal keeps every term | Open |

Never reuse a number. New issues start at CRM-L-98.
