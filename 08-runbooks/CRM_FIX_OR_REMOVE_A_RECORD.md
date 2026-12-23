# Fix or remove a record in the CRM

For everyone who uses the CRM. No technical knowledge needed.

> **Live since 23 December 2026.** Current status: [tracker](../04-tracking/CRM_LIFECYCLE_TRACKER.md). Why it works this way:
> [ADR-004](../06-decisions/ADR-004-record-lifecycle.md).

## Which one do I need?

| What happened | Do this |
|---|---|
| A name, number, date or amount is wrong | [Edit it](#fix-a-wrong-name-or-number). Do not add a new record |
| It is a wrong number or not a real enquiry | Set the lead's status to **Not a real lead** |
| The same enquiry is there twice | [Merge the two leads](#merge-duplicate-leads) |
| The customer chose someone else | Set the lead's status to **Lost**, with the reason |
| It is old and in the way | [Archive it](#archive-and-restore) |
| It is a test entry or a mistake with nothing in it | Ask an administrator to [delete it](#delete-a-lead-administrators) |
| An old client request or quotation is in the way | Ask an administrator to [delete it](#delete-client-requests-or-quotations-administrators) |
| A policy ended early | [Cancel the policy](#cancel-a-policy) |
| The customer dropped a claim | [Withdraw the claim](#withdraw-a-claim) |
| I have a list of leads in Excel | [Import the sheet](#import-a-sheet) |
| I have policy PDFs | [Upload them](#upload-policy-pdfs) |
| I uploaded the wrong PDF | [Take it out of use](#uploaded-the-wrong-pdf) |
| I cannot see a customer | [What you can see](#what-you-can-see) |

Everything you change is recorded with your name, the time, and the old and new value.

## Who can do what

| Action | You, for your own work | Administrators only |
|---|---|---|
| Edit, archive, restore from the archive | Yes. A customer: only if they are yours. Your manager can do it too | |
| Merge leads | Yes, for the same person or mobile number. Others need permission to assign leads | |
| Delete a lead, see the bin, restore from the bin | | Yes |
| Delete or restore client requests and quotations | | Yes |
| Remove a contact or a claim document | | Yes |
| Delete a customer | Nobody. Archive instead | |

## What you can see

- **Administrators see everything.** Managers normally do too. Team leads see their team.
- **You see your own customers and your own work.** You never see a colleague's customers, and they never see yours.
- **Sometimes two employees work with one customer.** Then each sees only their own leads, policies and claims there. The
  customer's owner and the managers see it all.
- **When your work moves to a colleague, the customer goes with it.** You no longer see them.
- **When you close a lead, it stays in your list** while the customer is yours. If the customer moves to a colleague, your closed
  leads and quotations go with them. Calls you made or answered stay in your history.
- **If you cover for someone on leave,** you can work on their quotations too.
- **"This customer already belongs to another employee"** means just that. The CRM does not say who. Ask your manager.

## Fix a wrong name or number

**On a lead**

1. Open **Leads** and open the lead.
2. Choose **Edit**.
3. Correct the name, mobile, email, product or source. Save.

The name, mobile and email belong to the person, so they change on all of that person's leads.

**On a customer or contact**

1. Open **Customers** and choose the customer.
2. To change the customer's name, GSTIN or type, edit the customer. To change a person's mobile or email, edit the contact.
3. Save.

**If the CRM says the number belongs to someone else,** stop. The person is already in the CRM. If it shows you
the customer, open them and work there. If it shows no name, they belong to a colleague: ask your manager. Do not add an extra
digit to get past the message.

**On a policy, deal or claim:** open it, choose **Edit**, correct it and save. A policy must expire after it starts.

**A policy is under the wrong customer:** edit it and choose the right customer. If the CRM refuses, the message says why. Ask an
administrator.

If the customer uses the client portal, they see corrected policy details there too.

## Archive and restore

Archiving takes a record out of the daily lists. Nothing is lost.

**Archive a lead**

1. Open the lead, or tick several in the list.
2. Choose **Archive** and say why. Confirm.

Its open tasks are cancelled and its next follow-up is cleared. The status stays the same. You cannot change an archived lead
until you restore it.

**Archive a customer**

Open the customer, choose **Archive** and say why. The CRM refuses while the customer still has leads in use, open deals,
active policies, open claims, requests, complaints or quotations, and tells you how many. Finish those first. If new work arrives for an
archived customer, the CRM brings them back by itself.

**Restore**

1. In **Leads** or **Customers**, switch the list to **Archived**.
2. Open the record and choose **Restore**.
3. For a lead, set a new follow-up. The old tasks do not come back.

## Delete a lead (administrators)

Use this only for test entries and mistakes.

1. Tick the leads and choose **Delete**. Confirm.
2. Read the result. Leads with calls, documents, deals or quotations are skipped. Archive those instead.

Deleted leads stay in the bin for 30 days. To bring one back, switch the list to **Bin** and choose **Restore**. After 30 days
it is removed for good.

## Merge duplicate leads

1. Decide which lead to keep. Usually it is the one with more history.
2. Open the **other** one, the duplicate.
3. Choose **Merge** and pick the lead to keep. Check the names. There is no undo.

Calls, documents, deals, quotations, open tasks and history move to the lead you keep. The duplicate is marked **Duplicate** and archived.
It does not count as a lost sale.

Two **customers** cannot be merged. Tell an administrator.

## Close a lead

Change the status and give the reason. Its open deals close too: as won if the lead is **Won**, otherwise as lost.
If a lead is reopened later, its closed deal stays closed. There is no screen to reopen it since 2026-12-24.

## Delete client requests or quotations (administrators)

1. Open **Client Requests** or **Quotations**. For old ones choose **Done** or **Closed**.
2. Tick the ones to remove, or **Select all**. Choose **Delete** and confirm.
3. A mistake? Open **Deleted**, tick them and choose **Restore**.

Answer an open client request before deleting it. The client still sees it on the portal and is waiting.
A deleted quotation is different: the client no longer sees it. A policy already issued from it stays.

## Lead sources and empanelled companies (administrators)

- **Settings → Lead sources:** add a source, rename one, or switch one off.
- **Settings → Quotation desk → Empanelled companies by category:** choose a category, tick its companies, and save at the
  bottom. A category with nothing ticked offers every company.

## Cancel a policy

1. Open **Policies** and open the policy.
2. Choose **Change status**, then **Cancelled**. Use **Lapsed** if it ended because the premium was not paid.
3. Give the reason and save.

This changes our record only. Tell the insurer separately. You never need to mark a policy as expired: the CRM does it within
about an hour of the expiry date passing. If a policy shows as expired by mistake, correct its expiry date.

## Withdraw a claim

Use this when the **customer** drops the claim. If the insurer refused it, use **Rejected**.

1. Open **Claims** and find the claim.
2. Change the status to **Withdrawn**.
3. Write why in the remarks and save.

A closed claim can only be reopened by someone with that permission, usually a manager.

> **Portal customers:** the portal shows the claim as Rejected, with the note "Claim withdrawn". Tell the customer, so they are not
> surprised.

## Import a sheet

Any Excel (.xlsx) or CSV file works, whatever its columns are called. Up to 5,000 rows a sheet.

1. Open **Leads** and choose **Import leads**. Pick the file, then the sheet.
2. Say what is in it: **Leads** (people to call) or **Sold policies** (closed business).
3. Check how each column was matched. Look closely at the ones marked **Matched by AI**. Change any that are wrong. A column the
   CRM has no field for is kept as an extra detail, so nothing is lost.
4. Choose the **lead source**. If the sheet has its own source column, that is used first and your choice fills the gaps.
5. Look at the rows. **Will be skipped** shows which ones, and why. Every row needs a name and a mobile number.
6. Import, and read the result.

The AI sees only the column names and the shape of the values, never your customers' details.

## Upload policy PDFs

An upload is a policy as soon as you save it. Nobody has to verify it afterwards.

1. In the menu, open **Upload a Policy**. Drop up to 25 PDFs, 15 MB each.
2. Each one is read and shown as a filled policy, next to the PDF. Nothing is saved yet.
3. Choose **Next to check** to go through what is missing or uncertain. Click any value to correct it.
4. Check **whose policy it is**. Confirm the customer the CRM found, search for one, or add a new one.
5. Choose **Save policy**. With several files, **Save all ready** saves those you have opened that have nothing left to check.

- Files you have not saved are lost when you leave the page.
- If the customer already has a policy with this number, the PDF is added to it and the details on file stay.
- A scan can be misread. Compare the numbers with the page.
- To correct one later, open it under **Recent uploads**.

### Uploaded the wrong PDF

1. Open it under **Recent uploads** and choose **Wrong document?**
2. Say what is wrong and confirm.

The policy from that PDF is cancelled and leaves Renewals. The file is kept. You can upload the right PDF straight away. If the
client uploaded it on the portal, call them: the portal does not tell them. If the policy already has a claim, request or
complaint, the CRM refuses.

### The client renewed and the number is the same

If the client uploads the new policy on the portal, the CRM puts the new dates on the same policy and keeps the old ones. You do not
need to add it again. If they send it to you, mark the renewal as **Renewed** and enter the same number with the new dates.

## Raise a complaint

1. Open **Complaints** and add a new one.
2. Find the customer by name or mobile.
3. Choose what it is about, such as a claim, a refund, a delay or staff behaviour.
4. Write a short subject and what the customer said, in their words.
5. Choose the policy if there is one, and who will handle it. The due date is 14 days ahead unless you change it.
6. Save. When it is settled, set it to **Resolved** and write what was done.

If it is serious or late, set it to **Escalated** and speak to your manager.

For a request that is not a complaint, such as a name change, an address change or a policy copy, use **Service Requests**.
It works the same way.

## Send a suggestion

For an idea or a problem with the CRM itself.

1. Open **Suggestions**. Look first: if someone has already said it, vote for it.
2. Otherwise add yours. Choose idea or problem, and give it a short title.
3. Say what you were doing and what would help. Mention the page.
4. You get a notice when an administrator replies.

You can change or remove your suggestion while it is still new. Do not write customer names, phone numbers, policy numbers or
passwords.

## If something looks wrong

| Problem | Check |
|---|---|
| A lead has disappeared | Switch the list to **Archived**, then ask an administrator to look in the bin |
| I cannot change a lead | It may be archived. Restore it first |
| I cannot archive a customer | The message says what is still open |
| A lead was not deleted | It has calls, documents, deals or quotations. Archive it |
| "Someone just updated this request" | A colleague, or a double click, changed the quotation first. Reload the page and look before you try again |
| A customer has disappeared | They may be archived, or now belong to a colleague. Ask your manager |
| I cannot remove a contact | Only administrators can, and not the main or only contact, or one with leads, calls, deals or open tasks |
| I cannot remove a claim document | Only administrators can, and only while the claim is open |
| A PDF cannot be read | It may be locked with a password or damaged. Ask for a new copy |
