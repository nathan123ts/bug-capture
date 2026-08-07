#!/bin/bash
# bug-capture installer: sets up .env, the always-on launchd server, and prints
# the hotkey options. Safe to re-run (e.g. after editing .env or pulling updates).
set -euo pipefail
cd "$(dirname "$0")"

BUN="$(command -v bun || true)"
if [ -z "$BUN" ]; then
  echo "bun not found — install it first:  curl -fsSL https://bun.sh/install | bash"
  exit 1
fi

if [ ! -f .env ]; then
  cp .env.example .env
  echo "Created .env — open it and set LINEAR_API_KEY and REPORTER_NAME, then re-run ./install.sh"
  exit 0
fi
if grep -q "lin_api_xxxx" .env; then
  echo ".env still has the placeholder LINEAR_API_KEY — set a real key, then re-run ./install.sh"
  exit 1
fi

chmod +x capture.sh
mkdir -p "$HOME/.bugcapture" "$HOME/Library/LaunchAgents"

LABEL="com.bugcapture"
PLIST="$HOME/Library/LaunchAgents/$LABEL.plist"
cat > "$PLIST" <<EOF
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
  <key>Label</key>
  <string>$LABEL</string>
  <key>ProgramArguments</key>
  <array>
    <string>$BUN</string>
    <string>run</string>
    <string>$PWD/server.ts</string>
  </array>
  <key>WorkingDirectory</key>
  <string>$PWD</string>
  <key>RunAtLoad</key>
  <true/>
  <key>KeepAlive</key>
  <true/>
  <key>StandardOutPath</key>
  <string>$HOME/.bugcapture/server.log</string>
  <key>StandardErrorPath</key>
  <string>$HOME/.bugcapture/server.log</string>
</dict>
</plist>
EOF

# Replace any previous install (including the legacy label).
launchctl bootout "gui/$(id -u)/com.nathaniel.bugcapture" 2>/dev/null || true
rm -f "$HOME/Library/LaunchAgents/com.nathaniel.bugcapture.plist"
launchctl bootout "gui/$(id -u)/$LABEL" 2>/dev/null || true
launchctl bootstrap "gui/$(id -u)" "$PLIST"

echo "Server installed and running (logs: ~/.bugcapture/server.log)."
echo "Now bind a hotkey to $PWD/capture.sh — see 'Bind a hotkey' in README.md."
