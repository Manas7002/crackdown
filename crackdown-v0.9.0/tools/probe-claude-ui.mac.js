// macOS feasibility probe (JXA). Run with:
//   osascript -l JavaScript tools/probe-claude-ui.mac.js Claude > idle.txt
// Lists every button the Accessibility API can see in the Claude window, plus scan time.
// Run once while Claude is IDLE and once while it is GENERATING, then compare.

ObjC.import('Foundation');

function run(argv) {
  const processName = argv[0] || 'Claude';
  const systemEvents = Application('System Events');

  const processNames = systemEvents.processes.name();
  if (processNames.indexOf(processName) === -1) {
    return "Process '" + processName + "' not running. Is Claude open?";
  }
  const windows = systemEvents.processes.byName(processName).windows();
  if (windows.length === 0) {
    return "Process '" + processName + "' has no window.";
  }

  const startTime = Date.now();
  const elements = windows[0].entireContents();
  const lines = [];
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
      let name = '';
      let description = '';
      try { name = elements[i].name() || ''; } catch (error) { name = ''; }
      try { description = elements[i].description() || ''; } catch (error) { description = ''; }
      lines.push("Button: '" + name + "'  Description='" + description + "'");
    }
  }
  const elapsed = Date.now() - startTime;
  lines.push('Total elements: ' + elements.length);
  lines.push('Total buttons: ' + buttonCount);
  lines.push('Scan time (ms): ' + elapsed);
  return lines.join('\n');
}
