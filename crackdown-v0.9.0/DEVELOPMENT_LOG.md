# DEVELOPMENT_LOG

## Current phase
Phase 6 (build, package, installers). Packaging is configured and verified as far as possible here. Waiting for your icon and name choice, and for you to build the Windows installer.

## Completed
- Phases 0-5 approved (last: "good" after Phase 5).
- Phase 6: electron-builder config, asar-unpack fix for detector scripts, NSIS uninstall cleanup, GitHub Actions workflow, lockfile, BUILD_AND_INSTALL.md, version line in tray.

## Files created or modified in Phase 6
New: BUILD_AND_INSTALL.md, build/installer.nsh, .github/workflows/build.yml, package-lock.json
Modified: package.json (0.8.0, build config, devDependencies, scripts), src/main/{main,detector}.js, test/detector.test.js, CHANGELOG.md, TEST_PLAN.md, PROJECT_PLAN.md, README.md

## Decisions
- Per-user Windows install (no admin rights needed), choose-folder installer, settings kept on uninstall.
- macOS: unsigned dmg/zip for x64 and arm64, built on GitHub's Mac runners; menu-bar only.
- App id com.crackdown.app is a placeholder (see BUILD_AND_INSTALL.md).
- Product name "Crackdown" chosen by the user. Do not use "Claude" in the product name. Check that "Crackdown" is free to use before any public release (it is also the name of a well-known game series).
- Settings folder is named after productName ("Crackdown"); development settings saved earlier under the old working-title folder do not carry over.

## Visual decisions
Approved: Phase 3 items (unchanged). Product name: Crackdown (chosen by user). App icon: user's own picture, Option 1 whole-face crop with rounded corners (approved). Tray icon: same picture, plain (not sharpened) version (approved). Only the derived icon files are stored in the project; the original photo is not.

## Test status
Performed (Linux container): 40 unit tests incl. unpacked-path test; packaged Linux build self-test PASS (7/7 scenes, avg 16.7 ms, no log errors); NSIS uninstall macro compiles.
NOT performed: real Windows installer build and install/uninstall (needs your laptop or GitHub Actions); any macOS build or run; the GitHub Actions workflow itself (never run); real audio; signing.

## Bugs
None found in Phase 6. Risk: electron-builder on Windows can fail on symlink privileges (workaround in BUILD_AND_INSTALL.md).

## Remaining
Icon + name decision, tray icon, final icon files; you build and test the Windows installer; GitHub account + Mac build; Phase 7 final docs and release.

## Next approved step
Rebuild with `npm run dist:win` (version 0.8.1), check the icon in the installer, Start menu and tray, and report.
