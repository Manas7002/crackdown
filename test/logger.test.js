const assert = require('assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { createLogger } = require('../src/main/logger');

function makeTempPath() {
  const folder = fs.mkdtempSync(path.join(os.tmpdir(), 'whip-log-'));
  return path.join(folder, 'nested', 'test.log');
}

function testWritesLinesWithLevels() {
  const filePath = makeTempPath();
  const logger = createLogger(filePath);
  logger.info('hello');
  logger.warn('careful');
  logger.error('line one\nline two');
  const lines = fs.readFileSync(filePath, 'utf8').trim().split('\n');
  assert.strictEqual(lines.length, 3);
  assert.ok(lines[0].indexOf('[info] hello') !== -1);
  assert.ok(lines[1].indexOf('[warn] careful') !== -1);
  assert.ok(lines[2].indexOf('[error] line one | line two') !== -1); // newlines flattened
}

function testRotatesWhenTooBig() {
  const filePath = makeTempPath();
  const logger = createLogger(filePath);
  logger.info('start');
  fs.appendFileSync(filePath, 'x'.repeat(600 * 1024));
  logger.info('after rotation');
  assert.ok(fs.existsSync(filePath + '.old'));
  const current = fs.readFileSync(filePath, 'utf8');
  assert.ok(current.indexOf('after rotation') !== -1);
  assert.ok(current.length < 1000); // fresh small file
}

function testNeverThrows() {
  const blocker = path.join(os.tmpdir(), 'whip-log-blocker-' + Date.now());
  fs.writeFileSync(blocker, 'a file, not a folder');
  const logger = createLogger(path.join(blocker, 'cannot', 'write.log')); // parent is a file
  logger.info('this must not crash');
}

const tests = [testWritesLinesWithLevels, testRotatesWhenTooBig, testNeverThrows];
for (let i = 0; i < tests.length; i++) {
  tests[i]();
  console.log('PASS', tests[i].name);
}
console.log('All ' + tests.length + ' tests passed.');
