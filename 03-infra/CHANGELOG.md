# Infra changelog

Newest first. One line per change: date — server/scope — what — who.

## 2026-12-24

- hs-minim1 — crm-server `b331399` and client-server `766ed27` live and healthy: quotes and policies are read with Claude Haiku, OpenAI as
  the backup. `QURA_ANTHROPIC_API_KEY` added to the portal's settings by Himanshu. No database change. — Claude Code for Himanshu
- pseb `algoclient2` UAT — the same two versions, live. The image download from GHCR timed out (TLS handshake) and needed one retry for
  the portal and two for the CRM. **DevOps should check that connection before the production release.** The AI keys there were not checked.
  Production not changed. — Claude Code for Himanshu
- hs-minim1 — crm-server `8ea8d9c` and client-server `87dc5c1`: admins delete and restore quotations, and the portal leaves deleted ones
  out. Adds one empty column. The CRM panel on Vercel also has folding menu sections. — Claude Code for Himanshu
- hs-minim1 crm-server — `bb901e9` live and healthy: delete and restore for opportunities and client requests, lead sources in
  settings, empanelled companies per category, agent from the sheet. Adds two empty columns. Database backed up first. CRM panel
  `ea2d029` live on Vercel. Not on the pseb server yet. — Claude Code for Himanshu

## 2026-12-23

- pseb `algoclient2` prod crm-server — `prod-live` → `251267d`: quotation desk assignment fallback (desk people → Back Office →
  manager → admin), plus record lifecycle and the test call. Deploy run 51287222592: health OK, live tag set. Owner's go-ahead. — Claude Code for Himanshu
- pseb `algoclient2` prod — `prod-live` fast-forwarded to `main`: client-server `6a1979f` (My Quotes, migration `0008_quote_choices`),
  crm-server `ac22744` (calling suite, team access, schedule, quotation desk). Both: health OK, live tag set. Owner chose "all of main". — Claude Code for Himanshu
- pseb `algoclient2` UAT — `main` auto-deployed: client-server `6a1979f`, crm-server `d199814`, then `251267d`. All OK. — Claude Code for Himanshu
- CRM panel and client panel (Vercel) — `87afaca` and `c10095d` live from `main` (quotation desk screens, My Quotes). — Claude Code for Himanshu

- hs-minim1 — client-server `f039f7a` and crm-server `6c3823b` (record lifecycle, privacy between employees, import, bulk policy
  upload) live and healthy. Database backed up first. CRM panel `8a8bfc3` and client panel `e394067` live on Vercel. — Claude Code for Himanshu
- hs-minim1 — Colima VM memory raised from 3 GB to 5 GB (live since today; now also the default after a reboot),
  because a second, separate compose project runs on this machine. — Claude Code for Himanshu
- hs-minim1 crm-server — `ac22744` live and healthy: unanswered calls no longer counted as answered (CRM-50). Before it,
  `74d3860`: scoring from 10 seconds. — Claude Code for Himanshu
- CRM panel (Vercel) — `806cd82` live: new calls screen and the eight webhook addresses. — Claude Code for Himanshu
- hs-minim1 crm-server — `dbe4274` (calling suite, team, access, tasks, schedule) live and healthy. Database backed up first. — Claude Code for Himanshu
- CRM panel (Vercel) — `a2113a4` live. The first build, `f826b57`, failed after 15 seconds; its log was not read. The likely
  cause is the build's Google Fonts download, which also failed in one of six local builds. The brand fonts are now in the
  project. — Claude Code for Himanshu
- crm-server keys — `infra/scripts/set-keys.sh` sets the calling and Claude keys from a laptop. Tested against a stand-in
  server; first used on hs-minim1 the same day (Smartflo token, webhook secret, Claude key). — Claude Code for Himanshu
- crm-server env — `SMARTFLO_CALLER_ID`, `SMARTFLO_SYNC_INTERVAL_MINUTES`, `ELEVENLABS_API_KEY`, `ANTHROPIC_API_KEY` added to the
  template for the calling suite. Not on the server yet. — Claude Code for Himanshu
- crm-server env — `WORK_REMINDER_INTERVAL_SECONDS` added to the template (task reminders). Not on the server yet;
  the default of 60 applies without it. — Claude Code for Himanshu

## 2026-12-22

- pseb `algoclient2` — nginx now serves 443 with a temporary self-signed cert; PSEB IT forwards
  `27.107.5.106:8015` to it, so UAT and prod APIs are reachable from the internet. Unknown hostnames get no response. — Claude Code for Himanshu
- pseb `algoclient2` — Root LV extended online from 48 GB to 97 GB. — Claude Code for Himanshu

## 2026-12-21

- pseb `algoclient2` (172.16.1.19) — New Qura UAT + prod host, images only (no source on the server). Docker 28.1.1,
  nginx (4 vhosts, HTTP until IT opens 80/443), `/opt/qura/{uat,prod}` compose projects, Postgres 16 per env with
  `qura_main` (client/crm schemas), `deploybot` user, 2 GitHub runners (`qura-pseb`), `deploy.sh` with pre-deploy
  dump + rollback, daily backup cron. Files: `infra/pseb/`. See `servers/pseb-algoclient2.md`. — Claude Code for Himanshu

## 2026-10-23

- hs-minim1 — Fresh macOS host turned into the backend server: Homebrew, Colima (4 CPU / 3 GB / 60 GB),
  Docker, compose, cloudflared; power policy set to never sleep and to restart after power loss. — Claude Code for Himanshu
- hs-minim1 — Postgres 16 with `qura_client` and `qura_crm` (separate owner roles); secrets generated into `~/qura-server/env/`.
- hs-minim1 — client-server (`0b7db11`) and crm-server (`5051242`) built and healthy. First live Alembic run
  (0001→0003) and first `prisma db push` on the new DB.
- hs-minim1 — launchd daemons installed: boot, auto-deploy every 60 s, nightly backup at 02:30. Boot path and
  backup/restore verified.
- hs-minim1 — Read-only deploy keys created for qura-kb, qura-client-server and Qura-crm-server (pending: adding them on GitHub).
- qura-kb — `infra/` added (compose, Dockerfiles, scripts, launchd and systemd units). KB restructured into numbered
  folders; Qura-crm-kb content imported.
- Fixes found during setup: the client-server repo Dockerfile omits `alembic/` (the infra Dockerfile includes it);
  an empty `QURA_CORS_ALLOW_ORIGINS=` crashes settings parsing (it is now left unset).
- 2026-10-23 — **Shared database** `qura_main` (schemas `client`, `crm`) replaces per-service DBs (ADR-002); `postgres/shared-db.sql`, `scripts/db-setup.sh`, `ensure_db_setup` in `apply_stack`.
- 2026-10-23 — `env/shared.env` (`QURA_INTERNAL_TOKEN`) + `__SHARED_*__` template placeholders; CRM gets `crm_storage` volume and read-only `client_storage`.
- 2026-10-23 — Backups dump each database once (both services list `qura_main`); `restore.sh qura_main` keeps schema owners and re-applies grants. Verified round trip on hs-minim1.
- 2026-10-23 — CRM image: `/data/storage` owned by `node` (local document storage was not writable).
- 2026-10-23 — Tunnel hostnames: `quraapi.leadrizz.com` (client-server), `quracrmapi.leadrizz.com` (crm-server).
- 2026-10-23 — `infra/tests/e2e_policy_flow.py` (26 checks) + QA bot manager `qa-bot@qurainsure.com` (password in `env/qa.env`).
