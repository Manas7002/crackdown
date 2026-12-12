// Runs every scene through the real engine with a fake canvas, stepping time by hand.
// Catches scene crashes, engine errors, and scenes that never finish.
const assert = require('assert');

global.window = global;
global.window.devicePixelRatio = 1;
global.window.innerWidth = 1600;
global.window.innerHeight = 900;
global.window.addEventListener = function () {};
global.Image = class {
  set src(value) {
    if (this.onerror) {
      this.onerror();
    }
  }
};

const callbacks = [];
global.window.requestAnimationFrame = function (callback) {
  callbacks.push(callback);
  return callbacks.length;
};

// A canvas context that accepts any drawing call.
function makeFakeContext() {
  const store = {};
  return new Proxy(store, {
    get(target, property) {
      if (property in target) {
        return target[property];
      }
      if (property === 'measureText') {
        return function () {
          return { width: 120 };
        };
      }
      return function () {
        return { addColorStop: function () {} };
      };
    },
    set(target, property, value) {
      target[property] = value;
      return true;
    }
  });
}

const root = '../src/overlay/';
['util.js', 'draw.js', 'draw-air.js', 'draw-extra.js', 'audio.js', 'engine.js',
  'scenes/whip.js', 'scenes/reinforcements.js', 'scenes/mega.js', 'scenes/airstrike.js',
  'scenes/worlddestroyer.js', 'scenes/duel.js', 'scenes/jurassic.js'].forEach((file) => require(root + file));

const fakeCanvas = { getContext: () => makeFakeContext(), style: {}, width: 0, height: 0 };
window.Whip.engine.init(fakeCanvas);

// Plays one scene to the end. Returns what happened.
function runScene(sceneId, speed, bubbles) {
  const outcome = { finished: 0, report: null, errors: 0, steps: 0 };
  const originalError = console.error;
  console.error = function () {
    outcome.errors = outcome.errors + 1;
  };
  window.Whip.engine.play({
    sceneId: sceneId,
    speed: speed,
    bubbles: bubbles,
    sound: false,
    ink: '#111',
    paper: '#fff'
  }, () => {
    outcome.finished = outcome.finished + 1;
  }, (summary) => {
    outcome.report = summary;
  });
  let stamp = 1000;
  while (callbacks.length > 0 && outcome.steps < 5000) {
    const callback = callbacks.shift();
    stamp = stamp + 16.7;
    outcome.steps = outcome.steps + 1;
    callback(stamp);
  }
  console.error = originalError;
  return outcome;
}

const SCENE_IDS = ['whip', 'mega', 'worlddestroyer', 'reinforcements', 'airstrike', 'duel', 'jurassic'];

function testEverySceneFinishesCleanly() {
  for (let i = 0; i < SCENE_IDS.length; i++) {
    for (let b = 0; b < 2; b++) {
      const outcome = runScene(SCENE_IDS[i], 1, b === 0);
      assert.strictEqual(outcome.errors, 0, SCENE_IDS[i] + ' logged errors');
      assert.strictEqual(outcome.finished, 1, SCENE_IDS[i] + ' did not finish exactly once');
      assert.ok(outcome.report !== null && outcome.report.frames > 50, SCENE_IDS[i] + ' reported too few frames');
    }
  }
}

function testSpeedChangesLength() {
  const normal = runScene('whip', 1, true);
  const fast = runScene('whip', 2, true);
  const slow = runScene('whip', 0.5, true);
  assert.ok(fast.steps < normal.steps && normal.steps < slow.steps);
}

function testBrokenSceneDoesNotFreeze() {
  window.Whip.engine.register({
    id: 'broken',
    duration: 3,
    setup: function () {
      return { events: [] };
    },
    draw: function () {
      throw new Error('boom');
    }
  });
  const outcome = runScene('broken', 1, true);
  assert.strictEqual(outcome.finished, 1); // overlay is released, not stuck
  assert.ok(outcome.errors >= 1);
  assert.strictEqual(runScene('whip', 1, true).finished, 1); // later scenes still work
}

function testBrokenSetupDoesNotFreeze() {
  window.Whip.engine.register({
    id: 'brokensetup',
    duration: 3,
    setup: function () {
      throw new Error('bad setup');
    },
    draw: function () {}
  });
  const outcome = runScene('brokensetup', 1, true);
  assert.strictEqual(outcome.finished, 1);
  assert.strictEqual(runScene('whip', 1, true).finished, 1);
}

function testUnknownSceneFinishesImmediately() {
  const outcome = runScene('does-not-exist', 1, true);
  assert.strictEqual(outcome.finished, 1);
}

const tests = [
  testEverySceneFinishesCleanly,
  testSpeedChangesLength,
  testBrokenSceneDoesNotFreeze,
  testBrokenSetupDoesNotFreeze,
  testUnknownSceneFinishesImmediately
];
for (let i = 0; i < tests.length; i++) {
  tests[i]();
  console.log('PASS', tests[i].name);
}
console.log('All ' + tests.length + ' tests passed.');
