#!/usr/bin/env bash
# Installs vextab (+ vexflow dependency), jsdom and @napi-rs/canvas (headless rendering)
# into ~/.local/share/vextab and links the vextab2svg CLI into ~/.local/bin.
set -euo pipefail
SCRIPT_DIR=$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd -P)
DEST="$HOME/.local/share/vextab"

export NVM_DIR="${NVM_DIR:-$HOME/.nvm}"
[ -s "$NVM_DIR/nvm.sh" ] && . "$NVM_DIR/nvm.sh"

mkdir -p "$DEST" "$HOME/.local/bin"
cd "$DEST"
[ -f package.json ] || npm init -y >/dev/null
npm install --no-fund --no-audit vextab@7 jsdom @napi-rs/canvas

cp "$SCRIPT_DIR/vextab2svg.mjs" "$DEST/vextab2svg.mjs"
chmod +x "$DEST/vextab2svg.mjs"
ln -sf "$DEST/vextab2svg.mjs" "$HOME/.local/bin/vextab2svg"
echo "Installed. Usage: vextab2svg in.vextab out.svg"
