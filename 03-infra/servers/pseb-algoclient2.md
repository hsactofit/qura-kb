# Server — PSEB `algoclient2` (172.16.1.19)

| | |
|---|---|
| Role | Qura UAT + production (decided 2026-12-21). Replaces `hs-minim1` once everything is deployed and data is moved |
| Hardware | VMware VM, 16 CPU, 62 GB RAM, 100 GB disk (root LV extended to the full 98 GB on 2026-12-22, no free space left in `ubuntu-vg`) |
| OS | Ubuntu 20.04.6 (end of standard support; IT approved the upgrade 2026-12-22, do it only after they confirm a VM snapshot) |
| Network | Private `172.16.1.19/24`, gw `172.16.1.100`, outbound via `27.107.5.106`. **Public entry: `27.107.5.106:8015` → 443 here** (PSEB IT; that IP's own :443 belongs to another Windows host). 80/443 are not reachable over the VPN |
| Access | FortiClient VPN (laptop gets `10.20.20.1`, route `172.16.1.0/24`), then `ssh root@172.16.1.19`. Password given in chat, never stored. **Do not change root password, SSH config or firewall** (senior, 2026-12-21) |
| Not ours | `zabbix-agent2` (:10050) and user `algoclient2`: leave them alone |
| Set up | 2026-12-21 by Claude Code, from `infra/pseb/` |

## Rule: images only

No source code on this server: no git clone, no checkout, no `docker build`. Each app repo's
`.github/workflows/deploy.yml` builds `deploy/Dockerfile` on a GitHub-hosted runner, pushes
`ghcr.io/hsactofit/qura-<service>:<sha>`, then a self-hosted runner here only runs
`/opt/qura/bin/deploy.sh <env> <service> <sha>` (pull, DB dump, switch tag, health check, roll back on failure).
Deploy rule: `main` → UAT, `prod-live` → prod, manual "Run workflow" on another branch → UAT.

## Layout

```
/opt/qura/
├── bin/deploy.sh, backup.sh        root-owned; from infra/pseb/bin
├── prod/ , uat/                    one compose project each: qura-prod, qura-uat
│   ├── docker-compose.yml          from infra/pseb (images only)
│   ├── .env                        QURA_ENV, ports, CLIENT_SERVER_TAG, CRM_SERVER_TAG (deploy.sh edits tags)
│   ├── env/*.env                   secrets, deploybot 600 (postgres, shared, client-server, crm-server)
│   ├── postgres/                   init scripts + shared-db.sql (from infra/postgres)
│   └── CURRENT-<service>.txt       live tag + time
├── backups/daily, backups/predeploy
├── logs/deploy.log, backup.log
└── runners/client-server, crm-server   GitHub runners (user deploybot, label qura-pseb, _work stays empty)
```

| Env | client-server | crm-server | Postgres |
|---|---|---|---|
| prod | 127.0.0.1:8100 → `clientapi.qurainsure.com` | 127.0.0.1:8101 → `crmapi.qurainsure.com` | `qura-prod-postgres-1` (no published port) |
| uat | 127.0.0.1:8200 → `uatclientapi.qurainsure.com` | 127.0.0.1:8201 → `uatcrmapi.qurainsure.com` | `qura-uat-postgres-1` (no published port) |

Other: Docker 28.1.1, Compose 2.35.1, nginx 1.18 (`/etc/nginx/sites-available/qura.conf`, 80 and 443; temporary self-signed cert in `/etc/nginx/ssl/`, set by `snippets/qura-tls.conf`),
certbot 0.40, backup cron `/etc/cron.d/qura-backup` 02:30 (DB dump + storage volumes, 8 days). UAT client-server runs
`QURA_ENVIRONMENT=staging`, prod `production`.

## Re-running setup

`setup.sh` is idempotent and never overwrites `env/*.env` or `.env`. From the laptop: tar `infra/pseb infra/postgres infra/env`,
copy to `/tmp/qura-pseb.tgz`, extract to `/tmp/qura-pseb`, `SRC=/tmp/qura-pseb bash /tmp/qura-pseb/pseb/setup.sh`.

## Pending

- [x] Public access 2026-12-22: `27.107.5.106:8015` → 443, all 4 APIs return 200 from outside the VPN
- [ ] GoDaddy: A records for the 4 hostnames → `27.107.5.106` (URLs carry `:8015`)
- [ ] Real certificate by DNS validation (public port 80 is closed, so no HTTP validation); the temporary one expires 2027-03-22
- [ ] Real keys in `env/*.env` (OpenAI, R2, Smartflo, website lead key, CORS origins) for both envs
- [x] UAT live 2026-12-21: client-server `54f2fc3`, crm-server `6f52ceb`, both healthy via nginx (Host header); `qura_main` client 20 / crm 18 tables
- [x] Prod live 2026-12-21: `prod-live` created in both repos (at `54f2fc3` / `6f52ceb`); both healthy, prod DB empty (client 20 / crm 18 tables)
- [ ] Check GHCR packages `qura-client-server` / `qura-crm-server` are **private** (github.com/hsactofit?tab=packages; local token lacks read:packages)
- [ ] Monitoring (Grafana / Prometheus / Loki as on Arham)
- [ ] Move prod data from `hs-minim1`, then point panels and the website at the new hosts
- [x] Root LV extended 48 → 97 GB usable, 2026-12-22 (DB dumps taken first, no downtime)
- [ ] OS upgrade 20.04 → 22.04, after IT confirms a VM snapshot
- [x] 2026-12-23: `prod-live` fast-forwarded to `main` (owner's go-ahead): `qura-client-server` `6a1979f` (quotation desk My Quotes, migration `0008_quote_choices`), `Qura-crm-server` `ac22744` (calling suite, team access, schedule, quotation desk). Both deploy runs: health OK, live tag set
- [x] 2026-12-23: CRM `prod-live` moved to `251267d` (owner said do it): quotation desk assignment fallback (desk people → Back Office → manager → admin), plus the record-lifecycle work (archive/restore, Excel lead import, bulk policy upload) and the test call. Deploy OK, live tag set
