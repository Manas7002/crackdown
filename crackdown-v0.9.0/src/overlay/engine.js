// Plays one scene at a time on a full-screen transparent canvas.
// A scene is { id, duration, setup(env) -> state, draw(ctx, t, state, env) }.
// state.events = [{ t, type: 'crack', volume }] triggers sounds at scene time t.
(function () {
  const util = window.Whip.util;
  const END_FADE_SECONDS = 0.45;

  const registry = {};
  let canvas = null;
  let context = null;
  let screenWidth = 0;
  let screenHeight = 0;
  let running = null;

  function init(canvasElement) {
    canvas = canvasElement;
    context = canvas.getContext('2d');
    window.addEventListener('resize', resizeCanvas);
    resizeCanvas();
  }

  function resizeCanvas() {
    const ratio = window.devicePixelRatio || 1;
    screenWidth = window.innerWidth;
    screenHeight = window.innerHeight;
    canvas.width = Math.floor(screenWidth * ratio);
    canvas.height = Math.floor(screenHeight * ratio);
    canvas.style.width = screenWidth + 'px';
    canvas.style.height = screenHeight + 'px';
    context.setTransform(ratio, 0, 0, ratio, 0, 0);
  }

  function register(scene) {
    registry[scene.id] = scene;
  }

  function get(sceneId) {
    return registry[sceneId];
  }

  function play(request, onFinished, onReport) {
    const scene = registry[request.sceneId];
    if (scene === undefined) {
      console.error('[engine] unknown scene:', request.sceneId);
      onFinished();
      return;
    }
    if (running !== null) {
      return; // the app never sends a scene while one is playing
    }
    resizeCanvas(); // the window may have moved to another screen since the last scene
    const env = {
      width: screenWidth,
      height: screenHeight,
      unit: screenHeight / 1080,
      ink: request.ink,
      paper: request.paper,
      accent: '#e0481f',
      bubbles: request.bubbles,
      sound: request.sound,
      seed: Math.floor(Math.random() * 1000000) + 1
    };
    let speed = request.speed;
    if (typeof speed !== 'number' || speed <= 0) {
      speed = 1;
    }
    let state = null;
    try {
      state = scene.setup(env);
    } catch (error) {
      console.error('[engine] scene setup failed:', error.message);
      onFinished();
      return;
    }
    running = {
      scene: scene,
      state: state,
      env: env,
      speed: speed,
      sceneTime: 0,
      lastStamp: null,
      nextEvent: 0,
      onFinished: onFinished,
      onReport: onReport,
      frames: 0,
      totalFrameMs: 0,
      worstFrameMs: 0
    };
    window.requestAnimationFrame(step);
  }

  function fireEvents(run) {
    const events = run.state.events || [];
    while (run.nextEvent < events.length && events[run.nextEvent].t <= run.sceneTime) {
      const event = events[run.nextEvent];
      if (run.env.sound && window.Whip.audio[event.type]) {
        window.Whip.audio[event.type](event.volume);
      }
      run.nextEvent = run.nextEvent + 1;
    }
  }

  function finishRun(run) {
    context.clearRect(0, 0, screenWidth, screenHeight);
    running = null;
    if (run.onReport && run.frames > 0) {
      run.onReport({
        sceneId: run.scene.id,
        speed: run.speed,
        frames: run.frames,
        avgFrameMs: Math.round((run.totalFrameMs / run.frames) * 10) / 10,
        worstFrameMs: Math.round(run.worstFrameMs * 10) / 10
      });
    }
    run.onFinished();
  }

  function step(stamp) {
    const run = running;
    if (run === null) {
      return;
    }
    let delta = 0;
    if (run.lastStamp !== null) {
      delta = (stamp - run.lastStamp) / 1000;
    }
    if (delta > 0) {
      run.frames = run.frames + 1;
      run.totalFrameMs = run.totalFrameMs + delta * 1000;
      if (delta * 1000 > run.worstFrameMs) {
        run.worstFrameMs = delta * 1000;
      }
    }
    if (delta > 0.1) {
      delta = 0.1; // ignore long stalls so animations do not jump
    }
    run.lastStamp = stamp;
    run.sceneTime = run.sceneTime + delta * run.speed;

    if (run.sceneTime >= run.scene.duration) {
      finishRun(run);
      return;
    }

    try {
      fireEvents(run);
      context.clearRect(0, 0, screenWidth, screenHeight);
      context.save();
      context.globalAlpha = 1 - util.progress(run.sceneTime, run.scene.duration - END_FADE_SECONDS, run.scene.duration);
      run.scene.draw(context, run.sceneTime, run.state, run.env);
      context.restore();
    } catch (error) {
      // a broken scene must never leave the overlay stuck
      console.error('[engine] scene failed:', error.message);
      context.restore();
      finishRun(run);
      return;
    }
    window.requestAnimationFrame(step);
  }

  window.Whip.engine = { init: init, register: register, get: get, play: play };
})();
