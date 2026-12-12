// Scene "airstrike": "TAKE COVER!!!", three bombers cross the screen dropping bombs, explosions below.
(function () {
  const util = window.Whip.util;
  const draw = window.Whip.draw;
  const air = window.Whip.drawAir;

  const DURATION = 6.2;
  const PLANES = [
    { start: 0.9, duration: 3.0, yFraction: 0.17, lengthFraction: 0.2 },
    { start: 1.3, duration: 3.2, yFraction: 0.3, lengthFraction: 0.16 },
    { start: 1.7, duration: 2.9, yFraction: 0.11, lengthFraction: 0.23 }
  ];
  const DROP_FRACTIONS = [0.28, 0.42, 0.56, 0.7];
  const EXPLOSION_LIFETIME = 1.3;

  function planePosition(plane, t, env) {
    const f = util.progress(t, plane.start, plane.start + plane.duration);
    return {
      x: util.lerp(-0.3 * env.width, 1.3 * env.width, f),
      y: plane.yFraction * env.height + 6 * env.unit * Math.sin(t * 3 + plane.start * 5)
    };
  }

  function setup(env) {
    const random = util.seededRandom(env.seed);
    const events = [];
    const planes = [];
    const bombs = [];

    // smaller (farther) planes are drawn first
    const ordered = PLANES.slice().sort(function (first, second) {
      return first.lengthFraction - second.lengthFraction;
    });
    for (let i = 0; i < ordered.length; i++) {
      const plane = ordered[i];
      planes.push(plane);
      events.push({ t: plane.start + 0.1, type: 'whoosh', volume: 0.6 });
      for (let k = 0; k < DROP_FRACTIONS.length; k++) {
        const dropTime = plane.start + DROP_FRACTIONS[k] * plane.duration;
        const dropPosition = planePosition(plane, dropTime, env);
        const fall = 0.75 + 0.25 * random();
        const landX = dropPosition.x + (0.04 + 0.03 * random()) * env.width;
        bombs.push({
          dropTime: dropTime,
          fall: fall,
          dropX: dropPosition.x,
          dropY: dropPosition.y,
          landX: landX,
          landY: env.height * (0.62 + 0.28 * random()),
          radius: (0.055 + 0.03 * random()) * env.height,
          seed: Math.floor(random() * 1000)
        });
        events.push({ t: dropTime + fall, type: 'boom', volume: 0.45 + 0.2 * random() });
      }
    }
    events.sort(function (first, second) {
      return first.t - second.t;
    });
    return {
      planes: planes,
      bombs: bombs,
      events: events,
      figureHeight: 260 * env.unit,
      homeX: env.width * 0.14,
      feetY: env.height * 0.8
    };
  }

  function drawMaster(ctx, t, state, env) {
    const u = env.unit;
    const slide = util.easeOutCubic(util.progress(t, 0, 0.45));
    const figureX = util.lerp(-0.12 * env.width, state.homeX, slide);
    let walk = 0;
    if (slide < 1) {
      walk = Math.sin(t * 14) * 0.9;
    }

    // ducks with arms over the head while the planes are overhead, stands up at the end
    const duck = util.easeOutCubic(util.progress(t, 0.55, 0.85)) * (1 - util.easeInOutQuad(util.progress(t, 4.8, 5.3)));
    const height = util.lerp(state.figureHeight, state.figureHeight * 0.8, duck);
    const shoulderAngle = util.lerp(0.35, 3.0, duck);
    const elbowBend = util.lerp(0.2, 0.0, duck);

    let mouth = 'flat';
    if (t > 0.55 && t < 1.9) {
      mouth = 'shout';
    }

    const info = draw.drawFigure(ctx, {
      x: figureX,
      y: state.feetY,
      height: height,
      hat: 'brown',
      direction: 1,
      walk: walk,
      armFront: { a: shoulderAngle, b: elbowBend },
      armBack: { a: util.lerp(0.25 - walk * 0.5, 3.0, duck), b: util.lerp(0.15, 0, duck) },
      mouth: mouth,
      lineWidth: 3.2 * u,
      seed: 7
    }, env.ink, t);

    if (env.bubbles) {
      draw.drawBubble(ctx, 'TAKE COVER!!!', info.headCenter.x + 10 * u, info.hatTop - 8 * u, {
        fontSize: 32 * u,
        ink: env.ink,
        paper: env.paper,
        accent: env.accent,
        alpha: util.windowAlpha(t, 0.55, 2.0, 0.2),
        lineWidth: 2.4 * u,
        screenWidth: env.width,
        shake: t
      });
    }
  }

  function drawScene(ctx, t, state, env) {
    const u = env.unit;
    drawMaster(ctx, t, state, env);

    for (let i = 0; i < state.planes.length; i++) {
      const plane = state.planes[i];
      if (t >= plane.start && t <= plane.start + plane.duration) {
        const position = planePosition(plane, t, env);
        air.drawBomber(ctx, position.x, position.y, plane.lengthFraction * env.width, t);
      }
    }

    for (let i = 0; i < state.bombs.length; i++) {
      const bomb = state.bombs[i];
      const fallProgress = (t - bomb.dropTime) / bomb.fall;
      if (fallProgress >= 0 && fallProgress < 1) {
        const x = util.lerp(bomb.dropX, bomb.landX, fallProgress);
        const y = util.lerp(bomb.dropY, bomb.landY, fallProgress * fallProgress);
        const angle = util.lerp(0.2, 1.45, util.easeOutCubic(fallProgress));
        air.drawBomb(ctx, x, y, angle, 14 * u);
      }
      const explosionProgress = (t - (bomb.dropTime + bomb.fall)) / EXPLOSION_LIFETIME;
      air.drawExplosion(ctx, bomb.landX, bomb.landY, bomb.radius, explosionProgress, bomb.seed);
    }
  }

  window.Whip.engine.register({ id: 'airstrike', duration: DURATION, setup: setup, draw: drawScene });
})();
