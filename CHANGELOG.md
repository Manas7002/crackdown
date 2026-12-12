# CHANGELOG

## 0.9.0 - Browser extension (claude.ai in Chrome / Edge)
- New `extension/` folder: a Manifest V3 browser extension that watches claude.ai tabs for the "Stop" button and tells the app when Claude is writing a reply.
- New `src/main/browser-bridge.js`: a small local server on 127.0.0.1:17923 that receives those reports. It only accepts requests from browser extensions (not from web pages) and carries no personal data, just busy / not busy.
- The tracker now has a third source, "browser", next to "detector" (desktop app) and "manual". Either one being busy starts the timer. The "Auto-detect Claude being slow" switch controls both.
- Tray menu: new "Browser:" status line and "Open browser extension folder". The installer now copies the extension folder next to the app (extraResources).
- Sleep/resume also resets the browser status.
- Extension popup: connection status, number of Claude tabs, a "Debug this tab" button and an editable stop-button pattern, so a changed claude.ai layout can be fixed without new code.
- New tests: test/browser-bridge.test.js (origin check, state timing, server rules).

## 0.8.1 - Phase 6 (icons)
- App icon: the user's own picture (whole-face crop, rounded corners). Files: build/icon.ico (16-256 px) for Windows, build/icon.png (1024 px) for macOS.
- Tray icon: the same picture, plain (not sharpened), in 16/24/32/48 px (assets/tray*.png).

## 0.8.0 - Phase 6 (packaging)
- electron-builder setup: Windows NSIS installer (per-user, choose folder, Start menu entry, run after finish, keeps settings on uninstall) and macOS dmg/zip for Intel and Apple silicon.
- Detector scripts are now read from app.asar.unpacked in the installed app (PowerShell and osascript cannot read inside an archive).
- Windows uninstaller removes the "start at login" registry entry; app id and login-item name are set explicitly.
- macOS app is menu-bar only (LSUIElement) and declares why it needs Automation/Accessibility.
- GitHub Actions workflow builds the Windows and macOS installers and attaches them to a release on version tags.
- package.json now declares electron and electron-builder; package-lock.json is included.
- Tray menu shows the version. New scripts: dist:dir, dist:win, dist:mac.
- BUILD_AND_INSTALL.md added.
- Product renamed to **Crackdown** (user's choice): installer Crackdown-Setup-<version>.exe, app id com.crackdown.app, log file crackdown.log, settings folder named "Crackdown".
- App icon: awaiting the user's own picture; builds use the default Electron icon until then.

## 0.7.0 - Phase 5 (testing)
- Built-in self-test: tray item "Run self-test (plays every scene)" and `npm run selftest` play all scenes at 2x and report frame timing per scene (OK / CHOPPY / FAIL).
- Command-line options for automated testing: --self-test, --self-test-speed=N, --capture-dir=FOLDER.
- Tray icon creation is now failure-safe (the app keeps running if the tray cannot be created).
- TEST_PLAN.md: what was tested and by whom, plus Windows and macOS checklists.
- Verified in a real Electron run (Linux, virtual display): all scenes, frame timing, crash recovery, log and settings files.

## 0.6.0 - Phase 4 (refinement, no visual changes)
- The overlay window stays hidden between scenes (zero idle GPU cost, never in the way of full-screen video) and is shown only while a scene plays.
- New tray option "Show on screen": main screen (default) or the screen with the mouse pointer. Handles screens with different scaling and screens being plugged in or removed.
- Sleep/resume: stale "busy" timers are discarded and the watcher is restarted, so a whip cannot fire from a timer that ran through sleep.
- Self-healing: a crashed overlay is rebuilt (up to 5 times); a scene that throws is stopped and releases the overlay; a scene stuck for 20 s is force-hidden.
- Detector: lowered process priority and adaptive polling (waits longer when a scan is slow) on Windows and macOS.
- Log file (crackdown.log, rotates at 500 KB) with scene plays, detector states, errors and per-scene frame timing (average and worst frame ms).
- Tray item renamed "Open settings and log folder".
- Tests: 39 total, including an engine test that runs every scene to completion with a fake canvas.

## 0.5.0 - Phase 3c (visuals, third drop)
- New scene "ULTIMATE WORLD DESTROYER": red button, meteor, one slow warm wash (no strobing), shockwave rings, screen cracks, BOOM!!!.
- New scene "Duel against Claude": 3-2-1 countdown, whip crack, an orange Claude figure loses its hat and says it is typing.
- New scene "Jurassic Whip": line-art T-rex stomps across the bottom with dust puffs, the whip figure rides its head and cracks the whip.
- All seven scenes are now in the tray menu and the random-mode list.
- Wording in these three scenes is mine (not in the reel): "Last warning, Claude!", "Too slow, Claude.", "BOOM!!!", "3 / 2 / 1", "Fine, fine, I'm typing!", "Giddy up, Claude!".

## 0.4.0 - Phase 3b (visuals, second drop)
- New scene "Request air strike": TAKE COVER!!! bubble, figure ducks, three olive bombers cross the screen dropping bombs, fireballs with smoke and sparks below.
- New sounds: explosion boom and plane whoosh (synthesized), under the same Sound effects toggle.
- Optional: put a bomber.png (side view, nose right, transparent) in src/overlay/assets/ to replace the drawn bomber.

## 0.3.0 - Phase 3a (visuals, first drop)
- Scene engine: transparent full-screen canvas, one scene at a time, speed control, hand-drawn line style.
- Scenes: Whip, Call reinforcements, MEGA ULTRA GIGA WHIP CRACK (glow, lasso loop, starburst, screen cracks).
- Auto mode picks a random scene (never the same twice in a row; never overlapping).
- Figure colors follow system dark mode (black in light mode, white in dark mode), with an Auto / Black / White override.
- Sound effects (synthesized whip crack, no audio files) with an on/off toggle.
- Tray menu: scenes, scenes in random mode, Random events, Speech bubbles, Sound effects, Faster/Slower, Figure color.
- New settings saved: randomEvents, speechBubbles, soundEffects, speed, figureColor, disabledScenes.
- Placeholder badge removed.

## 0.2.0 - Phase 2
- Saved settings (settings.json) with validation and safe writes.
- Tray: "Whip after" presets, plain-language detector status, start at login (installed app only), open settings location.
- Idle grace period: a brief idle reading no longer resets the timer; no whip fires right after Claude finishes.
- Detector watcher auto-restarts if it crashes; gives up after repeated failures and says so in the tray.
- Tests: 11 tracker, 6 settings/status, 4 detector.

## 0.1.0 - Phase 1
- Electron scaffold: transparent click-through overlay, tray, hotkeys, BusyTracker, Windows UI Automation detector (verified), macOS detector (untested), placeholder badge.
