# PROJECT_PLAN

Product name: Crackdown (chosen by the user).

## What it is
Desktop overlay for the Claude desktop app. When Claude takes too long, a cartoon whip animation plays on top of the screen. Triggers: automatic (Claude busy past a threshold) and manual (hotkey / tray).

## Reference (3 screenshots of the reel, stills only)
- Transparent overlay drawn over the Claude desktop app (German UI, task-list session).
- Black line-art stick figures; one holds a long whip ("Tipp, tipp, tipp!").
- Many hatted stick figures with bubbles ("Jawohl, Chef!", "Bin da!"), "knall!!" pops, orange burst marks.
- Impact frame: "Das war fuer dich, Claude!", red "MEGA ULTRA GIGA KNALL!!!", orange starburst, crack lines across the window.
- NOT visible in stills: timing, motion, sound, dismissal, exact escalation rules.
- All visual details are reference notes only until approved.

## Architecture
- Electron main process: transparent, always-on-top, click-through overlay window (primary display), tray, global hotkeys.
- BusyTracker (pure logic, unit tested): turns "busy" signals into whip events with escalation level.
- Detector (Windows): long-running PowerShell reads the Claude window via UI Automation and reports busy/idle. Fallback: manual timer hotkey.
- Overlay renderer: placeholder badge now; real animation in Phase 3 after visual approval.

## Detection strategy (no Claude Code / Cowork hooks available)
1. UI Automation (Windows) / Accessibility via osascript (macOS): busy = a "Stop" style button exists in the Claude window. Feasibility NOT yet confirmed on the real app (Phase 1 spike).
2. Manual timer hotkey (Ctrl+Alt+S) as fallback.
3. Possible later: browser extension for claude.ai if UI Automation fails.

## Phases
0 Reference + spec. 1 Architecture/setup + detection spike. 2 Core functionality. 3 Animation/visuals (approval gate). 4 Refinement/performance. 5 Testing. 6 Build/installer. 7 Docs/release.

## Phase 3 scenes (approved design, built in drops)
Reference: screen recording of the reel (menu-bar menu with scenes, air strike with bombers, reinforcements, MEGA ULTRA GIGA finale). No usable audio in the recording.
- 3a built: Whip, Call reinforcements, MEGA ULTRA GIGA.
- 3b built: Air strike (illustrated bombers drawn in code; optional user-supplied licensed PNG).
- 3c built (inventions, approved by user): Ultimate World Destroyer, Duel against Claude, Jurassic Whip.
- Auto mode: random scene, no immediate repeat, no overlap. English text. Dark-mode aware colors. Sound on every whip crack (toggle).

## Phase 4 (built): refinement without visual changes
Hidden overlay between scenes, "Show on screen" option, sleep/resume handling, crash and scene-error recovery, adaptive detector polling, log file with frame timing.

## Phase 6 (built): packaging
electron-builder (NSIS for Windows, dmg/zip for macOS), asar unpack for detector scripts, uninstall cleanup, GitHub Actions for the Mac build, BUILD_AND_INSTALL.md. Open: final app icon, tray icon and product name (user decision).
