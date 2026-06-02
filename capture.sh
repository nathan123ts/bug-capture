#!/bin/bash
# bug-capture: take an interactive screenshot, then open the annotate+notes UI.
# Bind this script to a global hotkey (see README).
set -euo pipefail

PORT="${PORT:-7788}"
DATA_DIR="$HOME/.bugcapture"
SHOT="$DATA_DIR/current.png"
URL="http://localhost:$PORT"

mkdir -p "$DATA_DIR"

# Interactive capture: drag a region, or press Space to grab a window. Esc cancels.
# -o omits the window drop-shadow; -x mutes the camera sound.
if ! screencapture -i -o -x "$SHOT"; then
  exit 0   # user cancelled
fi
# screencapture exits 0 even on Esc but writes nothing — bail if no file.
[ -s "$SHOT" ] || exit 0

# Open in a clean Chrome app window if available, else the default browser.
if [ -d "/Applications/Google Chrome.app" ]; then
  open -na "Google Chrome" --args --app="$URL" >/dev/null 2>&1
else
  open "$URL"
fi
