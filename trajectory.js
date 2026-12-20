(() => {
  const canvas = document.getElementById('trajectory');
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const reduced = matchMedia('(prefers-reduced-motion: reduce), (forced-colors: active)');
  const maxLength = 100;
  const radius = maxLength + 4;
  let cursor = null;
  let vx = 0, vy = 0, turnRate = 0, frame = 0;
  const clamp = (n, limit) => Math.max(-limit, Math.min(limit, n));

  function reset() {
    cancelAnimationFrame(frame);
    frame = vx = vy = turnRate = 0;
    cursor = null;
    ctx.clearRect(-radius, -radius, 2 * radius, 2 * radius);
  }

  // Keep the drawing surface local to the pointer, even on large displays.
  function resize() {
    reset();
    const scale = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = canvas.height = 2 * radius * scale;
    canvas.style.width = canvas.style.height = 2 * radius + 'px';
    ctx.setTransform(scale, 0, 0, scale, radius * scale, radius * scale);
    ctx.lineCap = ctx.lineJoin = 'round';
  }

  function sample(event) {
    if (reduced.matches || event.pointerType !== 'mouse' || event.buttons) return;
    if (event.target.closest('header')) {
      if (cursor) reset();
      return;
    }
    const point = { x: event.clientX, y: event.clientY, t: performance.now() };
    const prev = cursor;
    if (!prev || point.t - prev.t > 200) {
      reset();
      cursor = point;
      return;
    }

    const dx = point.x - prev.x, dy = point.y - prev.y;
    if (!dx && !dy) return;
    const dt = Math.max(1, point.t - prev.t);
    const oldAngle = Math.atan2(vy, vx);
    const restart = (vx === 0 && vy === 0) || dx * vx + dy * vy < 0;
    const blend = restart ? 1 : 1 - Math.exp(-dt / 32);
    vx += (dx / dt - vx) * blend;
    vy += (dy / dt - vy) * blend;

    // Estimate signed angular velocity, including turns across the ±π boundary.
    const delta = Math.atan2(vy, vx) - oldAngle;
    const rate = Math.atan2(Math.sin(delta), Math.cos(delta)) / dt;
    turnRate = restart ? 0 : turnRate + (clamp(rate, .012) - turnRate) * (1 - Math.exp(-dt / 55));
    cursor = point;
    if (!frame) frame = requestAnimationFrame(draw);
  }

  function draw(now) {
    const age = Math.max(0, now - cursor.t);
    if (age >= 460) return reset();
    const fade = Math.max(0, (age - 100) / 360);
    ctx.globalAlpha = 1 - fade * fade * (3 - 2 * fade);
    canvas.style.transform = `translate(${cursor.x - radius}px, ${cursor.y - radius}px)`;
    ctx.clearRect(-radius, -radius, 2 * radius, 2 * radius);

    const speed = Math.hypot(vx, vy);
    const length = 24 + (maxLength - 24) * (1 - Math.exp(-speed / .5));
    const bend = clamp(turnRate * Math.min(240, length / speed), 1.05);
    ctx.save();
    ctx.rotate(Math.atan2(vy, vx));
    for (const mode of [-1, 1, 0]) {
      drawPath(length, bend, mode);
    }
    ctx.restore();
    frame = requestAnimationFrame(draw);
  }

  // Draw the two alternatives first, then the central prediction.
  function drawPath(length, bend, mode) {
    const primary = mode === 0;
    const angle = bend + mode * .42;
    const distance = length * (1 - Math.abs(mode) * .045);
    const steps = 30;
    const color = ctx.createLinearGradient(0, 0, distance, 0);
    const opacity = primary ? .45 : .15;
    color.addColorStop(0, `rgba(0,108,230,${opacity})`);
    color.addColorStop(1, `rgba(132,57,231,${opacity})`);
    ctx.strokeStyle = color;
    ctx.lineWidth = primary ? 1.85 : 1.1;
    let x = 0, y = 0;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    for (let i = 1; i <= steps; i++) {
      const heading = angle * (i - .5) / steps;
      x += Math.cos(heading) * distance / steps;
      y += Math.sin(heading) * distance / steps;
      ctx.lineTo(x, y);
    }
    ctx.stroke();
  }

  resize();
  window.addEventListener('pointermove', sample, { passive: true });
  window.addEventListener('pointerout', event => { if (!event.relatedTarget) reset(); });
  window.addEventListener('pointerdown', reset);
  window.addEventListener('pointercancel', reset);
  window.addEventListener('blur', reset);
  window.addEventListener('resize', resize);
  document.addEventListener('visibilitychange', reset);
  reduced.addEventListener('change', reset);
})();
