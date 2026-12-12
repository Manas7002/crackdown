// Detects whether the Claude desktop app is busy (generating a response).
// Windows: long-running PowerShell script using UI Automation.
// macOS:   long-running osascript (JXA) script using System Events / Accessibility.
// Both print one line whenever the state changes. If the script dies, it is restarted.
// States: busy | idle | no-window | no-ui-tree | no-permission | error
//         | restarting | stopped | failed | unsupported-platform

const { spawn } = require('child_process');
const { EventEmitter } = require('events');
const path = require('path');

// In the installed app the files live inside app.asar, but PowerShell and osascript cannot read
// inside an archive. The build unpacks tools/ next to it, in app.asar.unpacked.
function unpackedPath(filePath) {
  const archive = 'app.asar' + path.sep;
  const unpacked = 'app.asar.unpacked' + path.sep;
  return filePath.replace(archive, unpacked);
}

class ClaudeUiDetector extends EventEmitter {
  constructor(detectorConfig) {
    super();
    this.config = detectorConfig;
    this.child = null;
    this.lineBuffer = '';
    this.stopRequested = false;
    this.restartCount = 0;
    this.restartTimer = null;
  }

  start() {
    this.stopRequested = false;
    this.restartCount = 0;
    this.launch();
  }

  launch() {
    if (process.platform === 'win32') {
      this.startWindows();
      return;
    }
    if (process.platform === 'darwin') {
      this.startMac();
      return;
    }
    this.emit('state', 'unsupported-platform');
  }

  startWindows() {
    const scriptPath = unpackedPath(path.join(__dirname, '..', '..', 'tools', 'watch-claude-ui.ps1'));
    const args = [
      '-NoProfile',
      '-NonInteractive',
      '-ExecutionPolicy', 'Bypass',
      '-File', scriptPath,
      '-ProcessName', this.config.processName.win32,
      '-StopPattern', this.config.stopButtonPattern,
      '-IntervalMs', String(this.config.pollIntervalMs)
    ];
    this.spawnChild('powershell.exe', args);
  }

  startMac() {
    const scriptPath = unpackedPath(path.join(__dirname, '..', '..', 'tools', 'watch-claude-ui.mac.js'));
    const args = [
      '-l', 'JavaScript',
      scriptPath,
      this.config.processName.darwin,
      this.config.stopButtonPattern,
      String(this.config.pollIntervalMs)
    ];
    this.spawnChild('osascript', args);
  }

  spawnChild(command, args) {
    this.lineBuffer = '';
    const child = spawn(command, args, { windowsHide: true });
    this.child = child;

    child.stdout.on('data', (chunk) => this.handleOutput(chunk.toString()));
    child.stderr.on('data', (chunk) => console.error('[detector]', chunk.toString()));
    child.on('error', (error) => {
      console.error('[detector] could not run watcher:', error.message);
      if (this.child === child) {
        this.child = null;
      }
      this.scheduleRestart();
    });
    child.on('exit', () => {
      if (this.child === child) {
        this.child = null;
      }
      this.scheduleRestart();
    });
  }

  scheduleRestart() {
    if (this.stopRequested) {
      this.emit('state', 'stopped');
      return;
    }
    if (this.restartTimer !== null) {
      return; // a restart is already queued
    }
    if (this.restartCount >= this.config.maxRestarts) {
      this.emit('state', 'failed');
      return;
    }
    this.restartCount = this.restartCount + 1;
    this.emit('state', 'restarting');
    this.restartTimer = setTimeout(() => {
      this.restartTimer = null;
      if (!this.stopRequested) {
        this.launch();
      }
    }, this.config.restartDelayMs);
  }

  handleOutput(text) {
    this.lineBuffer = this.lineBuffer + text;
    const lines = this.lineBuffer.split('\n');
    this.lineBuffer = lines.pop();
    for (let i = 0; i < lines.length; i++) {
      const state = lines[i].trim();
      if (state.length > 0) {
        this.restartCount = 0; // the watcher is alive and talking
        this.emit('state', state);
      }
    }
  }

  stop() {
    this.stopRequested = true;
    if (this.restartTimer !== null) {
      clearTimeout(this.restartTimer);
      this.restartTimer = null;
    }
    if (this.child !== null) {
      this.child.kill();
      this.child = null;
    }
  }
}

module.exports = { ClaudeUiDetector, unpackedPath };
