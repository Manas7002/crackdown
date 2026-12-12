const assert = require('assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
const config = require('../src/main/config');
const { buildDefaultSettings, sanitizeSettings, loadSettings, saveSettings } = require('../src/main/settings');
const { describeStatus } = require('../src/main/status-text');

const defaults = buildDefaultSettings(config);

function makeTempFile() {
  const folder = fs.mkdtempSync(path.join(os.tmpdir(), 'whip-settings-'));
  return path.join(folder, 'nested', 'settings.json');
}

function testMissingFileGivesDefaults() {
  const filePath = makeTempFile();
  assert.deepStrictEqual(loadSettings(filePath, defaults), defaults);
}

function testSaveThenLoadRoundTrip() {
  const filePath = makeTempFile();
  const custom = buildDefaultSettings(config);
  custom.thresholdSeconds = 20;
  custom.autoEnabled = false;
  saveSettings(filePath, custom);
  assert.deepStrictEqual(loadSettings(filePath, defaults), custom);
  assert.strictEqual(fs.existsSync(filePath + '.tmp'), false); // temp file was renamed away
}

function testCorruptFileGivesDefaults() {
  const filePath = makeTempFile();
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  fs.writeFileSync(filePath, '{ this is not json', 'utf8');
  assert.deepStrictEqual(loadSettings(filePath, defaults), defaults);
}

function testBadValuesAreFixedAndClamped() {
  const cleaned = sanitizeSettings({
    thresholdSeconds: 'ten',
    repeatSeconds: 99999,
    maxLevel: 2.7,
    autoEnabled: 'yes',
    startAtLogin: true,
    hotkeys: { whipNow: '   ', toggleManualTimer: 'Control+Alt+K' },
    unknownKey: 123
  }, defaults);
  assert.strictEqual(cleaned.thresholdSeconds, defaults.thresholdSeconds); // wrong type -> default
  assert.strictEqual(cleaned.repeatSeconds, 120); // clamped to max
  assert.strictEqual(cleaned.maxLevel, 2); // floored
  assert.strictEqual(cleaned.autoEnabled, defaults.autoEnabled); // wrong type -> default
  assert.strictEqual(cleaned.startAtLogin, true);
  assert.strictEqual(cleaned.hotkeys.whipNow, defaults.hotkeys.whipNow); // blank -> default
  assert.strictEqual(cleaned.hotkeys.toggleManualTimer, 'Control+Alt+K');
  assert.strictEqual(cleaned.unknownKey, undefined);
}

function testNumbersClampLow() {
  const cleaned = sanitizeSettings({ thresholdSeconds: 0, maxLevel: -4 }, defaults);
  assert.strictEqual(cleaned.thresholdSeconds, 3);
  assert.strictEqual(cleaned.maxLevel, 1);
}

function testSceneSettingsAreCleaned() {
  const cleaned = sanitizeSettings({
    randomEvents: 'no',
    speechBubbles: false,
    soundEffects: 5,
    speed: 1.4,
    figureColor: 'purple',
    disabledScenes: ['mega', 'mega', 42, '', 'x'.repeat(41), 'whip']
  }, defaults);
  assert.strictEqual(cleaned.randomEvents, defaults.randomEvents); // wrong type -> default
  assert.strictEqual(cleaned.speechBubbles, false);
  assert.strictEqual(cleaned.soundEffects, defaults.soundEffects);
  assert.strictEqual(cleaned.speed, 1.5); // snapped to nearest allowed step
  assert.strictEqual(cleaned.figureColor, 'auto'); // unknown value -> default
  assert.deepStrictEqual(cleaned.disabledScenes, ['mega', 'whip']); // duplicates and junk removed
}

function testSpeedSnapsBothWays() {
  assert.strictEqual(sanitizeSettings({ speed: 0.1 }, defaults).speed, 0.5);
  assert.strictEqual(sanitizeSettings({ speed: 99 }, defaults).speed, 2);
  assert.strictEqual(sanitizeSettings({ speed: 'fast' }, defaults).speed, defaults.speed);
}

function testDisplayModeIsCleaned() {
  assert.strictEqual(sanitizeSettings({ displayMode: 'cursor' }, defaults).displayMode, 'cursor');
  assert.strictEqual(sanitizeSettings({ displayMode: 'everywhere' }, defaults).displayMode, 'primary');
  assert.strictEqual(sanitizeSettings({}, defaults).displayMode, 'primary');
}

function testStatusText() {
  assert.strictEqual(describeStatus('busy'), 'Claude is working');
  assert.strictEqual(describeStatus('no-permission'), 'Needs Accessibility permission (macOS)');
  assert.strictEqual(describeStatus('weird-state'), 'Unknown (weird-state)');
}

const tests = [
  testMissingFileGivesDefaults,
  testSaveThenLoadRoundTrip,
  testCorruptFileGivesDefaults,
  testBadValuesAreFixedAndClamped,
  testNumbersClampLow,
  testSceneSettingsAreCleaned,
  testSpeedSnapsBothWays,
  testDisplayModeIsCleaned,
  testStatusText
];
for (let i = 0; i < tests.length; i++) {
  tests[i]();
  console.log('PASS', tests[i].name);
}
console.log('All ' + tests.length + ' tests passed.');
