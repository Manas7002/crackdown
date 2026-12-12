// Central defaults. Users can override the timing values and hotkeys in settings.json
// (see settings.js). Change defaults here, not inside the logic files.
module.exports = {
  // Auto-whip timing (defaults)
  thresholdSeconds: 10, // how long Claude must be busy before the first whip
  repeatSeconds: 6, // gap between further whips while still busy
  maxLevel: 3, // escalation cap (level meaning is decided later, in Phase 3)
  idleGraceSeconds: 2, // a brief "idle" reading shorter than this does not reset the timer
  tickMs: 500, // how often the tracker checks the clock

  // Detection of "Claude is busy" in the Claude desktop app (Windows and macOS)
  detector: {
    processName: { win32: 'claude', darwin: 'Claude' }, // process name per OS (Windows: without .exe)
    stopButtonPattern: 'stop|stopp|anhalten', // regex matched against button names
    pollIntervalMs: 1000,
    restartDelayMs: 2000, // wait before restarting a crashed watcher script
    maxRestarts: 5 // consecutive failed restarts before giving up
  },

  hotkeys: {
    whipNow: 'Control+Alt+W',
    toggleManualTimer: 'Control+Alt+S'
  },

  overlayDurationMs: 1500
};
