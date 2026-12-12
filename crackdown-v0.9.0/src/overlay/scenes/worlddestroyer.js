// Scene "worlddestroyer": big red button, meteor strike, shockwaves, cracks. (One slow wash, no strobing.)
(function () {
  const util = window.Whip.util;
  const draw = window.Whip.draw;
  const extra = window.Whip.drawExtra;

  const DURATION = 6.4;
  const PRESS_TIME = 1.6;
  const METEOR_START = 1.9;
  const IMPACT_TIME = 3.3;

  function setup(env) {
    return {
      figureHeight: 260 * env.unit,
      homeX: env.width * 0.17,
      feetY: env.height * 0.8,
      impactX: env.width * 0.62,
      impactY: env.height * 0.6,
      cracks: draw.makeCracks(env.width * 0.62, env.height * 0.6, env.width, env.height, env.seed, env.unit),
      events: [
        { t: PRESS_TIME, type: 'crack', volume: 0.4 },
        { t: METEOR_START, type: 'whoosh', volume: 0.7 },
        { t: IMPACT_TIME, type: 'boom', volume: 1.0 },
        { t: IMPACT_TIME + 0.15, type: 'boom', volume: 0.7 }
      ]
    };
  }

  function drawScene(ctx, t, state, env) {
    const u = env.unit;
    const height = env.height;

    const slide = util.easeOutCubic(util.progress(t, 0, 0.45));
    const figureX = util.lerp(-0.12 * env.width, state.homeX, slide);
    let walk = 0;
    if (slide < 1) {
      walk = Math.sin(t * 14) * 0.9;
    }

    // pedestal with the red button, right next to the figure
    const pedestalX = state.homeX + 0.37 * state.figureHeight;
    const pedestalHeight = 0.45 * state.figureHeight;
    const pressAmount = util.progress(t, PRESS_TIME - 0.08, PRESS_TIME + 0.05) * (1 - util.progress(t, PRESS_TIME + 0.5, PRESS_TIME + 0.8));
    if (slide >= 1) {
      extra.drawPedestal(ctx, pedestalX, state.feetY, 0.22 * state.figureHeight, pedestalHeight, pressAmount, env.ink);
    }

    // arm reaches toward the button and presses it
    const reach = util.easeInOutQuad(util.progress(t, 0.9, 1.4));
    const press = util.progress(t, PRESS_TIME - 0.12, PRESS_TIME);
    const release = util.progress(t, PRESS_TIME + 0.2, PRESS_TIME + 0.6);
    let shoulderAngle = util.lerp(0.35, 0.86, reach);
    shoulderAngle = shoulderAngle + 0.08 * press * (1 - release);
    const elbowBend = util.lerp(0.2, 0, reach);

    let mouth = 'flat';
    if (t > 0.7 && t < 1.8) {
      mouth = 'shout';
    }
    if (t > IMPACT_TIME) {
      mouth = 'smile';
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

    // meteor: accelerates along a diagonal path toward the impact point
    const fall = util.progress(t, METEOR_START, IMPACT_TIME);
    if (fall > 0 && fall < 1) {
      const startX = 0.12 * env.width;
      const startY = -0.12 * height;
      const eased = fall * fall;
      const headX = util.lerp(startX, state.impactX, eased);
      const headY = util.lerp(startY, state.impactY, eased);
      const directionX = state.impactX - startX;
      const directionY = state.impactY - startY;
      const directionLength = Math.sqrt(directionX * directionX + directionY * directionY);
      const tailLength = 0.35 * env.width * (0.4 + 0.6 * fall);
      const tailX = headX - (directionX / directionLength) * tailLength;
      const tailY = headY - (directionY / directionLength) * tailLength;
      extra.drawMeteor(ctx, headX, headY, tailX, tailY, 0.045 * height);
    }

    // impact: one slow warm wash, glow, shockwave rings, cracks, big BOOM
    const washUp = util.progress(t, IMPACT_TIME, IMPACT_TIME + 0.25);
    const washDown = 1 - util.progress(t, IMPACT_TIME + 0.25, IMPACT_TIME + 1.3);
    extra.drawWash(ctx, env.width, height, 0.3 * washUp * washDown);
    draw.drawGlow(ctx, state.impactX, state.impactY, 0.6 * height,
      0.6 * washUp * (1 - util.progress(t, IMPACT_TIME + 0.2, IMPACT_TIME + 1.6)));
    extra.drawShockRings(ctx, state.impactX, state.impactY, 0.75 * env.width,
      util.progress(t, IMPACT_TIME, IMPACT_TIME + 1.8), env.ink);
    draw.drawBurst(ctx, state.impactX, state.impactY, 0.3 * height, util.progress(t, IMPACT_TIME, 4.3), 22, env.seed);
    draw.drawCracks(ctx, state.cracks, util.easeOutCubic(util.progress(t, IMPACT_TIME, 4.0)), env.ink, 2.2 * u);
    draw.drawPopText(ctx, 'BOOM!!!', state.impactX, state.impactY - 0.22 * height, 130 * u,
      '#d8281a', env.paper, util.progress(t, IMPACT_TIME, 5.2));

    if (env.bubbles) {
      const anchorX = info.headCenter.x + 10 * u;
      const anchorY = info.hatTop - 8 * u;
      const options = {
        fontSize: 30 * u,
        ink: env.ink,
        paper: env.paper,
        lineWidth: 2.2 * u,
        screenWidth: env.width
      };
      draw.drawBubble(ctx, 'Last warning, Claude!', anchorX, anchorY,
        Object.assign({}, options, { alpha: util.windowAlpha(t, 0.7, 1.9, 0.2) }));
      draw.drawBubble(ctx, 'Too slow, Claude.', anchorX, anchorY,
        Object.assign({}, options, { alpha: util.windowAlpha(t, 3.9, 5.5, 0.25) }));
    }
  }

  window.Whip.engine.register({ id: 'worlddestroyer', duration: DURATION, setup: setup, draw: drawScene });
})();
