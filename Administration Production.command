#!/bin/zsh
set -eu
cd "${0:A:h}"
export PATH="/opt/homebrew/bin:/usr/local/bin:$PATH"
url=http://127.0.0.1:8794
if ! curl --silent --fail "$url/pilotage/data" >/dev/null; then
  npm run admin:prod &
  server=$!
  trap 'kill "$server" 2>/dev/null || true' EXIT
  until curl --silent --fail "$url/pilotage/data" >/dev/null; do
    kill -0 "$server" || exit 1
    sleep 1
  done
fi
open "$url/pilotage/"
if [[ -n "${server:-}" ]]; then wait "$server"; fi
