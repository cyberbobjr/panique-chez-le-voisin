#!/bin/zsh
set -eu
export PATH="/opt/homebrew/bin:/usr/local/bin:$PATH"
name=cloudflare-api
url=https://mcp.cloudflare.com/mcp
if codex mcp get "$name" >/dev/null 2>&1; then
  codex mcp get "$name" --json | node -e '
    const cfg = JSON.parse(require("fs").readFileSync(0,"utf8"))
    if (cfg.transport.url !== process.argv[1] || !cfg.enabled) {
      console.error("Configuration Cloudflare existante différente ou désactivée. Aucun changement.")
      process.exit(1)
    }' "$url"
else
  codex mcp add "$name" --url "$url"
fi
if ! codex mcp list --json | node -e '
  const servers = JSON.parse(require("fs").readFileSync(0,"utf8"))
  process.exit(servers.some(s=>s.name===process.argv[1] && s.auth_status==="oauth")?0:1)' "$name"; then
  codex mcp login "$name"
fi
echo "Relance Codex pour charger Cloudflare. Aucune modification DNS effectuée par ce lanceur."
