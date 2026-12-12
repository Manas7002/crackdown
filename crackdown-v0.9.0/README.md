# Crackdown

Desktop overlay that cracks a whip when the Claude desktop app takes too long to answer.
Status: Phase 6 (packaging). See BUILD_AND_INSTALL.md to build and install.

## Run for development
1. Install Node.js (LTS).
2. `npm install --save-dev electron`
3. `npm test` (unit tests)
4. `npm start`
5. `npm run selftest` (plays every scene at 2x on your screen and prints timing; expect PASS)

## Controls
- Tray icon menu: one item per scene, Scenes in random mode, Random events, Speech bubbles, Sound effects, Faster/Slower, Figure color, Show on screen, auto-detect on/off, "Whip after" 5/10/20/30 seconds, status line, start at login (installed app only), open settings and log folder, Quit.
- Hotkeys: Ctrl+Alt+W plays the plain whip scene; Ctrl+Alt+S start/stop manual "Claude is working" timer (Mac: Control+Option).

## Settings
Saved automatically as `settings.json` in the app's user-data folder (tray -> "Open settings file location").
Editable by hand while the app is closed: thresholdSeconds (3-300), repeatSeconds (2-120), maxLevel (1-5), autoEnabled, startAtLogin, randomEvents, speechBubbles, soundEffects, speed (0.5/0.75/1/1.5/2), figureColor (auto/black/white), displayMode (primary/cursor), disabledScenes, hotkeys.
Invalid values are repaired on start.

## Detection
Windows: PowerShell + UI Automation looks for a Stop-style button in the Claude window (verified on Windows).
macOS: osascript + Accessibility (written, NOT yet tested on a Mac).

## Custom bomber image (optional)
Put `bomber.png` in `src/overlay/assets/` (side view, nose pointing right, transparent background). Only use images you are allowed to use. See the README.txt in that folder.

## Log file
`crackdown.log` sits next to `settings.json` (tray -> "Open settings and log folder"). It records scene plays, detector states, errors and frame timing per scene ("avg 16.7 ms" means smooth 60 fps; large "worst" values mean stutter). It rotates at 500 KB. Attach it when reporting a problem.

## Known limits
- Exclusive full-screen games cannot be drawn over by any overlay. Borderless/windowed full-screen works.
- Scenes play on one screen at a time (main screen, or the screen with the mouse pointer).


## claude.ai in the browser
The `extension/` folder is a Chrome/Edge extension that lets Crackdown notice slow replies on claude.ai too. See BUILD_AND_INSTALL.md, section 4.
