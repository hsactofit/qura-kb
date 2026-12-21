#!/usr/bin/env bash
# Deploy one Qura service image on the PSEB server. Images only, no source code here.
#   deploy.sh <uat|prod> <client-server|crm-server> <image-tag>
# Called by the self-hosted runner after `docker login ghcr.io`. Steps:
#   pull image -> dump qura_main -> switch the tag in .env -> start -> wait for healthy
#   -> on failure switch back to the previous tag (the DB dump stays for a manual restore).
set -euo pipefail

ENV_NAME="${1:?env}"; SVC="${2:?service}"; TAG="${3:?tag}"
case "$ENV_NAME" in uat|prod) ;; *) echo "bad env $ENV_NAME" >&2; exit 2 ;; esac
case "$SVC" in
  client-server) VAR=CLIENT_SERVER_TAG ;;
  crm-server)    VAR=CRM_SERVER_TAG ;;
  *) echo "bad service $SVC" >&2; exit 2 ;;
esac
[[ "$TAG" =~ ^[A-Za-z0-9._-]+$ ]] || { echo "bad tag" >&2; exit 2; }

ROOT=/opt/qura
DIR="$ROOT/$ENV_NAME"
LOG="$ROOT/logs/deploy.log"
cd "$DIR"
exec 9>"$DIR/.deploy.lock"; flock 9

log() { echo "$(date -u +%FT%TZ) $ENV_NAME $SVC $*" | tee -a "$LOG"; }
dc() { docker compose --project-directory "$DIR" -f "$DIR/docker-compose.yml" "$@"; }

set_tag() {
  if grep -q "^$VAR=" .env; then sed -i "s|^$VAR=.*|$VAR=$1|" .env; else echo "$VAR=$1" >> .env; fi
}

PREV="$(sed -n "s/^$VAR=//p" .env)"
log "start tag=$TAG prev=${PREV:-none}"

env "$VAR=$TAG" docker compose --project-directory "$DIR" -f "$DIR/docker-compose.yml" pull -q "$SVC"
dc up -d postgres
for i in $(seq 1 30); do
  [ "$(docker inspect -f '{{.State.Health.Status}}' "$(dc ps -q postgres)")" = healthy ] && break; sleep 2
done

mkdir -p "$ROOT/backups/predeploy"
DUMP="$ROOT/backups/predeploy/$ENV_NAME-$SVC-$(date -u +%Y%m%dT%H%M%SZ).dump"
if dc exec -T postgres psql -U postgres -tAc "select 1 from pg_database where datname='qura_main'" | grep -q 1; then
  dc exec -T postgres pg_dump -U postgres -Fc qura_main > "$DUMP"
  log "predeploy dump $(du -h "$DUMP" | cut -f1)"
fi
# keep the last 20 predeploy dumps per env
ls -1t "$ROOT/backups/predeploy/$ENV_NAME-"*.dump 2>/dev/null | tail -n +21 | xargs -r rm -f

wait_healthy() {
  local cid st
  for i in $(seq 1 60); do
    cid="$(dc ps -q "$SVC")"
    st="$(docker inspect -f '{{.State.Health.Status}}' "$cid" 2>/dev/null || echo missing)"
    [ "$st" = healthy ] && return 0
    [ "$st" = unhealthy ] && return 1
    sleep 5
  done
  return 1
}

set_tag "$TAG"
dc up -d --no-deps "$SVC"
if wait_healthy; then
  echo "$TAG $(date -u +%FT%TZ)" > "$DIR/CURRENT-$SVC.txt"
  docker image prune -f >/dev/null
  log "OK live tag=$TAG"
  exit 0
fi

log "FAILED health; last logs:"
dc logs --tail 60 "$SVC" | tee -a "$LOG" || true
if [ -n "$PREV" ] && [ "$PREV" != "$TAG" ]; then
  set_tag "$PREV"
  dc up -d --no-deps "$SVC"
  wait_healthy && log "rolled back to $PREV" || log "rollback to $PREV also unhealthy"
else
  log "no previous tag to roll back to"
fi
exit 1
