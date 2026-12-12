// Scene "jurassic": a line-art T-rex stomps across the bottom with the whip figure riding its head.
(function () {
  const util = window.Whip.util;
  const draw = window.Whip.draw;
  const extra = window.Whip.drawExtra;

  const DURATION = 6.4;
  const WALK_START = 0.3;
  const WALK_END = 6.0;
  const STEP_SECONDS = Math.PI / 5.5; // one footfall (walk phase = time * 5.5)
  const CRACK_TIMES = [2.62, 4.3];

  function rexX(t, env) {
    return util.lerp(-0.25 * env.width, 1.3 * env.width, util.progress(t, WALK_START, WALK_END));
  }

  function setup(env) {
    const events = [];
    const steps = [];
    for (let k = 0; k < 10; k++) {
      const stepTime = WALK_START + 0.3 + k * STEP_SECONDS;
      if (stepTime < WALK_END) {
        steps.push(stepTime);
        events.push({ t: stepTime, type: 'boom', volume: 0.15 });
      }
    }
    for (let i = 0; i < CRACK_TIMES.length; i++) {
      events.push({ t: CRACK_TIMES[i], type: 'crack', volume: 0.9 });
    }
    events.sort(function (first, second) {
      return first.t - second.t;
    });
    return {
      rexLength: 0.42 * env.width,
      groundY: env.height * 0.88,
      riderHeight: 190 * env.unit,
      steps: steps,
      events: events
    };
  }

  // Arm pose for the rider: winds up and cracks at each time in CRACK_TIMES.
  function riderArm(t) {
    let angle = 0.35;
    let bend = 0.2;
    for (let i = 0; i < CRACK_TIMES.length; i++) {
      const crackTime = CRACK_TIMES[i];
      const windup = util.easeInOutQuad(util.progress(t, crackTime - 0.6, crackTime - 0.12));
      const throwing = util.easeOutCubic(util.progress(t, crackTime - 0.12, crackTime));
      const relax = util.progress(t, crackTime + 0.1, crackTime + 0.6);
      const weight = util.progress(t, crackTime - 0.6, crackTime - 0.5) * (1 - relax);
      let crackAngle = util.lerp(0.35, 2.85, windup);
      crackAngle = util.lerp(crackAngle, 1.5, throwing);
      let crackBend = util.lerp(0.2, -0.7, windup);
      crackBend = util.lerp(crackBend, 0, throwing);
      angle = util.lerp(angle, crackAngle, weight);
      bend = util.lerp(bend, crackBend, weight);
    }
    return { a: angle, b: bend };
  }

  function drawScene(ctx, t, state, env) {
    const u = env.unit;
    const phase = t * 5.5;
    const x = rexX(t, env);

    // dust from earlier footfalls (drawn behind the rex)
    for (let i = 0; i < state.steps.length; i++) {
      const stepTime = state.steps[i];
      let sideShift = 8;
      if (i % 2 === 1) {
        sideShift = -6;
      }
      const dustX = rexX(stepTime, env) + sideShift * (state.rexLength / 124);
      extra.drawDust(ctx, dustX, state.groundY, 60 * u, (t - stepTime) / 0.9);
    }

    const rex = extra.drawRex(ctx, x, state.groundY, state.rexLength, phase, env.ink, 3.4 * u);

    // rider on the head
    const arm = riderArm(t);
    let mouth = 'smile';
    for (let i = 0; i < CRACK_TIMES.length; i++) {
      if (t > CRACK_TIMES[i] - 0.1 && t < CRACK_TIMES[i] + 0.5) {
        mouth = 'shout';
      }
    }
    const rider = draw.drawFigure(ctx, {
      x: rex.headTopX,
      y: rex.headTopY,
      height: state.riderHeight,
      hat: 'brown',
      direction: 1,
      walk: 0,
      armFront: arm,
      armBack: { a: 0.6, b: 0.2 },
      mouth: mouth,
      lineWidth: 3 * u,
      seed: 7
    }, env.ink, t);

    // whip for each crack
    for (let i = 0; i < CRACK_TIMES.length; i++) {
      const crackTime = CRACK_TIMES[i];
      if (t > crackTime - 0.6 && t < crackTime + 0.9) {
        const hand = rider.rightHand;
        const target = {
          x: util.clamp(rex.headFrontX + 0.22 * env.width, 0.1 * env.width, 0.88 * env.width),
          y: rex.headTopY - 0.12 * env.height
        };
        const backTip = { x: hand.x - 0.1 * env.width, y: hand.y + 0.04 * env.height };
        const toTarget = util.easeOutCubic(util.progress(t, crackTime - 0.12, crackTime));
        const tipX = util.lerp(backTip.x, target.x, toTarget);
        const tipY = util.lerp(backTip.y, target.y, toTarget);
        let wave = 20 * u;
        if (t >= crackTime - 0.12 && t < crackTime) {
          wave = 80 * u * (1 - toTarget);
        }
        if (t >= crackTime) {
          wave = 36 * u * (1 - util.progress(t, crackTime, crackTime + 0.6));
        }
        const whipFade = 1 - util.progress(t, crackTime + 0.4, crackTime + 0.9);
        ctx.save();
        ctx.globalAlpha = ctx.globalAlpha * whipFade;
        draw.drawWhip(ctx, hand.x, hand.y, tipX, tipY, wave, t * 18, env.ink, 2.4 * u);
        ctx.restore();
        draw.drawBurst(ctx, target.x, target.y, 0.08 * env.height, util.progress(t, crackTime, crackTime + 0.55), 12, env.seed + i);
        draw.drawPopText(ctx, 'CRACK!!', target.x, target.y - 60 * u, 50 * u,
          env.accent, env.paper, util.progress(t, crackTime, crackTime + 1.0));
      }
    }

    if (env.bubbles) {
      draw.drawBubble(ctx, 'Giddy up, Claude!', rider.headCenter.x + 10 * u, rider.hatTop - 8 * u, {
        fontSize: 30 * u,
        ink: env.ink,
        paper: env.paper,
        alpha: util.windowAlpha(t, 1.4, 3.4, 0.25),
        lineWidth: 2.2 * u,
        screenWidth: env.width
      });
    }
  }

  window.Whip.engine.register({ id: 'jurassic', duration: DURATION, setup: setup, draw: drawScene });
})();
