const assert = require('assert');
const { buildPool, pickScene } = require('../src/main/scene-picker');

function testPoolSkipsDisabled() {
  assert.deepStrictEqual(buildPool(['a', 'b', 'c'], ['b']), ['a', 'c']);
  assert.deepStrictEqual(buildPool(['a', 'b'], []), ['a', 'b']);
  assert.deepStrictEqual(buildPool(['a'], ['a']), []);
}

function testNeverRepeatsLastScene() {
  const pool = ['a', 'b', 'c'];
  for (let i = 0; i < 100; i++) {
    const randomValue = i / 100;
    assert.notStrictEqual(pickScene(pool, 'b', randomValue), 'b');
  }
}

function testCoversAllCandidates() {
  const seen = {};
  for (let i = 0; i < 90; i++) {
    seen[pickScene(['a', 'b', 'c'], 'a', i / 90)] = true;
  }
  assert.deepStrictEqual(Object.keys(seen).sort(), ['b', 'c']);
}

function testSingleSceneMayRepeat() {
  assert.strictEqual(pickScene(['a'], 'a', 0.5), 'a');
}

function testEmptyPoolFallsBackToWhip() {
  assert.strictEqual(pickScene([], 'x', 0.3), 'whip');
}

function testRandomValueEdges() {
  assert.strictEqual(pickScene(['a', 'b'], '', 0), 'a');
  assert.strictEqual(pickScene(['a', 'b'], '', 0.999999), 'b');
  assert.strictEqual(pickScene(['a', 'b'], '', 1), 'b'); // out-of-range value is clamped
  assert.strictEqual(pickScene(['a', 'b'], '', -0.5), 'a');
}

const tests = [
  testPoolSkipsDisabled,
  testNeverRepeatsLastScene,
  testCoversAllCandidates,
  testSingleSceneMayRepeat,
  testEmptyPoolFallsBackToWhip,
  testRandomValueEdges
];
for (let i = 0; i < tests.length; i++) {
  tests[i]();
  console.log('PASS', tests[i].name);
}
console.log('All ' + tests.length + ' tests passed.');
