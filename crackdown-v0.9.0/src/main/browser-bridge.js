// Receives "Claude is busy" reports from the Crackdown browser extension.
// The extension (Chrome / Edge) watches claude.ai tabs and POSTs to this tiny local server.
// The server listens on 127.0.0.1 only, so nothing outside this computer can reach it.
//
// States emitted: busy | idle | not-connected | port-in-use

const http = require('http');
const { EventEmitter } = require('events');

const DEFAULT_PORT = 17923;
const BUSY_TIMEOUT_MS = 6000; // no "busy" report for this long -> treat as idle (tab closed, browser quit)
const SEEN_TIMEOUT_MS = 10000; // no report at all for this long -> extension is not connected
const MAX_BODY_BYTES = 2048;

// Only browser extensions may talk to the bridge. A normal web page always sends its own
// website as Origin, so it is rejected.
function isAllowedOrigin(origin) {
  if (typeof origin !== 'string') {
    return false;
  }
  return /^(chrome|moz|safari-web)-extension:\/\//.test(origin);
}

// Pure function: decides the state from timestamps (null = never).
function computeState(now, lastSeenAt, lastBusyAt) {
  if (lastSeenAt === null || now - lastSeenAt > SEEN_TIMEOUT_MS) {
    return 'not-connected';
  }
  if (lastBusyAt !== null && now - lastBusyAt <= BUSY_TIMEOUT_MS) {
    return 'busy';
  }
  return 'idle';
}

class BrowserBridge extends EventEmitter {
  constructor(options, getNow) {
    super();
    this.port = options && options.port !== undefined ? options.port : DEFAULT_PORT;
    this.getNow = getNow;
    this.server = null;
    this.checkTimer = null;
    this.lastSeenAt = null;
    this.lastBusyAt = null;
    this.state = 'not-connected';
  }

  start() {
    this.server = http.createServer((request, response) => this.handleRequest(request, response));
    this.server.on('error', (error) => {
      console.error('[bridge] server error:', error.message);
      this.emit('state', error.code === 'EADDRINUSE' ? 'port-in-use' : 'not-connected');
    });
    this.server.listen(this.port, '127.0.0.1');
    this.checkTimer = setInterval(() => this.refreshState(), 1000);
  }

  getPort() {
    if (this.server !== null && this.server.address()) {
      return this.server.address().port;
    }
    return this.port;
  }

  handleRequest(request, response) {
    const origin = request.headers.origin;
    const allowed = isAllowedOrigin(origin);
    const headers = { 'Content-Type': 'application/json' };
    if (allowed) {
      headers['Access-Control-Allow-Origin'] = origin;
      headers['Access-Control-Allow-Headers'] = 'Content-Type, X-Crackdown';
      headers['Access-Control-Allow-Methods'] = 'POST, OPTIONS';
    }

    if (!allowed || request.headers['x-crackdown'] !== '1') {
      if (request.method === 'OPTIONS' && allowed) {
        response.writeHead(204, headers);
        response.end();
        return;
      }
      response.writeHead(403, headers);
      response.end('{"ok":false}');
      return;
    }
    if (request.method === 'OPTIONS') {
      response.writeHead(204, headers);
      response.end();
      return;
    }
    if (request.method !== 'POST' || request.url !== '/state') {
      response.writeHead(404, headers);
      response.end('{"ok":false}');
      return;
    }

    let body = '';
    let tooBig = false;
    request.on('data', (chunk) => {
      body = body + chunk.toString();
      if (body.length > MAX_BODY_BYTES) {
        tooBig = true;
        request.destroy();
      }
    });
    request.on('end', () => {
      if (tooBig) {
        return;
      }
      let parsed = null;
      try {
        parsed = JSON.parse(body);
      } catch (error) {
        parsed = null;
      }
      if (parsed === null || typeof parsed.busy !== 'boolean') {
        response.writeHead(400, headers);
        response.end('{"ok":false}');
        return;
      }
      this.report(parsed.busy);
      response.writeHead(200, headers);
      response.end('{"ok":true}');
    });
  }

  report(isBusy) {
    const now = this.getNow();
    this.lastSeenAt = now;
    if (isBusy) {
      this.lastBusyAt = now;
    }
    this.refreshState();
  }

  refreshState() {
    const next = computeState(this.getNow(), this.lastSeenAt, this.lastBusyAt);
    if (next !== this.state) {
      this.state = next;
      this.emit('state', next);
    }
  }

  stop() {
    if (this.checkTimer !== null) {
      clearInterval(this.checkTimer);
      this.checkTimer = null;
    }
    if (this.server !== null) {
      this.server.close();
      this.server = null;
    }
  }
}

module.exports = { BrowserBridge, computeState, isAllowedOrigin, DEFAULT_PORT, BUSY_TIMEOUT_MS, SEEN_TIMEOUT_MS };
