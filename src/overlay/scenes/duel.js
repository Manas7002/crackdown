// Scene "duel": western standoff. Countdown, whip crack, Claude's hat flies off.
(function () {
  const util = window.Whip.util;
  const draw = window.Whip.draw;

  const DURATION = 6.0;
  const CRACK_TIME = 2.8;
  const CLAUDE_COLOR = '#d9632b';

  function setup(env) {
    return {
      figureHeight: 260 * env.unit,
      masterX: env.width * 0.2,
      claudeX: env.width * 0.78,
      feetY: env.height * 0.8,
      events: [{ t: CRACK_TIME, type: 'crack', volume: 1.0 }]
    };
  }

  function drawCountdown(ctx, t, env) {
    const digits = [{ text: '3', start: 0.8 }, { text: '2', start: 1.4 }, { text: '1', start: 2.0 }];
    for (let i = 0; i < digits.length; i++) {
      draw.drawPopText(ctx, digits[i].text, env.width * 0.5, env.height * 0.36, 170 * env.unit,
        env.accent, env.paper, util.progress(t, digits[i].start, digits[i].start + 0.7));
    }
  }

  function drawScene(ctx, t, state, env) {
    const u = env.unit;
    const slide = util.easeOutCubic(util.progress(t, 0, 0.5));
    const masterX = util.lerp(-0.12 * env.width, state.masterX, slide);
    const claudeX = util.lerp(1.12 * env.width, state.claudeX, slide);
    let walk = 0;
    if (slide < 1) {
      walk = Math.sin(t * 14) * 0.9;
    }

    // master: waits, then winds up and cracks at CRACK_TIME
    const windup = util.easeInOutQuad(util.progress(t, CRACK_TIME - 0.35, CRACK_TIME - 0.08));
    const throwing = util.easeOutCubic(util.progress(t, CRACK_TIME - 0.08, CRACK_TIME));
    let masterAngle = util.lerp(0.35, 2.85, windup);
    masterAngle = util.lerp(masterAngle, 1.5, throwing);
    let masterBend = util.lerp(0.2, -0.7, windup);
    masterBend = util.lerp(masterBend, 0, throwing);
    let masterMouth = 'flat';
    if (t > CRACK_TIME) {
      masterMouth = 'smile';
    }
    const master = draw.drawFigure(ctx, {
      x: masterX,
      y: state.feetY,
      height: state.figureHeight,
      hat: 'brown',
      direction: 1,
      walk: walk,
      armFront: { a: masterAngle, b: masterBend },
      armBack: { a: 0.25 - walk * 0.5, b: 0.15 },
      mouth: masterMouth,
      lineWidth: 3.2 * u,
      seed: 7
    }, env.ink, t);

    // Claude (orange figure facing left): nervous before the shot, flails after it, then types
    const hit = util.progress(t, CRACK_TIME, CRACK_TIME + 0.15);
    let claudeAngle = 0.35 + 0.05 * Math.sin(t * 9);
    let claudeBend = 0.2;
    if (hit > 0) {
      claudeAngle = util.lerp(claudeAngle, 3.0 + 0.2 * Math.sin(t * 25), hit);
      claudeBend = util.lerp(claudeBend, 0, hit);
    }
    const typing = util.progress(t, 4.0, 4.4);
    if (typing > 0) {
      claudeAngle = util.lerp(claudeAngle, 1.15 + 0.25 * Math.sin(t * 22), typing);
      claudeBend = util.lerp(claudeBend, 0.6 + 0.3 * Math.sin(t * 22 + 1), typing);
    }
    let claudeHat = 'bowler';
    if (t >= CRACK_TIME) {
      claudeHat = 'none';
    }
    let claudeMouth = 'flat';
    if (t > CRACK_TIME) {
      claudeMouth = 'shout';
    }
    if (t > 4.4) {
      claudeMouth = 'smile';
    }
    const claude = draw.drawFigure(ctx, {
      x: claudeX,
      y: state.feetY,
      height: state.figureHeight,
      hat: claudeHat,
      direction: -1,
      walk: -walk,
      armFront: { a: claudeAngle, b: claudeBend },
      armBack: { a: claudeAngle * 0.9, b: claudeBend },
      mouth: claudeMouth,
      lineWidth: 3.2 * u,
      seed: 31
    }, CLAUDE_COLOR, t);

    // countdown in the middle
    drawCountdown(ctx, t, env);

    // whip to Claude's hat
    if (t > CRACK_TIME - 0.35 && t < CRACK_TIME + 0.9) {
      const hand = master.rightHand;
      const target = { x: claude.headCenter.x - claude.radius * 0.5, y: claude.headCenter.y - claude.radius * 1.4 };
      const backTip = { x: hand.x - 0.12 * env.width, y: hand.y + 0.05 * env.height };
      const toTarget = util.easeOutCubic(util.progress(t, CRACK_TIME - 0.08, CRACK_TIME));
      const tipX = util.lerp(backTip.x, target.x, toTarget);
      const tipY = util.lerp(backTip.y, target.y, toTarget);
      let wave = 22 * u;
      if (t >= CRACK_TIME - 0.08 && t < CRACK_TIME) {
        wave = 90 * u * (1 - toTarget);
      }
      if (t >= CRACK_TIME) {
        wave = 40 * u * (1 - util.progress(t, CRACK_TIME, CRACK_TIME + 0.7));
      }
      const whipFade = 1 - util.progress(t, CRACK_TIME + 0.5, CRACK_TIME + 0.9);
      ctx.save();
      ctx.globalAlpha = ctx.globalAlpha * whipFade;
      draw.drawWhip(ctx, hand.x, hand.y, tipX, tipY, wave, t * 18, env.ink, 2.6 * u);
      ctx.restore();
      draw.drawBurst(ctx, target.x, target.y, 0.09 * env.height, util.progress(t, CRACK_TIME, CRACK_TIME + 0.55), 14, env.seed);
      draw.drawPopText(ctx, 'CRACK!!', target.x - 170 * u, target.y - 120 * u, 54 * u,
        env.accent, env.paper, util.progress(t, CRACK_TIME, CRACK_TIME + 1.1));
    }

    // the hat flies away, spinning
    const flight = t - CRACK_TIME;
    if (flight > 0 && flight < 1.6) {
      const startX = claude.headCenter.x;
      const startY = claude.headCenter.y - claude.radius;
      const hatX = startX + 260 * u * flight;
      const hatY = startY - 420 * u * flight + 520 * u * flight * flight;
      ctx.save();
      ctx.lineWidth = 3 * u;
      ctx.lineJoin = 'round';
      ctx.translate(hatX, hatY);
      ctx.rotate(flight * 9);
      draw.drawHat(ctx, 'bowler', 0, 0, claude.radius, -1, CLAUDE_COLOR);
      ctx.restore();
    }

    if (env.bubbles) {
      draw.drawBubble(ctx, 'Fine, fine, I\'m typing!', claude.headCenter.x - claude.radius * 0.5,
        claude.headCenter.y - claude.radius * 1.6, {
          fontSize: 30 * u,
          ink: CLAUDE_COLOR,
          paper: env.paper,
          alpha: util.windowAlpha(t, CRACK_TIME + 0.25, 5.4, 0.25),
          lineWidth: 2.2 * u,
          screenWidth: env.width
        });
    }
  }

  window.Whip.engine.register({ id: 'duel', duration: DURATION, setup: setup, draw: drawScene });
})();
