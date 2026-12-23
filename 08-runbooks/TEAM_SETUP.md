# Set up your team in the CRM

For administrators. No technical knowledge needed.

> **Live since 23 December 2026.** Current status: [tracker](../04-tracking/CALLING_AND_TEAM_TRACKER.md). Lines marked
> *next version* are built but not live yet. How it all works:
> [Team, access, tasks and schedule](../02-architecture/crm/TEAM_ACCESS_AND_SCHEDULE.md).

Follow the steps in this order. Do steps 1 to 3 **before** agents start using the new version, because what they see
changes.

## 1. Decide who reports to whom

Write it down first: each employee and the one person they report to.

1. Open **Settings** → **Users & roles**.
2. Give each person who leads a team the role **Team lead** or **Manager**. A manager sees everyone. A team lead sees only
   their own team.
3. For each employee, choose who they report to, here or under **Settings** → **Hierarchy**. You can pick only an active team lead, manager or administrator.

If nobody is set, notices about that person go to all managers.

## 2. Check what each role can see and do

1. Open **Settings** → **Access**.
2. For each role, choose what it sees: everything, their team, or their own work.
3. Tick what it may do, such as reassigning leads or approving leave.
4. Save. It applies at once.

The starting choices are in the
[permissions table](../02-architecture/crm/TEAM_ACCESS_AND_SCHEDULE.md#roles-data-scope-and-permissions).
Administrators always see everything. A back office role comes with the quotation desk (*next version*).

**The main decision:** agents now see only their own customers. If your agents share customers, there are two separate
choices: let the Agent role **see** every customer, and let it **change** customers it does not own.

## 3. Check who owns each customer

An agent does not see a customer who has no owner, unless the agent has a lead, policy, opportunity or claim for them. Look
for customers and leads without an owner and assign them.

## 4. Set working hours and holidays

1. In **Settings** → **Working hours**, set the working days and the opening and closing time. They start as Monday to Saturday, 10:00 to 19:00.
2. Add the holidays for the year, each with a date and a name.
3. Choose after how many hours a manager is told about an overdue task. It starts at 24. Use 0 for never.
4. If someone works different days or hours, set them on that person.

New leads go first to people who are working at that moment. All times are India time.

These are not the hours when customers may be called. Those are set under **Calls → Setup**.

## 5. Leave

**Employee:** open **Schedule**, ask for leave, choose the days and someone to cover.

**Approver:** you get a notice in the bell. Open it, check the cover, and approve or reject.

- Leave can be approved by someone above the person, or by someone who sees everything. The person covering cannot
  approve it.
- Always choose a cover. New requests from existing customers still go to the person who is away. The cover sees them.
- The cover sees the person's work on those days only.
- Leave you add for someone in your team is approved at once.
- Nobody can approve their own leave, except a super admin.
- If plans change, cancel the leave.

## 6. When someone leaves the company

1. Open the person in **Settings** and look at their open work.
2. Choose **hand over** and pick one colleague. Customers, policies, open leads, tasks, opportunities and claims all move.
   *Next version:* open service requests, complaints and quotations move too, and the person no longer sees those customers.
3. Choose to deactivate the person in the same step. They are signed out at once.
4. Their team now reports to the person above them. Check that this is right.
5. If they are in the lead assignment list, replace them there.

There is no undo. Check the name before you confirm.

## 7. New employees and passwords

- When you add someone, set a temporary password. They must choose their own at the first sign-in.
- If someone forgets their password, reset it in **Settings**. They choose a new one at the next sign-in.
- After 10 wrong tries, they have to wait up to 15 minutes before trying again.
- If a laptop or phone is lost, sign the person out everywhere and reset their password.

## What employees will notice

Tell your team before you switch over.

- **Agents see only their own customers, policies and claims**, unless an administrator changes it. Search follows the same
  rule. They cannot call a customer who belongs to someone else from the CRM.
- A lead cannot be added for a mobile number that belongs to a colleague's customer. Ask a manager instead.
- *Next version:* if two employees work with one customer, each sees only their own work there. When a customer moves to
  someone else, it closes to the old employee, with their closed leads and quotations there.
- Team leads see their team's work. Managers see everything, as before.
- **Tasks** lists all tasks, with comments and repeats. **Schedule** shows the calendar and leave.
- A bell shows new tasks, tasks due in 10 minutes, and leave decisions.
- Managers are told when a task is left overdue. Expect some of these on the first day.
- When a customer asks on a recorded call not to be called, calling them from the CRM stops until a manager decides.
- Card, OTP and Aadhaar numbers are hidden in call transcripts. **They can still be heard in the recording.** Never ask a
  customer for an OTP, PIN or CVV.
- Everyone can suggest an improvement: [Suggestions](../04-tracking/SUGGESTIONS.md).

## If something looks wrong

| Problem | Check |
|---|---|
| An agent cannot find a customer | Who owns the customer, and what the Agent role can see |
| An agent sees a customer but cannot change it | Who owns the customer, and whether the role may change customers it does not own |
| A team lead sees only their own work | Whether people report to them, and their role |
| New leads go to someone who is away | Whether the leave is approved, and whether anyone else is in the lead assignment list |
| A customer cannot be called | Do-not-call list, a waiting do-not-call request, or calling hours |
| Nobody is told about overdue tasks | The hours in step 4 (0 means never) |
