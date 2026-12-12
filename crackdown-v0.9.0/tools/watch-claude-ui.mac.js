// macOS watcher (JXA). Run with:
//   osascript -l JavaScript tools/watch-claude-ui.mac.js <ProcessName> <StopPattern> <IntervalMs>
// Prints one line whenever the Claude app state changes:
//   busy | idle | no-window | no-ui-tree | no-permission | error
// Needs Accessibility permission for whatever app launches it (Terminal, VS Code, or the Electron app).

ObjC.import('Foundation');

function run(argv) {
  const processName = argv[0] || 'Claude';
  const stopPattern = new RegExp(argv[1] || 'stop|stopp|anhalten', 'i');
  const intervalSeconds = parseInt(argv[2] || '1000', 10) / 1000;

  const currentApp = Application.currentApplication();
  currentApp.includeStandardAdditions = true;

  let lastState = '';
  while (true) {
    const scanStart = Date.now();
    const state = readState(processName, stopPattern);
    const scanSeconds = (Date.now() - scanStart) / 1000;
    if (state !== lastState) {
      writeLine(state);
      lastState = state;
    }
    // If a scan is slow (very long chat), wait longer so the watcher never hogs the CPU.
    let waitSeconds = intervalSeconds;
    if (scanSeconds * 2 > waitSeconds) {
      waitSeconds = scanSeconds * 2;
    }
    currentApp.delay(waitSeconds);
  }
}

function readState(processName, stopPattern) {
  try {
    return getState(processName, stopPattern);
  } catch (error) {
    const message = String(error);
    if (message.indexOf('assistive') !== -1 || message.indexOf('25211') !== -1 || message.indexOf('1719') !== -1) {
      return 'no-permission';
    }
    return 'error';
  }
}

function getState(processName, stopPattern) {
  const systemEvents = Application('System Events');
  const processNames = systemEvents.processes.name();
  if (processNames.indexOf(processName) === -1) {
    return 'no-window';
  }
  const claudeProcess = systemEvents.processes.byName(processName);
  const windows = claudeProcess.windows();
  if (windows.length === 0) {
    return 'no-window';
  }

  const elements = windows[0].entireContents();
  let buttonCount = 0;
  for (let i = 0; i < elements.length; i++) {
    let role = '';
    try {
      role = elements[i].role();
    } catch (error) {
      role = '';
    }
    if (role === 'AXButton') {
      buttonCount = buttonCount + 1;
      const label = readLabel(elements[i]);
      if (stopPattern.test(label)) {
        return 'busy';
      }
    }
  }
  if (buttonCount === 0) {
    return 'no-ui-tree';
  }
  return 'idle';
}

function readLabel(element) {
  let name = '';
  let description = '';
  try {
    name = element.name() || '';
  } catch (error) {
    name = '';
  }
  try {
    description = element.description() || '';
  } catch (error) {
    description = '';
  }
  return name + ' ' + description;
}

function writeLine(text) {
  const data = $(text + '\n').dataUsingEncoding($.NSUTF8StringEncoding);
  $.NSFileHandle.fileHandleWithStandardOutput.writeData(data);
}
