import '@fontsource-variable/space-grotesk/wght.css';
import '@fontsource-variable/inter/wght.css';
import '@fontsource/ibm-plex-mono/latin-500.css';
import './style.css';

import { icon } from './icons.js';
import { beep, initPreferences, reducedMotion } from './preferences.js';

export function initNavigation() {
  const nav = document.querySelector('#site-nav');
  const menu = document.querySelector('#menu-toggle');
  const settingsButton = document.querySelector('#settings-toggle');
  const settings = document.querySelector('#settings');
  const links = [...nav.querySelectorAll('a')];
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
      setMenu(false);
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
  function refresh() {
    pending = false;
    const total = document.documentElement.scrollHeight - innerHeight;
    const ratio = total > 0 ? Math.max(0, Math.min(1, scrollY / total)) : 0;
    header.toggleAttribute('data-scrolled', scrollY > 32);
    progress.style.setProperty('--progress', ratio.toFixed(4));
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

export function initShell() {
  document.querySelectorAll('[data-icon]').forEach((item) => { item.innerHTML = icon(item.dataset.icon); });
  initPreferences();
  initNavigation();
}
