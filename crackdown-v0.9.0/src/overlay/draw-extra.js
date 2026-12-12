// Drawing for the World Destroyer (meteor, shockwaves, button) and Jurassic Whip (T-rex, dust).
(function () {
  const util = window.Whip.util;

  function drawMeteor(ctx, headX, headY, tailX, tailY, radius) {
    const dx = tailX - headX;
    const dy = tailY - headY;
    const length = Math.sqrt(dx * dx + dy * dy);
    if (length < 1) {
      return;
    }
    const perpX = -dy / length;
    const perpY = dx / length;
    ctx.save();

    const tail = ctx.createLinearGradient(headX, headY, tailX, tailY);
    tail.addColorStop(0, 'rgba(255, 214, 120, 0.95)');
    tail.addColorStop(0.5, 'rgba(255, 140, 40, 0.6)');
    tail.addColorStop(1, 'rgba(255, 90, 20, 0)');
    ctx.fillStyle = tail;
    ctx.beginPath();
    ctx.moveTo(headX + perpX * radius, headY + perpY * radius);
    ctx.lineTo(tailX, tailY);
    ctx.lineTo(headX - perpX * radius, headY - perpY * radius);
    ctx.closePath();
    ctx.fill();

    const glow = ctx.createRadialGradient(headX, headY, 0, headX, headY, radius * 2.2);
    glow.addColorStop(0, 'rgba(255, 250, 220, 0.95)');
    glow.addColorStop(0.4, 'rgba(255, 170, 60, 0.7)');
    glow.addColorStop(1, 'rgba(255, 120, 30, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(headX, headY, radius * 2.2, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#5a3a26';
    ctx.strokeStyle = '#2a1a10';
    ctx.lineWidth = radius * 0.15;
    ctx.beginPath();
    const corners = 9;
    for (let i = 0; i < corners; i++) {
      const angle = (i / corners) * Math.PI * 2;
      const cornerRadius = radius * (0.85 + 0.2 * util.hashNoise(i * 3.3));
      const px = headX + Math.cos(angle) * cornerRadius;
      const py = headY + Math.sin(angle) * cornerRadius;
      if (i === 0) {
        ctx.moveTo(px, py);
      } else {
        ctx.lineTo(px, py);
      }
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  // Three flattened rings spreading out over the ground. p goes 0 -> 1.
  function drawShockRings(ctx, x, y, maxRadius, p, ink) {
    if (p <= 0 || p >= 1) {
      return;
    }
    ctx.save();
    for (let k = 0; k < 3; k++) {
      const ringProgress = util.progress(p, k * 0.12, k * 0.12 + 0.7);
      if (ringProgress > 0 && ringProgress < 1) {
        const radius = maxRadius * util.easeOutCubic(ringProgress);
        ctx.globalAlpha = 0.8 * (1 - ringProgress);
        ctx.strokeStyle = '#f08a24';
        ctx.lineWidth = 7 * (1 - ringProgress) + 1;
        ctx.beginPath();
        ctx.ellipse(x, y, radius, radius * 0.4, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.strokeStyle = ink;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.ellipse(x, y, radius * 0.97, radius * 0.39, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
    }
    ctx.restore();
  }

  // Gentle full-screen warm wash (one slow rise and fall, never a strobe). amount 0..1.
  function drawWash(ctx, width, height, amount) {
    if (amount <= 0.005) {
      return;
    }
    ctx.save();
    ctx.fillStyle = 'rgba(255, 246, 220, ' + amount + ')';
    ctx.fillRect(0, 0, width, height);
    ctx.restore();
  }

  function drawPedestal(ctx, x, groundY, width, height, pressAmount, ink) {
    const topY = groundY - height;
    ctx.save();
    ctx.fillStyle = '#7b8089';
    ctx.strokeStyle = ink;
    ctx.lineWidth = width * 0.04;
    ctx.beginPath();
    ctx.rect(x - width / 2, topY, width, height);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#4b4f57';
    ctx.beginPath();
    ctx.ellipse(x, topY, width * 0.36, width * 0.1, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    const domeLift = width * 0.16 * (1 - pressAmount);
    ctx.fillStyle = '#d8281a';
    ctx.beginPath();
    ctx.ellipse(x, topY - domeLift * 0.4, width * 0.34, width * 0.12 + domeLift * 0.6, 0, Math.PI, Math.PI * 2);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  // Line-art T-rex in side view, facing right. phase advances while walking.
  // Returns the top of its head so a rider can be placed there.
  function drawRex(ctx, x, groundY, length, phase, ink, lineWidth) {
    const s = length / 124;
    const bob = Math.abs(Math.sin(phase)) * 2 * s;
    const originX = x;
    const originY = groundY - 22 * s - bob;
    function px(localX) {
      return originX + localX * s;
    }
    function py(localY) {
      return originY + localY * s;
    }

    ctx.save();
    ctx.strokeStyle = ink;
    ctx.fillStyle = ink;
    ctx.lineWidth = lineWidth;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    // tail
    ctx.beginPath();
    ctx.moveTo(px(-20), py(-26));
    ctx.bezierCurveTo(px(-36), py(-32), px(-52), py(-20), px(-62), py(-6));
    ctx.bezierCurveTo(px(-52), py(-12), px(-36), py(-8), px(-18), py(-6));
    ctx.stroke();

    // torso
    ctx.beginPath();
    ctx.ellipse(px(0), py(-18), 22 * s, 14 * s, 0, 0, Math.PI * 2);
    ctx.stroke();

    // neck and head
    ctx.beginPath();
    ctx.moveTo(px(14), py(-30));
    ctx.bezierCurveTo(px(22), py(-44), px(28), py(-54), px(32), py(-58));
    ctx.lineTo(px(52), py(-62));
    ctx.lineTo(px(63), py(-54));
    ctx.lineTo(px(63), py(-47));
    ctx.lineTo(px(36), py(-43));
    ctx.bezierCurveTo(px(30), py(-38), px(24), py(-32), px(18), py(-24));
    ctx.stroke();

    // eye, nostril, teeth
    ctx.beginPath();
    ctx.arc(px(46), py(-55), 1.8 * s, 0, Math.PI * 2);
    ctx.arc(px(60), py(-52), 1.1 * s, 0, Math.PI * 2);
    ctx.fill();
    ctx.lineWidth = lineWidth * 0.6;
    ctx.beginPath();
    for (let i = 0; i < 5; i++) {
      const toothX = 40 + i * 4.8;
      ctx.moveTo(px(toothX), py(-44.5));
      ctx.lineTo(px(toothX + 2.2), py(-40.5));
      ctx.lineTo(px(toothX + 4.4), py(-44.5));
    }
    ctx.stroke();
    ctx.lineWidth = lineWidth;

    // tiny arm
    ctx.beginPath();
    ctx.moveTo(px(14), py(-22));
    ctx.lineTo(px(23), py(-16));
    ctx.lineTo(px(21), py(-11));
    ctx.stroke();

    // legs: two, half a stride apart
    for (let j = 0; j < 2; j++) {
      const legPhase = phase + j * Math.PI;
      const swing = Math.sin(legPhase);
      let lift = Math.cos(legPhase);
      if (lift < 0) {
        lift = 0;
      }
      const hipX = -2 + j * 3;
      const kneeX = hipX + 6 + 7 * swing;
      const footX = hipX + 4 + 13 * swing;
      const footY = 22 - 5 * lift;
      ctx.beginPath();
      ctx.moveTo(px(hipX), py(-8));
      ctx.lineTo(px(kneeX), py(6));
      ctx.lineTo(px(footX), py(footY));
      ctx.lineTo(px(footX + 9), py(footY));
      ctx.stroke();
    }

    ctx.restore();
    return { headTopX: px(40), headTopY: py(-61.5), headFrontX: px(63) };
  }

  // Dust puff from a footfall. p goes 0 -> 1.
  function drawDust(ctx, x, y, size, p) {
    if (p <= 0 || p >= 1) {
      return;
    }
    const spread = util.easeOutCubic(p);
    ctx.save();
    for (let i = 0; i < 4; i++) {
      const direction = -1.5 + i;
      const puffX = x + direction * size * 0.7 * spread;
      const puffY = y - size * 0.25 * spread - i * size * 0.05;
      const puffRadius = size * (0.35 + 0.25 * spread);
      ctx.fillStyle = 'rgba(150, 140, 130, ' + 0.5 * (1 - p) + ')';
      ctx.beginPath();
      ctx.arc(puffX, puffY, puffRadius, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  window.Whip.drawExtra = {
    drawMeteor: drawMeteor,
    drawShockRings: drawShockRings,
    drawWash: drawWash,
    drawPedestal: drawPedestal,
    drawRex: drawRex,
    drawDust: drawDust
  };
})();
