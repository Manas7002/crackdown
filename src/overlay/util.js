// Small math helpers shared by the drawing code. Everything hangs off window.Whip.
(function () {
  window.Whip = window.Whip || {};

  function clamp(value, low, high) {
    if (value < low) {
      return low;
    }
    if (value > high) {
      return high;
    }
    return value;
  }

  // 0 before start, 1 after end, straight line in between.
  function progress(t, start, end) {
    return clamp((t - start) / (end - start), 0, 1);
  }

  function lerp(from, to, fraction) {
    return from + (to - from) * fraction;
  }

  function easeOutCubic(f) {
    const g = 1 - f;
    return 1 - g * g * g;
  }

  function easeInOutQuad(f) {
    if (f < 0.5) {
      return 2 * f * f;
    }
    const g = -2 * f + 2;
    return 1 - (g * g) / 2;
  }

  function easeOutBack(f) {
    const c1 = 1.70158;
    const c3 = c1 + 1;
    const g = f - 1;
    return 1 + c3 * g * g * g + c1 * g * g;
  }

  // Deterministic "random" number between -1 and 1 for a given seed.
  function hashNoise(seed) {
    const raw = Math.sin(seed * 127.1 + 311.7) * 43758.5453;
    return (raw - Math.floor(raw)) * 2 - 1;
  }

  // Returns a function that gives numbers from 0 up to 1, repeatable for the same seed.
  function seededRandom(seed) {
    let state = seed % 4294967296;
    if (state <= 0) {
      state = state + 4294967295;
    }
    return function () {
      state = (state * 1664525 + 1013904223) % 4294967296;
      return state / 4294967296;
    };
  }

  // 0 outside [start, end], fades in and out over fadeTime at both edges.
  function windowAlpha(t, start, end, fadeTime) {
    if (t < start || t > end) {
      return 0;
    }
    const fadeIn = progress(t, start, start + fadeTime);
    const fadeOut = 1 - progress(t, end - fadeTime, end);
    return fadeIn * fadeOut;
  }

  window.Whip.util = {
    clamp: clamp,
    progress: progress,
    lerp: lerp,
    easeOutCubic: easeOutCubic,
    easeInOutQuad: easeInOutQuad,
    easeOutBack: easeOutBack,
    hashNoise: hashNoise,
    seededRandom: seededRandom,
    windowAlpha: windowAlpha
  };
})();
