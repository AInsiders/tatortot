import '@fontsource-variable/space-grotesk/wght.css';
import '@fontsource-variable/inter/wght.css';
import '@fontsource/ibm-plex-mono/latin-500.css';
import './style.css';

import { icon } from './icons.js';
import { specimens, specimenId } from './data.js';
import { artReady, blinkAt, drawTot } from './tot-art.js';
import { beep, initPreferences, reducedMotion } from './preferences.js';
import { initHero } from './hero.js';
import { initPlayground } from './playground.js';
import { initGenerator } from './generator.js';

function initNavigation() {
  const nav = document.querySelector('#site-nav');
  const menu = document.querySelector('#menu-toggle');
  const settingsButton = document.querySelector('#settings-toggle');
  const settings = document.querySelector('#settings');
  const links = [...nav.querySelectorAll('a')];
  const sections = links.map((link) => document.querySelector(link.hash));
  const progress = document.querySelector('.progress');
  const header = document.querySelector('.site-header');

  function setMenu(open) {
    if (menu.hasChildNodes() && nav.hasAttribute('data-open') === open) return;
    nav.toggleAttribute('data-open', open);
    menu.setAttribute('aria-expanded', String(open));
    menu.innerHTML = icon(open ? 'close' : 'menu');
  }
  function setSettings(open) {
    settings.hidden = !open;
    settingsButton.setAttribute('aria-expanded', String(open));
  }
  settingsButton.innerHTML = icon('settings');
  settingsButton.title = 'Display settings';
  setMenu(false);
  menu.addEventListener('click', (event) => {
    setMenu(!nav.hasAttribute('data-open'));
    setSettings(false);
    if (nav.hasAttribute('data-open') && event.detail === 0) links[0].focus();
    beep();
  });
  settingsButton.addEventListener('click', (event) => {
    setSettings(settings.hidden);
    setMenu(false);
    if (!settings.hidden && event.detail === 0) settings.querySelector('select').focus();
    beep();
  });
  document.addEventListener('focusin', (event) => {
    if (!nav.contains(event.target) && event.target !== menu) setMenu(false);
    if (!settings.contains(event.target) && event.target !== settingsButton) setSettings(false);
  });
  links.forEach((link) => {
    link.addEventListener('click', () => {
      const closed = nav.hasAttribute('data-open');
      setMenu(false);
      if (closed) {
        const destination = document.querySelector(link.hash);
        destination.setAttribute('tabindex', '-1');
        destination.focus({ preventScroll: true });
      }
      beep();
    });
  });
  document.addEventListener('click', (event) => {
    const path = event.composedPath();
    if (!path.includes(menu) && !path.includes(nav)) setMenu(false);
    if (!path.includes(settingsButton) && !path.includes(settings)) setSettings(false);
  });
  document.addEventListener('keydown', ({ key }) => {
    if (key !== 'Escape') return;
    if (!settings.hidden) {
      setSettings(false);
      settingsButton.focus();
    } else if (nav.hasAttribute('data-open')) {
      setMenu(false);
      menu.focus();
    }
  });
  matchMedia('(max-width: 900px)').addEventListener('change', () => setMenu(false));

  let pending = false;
  let active;
  function refresh() {
    pending = false;
    const total = document.documentElement.scrollHeight - innerHeight;
    const ratio = total > 0 ? Math.max(0, Math.min(1, scrollY / total)) : 0;
    header.toggleAttribute('data-scrolled', scrollY > 32);
    progress.style.setProperty('--progress', ratio.toFixed(4));
    const marker = Math.min(innerHeight * .37, 250);
    const current = ratio > .997 ? links.length - 1 : Math.max(0, sections.findLastIndex((section) => section.getBoundingClientRect().top <= marker));
    if (active === current) return;
    active = current;
    links.forEach((link, index) => {
      if (index === current) link.setAttribute('aria-current', 'location');
      else link.removeAttribute('aria-current');
    });
  }
  function schedule() {
    if (!pending) {
      pending = true;
      requestAnimationFrame(refresh);
    }
  }
  window.addEventListener('scroll', schedule, { passive: true });
  window.addEventListener('resize', schedule, { passive: true });
  window.addEventListener('load', schedule);
  refresh();

  const entrances = new IntersectionObserver((entries, observer) => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      if (!reducedMotion() && entry.boundingClientRect.top > 120) entry.target.classList.add('motion-enter');
      observer.unobserve(entry.target);
    }
  }, { threshold: .16 });
  document.querySelectorAll('.section-heading,.about-grid > div').forEach((item) => entrances.observe(item));
}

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
    const canvas = document.querySelector('#about-tot');
    drawTot(canvas.getContext('2d'), 180, 216, 352, specimens[8]);
  });
}

document.querySelectorAll('[data-icon]').forEach((item) => { item.innerHTML = icon(item.dataset.icon); });
initPreferences();
initNavigation();
initRoster();
initPlayground();
initGenerator();
initHero();
