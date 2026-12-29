#!/bin/sh
# Sets up Daymark on this machine. Run it again to update: your answers and your data are kept.
#   ./setup.sh                              asks what it needs
#   ./setup.sh --local                      this computer and the network around it, no questions
#   ./setup.sh --domain daymark.example.com on the internet, with HTTPS
#   ./setup.sh --demo                       the demo only: no accounts, nothing saved
set -eu
cd "$(dirname "$0")"

say() { printf '%s\n' "$*"; }
stop() { printf '%s\n' "$*" >&2; exit 1; }
kept() { [ -f .env ] && sed -n "s/^$1=//p" .env | tail -n 1 || true; }

mode='' domain=''
while [ $# -gt 0 ]; do
  case $1 in
    --local) mode=local ;;
    --demo) mode=demo ;;
    --domain) [ $# -gt 1 ] || stop 'Say which: --domain daymark.example.com'; mode=domain; domain=$2; shift ;;
    -h|--help) sed -n '2,6s/^# \{0,1\}//p' "$0"; exit 0 ;;
    *) stop "I do not know $1. See ./setup.sh --help" ;;
  esac
  shift
done

works() { "$1" info >/dev/null 2>&1 && "$1" compose version >/dev/null 2>&1; }
if works docker; then engine=docker
elif works podman; then engine=podman
elif command -v docker >/dev/null 2>&1; then stop 'Docker is installed but not running, or you may not use it. Start it and try again.'
else stop 'Daymark runs in a container. Install Docker first: https://docs.docker.com/get-docker/'; fi

if [ -z "$mode" ] && [ -f .env ]; then mode=again; say 'Updating. Your earlier answers are in .env.'; fi
if [ -z "$mode" ]; then
  say 'Who should be able to open it?'
  say '  1  People on this network'
  say '  2  Anyone with an account, over the internet (needs a domain that points here)'
  say '  3  Everyone, to try the demo (no accounts, nothing saved)'
  printf 'Choose 1, 2, or 3 [1]: '
  read -r answer || answer=''
  case $answer in
    ''|1) mode=local ;;
    2) mode=domain; printf 'Domain, such as daymark.example.com: '; read -r domain ;;
    3) mode=demo ;;
    *) stop 'That is not one of them.' ;;
  esac
fi

if [ "$mode" != again ]; then
  port=$(kept DAYMARK_PORT); port=${DAYMARK_PORT:-${port:-4330}}
  code=$(kept DAYMARK_SETUP_CODE); [ -n "$code" ] || code=$(od -An -N9 -tx1 /dev/urandom | tr -d ' \n')
  url='' proxy='' bind=${DAYMARK_BIND:-0.0.0.0} profile='' demo=''
  if [ "$mode" = domain ]; then
    domain=$(printf '%s' "$domain" | sed 's|^https\{0,1\}://||; s|/.*$||' | tr 'A-Z' 'a-z')
    printf '%s' "$domain" | grep -Eq '^[a-z0-9-]+(\.[a-z0-9-]+)+$' || stop "$domain is not a domain name."
    url=https://$domain proxy=1 bind=127.0.0.1 profile=https
  fi
  [ "$mode" != demo ] || demo=1
  umask 077
  {
    # Limits somebody set by hand stay as they are.
    if [ -f .env ]; then grep -E '^DAYMARK_(FILE_MB|STORAGE_GB|BACKUPS)=' .env || true; fi
    printf 'DAYMARK_PORT=%s\nDAYMARK_BIND=%s\nDAYMARK_URL=%s\nDAYMARK_PROXY=%s\nDAYMARK_DOMAIN=%s\nDAYMARK_DEMO=%s\nDAYMARK_SETUP_CODE=%s\nCOMPOSE_PROFILES=%s\n' "$port" "$bind" "$url" "$proxy" "$domain" "$demo" "$code" "$profile"
  } > .env.new
  mv .env.new .env
fi

port=$(kept DAYMARK_PORT); port=${port:-4330}
url=$(kept DAYMARK_URL); url=${url:-http://localhost:$port}
say 'Building and starting. The first time takes a few minutes.'
$engine compose up -d --build

tries=0
until $engine compose exec -T daymark wget -qO- http://127.0.0.1:4330/ >/dev/null 2>&1; do
  tries=$((tries + 1))
  [ "$tries" -lt 60 ] || { $engine compose logs --tail 20 daymark; stop 'It did not start. The lines above say why.'; }
  sleep 1
done

say ''
if [ "$(kept DAYMARK_DEMO)" = 1 ]; then say "The demo is at $url"; exit 0; fi
if $engine compose exec -T daymark wget -qO- http://127.0.0.1:4330/api/session | grep -q '"setup":true'; then
  say 'Daymark is running. Open this to name your team and make your account:'
  say "  $url/signin/#setup=$(kept DAYMARK_SETUP_CODE)"
else say "Daymark is up to date at $url"; fi
say "Backups: one a day, the last $(v=$(kept DAYMARK_BACKUPS); printf '%s' "${v:-7}"), in the data volume. Copy one to another machine now and then."
