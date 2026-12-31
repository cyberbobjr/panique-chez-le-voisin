#!/bin/zsh
set -eu
export PATH="/opt/homebrew/bin:/usr/local/bin:$PATH"
cd "${0:A:h}"
# Le double-clic publie uniquement la version courante.
if [[ $# -eq 0 ]]; then
  set -- --production
fi
exec npm run deploy -- "$@"
