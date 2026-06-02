# bug-capture

Press a hotkey → screenshot → draw on it + dictate a note (Wispr Flow) → one click
creates a Linear issue in **DealDesk** with the annotated image attached, and opens
the new issue in your browser.

```
[hotkey] → capture.sh ── screencapture → ~/.bugcapture/current.png
                       └─ opens http://localhost:7788

  ┌───────────────┬──────────────┐
  │ canvas + draw │ notes + btn  │ ──create──► Linear issue ──► opens issue URL
  │ pen/arrow/box │ (Wispr Flow) │
  └───────────────┴──────────────┘
```

## One-time setup

### 1. Linear API key
Linear → **Settings → Security & access → Personal API keys → New API key**.
Copy `.env.example` to `.env` and paste it in:

```bash
cp .env.example .env
# edit .env, set LINEAR_API_KEY=lin_api_...
```

`LINEAR_TEAM_ID` is already set to DealDesk.

### 2. Run the always-on server (launchd)
```bash
cp com.nathaniel.bugcapture.plist ~/Library/LaunchAgents/
launchctl load ~/Library/LaunchAgents/com.nathaniel.bugcapture.plist
```
Logs: `~/.bugcapture/server.log`. To restart after editing code:
```bash
launchctl kickstart -k gui/$(id -u)/com.nathaniel.bugcapture
```
(Or just run `bun run server.ts` in a terminal while testing.)

### 3. Make the capture script executable
```bash
chmod +x capture.sh
```

### 4. Bind a hotkey
**macOS Shortcuts (no install):**
1. Open the **Shortcuts** app → new shortcut → add **Run Shell Script**.
2. Script: `/Users/nathanieltsung/bug-capture/capture.sh`  (Shell: `/bin/bash`).
3. Shortcut details (ⓘ) → **Add Keyboard Shortcut** → e.g. `⌃⌥⌘ B`.

The first run will ask for **Screen Recording** permission (for `screencapture`) — allow it.

_Alternatives:_ a Raycast Script Command pointing at `capture.sh`, or Hammerspoon
`hs.hotkey.bind`.

## Using it
1. Hit the hotkey → drag a region (or press **Space** for a window; **Esc** cancels).
2. The window opens with the shot on the left. Draw with **pen / arrow / box**, pick a
   color, **undo** / **clear** as needed.
3. Click into the notes box (it's autofocused) and dictate with Wispr Flow. The **first
   line becomes the issue title**.
4. **Create task** (or ⌘↵). The issue opens in a new tab.

If Linear errors, the page shows why and **keeps your drawing + notes** so you can retry.

## Layout
| File | What it does |
|------|--------------|
| `capture.sh` | screenshot → save to `~/.bugcapture/current.png` → open the UI |
| `server.ts` | Bun server: serves UI, `POST /create` → Linear |
| `public/index.html` | two-pane draw + notes UI |
| `com.nathaniel.bugcapture.plist` | keeps the server alive at login |
| `.env` | `LINEAR_API_KEY`, `LINEAR_TEAM_ID`, `PORT` |

Annotated captures are archived under `~/.bugcapture/capture-<timestamp>.png`.
