# Team, access, tasks and schedule

How the CRM decides who sees what, who may do what, and who gets work when someone is away.

Last verified: 2026-12-23, against server commit `dbe4274` and panel commit `f826b57`. Live since 2026-12-23 (server `dbe4274`,
panel `a2113a4`). The next version changes some rules: [combined build](#changes-in-the-combined-build-not-live-yet). The server part is **L1** (`npm run test:team` passes). The screens
are **L0**: written and clicked through locally, not yet checked by a person. Current status: [tracker](../../04-tracking/CALLING_AND_TEAM_TRACKER.md).
Steps for administrators: [Team setup](../../08-runbooks/TEAM_SETUP.md).

## Roles, data scope and permissions

Every role has two things:

- **Data scope**: whose records the person sees. `ALL` (everyone's), `TEAM` (their own and everyone below them) or
  `OWN` (their own).
- **Permissions**: what they may do.

Super admins and admins always have everything. This cannot be changed, so nobody can lock them out. The other roles
start with these defaults, and an administrator can change them.

| Permission | What it allows | Manager | Team lead | Agent | Compliance |
|---|---|---|---|---|---|
| *(data scope)* | Whose records they see | `ALL` | `TEAM` | `OWN` | `OWN` |
| `leads.assign` | Assign and reassign leads, see unassigned ones | Yes | Yes | – | – |
| `leads.reopen` | Reopen closed leads | Yes | – | – | – |
| `tasks.assign` | Give tasks to other people and move them | Yes | Yes | – | – |
| `customers.viewAll` | See every customer, policy and claim. Read only | Yes | – | – | Yes |
| `customers.editAll` | See and change customers, policies, claims and documents they do not own | Yes | – | – | – |
| `claims.reopen` | Reopen closed claims and move them back | Yes | – | – | – |
| `calls.review` | Hear and review calls of the people they can see | Yes | Yes | – | Yes |
| `calls.live` | Watch, listen to and join live calls | Yes | Yes | – | – |
| `calls.export` | Download the call list | Yes | – | – | – |
| `dnc.manage` | Decide do-not-call requests, lift do-not-call | Yes | – | – | Yes |
| `leave.approve` | Approve leave | Yes | Yes | – | – |
| `audit.view` | Read the audit trail | Yes | – | – | Yes |

- `TEAM_LEAD` is a new role.
- **Back office comes with the quotation desk work.** The live database does not have the role yet, so nobody can
  be given it. The combined build adds it. Its defaults are ready: `OWN`, with `customers.viewAll` and `customers.editAll`.
- `calls.review` with `customers.viewAll` means every call. That is why compliance officers hear all calls.
- Users, settings and call setup stay with administrators. Running renewal reminders or a portal sync by hand stays
  with managers and administrators. These are fixed by role, not by permission.

### What "their own" means

| Record | Visible when |
|---|---|
| Lead, task, opportunity | They own it, or its owner is someone they can see |
| Customer | They own the customer, or a lead, policy, opportunity or claim of that customer, or took a call the customer made |
| Policy | They own the policy, or can see its customer |
| Claim | They handle the claim, or can see its customer |
| Document | They can see its customer. Having uploaded it is not enough |
| Call | They took it, or nobody took it and the customer is on their lead |

- Leads, tasks and customers nobody owns are visible to people with `leads.assign`.
- Dialling a number does not open a colleague's customer. Only a call the customer made does.
- People cannot use click-to-call for a customer they cannot see.
- Adding a lead, policy or customer for a mobile number that belongs to a colleague's customer is refused.
- The server reads role, access and account status on every request. Changes apply at once, without a new sign-in.

### Changes in the combined build (not live yet)

The team, record lifecycle and quotation desk work are combined in one build. It is tested automatically but not committed or
deployed ([results](../../04-tracking/CRM_LIFECYCLE_TRACKER.md#where-it-stands)). It is stricter than the table above:

| Record | Who sees it |
|---|---|
| Everything | Admins, and every role with scope `ALL` |
| Customer, whole | Its owner, the people above them, and roles with `customers.viewAll` |
| Customer, shared | Someone with **open** work on it: an open lead, deal, claim, request, complaint or quotation, or a policy they own. They see only their own records there, and not who owns the customer |
| Closed lead, closed quotation | The person who worked it, only while the customer is still theirs. The quotation desk keeps what it worked on |
| Call | Whoever made or answered it, always. An unanswered call closes with its customer |
| Policy, claim, request, complaint | The person it belongs to, and whoever sees the customer whole. A closed claim, request or complaint only while the customer is still theirs |
| Document | Whoever sees the policy, claim, lead or quotation it belongs to. Having uploaded it counts only while the customer is theirs |
| Task | Its owner, the people above and their cover. **Having created it is no longer enough** once it belongs to someone else |
| Leave dates of a colleague | Only the people above them |

- **Past calls, uploads and closed work no longer open a customer.** During a live call the caller's card opens, with your own records only.
- **Changing:** `customers.viewAll` is read only. Archiving a customer is for its owner, the people above, and `customers.editAll`.
- **Handover** also moves open service requests, complaints and quotations. After it, the old person no longer sees the customer.
- **Reassigning a lead** moves its open deals, quotations and their follow-ups. The customer moves too, if it belonged to the old person
  and they have nothing else open on it. A customer nobody owns gets the new person as owner.
- **Changing a customer's owner** moves the old owner's policies on it, with their open tasks. A team lead can do this only when both the
  old and the new owner are in their team.
- **Leave cover** works on quotations too. The request stays with the absent person.
- **Duplicate warnings name nobody** when the customer is a colleague's. If you may see the customer, the warning links to them.
- **New notices:** `TICKET_ASSIGNED`, `GRIEVANCE_ASSIGNED`, `CLAIM_ASSIGNED`, `SUGGESTION_ANSWERED`.
- **Audit trail:** record names are shown only to readers who may see every customer.
- **Do not call** still stops calls for everyone, whoever owns the customer.

## Reporting line

- Each user can report to one person (`manager_id`). A team is everyone below a person, at every level.
- People can report only to an active team lead, manager or administrator. Circles are refused.
- A role that leads people cannot be changed to one that does not while people still report to that person.
- When something needs a manager, the CRM tells the nearest active person above. With nobody above, it tells all active
  managers. With no managers, it tells the administrators.
- A team lead with nobody reporting to them sees only their own work.

## Working hours, leave and cover

- The company has working days, hours and holidays. A person can have their own days and shift instead.
- Leave is in whole days, in India time. Status: `PENDING`, `APPROVED`, `REJECTED` or `CANCELLED`.
- An approver needs `leave.approve`. They must also be above the person in the reporting line, or have full scope
  (`ALL`). The person covering can never approve through the cover.
- Nobody approves their own leave, except a super admin. Leave an approver adds for someone else is approved at once.
- Limits: at most a month back, at most a year long, and no overlap with other leave of the same person.
- The cover must be active and not on approved leave on those days.
- When approved leave is cancelled, the cover and the person's manager are told.
- The reason for leave is shown only to the person and to whoever can approve it.
- While approved leave runs, the cover sees the person's work in their own lists and gets a copy of their notices
  (except notices about leave).
  This stops by itself after the last day. Ownership does not change.
- Cover gives the records, not the permissions. Covering for a team lead also shows that team's records. Covering for
  a manager shows only the manager's own records, not everyone's.

### How new work skips people who are away

When the CRM chooses an owner itself, it takes the people set in lead assignment and prefers:

1. people working now (not on leave, a working day, inside their hours);
2. if none, people who are not on leave;
3. if none, everyone in the list, so work is never lost.

A single new item goes to the one with the fewest open leads. This applies to new leads, portal sign-ups and requests,
website enquiries, renewal reminders and motor lead imports.

It does **not** apply when the customer already has an active owner. That work still goes to the owner, and their cover
sees it. Without a cover, it waits.

## Tasks

- Lists: my tasks, my team's tasks, and tasks I created. Filters: open, overdue, today, done, cancelled, person, type,
  priority and words.
- The owner, the people above them and their cover can work on a task. Whoever created it can read, edit, comment on
  and cancel it, but not complete it.
- Giving a task to someone else needs `tasks.assign`, and the person must be in the giver's scope.
- A lead has one open follow-up. It stays with the lead's owner and cannot repeat. To move it, reassign the lead.
- A client's portal request cannot be cancelled. It needs a reply.
- Tasks have a length (5 minutes to 12 hours), a description, comments and a history.

**Repeats**: `DAILY`, `WORKDAYS`, `WEEKLY` or `MONTHLY`. Completing a task creates the next one at the same India time,
on the first matching day still ahead. `WORKDAYS` skips holidays and days off. `MONTHLY` uses the last day when a month
is too short. Cancelling a repeating task ends the series.

## Reminders and escalation

A check runs every 60 seconds.

| What | When | Who is told |
|---|---|---|
| Task nearly due | 10 minutes before | The owner |
| Task left overdue | After `escalateAfterHours` (default 24, `0` = never) | The nearest manager, one notice per person |
| Urgent task left overdue | After 2 hours (or sooner if the setting is lower) | The nearest manager |

Each task is reported once per due date. Changing the date starts again. Tasks more than three days past the limit are not
reported, so old backlog stays quiet. On the first run, tasks that became overdue in the last few days **are** reported, so
managers will get some notices on day one.

## Notifications

A bell in the CRM. There is no email or SMS (X-3). The list shows the latest 40. Old notices are not deleted yet.

| Type | Sent when |
|---|---|
| `TASK_ASSIGNED`, `TASK_COMMENT`, `TASK_DUE` | A task is given, commented on or nearly due |
| `TASKS_OVERDUE` | Someone's tasks are left overdue |
| `LEAVE_REQUEST`, `LEAVE_DECIDED`, `LEAVE_COVER` | Leave is asked for, decided, or needs cover |
| `HANDOVER` | Leads or a colleague's work are moved to someone |
| `DNC_REQUEST` | A customer asked on a call not to be called |
| `CALL_ALERT` | A reviewed call has a high compliance risk or a complaint |

## Do-not-call requests

1. Claude's review of a recorded call finds that a known customer clearly asked not to be called.
2. The CRM creates one request for that call and holds click-to-call to that customer (`DNC_PENDING`). The customer also
   leaves the renewal call list.
3. The nearest manager with `dnc.manage` is told. If the nearest manager lacks it, everyone who has it is told.
4. **Approve**: the customer goes on the do-not-call list, their open leads close, and follow-ups are cancelled.
   **Reject**: calling is allowed again.

Only requests found by the review wait for a decision. Logging the outcome "do not call", or adding a customer to the
list, blocks calls at once. The CRM cannot stop someone dialling from their own phone.

## Renewal call list

`GET /telephony/queue` lists customers whose policy expires soon (30 days by default) or lapsed in the last 7 days. The
soonest expiry comes first, one line per customer. It leaves out customers who are on do-not-call, waiting for a
do-not-call decision, already called today, booked for a later day, not interested on their last call, or whose renewal
was closed in the last 60 days.

## Hiding secret numbers in transcripts

Before a transcript is saved or sent to Claude, the server removes:

- card numbers (13 to 19 digits that pass the card check);
- Aadhaar numbers (12 digits that pass the Aadhaar check, and are not a phone number);
- OTP, PIN, CVV and password digits said near those words, in English or Hindi, also when one person asks and the other
  answers.

**The audio is not changed.** The recording still contains whatever was said. It is stored, can be played by anyone who
may open the call, and is sent as it is to the speech-to-text service. The text rules can also miss badly transcribed
numbers. Transcripts made before this change are not cleaned.

## Sign-in rules

- After 10 wrong tries for one email from one network address, more tries are refused for 15 minutes
  (`TOO_MANY_TRIES`, 429). After 100 wrong tries from anywhere the account itself is locked for 15 minutes. So an
  outsider cannot easily lock an employee out. An administrator's password reset clears both.
- The message never says whether the account exists or is locked.
- A sign-in lasts 24 hours.
- Passwords are 8 to 200 characters and cannot start with `password`, `qura`, `insure` or `12345678`.
- A new user, or one whose password was reset, must choose their own password before doing anything else.
- Changing a password signs out every other device. An administrator can also sign someone out everywhere.
- A deactivated user is stopped at their next click.
- Only a super admin can change a super admin.

**Handover** moves a person's customers, policies, open leads, open tasks, open opportunities and open claims to one
colleague, in one step. It can also deactivate the person. Their team then reports to the person they reported to.

## Reference

### Database

Applied by `prisma db push` on start. The changes only add things. They have not been run on a copy of live data.

| Table | Change |
|---|---|
| `users` | `manager_id`, `job_title`, `shift_start`, `shift_end`, `work_days`, `must_change_password`, `token_version`, `failed_logins`, `locked_until`, `last_login_at`; role `TEAM_LEAD` |
| `tasks` | `description`, `duration_min` (30), `repeat`, `created_by_id`, `reminded_at`, `escalated_at` |
| `task_comments` | New: comments on a task |
| `leaves` | New: dates, status, cover, decision |
| `notifications` | New: one row per person per notice, with `read_at` |
| `dnc_requests` | New: customer, call, `PENDING` / `APPROVED` / `REJECTED`, who decided |

### Settings (`system_settings`, changed with `PUT /api/v1/settings/:key`, administrators only)

| Key | Value | Default |
|---|---|---|
| `access_control` | `{ ROLE: { scope, permissions[] } }` | Empty: the table above |
| `work_week` | `{ workDays[], start, end, holidays[{ date, name }], escalateAfterHours }` (0 = Sunday) | Monday to Saturday, 10:00 to 19:00, no holidays, 24 |

A saved role replaces that role's defaults completely.

### Environment variable

`WORK_REMINDER_INTERVAL_SECONDS`: seconds between reminder checks. Default 60; `0` turns reminders and escalation off.

### Endpoints (all under `/api/v1`)

| Endpoint | Use |
|---|---|
| `GET /auth/me` | Also returns `access: { scope, permissions, hasTeam }`, `manager`, `mustChangePassword` |
| `POST /auth/change-password` | `{ currentPassword, newPassword }` |
| `GET /team` | People you can see: reports to, hours, on leave, working now, open leads, tasks, calls today |
| `GET /tasks` | `view`, `status`, `ownerId` (or `none`), `type`, `priority`, `q`, `page`, `limit` |
| `GET`, `PATCH /tasks/:id` | Task with comments and history; edit or move |
| `PATCH /tasks/bulk` | `{ ids, ownerUserId?, dueAt? }`, up to 200. Lead follow-ups are not moved to another person |
| `PATCH /tasks/:id/cancel`, `POST /tasks/:id/comments` | `{ reason }`; `{ body }` |
| `GET /schedule` | `from`, `to` (1 to 45 days), `userId` (a person or `team`): tasks, leave, holidays |
| `GET`, `POST /schedule/leave` | `view=mine\|team`; `{ fromDate, toDate, note?, coverUserId?, userId? }` |
| `PATCH /schedule/leave/:id` | `{ action: APPROVE \| REJECT \| CANCEL, note?, coverUserId? }` |
| `GET /schedule/colleagues` | People who can cover |
| `GET /notifications`, `POST /notifications/read` | Latest 40 and unread count; `{ ids? }`, all without ids |
| `GET /telephony/queue` | Renewal call list: `days`, `userId` |
| `GET /compliance/dnc-requests`, `POST …/:id/decide` | Waiting requests; `{ approve }`. Needs `dnc.manage` |
| `GET /users/:id/workload`, `POST /users/:id/handover` | What would move; `{ toUserId, deactivate? }` |
| `POST /users/:id/reset-password`, `POST /users/:id/sign-out` | `{ password }`; no body |

`/users` is for administrators only. `GET /leads/users` now returns only people you can see, with `onLeave`.

### Where the code is (server, `src/`)

`services/access.ts` (scope and permissions), `services/workSchedule.ts` (availability, repeats),
`services/workReminders.ts`, `services/notify.ts`, `services/dnc.ts`, `lib/redact.ts`, `lib/ist.ts` (India dates),
`middleware/auth.ts`, and `team`, `schedule`, `notifications`, `tasks` and `users` in `routes/`.

## For developers

### Add a permission

1. Add the key and a plain description to `PERMISSIONS` in `src/services/access.ts`.
2. Add it to the roles in `ACCESS_DEFAULTS` that should have it. Managers get every permission by default.
3. Guard the route with `requirePermission('…')`, or check `can(req, '…')` inside it.
4. In the panel, add the key to the `Permission` type in `src/components/AppProviders.tsx`, then use `can('…')` from
   `useAuth()`. Hiding a button is a convenience. The server check is the real one.
5. If access was already changed in Settings, the saved roles do not get the new permission. Switch it on there.
6. Update the table on this page.

### Add a scoped route

- Use `authenticateToken` first. It loads the access used by every helper below.
- **List with an owner column**: spread `...ownedBy(req, 'ownerUserId')` into `where`.
- **Customers and policies**: put `accountScope(req)` or `policyScope(req)` inside `AND: [...]`. They contain an `OR`, so
  spreading them next to a search `OR` would lose one of the two.
- **One record**: check `covers(req, ownerId)`, or load it with the scope in the query.
- **Anything written to a customer**: check that they may change it, not only see it: `await requireEditableAccount(req, accountId)`, or
  `accountScope(req, true)` / `policyScope(req, true)` in a query.
- **"My own" lists**: use `ownIds(req)`, not `req.user.id`, so cover works.
- Do not use `isManager` for new work.
