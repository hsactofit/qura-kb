#!/usr/bin/env bash
# Daily backup of both Qura environments on the PSEB server (cron, root, 02:30).
# Database: pg_dump -Fc of qura_main. Files: tar of the client/crm storage volumes.
# Keeps 8 days in /opt/qura/backups/daily.
set -uo pipefail
ROOT=/opt/qura
OUT="$ROOT/backups/daily"; mkdir -p "$OUT"
DAY="$(date +%F)"
rc=0
for ENV_NAME in uat prod; do
  DIR="$ROOT/$ENV_NAME"
  dc() { docker compose --project-directory "$DIR" -f "$DIR/docker-compose.yml" "$@"; }
  [ -n "$(dc ps -q postgres 2>/dev/null)" ] || continue
  if dc exec -T postgres pg_dump -U postgres -Fc qura_main > "$OUT/$ENV_NAME-$DAY.dump"; then
    echo "$(date -u +%FT%TZ) $ENV_NAME db ok $(du -h "$OUT/$ENV_NAME-$DAY.dump" | cut -f1)"
  else
    echo "$(date -u +%FT%TZ) $ENV_NAME db FAILED"; rc=1
  fi
  for v in client_storage crm_storage; do
    docker volume inspect "qura-${ENV_NAME}_$v" >/dev/null 2>&1 || continue
    docker run --rm -v "qura-${ENV_NAME}_$v":/v:ro -v "$OUT":/out alpine \
      tar -czf "/out/$ENV_NAME-$v-$DAY.tgz" -C /v . || rc=1
  done
done
find "$OUT" -type f -mtime +8 -delete
exit $rc
