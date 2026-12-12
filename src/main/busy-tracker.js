// Pure logic that decides WHEN a whip should fire.
// No Electron or OS code here, so it can be unit tested with a fake clock.
//
// A "source" is anything that can say Claude is busy, e.g. "detector" or "manual".
// A source that goes idle can optionally use a grace period (idleGraceSeconds):
// during the grace period the run is kept alive but no whips fire, so a one-reading
// flicker does not reset the timer, and no whip lands right after Claude finished.

class BusyTracker {
  constructor(options, getNow) {
    this.getNow = getNow;
    this.applyOptions(options);
    this.busyBySource = {};
    this.pendingIdleAt = {};
    this.busySince = null;
    this.nextWhipAt = null;
    this.level = 0;
  }

  applyOptions(options) {
    this.thresholdMs = options.thresholdSeconds * 1000;
    this.repeatMs = options.repeatSeconds * 1000;
    this.maxLevel = options.maxLevel;
    this.idleGraceMs = 0;
    if (options.idleGraceSeconds) {
      this.idleGraceMs = options.idleGraceSeconds * 1000;
    }
  }

  // Apply new timing live. A run that has not whipped yet gets the new threshold.
  updateOptions(options) {
    this.applyOptions(options);
    if (this.busySince !== null && this.level === 0) {
      this.nextWhipAt = this.busySince + this.thresholdMs;
    }
  }

  setSourceBusy(sourceName, isBusy, useGrace) {
    if (isBusy) {
      this.busyBySource[sourceName] = true;
      delete this.pendingIdleAt[sourceName];
      if (this.busySince === null) {
        this.busySince = this.getNow();
        this.nextWhipAt = this.busySince + this.thresholdMs;
        this.level = 0;
      }
      return;
    }

    if (this.busyBySource[sourceName] !== true) {
      this.busyBySource[sourceName] = false;
      return;
    }

    if (useGrace === true && this.idleGraceMs > 0) {
      this.pendingIdleAt[sourceName] = this.getNow() + this.idleGraceMs;
      return;
    }

    this.busyBySource[sourceName] = false;
    delete this.pendingIdleAt[sourceName];
    if (!this.isAnyBusy()) {
      this.reset();
    }
  }

  isAnyBusy() {
    const names = Object.keys(this.busyBySource);
    for (let i = 0; i < names.length; i++) {
      if (this.busyBySource[names[i]] === true) {
        return true;
      }
    }
    return false;
  }

  // True when at least one busy source is NOT waiting out its idle grace period.
  hasSolidBusySource() {
    const names = Object.keys(this.busyBySource);
    for (let i = 0; i < names.length; i++) {
      const name = names[i];
      if (this.busyBySource[name] === true && this.pendingIdleAt[name] === undefined) {
        return true;
      }
    }
    return false;
  }

  expirePendingIdle(now) {
    const names = Object.keys(this.pendingIdleAt);
    for (let i = 0; i < names.length; i++) {
      const name = names[i];
      if (now >= this.pendingIdleAt[name]) {
        this.busyBySource[name] = false;
        delete this.pendingIdleAt[name];
      }
    }
    if (!this.isAnyBusy()) {
      this.reset();
    }
  }

  // Forget everything (used after the computer wakes from sleep).
  resetAll() {
    this.busyBySource = {};
    this.pendingIdleAt = {};
    this.reset();
  }

  reset() {
    this.busySince = null;
    this.nextWhipAt = null;
    this.level = 0;
  }

  // Call regularly. Returns { level, busyForMs } when a whip should fire, else null.
  tick() {
    const now = this.getNow();
    this.expirePendingIdle(now);

    if (this.busySince === null) {
      return null;
    }
    if (!this.hasSolidBusySource()) {
      return null; // every busy source is waiting out its idle grace period
    }
    if (now < this.nextWhipAt) {
      return null;
    }
    if (this.level < this.maxLevel) {
      this.level = this.level + 1;
    }
    this.nextWhipAt = now + this.repeatMs;
    return { level: this.level, busyForMs: now - this.busySince };
  }
}

module.exports = { BusyTracker };
