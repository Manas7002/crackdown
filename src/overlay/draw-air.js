// Drawing for the air strike: bombers, bombs and explosions.
// If src/overlay/assets/bomber.png exists (side view, nose pointing right, transparent
// background), it is used instead of the drawn bomber.
(function () {
  const util = window.Whip.util;

  const OUTLINE = '#2b3118';
  let photo = null;
  let photoReady = false;

  function loadPhoto() {
    photo = new Image();
    photo.onload = function () {
      photoReady = true;
    };
    photo.onerror = function () {
      photoReady = false;
    };
    photo.src = 'assets/bomber.png';
  }

  function starPath(ctx, radius) {
    ctx.beginPath();
    for (let i = 0; i < 10; i++) {
      let pointRadius = radius;
      if (i % 2 === 1) {
        pointRadius = radius * 0.42;
      }
      const angle = -Math.PI / 2 + (i * Math.PI) / 5;
      const px = Math.cos(angle) * pointRadius;
      const py = Math.sin(angle) * pointRadius;
      if (i === 0) {
        ctx.moveTo(px, py);
      } else {
        ctx.lineTo(px, py);
      }
    }
    ctx.closePath();
  }

  function drawPropeller(ctx, x, y, length, time, scale) {
    const discHeight = 0.075 * length * scale;
    ctx.save();
    ctx.translate(x, y);
    ctx.fillStyle = 'rgba(210, 214, 220, 0.35)';
    ctx.beginPath();
    ctx.ellipse(0, 0, 0.012 * length, discHeight, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(40, 40, 40, 0.7)';
    ctx.lineWidth = 0.008 * length;
    const bladeAngle = time * 45;
    ctx.beginPath();
    ctx.moveTo(0, Math.sin(bladeAngle) * discHeight);
    ctx.lineTo(0, -Math.sin(bladeAngle) * discHeight);
    ctx.stroke();
    ctx.restore();
  }

  // Olive propeller bomber seen from slightly below, flying to the right.
  function drawBomber(ctx, x, y, length, time) {
    if (photo === null) {
      loadPhoto();
    }
    if (photoReady) {
      const photoHeight = length * (photo.height / photo.width);
      ctx.drawImage(photo, x - length / 2, y - photoHeight / 2, length, photoHeight);
      return;
    }

    const L = length;
    ctx.save();
    ctx.translate(x, y);
    ctx.lineJoin = 'round';
    ctx.lineWidth = Math.max(1.5, 0.006 * L);
    ctx.strokeStyle = OUTLINE;

    // far wing (behind the fuselage)
    ctx.fillStyle = '#566329';
    ctx.beginPath();
    ctx.moveTo(-0.18 * L, -0.07 * L);
    ctx.lineTo(0.06 * L, -0.07 * L);
    ctx.lineTo(0.02 * L, -0.17 * L);
    ctx.lineTo(-0.16 * L, -0.17 * L);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    drawPropeller(ctx, 0.1 * L, -0.125 * L, L, time, 0.6);

    // tail fin and stabilizer
    ctx.fillStyle = '#5c6a31';
    ctx.beginPath();
    ctx.moveTo(-0.5 * L, -0.02 * L);
    ctx.lineTo(-0.46 * L, -0.2 * L);
    ctx.lineTo(-0.37 * L, -0.2 * L);
    ctx.lineTo(-0.31 * L, -0.06 * L);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(-0.43 * L, 0.0, 0.075 * L, 0.022 * L, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // fuselage with top-to-bottom shading
    const shade = ctx.createLinearGradient(0, -0.11 * L, 0, 0.09 * L);
    shade.addColorStop(0, '#93a25b');
    shade.addColorStop(0.5, '#6b7a3a');
    shade.addColorStop(1, '#46522a');
    ctx.fillStyle = shade;
    ctx.beginPath();
    ctx.moveTo(-0.5 * L, -0.02 * L);
    ctx.bezierCurveTo(-0.25 * L, -0.1 * L, 0.3 * L, -0.11 * L, 0.5 * L, -0.03 * L);
    ctx.bezierCurveTo(0.54 * L, 0.0, 0.52 * L, 0.045 * L, 0.44 * L, 0.06 * L);
    ctx.bezierCurveTo(0.2 * L, 0.09 * L, -0.25 * L, 0.08 * L, -0.5 * L, 0.01 * L);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // cockpit glass
    ctx.fillStyle = '#b9d6e8';
    ctx.beginPath();
    ctx.ellipse(0.34 * L, -0.045 * L, 0.06 * L, 0.028 * L, -0.15, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // near wing (hangs below the fuselage in this view)
    ctx.fillStyle = '#7a8a43';
    ctx.beginPath();
    ctx.moveTo(-0.24 * L, 0.04 * L);
    ctx.lineTo(0.1 * L, 0.04 * L);
    ctx.lineTo(0.17 * L, 0.21 * L);
    ctx.lineTo(-0.13 * L, 0.21 * L);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#4d5a2a';
    ctx.beginPath();
    ctx.ellipse(0.02 * L, 0.13 * L, 0.07 * L, 0.028 * L, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    drawPropeller(ctx, 0.095 * L, 0.13 * L, L, time + 0.4, 1.0);

    // white star on a blue disc (fuselage) and on the wing
    ctx.save();
    ctx.translate(-0.17 * L, 0.0);
    ctx.fillStyle = '#2c4a8c';
    ctx.beginPath();
    ctx.arc(0, 0, 0.036 * L, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    starPath(ctx, 0.03 * L);
    ctx.fill();
    ctx.restore();
    ctx.save();
    ctx.translate(-0.05 * L, 0.165 * L);
    ctx.fillStyle = '#2c4a8c';
    ctx.beginPath();
    ctx.arc(0, 0, 0.03 * L, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    starPath(ctx, 0.025 * L);
    ctx.fill();
    ctx.restore();

    ctx.restore();
  }

  // Falling bomb. angle = 0 means pointing right; positive turns the nose downward.
  function drawBomb(ctx, x, y, angle, size) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    ctx.fillStyle = '#3b4226';
    ctx.strokeStyle = '#d7dac6'; // light edge so bombs stay visible on dark backgrounds
    ctx.lineWidth = Math.max(1, size * 0.1);
    ctx.beginPath();
    ctx.ellipse(0, 0, size, size * 0.38, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-size * 0.8, 0);
    ctx.lineTo(-size * 1.35, -size * 0.55);
    ctx.lineTo(-size * 1.35, size * 0.55);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  // Fireball, sparks and rising smoke. p goes 0 -> 1.
  function drawExplosion(ctx, x, y, radius, p, seed) {
    if (p <= 0 || p >= 1) {
      return;
    }
    const grow = util.easeOutCubic(util.progress(p, 0, 0.35));
    const fireAlpha = util.progress(p, 0, 0.06) * (1 - util.progress(p, 0.3, 0.7));

    // smoke puffs
    const smokeAlpha = 0.55 * util.progress(p, 0.15, 0.4) * (1 - util.progress(p, 0.55, 1));
    if (smokeAlpha > 0.01) {
      ctx.save();
      for (let i = 0; i < 5; i++) {
        const sideways = util.hashNoise(seed + i * 3) * radius * 0.9;
        const rise = radius * (0.3 + 0.9 * util.progress(p, 0.15, 1)) + i * radius * 0.08;
        const puffRadius = radius * (0.45 + 0.12 * i) * (0.5 + 0.5 * util.progress(p, 0.1, 0.8));
        ctx.fillStyle = 'rgba(78, 72, 66, ' + smokeAlpha + ')';
        ctx.beginPath();
        ctx.arc(x + sideways, y - rise, puffRadius, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    if (fireAlpha > 0.01) {
      const fireRadius = radius * grow;
      const gradient = ctx.createRadialGradient(x, y, 0, x, y, fireRadius);
      gradient.addColorStop(0, 'rgba(255, 247, 200, 1)');
      gradient.addColorStop(0.25, 'rgba(255, 200, 58, 1)');
      gradient.addColorStop(0.6, 'rgba(240, 102, 26, 0.95)');
      gradient.addColorStop(1, 'rgba(120, 40, 10, 0)');
      ctx.save();
      ctx.globalAlpha = ctx.globalAlpha * fireAlpha;
      ctx.fillStyle = gradient;
      ctx.beginPath();
      ctx.arc(x, y, fireRadius, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = '#f5a02f';
      ctx.lineWidth = Math.max(1.5, radius * 0.04);
      ctx.lineCap = 'round';
      for (let i = 0; i < 9; i++) {
        const angle = (i / 9) * Math.PI * 2 + util.hashNoise(seed + i) * 0.3;
        const inner = fireRadius * 0.8;
        const outer = fireRadius * (1.15 + 0.25 * ((util.hashNoise(seed + i + 20) + 1) / 2));
        ctx.beginPath();
        ctx.moveTo(x + Math.cos(angle) * inner, y + Math.sin(angle) * inner);
        ctx.lineTo(x + Math.cos(angle) * outer, y + Math.sin(angle) * outer);
        ctx.stroke();
      }
      ctx.restore();
    }
  }

  window.Whip.drawAir = { drawBomber: drawBomber, drawBomb: drawBomb, drawExplosion: drawExplosion };
})();
