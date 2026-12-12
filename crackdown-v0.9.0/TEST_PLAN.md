# TEST_PLAN

Honest record of what was tested, by whom, and what is still open.

## A. Automated tests (run with `npm test`) - 39 tests, all pass
- BusyTracker (12): timing, escalation cap, idle grace, flicker, live threshold, resetAll after sleep.
- Settings and status text (9): defaults, repair of bad values, clamping, speed snapping, display mode, atomic saves.
- Detector (4): output line splitting, restart, give-up after repeated failures, stop.
- Scene picker (6): pool filtering, never repeats the previous scene, edge values.
- Logger (3): levels, newline flattening, rotation, never throws.
- Engine (5): all 7 scenes run to completion with bubbles on and off, speed scaling, a broken scene or broken setup cannot freeze the overlay.

## B. Real Electron run (performed by Claude, Linux container, virtual display, software rendering)
`electron . --self-test --self-test-speed=2 --capture-dir=...`
- App starts, creates settings.json and crackdown.log, overlay window loads (CSP, preload, scripts OK).
- All 7 scenes played through the real app messaging, hide/show cycle worked, every scene finished.
- Frame timing at 1280x720: average 16.7-17.6 ms (60 fps), worst 83 ms (first scene warm-up).
- Screenshots from the real browser engine match the design previews (fonts, gradients, transparency, cracks, bombers).
- Crash recovery: renderer force-crashed, overlay rebuilt automatically, next scene played (78 frames).
- No errors or warnings in the log.
NOT covered by this run: anything specific to Windows or macOS (listed in C and D), real audio output, real GPU.

## B2. Packaged app (performed by Claude, Linux container)
`electron-builder --linux dir` build, then the packaged binary run with `--self-test`:
- app.asar built; tools/ unpacked to app.asar.unpacked; version 0.8.0 reported; all 7 scenes PASS (avg 16.7 ms); no errors in the log.
- NSIS uninstall macro compiled successfully with makensis.
- NOT possible here: building the real Windows installer (needs Windows or Wine) and any macOS build. Those are built on your laptop / GitHub Actions.

## C. Windows checklist (you run this; mark each)
Run `npm run selftest` first. It plays all seven scenes at 2x on your screen and prints one line per scene. Expect "SELFTEST_RESULT PASS".
- [ ] Tray icon appears; right-click menu shows all items.
- [ ] Tray -> "Run self-test (plays every scene)" shows a result box with 7 lines, no FAIL.
- [ ] Each scene plays correctly from the tray; sound plays (crack, boom, whoosh).
- [ ] Auto mode: long Claude reply with 5 s threshold triggers a random scene; scenes never repeat back to back.
- [ ] Dark mode: figures turn white; "Always black" override works.
- [ ] Settings persist across restart (threshold, toggles, speed, figure color).
- [ ] Overlay is click-through (you can click and type in other apps during a scene).
- [ ] Overlay disappears completely between scenes (no stray window, no flicker).
- [ ] Full-screen video keeps playing smoothly before and after a scene.
- [ ] Second monitor: "Screen with the mouse pointer" shows scenes on the right screen. (Skip if one monitor.)
- [ ] Sleep/wake while Claude is busy: no whip from an old timer.
- [ ] Hotkeys: Ctrl+Alt+W plays the whip; Ctrl+Alt+S starts/stops the manual timer.
- [ ] crackdown.log: frame times mostly under 20 ms per scene; no errors.

## D. macOS checklist (needs a Mac and someone to run it; nothing here has been run)
- [ ] `npm start` runs; tray icon appears in the menu bar; Dock icon hidden.
- [ ] Accessibility permission granted to Terminal (dev) or the app; probe script lists Claude's buttons; detector shows idle/busy.
- [ ] `npm run selftest` passes; scenes appear above full-screen apps and on all spaces.
- [ ] Hotkeys (Control+Option+W / S) work.

## E. Known limits
- Exclusive full-screen games cannot be drawn over by any overlay (borderless/windowed full-screen works).
- Scenes play on one screen at a time.
- Detection depends on the Claude app exposing a Stop-style button to accessibility; an app update could change this. The manual timer (Ctrl+Alt+S) is the fallback.

## F. Installer checklist (Windows, you run this on the built .exe)
- [ ] Installer runs (SmartScreen: More info -> Run anyway), lets you choose a folder, finishes, and launches the app.
- [ ] Start menu entry exists; tray icon appears; scenes play; settings.json and crackdown.log appear in %APPDATA%\Crackdown.
- [ ] Tray -> Start at login is available (installed app only); after enabling it and signing out and in, the app starts by itself.
- [ ] Running the installer again (same or newer version) upgrades in place and keeps settings.
- [ ] Uninstall removes the app and the Start menu entry; the "start at login" entry is gone (Task Manager -> Startup apps); settings folder remains.
- [ ] No console window appears at any time.


## Browser extension checklist (Windows or macOS, Chrome or Edge)
- [ ] Load the extension unpacked; popup shows "Crackdown app: connected" on a claude.ai tab.
- [ ] Tray shows "Browser: extension connected" while idle.
- [ ] Ask for a long reply: tray shows "Claude is working in the browser", and a scene fires after the threshold.
- [ ] Press Stop in claude.ai: the status returns to idle within about 8 seconds and no more scenes fire.
- [ ] Close the claude.ai tab during a reply: status returns to idle / not connected within about 10 seconds.
- [ ] Quit Crackdown: popup shows "not running".
- [ ] Voice mode "Stop recording" button does NOT count as busy.
