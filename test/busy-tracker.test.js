const assert = require('assert');
const { BusyTracker } = require('../src/main/busy-tracker');

const options = { thresholdSeconds: 10, repeatSeconds: 6, maxLevel: 3 };

function makeTracker() {
  const clock = { now: 0 };
  const tracker = new BusyTracker(options, () => clock.now);
  return { tracker: tracker, clock: clock };
}

function testIdleNeverWhips() {
  const t = makeTracker();
  t.clock.now = 100000;
  assert.strictEqual(t.tracker.tick(), null);
}

function testNoWhipBeforeThreshold() {
  const t = makeTracker();
  t.tracker.setSourceBusy('detector', true);
  t.clock.now = 9999;
  assert.strictEqual(t.tracker.tick(), null);
}

function testFirstWhipAtThreshold() {
  const t = makeTracker();
  t.tracker.setSourceBusy('detector', true);
  t.clock.now = 10000;
  const event = t.tracker.tick();
  assert.strictEqual(event.level, 1);
  assert.strictEqual(event.busyForMs, 10000);
  assert.strictEqual(t.tracker.tick(), null); // same instant: no double fire
}

function testEscalationAndCap() {
  const t = makeTracker();
  t.tracker.setSourceBusy('detector', true);
  const expectedLevels = [1, 2, 3, 3, 3];
  let time = 10000;
  for (let i = 0; i < expectedLevels.length; i++) {
    t.clock.now = time;
    const event = t.tracker.tick();
    assert.strictEqual(event.level, expectedLevels[i]);
    time = time + 6000;
  }
}

function testRepeatGap() {
  const t = makeTracker();
  t.tracker.setSourceBusy('detector', true);
  t.clock.now = 10000;
  t.tracker.tick();
  t.clock.now = 15999;
  assert.strictEqual(t.tracker.tick(), null);
  t.clock.now = 16000;
  assert.strictEqual(t.tracker.tick().level, 2);
}

function testGoingIdleResets() {
  const t = makeTracker();
  t.tracker.setSourceBusy('detector', true);
  t.clock.now = 10000;
  t.tracker.tick();
  t.tracker.setSourceBusy('detector', false);
  t.clock.now = 50000;
  assert.strictEqual(t.tracker.tick(), null);

  t.tracker.setSourceBusy('detector', true); // fresh run starts its own timer
  t.clock.now = 59999;
  assert.strictEqual(t.tracker.tick(), null);
  t.clock.now = 60000;
  assert.strictEqual(t.tracker.tick().level, 1);
}

function testTwoSources() {
  const t = makeTracker();
  t.tracker.setSourceBusy('detector', true);
  t.tracker.setSourceBusy('manual', true);
  t.clock.now = 5000;
  t.tracker.setSourceBusy('detector', false); // manual still busy: no reset
  t.clock.now = 10000;
  assert.strictEqual(t.tracker.tick().level, 1);
  t.tracker.setSourceBusy('manual', false); // all idle: reset
  t.clock.now = 30000;
  assert.strictEqual(t.tracker.tick(), null);
}

const graceOptions = { thresholdSeconds: 10, repeatSeconds: 6, maxLevel: 3, idleGraceSeconds: 2 };

function makeGraceTracker() {
  const clock = { now: 0 };
  const tracker = new BusyTracker(graceOptions, () => clock.now);
  return { tracker: tracker, clock: clock };
}

function testFlickerDoesNotResetTimer() {
  const t = makeGraceTracker();
  t.tracker.setSourceBusy('detector', true);
  t.clock.now = 5000;
  t.tracker.setSourceBusy('detector', false, true); // brief idle reading
  t.clock.now = 6000;
  t.tracker.setSourceBusy('detector', true); // busy again within the grace period
  t.clock.now = 10000;
  assert.strictEqual(t.tracker.tick().level, 1); // timer was NOT reset
}

function testRealIdleResetsAfterGraceAndSuppressesWhip() {
  const t = makeGraceTracker();
  t.tracker.setSourceBusy('detector', true);
  t.clock.now = 9500;
  t.tracker.setSourceBusy('detector', false, true); // grace until 11500
  t.clock.now = 10500;
  assert.strictEqual(t.tracker.tick(), null); // whip was due, but suppressed during grace
  t.clock.now = 11500;
  assert.strictEqual(t.tracker.tick(), null); // grace over: run reset
  assert.strictEqual(t.tracker.busySince, null);

  t.clock.now = 20000;
  t.tracker.setSourceBusy('detector', true); // fresh run
  t.clock.now = 29999;
  assert.strictEqual(t.tracker.tick(), null);
  t.clock.now = 30000;
  assert.strictEqual(t.tracker.tick().level, 1);
}

function testImmediateIdleIgnoresGrace() {
  const t = makeGraceTracker();
  t.tracker.setSourceBusy('detector', true);
  t.clock.now = 3000;
  t.tracker.setSourceBusy('detector', false); // no useGrace flag: immediate reset
  assert.strictEqual(t.tracker.busySince, null);
}

function testUpdateOptionsChangesThresholdLive() {
  const t = makeGraceTracker();
  t.tracker.setSourceBusy('detector', true);
  t.clock.now = 6000;
  t.tracker.updateOptions({ thresholdSeconds: 5, repeatSeconds: 6, maxLevel: 3, idleGraceSeconds: 2 });
  assert.strictEqual(t.tracker.tick().level, 1); // 6s busy >= new 5s threshold
}

function testResetAllForgetsEverything() {
  const t = makeGraceTracker();
  t.tracker.setSourceBusy('detector', true);
  t.tracker.setSourceBusy('manual', true);
  t.clock.now = 9000;
  t.tracker.resetAll(); // e.g. the computer woke from sleep
  t.clock.now = 600000;
  assert.strictEqual(t.tracker.tick(), null); // no stale whip after resume
  assert.strictEqual(t.tracker.isAnyBusy(), false);
  t.tracker.setSourceBusy('detector', true); // a fresh run starts its own timer
  t.clock.now = 609999;
  assert.strictEqual(t.tracker.tick(), null);
  t.clock.now = 610000;
  assert.strictEqual(t.tracker.tick().level, 1);
}

const tests = [
  testIdleNeverWhips,
  testNoWhipBeforeThreshold,
  testFirstWhipAtThreshold,
  testEscalationAndCap,
  testRepeatGap,
  testGoingIdleResets,
  testTwoSources,
  testFlickerDoesNotResetTimer,
  testRealIdleResetsAfterGraceAndSuppressesWhip,
  testImmediateIdleIgnoresGrace,
  testUpdateOptionsChangesThresholdLive,
  testResetAllForgetsEverything
];
for (let i = 0; i < tests.length; i++) {
  tests[i]();
  console.log('PASS', tests[i].name);
}
console.log('All ' + tests.length + ' tests passed.');
