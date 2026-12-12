// Scene "mega": glow and spinning whip build-up, then the MEGA ULTRA GIGA finale with screen cracks.
(function () {
  const util = window.Whip.util;
  const draw = window.Whip.draw;

  const DURATION = 6.0;
  const IMPACT_TIME = 3.5;
  const FINALE_TEXT = 'MEGA ULTRA GIGA CRACK!!!';

  function setup(env) {
    const impactX = env.width * 0.62;
    const impactY = env.height * 0.48;
    return {
      figureHeight: 300 * env.unit,
      homeX: env.width * 0.2,
      feetY: env.height * 0.82,
      impactX: impactX,
      impactY: impactY,
      cracks: draw.makeCracks(impactX, impactY, env.width, env.height, env.seed, env.unit),
      events: [
        { t: IMPACT_TIME, type: 'crack', volume: 1.0 },
        { t: IMPACT_TIME + 0.12, type: 'crack', volume: 0.8 }
      ]
    };
  }

  function orbitAngle(t) {
    const x = util.clamp(t - 0.5, 0, 2.5);
    return 6 * x + 2 * x * x; // spins faster and faster
  }

  function drawScene(ctx, t, state, env) {
    const u = env.unit;
    const height = env.height;

    // warm glow behind the figure: fades in slowly, fades out after the impact
    const glowIn = util.easeInOutQuad(util.progress(t, 0.5, 2.8));
    const glowOut = 1 - util.progress(t, IMPACT_TIME, 4.3);
    draw.drawGlow(ctx, state.homeX, state.feetY - 0.5 * state.figureHeight,
      0.42 * height * glowIn, 0.42 * glowIn * glowOut);

    const slide = util.easeOutCubic(util.progress(t, 0, 0.5));
    const figureX = util.lerp(-0.12 * env.width, state.homeX, slide);
    let walk = 0;
    if (slide < 1) {
      walk = Math.sin(t * 14) * 0.9;
    }

    // arm: raised straight up while spinning the whip, then back and forward for the throw
    const raise = util.easeInOutQuad(util.progress(t, 0.4, 0.8));
    let shoulderAngle = util.lerp(0.35, 3.05, raise);
    let elbowBend = util.lerp(0.2, 0, raise);
    const backSwing = util.easeInOutQuad(util.progress(t, 3.0, 3.3));
    const forwardSwing = util.easeOutCubic(util.progress(t, 3.3, IMPACT_TIME));
    shoulderAngle = util.lerp(shoulderAngle, 2.6, backSwing);
    elbowBend = util.lerp(elbowBend, -0.9, backSwing);
    shoulderAngle = util.lerp(shoulderAngle, 1.5, forwardSwing);
    elbowBend = util.lerp(elbowBend, 0, forwardSwing);

    let mouth = 'flat';
    if (t > 0.9 && t < 3.3) {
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
      lineWidth: 3.4 * u,
      seed: 7
    }, env.ink, t);

    // whip: spinning loop -> behind -> impact point
    const hand = info.rightHand;
    const radius = 0.14 * env.width;
    const angle = orbitAngle(t);
    const orbitTip = {
      x: hand.x + radius * Math.cos(angle),
      y: hand.y + radius * 0.45 * Math.sin(angle) - 0.12 * radius
    };
    const backTip = { x: hand.x - 0.1 * env.width, y: hand.y + 0.1 * height };
    let tipX = orbitTip.x;
    let tipY = orbitTip.y;
    let wave = 12 * u;
    if (t >= 3.0) {
      const toBack = util.easeInOutQuad(util.progress(t, 3.0, 3.3));
      tipX = util.lerp(orbitTip.x, backTip.x, toBack);
      tipY = util.lerp(orbitTip.y, backTip.y, toBack);
      wave = 40 * u;
    }
    if (t >= 3.3) {
      const toImpact = util.easeOutCubic(util.progress(t, 3.3, IMPACT_TIME));
      tipX = util.lerp(backTip.x, state.impactX, toImpact);
      tipY = util.lerp(backTip.y, state.impactY, toImpact);
      wave = 110 * u * (1 - toImpact);
    }
    if (t >= IMPACT_TIME) {
      wave = 50 * u * (1 - util.progress(t, IMPACT_TIME, 4.2));
    }
    draw.drawWhip(ctx, hand.x, hand.y, tipX, tipY, wave, t * 20, env.ink, 3 * u);

    // lasso loop: the path the whip tip just travelled while spinning over the head
    const loopAlpha = util.progress(t, 0.8, 1.2) * (1 - util.progress(t, 2.9, 3.1));
    if (loopAlpha > 0.01) {
      ctx.save();
      ctx.globalAlpha = ctx.globalAlpha * loopAlpha * 0.85;
      ctx.strokeStyle = env.ink;
      ctx.lineWidth = 2 * u;
      ctx.lineCap = 'round';
      ctx.beginPath();
      const trailSteps = 24;
      for (let k = 0; k <= trailSteps; k++) {
        const trailAngle = angle - 3.6 * (k / trailSteps);
        const trailX = hand.x + radius * Math.cos(trailAngle);
        const trailY = hand.y + radius * 0.45 * Math.sin(trailAngle) - 0.12 * radius;
        if (k === 0) {
          ctx.moveTo(trailX, trailY);
        } else {
          ctx.lineTo(trailX, trailY);
        }
      }
      ctx.stroke();
      ctx.restore();
    }

    // impact: starburst, cracks across the screen, big red text
    draw.drawBurst(ctx, state.impactX, state.impactY, 0.32 * height,
      util.progress(t, IMPACT_TIME, 4.4), 22, env.seed);
    draw.drawBurst(ctx, state.impactX, state.impactY, 0.2 * height,
      util.progress(t, IMPACT_TIME + 0.12, 4.2), 16, env.seed + 77);
    const crackReveal = util.easeOutCubic(util.progress(t, IMPACT_TIME, 4.1));
    draw.drawCracks(ctx, state.cracks, crackReveal, env.ink, 2.2 * u);

    const fontSize = 88 * u;
    const halfWidth = fontSize * 0.31 * FINALE_TEXT.length;
    const textX = util.clamp(state.impactX, halfWidth + 20, env.width - halfWidth - 20);
    draw.drawPopText(ctx, FINALE_TEXT, textX, state.impactY - 0.2 * height, fontSize,
      '#d8281a', env.paper, util.progress(t, IMPACT_TIME, 5.4));

    if (env.bubbles) {
      const anchorX = info.headCenter.x + 10 * u;
      const anchorY = info.hatTop - 8 * u;
      const bubbleBase = {
        fontSize: 30 * u,
        ink: env.ink,
        paper: env.paper,
        lineWidth: 2.2 * u,
        screenWidth: env.width
      };
      draw.drawBubble(ctx, 'Ultra ...', anchorX, anchorY, Object.assign({}, bubbleBase, {
        accent: env.accent,
        alpha: util.windowAlpha(t, 0.9, 2.0, 0.2)
      }));
      draw.drawBubble(ctx, 'GIGA ...!!!', anchorX, anchorY, Object.assign({}, bubbleBase, {
        accent: env.accent,
        alpha: util.windowAlpha(t, 2.05, 3.2, 0.15),
        shake: t
      }));
      draw.drawBubble(ctx, "That one's for you, Claude!", anchorX, anchorY, Object.assign({}, bubbleBase, {
        alpha: util.windowAlpha(t, 3.55, 5.3, 0.25)
      }));
    }
  }

  window.Whip.engine.register({ id: 'mega', duration: DURATION, setup: setup, draw: drawScene });
})();
