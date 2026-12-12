const assert = require('assert');
const http = require('http');
const { BrowserBridge, computeState, isAllowedOrigin } = require('../src/main/browser-bridge');

function testOrigins(done) {
  assert.strictEqual(isAllowedOrigin('chrome-extension://abcdef'), true);
  assert.strictEqual(isAllowedOrigin('moz-extension://abcdef'), true);
  assert.strictEqual(isAllowedOrigin('https://evil.example'), false);
  assert.strictEqual(isAllowedOrigin('https://claude.ai'), false);
  assert.strictEqual(isAllowedOrigin(undefined), false);
  done();
}

function testComputeState(done) {
  assert.strictEqual(computeState(1000, null, null), 'not-connected');
  assert.strictEqual(computeState(1000, 900, null), 'idle');
  assert.strictEqual(computeState(1000, 900, 900), 'busy');
  assert.strictEqual(computeState(10000, 9990, 3000), 'idle'); // busy report is stale
  assert.strictEqual(computeState(20000, 9000, 9000), 'not-connected'); // nothing heard for a while
  done();
}

function testStateChangesWithFakeClock(done) {
  let now = 100000;
  const bridge = new BrowserBridge({ port: 0 }, () => now);
  const states = [];
  bridge.on('state', (state) => states.push(state));
  bridge.report(false);
  bridge.report(true);
  now = now + 3000;
  bridge.report(true);
  now = now + 7000; // 7 s since last busy report, but the extension is still talking
  bridge.report(false);
  now = now + 11000;
  bridge.refreshState();
  assert.deepStrictEqual(states, ['idle', 'busy', 'idle', 'not-connected']);
  done();
}

function post(port, headers, body, callback) {
  const request = http.request(
    { host: '127.0.0.1', port: port, path: '/state', method: 'POST', headers: headers },
    (response) => {
      response.resume();
      response.on('end', () => callback(response.statusCode));
    }
  );
  request.on('error', () => callback(0));
  request.end(body);
}

function testServerRules(done) {
  const bridge = new BrowserBridge({ port: 0 }, () => Date.now());
  const states = [];
  bridge.on('state', (state) => states.push(state));
  bridge.start();
  setTimeout(() => {
    const port = bridge.getPort();
    const good = { Origin: 'chrome-extension://abc', 'X-Crackdown': '1', 'Content-Type': 'application/json' };
    const webPage = { Origin: 'https://evil.example', 'X-Crackdown': '1', 'Content-Type': 'application/json' };
    const noMarker = { Origin: 'chrome-extension://abc', 'Content-Type': 'application/json' };
    post(port, webPage, '{"busy":true}', (code1) => {
      assert.strictEqual(code1, 403);
      post(port, noMarker, '{"busy":true}', (code2) => {
        assert.strictEqual(code2, 403);
        post(port, good, 'not json', (code3) => {
          assert.strictEqual(code3, 400);
          assert.deepStrictEqual(states, []); // nothing accepted so far
          post(port, good, '{"busy":true}', (code4) => {
            assert.strictEqual(code4, 200);
            assert.strictEqual(states[0], 'busy');
            bridge.stop();
            done();
          });
        });
      });
    });
  }, 100);
}

const tests = [testOrigins, testComputeState, testStateChangesWithFakeClock, testServerRules];

function runNext(index) {
  if (index >= tests.length) {
    console.log('All ' + tests.length + ' tests passed.');
    return;
  }
  const test = tests[index];
  const timeout = setTimeout(() => {
    console.error('TIMEOUT', test.name);
    process.exit(1);
  }, 8000);
  test(() => {
    clearTimeout(timeout);
    console.log('PASS', test.name);
    runNext(index + 1);
  });
}

runNext(0);
