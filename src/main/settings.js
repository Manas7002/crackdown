// Saved user settings (JSON file in the app's user-data folder).
// No Electron code here: the caller passes in the file path, so it is unit testable.

const fs = require('fs');
const path = require('path');

function buildDefaultSettings(config) {
  return {
    thresholdSeconds: config.thresholdSeconds,
    repeatSeconds: config.repeatSeconds,
    maxLevel: config.maxLevel,
    autoEnabled: true,
    startAtLogin: false,
    randomEvents: true,
    speechBubbles: true,
    soundEffects: true,
    speed: 1,
    figureColor: 'auto',
    displayMode: 'primary',
    disabledScenes: [],
    hotkeys: {
      whipNow: config.hotkeys.whipNow,
      toggleManualTimer: config.hotkeys.toggleManualTimer
    }
  };
}

const SPEED_STEPS = [0.5, 0.75, 1, 1.5, 2];
const FIGURE_COLORS = ['auto', 'black', 'white'];
const DISPLAY_MODES = ['primary', 'cursor'];

function cleanNumber(value, minimum, maximum, fallback) {
  if (typeof value !== 'number' || isNaN(value)) {
    return fallback;
  }
  if (value < minimum) {
    return minimum;
  }
  if (value > maximum) {
    return maximum;
  }
  return value;
}

function cleanBoolean(value, fallback) {
  if (typeof value === 'boolean') {
    return value;
  }
  return fallback;
}

// Snaps a number to the closest allowed value.
function cleanNearest(value, allowedValues, fallback) {
  if (typeof value !== 'number' || isNaN(value)) {
    return fallback;
  }
  let best = allowedValues[0];
  for (let i = 1; i < allowedValues.length; i++) {
    if (Math.abs(allowedValues[i] - value) < Math.abs(best - value)) {
      best = allowedValues[i];
    }
  }
  return best;
}

function cleanChoice(value, allowedValues, fallback) {
  if (allowedValues.indexOf(value) !== -1) {
    return value;
  }
  return fallback;
}

function cleanTextList(value) {
  const result = [];
  if (!Array.isArray(value)) {
    return result;
  }
  for (let i = 0; i < value.length && result.length < 20; i++) {
    const item = value[i];
    if (typeof item === 'string' && item.length > 0 && item.length <= 40 && result.indexOf(item) === -1) {
      result.push(item);
    }
  }
  return result;
}

function cleanText(value, fallback) {
  if (typeof value === 'string' && value.trim().length > 0) {
    return value.trim();
  }
  return fallback;
}

// Keeps only known keys, fixes bad types, clamps numbers to safe ranges.
function sanitizeSettings(raw, defaults) {
  let source = {};
  if (raw !== null && typeof raw === 'object') {
    source = raw;
  }
  let rawHotkeys = {};
  if (source.hotkeys !== null && typeof source.hotkeys === 'object') {
    rawHotkeys = source.hotkeys;
  }

  return {
    thresholdSeconds: cleanNumber(source.thresholdSeconds, 3, 300, defaults.thresholdSeconds),
    repeatSeconds: cleanNumber(source.repeatSeconds, 2, 120, defaults.repeatSeconds),
    maxLevel: Math.floor(cleanNumber(source.maxLevel, 1, 5, defaults.maxLevel)),
    autoEnabled: cleanBoolean(source.autoEnabled, defaults.autoEnabled),
    startAtLogin: cleanBoolean(source.startAtLogin, defaults.startAtLogin),
    randomEvents: cleanBoolean(source.randomEvents, defaults.randomEvents),
    speechBubbles: cleanBoolean(source.speechBubbles, defaults.speechBubbles),
    soundEffects: cleanBoolean(source.soundEffects, defaults.soundEffects),
    speed: cleanNearest(source.speed, SPEED_STEPS, defaults.speed),
    figureColor: cleanChoice(source.figureColor, FIGURE_COLORS, defaults.figureColor),
    displayMode: cleanChoice(source.displayMode, DISPLAY_MODES, defaults.displayMode),
    disabledScenes: cleanTextList(source.disabledScenes),
    hotkeys: {
      whipNow: cleanText(rawHotkeys.whipNow, defaults.hotkeys.whipNow),
      toggleManualTimer: cleanText(rawHotkeys.toggleManualTimer, defaults.hotkeys.toggleManualTimer)
    }
  };
}

// Missing or corrupt file -> defaults. Never throws.
function loadSettings(filePath, defaults) {
  let raw = null;
  try {
    raw = JSON.parse(fs.readFileSync(filePath, 'utf8'));
  } catch (error) {
    if (error.code !== 'ENOENT') {
      console.error('[settings] could not read settings, using defaults:', error.message);
    }
    raw = null;
  }
  return sanitizeSettings(raw, defaults);
}

// Writes to a temp file first, then renames, so a crash never leaves a half-written file.
function saveSettings(filePath, settings) {
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  const tempPath = filePath + '.tmp';
  fs.writeFileSync(tempPath, JSON.stringify(settings, null, 2), 'utf8');
  fs.renameSync(tempPath, filePath);
}

module.exports = { buildDefaultSettings, sanitizeSettings, loadSettings, saveSettings, SPEED_STEPS, FIGURE_COLORS };
