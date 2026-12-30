import { specimens } from './data.js';
import { artReady, blinkAt, drawTot } from './tot-art.js';
import { beep, reducedMotion } from './preferences.js';

const order = [2, 5, 8, 4, 6, 9];
const clamp = (value, min, max) => Math.max(min, Math.min(max, value));

export function initPlayground() {
  const canvas = document.querySelector('#play-canvas');
  const ctx = canvas.getContext('2d');
  const gravity = document.querySelector('#gravity');
  const gravityValue = document.querySelector('#gravity-value');
  const zero = document.querySelector('#zero-gravity');
  const slow = document.querySelector('#slow-motion');
  const reset = document.querySelector('#reset-scene');
  const crumb = document.querySelector('#crumb-burst');
  const status = document.querySelector('#play-status');
  const others = new Set();
  let width = 0;
  let height = 0;
  let density = 1;
  let tots = [];
  let crumbs = [];
  let visible = false;
  let animation;
  let last;
  let keyboardIndex = 0;
  let keyboardMode = false;
  let savedGravity = 100;
  let slowMode = false;
  let reducedActionUntil = 0;
  const inReducedAction = (now) => now < reducedActionUntil;

  function setStatus(text) {
    status.textContent = text;
  }

  function announceKeyboard() {
    setStatus(tots[keyboardIndex].tot.name + ' selected. Arrow keys nudge this tot.');
  }

  function syncControls() {
    gravityValue.textContent = gravity.value + '%';
    gravity.setAttribute('aria-valuetext', gravityValue.textContent);
    zero.setAttribute('aria-pressed', String(Number(gravity.value) === 0));
    slow.setAttribute('aria-pressed', String(slowMode));
  }

  function populate() {
    const spacing = Math.min(width / 8, 102);
    const radius = clamp(spacing / 2.8, 18, 34);
    tots = order.map((specimen, index) => {
      const mobile = width < 550;
      const across = mobile ? 3 : order.length;
      const col = index % across;
      const row = Math.floor(index / across);
      const x = width * (.10 + .80 * (col + .5) / across);
      const y = reducedMotion() ? height - radius - 25 - (row * radius * 2.6) :
        height * (.25 + row * .27 + (col % 2) * .09);
      return { x, y, vx: (index % 2 ? -1 : 1) * (15 + index * 3), vy: 0, r: radius * (.86 + (index % 3) * .09), angle: (index - 2) * .10, spin: (index % 2 ? -.3 : .25), tot: specimens[specimen], drag: null };
    });
    crumbs = [];
    keyboardIndex = 0;
    render(0);
  }

  function render(now) {
    if (!visible) return;
    ctx.clearRect(0, 0, width, height);
    const isReduced = reducedMotion();
    ctx.strokeStyle = '#bd8aff57';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(0, height - 16.5);
    ctx.lineTo(width, height - 16.5);
    ctx.stroke();
    tots.forEach((t, i) => {
      const distance = Math.min(1, Math.max(0, (height - 16 - t.y) / height));
      ctx.fillStyle = 'rgba(8,4,14,' + (.30 - distance * .18) + ')';
      ctx.beginPath();
      ctx.ellipse(t.x, height - 15, t.r * (1.22 + distance), t.r * .20, 0, 0, Math.PI * 2);
      ctx.fill();
      if (keyboardMode && i === keyboardIndex) {
        ctx.strokeStyle = '#e6c5ff';
        ctx.setLineDash([4, 5]);
        ctx.beginPath();
        ctx.arc(t.x, t.y, t.r + 7, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);
      }
      drawTot(ctx, t.x, t.y, t.r * 2.16, t.tot, {
        angle: t.angle, lookX: clamp(t.vx / 175, -.8, .8), lookY: clamp(t.vy / 260, -.8, .8),
        blink: isReduced ? 0 : blinkAt(now, i + 2), surprise: Boolean(t.drag || Math.hypot(t.vx, t.vy) > 310),
      });
    });
    for (const p of crumbs) {
      ctx.globalAlpha = Math.max(0, p.life);
      ctx.fillStyle = p.color;
      ctx.fillRect(p.x, p.y, p.size, p.size);
    }
    ctx.globalAlpha = 1;
  }

  function collide(a, b) {
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const distance = Math.hypot(dx, dy);
    const overlap = a.r + b.r - distance;
    if (overlap <= 0 || (a.drag && b.drag)) return;
    const nx = distance ? dx / distance : 1;
    const ny = distance ? dy / distance : 0;
    const shareA = a.drag ? 0 : b.drag ? 1 : .5;
    const shareB = 1 - shareA;
    a.x -= nx * overlap * shareA;
    a.y -= ny * overlap * shareA;
    b.x += nx * overlap * shareB;
    b.y += ny * overlap * shareB;
    const velocity = (b.vx - a.vx) * nx + (b.vy - a.vy) * ny;
    if (velocity >= 0) return;
    const impulse = -velocity * 1.78;
    a.vx -= nx * impulse * shareA;
    a.vy -= ny * impulse * shareA;
    b.vx += nx * impulse * shareB;
    b.vy += ny * impulse * shareB;
    a.spin -= nx * impulse * .002 * shareA;
    b.spin += nx * impulse * .002 * shareB;
  }

  function step(dt) {
    const weight = Number(gravity.value) * 5.7;
    for (const t of tots) {
      if (t.drag) continue;
      t.vy = clamp(t.vy + weight * dt, -850, 850);
      t.vx = clamp(t.vx, -760, 760);
      t.x += t.vx * dt;
      t.y += t.vy * dt;
      t.angle += clamp(t.spin, -8, 8) * dt;
      t.spin *= Math.pow(.982, dt * 60);
      if (t.x < t.r || t.x > width - t.r) {
        t.x = clamp(t.x, t.r, width - t.r);
        t.vx *= -.76;
        t.spin += t.vy * .003;
      }
      if (t.y < t.r || t.y > height - t.r - 16) {
        const floor = t.y > height - t.r - 16;
        t.y = clamp(t.y, t.r, height - t.r - 16);
        t.vy = floor && weight && Math.abs(t.vy) < 35 ? 0 : t.vy * -.73;
        if (floor && weight) {
          t.vx *= .88;
          t.spin += t.vx * .0007;
        }
      }
    }
    tots.forEach((tot, index) => {
      for (let i = index + 1; i < tots.length; i++) collide(tot, tots[i]);
    });
    for (const p of crumbs) {
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += (weight * .35 + 64) * dt;
      p.life -= dt * 1.35;
    }
    crumbs = crumbs.filter((p) => p.life > 0);
  }

  function schedule() {
    if (!visible || animation || document.hidden) return;
    if (reducedMotion() && !inReducedAction(performance.now())) return;
    animation = requestAnimationFrame((now) => {
      animation = undefined;
      const dt = Math.min(.032, last ? (now - last) / 1000 : .016) * (slowMode ? .31 : 1);
      last = now;
      step(dt / 2);
      step(dt / 2);
      render(now);
      schedule();
    });
  }

  function resize() {
    const oldW = width;
    const oldH = height;
    width = canvas.clientWidth;
    height = canvas.clientHeight;
    if (!width || !height) return;
    density = Math.min(devicePixelRatio || 1, 1.6);
    canvas.width = Math.round(width * density);
    canvas.height = Math.round(height * density);
    ctx.setTransform(density, 0, 0, density, 0, 0);
    if (!oldW || !oldH) populate();
    else {
      const radius = clamp(Math.min(width / 8, 102) / 2.8, 18, 34);
      tots.forEach((t, index) => {
        t.r = radius * (.86 + (index % 3) * .09);
        t.x = clamp(t.x * width / oldW, t.r, width - t.r);
        t.y = clamp(t.y * height / oldH, t.r, height - t.r - 16);
      });
      render(0);
    }
  }

  function interact() {
    reducedActionUntil = performance.now() + 360;
    schedule();
  }

  function burst(x, y, amount = 24) {
    const colors = ['#efb36b', '#ffda9c', '#cf8fff', '#e88183'];
    for (let i = 0; i < amount; i++) {
      const a = Math.random() * Math.PI * 2;
      const speed = 35 + Math.random() * 230;
      crumbs.push({ x, y, vx: Math.cos(a) * speed, vy: Math.sin(a) * speed - 25, size: 1.5 + Math.random() * 4, life: .4 + Math.random() * .6, color: colors[i % 4] });
    }
    if (crumbs.length > 130) crumbs.splice(0, crumbs.length - 130);
    interact();
  }

  function updateGravity(previous) {
    const value = Number(gravity.value);
    if (value === 0 && previous > 0) {
      tots.forEach((t, i) => {
        if (!t.drag) {
          t.vy = -29 - i * 7;
          t.vx += (i % 2 ? 1 : -1) * (24 + i * 4);
          t.spin += (i - 2) * .25;
        }
      });
    }
    syncControls();
    interact();
  }

  let previousGravity = Number(gravity.value);
  gravity.addEventListener('input', () => {
    updateGravity(previousGravity);
    previousGravity = Number(gravity.value);
    if (previousGravity) savedGravity = previousGravity;
  });
  zero.addEventListener('click', () => {
    const previous = Number(gravity.value);
    gravity.value = previous === 0 ? savedGravity : 0;
    previousGravity = Number(gravity.value);
    updateGravity(previous);
    setStatus(previous ? 'Zero gravity enabled.' : 'Gravity restored to ' + gravity.value + ' percent.');
    beep();
  });
  slow.addEventListener('click', () => {
    slowMode = !slowMode;
    syncControls();
    setStatus(slowMode ? 'Slow motion enabled.' : 'Normal speed restored.');
    beep();
  });
  reset.addEventListener('click', () => {
    for (const id of others) {
      if (canvas.hasPointerCapture(id)) canvas.releasePointerCapture(id);
    }
    others.clear();
    gravity.value = previousGravity = savedGravity = 100;
    slowMode = false;
    reducedActionUntil = 0;
    syncControls();
    populate();
    setStatus('Physics chamber reset.');
    beep();
  });
  crumb.addEventListener('click', () => {
    burst(width / 2, height / 2, 52);
    setStatus('Crumb burst deployed.');
    beep('burst');
  });

  function position(event) {
    const rect = canvas.getBoundingClientRect();
    return { x: event.clientX - rect.left, y: event.clientY - rect.top, time: performance.now() };
  }

  canvas.addEventListener('pointerdown', (event) => {
    if (event.button !== 0) return;
    const p = position(event);
    const t = tots.findLast((candidate) => !candidate.drag && Math.hypot(candidate.x - p.x, candidate.y - p.y) < candidate.r + 12);
    canvas.focus({ preventScroll: true });
    keyboardMode = false;
    if (!t) {
      burst(p.x, p.y, 11);
      return;
    }
    const before = { x: t.x - p.x, y: t.y - p.y };
    t.drag = { id: event.pointerId, offset: before, recent: [p] };
    t.vx = t.vy = 0;
    others.add(event.pointerId);
    canvas.setPointerCapture(event.pointerId);
    render(p.time);
    beep();
  });

  canvas.addEventListener('pointermove', (event) => {
    const t = tots.find((candidate) => candidate.drag?.id === event.pointerId);
    if (!t) return;
    const p = position(event);
    t.x = clamp(p.x + t.drag.offset.x, t.r, width - t.r);
    t.y = clamp(p.y + t.drag.offset.y, t.r, height - t.r - 16);
    t.drag.recent.push(p);
    t.drag.recent = t.drag.recent.filter((sample) => p.time - sample.time < 140).slice(-8);
    t.angle += clamp((p.x - (t.drag.recent.at(-2)?.x || p.x)) * .003, -.28, .28);
    render(p.time);
  });

  function release(event) {
    const t = tots.find((candidate) => candidate.drag?.id === event.pointerId);
    if (!t) return;
    const [first, lastPoint] = [t.drag.recent[0], t.drag.recent.at(-1)];
    const dt = Math.max(.016, (lastPoint.time - first.time) / 1000);
    t.drag = null;
    others.delete(event.pointerId);
    if (event.type === 'pointerup' && performance.now() - lastPoint.time < 130) {
      t.vx = clamp((lastPoint.x - first.x) / dt, -690, 690);
      t.vy = clamp((lastPoint.y - first.y) / dt, -690, 690);
    }
    t.spin = t.vx * .014;
    burst(t.x, t.y, 13);
    beep('burst');
  }
  canvas.addEventListener('pointerup', release);
  canvas.addEventListener('pointercancel', release);
  canvas.addEventListener('lostpointercapture', release);
  canvas.addEventListener('focus', () => {
    keyboardMode = canvas.matches(':focus-visible');
    if (keyboardMode) announceKeyboard();
    render(performance.now());
  });
  canvas.addEventListener('blur', () => { keyboardMode = false; render(performance.now()); });
  canvas.addEventListener('keydown', (event) => {
    const directions = { ArrowLeft: [-180, 0], ArrowRight: [180, 0], ArrowUp: [0, -270], ArrowDown: [0, 220] };
    const direction = directions[event.key];
    if (event.code !== 'Space' && !direction) return;
    event.preventDefault();
    keyboardMode = true;
    if (event.code === 'Space') {
      keyboardIndex = (keyboardIndex + 1) % tots.length;
      announceKeyboard();
    } else {
      const t = tots[keyboardIndex];
      [t.vx, t.vy] = direction;
      t.spin = direction[0] * .01;
      const directionName = event.key.replace('Arrow', '').toLowerCase();
      setStatus(t.tot.name + ' nudged ' + directionName + '.');
      beep();
      interact();
    }
    render(performance.now());
  });

  new ResizeObserver(resize).observe(canvas);
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    if (visible) {
      render(performance.now());
      schedule();
    }
    else {
      cancelAnimationFrame(animation);
      animation = undefined;
      last = undefined;
    }
  }).observe(canvas);
  window.addEventListener('lab-motion', () => {
    if (reducedMotion()) {
      cancelAnimationFrame(animation);
      animation = undefined;
      reducedActionUntil = 0;
      crumbs = [];
      render(0);
    } else schedule();
  });
  document.addEventListener('visibilitychange', schedule);
  artReady.then(() => render(0));
  resize();
  syncControls();
}
