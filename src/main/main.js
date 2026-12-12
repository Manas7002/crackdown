const {
  app, BrowserWindow, Tray, Menu, globalShortcut, screen, nativeImage, shell, nativeTheme, ipcMain, powerMonitor, dialog
} = require('electron');
const fs = require('fs');
const path = require('path');
const config = require('./config');
const { BusyTracker } = require('./busy-tracker');
const { ClaudeUiDetector } = require('./detector');
const { BrowserBridge } = require('./browser-bridge');
const {
  buildDefaultSettings, loadSettings, saveSettings, SPEED_STEPS
} = require('./settings');
const { describeStatus, describeBrowserStatus } = require('./status-text');
const { SCENES, getSceneIds } = require('./scenes');
const { buildPool, pickScene } = require('./scene-picker');
const { createLogger } = require('./logger');

// Lets the overlay play sound without a click inside it.
app.commandLine.appendSwitch('autoplay-policy', 'no-user-gesture-required');

const APP_ID = 'com.crackdown.app'; // must match build.appId in package.json
const LOGIN_ITEM_NAME = 'Crackdown'; // registry value name on Windows (removed by the uninstaller)
const THRESHOLD_CHOICES = [5, 10, 20, 30];
const SCENE_TIMEOUT_MS = 20000; // safety: assume a scene is over after this long
const SHOW_DELAY_MS = 120; // let the window move and show before the scene starts
const MAX_OVERLAY_RESTARTS = 5;

// Command-line switches (used for automated testing):
//   --self-test                 play every scene, print the result, then quit
//   --self-test-speed=2         speed used by --self-test (default 2)
//   --capture-dir=<folder>      during a self-test, save screenshots of the overlay there
const SELF_TEST_MODE = process.argv.indexOf('--self-test') !== -1;
const CAPTURE_DIR = readArgValue('--capture-dir=');
const SELF_TEST_SPEED = Number(readArgValue('--self-test-speed=')) || 2;

let overlayWindow = null;
let overlayReady = false;
let overlayRestarts = 0;
let tray = null;
let tracker = null;
let detector = null;
let bridge = null;
let browserStatus = 'not-connected';
let tickTimer = null;
let settings = null;
let settingsPath = '';
let logger = null;
let manualTimerRunning = false;
let detectorStatus = 'starting';
let scenePlaying = false;
let sceneStartedAt = 0;
let playToken = 0;
let lastSceneId = '';
let selfTestRunning = false;
let lastPerformance = null;
let captureCounter = 0;

main();

function main() {
  const gotLock = app.requestSingleInstanceLock();
  if (!gotLock) {
    app.quit();
    return;
  }
  app.whenReady().then(onReady);
  // Keep running in the tray even though the overlay is the only window.
  app.on('window-all-closed', () => {});
  app.on('will-quit', onWillQuit);
  process.on('uncaughtException', (error) => {
    log('error', 'uncaught exception: ' + (error && error.stack));
  });
}

function onReady() {
  if (process.platform === 'win32') {
    app.setAppUserModelId(APP_ID);
  }
  if (process.platform === 'darwin' && app.dock) {
    app.dock.hide(); // tray-only app on macOS
  }

  logger = createLogger(path.join(app.getPath('userData'), 'crackdown.log'));
  log('info', 'started, version ' + app.getVersion() + ', ' + process.platform);

  settingsPath = path.join(app.getPath('userData'), 'settings.json');
  settings = loadSettings(settingsPath, buildDefaultSettings(config));
  persistSettings(); // creates the file on first run and repairs bad values
  if (app.isPackaged) {
    app.setLoginItemSettings({ openAtLogin: settings.startAtLogin, name: LOGIN_ITEM_NAME });
  }

  ipcMain.on('scene-finished', endScene);
  ipcMain.on('scene-performance', (event, summary) => {
    lastPerformance = summary;
    log('info', 'scene ' + summary.sceneId + ' speed ' + summary.speed + 'x: ' + summary.frames +
      ' frames, avg ' + summary.avgFrameMs + ' ms, worst ' + summary.worstFrameMs + ' ms');
  });

  tracker = new BusyTracker(buildTrackerOptions(), () => Date.now());
  createOverlayWindow();
  createTray();
  registerHotkeys();
  startDetection();
  startBrowserBridge();
  tickTimer = setInterval(onTick, config.tickMs);

  powerMonitor.on('resume', onResume);
  screen.on('display-removed', onDisplayChanged);
  screen.on('display-metrics-changed', onDisplayChanged);

  if (SELF_TEST_MODE) {
    runSelfTestFromCommandLine();
  }
}

function onWillQuit() {
  globalShortcut.unregisterAll();
  if (tickTimer !== null) {
    clearInterval(tickTimer);
  }
  if (detector !== null) {
    detector.stop();
  }
  if (bridge !== null) {
    bridge.stop();
  }
}

function log(level, message) {
  if (level === 'error') {
    console.error(message);
  } else {
    console.log(message);
  }
  if (logger !== null) {
    if (level === 'error') {
      logger.error(message);
    } else if (level === 'warn') {
      logger.warn(message);
    } else {
      logger.info(message);
    }
  }
}

// ---------- settings ----------

function buildTrackerOptions() {
  return {
    thresholdSeconds: settings.thresholdSeconds,
    repeatSeconds: settings.repeatSeconds,
    maxLevel: settings.maxLevel,
    idleGraceSeconds: config.idleGraceSeconds
  };
}

function persistSettings() {
  try {
    saveSettings(settingsPath, settings);
  } catch (error) {
    log('error', 'could not save settings: ' + error.message);
  }
}

function changeSetting(key, value) {
  settings[key] = value;
  persistSettings();
  updateTray();
}

function setThreshold(seconds) {
  settings.thresholdSeconds = seconds;
  persistSettings();
  tracker.updateOptions(buildTrackerOptions());
  updateTray();
}

function setAutoEnabled(enabled) {
  settings.autoEnabled = enabled;
  persistSettings();
  applyDetectorSignal();
  applyBrowserSignal();
  updateTray();
}

function setStartAtLogin(enabled) {
  settings.startAtLogin = enabled;
  persistSettings();
  if (app.isPackaged) {
    app.setLoginItemSettings({ openAtLogin: enabled, name: LOGIN_ITEM_NAME });
  }
  updateTray();
}

function changeSpeed(direction) {
  let index = SPEED_STEPS.indexOf(settings.speed);
  if (index === -1) {
    index = SPEED_STEPS.indexOf(1);
  }
  index = index + direction;
  if (index < 0) {
    index = 0;
  }
  if (index > SPEED_STEPS.length - 1) {
    index = SPEED_STEPS.length - 1;
  }
  changeSetting('speed', SPEED_STEPS[index]);
}

function toggleSceneInRandomPool(sceneId, included) {
  const disabled = [];
  for (let i = 0; i < settings.disabledScenes.length; i++) {
    if (settings.disabledScenes[i] !== sceneId) {
      disabled.push(settings.disabledScenes[i]);
    }
  }
  if (!included) {
    disabled.push(sceneId);
  }
  changeSetting('disabledScenes', disabled);
}

// ---------- overlay window ----------

// The overlay window stays hidden between scenes (no GPU cost, never in the way of
// full-screen video) and is shown only while a scene plays.
function createOverlayWindow() {
  const bounds = screen.getPrimaryDisplay().bounds;
  overlayReady = false;
  const windowOptions = {
    x: bounds.x,
    y: bounds.y,
    width: bounds.width,
    height: bounds.height,
    show: false,
    transparent: true,
    frame: false,
    resizable: false,
    movable: false,
    focusable: false,
    skipTaskbar: true,
    hasShadow: false,
    alwaysOnTop: true,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      backgroundThrottling: false
    }
  };
  if (process.platform === 'darwin') {
    windowOptions.type = 'panel'; // lets the overlay sit above full-screen apps on macOS
  }
  const window = new BrowserWindow(windowOptions);
  overlayWindow = window;
  window.setAlwaysOnTop(true, 'screen-saver');
  if (process.platform === 'darwin') {
    window.setVisibleOnAllWorkspaces(true, { visibleOnFullScreen: true });
  }
  window.setIgnoreMouseEvents(true, { forward: true }); // click-through
  window.webContents.once('did-finish-load', () => {
    overlayReady = true;
    log('info', 'overlay ready');
  });
  window.webContents.on('render-process-gone', (event, details) => {
    log('error', 'overlay renderer gone: ' + details.reason);
    overlayReady = false;
    scenePlaying = false;
    restartOverlay();
  });
  window.loadFile(path.join(__dirname, '..', 'overlay', 'overlay.html'));
}

function restartOverlay() {
  if (overlayRestarts >= MAX_OVERLAY_RESTARTS) {
    log('error', 'overlay crashed too many times, giving up');
    return;
  }
  overlayRestarts = overlayRestarts + 1;
  if (overlayWindow !== null && !overlayWindow.isDestroyed()) {
    overlayWindow.destroy();
  }
  setTimeout(createOverlayWindow, 500);
}

function pickDisplay() {
  if (settings.displayMode === 'cursor') {
    return screen.getDisplayNearestPoint(screen.getCursorScreenPoint());
  }
  return screen.getPrimaryDisplay();
}

function positionOverlay() {
  if (overlayWindow === null || overlayWindow.isDestroyed()) {
    return;
  }
  const bounds = pickDisplay().bounds;
  // Set twice: on Windows, moving between screens with different scaling can need a second pass.
  overlayWindow.setBounds(bounds);
  overlayWindow.setBounds(bounds);
}

function onDisplayChanged() {
  if (!scenePlaying) {
    positionOverlay();
  }
}

// ---------- scenes ----------

// Light mode: black figures. Dark mode: white figures. "figureColor" can force one.
function resolveColors() {
  let useWhite = false;
  if (settings.figureColor === 'white') {
    useWhite = true;
  }
  if (settings.figureColor === 'auto' && nativeTheme.shouldUseDarkColors) {
    useWhite = true;
  }
  if (useWhite) {
    return { ink: '#f5f5f5', paper: '#1e1e20' };
  }
  return { ink: '#141414', paper: '#ffffff' };
}

function endScene() {
  scenePlaying = false;
  if (overlayWindow !== null && !overlayWindow.isDestroyed()) {
    overlayWindow.hide();
  }
}

// Returns true if the scene started, false if it could not (overlay not ready, or another scene playing).
function playScene(sceneId, source, options) {
  if (selfTestRunning && source === 'auto') {
    return false; // the self-test has the overlay to itself
  }
  if (!overlayReady || overlayWindow === null || overlayWindow.isDestroyed()) {
    return false;
  }
  if (scenePlaying && Date.now() - sceneStartedAt < SCENE_TIMEOUT_MS) {
    return false; // scenes never overlap
  }
  scenePlaying = true;
  sceneStartedAt = Date.now();
  lastSceneId = sceneId;
  playToken = playToken + 1;
  const token = playToken;
  log('info', 'play scene ' + sceneId + ' (' + source + ')');

  const colors = resolveColors();
  let speed = settings.speed;
  if (options && options.speed) {
    speed = options.speed;
  }
  const request = {
    sceneId: sceneId,
    source: source,
    speed: speed,
    bubbles: settings.speechBubbles,
    sound: settings.soundEffects,
    ink: colors.ink,
    paper: colors.paper
  };

  positionOverlay();
  overlayWindow.setAlwaysOnTop(true, 'screen-saver');
  overlayWindow.showInactive();
  setTimeout(() => {
    if (token === playToken && overlayWindow !== null && !overlayWindow.isDestroyed()) {
      overlayWindow.webContents.send('play-scene', request);
    }
  }, SHOW_DELAY_MS);
  setTimeout(() => {
    if (token === playToken && scenePlaying) {
      log('warn', 'scene ' + sceneId + ' timed out, hiding overlay');
      endScene();
    }
  }, SCENE_TIMEOUT_MS);
  return true;
}

function chooseAutoScene() {
  if (!settings.randomEvents) {
    return 'whip';
  }
  const pool = buildPool(getSceneIds(), settings.disabledScenes);
  return pickScene(pool, lastSceneId, Math.random());
}

// ---------- tray ----------

function createTray() {
  try {
    const icon = nativeImage.createFromPath(path.join(__dirname, '..', '..', 'assets', 'tray.png'));
    tray = new Tray(icon);
    updateTray();
  } catch (error) {
    log('error', 'could not create tray icon: ' + error.message);
    tray = null;
  }
}

function buildSceneItems() {
  const items = [];
  for (let i = 0; i < SCENES.length; i++) {
    const scene = SCENES[i];
    items.push({ label: scene.label, click: () => playScene(scene.id, 'tray') });
  }
  return items;
}

function buildScenePoolMenu() {
  const items = [];
  for (let i = 0; i < SCENES.length; i++) {
    const scene = SCENES[i];
    items.push({
      label: scene.label,
      type: 'checkbox',
      checked: settings.disabledScenes.indexOf(scene.id) === -1,
      click: (menuItem) => toggleSceneInRandomPool(scene.id, menuItem.checked)
    });
  }
  return items;
}

function buildRadioMenu(choices, currentValue, settingKey) {
  const items = [];
  for (let i = 0; i < choices.length; i++) {
    const choice = choices[i];
    items.push({
      label: choice.label,
      type: 'radio',
      checked: currentValue === choice.value,
      click: () => changeSetting(settingKey, choice.value)
    });
  }
  return items;
}

function buildFigureColorMenu() {
  return buildRadioMenu([
    { value: 'auto', label: 'Auto (follow system dark mode)' },
    { value: 'black', label: 'Always black' },
    { value: 'white', label: 'Always white' }
  ], settings.figureColor, 'figureColor');
}

function buildDisplayMenu() {
  return buildRadioMenu([
    { value: 'primary', label: 'Main screen' },
    { value: 'cursor', label: 'Screen with the mouse pointer' }
  ], settings.displayMode, 'displayMode');
}

function buildThresholdMenu() {
  const items = [];
  let currentIsPreset = false;
  for (let i = 0; i < THRESHOLD_CHOICES.length; i++) {
    if (THRESHOLD_CHOICES[i] === settings.thresholdSeconds) {
      currentIsPreset = true;
    }
  }
  if (!currentIsPreset) {
    items.push({
      label: 'Custom: ' + settings.thresholdSeconds + ' seconds (from settings file)',
      enabled: false
    });
  }
  for (let i = 0; i < THRESHOLD_CHOICES.length; i++) {
    const seconds = THRESHOLD_CHOICES[i];
    items.push({
      label: seconds + ' seconds',
      type: 'radio',
      checked: settings.thresholdSeconds === seconds,
      click: () => setThreshold(seconds)
    });
  }
  return items;
}

function buildLoginItem() {
  if (!app.isPackaged) {
    return { label: 'Start at login (installed app only)', enabled: false };
  }
  return {
    label: 'Start at login',
    type: 'checkbox',
    checked: settings.startAtLogin,
    click: (menuItem) => setStartAtLogin(menuItem.checked)
  };
}

function updateTray() {
  if (tray === null) {
    return;
  }
  const slowestIndex = 0;
  const fastestIndex = SPEED_STEPS.length - 1;
  const speedIndex = SPEED_STEPS.indexOf(settings.speed);

  const template = [];
  const sceneItems = buildSceneItems();
  for (let i = 0; i < sceneItems.length; i++) {
    template.push(sceneItems[i]);
  }
  template.push({ label: 'Scenes in random mode', submenu: buildScenePoolMenu() });
  template.push({ type: 'separator' });
  template.push({
    label: 'Random events',
    type: 'checkbox',
    checked: settings.randomEvents,
    click: (menuItem) => changeSetting('randomEvents', menuItem.checked)
  });
  template.push({
    label: 'Speech bubbles',
    type: 'checkbox',
    checked: settings.speechBubbles,
    click: (menuItem) => changeSetting('speechBubbles', menuItem.checked)
  });
  template.push({
    label: 'Sound effects',
    type: 'checkbox',
    checked: settings.soundEffects,
    click: (menuItem) => changeSetting('soundEffects', menuItem.checked)
  });
  template.push({ label: 'Speed: ' + settings.speed + 'x', enabled: false });
  template.push({
    label: 'Faster',
    enabled: speedIndex < fastestIndex,
    click: () => changeSpeed(1)
  });
  template.push({
    label: 'Slower',
    enabled: speedIndex > slowestIndex,
    click: () => changeSpeed(-1)
  });
  template.push({ label: 'Figure color', submenu: buildFigureColorMenu() });
  template.push({ label: 'Show on screen', submenu: buildDisplayMenu() });
  template.push({ type: 'separator' });
  template.push({
    label: 'Auto-detect Claude being slow',
    type: 'checkbox',
    checked: settings.autoEnabled,
    click: (menuItem) => setAutoEnabled(menuItem.checked)
  });
  template.push({ label: 'Whip after', submenu: buildThresholdMenu() });
  template.push({ label: 'Status: ' + describeStatus(detectorStatus), enabled: false });
  template.push({ label: 'Browser: ' + describeBrowserStatus(browserStatus), enabled: false });
  template.push({ label: 'Open browser extension folder', click: openExtensionFolder });
  template.push({ type: 'separator' });
  template.push(buildLoginItem());
  template.push({ label: 'Run self-test (plays every scene)', enabled: !selfTestRunning, click: onSelfTestClicked });
  template.push({ label: 'Open settings and log folder', click: () => shell.showItemInFolder(settingsPath) });
  template.push({ type: 'separator' });
  template.push({ label: 'Crackdown version ' + app.getVersion(), enabled: false });
  template.push({ label: 'Quit', click: () => app.quit() });

  tray.setContextMenu(Menu.buildFromTemplate(template));

  let tooltip = 'Crackdown';
  if (manualTimerRunning) {
    tooltip = tooltip + ' (manual timer running)';
  }
  tray.setToolTip(tooltip);
}

// ---------- hotkeys ----------

function registerHotkeys() {
  const whipOk = globalShortcut.register(settings.hotkeys.whipNow, () => playScene('whip', 'hotkey'));
  const timerOk = globalShortcut.register(settings.hotkeys.toggleManualTimer, toggleManualTimer);
  if (!whipOk) {
    log('error', 'could not register hotkey: ' + settings.hotkeys.whipNow);
  }
  if (!timerOk) {
    log('error', 'could not register hotkey: ' + settings.hotkeys.toggleManualTimer);
  }
}

function toggleManualTimer() {
  manualTimerRunning = !manualTimerRunning;
  tracker.setSourceBusy('manual', manualTimerRunning);
  updateTray();
}

// ---------- detection ----------

function startDetection() {
  detector = new ClaudeUiDetector(config.detector);
  detector.on('state', onDetectorState);
  detector.start();
}

function onDetectorState(state) {
  detectorStatus = state;
  log('info', 'detector state: ' + state);
  applyDetectorSignal();
  updateTray();
}

// Feeds the tracker from the latest detector state and the auto-detect switch.
function applyDetectorSignal() {
  applySource('detector', detectorStatus === 'busy');
}

// Same for the browser extension (claude.ai in Chrome or Edge).
function applyBrowserSignal() {
  applySource('browser', browserStatus === 'busy');
}

function applySource(sourceName, isBusy) {
  if (!settings.autoEnabled) {
    tracker.setSourceBusy(sourceName, false);
    return;
  }
  if (isBusy) {
    tracker.setSourceBusy(sourceName, true);
  } else {
    tracker.setSourceBusy(sourceName, false, true); // with idle grace period
  }
}

function startBrowserBridge() {
  bridge = new BrowserBridge({}, () => Date.now());
  bridge.on('state', onBrowserState);
  bridge.start();
}

function onBrowserState(state) {
  if (state === 'busy' || state === 'idle' || browserStatus !== state) {
    log('info', 'browser state: ' + state);
  }
  browserStatus = state;
  applyBrowserSignal();
  updateTray();
}

// In the installed app the extension folder sits next to app.asar (see extraResources).
function extensionFolder() {
  if (app.isPackaged) {
    return path.join(process.resourcesPath, 'extension');
  }
  return path.join(__dirname, '..', '..', 'extension');
}

function openExtensionFolder() {
  shell.openPath(extensionFolder());
}

// After sleep, any "busy" timer from before is stale. Forget it and restart the watcher
// so it reports the real state again.
function onResume() {
  log('info', 'system resumed: resetting timers and restarting the detector');
  tracker.resetAll();
  manualTimerRunning = false;
  detectorStatus = 'starting';
  browserStatus = 'not-connected'; // the bridge keeps running and reports the real state again within seconds
  if (detector !== null) {
    detector.removeAllListeners('state');
    detector.stop();
  }
  startDetection();
  updateTray();
}

function onTick() {
  const whipEvent = tracker.tick();
  if (whipEvent !== null) {
    playScene(chooseAutoScene(), 'auto');
  }
}

// ---------- self-test ----------

function readArgValue(prefix) {
  for (let i = 0; i < process.argv.length; i++) {
    if (process.argv[i].indexOf(prefix) === 0) {
      return process.argv[i].substring(prefix.length);
    }
  }
  return '';
}

function wait(milliseconds) {
  return new Promise((resolve) => setTimeout(resolve, milliseconds));
}

async function waitUntil(testFunction, timeoutMs) {
  const startedAt = Date.now();
  while (Date.now() - startedAt < timeoutMs) {
    if (testFunction()) {
      return true;
    }
    await wait(100);
  }
  return false;
}

async function captureFrame(label) {
  if (CAPTURE_DIR === '' || overlayWindow === null || overlayWindow.isDestroyed()) {
    return;
  }
  try {
    const image = await overlayWindow.webContents.capturePage();
    fs.mkdirSync(CAPTURE_DIR, { recursive: true });
    captureCounter = captureCounter + 1;
    fs.writeFileSync(path.join(CAPTURE_DIR, label + '-' + captureCounter + '.png'), image.toPNG());
  } catch (error) {
    log('error', 'capture failed: ' + error.message);
  }
}

// Plays every scene one after another and collects the frame timing each one reports.
async function runSelfTest(speed) {
  selfTestRunning = true;
  updateTray();
  const results = [];
  const sceneIds = getSceneIds();
  await waitUntil(() => overlayReady, 15000);
  for (let i = 0; i < sceneIds.length; i++) {
    const sceneId = sceneIds[i];
    lastPerformance = null;
    const started = await waitUntil(() => playScene(sceneId, 'selftest', { speed: speed }), 10000);
    let captureTimer = null;
    if (started && CAPTURE_DIR !== '') {
      captureTimer = setInterval(() => captureFrame(sceneId), 700);
    }
    let finished = false;
    if (started) {
      finished = await waitUntil(() => !scenePlaying, 40000);
    }
    if (captureTimer !== null) {
      clearInterval(captureTimer);
    }
    results.push({ sceneId: sceneId, started: started, finished: finished, performance: lastPerformance });
  }
  selfTestRunning = false;
  updateTray();
  return results;
}

function judgeResult(result) {
  if (!result.started) {
    return { ok: false, text: 'did not start' };
  }
  if (!result.finished || result.performance === null) {
    return { ok: false, text: 'did not finish' };
  }
  const performance = result.performance;
  let note = 'smooth';
  let ok = true;
  if (performance.avgFrameMs > 25) {
    note = 'CHOPPY (under 40 fps on average)';
    ok = false;
  } else if (performance.worstFrameMs > 150) {
    note = 'smooth, with one stutter';
  }
  return {
    ok: ok,
    text: 'avg ' + performance.avgFrameMs + ' ms, worst ' + performance.worstFrameMs + ' ms: ' + note
  };
}

function summarizeResults(results) {
  const lines = [];
  let allOk = true;
  for (let i = 0; i < results.length; i++) {
    const verdict = judgeResult(results[i]);
    if (!verdict.ok) {
      allOk = false;
    }
    let mark = 'OK   ';
    if (!verdict.ok) {
      mark = 'FAIL ';
    }
    lines.push(mark + results[i].sceneId + ': ' + verdict.text);
  }
  return { allOk: allOk, lines: lines };
}

async function onSelfTestClicked() {
  if (selfTestRunning) {
    return;
  }
  log('info', 'self-test started from the tray');
  const results = await runSelfTest(2);
  const summary = summarizeResults(results);
  for (let i = 0; i < summary.lines.length; i++) {
    log('info', 'self-test ' + summary.lines[i]);
  }
  let dialogType = 'info';
  if (!summary.allOk) {
    dialogType = 'warning';
  }
  dialog.showMessageBox({
    type: dialogType,
    title: 'Crackdown self-test',
    message: 'Self-test finished (scenes ran at 2x speed).',
    detail: summary.lines.join('\n') + '\n\nFrame time: about 16 ms is smooth (60 fps).'
  });
}

async function runSelfTestFromCommandLine() {
  const results = await runSelfTest(SELF_TEST_SPEED);
  const summary = summarizeResults(results);
  for (let i = 0; i < summary.lines.length; i++) {
    console.log(summary.lines[i]);
  }
  let verdict = 'PASS';
  if (!summary.allOk) {
    verdict = 'FAIL';
  }
  console.log('SELFTEST_RESULT ' + verdict + ' ' + JSON.stringify({ allOk: summary.allOk, lines: summary.lines }));
  let exitCode = 0;
  if (!summary.allOk) {
    exitCode = 1;
  }
  app.exit(exitCode);
}
