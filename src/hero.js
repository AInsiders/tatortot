import { specimens } from './data.js';
import { artReady, blinkAt, drawTot } from './tot-art.js';
import { beep, reducedMotion } from './preferences.js';

export const revealWords = Object.freeze([
  'Strength', 'Courage', 'Power', 'Focus', 'Drive', 'Spark', 'Grit', 'Vision', 'Heart', 'Fire',
  'Passion', 'Purpose', 'Pride', 'Talent', 'Nerve', 'Ambition', 'Spirit', 'Energy', 'Style', 'Magic',
  'Confidence', 'Bravery', 'Wisdom', 'Kindness', 'Joy', 'Hope', 'Grace', 'Resolve', 'Patience', 'Growth',
  'Voice', 'Truth', 'Flair', 'Edge', 'Shine', 'Genius', 'Hustle', 'Boldness', 'Daring', 'Tenacity',
  'Skill', 'Rhythm', 'Glow', 'Charm', 'Wit', 'Dreams', 'Wonder', 'Freedom', 'Light', 'Greatness',
]);

const staging = [
  [55, 48, 44, -12, 'main'], [69, 17, 9, 25, 'distant'], [24, 61, 14, -23, 'near'],
  [27, 46, 10, -25, 'back'], [80, 23, 14, 26, 'back'], [88, 47, 12, 20, 'near'],
  [36, 21, 8, -24, 'back'], [68, 75, 5.5, 37, 'near'], [83, 64, 18, 16, 'near'], [37, 77, 9.5, 24, 'distant'],
];

const between = (min, max) => min + Math.random() * (max - min);
const clamp = (value, max) => Math.max(-max, Math.min(max, value));
const wordDuration = 60;
const revealDuration = revealWords.length * wordDuration;

export function initHero() {
  const hero = document.querySelector('.hero');
  const chamber = document.querySelector('#hero-chamber');
  const foreground = document.querySelector('#hero-tots');
  const word = document.querySelector('#hero-word');
  const replay = document.querySelector('#replay');
  const announcement = document.querySelector('#hero-announcement');
  const message = document.querySelector('#hero-message');
  const particles = document.querySelector('#hero-particles');
  const ctx = particles.getContext('2d');
  const colors = ['#c894ff', '#eaccff', '#f686aa', '#ffc57f', '#8949d6'];
  let dust = [];
  let bursts = [];
  let waves = [];
  let width;
  let height;
  let visible = true;
  let next;
  let lastFrame = 0;
  let lastArt = 0;
  let revealStart;
  let revealTimer;
  let finishTimer;
  let nextWord;
  let messageTimer;
  let scroll = 0;
  let driftX = 0;
  let driftY = 0;
  let escapeDone = false;
  const pointer = { x: 0, y: 0, at: 0, speed: 0, active: false };

  function tell(text) {
    message.textContent = text;
    announcement.textContent = text;
    message.setAttribute('data-visible', '');
    clearTimeout(messageTimer);
    messageTimer = setTimeout(() => message.removeAttribute('data-visible'), 2400);
  }

  function pulse(x, y, power = 1) {
    if (reducedMotion()) return;
    waves.push({ x, y, radius: 4, power, life: 1 });
    for (let i = 0; i < Math.ceil(17 * power); i++) {
      const angle = between(0, Math.PI * 2);
      const speed = between(1, 6.5) * power;
      bursts.push({ x, y, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed, life: between(.60, 1), color: colors[i % 5], size: between(.55, 2.4) });
    }
    if (bursts.length > 180) bursts.splice(0, bursts.length - 180);
    schedule();
  }

  function settle(withEffects) {
    clearTimeout(revealTimer);
    clearTimeout(finishTimer);
    revealStart = undefined;
    word.textContent = 'Tots';
    hero.setAttribute('data-settled', '');
    if (!withEffects) return;
    hero.setAttribute('data-reveal', '');
    announcement.textContent = 'Show Me Your Tots.';
    queueSpudnikView();
    if (visible && scroll < height * .7 && !document.hidden) {
      requestAnimationFrame(() => {
        if (revealStart !== undefined || reducedMotion()) return;
        const box = chamber.getBoundingClientRect();
        const area = hero.getBoundingClientRect();
        pulse(box.left - area.left + box.width * .55, box.top - area.top + box.height * .5, 1.4);
        beep('burst');
      });
    }
  }

  function updateWord() {
    if (revealStart === undefined) return;
    const elapsed = performance.now() - revealStart;
    if (elapsed >= revealDuration) {
      settle(true);
      return;
    }
    const scheduledIndex = Math.floor(elapsed / wordDuration);
    if (nextWord <= scheduledIndex) word.textContent = revealWords[nextWord++];
    clearTimeout(revealTimer);
    if (nextWord === revealWords.length) return;
    const sinceStart = performance.now() - revealStart;
    const remaining = revealDuration - sinceStart;
    // Recover from a delayed frame without dropping a word or moving the ending.
    const nextDelay = nextWord <= scheduledIndex ? 17 : nextWord * wordDuration - sinceStart;
    revealTimer = setTimeout(updateWord, Math.max(1, Math.ceil(Math.min(remaining, nextDelay))));
  }

  function runReveal(fromButton = false) {
    clearTimeout(revealTimer);
    clearTimeout(finishTimer);
    hero.removeAttribute('data-reveal');
    if (reducedMotion()) {
      settle(false);
      if (fromButton) tell('Show Me Your Tots. The fast reveal is paused in reduced motion.');
      return;
    }
    announcement.textContent = '';
    hero.removeAttribute('data-settled');
    if (fromButton) beep();
    nextWord = 0;
    revealStart = performance.now();
    // Anchor the punchline to the start, independent of the cycling word timer.
    finishTimer = setTimeout(() => settle(true), revealDuration);
    updateWord();
  }

  function resize() {
    width = hero.clientWidth;
    height = hero.clientHeight;
    const density = Math.min(devicePixelRatio || 1, 1.25, Math.sqrt(1400000 / (width * height)));
    particles.width = Math.round(width * density);
    particles.height = Math.round(height * density);
    ctx.setTransform(density, 0, 0, density, 0, 0);
    const lowPower = (navigator.hardwareConcurrency || 4) <= 4;
    const count = Math.min(lowPower ? 70 : 138, Math.max(33, Math.round(width * height / (lowPower ? 14500 : 9500))));
    dust = Array.from({ length: count }, (_, i) => ({
      x: between(0, width), y: between(0, height), vx: between(-.25, .25), vy: between(-.2, .2),
      speed: between(.1,.35), phase: between(0, 7), size: between(.35, i % 8 ? 1.4 : 2.3), color: colors[i % 5],
    }));
    drawParticles(0, 0);
  }

  function drawParticles(now, dt) {
    ctx.clearRect(0, 0, width, height);
    const area = hero.getBoundingClientRect();
    const px = pointer.x - area.left;
    const py = pointer.y - area.top;
    for (const p of dust) {
      const dx = px - p.x;
      const dy = py - p.y;
      const dist = Math.hypot(dx, dy);
      if (pointer.active && dist > 2 && dist < 135 && dt) {
        const pull = (1 - dist / 135) * (pointer.speed > 2.1 ? -.50 : .31) * dt;
        p.vx += dx / dist * pull;
        p.vy += dy / dist * pull;
      }
      if (dt) {
        p.vx *= .965;
        p.vy *= .965;
        p.x = (p.x + (p.vx + Math.sin(p.phase + now / 3600) * p.speed) * dt + width) % width;
        p.y = (p.y + (p.vy - p.speed * .45) * dt + height) % height;
      }
      ctx.globalAlpha = .46 + .28 * Math.sin(p.phase + now / 2700);
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, (p.y + height + scroll * .09) % height, p.size, 0, Math.PI * 2);
      ctx.fill();
    }
    for (const wave of waves) {
      wave.radius += 9 * wave.power * dt;
      wave.life -= .05 * dt;
      ctx.globalAlpha = Math.max(0, wave.life) * .34;
      ctx.strokeStyle = '#da9cff';
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.arc(wave.x, wave.y, wave.radius, 0, Math.PI * 2);
      ctx.stroke();
    }
    for (const p of bursts) {
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vx *= .985;
      p.vy = (p.vy + .031 * dt) * .985;
      p.life -= .027 * dt;
      ctx.globalAlpha = Math.max(0, p.life);
      ctx.fillStyle = p.color;
      ctx.fillRect(p.x, p.y, p.size, p.size);
    }
    waves = waves.filter((p) => p.life > 0);
    bursts = bursts.filter((p) => p.life > 0);
    ctx.globalAlpha = 1;
  }

  const positions = hero.hasAttribute('data-solo') ? [staging[0]] : staging;
  const characters = positions.map(([x, y, size, tilt, layer], index) => {
    const tot = specimens[index];
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'hero-tot';
    button.dataset.layer = layer;
    button.setAttribute('aria-label', 'Interact with ' + tot.name);
    button.style.cssText = 'left:' + x + '%;top:' + y + '%;width:' + size + '%;z-index:' + ({ distant: 1, back: 2, main: 3, near: 4 })[layer];
    const canvas = document.createElement('canvas');
    canvas.width = layer === 'main' ? 480 : 156;
    canvas.height = canvas.width * 1.2;
    canvas.className = 'hero-2d';
    canvas.setAttribute('aria-hidden', 'true');
    const figure = document.createElement('span');
    figure.className = 'hero-figure';
    figure.append(canvas);
    button.append(figure);
    foreground.append(button);
    const character = { x, y, tilt, layer, tot, button, figure, canvas, ctx: canvas.getContext('2d'), dx: 0, dy: 0, vx: 0, vy: 0, followX: 0, followY: 0, surprise: 0, activated: 0, clicks: 0, gold: false, drag: null };
    button.addEventListener('pointerdown', (event) => {
      if (event.button !== 0 || character.drag) return;
      character.drag = { id: event.pointerId, x: event.clientX, y: event.clientY, sx: event.clientX, sy: event.clientY, dx: character.dx, dy: character.dy, at: performance.now(), vx: 0, vy: 0, moved: false };
      button.setPointerCapture(event.pointerId);
    });
    button.addEventListener('pointermove', (event) => {
      const drag = character.drag;
      if (!drag || event.pointerId !== drag.id) return;
      const now = performance.now();
      const dt = Math.max(8, now - drag.at);
      drag.vx = clamp((event.clientX - drag.x) / dt * 13, 13);
      drag.vy = clamp((event.clientY - drag.y) / dt * 13, 13);
      drag.x = event.clientX;
      drag.y = event.clientY;
      drag.at = now;
      drag.moved ||= Math.hypot(drag.x - drag.sx, drag.y - drag.sy) > 6;
      if (!drag.moved) return;
      character.dx = drag.dx + drag.x - drag.sx;
      character.dy = drag.dy + drag.y - drag.sy;
      if (reducedMotion()) paintCharacters(now, 0, true);
    });
    const release = (event) => {
      const drag = character.drag;
      if (!drag || event.pointerId !== drag.id) return;
      character.drag = null;
      if (!drag.moved) return;
      const recent = event.type === 'pointerup' && performance.now() - drag.at < 85;
      character.vx = recent ? drag.vx : 0;
      character.vy = recent ? drag.vy : 0;
      character.ignoreClick = performance.now() + 450;
      if (reducedMotion()) {
        character.dx = character.dy = 0;
        paintCharacters(performance.now(), 0, true);
      }
    };
    button.addEventListener('pointerup', release);
    button.addEventListener('pointercancel', release);
    button.addEventListener('lostpointercapture', release);
    button.addEventListener('click', (event) => {
      const now = performance.now();
      if (event.detail && now < (character.ignoreClick || 0)) return;
      character.clicks++;
      character.activated = now;
      character.surprise = now + 780;
      const rect = button.getBoundingClientRect();
      const heroRect = hero.getBoundingClientRect();
      pulse(rect.x + rect.width / 2 - heroRect.x, rect.y + rect.height / 2 - heroRect.y, .72);
      beep('burst');
      if (index === 9 && character.clicks === 5) {
        tell('Existential audit opened. Descartot would like to speak to the concept of sides.');
      } else if (index === 1 && character.clicks % 3 === 0) {
        hero.toggleAttribute('data-psychedelic');
        tell(hero.hasAttribute('data-psychedelic') ? 'Kaleido unlocked the ultraviolet seasoning spectrum.' : 'Standard paprika restored.');
      } else if (!character.gold && (Math.random() < .012 || (index === 7 && character.clicks === 7))) {
        character.gold = true;
        tell('Rare golden tot logged. Market value: one very good crunch.');
      } else {
        tell(character.gold ? 'The golden tot declines to comment.' : tot.reaction);
      }
      if (reducedMotion()) {
        paintCharacters(now, 0, true);
        clearTimeout(character.restoreTimer);
        character.restoreTimer = setTimeout(() => {
          if (reducedMotion()) paintCharacters(performance.now(), 0, true);
        }, 800);
      }
    });
    return character;
  });

  const mainSpecimen = characters[0];
  let viewRequested = false;
  function queueSpudnikView() {
    const network = navigator.connection;
    if (viewRequested || !visible || reducedMotion() || document.hidden ||
        network?.saveData || /(^|-)2g$/.test(network?.effectiveType || '') ||
        (navigator.hardwareConcurrency && navigator.hardwareConcurrency < 3)) return;
    viewRequested = true;
    const load = async () => {
      if (!visible || reducedMotion() || document.hidden) {
        viewRequested = false;
        return;
      }
      try {
        const { createSpudnikView } = await import('./hero-3d.js');
        mainSpecimen.render3d = await createSpudnikView(mainSpecimen.figure, () => {
          mainSpecimen.render3d = null;
          delete mainSpecimen.button.dataset.model;
          paintCharacters(performance.now(), 0, true);
        });
        paintCharacters(performance.now(), 0, true);
      } catch {
        // Keep the lightweight portrait and all interactions if WebGL is unavailable.
      }
    };
    if ('requestIdleCallback' in window) window.requestIdleCallback(load, { timeout: 1200 });
    else window.setTimeout(load, 150);
  }

  function paintCharacters(now, dt, redraw) {
    const bounds = chamber.getBoundingClientRect();
    if (dt) {
      const targetX = pointer.active ? clamp((pointer.x - width / 2) / width, .55) : 0;
      const targetY = pointer.active ? clamp((pointer.y - height / 2) / height, .55) : 0;
      driftX += (targetX - driftX) * .085 * dt;
      driftY += (targetY - driftY) * .085 * dt;
      hero.style.setProperty('--bloom-x', (driftX * 15).toFixed(2) + 'px');
      hero.style.setProperty('--bloom-y', (driftY * 11 - scroll * .024).toFixed(2) + 'px');
      hero.style.setProperty('--reflection-x', (driftX * 27).toFixed(2) + 'px');
      hero.style.setProperty('--reflection-y', (driftY * 17 + scroll * .04).toFixed(2) + 'px');
      hero.style.setProperty('--haze-x', (driftX * 57).toFixed(2) + 'px');
      hero.style.setProperty('--haze-y', (driftY * 34 + scroll * .115).toFixed(2) + 'px');
      hero.style.setProperty('--diagram-x', (driftX * 25).toFixed(2) + 'px');
      hero.style.setProperty('--diagram-y', (driftY * 17 + scroll * .028).toFixed(2) + 'px');
      if (characters[5] && !escapeDone && now > 22500 && scroll < height * .4) {
        escapeDone = true;
        characters[5].activated = now;
        characters[5].vx = 25;
        characters[5].vy = -15;
        tell('TT–06 attempted to leave. The ventilation grille has been briefed.');
      }
    }
    characters.forEach((c, index) => {
      const phase = index * 2.27 + now / (1210 + index * 83);
      const depth = c.layer === 'back' || c.layer === 'distant' ? .52 : 1;
      const targetX = (c.x / 100) * bounds.width + bounds.left;
      const targetY = (c.y / 100) * bounds.height + bounds.top;
      const dx = pointer.x - targetX;
      const dy = pointer.y - targetY;
      if (dt && !c.drag) {
        c.vx = (c.vx - c.dx * .035 * dt) * .9;
        c.vy = (c.vy - c.dy * .035 * dt) * .9;
        c.dx += c.vx * dt;
        c.dy += c.vy * dt;
      }
      const living = reducedMotion() ? 0 : 1;
      const startled = index === 3 && pointer.active && pointer.speed > 2.1 && Math.hypot(dx, dy) < 320;
      if (startled && living) c.surprise = now + 490;
      const trackedX = index === 6 && pointer.active ? clamp(dx * .15, 54) : 0;
      const trackedY = index === 6 && pointer.active ? clamp(dy * .15, 42) : 0;
      const chase = index === 7 ? bursts.at(-1) || dust[5] : null;
      const chaseX = chase ? clamp((chase.x - targetX) * .17, 45) : 0;
      const chaseY = chase ? clamp((chase.y - targetY - scroll) * .14, 33) : 0;
      c.followX += (trackedX + chaseX - c.followX) * Math.min(1, .075 * dt);
      c.followY += (trackedY + chaseY - c.followY) * Math.min(1, .075 * dt);
      const x = living * (driftX * 35 * depth + Math.cos(phase * .7) * 5 + c.followX);
      const y = living * (driftY * 24 * depth + Math.sin(phase) * (c === mainSpecimen ? 11 : 8) + scroll * .07 * depth + c.followY);
      const since = now - c.activated;
      const twirlTime = c.activated && since < 730 ? since : (now + 3200) % 10300;
      const spin = index === 2 && twirlTime < 730 ? Math.sin(twirlTime / 730 * Math.PI) * 55 : 0;
      const bounce = c.activated && since < 660 ? Math.sin(since / 660 * Math.PI) * .13 : 0;
      c.button.style.transform = 'translate(-50%,-50%) translate(' + c.dx.toFixed(2) + 'px,' + c.dy.toFixed(2) + 'px)';
      c.figure.style.transform = 'translate(' + x.toFixed(2) + 'px,' + y.toFixed(2) + 'px) rotate(' + (c.tilt + living * (Math.cos(phase) * 5 + spin)).toFixed(2) + 'deg) scale(' + (1 + bounce * living).toFixed(3) + ')';
      if (!redraw) return;
      const blink = living ? blinkAt(now, index) : 0;
      const surprise = now < c.surprise || startled;
      const lookX = pointer.active ? clamp(dx / 230, .85) : Math.cos(phase * .7) * .22 * living;
      const lookY = pointer.active ? clamp(dy / 200, .85) : Math.sin(phase) * .15 * living;
      if (c.render3d && !c.gold) {
        c.render3d({ now, lookX, lookY, blink, surprise, dragX: c.dx, pushX: c.vx, still: !living });
        c.button.dataset.model = 'ready';
        return;
      }
      delete c.button.dataset.model;
      // The CSS transform keeps moving. Repaint the texture only when a facial
      // feature has moved a visible distance or the character spins.
      const step = c === mainSpecimen ? 40 : 12;
      const faceKey = [Math.round(lookX * step), Math.round(lookY * step), Math.round(blink * 24), surprise, c.gold, Math.round(spin * living)].join('/');
      if (dt && c.lastFace === faceKey) return;
      c.lastFace = faceKey;
      c.ctx.clearRect(0, 0, c.canvas.width, c.canvas.height);
      drawTot(c.ctx, c.canvas.width / 2, c.canvas.height / 2, c.canvas.width * .98, c.tot, {
        blink, surprise, lookX, lookY,
        lean: index === 2 ? 1 - Math.abs(spin / 104) * living : 1, gold: c.gold,
      });
    });
  }

  function schedule() {
    if (next || !visible || reducedMotion() || document.hidden) return;
    next = requestAnimationFrame((now) => {
      next = undefined;
      if (!visible || reducedMotion() || document.hidden) return;
      if (revealStart !== undefined && performance.now() - revealStart >= revealDuration) settle(true);
      const dt = lastFrame ? Math.min((now - lastFrame) / 16.667, 2) : 1;
      lastFrame = now;
      const redraw = now - lastArt > 30;
      if (redraw) lastArt = now;
      if (performance.now() - pointer.at > 230) pointer.speed = 0;
      drawParticles(now, dt);
      paintCharacters(now, dt, redraw);
      schedule();
    });
  }

  hero.addEventListener('pointermove', (event) => {
    const at = performance.now();
    pointer.speed = pointer.active ? Math.hypot(event.clientX - pointer.x, event.clientY - pointer.y) / Math.max(8, at - pointer.at) : 0;
    Object.assign(pointer, { x: event.clientX, y: event.clientY, at, active: true });
  });
  hero.addEventListener('pointerleave', () => { pointer.active = false; });
  hero.addEventListener('pointerup', (event) => {
    if (event.pointerType !== 'mouse') pointer.active = false;
  });
  hero.addEventListener('pointerdown', (event) => {
    if (!event.target.closest('button, a')) {
      const area = hero.getBoundingClientRect();
      pulse(event.clientX - area.left, event.clientY - area.top, .62);
    }
  });
  window.addEventListener('scroll', () => { scroll = Math.max(0, window.scrollY); }, { passive: true });
  replay.addEventListener('click', () => runReveal(true));
  window.addEventListener('lab-motion', () => {
    if (reducedMotion()) {
      cancelAnimationFrame(next);
      next = undefined;
      hero.removeAttribute('data-reveal');
      settle(false);
      waves = [];
      bursts = [];
      driftX = driftY = 0;
      for (const layer of ['bloom', 'reflection', 'haze', 'diagram']) {
        hero.style.removeProperty(`--${layer}-x`);
        hero.style.removeProperty(`--${layer}-y`);
      }
      drawParticles(0, 0);
      paintCharacters(performance.now(), 0, true);
    } else {
      if (hero.hasAttribute('data-settled')) queueSpudnikView();
      schedule();
    }
  });
  const visibility = new IntersectionObserver(([entry]) => {
    visible = entry.intersectionRatio >= .16;
    if (visible) {
      if (hero.hasAttribute('data-settled')) queueSpudnikView();
      schedule();
    }
    else {
      cancelAnimationFrame(next);
      next = undefined;
      lastFrame = 0;
    }
  }, { threshold: .16 });
  visibility.observe(hero);
  document.addEventListener('visibilitychange', () => { updateWord(); schedule(); });
  new ResizeObserver(resize).observe(hero);
  resize();
  paintCharacters(0, 0, true);
  artReady.then(() => paintCharacters(performance.now(), 0, true));
  runReveal();
  schedule();
}
