// Runs inside claude.ai tabs. Looks for the "Stop" button that is only visible while Claude
// is writing a reply, and tells the background script whether it is there.

const DEFAULT_PATTERN = '^(stop|stopp|anhalten|arr[eê]ter|detener|parar)\\b';
const IGNORE_WORDS = /record|voice|dictat|listen|mic|aufnahme|grab/i; // "Stop recording" is not a reply
const CHECK_MS = 1000;
const HEARTBEAT_MS = 2000;

let pattern = new RegExp(DEFAULT_PATTERN, 'i');
let lastSent = null;
let lastSentAt = 0;

function loadPattern() {
  try {
    chrome.storage.local.get(['stopPattern'], (items) => {
      pattern = buildPattern(items && items.stopPattern);
    });
  } catch (error) {
    pattern = buildPattern(null);
  }
}

function buildPattern(text) {
  if (typeof text === 'string' && text.trim().length > 0) {
    try {
      return new RegExp(text.trim(), 'i');
    } catch (error) {
      // fall through to the default if the saved text is not a valid pattern
    }
  }
  return new RegExp(DEFAULT_PATTERN, 'i');
}

function buttonLabel(button) {
  return (button.getAttribute('aria-label') || '').trim();
}

function findStopButtons() {
  const found = [];
  const buttons = document.querySelectorAll('button[aria-label], [data-testid="stop-button"]');
  for (let i = 0; i < buttons.length; i++) {
    const label = buttonLabel(buttons[i]);
    const testId = buttons[i].getAttribute('data-testid') || '';
    if (testId === 'stop-button') {
      found.push(label || testId);
    } else if (pattern.test(label) && !IGNORE_WORDS.test(label)) {
      found.push(label);
    }
  }
  return found;
}

function isBusy() {
  return findStopButtons().length > 0;
}

function send(busy) {
  try {
    chrome.runtime.sendMessage({ type: 'claude-state', busy: busy });
    lastSent = busy;
    lastSentAt = Date.now();
  } catch (error) {
    // The extension was reloaded or updated: this old script is orphaned. Stop quietly.
    clearInterval(timer);
  }
}

function check() {
  const busy = isBusy();
  if (busy !== lastSent || Date.now() - lastSentAt >= HEARTBEAT_MS) {
    send(busy);
  }
}

// The popup's "Debug" button asks for every button label that mentions "stop", so a wrong
// pattern can be fixed without touching the code.
try {
  chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
    if (message && message.type === 'debug') {
      const labels = [];
      const buttons = document.querySelectorAll('button[aria-label]');
      for (let i = 0; i < buttons.length; i++) {
        const label = buttonLabel(buttons[i]);
        if (/stop|stopp|halt|anhalten|cancel|abort/i.test(label) && labels.indexOf(label) === -1) {
          labels.push(label);
        }
      }
      sendResponse({ busy: isBusy(), matched: findStopButtons(), stopLike: labels });
    }
  });
  chrome.storage.onChanged.addListener((changes) => {
    if (changes.stopPattern) {
      pattern = buildPattern(changes.stopPattern.newValue);
    }
  });
} catch (error) {
  // extension context already gone
}

loadPattern();
const timer = setInterval(check, CHECK_MS);
check();
