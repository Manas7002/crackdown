// Scene "whip": the brown-hat figure slides in, winds up and cracks the whip.
(function () {
  const util = window.Whip.util;
  const draw = window.Whip.draw;

  const DURATION = 2.6;
  const CRACK_TIME = 1.15;

  function setup(env) {
    const random = util.seededRandom(env.seed);
    return {
      figureHeight: 260 * env.unit,
      homeX: env.width * 0.16,
      feetY: env.height * 0.8,
      targetX: env.width * (0.46 + random() * 0.18),
      targetY: env.height * (0.34 + random() * 0.16),
      events: [{ t: CRACK_TIME, type: 'crack', volume: 0.9 }]
    };
  }

  function drawScene(ctx, t, state, env) {
    const u = env.unit;
    const slide = util.easeOutCubic(util.progress(t, 0, 0.45));
    const figureX = util.lerp(-0.12 * env.width, state.homeX, slide);
    let walk = 0;
    if (slide < 1) {
      walk = Math.sin(t * 14) * 0.9;
    }

    const windup = util.easeInOutQuad(util.progress(t, 0.45, 1.0));
    const throwing = util.easeOutCubic(util.progress(t, 1.0, CRACK_TIME));
    let shoulderAngle = util.lerp(0.35, 2.85, windup);
    shoulderAngle = util.lerp(shoulderAngle, 1.5, throwing);
    let elbowBend = util.lerp(0.2, -0.7, windup);
    elbowBend = util.lerp(elbowBend, 0, throwing);

    let mouth = 'flat';
    if (t > 1.0 && t < 1.9) {
      mouth = 'shout';
    }

    const info = draw.drawFigure(ctx, {
      x: figureX,
      y: state.feetY,
      height: state.figureHeight,
      hat: 'brown',
      direction: 1,
      walk: walk,
      armFront: { a: shoulderAngle, b: elbowBend },
      armBack: { a: 0.25 - walk * 0.5, b: 0.15 },
      mouth: mouth,
      lineWidth: 3.2 * u,
      seed: 7
    }, env.ink, t);

    // whip: trails behind during the wind-up, flies to the target, then recoils
    const hand = info.rightHand;
    const backTip = { x: hand.x - 0.12 * env.width, y: hand.y + 0.05 * env.height };
    const toTarget = util.easeOutCubic(util.progress(t, 1.0, CRACK_TIME));
    const recoil = util.easeOutCubic(util.progress(t, CRACK_TIME, 1.7));
    const tipX = util.lerp(backTip.x, state.targetX, toTarget) - recoil * 70 * u;
    const tipY = util.lerp(backTip.y, state.targetY, toTarget) + recoil * 30 * u;

    let wave = 22 * u;
    if (t >= 1.0 && t < CRACK_TIME) {
      wave = 90 * u * (1 - toTarget);
    }
    if (t >= CRACK_TIME) {
      wave = 40 * u * (1 - util.progress(t, CRACK_TIME, 1.9));
    }
    draw.drawWhip(ctx, hand.x, hand.y, tipX, tipY, wave, t * 18, env.ink, 2.6 * u);

    // crack: burst and pop-up word at the target point
    draw.drawBurst(ctx, state.targetX, state.targetY, 0.1 * env.height, util.progress(t, CRACK_TIME, 1.75), 14, env.seed);
    draw.drawPopText(ctx, 'CRACK!!', state.targetX + 40 * u, state.targetY - 70 * u, 54 * u,
      env.accent, env.paper, util.progress(t, CRACK_TIME, 2.3));

    if (env.bubbles) {
      draw.drawBubble(ctx, 'Type, type, type!', info.headCenter.x + 10 * u, info.hatTop - 8 * u, {
        fontSize: 30 * u,
        ink: env.ink,
        paper: env.paper,
        alpha: util.windowAlpha(t, 0.5, 2.1, 0.2),
        lineWidth: 2 * u,
        screenWidth: env.width
      });
    }
  }

  window.Whip.engine.register({ id: 'whip', duration: DURATION, setup: setup, draw: drawScene });
})();
