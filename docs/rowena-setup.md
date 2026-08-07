# bug-capture — Setup for Rowena

One-time setup, about 10 minutes. At the end: press **⌘⇧2** anywhere → screenshot → draw on it → type/dictate a note → one click files a Linear ticket into the **Ponico Training** project (DealDesk team).

**You need:** a Mac, and the shared Linear API key from Nathaniel (he'll send it to you securely — never paste it anywhere except your `.env` file).

## 1. Install Bun (the runtime)

Open Terminal and run:

```bash
curl -fsSL https://bun.sh/install | bash
```

Then close and reopen Terminal so `bun` is on your PATH.

## 2. Clone and bootstrap

```bash
git clone https://github.com/nathan123ts/bug-capture.git
cd bug-capture
./install.sh
```

The first run creates a `.env` config file and stops so you can fill it in.

## 3. Fill in your .env

Open `.env` in any editor (e.g. `open -e .env`) and set two lines:

```
LINEAR_API_KEY=lin_api_...   ← the key Nathaniel sends you
REPORTER_NAME=Rowena
```

Leave `LINEAR_TEAM_ID` and `LINEAR_PROJECT_ID` as they are — they already point at the DealDesk team and the Ponico Training project. Tickets will show Nathaniel as the creator (that's how the shared key works); the `REPORTER_NAME` stamp on each ticket is what says it came from you.

## 4. Start the server

```bash
./install.sh
```

Run it again — this time it installs an always-on background server (it starts automatically at login from now on). You should see: `Server installed and running`.

Sanity check: open <http://localhost:7788> — you'll get a "no screenshot captured" style page or the capture UI. Any response means the server is up.

## 5. Bind the ⌘⇧2 hotkey

Using the built-in **Shortcuts** app (no extra software):

1. Open **Shortcuts** → **+** (new shortcut) → search for and add the **Run Shell Script** action.
2. Set the script to (adjust if you cloned somewhere other than your home folder):
   ```
   /Users/<your-username>/bug-capture/capture.sh
   ```
   Shell: `/bin/bash`.
3. Click the shortcut's info button (ⓘ) → **Add Keyboard Shortcut** → press **⌘⇧2**.

## 6. First capture — grant permission

Press **⌘⇧2**. macOS will ask for **Screen Recording** permission the first time — allow it (you may need to press the hotkey once more afterwards). Then:

1. Drag a region (or press **Space** to grab a whole window; **Esc** cancels).
2. A window opens with your screenshot. Draw with **pen / arrow / box**, pick a color, **undo**/**clear** as needed.
3. The notes box is auto-focused — type or dictate (Wispr Flow works great). **The first line becomes the ticket title.**
4. Click **Create task** (or press **⌘↵**). The new Linear ticket opens in a browser tab.

## If something breaks

- **Nothing happens on ⌘⇧2** — check the Shortcuts binding points at the right path, and that Screen Recording permission was granted (System Settings → Privacy & Security → Screen Recording).
- **Page can't connect (localhost:7788)** — restart the server: `launchctl kickstart -k gui/$(id -u)/com.bugcapture`. Logs live at `~/.bugcapture/server.log`.
- **"LINEAR_API_KEY is not set"** — your `.env` didn't save, or the server started before you edited it. Fix `.env`, then run the restart command above.
- **Linear error on Create** — the page shows the reason and keeps your drawing + notes, so fix and retry. If the key was revoked, ask Nathaniel for a new one.

## Later updates

When Nathaniel ships changes:

```bash
cd bug-capture
git pull
./install.sh
```
