# qura-kb — Qura knowledge base

The single source of truth for the whole Qura ecosystem: products, apps, architecture,
infrastructure, tracking, decisions. It replaces `Qura-crm-kb`, whose content now lives here.
It also holds `infra/`, the code that runs the servers.

## The ecosystem in one table

| Product | Frontend | Backend | Runs on |
|---|---|---|---|
| **Client portal** (customers) | `Qura-client-panel` (React/Vite) | `qura-client-server` (FastAPI) → `quraapi.leadrizz.com` | Vercel + hs-minim1 |
| **CRM** (internal agents/managers) | `Qura-crrm-panel` (Next.js) | `Qura-crm-server` (Express/Prisma) → `quracrmapi.leadrizz.com` | Vercel + hs-minim1 (moving off Render/Aiven) |

Both backends share one database, `qura_main` (schemas `client` and `crm`); see [ADR-002](06-decisions/ADR-002-one-database-shared-by-portal-and-crm.md).
| **Marketing site** | `qura-insure-site` (Next.js) | — | TBD |

## Map

| Folder | What's in it |
|---|---|
| [00-overview/](00-overview/) | [PROJECT_GIST](00-overview/PROJECT_GIST.md) (start here), [STATUS_RULES](00-overview/STATUS_RULES.md) (status values and verification levels L0–L3) |
| [01-apps/](01-apps/) | One page per repo: [client-server](01-apps/CLIENT_SERVER.md), [client-panel](01-apps/CLIENT_PANEL.md), [crm-server](01-apps/CRM_SERVER.md), [crm-panel](01-apps/CRM_PANEL.md), [insure-site](01-apps/INSURE_SITE.md), [qura-kb](01-apps/QURA_KB.md) |
| [02-architecture/](02-architecture/) | [Ecosystem overview](02-architecture/ARCHITECTURE_OVERVIEW.md); [Portal ↔ CRM sync](02-architecture/PORTAL_CRM_SYNC.md) (one DB, what flows where); [crm/](02-architecture/crm/) (CRM architecture, DB schema, API contracts, [team, access, tasks and schedule](02-architecture/crm/TEAM_ACCESS_AND_SCHEDULE.md), [quotation desk](02-architecture/crm/QUOTATION_DESK.md)) |
| [03-infra/](03-infra/) | Servers, services, deploy pipeline, backups, runbooks, changelog. **[Start at 03-infra/README](03-infra/README.md)** |
| [04-tracking/](04-tracking/) | [Issue register](04-tracking/ISSUE_REGISTER.md), [roadmap](04-tracking/ROADMAP.md), [completion log](04-tracking/COMPLETION_LOG.md), [blockers and risks](04-tracking/BLOCKERS_AND_RISKS.md), [CRM task tracker](04-tracking/CRM_TASK_TRACKER.md), [calling suite and team tracker](04-tracking/CALLING_AND_TEAM_TRACKER.md), [CRM record lifecycle tracker](04-tracking/CRM_LIFECYCLE_TRACKER.md), [**suggestions**](04-tracking/SUGGESTIONS.md) (open to everyone; [quotation desk details](04-tracking/SUGGESTIONS_QUOTATION_DESK.md)), [**quotation desk build and release record**](04-tracking/QUOTATION_DESK_BUILD_RECORD.md) |
| [05-migrations/](05-migrations/) | Planned and in-flight moves (hosting, DBs, data) |
| [06-decisions/](06-decisions/) | ADRs: why each architecture or infra call was made (latest: [ADR-003 quotation desk](06-decisions/ADR-003-quotation-desk.md), [ADR-004 record lifecycle](06-decisions/ADR-004-record-lifecycle.md)) |
| [07-design/](07-design/) | [Brand guidelines and design system](07-design/BRAND_GUIDELINES.md) |
| [08-runbooks/](08-runbooks/) | Product runbooks ([CRM demo walkthrough](08-runbooks/CRM_DEMO_WALKTHROUGH.md), [set up your team in the CRM](08-runbooks/TEAM_SETUP.md), [quotation desk guide](08-runbooks/QUOTATION_DESK_GUIDE.md), [fix or remove a CRM record](08-runbooks/CRM_FIX_OR_REMOVE_A_RECORD.md)). Infra runbooks are in `03-infra/runbooks/` |
| [infra/](infra/) | Executable infra: compose, Dockerfiles, scripts, launchd/systemd units, service registry |
| [tests/](tests/) | Check scripts for local throwaway servers ([quotation desk](tests/quotation-desk/README.md)); kept out of `infra/` so they never trigger a server re-apply |

## Have an idea?

Anyone in the company can add one to [Suggestions](04-tracking/SUGGESTIONS.md). There is a row to copy and fill.

## Conventions

- Evidence-based entries (git, code, tests, runtime checks). Inferred items are marked **provisional**.
- No secrets, credentials or customer data, ever. Use env-var **names** only.
- Tracking IDs: `CS-` client-server, `CP-` client-panel, `CRM-` CRM server/panel, `SITE-` marketing site,
  `INFRA-` infrastructure, `KB-` this repo, `X-` cross-repo, `SUG-` suggestions.
- Infra changes: edit `infra/` and add a line to `03-infra/CHANGELOG.md`. Pushes to `main` are applied to
  servers automatically.

Last verified: 2026-12-24 (added the quotation desk build and release record and its check scripts in `tests/quotation-desk/`)
