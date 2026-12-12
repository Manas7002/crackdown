// Sound effects made in code (no audio files).
(function () {
  let audioContext = null;
  let cachedNoise = null;

  function getContext() {
    if (audioContext === null) {
      const ContextClass = window.AudioContext || window.webkitAudioContext;
      audioContext = new ContextClass();
    }
    if (audioContext.state === 'suspended') {
      audioContext.resume();
    }
    return audioContext;
  }

  function getNoise(context) {
    if (cachedNoise === null) {
      const length = Math.floor(context.sampleRate * 0.5);
      cachedNoise = context.createBuffer(1, length, context.sampleRate);
      const data = cachedNoise.getChannelData(0);
      for (let i = 0; i < length; i++) {
        data[i] = Math.random() * 2 - 1;
      }
    }
    return cachedNoise;
  }

  // Sharp whip crack: a burst of high-passed noise plus a quick downward "snap" tone.
  function crack(volume) {
    try {
      const context = getContext();
      const now = context.currentTime;

      const noise = context.createBufferSource();
      noise.buffer = getNoise(context);
      const highpass = context.createBiquadFilter();
      highpass.type = 'highpass';
      highpass.frequency.value = 1800;
      const noiseGain = context.createGain();
      noiseGain.gain.setValueAtTime(0, now);
      noiseGain.gain.linearRampToValueAtTime(volume * 0.8, now + 0.003);
      noiseGain.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
      noise.connect(highpass);
      highpass.connect(noiseGain);
      noiseGain.connect(context.destination);
      noise.start(now);
      noise.stop(now + 0.3);

      const snap = context.createOscillator();
      snap.type = 'triangle';
      snap.frequency.setValueAtTime(2200, now);
      snap.frequency.exponentialRampToValueAtTime(300, now + 0.06);
      const snapGain = context.createGain();
      snapGain.gain.setValueAtTime(volume * 0.35, now);
      snapGain.gain.exponentialRampToValueAtTime(0.001, now + 0.08);
      snap.connect(snapGain);
      snapGain.connect(context.destination);
      snap.start(now);
      snap.stop(now + 0.1);
    } catch (error) {
      console.error('[audio] crack failed:', error.message);
    }
  }

  // Explosion: a low dropping thump plus a low-passed rumble.
  function boom(volume) {
    try {
      const context = getContext();
      const now = context.currentTime;

      const thump = context.createOscillator();
      thump.type = 'sine';
      thump.frequency.setValueAtTime(140, now);
      thump.frequency.exponentialRampToValueAtTime(38, now + 0.45);
      const thumpGain = context.createGain();
      thumpGain.gain.setValueAtTime(volume * 0.9, now);
      thumpGain.gain.exponentialRampToValueAtTime(0.001, now + 0.5);
      thump.connect(thumpGain);
      thumpGain.connect(context.destination);
      thump.start(now);
      thump.stop(now + 0.55);

      const rumble = context.createBufferSource();
      rumble.buffer = getNoise(context);
      const lowpass = context.createBiquadFilter();
      lowpass.type = 'lowpass';
      lowpass.frequency.setValueAtTime(900, now);
      lowpass.frequency.exponentialRampToValueAtTime(120, now + 0.45);
      const rumbleGain = context.createGain();
      rumbleGain.gain.setValueAtTime(0, now);
      rumbleGain.gain.linearRampToValueAtTime(volume * 0.7, now + 0.01);
      rumbleGain.gain.exponentialRampToValueAtTime(0.001, now + 0.5);
      rumble.connect(lowpass);
      lowpass.connect(rumbleGain);
      rumbleGain.connect(context.destination);
      rumble.start(now);
      rumble.stop(now + 0.55);
    } catch (error) {
      console.error('[audio] boom failed:', error.message);
    }
  }

  // Plane passing overhead: a swelling, sweeping band of noise.
  function whoosh(volume) {
    try {
      const context = getContext();
      const now = context.currentTime;
      const noise = context.createBufferSource();
      noise.buffer = getNoise(context);
      noise.loop = true;
      const bandpass = context.createBiquadFilter();
      bandpass.type = 'bandpass';
      bandpass.Q.value = 1.2;
      bandpass.frequency.setValueAtTime(300, now);
      bandpass.frequency.exponentialRampToValueAtTime(1400, now + 0.7);
      bandpass.frequency.exponentialRampToValueAtTime(400, now + 1.5);
      const gain = context.createGain();
      gain.gain.setValueAtTime(0, now);
      gain.gain.linearRampToValueAtTime(volume * 0.3, now + 0.7);
      gain.gain.linearRampToValueAtTime(0, now + 1.5);
      noise.connect(bandpass);
      bandpass.connect(gain);
      gain.connect(context.destination);
      noise.start(now);
      noise.stop(now + 1.6);
    } catch (error) {
      console.error('[audio] whoosh failed:', error.message);
    }
  }

  window.Whip.audio = { crack: crack, boom: boom, whoosh: whoosh };
})();
