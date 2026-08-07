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

Requires macOS and [Bun](https://bun.sh) (`curl -fsSL https://bun.sh/install | bash`).

```bash
git clone https://github.com/nathan123ts/bug-capture.git
cd bug-capture
./install.sh          # creates .env from the template
# edit .env — set LINEAR_API_KEY and REPORTER_NAME (see below)
./install.sh          # installs + starts the always-on server (launchd)
```

### The two .env values you must set

- **`LINEAR_API_KEY`** — team members: ask Nathaniel for the **shared DealDesk key**.
  Issues created with it show Nathaniel as the creator, which is expected. (You can
  instead use your own personal API key — Linear → **Settings → Security & access →
  Personal API keys** — if you want issues filed as yourself.)
- **`REPORTER_NAME`** — your name. It's stamped at the bottom of every issue
  (`Reported by <name>`) so we know who actually filed it.

`LINEAR_TEAM_ID` is already set to DealDesk — leave it.

### Bind a hotkey

**macOS Shortcuts (no install):**
1. Open the **Shortcuts** app → new shortcut → add **Run Shell Script**.
2. Script: `<path-to-your-clone>/capture.sh`  (Shell: `/bin/bash`).
3. Shortcut details (ⓘ) → **Add Keyboard Shortcut** → e.g. `⌘⇧2`.

**Hammerspoon** (what Nathaniel uses — ⌘⇧2):
```lua
hs.hotkey.bind({ "cmd", "shift" }, "2", function()
  hs.task.new("/bin/bash", nil, { "-lc", "<path-to-your-clone>/capture.sh" }):start()
end)
```

The first run will ask for **Screen Recording** permission (for `screencapture`) — allow it.

_Also works:_ a Raycast Script Command pointing at `capture.sh`.

### Server management

`install.sh` sets up launchd job `com.bugcapture` (starts at login, auto-restarts).
Logs: `~/.bugcapture/server.log`. To restart after editing code or `.env`:
```bash
launchctl kickstart -k gui/$(id -u)/com.bugcapture
```
(Or just run `bun run server.ts` in a terminal while testing.)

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
| `install.sh` | .env bootstrap + generates/loads the launchd plist for this machine |
| `.env` | `LINEAR_API_KEY`, `REPORTER_NAME`, `LINEAR_TEAM_ID`, `PORT` |

Annotated captures are archived under `~/.bugcapture/capture-<timestamp>.png`.
