# ADR-004 — Records can be corrected and retired, and nothing important is lost

- Status: Accepted (2026-12-23). Build: In Progress, not live. See the [tracker](../04-tracking/CRM_LIFECYCLE_TRACKER.md)
- Scope: `Qura-crm-server`, `Qura-crrm-panel`, `qura-client-server`, `Qura-client-panel` (one combined build, not committed yet)

## Context

The CRM was built to add records and move them forward. It had almost no way back:

- **No correcting.** A wrong name, mobile, premium or expiry date could not be edited. There was no edit endpoint for
  leads, customers, contacts, policies or deals, and claims could only change status.
- **No retiring.** Nothing could be archived or deleted, so test entries and wrong numbers stayed in the daily lists.
- **Status did two jobs.** The only way to clear a bad lead was to mark it Lost ("Wrong number / invalid lead"). That
  counted as a lost sale and lowered the win rate.
- **Linked records drifted.** Closing a lead left its deals open. A policy stayed active after its expiry date.
- **Changes were only partly recorded.** Adding a customer, a policy or a deal left no audit entry.

An insurance team also has to show later what happened, so simply adding a Delete button everywhere is not an answer.

## Decision

| Rule | Why |
|---|---|
| **Archive is separate from status.** Archiving hides a record from daily lists and keeps its status | "Where is this sale?" and "do I want to see it every day?" are different questions. Restoring brings the record back with the same status |
| **Agents archive, only admins delete** | Archiving is safe and can be undone, so an agent may do it for their own leads and customers. Deleting cannot be undone once the bin is emptied |
| **Deleted leads wait 30 days in a bin.** Only admins see the bin and can restore from it | Time to notice a mistake |
| **A lead with calls, documents, deals or quotations is archived, never deleted** | Those are business history. Only empty leads can go to the bin |
| **Customers are never deleted.** They can be archived when nothing is still running for them | Policies, claims and complaints must stay traceable to a person |
| **"Not a real lead" and "Duplicate" are not lost sales** | They were never a chance to sell, so they stay out of the lost count and win rate |
| **Every edit is audited**, with the old and new value of each changed field | We can always answer who changed what, and when |
| **Closing a lead closes its deals.** A won lead closes them as won, any other as lost with a reason | The pipeline must not count deals nobody is working on. Reopening the lead does not reopen the deals |
| **Removing a contact or a claim document is for admins** | Neither can be brought back |
| **Policies expire by themselves.** An hourly job marks active policies past their expiry date as expired | Nobody should have to remember to do it |

### Who sees what

| Rule | Why |
|---|---|
| **Admins see everything. A colleague never sees another's customers** | The owner's rule, 2026-12-23. Customers are the agent's own work |
| **On a shared customer, each person sees only their own records.** The customer's owner and the people above see all | Two agents may sell to one person without reading each other's work |
| **Only current work opens a customer.** When the customer moves to a colleague, closed leads, closed quotations and unanswered calls close too. Calls the person made or answered stay in their history | Otherwise every past contact would keep access for ever |
| **Handover and reassigning close the old person's access** | The work has moved, so the reason to see it has gone |
| **Work moves together.** A lead takes its open deals and quotations. A customer takes the old owner's policies | A piece left behind would keep the customer open to the old person |
| **A customer nobody owns goes to whoever gets the lead** | Someone must own the customer |
| **A team lead moves customers only within the team** | Otherwise a team lead could take another team's customer |
| **Duplicate warnings name nobody** when you may not see the customer | A warning must not reveal whose customer it is |
| **The server decides and tells the screen** (`canEdit`, `canArchive`, `shared`) | One rule in one place. Hiding a button is only a convenience |

### Uploads and imports

| Rule | Why |
|---|---|
| **An uploaded policy is a policy as soon as it is saved.** Nothing waits for verification | A waiting list only delayed work. Any detail can be corrected later |
| **Reading stores nothing.** The person checks the filled policy, then saves | A wrong reading or a wrong customer is caught before it is on file |
| **A wrong document cancels its policy; the file stays** | The number is free for the right PDF, and there is still proof of what was uploaded |
| **A sheet may have any column names.** Known names first, then AI, and a person checks the matches | Partners all send different sheets |
| **AI never sees customer data from a sheet.** It gets the column names and masked samples only | The shape of a value is enough to recognise a column |
| **The same policy number with a later term is a renewal**, on the same policy, with the old term kept | Many insurers keep the number when a policy is renewed |
| **A renewal never revives a replaced or cancelled policy** | Staff ended it for a reason |
| **Two people cannot take the same step at once.** Quotation steps are locked and imports run one at a time | A double click must not file a sale or a sheet twice |

## Consequences

- Every list, count and lookup of leads must leave out archived and deleted leads. One shared filter does this
  (`LIVE_LEAD` in `leadTracking.ts`); new code must use it.
- An archived lead is read-only until it is restored.
- A lead removed from the bin after 30 days is gone. Only a [backup](../03-infra/BACKUPS.md) has it.
- Win rates may change, because bad leads marked with the new statuses no longer count as lost. Old leads marked Lost for
  "wrong number" stay Lost unless someone changes them.
- Changes to policies and claims of a portal client reach the client's portal through the
  [sync](../02-architecture/PORTAL_CRM_SYNC.md). Deploy the portal server before anyone uses the claim status Withdrawn (CRM-L-49).
- A person who finds a number taken by a colleague's customer has to ask a manager. The CRM will not say more.
- Archived customers come back by themselves when new work arrives for them.
- Policies, claims and deals have no archive or delete. They are ended with a status: cancelled, withdrawn, lost.

## Not chosen

- **Delete for everyone.** Too easy to lose history by accident.
- **"Archived" as one more status.** The real status would be lost, and reports with it.
- **Hide shared customers from everyone but the owner.** The second agent could not do their own work.
- **Send whole rows to the AI.** Better guesses, but customer data would leave the CRM.
- **Never delete anything.** Test entries and typing mistakes would stay for ever.
