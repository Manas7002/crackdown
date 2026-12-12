const appEl = document.getElementById('app');
const tabsEl = document.getElementById('tabs');
const busyEl = document.getElementById('busy');
const patternEl = document.getElementById('pattern');
const outEl = document.getElementById('out');

function showStatus() {
  chrome.runtime.sendMessage({ type: 'get-status' }, (status) => {
    if (chrome.runtime.lastError || !status) {
      appEl.textContent = 'unknown';
      return;
    }
    appEl.textContent = status.appReachable ? 'connected' : 'not running';
    appEl.className = status.appReachable ? 'ok' : 'bad';
    tabsEl.textContent = String(status.claudeTabs);
    busyEl.textContent = status.busy ? 'writing a reply' : 'idle';
  });
}

chrome.storage.local.get(['stopPattern'], (items) => {
  patternEl.value = (items && items.stopPattern) || '';
});

document.getElementById('save').addEventListener('click', () => {
  chrome.storage.local.set({ stopPattern: patternEl.value.trim() }, () => {
    outEl.hidden = false;
    outEl.textContent = 'Saved.';
  });
});

document.getElementById('debug').addEventListener('click', () => {
  outEl.hidden = false;
  chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
    if (!tabs.length) {
      outEl.textContent = 'No active tab.';
      return;
    }
    chrome.tabs.sendMessage(tabs[0].id, { type: 'debug' }, (reply) => {
      if (chrome.runtime.lastError || !reply) {
        outEl.textContent = 'This tab is not a claude.ai tab (or needs a refresh).';
        return;
      }
      outEl.textContent = 'Reply in progress: ' + reply.busy +
        '\nButtons matched: ' + JSON.stringify(reply.matched) +
        '\nButtons mentioning stop/cancel: ' + JSON.stringify(reply.stopLike);
    });
  });
});

showStatus();
setInterval(showStatus, 2000);
