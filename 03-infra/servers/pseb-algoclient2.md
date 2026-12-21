# Server — PSEB `algoclient2` (172.16.1.19)

| | |
|---|---|
| Role | Qura UAT + production (decided 2026-12-21). Replaces `hs-minim1` once everything is deployed and data is moved |
| Hardware | VMware VM, 16 CPU, 62 GB RAM, 100 GB disk (root LV 48 GB; 49 GB free in `ubuntu-vg`, not extended: ask IT first) |
| OS | Ubuntu 20.04.6 (end of standard support; upgrade = ask IT first) |
| Network | Private `172.16.1.19/24`, gw `172.16.1.100`, outbound via `27.107.5.106` (that IP's :443 is already used by another Windows host) |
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

Other: Docker 28.1.1, Compose 2.35.1, nginx 1.18 (`/etc/nginx/sites-available/qura.conf`, port 80 only until TLS),
certbot 0.40, backup cron `/etc/cron.d/qura-backup` 02:30 (DB dump + storage volumes, 8 days). UAT client-server runs
`QURA_ENVIRONMENT=staging`, prod `production`.

## Re-running setup

`setup.sh` is idempotent and never overwrites `env/*.env` or `.env`. From the laptop: tar `infra/pseb infra/postgres infra/env`,
copy to `/tmp/qura-pseb.tgz`, extract to `/tmp/qura-pseb`, `SRC=/tmp/qura-pseb bash /tmp/qura-pseb/pseb/setup.sh`.

## Pending

- [ ] PSEB IT: public IP with 80/443 forwarded to 172.16.1.19, then DNS for the 4 hostnames, then `certbot --nginx -d …`
- [ ] Real keys in `env/*.env` (OpenAI, R2, Smartflo, website lead key, CORS origins) for both envs
- [x] UAT live 2026-12-21: client-server `54f2fc3`, crm-server `6f52ceb`, both healthy via nginx (Host header); `qura_main` client 20 / crm 18 tables
- [x] Prod live 2026-12-21: `prod-live` created in both repos (at `54f2fc3` / `6f52ceb`); both healthy, prod DB empty (client 20 / crm 18 tables)
- [ ] Check GHCR packages `qura-client-server` / `qura-crm-server` are **private** (github.com/hsactofit?tab=packages; local token lacks read:packages)
- [ ] Monitoring (Grafana / Prometheus / Loki as on Arham)
- [ ] Move prod data from `hs-minim1`, then point panels and the website at the new hosts
- [ ] Ask IT: OS upgrade, extend root LV with the free 49 GB
