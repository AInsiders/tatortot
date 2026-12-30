import { specimens, specimenId } from './data.js';
import { artReady, blinkAt, drawTot } from './tot-art.js';
import { beep, reducedMotion } from './preferences.js';
import { initHero } from './hero.js';
import { initShell } from './shell.js';

function initRoster() {
  const roster = document.querySelector('#roster');
  const id = document.querySelector('#dossier-id');
  const name = document.querySelector('#dossier-name');
  const trait = document.querySelector('#dossier-trait');
  const bio = document.querySelector('#dossier-bio');
  const origin = document.querySelector('#dossier-origin');
  const status = document.querySelector('#roster-status');
  let selected = 0;
  let existentialClicks = 0;
  let hover = -1;
  let pointerX = 0;
  let frame;
  let visible = false;
  let tapped = 0;
  let restoreTimer;

  const cards = specimens.map((tot, index) => {
    const card = document.createElement('button');
    card.type = 'button';
    card.className = 'roster-card';
    card.setAttribute('aria-controls', 'dossier');
    card.innerHTML = '<span class="card-art"><span class="card-id">' + specimenId(index) + '</span><canvas width="200" height="240" aria-hidden="true"></canvas></span><span class="card-copy"><strong>' + tot.name + '</strong><small>' + tot.trait + '</small></span>';
    card.style.setProperty('--hue', tot.hue);
    roster.append(card);
    card.addEventListener('pointerenter', () => { hover = index; pointerX = 0; });
    card.addEventListener('pointermove', (event) => {
      const box = card.getBoundingClientRect();
      pointerX = (event.clientX - box.left) / box.width * 2 - 1;
    });
    card.addEventListener('pointerleave', () => { hover = -1; });
    card.addEventListener('click', () => {
      if (index === 9) existentialClicks++;
      selected = index;
      tapped = performance.now();
      select(index);
      paint(tapped);
      if (reducedMotion()) {
        clearTimeout(restoreTimer);
        restoreTimer = setTimeout(() => paint(performance.now()), 560);
      }
      status.textContent = tot.name + '. ' + bio.textContent + ' Origin report. ' + tot.origin;
      beep();
    });
    const canvas = card.querySelector('canvas');
    return { card, ctx: canvas.getContext('2d') };
  });

  function select(index) {
    const tot = specimens[index];
    for (const [i, { card }] of cards.entries()) card.setAttribute('aria-pressed', String(i === index));
    id.textContent = 'SPECIMEN ' + specimenId(index);
    name.textContent = tot.name;
    trait.textContent = tot.trait;
    bio.textContent = index === 9 && existentialClicks >= 5 ? 'EXISTENTIAL AUDIT OPEN. If I have a side, am I the side dish?' : tot.bio;
    origin.textContent = tot.origin;
  }

  function paint(now) {
    const still = reducedMotion();
    cards.forEach(({ ctx }, index) => {
      ctx.clearRect(0, 0, 200, 240);
      const phase = now / (760 + 50 * index) + index * 1.9;
      const tilt = (index % 2 ? .13 : -.15) + (still ? 0 : Math.sin(phase) * .061);
      drawTot(ctx, 100, 120 + (still ? 0 : Math.sin(phase * .7) * 5), 173, specimens[index], {
        angle: tilt, blink: still ? 0 : blinkAt(now, index), lookX: hover === index ? pointerX * .75 : 0,
        surprise: index === selected && tapped > 0 && now >= tapped && now - tapped < 535,
      });
    });
  }

  function animate() {
    if (!visible || frame || reducedMotion() || document.hidden) return;
    frame = requestAnimationFrame((now) => {
      frame = undefined;
      if (Math.floor(now / 32) !== Math.floor((now - 17) / 32)) paint(now);
      animate();
    });
  }
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    if (!visible) {
      cancelAnimationFrame(frame);
      frame = undefined;
    } else {
      paint(performance.now());
      animate();
    }
  }).observe(roster);
  window.addEventListener('lab-motion', () => {
    if (reducedMotion()) {
      cancelAnimationFrame(frame);
      frame = undefined;
      paint(0);
    } else animate();
  });
  document.addEventListener('visibilitychange', animate);
  select(selected);
  artReady.then(() => {
    if (visible) paint(performance.now());
  });
}

initShell();
if (document.querySelector('#roster')) initRoster();
if (document.querySelector('#lab')) initHero();
const about = document.querySelector('#about-tot');
if (about) artReady.then(() => drawTot(about.getContext('2d'), 180, 216, 352, specimens[8]));

const oldPages = { '#generator': 'factory/', '#tots': 'tots/', '#guide': 'files/', '#about': 'about/' };
if (document.querySelector('#lab') && oldPages[location.hash]) {
  location.replace(import.meta.env.BASE_URL + oldPages[location.hash]);
}
