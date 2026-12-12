// Pure logic for choosing which scene plays during auto mode.

function buildPool(sceneIds, disabledIds) {
  const pool = [];
  for (let i = 0; i < sceneIds.length; i++) {
    if (disabledIds.indexOf(sceneIds[i]) === -1) {
      pool.push(sceneIds[i]);
    }
  }
  return pool;
}

// randomValue is a number from 0 up to (but not including) 1, e.g. Math.random().
// Never repeats the previous scene unless it is the only one available.
function pickScene(pool, lastSceneId, randomValue) {
  if (pool.length === 0) {
    return 'whip';
  }
  let candidates = [];
  for (let i = 0; i < pool.length; i++) {
    if (pool[i] !== lastSceneId) {
      candidates.push(pool[i]);
    }
  }
  if (candidates.length === 0) {
    candidates = pool;
  }
  let index = Math.floor(randomValue * candidates.length);
  if (index >= candidates.length) {
    index = candidates.length - 1;
  }
  if (index < 0) {
    index = 0;
  }
  return candidates[index];
}

module.exports = { buildPool, pickScene };
