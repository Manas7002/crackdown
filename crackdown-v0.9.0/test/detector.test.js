const assert = require('assert');
const path = require('path');
const { ClaudeUiDetector, unpackedPath } = require('../src/main/detector');

const fastConfig = { restartDelayMs: 10, maxRestarts: 3 };

function testLineSplitting(done) {
  const detector = new ClaudeUiDetector(fastConfig);
  const states = [];
  detector.on('state', (state) => states.push(state));
  detector.handleOutput('idl');
  detector.handleOutput('e\nbusy\nno-w');
  assert.deepStrictEqual(states, ['idle', 'busy']);
  assert.strictEqual(detector.lineBuffer, 'no-w'); // partial line is kept for later
  done();
}

function testUnpackedPath(done) {
  const inside = path.join('C:', 'Apps', 'Whip', 'resources', 'app.asar', 'tools', 'watch.ps1');
  const expected = path.join('C:', 'Apps', 'Whip', 'resources', 'app.asar.unpacked', 'tools', 'watch.ps1');
  assert.strictEqual(unpackedPath(inside), expected);
  const plain = path.join('C:', 'dev', 'whip', 'tools', 'watch.ps1'); // development: no archive involved
  assert.strictEqual(unpackedPath(plain), plain);
  done();
}

function testGivesUpAfterMaxRestarts(done) {
  const detector = new ClaudeUiDetector(fastConfig);
  detector.launch = function () {
    this.spawnChild(process.execPath, ['-e', 'process.exit(1)']);
  };
  const states = [];
  detector.on('state', (state) => {
    states.push(state);
    if (state === 'failed' && states.length === 4) {
      assert.deepStrictEqual(states, ['restarting', 'restarting', 'restarting', 'failed']);
      detector.stop();
      done();
    }
  });
  detector.start();
}

function testRestartsAfterCrashAndResetsCounter(done) {
  const detector = new ClaudeUiDetector(fastConfig);
  let launchCount = 0;
  detector.launch = function () {
    launchCount = launchCount + 1;
    // Talks first, then dies: the restart counter must reset every time.
    this.spawnChild(process.execPath, ['-e', "console.log('idle'); process.exit(1);"]);
  };
  const states = [];
  let finished = false;
  detector.on('state', (state) => {
    states.push(state);
    if (launchCount >= 6 && !finished) {
      finished = true;
      detector.stop();
      assert.strictEqual(states.indexOf('failed'), -1); // never gave up
      done();
    }
  });
  detector.start();
}

function testStopEmitsStopped(done) {
  const detector = new ClaudeUiDetector(fastConfig);
  detector.launch = function () {
    this.spawnChild(process.execPath, ['-e', "console.log('busy'); setInterval(function () {}, 1000);"]);
  };
  const states = [];
  let finished = false;
  detector.on('state', (state) => {
    states.push(state);
    if (state === 'busy') {
      detector.stop();
    }
    if (state === 'stopped' && !finished) {
      finished = true;
      assert.deepStrictEqual(states.slice(0, 2), ['busy', 'stopped']);
      done();
    }
  });
  detector.start();
}

const tests = [
  testLineSplitting,
  testUnpackedPath,
  testGivesUpAfterMaxRestarts,
  testRestartsAfterCrashAndResetsCounter,
  testStopEmitsStopped
];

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
