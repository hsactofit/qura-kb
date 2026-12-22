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

## Decided

| ID | What was asked | Who it helps | Why | Suggested by | Date | Status | Reason or result |
|---|---|---|---|---|---|---|---|
| SUG-013 | WhatsApp messages from the CRM | Agents, customers | Reach customers without a call | review | 2026-12-23 | declined | Owner's decision, 23 December 2026. Declined for now |
