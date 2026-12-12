// Hand-drawn style building blocks: stick figures, hats, whips, bubbles, bursts, cracks.
(function () {
  const util = window.Whip.util;

  const FONT_FAMILY = '"Segoe UI", "Helvetica Neue", Arial, sans-serif';
  const HAT_FILL = {
    brown: '#7a4a22',
    crown: '#f2c230',
    red: '#d8382e',
    blue: '#2f6fd6',
    straw: '#e7c85a',
    bowler: '#3a3a3d',
    helmet: '#9aa0a6'
  };

  // Wobble that changes about 8 times a second, like a boiling hand-drawn line.
  function jitter(seed, time) {
    const tick = Math.floor(time * 8);
    return util.hashNoise(seed * 13.7 + tick * 3.1);
  }

  function wobblyLine(ctx, x1, y1, x2, y2, seed, time, amount) {
    const segments = 4;
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    for (let i = 1; i <= segments; i++) {
      const fraction = i / segments;
      let pointX = util.lerp(x1, x2, fraction);
      let pointY = util.lerp(y1, y2, fraction);
      if (i < segments) {
        pointX = pointX + jitter(seed + i, time) * amount;
        pointY = pointY + jitter(seed + i + 50, time) * amount;
      }
      ctx.lineTo(pointX, pointY);
    }
    ctx.stroke();
  }

  // Draws the hat and returns the y coordinate of its top (for placing bubbles).
  function drawHat(ctx, kind, centerX, topY, radius, direction, ink) {
    if (kind === undefined || kind === 'none') {
      return topY;
    }
    ctx.fillStyle = HAT_FILL[kind];
    ctx.strokeStyle = ink;

    if (kind === 'brown' || kind === 'bowler' || kind === 'straw') {
      let brimWidth = 1.5 * radius;
      if (kind === 'straw') {
        brimWidth = 2.0 * radius;
      }
      let crownHeight = 0.95 * radius;
      if (kind === 'straw') {
        crownHeight = 0.6 * radius;
      }
      ctx.beginPath();
      if (kind === 'bowler') {
        ctx.moveTo(centerX - 0.95 * radius, topY + 0.1 * radius);
        ctx.quadraticCurveTo(centerX - 0.95 * radius, topY - crownHeight * 1.3, centerX, topY - crownHeight * 1.3);
        ctx.quadraticCurveTo(centerX + 0.95 * radius, topY - crownHeight * 1.3, centerX + 0.95 * radius, topY + 0.1 * radius);
      } else {
        ctx.moveTo(centerX - 0.85 * radius, topY + 0.1 * radius);
        ctx.lineTo(centerX - 0.7 * radius, topY - crownHeight);
        ctx.lineTo(centerX + 0.7 * radius, topY - crownHeight);
        ctx.lineTo(centerX + 0.85 * radius, topY + 0.1 * radius);
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.ellipse(centerX, topY + 0.1 * radius, brimWidth, 0.28 * radius, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      return topY - crownHeight;
    }

    if (kind === 'crown') {
      ctx.beginPath();
      ctx.moveTo(centerX - 0.8 * radius, topY + 0.1 * radius);
      ctx.lineTo(centerX - 0.8 * radius, topY - 0.7 * radius);
      ctx.lineTo(centerX - 0.4 * radius, topY - 0.3 * radius);
      ctx.lineTo(centerX, topY - 0.95 * radius);
      ctx.lineTo(centerX + 0.4 * radius, topY - 0.3 * radius);
      ctx.lineTo(centerX + 0.8 * radius, topY - 0.7 * radius);
      ctx.lineTo(centerX + 0.8 * radius, topY + 0.1 * radius);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      return topY - 0.95 * radius;
    }

    if (kind === 'red' || kind === 'blue') {
      ctx.beginPath();
      ctx.arc(centerX, topY + 0.15 * radius, 1.0 * radius, Math.PI, Math.PI * 2);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.rect(centerX, topY + 0.02 * radius, direction * 1.7 * radius, 0.24 * radius);
      ctx.fill();
      ctx.stroke();
      return topY - 0.85 * radius;
    }

    // helmet
    ctx.beginPath();
    ctx.arc(centerX, topY + 0.25 * radius, 1.15 * radius, Math.PI, Math.PI * 2);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(centerX - 1.3 * radius, topY + 0.25 * radius);
    ctx.lineTo(centerX + 1.3 * radius, topY + 0.25 * radius);
    ctx.stroke();
    return topY - 0.9 * radius;
  }

  function armPoints(shoulderX, shoulderY, arm, length, direction) {
    const elbowX = shoulderX + direction * length * Math.sin(arm.a);
    const elbowY = shoulderY + length * Math.cos(arm.a);
    const total = arm.a + arm.b;
    const handX = elbowX + direction * length * Math.sin(total);
    const handY = elbowY + length * Math.cos(total);
    return { elbowX: elbowX, elbowY: elbowY, handX: handX, handY: handY };
  }

  // fig: { x, y (feet), height, hat, direction (1 or -1), walk (-1..1),
  //        armFront {a,b}, armBack {a,b}, mouth, lineWidth, alpha, seed }
  // Arm angles: a = shoulder angle from straight down (0 = down, 1.57 = forward, 3.14 = up),
  //             b = extra elbow bend.
  // Returns { rightHand, headCenter, hatTop } so callers can attach whips and bubbles.
  function drawFigure(ctx, fig, ink, time) {
    const height = fig.height;
    const direction = fig.direction || 1;
    const radius = 0.1 * height;
    const hipX = fig.x;
    const hipY = fig.y - 0.38 * height;
    const shoulderY = fig.y - 0.72 * height;
    const headCenterY = shoulderY - 1.15 * radius;
    const seed = fig.seed || 1;
    const wobble = fig.lineWidth * 0.35;
    const walk = fig.walk || 0;

    ctx.save();
    if (fig.alpha !== undefined) {
      ctx.globalAlpha = ctx.globalAlpha * fig.alpha;
    }
    ctx.strokeStyle = ink;
    ctx.fillStyle = ink;
    ctx.lineWidth = fig.lineWidth;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    // legs
    const leftFootX = hipX - 0.09 * height + 0.1 * height * walk;
    const rightFootX = hipX + 0.09 * height - 0.1 * height * walk;
    wobblyLine(ctx, hipX, hipY, leftFootX, fig.y, seed + 1, time, wobble);
    wobblyLine(ctx, hipX, hipY, rightFootX, fig.y, seed + 2, time, wobble);
    // body
    wobblyLine(ctx, hipX, hipY, hipX, shoulderY, seed + 3, time, wobble);

    // arms
    const armLength = 0.22 * height;
    const back = armPoints(hipX, shoulderY, fig.armBack, armLength, direction);
    const front = armPoints(hipX, shoulderY, fig.armFront, armLength, direction);
    wobblyLine(ctx, hipX, shoulderY, back.elbowX, back.elbowY, seed + 4, time, wobble);
    wobblyLine(ctx, back.elbowX, back.elbowY, back.handX, back.handY, seed + 5, time, wobble);
    wobblyLine(ctx, hipX, shoulderY, front.elbowX, front.elbowY, seed + 6, time, wobble);
    wobblyLine(ctx, front.elbowX, front.elbowY, front.handX, front.handY, seed + 7, time, wobble);

    // head
    ctx.beginPath();
    ctx.arc(hipX, headCenterY, radius, 0, Math.PI * 2);
    ctx.stroke();
    const eyeX = hipX + direction * 0.3 * radius;
    const eyeY = headCenterY - 0.1 * radius;
    ctx.beginPath();
    ctx.arc(eyeX - 0.25 * radius, eyeY, 0.09 * radius, 0, Math.PI * 2);
    ctx.arc(eyeX + 0.25 * radius, eyeY, 0.09 * radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.lineWidth = fig.lineWidth * 0.7;
    ctx.beginPath();
    if (fig.mouth === 'shout') {
      ctx.ellipse(eyeX, headCenterY + 0.45 * radius, 0.22 * radius, 0.28 * radius, 0, 0, Math.PI * 2);
    } else if (fig.mouth === 'smile') {
      ctx.arc(eyeX, headCenterY + 0.15 * radius, 0.4 * radius, 0.15 * Math.PI, 0.85 * Math.PI);
    } else {
      ctx.moveTo(eyeX - 0.25 * radius, headCenterY + 0.45 * radius);
      ctx.lineTo(eyeX + 0.25 * radius, headCenterY + 0.45 * radius);
    }
    ctx.stroke();
    ctx.lineWidth = fig.lineWidth;

    const hatTop = drawHat(ctx, fig.hat, hipX, headCenterY - radius, radius, direction, ink);
    ctx.restore();

    return {
      rightHand: { x: front.handX, y: front.handY },
      leftHand: { x: back.handX, y: back.handY },
      headCenter: { x: hipX, y: headCenterY },
      hatTop: hatTop,
      radius: radius
    };
  }

  function drawPhone(ctx, x, y, size, ink) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(-0.25);
    ctx.fillStyle = '#2b2d33';
    ctx.strokeStyle = ink;
    ctx.lineWidth = size * 0.12;
    ctx.beginPath();
    ctx.rect(-size * 0.28, -size * 0.55, size * 0.56, size * 1.1);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  // Whip from hand to tip. wave = sideways wiggle in pixels, phase moves the wiggle.
  function drawWhip(ctx, handX, handY, tipX, tipY, wave, phase, ink, lineWidth) {
    const points = 28;
    const dx = tipX - handX;
    const dy = tipY - handY;
    const length = Math.sqrt(dx * dx + dy * dy);
    let perpX = 0;
    let perpY = 0;
    if (length > 0.001) {
      perpX = -dy / length;
      perpY = dx / length;
    }
    ctx.save();
    ctx.strokeStyle = ink;
    ctx.lineWidth = lineWidth;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    for (let i = 0; i <= points; i++) {
      const s = i / points;
      const offset = wave * Math.sin(s * Math.PI * 2.5 + phase) * s * (1 - s) * 2;
      const pointX = handX + dx * s + perpX * offset;
      const pointY = handY + dy * s + perpY * offset;
      if (i === 0) {
        ctx.moveTo(pointX, pointY);
      } else {
        ctx.lineTo(pointX, pointY);
      }
    }
    ctx.stroke();
    ctx.restore();
  }

  function roundedRectPath(ctx, x, y, width, height, radius) {
    ctx.beginPath();
    ctx.moveTo(x + radius, y);
    ctx.arcTo(x + width, y, x + width, y + height, radius);
    ctx.arcTo(x + width, y + height, x, y + height, radius);
    ctx.arcTo(x, y + height, x, y, radius);
    ctx.arcTo(x, y, x + width, y, radius);
    ctx.closePath();
  }

  // Speech bubble whose tail points at (anchorX, anchorY).
  // options: { fontSize, ink, paper, accent, alpha, lineWidth, screenWidth, shake }
  function drawBubble(ctx, text, anchorX, anchorY, options) {
    if (options.alpha <= 0.01) {
      return;
    }
    const fontSize = options.fontSize;
    ctx.save();
    ctx.globalAlpha = ctx.globalAlpha * options.alpha;
    ctx.font = 'bold ' + fontSize + 'px ' + FONT_FAMILY;
    const textWidth = ctx.measureText(text).width;
    const padX = fontSize * 0.7;
    const boxWidth = textWidth + padX * 2;
    const boxHeight = fontSize * 1.7;
    const tailHeight = fontSize * 1.1;

    let boxX = anchorX - boxWidth * 0.22;
    boxX = util.clamp(boxX, 10, options.screenWidth - boxWidth - 10);
    let boxY = anchorY - tailHeight - boxHeight;
    if (boxY < 10) {
      boxY = 10;
    }
    if (options.shake) {
      boxX = boxX + util.hashNoise(Math.floor(options.shake * 20)) * fontSize * 0.12;
      boxY = boxY + util.hashNoise(Math.floor(options.shake * 20) + 99) * fontSize * 0.12;
    }

    let border = options.ink;
    let textColor = options.ink;
    if (options.accent) {
      border = options.accent;
      textColor = options.accent;
    }
    const boxBottom = boxY + boxHeight;
    const tailBaseX = util.clamp(anchorX, boxX + fontSize, boxX + boxWidth - fontSize);
    const baseLeftX = tailBaseX - fontSize * 0.3;
    const baseRightX = tailBaseX + fontSize * 0.3;

    roundedRectPath(ctx, boxX, boxY, boxWidth, boxHeight, boxHeight * 0.3);
    ctx.fillStyle = options.paper;
    ctx.fill();
    ctx.lineWidth = options.lineWidth;
    ctx.strokeStyle = border;
    ctx.lineJoin = 'round';
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(baseLeftX, boxBottom);
    ctx.lineTo(anchorX, anchorY);
    ctx.lineTo(baseRightX, boxBottom);
    ctx.fillStyle = options.paper;
    ctx.fill();
    ctx.stroke();

    // hide the box border between the tail base points
    ctx.beginPath();
    ctx.moveTo(baseLeftX + 1, boxBottom);
    ctx.lineTo(baseRightX - 1, boxBottom);
    ctx.strokeStyle = options.paper;
    ctx.lineWidth = options.lineWidth + 2;
    ctx.stroke();

    ctx.fillStyle = textColor;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, boxX + boxWidth / 2, boxY + boxHeight / 2 + fontSize * 0.05);
    ctx.restore();
  }

  // Big pop-up word ("CRACK!!"). p goes 0 -> 1 over its lifetime.
  function drawPopText(ctx, text, x, y, fontSize, color, outline, p) {
    if (p <= 0 || p >= 1) {
      return;
    }
    const grow = util.easeOutBack(util.progress(p, 0, 0.25));
    const alpha = 1 - util.progress(p, 0.65, 1);
    ctx.save();
    ctx.globalAlpha = ctx.globalAlpha * alpha;
    ctx.translate(x, y);
    ctx.rotate(-0.1);
    ctx.scale(grow, grow);
    ctx.font = 'italic bold ' + fontSize + 'px ' + FONT_FAMILY;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineJoin = 'round';
    ctx.lineWidth = fontSize * 0.22;
    ctx.strokeStyle = outline;
    ctx.strokeText(text, 0, 0);
    ctx.fillStyle = color;
    ctx.fillText(text, 0, 0);
    ctx.restore();
  }

  // Orange starburst of thin rays. p goes 0 -> 1.
  function drawBurst(ctx, x, y, radius, p, rays, seed) {
    if (p <= 0 || p >= 1) {
      return;
    }
    const growth = util.easeOutCubic(util.progress(p, 0, 0.45));
    const alpha = 1 - util.progress(p, 0.4, 1);
    ctx.save();
    ctx.globalAlpha = ctx.globalAlpha * alpha;
    ctx.lineCap = 'round';
    for (let i = 0; i < rays; i++) {
      const angle = (i / rays) * Math.PI * 2 + util.hashNoise(seed + i) * 0.15;
      const lengthFactor = 0.7 + 0.3 * ((util.hashNoise(seed + i + 40) + 1) / 2);
      const startRadius = radius * 0.3 * growth;
      const endRadius = radius * lengthFactor * growth;
      if (i % 2 === 0) {
        ctx.strokeStyle = '#f08a24';
      } else {
        ctx.strokeStyle = '#f5b83d';
      }
      let rayWidth = radius * 0.045;
      if (rayWidth < 2) {
        rayWidth = 2;
      }
      ctx.lineWidth = rayWidth;
      ctx.beginPath();
      ctx.moveTo(x + Math.cos(angle) * startRadius, y + Math.sin(angle) * startRadius);
      ctx.lineTo(x + Math.cos(angle) * endRadius, y + Math.sin(angle) * endRadius);
      ctx.stroke();
    }
    ctx.restore();
  }

  // Soft warm glow (no flashing: callers fade it in slowly).
  function drawGlow(ctx, x, y, radius, alpha) {
    if (alpha <= 0.005 || radius <= 1) {
      return;
    }
    const gradient = ctx.createRadialGradient(x, y, 0, x, y, radius);
    gradient.addColorStop(0, 'rgba(255, 196, 80, ' + alpha + ')');
    gradient.addColorStop(0.55, 'rgba(255, 170, 60, ' + alpha * 0.45 + ')');
    gradient.addColorStop(1, 'rgba(255, 160, 50, 0)');
    ctx.save();
    ctx.fillStyle = gradient;
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // ----- screen cracks -----

  function addCrack(cracks, startX, startY, angle, length, random, branchDepth, unit) {
    const points = [{ x: startX, y: startY }];
    let x = startX;
    let y = startY;
    let currentAngle = angle;
    let travelled = 0;
    while (travelled < length) {
      const step = (30 + random() * 60) * unit;
      currentAngle = currentAngle + (random() - 0.5) * 0.5;
      x = x + Math.cos(currentAngle) * step;
      y = y + Math.sin(currentAngle) * step;
      travelled = travelled + step;
      points.push({ x: x, y: y });
      if (branchDepth > 0 && random() < 0.18) {
        let sideSign = 1;
        if (random() < 0.5) {
          sideSign = -1;
        }
        const branchAngle = currentAngle + sideSign * (0.5 + random() * 0.6);
        addCrack(cracks, x, y, branchAngle, (length - travelled) * 0.4 + 60 * unit, random, branchDepth - 1, unit);
      }
    }
    let total = 0;
    const cumulative = [0];
    for (let i = 1; i < points.length; i++) {
      const dx = points[i].x - points[i - 1].x;
      const dy = points[i].y - points[i - 1].y;
      total = total + Math.sqrt(dx * dx + dy * dy);
      cumulative.push(total);
    }
    cracks.push({ points: points, cumulative: cumulative, total: total });
  }

  function makeCracks(centerX, centerY, width, height, seed, unit) {
    const random = util.seededRandom(seed);
    const cracks = [];
    const reach = Math.sqrt(width * width + height * height);
    const spokes = 9;
    for (let i = 0; i < spokes; i++) {
      const baseAngle = (i / spokes) * Math.PI * 2 + (random() - 0.5) * 0.5;
      addCrack(cracks, centerX, centerY, baseAngle, reach * (0.55 + random() * 0.5), random, 2, unit);
    }
    return cracks;
  }

  // p = how much of each crack is revealed (0 -> 1).
  function drawCracks(ctx, cracks, p, ink, lineWidth) {
    if (p <= 0) {
      return;
    }
    ctx.save();
    ctx.strokeStyle = ink;
    ctx.lineWidth = lineWidth;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    for (let c = 0; c < cracks.length; c++) {
      const crack = cracks[c];
      const limit = crack.total * p;
      ctx.beginPath();
      ctx.moveTo(crack.points[0].x, crack.points[0].y);
      for (let i = 1; i < crack.points.length; i++) {
        if (crack.cumulative[i] <= limit) {
          ctx.lineTo(crack.points[i].x, crack.points[i].y);
        } else {
          const segmentLength = crack.cumulative[i] - crack.cumulative[i - 1];
          const fraction = (limit - crack.cumulative[i - 1]) / segmentLength;
          const px = util.lerp(crack.points[i - 1].x, crack.points[i].x, fraction);
          const py = util.lerp(crack.points[i - 1].y, crack.points[i].y, fraction);
          ctx.lineTo(px, py);
          break;
        }
      }
      ctx.stroke();
    }
    ctx.restore();
  }

  window.Whip.draw = {
    drawHat: drawHat,
    drawFigure: drawFigure,
    drawPhone: drawPhone,
    drawWhip: drawWhip,
    drawBubble: drawBubble,
    drawPopText: drawPopText,
    drawBurst: drawBurst,
    drawGlow: drawGlow,
    makeCracks: makeCracks,
    drawCracks: drawCracks
  };
})();
