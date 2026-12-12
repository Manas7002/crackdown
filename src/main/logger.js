// Tiny file logger. Logging must never crash the app, so every failure is swallowed.
const fs = require('fs');
const path = require('path');

const MAX_BYTES = 500 * 1024;

function rotateIfNeeded(filePath) {
  let size = 0;
  try {
    size = fs.statSync(filePath).size;
  } catch (error) {
    return; // file does not exist yet
  }
  if (size > MAX_BYTES) {
    const oldPath = filePath + '.old';
    try {
      fs.rmSync(oldPath, { force: true });
    } catch (error) {
      // ignore
    }
    fs.renameSync(filePath, oldPath);
  }
}

function createLogger(filePath) {
  function write(level, message) {
    const flat = String(message).replace(/\r?\n/g, ' | ');
    const line = new Date().toISOString() + ' [' + level + '] ' + flat + '\n';
    try {
      fs.mkdirSync(path.dirname(filePath), { recursive: true });
      rotateIfNeeded(filePath);
      fs.appendFileSync(filePath, line, 'utf8');
    } catch (error) {
      // logging must never break the app
    }
  }
  return {
    info: (message) => write('info', message),
    warn: (message) => write('warn', message),
    error: (message) => write('error', message)
  };
}

module.exports = { createLogger };
