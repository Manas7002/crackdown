// Turns detector state codes into plain-language text for the tray menu.

const STATUS_TEXT = {
  starting: 'Starting up',
  idle: 'Claude is idle',
  busy: 'Claude is working',
  'no-window': 'Claude app not found (or no window open)',
  'no-ui-tree': 'Claude window found, but its buttons cannot be read',
  'no-permission': 'Needs Accessibility permission (macOS)',
  error: 'Detector error, retrying',
  restarting: 'Detector restarting',
  stopped: 'Detector stopped',
  failed: 'Detector failed to start (use Ctrl+Alt+S manual timer)',
  'unsupported-platform': 'Auto-detect not supported on this OS'
};

function describeStatus(state) {
  if (STATUS_TEXT[state] !== undefined) {
    return STATUS_TEXT[state];
  }
  return 'Unknown (' + state + ')';
}

const BROWSER_STATUS_TEXT = {
  busy: 'Claude is working in the browser',
  idle: 'extension connected',
  'not-connected': 'extension not connected',
  'port-in-use': 'port 17923 is used by another program'
};

function describeBrowserStatus(state) {
  if (BROWSER_STATUS_TEXT[state] !== undefined) {
    return BROWSER_STATUS_TEXT[state];
  }
  return 'Unknown (' + state + ')';
}

module.exports = { describeStatus, describeBrowserStatus };
