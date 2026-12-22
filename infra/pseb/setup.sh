#!/usr/bin/env bash
# One-time (idempotent) setup of the Qura stack on the PSEB server, run as root.
# Expects this folder (infra/pseb) plus infra/postgres and infra/env copied to $SRC.
#   SRC=/tmp/qura-pseb bash /tmp/qura-pseb/pseb/setup.sh
# Never overwrites existing secrets (env/*.env) or the per-env .env (image tags).
set -euo pipefail
SRC="${SRC:-/tmp/qura-pseb}"
ROOT=/opt/qura
export NEEDRESTART_MODE=l
# Files copied from a Windows checkout carry CRLF, which breaks the Postgres init scripts.
find "$SRC" -type f -exec sed -i 's/\r$//' {} +

id deploybot >/dev/null 2>&1 || useradd --create-home --shell /bin/bash deploybot
usermod -aG docker deploybot

install -d -m 755 "$ROOT" "$ROOT/bin" "$ROOT/logs" "$ROOT/runners"
install -d -m 750 "$ROOT/backups" "$ROOT/backups/daily" "$ROOT/backups/predeploy"
install -m 755 "$SRC/pseb/bin/deploy.sh" "$SRC/pseb/bin/backup.sh" "$ROOT/bin/"

secret() { openssl rand -hex 32; }

render() { # template out  (fills __SECRET__, __PG_X__, __SHARED_X__)
  local tpl="$1" out="$2" pg="$3" shared="$4" line key val
  : > "$out.tmp"
  while IFS= read -r line || [ -n "$line" ]; do
    while [[ "$line" == *__SECRET__* ]]; do line="${line/__SECRET__/$(secret)}"; done
    while [[ "$line" =~ __PG_([A-Z_]+)__ ]]; do
      key="${BASH_REMATCH[1]}"; val="$(sed -n "s/^$key=//p" "$pg")"; line="${line/__PG_${key}__/$val}"; done
    while [[ "$line" =~ __SHARED_([A-Z_]+)__ ]]; do
      key="${BASH_REMATCH[1]}"; val="$(sed -n "s/^$key=//p" "$shared")"; line="${line/__SHARED_${key}__/$val}"; done
    printf '%s\n' "$line" >> "$out.tmp"
  done < "$tpl"
  mv "$out.tmp" "$out"
}

for ENV_NAME in prod uat; do
  DIR="$ROOT/$ENV_NAME"
  install -d -m 750 "$DIR" "$DIR/env"
  install -d -m 755 "$DIR/postgres" "$DIR/postgres/init"
  install -m 644 "$SRC/pseb/docker-compose.yml" "$DIR/docker-compose.yml"
  install -m 644 "$SRC/postgres/shared-db.sql" "$DIR/postgres/shared-db.sql"
  install -m 755 "$SRC/postgres/init/"*.sh "$DIR/postgres/init/"

  if [ ! -f "$DIR/.env" ]; then
    if [ "$ENV_NAME" = prod ]; then CP=8100; MP=8101; else CP=8200; MP=8201; fi
    printf 'QURA_ENV=%s\nCLIENT_PORT=%s\nCRM_PORT=%s\nCLIENT_SERVER_TAG=\nCRM_SERVER_TAG=\n' \
      "$ENV_NAME" "$CP" "$MP" > "$DIR/.env"
  fi

  E="$DIR/env"
  [ -f "$E/postgres.env" ] || render "$SRC/env/postgres.env.example" "$E/postgres.env" /dev/null /dev/null
  [ -f "$E/shared.env" ]   || render "$SRC/env/shared.env.example"   "$E/shared.env"   /dev/null /dev/null
  if [ ! -f "$E/client-server.env" ]; then
    render "$SRC/env/client-server.env.example" "$E/client-server.env" "$E/postgres.env" "$E/shared.env"
    if [ "$ENV_NAME" = uat ]; then sed -i 's/^QURA_ENVIRONMENT=.*/QURA_ENVIRONMENT=staging/' "$E/client-server.env"; fi
  fi
  [ -f "$E/crm-server.env" ] || render "$SRC/env/crm-server.env.example" "$E/crm-server.env" "$E/postgres.env" "$E/shared.env"
  chmod 600 "$E"/*.env
done

chown -R deploybot:deploybot "$ROOT"
chown -R root:root "$ROOT/bin"

# nginx
install -m 644 "$SRC/pseb/nginx/qura-proxy.conf" /etc/nginx/snippets/qura-proxy.conf
install -m 644 "$SRC/pseb/nginx/qura-tls.conf" /etc/nginx/snippets/qura-tls.conf
mkdir -p /etc/nginx/ssl
if [ ! -f /etc/nginx/ssl/qura-temp.key ]; then
  (umask 077; openssl req -x509 -newkey rsa:2048 -nodes -days 90 -subj "/CN=qurainsure.com" \
    -addext "subjectAltName=DNS:*.qurainsure.com" \
    -keyout /etc/nginx/ssl/qura-temp.key -out /etc/nginx/ssl/qura-temp.crt)
fi
install -m 644 "$SRC/pseb/nginx/qura.conf" /etc/nginx/sites-available/qura.conf
ln -sf /etc/nginx/sites-available/qura.conf /etc/nginx/sites-enabled/qura.conf
nginx -t && systemctl reload nginx

# daily backup 02:30
echo '30 2 * * * root /opt/qura/bin/backup.sh >> /opt/qura/logs/backup.log 2>&1' > /etc/cron.d/qura-backup
chmod 644 /etc/cron.d/qura-backup

# databases
for ENV_NAME in prod uat; do
  (cd "$ROOT/$ENV_NAME" && sudo -u deploybot docker compose up -d postgres)
done
sleep 15
for ENV_NAME in prod uat; do
  echo "== $ENV_NAME"
  docker compose --project-directory "$ROOT/$ENV_NAME" -f "$ROOT/$ENV_NAME/docker-compose.yml" exec -T postgres \
    psql -U postgres -tAc "select string_agg(datname, ',') from pg_database where datname like 'qura%'"
done
