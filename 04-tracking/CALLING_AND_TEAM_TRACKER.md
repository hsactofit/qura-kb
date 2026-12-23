# Calling suite and team tracker

Every feature of the calling suite and of the team, access, tasks and schedule work, in one place.

Last verified: 2026-12-23, from the code, a run of all three server test scripts, and a click-through of the screens. Status words and levels (L0 to L3) are in
[STATUS_RULES](../00-overview/STATUS_RULES.md).

**Live since 2026-12-23**: now server `ac22744` on hs-minim1 and panel `806cd82` on Vercel. Real calls made from Smartflo
arrive through two webhooks and the call records, and are transcribed and scored. No call has been placed from the CRM yet.
One employee is linked to a Smartflo agent. Whether the other six webhooks are saved is not confirmed.

| Part | Server | Panel | Docs |
|---|---|---|---|
| Calling suite (`feat/smartflo-calling-suite`) | `def2f46` | `7ce1660` | `d0199d5` |
| Team, access, tasks, schedule (`feat/team-access-schedule`, built on the calling suite) | `41288c0`, `dbe4274` | `9648ce1`, `f826b57`, `a2113a4` | this branch |

## Features

**Test status** in this table:

- **Script**: `npm run test:telephony` (calling suite) or `npm run test:team` (the rest) covers it, against stand-ins for
  Smartflo, ElevenLabs and Claude and a real, empty PostgreSQL database. See [Test runs](#test-runs).
- **Clicked**: Claude also used the screen in a browser on a local test copy. That is not a person's check, so the screen
  stays **L0** until someone named does it (L2).

### Calling suite

| ID | Feature | What it does | Server | Screen | Test | What is left |
|---|---|---|---|---|---|---|
| CRM-23 | Calling from the CRM | Click-to-call through Smartflo, hang up, transfer. Manual dialling without keys | L1 | L0 | Script | A real call |
| CRM-24 | Call log | One log from webhooks and Smartflo's call records. Filters, and search inside transcripts | L1 | L0 | Script | Real contents checked for two of the eight webhooks |
| CRM-25 | Incoming and missed calls | Pop-up with customer history, a call-back task for missed calls, save unknown callers as leads | L1 | L0 | Script | A real incoming call |
| CRM-26 | Recordings | Copied from Smartflo, stored, played, or uploaded by hand | L1 | L0 | Script | Real recording address and size; a rule for how long to keep them |
| CRM-27 | Transcripts | Speech to text with ElevenLabs, or OpenAI without separate speakers | L1 | L0 | Script | Real Hindi, Gujarati and English calls |
| CRM-28 | AI review | Claude writes a summary, insurance details, quality score, compliance flags and a suggested outcome | L1 | L0 | Script | Compare with a person's review of real calls |
| CRM-29 | Manager review and coaching | Score, comments and coaching. The employee confirms reading | L1 | L0 | Script | Test with a team lead |
| CRM-30 | Live calls | See calls in progress; listen, whisper or join | L1 | L0 | Script | A real live call |
| CRM-31 | Performance and export | Team and employee numbers, CSV download | L1 | L0 | Script | Test with a team lead |
| CRM-32 | Calling setup | Key status, employee links, webhook addresses, import, quality rules, calling hours | L1 | L0 | Script | Link real employees |

### Team, access, tasks and schedule

How each one works: [Team, access, tasks and schedule](../02-architecture/crm/TEAM_ACCESS_AND_SCHEDULE.md).

| ID | Feature | What it does | Server | Screen | Test | What is left |
|---|---|---|---|---|---|---|
| CRM-33 | Reporting line | Who reports to whom; team lead role; team page data | L1 | L0 | Script, clicked | Set up the real team |
| CRM-34 | Access control | Data scope and permissions per role, changed in Settings | L1 | L0 | Script, clicked | A person's check for every role. Compliance still sees edit buttons that the server refuses |
| CRM-35 | Tasks | List, edit, move, repeat, comment, cancel, history | L1 | L0 | Script, clicked | Check by a person |
| CRM-36 | Schedule | Calendar of tasks, leave and holidays for a person or team | L1 | L0 | Script, clicked | Check by a person, and drag on a touch screen |
| CRM-37 | Leave and cover | Ask, approve, cover sees the work | L1 | L0 | Script, clicked | Check by a person |
| CRM-38 | Working hours and availability | Hours, shifts, holidays; new work skips people who are away | L1 | L0 | Script, clicked | Set the real hours and holidays |
| CRM-39 | Reminders and escalation | 10 minutes before a task; manager told when overdue | L1 | L0 | Script | Check by a person |
| CRM-40 | Notifications | Bell with unread count | L1 | L0 | Script, clicked | Check by a person |
| CRM-41 | Renewal call list | Whom to ring today, most urgent first | L1 | L0 | Script, clicked | A real renewal day |
| CRM-42 | Do-not-call requests | Holds calls until a manager decides | L1 | L0 | Script, clicked | A real call |
| CRM-43 | Hidden numbers in transcripts | Removes card, Aadhaar, OTP, PIN and CVV numbers from text | L1 | Not needed | Script | Real transcripts. The audio is not cleaned |
| CRM-44 | Sign-in rules | Limit on wrong tries, own password at first sign-in, sign out everywhere | L1 | L0 | Script, clicked | Check by a person |
| CRM-45 | Handover | Moves all work of a person who leaves | L1 | L0 | Script, clicked | Check by a person |
| CRM-47 | Access and sign-in tightening | `customers.editAll`, sign-in limit per email and address, who approves leave, no lead or policy for a colleague's customer | L1 | L0 | Script | Check by a person |

### Fixed on 2026-12-23

| ID | Issue | Fix |
|---|---|---|
| CRM-46 | "Today" in My Day, its badge, leads and analytics used the server's clock | India time everywhere, server and screens (`dbe4274`, `f826b57`). The tests also pass with the server in UTC |
| CRM-49 | The call list did not say why a call had no score, and rows were very tall | Every row shows a score or the reason, grouped by day, with a **Score it** button. Calls are scored from 10 seconds, not 20 (server `74d3860`, panel `806cd82`) |
| CRM-50 | Customers who never picked up were counted as answered, because Smartflo sends `call_connected: 1` once the employee's side connects | `call_status` decides. Talk time from webhooks leaves out ringing. The call records correct earlier wrong rows (`ac22744`) |
| CRM-48 | The team, access, tasks and schedule work had no automated tests | `scripts/e2e-team.ts` (`dbe4274`) |

### Test runs

2026-12-23, on code later committed as `dbe4274`, each on its own fresh local database:

| Script | Passed | Failed |
|---|---|---|
| `npm run test:team` | 182 | 0 |
| `npm run test:telephony` | 63 | 0 |
| `npm run test:e2e` | 92 | 1: "the exact PDF can be downloaded back from R2", because the local copy has no R2 storage |

Later the same day, on `ac22744`: `test:telephony` 70 passed, `test:team` 182 passed, none failed. `test:e2e` was not run again.

Upgrading a database from `def2f46` to the new tables worked without data loss: the same rows and values, 22 to 26 tables.
That was a test database, not a copy of live data. The panel passes the type check and the production build.

The **back office** role is not a feature of this branch. It comes with the quotation desk work.

## Not tested with real accounts

| Service | Not tested yet |
|---|---|
| Smartflo | Placing a call, incoming calls, six of the eight webhooks, live listen / whisper / join, hang up, transfer |
| ElevenLabs | Any transcription, telling speakers apart, cost. Real calls use OpenAI until its key is set |
| Claude | Real calls are reviewed, but nobody has compared the scores and flags with their own. Do-not-call detection, cost |

The code follows each service's documentation, which was not enough for CRM-50. The test script uses stand-ins that we wrote, so it cannot prove that the
real services behave the same. The schema change applied cleanly to the live database on 2026-12-23.

## Going live

1. Done: screens, CRM-47, tests for access rules (CRM-48).
2. Done: all three test scripts, results above. Run them again if anything changes.
3. Done differently: the live schema was compared with the new one (additions only), then applied at deploy. It was not
   rehearsed on a copy of live data.
4. Done 2026-12-23: approved by Himanshu, pushed to `main` and live.
5. Done: backups taken by hand and by the deploy script just before the change.
6. Partly done (INFRA-18): `SMARTFLO_API_TOKEN`, `SMARTFLO_WEBHOOK_SECRET` and `ANTHROPIC_API_KEY` are set.
   `ELEVENLABS_API_KEY` is not, so transcripts use OpenAI and do not separate the speakers.
7. Started: two of eight webhooks saved in Smartflo. Add the rest and link each employee: [Turning on calling](../03-infra/services/crm-server.md#turning-on-calling).
8. Decide how customers are told that calls are recorded, and how long recordings are kept (risk R-9).
9. Set the calling hours. The limit is off by default.
10. Set up the team before agents sign in: [Team setup](../08-runbooks/TEAM_SETUP.md). Tell employees what changes.
11. Make test calls: outgoing, incoming, missed, and one where the "customer" asks not to be called.

Ideas for later: [Suggestions](SUGGESTIONS.md).
