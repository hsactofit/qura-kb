#!/bin/bash
# Adds the CRM's service keys to the Mac mini, from your own Mac.
#
#   set-keys.sh            ask for each key, save them on the server, restart the CRM
#   set-keys.sh --status   only show which keys are set
#
# Typing is hidden. Keys travel through SSH's input, so they are not in the shell history, in a process list or in a
# file on this Mac. Nothing new is deployed: the running version restarts with the new keys. If it does not come up
# healthy, the old settings are put back.
#
# QURA_SSH_HOST picks another server (default: minim1, from ~/.ssh/config).
set -uo pipefail

HOST="${QURA_SSH_HOST:-minim1}"
KEYS="SMARTFLO_API_TOKEN SMARTFLO_WEBHOOK_SECRET SMARTFLO_CALLER_ID SMARTFLO_TEST_CALL_KEY ELEVENLABS_API_KEY ANTHROPIC_API_KEY"

about() {
  case "$1" in
    SMARTFLO_API_TOKEN)      echo "Smartflo API token (calling)" ;;
    SMARTFLO_WEBHOOK_SECRET) echo "Smartflo webhook secret (type new to make one)" ;;
    SMARTFLO_CALLER_ID)      echo "Number customers see (only if the account has several)" ;;
    SMARTFLO_TEST_CALL_KEY)  echo "Smartflo test call key (Click to Call Support API, pointing to a voicemail)" ;;
    ELEVENLABS_API_KEY)      echo "ElevenLabs key (turns recordings into text)" ;;
    ANTHROPIC_API_KEY)       echo "Claude API key (reviews the calls)" ;;
  esac
}

die() { echo "$*" >&2; exit 1; }

status() {
  ssh -n -o ConnectTimeout=10 "$HOST" 'f="${QURA_ROOT:-$HOME/qura-server}/env/crm-server.env"; [ -f "$f" ] || exit 3
    for k in '"$KEYS"'; do grep -q "^$k=." "$f" && echo "  set      $k" || echo "  not set  $k"; done'
}

# Runs on the server. Reads KEY=value lines from its input.
REMOTE='
set -uo pipefail
umask 077
source "${QURA_ROOT:-$HOME/qura-server}/repos/qura-kb/infra/scripts/lib.sh" || exit 1
env="$QURA_ROOT/env/crm-server.env"; new="$env.new"; old="$env.bak"
lock="$QURA_STATE_DIR/deploy.lock"; waited=0
until mkdir "$lock" 2>/dev/null; do
  [ "$waited" -ge 600 ] && { echo "A deploy is still running. Nothing was changed; try again later."; exit 1; }
  [ "$waited" = 0 ] && echo "Waiting for a running deploy to finish..."
  sleep 5; waited=$((waited + 5))
done
trap "rm -rf \"$lock\" \"$new\"" EXIT
# Replaces a key where it stands, adds it at the end if it is missing, leaves every other line alone.
awk -F= '\''NR == FNR { v[$1] = $0; next }
  $1 in v { if (!seen[$1]++) print v[$1]; next }
  { print }
  END { for (k in v) if (!(k in seen)) print v[k] }'\'' - "$env" > "$new" && [ -s "$new" ] || { echo "Could not write the settings. Nothing was changed."; exit 1; }
cp -p "$env" "$old" && mv "$new" "$env" || { echo "Could not save the settings."; exit 1; }
restart() {
  compose up -d --no-build --no-deps --force-recreate crm-server >/dev/null 2>&1 || return 1
  for _ in $(seq 48); do
    [ "$(docker inspect -f "{{.State.Health.Status}}" "$(compose ps -q crm-server 2>/dev/null)" 2>/dev/null)" = healthy ] && return 0
    sleep 5
  done
  return 1
}
echo "Saved. Restarting the CRM server..."
if restart; then rm -f "$old"; echo "The CRM server is healthy."; exit 0; fi
mv "$old" "$env"
echo "It did not start with the new keys, so the old settings are back."
restart && echo "The CRM server is healthy again." || echo "The CRM server is still not healthy. Check it on the server."
exit 1
'

echo "Server: $HOST"
status || die "Cannot read the settings on $HOST. Check that this works: ssh $HOST"
[ "${1:-}" = "--status" ] && exit 0
[ $# -eq 0 ] || die "Unknown option: $1"

echo
echo "Paste each key and press Enter. Press Enter alone to leave one as it is. Nothing shows while you type."
lines=""; names=""; made=""
for key in $KEYS; do
  while :; do
    printf '\n%s\n  %s: ' "$(about "$key")" "$key"
    # -n: without it the macOS terminal cuts a pasted line at 1024 characters.
    IFS= read -rsn 8192 value || die "
Stopped. Nothing was changed."
    echo
    value="$(printf '%s' "$value" | tr -d '[:space:]')"
    [ -z "$value" ] && { echo "  left as it is"; break; }
    if [ "$key" = SMARTFLO_WEBHOOK_SECRET ] && [ "$value" = new ]; then value="$(openssl rand -hex 32)"; made="$value"; fi
    # Docker Compose would change $, quotes and # inside a value. No real key has them, so it is a wrong paste.
    case "$value" in *[!A-Za-z0-9._~+/=:@-]*) echo "  That has characters a key does not have. Paste it again."; continue ;; esac
    if [ "$key" = ANTHROPIC_API_KEY ] && [ "${value#sk-ant-}" = "$value" ]; then echo "  A Claude API key starts with sk-ant-. Paste it again."; continue; fi
    echo "  got it (${#value} characters)"
    lines="$lines$key=$value"$'\n'; names="$names $key"
    break
  done
done

[ -n "$names" ] || { echo; echo "Nothing to change."; exit 0; }
printf '\nThis saves%s on %s and restarts the CRM for a few seconds.\nGo ahead? [y/N] ' "$names" "$HOST"
read -r answer || answer=""
case "$answer" in y|Y|yes) ;; *) echo "Nothing was changed."; exit 0 ;; esac

printf '%s' "$lines" | ssh -o ConnectTimeout=10 "$HOST" "bash -c $(printf '%q' "$REMOTE")" || die "Not finished. See the message above."
echo; status
if [ -n "$made" ]; then
  if command -v pbcopy >/dev/null; then printf '%s' "$made" | pbcopy; echo; echo "The new webhook secret is on your clipboard. Paste it into the webhooks in Smartflo now."; fi
fi
