// Collects "busy" reports from all claude.ai tabs and forwards one combined answer to the
// Crackdown desktop app, which listens on 127.0.0.1 only.

const ENDPOINT = 'http://127.0.0.1:17923/state';
const TAB_FRESH_MS = 6000; // a tab that has not reported for this long no longer counts

const tabStates = new Map(); // tabId -> { busy, at }
let appReachable = false;

function anyTabBusy() {
  const now = Date.now();
  let busy = false;
  tabStates.forEach((entry, tabId) => {
    if (now - entry.at > TAB_FRESH_MS) {
      tabStates.delete(tabId);
    } else if (entry.busy) {
      busy = true;
    }
  });
  return busy;
}

async function report() {
  try {
    const response = await fetch(ENDPOINT, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-Crackdown': '1' },
      body: JSON.stringify({ busy: anyTabBusy() })
    });
    appReachable = response.ok;
  } catch (error) {
    appReachable = false; // the desktop app is not running
  }
  return appReachable;
}

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.type === 'claude-state' && sender.tab) {
    tabStates.set(sender.tab.id, { busy: message.busy === true, at: Date.now() });
    report();
    return false;
  }
  if (message.type === 'get-status') {
    report().then((reachable) => {
      sendResponse({ appReachable: reachable, busy: anyTabBusy(), claudeTabs: tabStates.size });
    });
    return true; // answer arrives asynchronously
  }
  return false;
});

chrome.tabs.onRemoved.addListener((tabId) => {
  tabStates.delete(tabId);
});
