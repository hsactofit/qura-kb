# Quotation Desk: how to use it

A simple guide for employees, the back office and managers. Technical details are in
[02-architecture/crm/QUOTATION_DESK.md](../02-architecture/crm/QUOTATION_DESK.md).

Status: built and tested, **not yet live** (2026-12-23). Screens and button names below are taken from the code.

Last verified against code: 2026-12-23

---

## The idea in one minute

1. The **employee** asks for a quotation in the CRM (not on WhatsApp).
2. The CRM gives it to a **back-office** person straight away.
3. The back office asks the insurers, adds each quote, and sends back a **comparison sheet**.
4. The employee shares it with the customer and notes what the customer says.
5. The request ends as **Converted** (policy sold) or **Lost**.

Every request has a number like **QR-0012**. Every message and step is saved on the request, so nobody needs
to scroll through WhatsApp to find out what happened.

---

## A. For the employee (agent)

### Raise a quotation request

1. Open **Quotations** in the left menu and press **New quotation request**.
   (On a lead page you can also press **Request quotation from back office**.)
   - Shortcut for renewals: in **My Day** press **Request quotation** on a renewal task, or in **Renewals**
     press **Get quotes**. The form opens with that customer's policy already chosen.
2. **Customer.** Pick the customer, or type name and mobile.
3. **Last year's policy.**
   - If the policy is already in the CRM (you uploaded it, the customer uploaded it on the app, or it was
     imported), you will see it in a list. Press **Use this policy**. All the details fill in for you.
   - If not, upload the policy PDF. The CRM reads it and fills the form. Check the figures.
4. **Vehicle and policy details.** Check them. If there is no expiry date (lapsed policy or new vehicle),
   tick **Breaking case / new vehicle**.
5. **Claim last year.** Choose Yes or No. If Yes, write the claim details or attach the claim paper.
6. **Add-ons.** You see a table of add-ons with a one-line meaning for each. Each kind of insurance has its own list.
   - **Had last year** is ticked from last year's policy.
   - Tick **Wants this year** for what the customer wants now.
   - "dropping" means they had it but do not want it now. "new" means they did not have it before.
7. Write any **Remarks** for the back office. Check **Get quotes from** (insurers). Submit.

What you will see: the request number (QR-…) and who in the back office has it. The back office also gets a
task in their **My Day**.

### If the CRM says "already open for this vehicle / policy"

Someone already asked for quotes for the same vehicle or policy in the last 45 days, and it is still open.
- Press **Open QR-…** to use that request. This is usually right.
- Press **Raise a new one anyway** only if you really need a separate request.

### When the back office needs something from you

The request shows **Waiting on employee** and you get a task "Send missing details for …".
Open the request, write your answer in the thread, attach the file, and send. The request goes back to the
back office. The waiting time is not counted against the back office.

### When the comparison is ready

You get a task "Share quotation with customer". The request shows **Comparison ready**.
1. Open the request. Press **Comparison sheet** to see it. Press **Download PDF / Print** to save a PDF.
2. Press **WhatsApp customer**. WhatsApp opens with a ready message: each insurer, price, IDV, and which
   add-ons are missing. Attach the PDF and send.
3. Back in the CRM, record what happened (next section).

### Record what the customer says

Choose a status, add a remark (tap a ready-made remark or type your own), and set the next follow-up date if needed.

| Status | Use it when |
|---|---|
| Quotation shared with customer | You sent it |
| Customer is checking the premium | They are thinking |
| Customer requested a revised quotation | They want changes (you must say what) |
| Customer is interested | They want to go ahead |
| Customer is not interested | They said no (say why) |
| Follow-up pending | You need to call again |
| Policy converted | They bought it |
| Lost | Gone (say why) |

What you will see: a follow-up task on the date you set. Only one follow-up task is open per request.

### When the customer buys

Choose **Policy converted**. Pick the insurer. The premium fills from that quote; change it if needed.
Attach the new policy PDF. The CRM saves the new policy, marks last year's policy as renewed, and marks the
customer as a client.

### Cancel a request

The person who raised it (or a manager) can cancel it, and a reason is needed.

---

## B. For the back office

Your work is in **My Day** (task "Prepare quotation QR-…") and in **Quotations → Assigned to me**.
The menu shows a number badge when something waits for you.

1. **Open the request.** Press **Start working**. This records when you picked it up.
2. **Send to insurers.** Press **Copy for WhatsApp** (or **Send on WhatsApp**). Paste it in each insurer
   group. Then press **Mark forwarded to insurers** (it reads **Insurers asked** once you have ticked some) and tick every insurer you asked. The time is saved to measure how
   fast each insurer replies.
3. **Missing something?** In the conversation box, tick **Ask for missing details (pauses clock)**, write what
   is missing (for example "RC copy") and send. The request goes on hold until the employee replies.
4. **Add each quote** as it arrives. Press **Add quote** and choose the insurer's PDF or a picture of it. In a few
   seconds the form fills in: insurer, premium, IDV, NCB, valid-until date, add-ons and their prices. Compare them with the
   document before you save, above all the add-ons, and fix anything wrong. If you see a "please check" warning, check the premium too. If an insurer will not quote, mark it **declined**.
5. **Check the quotes table.**
   - "✓ All N wanted add-ons" or "Missing N: …" (for example "Missing 1: Key Cover") for each insurer.
   - **Lowest** = cheapest. **Best with all add-ons** = cheapest that gives everything the customer wants.
6. **Send the comparison.** Press **Send comparison to (employee)**, pick the **Recommended quote** (check it: the cheapest is picked by
   default, which may miss an add-on the customer wants), add a note, and send. If you are past the due
   time you must pick a **reason for the delay**.

What you will see: the request moves to **Comparison ready** and your task closes. The employee gets a task to share it.

If the customer wants changes, the request comes back to you as "Revise quotation QR-…" with a fresh due time.

---

## C. For managers and admins

### Daily watch

- **Quotations → Everyone**, filter **Overdue**: requests past their due time.
- **Export CSV** gives the full tracker in Excel.
- **Insights** (last 30 days by default) shows: workload per back-office person; where the time goes
  (desk queue, insurers, back office, waiting on employee); insurer response (asked, received, declined,
  how often cheapest, how often won, average reply time); requests by employee and branch; delay reasons;
  customer responses; requests per day; business won and commission; why customers did not buy.
- **Quote → policy** = converted ÷ shared with customer.
- **Commission** = final premium × that insurer's commission rate.

### Reassign

Open a request and choose another back-office person. Their task moves with it.

### One-time setup (admins)

1. Give back-office staff the **Back office** role, and set each user's **branch**.
2. **Admin → Quotation desk**:
   - **Assignees**: who gets new requests. The least busy person gets the next one. Leave empty to use
     everyone with the Back office role.
   - **TAT hours**: target time from request to comparison (default 4).
   - **Office hours and working days** (default 10:00 to 19:00, Monday to Saturday). The due time counts only
     office hours. (The turnaround figures in reports still count clock hours.)
   - **Default insurers**, **branches**, and **commission rates** (% of premium per insurer; blank = not counted).
3. Quotes are read by AI (Claude, with OpenAI as backup). If the tech team has set neither key, only premium and IDV are read.

---

## FAQs

**The customer already uploaded their policy on the app. Do I upload it again?**
No. In step 2 of the form it shows in the list as "Uploaded by the client on the portal". Press **Use this policy**.

**Do I need to verify a policy before asking for quotes?**
No. There is no verify step any more. Policies are saved as soon as they are uploaded.

**The customer wants different add-ons from last year.**
In the add-on table, untick **Wants this year** for what they drop and tick what they add. The insurer
message and the comparison both show the change. If they change their mind after seeing quotes, record
**Customer requested a revised quotation** and say what to change (for example "Add Zero Depreciation").

**An insurer's quote is missing an add-on the customer wants.**
The quotes table shows "Missing N: …" and the comparison sheet shows **NOT GIVEN** in red. The sheet also shows
"Add-ons you asked for: 2 of 3". The back office can ask that insurer again, or recommend another insurer.
The WhatsApp message to the customer says "without …" for that insurer.

**Insurers write add-on names differently. Will they match?**
Yes, for the 12 standard add-ons. For example "Nil Dep", "ZD" and "Bumper to bumper" all become
"Zero Depreciation". Names the CRM does not know are kept as written and may not match.

**A quote is about to expire.**
If the back office entered **Quote valid until**, you get a task "Quote expiring (insurer)" when the quote has
about a day left (the CRM checks every hour).
Close with the customer, or ask the back office for a fresh quote by recording a revision.

**The customer chose a quote on the app.**
You will see "Customer chose … on the client portal" in the thread, the customer is marked interested, that
quote becomes the recommended one, and you get a task to collect payment within 2 hours. Call them and complete it.

**Why can't the customer see the quote on the app?**
They need an app login linked to the customer in the CRM, and you must first record a customer status
(for example "Quotation shared with customer"). Quotes appear only after that.

**Can the CRM send WhatsApp messages or payment links by itself?**
Not yet. The buttons open WhatsApp with the message ready; you press send. Payment links need a payment
gateway account, which is not set up.

**The request is overdue but we were waiting on the employee.**
Time spent in **Waiting on employee** is not counted. The due time moves later when the employee replies.


## Who gets a new request (from 2026-12-23, CRM `251267d`)

No setup is needed for requests to reach someone. A new request, and its "Prepare quotation" task, goes to the
first group that has an active person: the desk people chosen in Admin → Quotation desk, then anyone with the
Back Office role, then a manager, then an admin. Within the group, the person with the fewest open requests gets it.
Give the real back-office staff the `BACK_OFFICE` role when they join, and requests move to them automatically.
