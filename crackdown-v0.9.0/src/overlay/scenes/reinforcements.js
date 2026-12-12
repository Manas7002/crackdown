// Scene "reinforcements": the whip figure phones for help, a crew arrives, everyone whips.
(function () {
  const util = window.Whip.util;
  const draw = window.Whip.draw;

  const DURATION = 6.4;
  const MASTER_CRACK = 5.6;
  const HATS = ['crown', 'red', 'straw', 'bowler', 'helmet'];
  const CREW_X = [0.46, 0.56, 0.66, 0.76, 0.86];
  const CREW_FEET_Y = [0.86, 0.8, 0.88, 0.82, 0.87];
  const CREW_APPEAR = [2.9, 3.05, 3.2, 3.35, 3.5];
  const CREW_CRACK = [4.4, 4.65, 4.9, 5.15, 5.4];
  const CREW_BUBBLES = ["I'm here!", 'Yes, boss!', 'At your command!', '', ''];

  function setup(env) {
    const random = util.seededRandom(env.seed);
    const u = env.unit;
    const crew = [];
    const events = [];
    for (let i = 0; i < HATS.length; i++) {
      crew.push({
        hat: HATS[i],
        x: env.width * CREW_X[i],
        feetY: env.height * CREW_FEET_Y[i],
        height: (215 + random() * 30) * u,
        appear: CREW_APPEAR[i],
        crackAt: CREW_CRACK[i],
        bubble: CREW_BUBBLES[i],
        bubbleLevel: i,
        tipX: env.width * (0.28 + random() * 0.27),
        tipY: env.height * (0.28 + random() * 0.22),
        seed: 20 + i * 7
      });
      events.push({ t: CREW_CRACK[i], type: 'crack', volume: 0.5 });
    }
    events.push({ t: MASTER_CRACK, type: 'crack', volume: 0.8 });
    events.sort(function (first, second) {
      return first.t - second.t;
    });
    return {
      crew: crew,
      events: events,
      masterHeight: 260 * u,
      masterHomeX: env.width * 0.14,
      masterFeetY: env.height * 0.8,
      masterTargetX: env.width * 0.5,
      masterTargetY: env.height * 0.34
    };
  }

  function bubbleOptions(env, alpha) {
    return {
      fontSize: 28 * env.unit,
      ink: env.ink,
      paper: env.paper,
      alpha: alpha,
      lineWidth: 2 * env.unit,
      screenWidth: env.width
    };
  }

  function drawMaster(ctx, t, state, env) {
    const u = env.unit;
    const slide = util.easeOutCubic(util.progress(t, 0, 0.45));
    const figureX = util.lerp(-0.12 * env.width, state.masterHomeX, slide);
    let walk = 0;
    if (slide < 1) {
      walk = Math.sin(t * 14) * 0.9;
    }

    // arm: idle -> phone at the ear -> idle -> wind-up -> throw
    const phone = util.progress(t, 0.5, 0.75) * (1 - util.progress(t, 2.1, 2.5));
    let shoulderAngle = util.lerp(0.35, 0.9, phone);
    let elbowBend = util.lerp(0.2, 2.56, phone);
    const windup = util.easeInOutQuad(util.progress(t, 4.9, 5.45));
    const throwing = util.easeOutCubic(util.progress(t, 5.45, MASTER_CRACK));
    shoulderAngle = util.lerp(shoulderAngle, 2.85, windup);
    elbowBend = util.lerp(elbowBend, -0.7, windup);
    shoulderAngle = util.lerp(shoulderAngle, 1.5, throwing);
    elbowBend = util.lerp(elbowBend, 0, throwing);

    let mouth = 'flat';
    if ((t > 0.8 && t < 2.0) || (t > 2.4 && t < 3.1)) {
      mouth = 'shout';
    }
    if (t > 5.5 && t < 6.1) {
      mouth = 'smile';
    }

    const info = draw.drawFigure(ctx, {
      x: figureX,
      y: state.masterFeetY,
      height: state.masterHeight,
      hat: 'brown',
      direction: 1,
      walk: walk,
      armFront: { a: shoulderAngle, b: elbowBend },
      armBack: { a: 0.25 - walk * 0.5, b: 0.15 },
      mouth: mouth,
      lineWidth: 3.2 * u,
      seed: 7
    }, env.ink, t);

    if (phone > 0.5) {
      draw.drawPhone(ctx, info.rightHand.x, info.rightHand.y - 6 * u, 46 * u, env.ink);
    }

    if (t > 4.9) {
      const hand = info.rightHand;
      const backTip = { x: hand.x - 0.12 * env.width, y: hand.y + 0.05 * env.height };
      const toTarget = util.easeOutCubic(util.progress(t, 5.45, MASTER_CRACK));
      const tipX = util.lerp(backTip.x, state.masterTargetX, toTarget);
      const tipY = util.lerp(backTip.y, state.masterTargetY, toTarget);
      let wave = 22 * u;
      if (t >= 5.45 && t < MASTER_CRACK) {
        wave = 90 * u * (1 - toTarget);
      }
      if (t >= MASTER_CRACK) {
        wave = 40 * u * (1 - util.progress(t, MASTER_CRACK, 6.0));
      }
      draw.drawWhip(ctx, hand.x, hand.y, tipX, tipY, wave, t * 18, env.ink, 2.6 * u);
      draw.drawBurst(ctx, state.masterTargetX, state.masterTargetY, 0.09 * env.height,
        util.progress(t, MASTER_CRACK, 6.1), 14, env.seed + 5);
      draw.drawPopText(ctx, 'CRACK!!', state.masterTargetX + 40 * u, state.masterTargetY - 60 * u, 50 * u,
        env.accent, env.paper, util.progress(t, MASTER_CRACK, 6.4));
    }

    if (env.bubbles) {
      const anchorX = info.headCenter.x + 10 * u;
      const anchorY = info.hatTop - 8 * u;
      draw.drawBubble(ctx, 'Whip-1 here, come in, please.', anchorX, anchorY,
        bubbleOptions(env, util.windowAlpha(t, 0.7, 2.2, 0.2)));
      draw.drawBubble(ctx, 'Perfect. See you shortly.', anchorX, anchorY,
        bubbleOptions(env, util.windowAlpha(t, 2.3, 3.4, 0.2)));
    }
  }

  function drawCrewMember(ctx, t, member, env) {
    if (t < member.appear) {
      return;
    }
    const u = env.unit;
    const rise = util.easeOutBack(util.progress(t, member.appear, member.appear + 0.4));
    const feetY = member.feetY + (1 - rise) * 0.35 * env.height;
    const alpha = util.progress(t, member.appear, member.appear + 0.15);

    const windup = util.easeInOutQuad(util.progress(t, member.crackAt - 0.45, member.crackAt - 0.08));
    const throwing = util.easeOutCubic(util.progress(t, member.crackAt - 0.08, member.crackAt));
    let shoulderAngle = util.lerp(0.35, 2.8, windup);
    shoulderAngle = util.lerp(shoulderAngle, 1.5, throwing);
    let elbowBend = util.lerp(0.2, -0.7, windup);
    elbowBend = util.lerp(elbowBend, 0, throwing);

    let mouth = 'smile';
    if (t > member.crackAt - 0.1 && t < member.crackAt + 0.5) {
      mouth = 'shout';
    }

    const info = draw.drawFigure(ctx, {
      x: member.x,
      y: feetY,
      height: member.height,
      hat: member.hat,
      direction: -1,
      walk: 0,
      armFront: { a: shoulderAngle, b: elbowBend },
      armBack: { a: 0.5, b: 0.2 },
      mouth: mouth,
      lineWidth: 3 * u,
      alpha: alpha,
      seed: member.seed
    }, env.ink, t);

    if (t > member.crackAt - 0.45) {
      const hand = info.rightHand;
      const backTip = { x: hand.x + 0.07 * env.width, y: hand.y + 0.03 * env.height };
      const toTarget = util.easeOutCubic(util.progress(t, member.crackAt - 0.08, member.crackAt));
      const tipX = util.lerp(backTip.x, member.tipX, toTarget);
      const tipY = util.lerp(backTip.y, member.tipY, toTarget);
      let wave = 16 * u;
      if (t >= member.crackAt - 0.08 && t < member.crackAt) {
        wave = 70 * u * (1 - toTarget);
      }
      if (t >= member.crackAt) {
        wave = 30 * u * (1 - util.progress(t, member.crackAt, member.crackAt + 0.4));
      }
      draw.drawWhip(ctx, hand.x, hand.y, tipX, tipY, wave, t * 18, env.ink, 2.2 * u);
      draw.drawBurst(ctx, member.tipX, member.tipY, 0.06 * env.height,
        util.progress(t, member.crackAt, member.crackAt + 0.55), 10, member.seed);
      draw.drawPopText(ctx, 'CRACK!', member.tipX - 20 * u, member.tipY - 50 * u, 36 * u,
        env.accent, env.paper, util.progress(t, member.crackAt, member.crackAt + 0.9));
    }

    if (env.bubbles && member.bubble.length > 0) {
      const showFrom = member.appear + 0.5;
      const lift = member.bubbleLevel * 75 * u;
      draw.drawBubble(ctx, member.bubble, info.headCenter.x, info.hatTop - 8 * u - lift,
        bubbleOptions(env, util.windowAlpha(t, showFrom, showFrom + 1.4, 0.2)));
    }
  }

  function drawScene(ctx, t, state, env) {
    drawMaster(ctx, t, state, env);
    for (let i = 0; i < state.crew.length; i++) {
      drawCrewMember(ctx, t, state.crew[i], env);
    }
  }

  window.Whip.engine.register({ id: 'reinforcements', duration: DURATION, setup: setup, draw: drawScene });
})();
