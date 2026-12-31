#!/bin/zsh
cd -- "${0:A:h}" || exit 1
export PATH="/opt/homebrew/bin:/usr/local/bin:$PATH"
if command -v npm >/dev/null; then
  export NODE_PATH="$(npm root -g)/npm/node_modules"
fi
node tablette.mjs || read -k 1 '?Appuie sur une touche pour fermer.'
