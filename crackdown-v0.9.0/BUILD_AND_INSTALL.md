# BUILD_AND_INSTALL

Product name: "Crackdown". App id: `com.crackdown.app` (change both before the first public release; changing the id later breaks upgrades).

## 1. Installing (for anyone who just wants to use it)

### Windows
1. Run `Crackdown-Setup-<version>.exe`.
2. Windows may show a blue "Windows protected your PC" box because the installer is not signed. Click **More info**, then **Run anyway**.
3. Pick the folder (or keep the default), click Install, then Finish. A grey icon appears in the tray (click the **^** arrow near the clock if hidden).
4. Start menu entry: "Crackdown".

### macOS
1. Open the `.dmg` (pick the `arm64` file for Apple-silicon Macs, `x64` for Intel) and drag Crackdown into Applications.
2. First launch: right-click the app -> **Open** -> **Open** (the app is not notarized). If macOS says it is "damaged", run `xattr -cr "/Applications/Crackdown.app"` in Terminal once, then open it again.
3. Allow **Accessibility** when asked (System Settings -> Privacy & Security -> Accessibility). The app needs it to notice when Claude is busy. Without it, only the manual timer and the tray scenes work.

### Uninstalling
- Windows: Settings -> Apps -> Crackdown -> Uninstall. This also removes the "start at login" entry.
- macOS: quit from the menu bar icon, drag the app from Applications to the Bin.
- Your settings and log are kept by default so a reinstall remembers them. To remove them too, delete the folder:
  - Windows: `%APPDATA%\Crackdown`
  - macOS: `~/Library/Application Support/Crackdown`
  (tray menu -> "Open settings and log folder" opens it).

## 2. Building the Windows installer on your laptop
1. Install Node.js LTS.
2. In the project folder: `npm install` (first time only; downloads Electron and the build tool).
3. `npm test` (all tests should pass).
4. `npm run dist:win`. The first build downloads extra tools (several minutes).
5. The installer is `dist\Crackdown-Setup-<version>.exe`.

To check the packaged app without making an installer: `npm run dist:dir`, then run the .exe inside `dist\win-unpacked`.

If the build stops with "Cannot create symbolic link ... required privilege is not held": turn on **Developer Mode** (Settings -> System -> For developers) or run the terminal as Administrator, then build again.

## 3. Building the Mac installer (free, using GitHub)
You do not need a Mac for this. GitHub builds it on a Mac in the cloud.
1. Create a free account at github.com and click **New repository** (private is fine). Name it e.g. `crackdown`.
2. In VS Code open the project folder, then in the terminal:
   ```
   git init
   git add .
   git commit -m "first version"
   git branch -M main
   git remote add origin https://github.com/<your-username>/crackdown.git
   git push -u origin main
   ```
   (`package-lock.json` must be included. `node_modules` and `dist` are ignored automatically.)
3. On github.com open the repository -> **Actions** tab -> **Build installers** -> **Run workflow**.
4. After about 10-15 minutes open the finished run and download the artifacts: `installers-windows-latest` (the .exe) and `installers-macos-latest` (the .dmg and .zip files).
5. To publish them as a GitHub Release, push a version tag: `git tag v0.8.0` then `git push origin v0.8.0`. The workflow attaches the files to the release.

## 4. Updating and rebuilding
1. Change the code.
2. `npm test` and `npm run selftest`.
3. Raise `version` in `package.json` and add a note to `CHANGELOG.md`.
4. Build again (section 2 and/or 3). People install the new file over the old one; settings are kept.

## 5. Signing, warnings and platform limits (no way around these without paying)
- **Windows**: an unsigned installer triggers the SmartScreen box described above. A code-signing certificate costs roughly 100-400 USD per year; it reduces but may not fully remove warnings at first.
- **macOS**: removing the "unidentified developer" step needs an Apple Developer account (99 USD per year) for signing and notarization.
- The app has only been run by its developer on Windows (and in a Linux test setup). macOS behavior is untested until someone with a Mac runs it (see `TEST_PLAN.md`).
- Exclusive full-screen games cannot be drawn over by any overlay.

## 6. Troubleshooting
- Nothing appears after install: look for the grey tray icon; open the log (tray -> "Open settings and log folder", file `crackdown.log`).
- Status says "Claude app not found": open the Claude desktop app (the browser version is not watched).
- Status says "buttons cannot be read" or "Needs Accessibility permission": see section 1 (macOS) or use the manual timer (Ctrl+Alt+S).
- A scene looks wrong or stutters: run tray -> "Run self-test" and send `crackdown.log`.

## 7. Changing the icon later
- App icon: replace `build/icon.png` (square, at least 1024 px) and `build/icon.ico` (a multi-size ICO, 16-256 px), then rebuild.
- Tray icon: replace `assets/tray.png` (16 px) and its larger versions `tray@1.5x.png` (24), `tray@2x.png` (32), `tray@3x.png` (48).
- The icon ships inside the installer, so everyone who gets the app sees it. Use pictures you have the right to distribute.


## 4. Browser extension (for claude.ai in Chrome or Edge)
The desktop detector only sees the Claude desktop app. For claude.ai in a browser tab, install the extension that comes with Crackdown. Crackdown must be running.

1. Tray menu -> **Open browser extension folder** (in the project it is the `extension` folder).
2. In Chrome or Edge open `chrome://extensions` (Edge: `edge://extensions`) and switch on **Developer mode**.
3. Click **Load unpacked** and pick that `extension` folder. Keep the folder where it is: the browser reads it from there.
4. Open claude.ai and click the extension's icon. It should say "Crackdown app: connected".
5. In the tray menu the line **Browser:** should say "extension connected", and "Claude is working in the browser" while a reply is being written.

If the status says "not running", start Crackdown. If it stays "idle" while Claude is writing, open the popup on the claude.ai tab and click **Debug this tab**, then send me what it prints.

Notes: the extension talks to Crackdown on 127.0.0.1 port 17923 only. It does not read your chats; it only checks whether the Stop button is on the page. Firefox is not supported yet.
