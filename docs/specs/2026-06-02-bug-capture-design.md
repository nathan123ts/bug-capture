# bug-capture — Design Spec

**Date:** 2026-06-02
**Status:** Approved for planning

## Purpose

Capture a bug the moment you see it. One hotkey takes a screenshot, you draw on it
and dictate a note (via Wispr Flow), click once, and a single Linear issue is created
in the **DealDesk** team with the annotated image embedded. The new issue's URL opens
automatically so you can see it.

Standalone tool, lives at `~/bug-capture`, its own git repo. Works without Claude
running — it talks to the Linear API directly.

## User flow

1. Press the global hotkey.
2. `capture.sh` runs `screencapture -i` — you select a region (or hit space for a window).
   The PNG is written to `~/.bugcapture/current.png`, then the app opens at
   `http://localhost:7788`.
3. The page shows two panes:
   - **Left:** the screenshot on an HTML5 `<canvas>`. Draw with **pen / arrow / box**,
     pick a **color**, **undo**, **clear**.
   - **Right:** a **Notes** `<textarea>`, autofocused so Wispr Flow dictation lands in it.
     A **Create task** button.
4. Click **Create task**. The drawing is flattened onto the screenshot and a Linear
   issue is created:
   - **title** = first non-empty line of the notes (fallback: `Bug capture <timestamp>`)
   - **description** = the notes, with the annotated image embedded inline
   - **team** = DealDesk (`3d552d2f-662b-495b-a2d9-08c15ca10488`)
5. On success the browser opens the new issue's Linear URL.

## Architecture

```
[hotkey] → capture.sh ──► screencapture -i → ~/.bugcapture/current.png
                       └► open http://localhost:7788

  Browser (public/index.html)                 Bun server (server.ts, always-on)
  ┌───────────────┬──────────────┐            ├─ GET  /            → index.html
  │ canvas + draw │ notes + btn  │  ── POST ─►├─ GET  /current.png → latest shot
  └───────────────┴──────────────┘   /create  ├─ POST /create      → Linear API
                                               │     1. upload image (fileUpload)
                                               │     2. issueCreate (title, body, team)
                                               │     3. return { url }
  window.open(url) ◄───────────────────────────┘

  launchd LaunchAgent (com.nathaniel.bugcapture.plist) keeps server.ts alive at login.
```

### Components

| File | Responsibility | Depends on |
|------|----------------|------------|
| `capture.sh` | screenshot → save → open app URL | macOS `screencapture`, `open` |
| `server.ts` | serve UI + image; `POST /create` → Linear | Bun, `LINEAR_API_KEY` |
| `public/index.html` | two-pane UI: canvas draw tools + notes + create | browser only |
| `com.nathaniel.bugcapture.plist` | keep server alive across logins | launchd, Bun path |
| `.env` | `LINEAR_API_KEY`, `LINEAR_TEAM_ID` | — |
| `README.md` | setup + hotkey binding instructions | — |

### Drawing (canvas)

- Background = `current.png` drawn to canvas at natural size (scaled to fit viewport).
- Tools: **pen** (freehand), **arrow** (straight line + head), **box** (rectangle).
- Controls: color swatch (default red), **undo** (stack of strokes), **clear**.
- Strokes are kept as objects and re-rendered each frame so undo is clean; on create,
  the composited canvas is exported via `toDataURL('image/png')`.

### Linear integration (`POST /create`)

1. Decode the posted data-URL PNG to bytes.
2. `fileUpload` mutation → get a signed `uploadUrl` + `assetUrl`; PUT the bytes.
3. `issueCreate` with `teamId`, `title`, and `description` (notes + `![bug](assetUrl)`
   appended so the image renders inline).
4. Return `{ url }` from the created issue. Also save a local copy of the annotated
   PNG under `~/.bugcapture/` named by timestamp.

### Error handling

- Linear failure → page shows the error inline and **keeps the drawing + notes** for
  retry. Nothing is lost.
- Empty notes is allowed (timestamp title fallback).
- Missing `current.png` → page shows a clear "no screenshot captured" message.
- Missing/invalid `LINEAR_API_KEY` → server returns a descriptive 500; README covers setup.

## Config / setup (one-time)

- **Linear Personal API key** (Settings → Security & access → Personal API keys) →
  `.env` as `LINEAR_API_KEY`. `LINEAR_TEAM_ID` is pre-filled with DealDesk's id.
- **Hotkey binding** — recommended: macOS **Shortcuts** app, a "Run Shell Script"
  shortcut calling `capture.sh`, with an assigned keyboard shortcut. (Raycast script
  command or Hammerspoon also work; documented in README.)
- **Always-on server** — load the launchd agent once:
  `launchctl load ~/Library/LaunchAgents/com.nathaniel.bugcapture.plist`.

## Out of scope (v1, YAGNI)

- Priority / project pickers (DealDesk only, no sub-projects yet).
- Text annotations, color palette beyond a few swatches.
- Audio attachment (Wispr Flow already turns speech into text).
- Multi-monitor / multi-capture queue.

## Tech notes

- **Bun** (already installed, v1.3.11) — single runtime, no build step. `Bun.serve`.
- Port **7788** (configurable in `.env`).
- No data leaves the machine except the Linear API calls.
