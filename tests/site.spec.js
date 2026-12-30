import { expect, test } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { readFile } from 'node:fs/promises';
import { variantAxes, variantCount } from '../src/variants.js';

const words = ('Strength Courage Power Focus Drive Spark Grit Vision Heart Fire Passion Purpose Pride Talent Nerve Ambition Spirit Energy Style Magic Confidence Bravery Wisdom Kindness Joy Hope Grace Resolve Patience Growth Voice Truth Flair Edge Shine Genius Hustle Boldness Daring Tenacity Skill Rhythm Glow Charm Wit Dreams Wonder Freedom Light Greatness').split(' ');

test('renders every word on its 60 ms slot, lands on Tots at 3,000 ms, and replays', async ({ page }) => {
  const now = new Date('2026-07-04T12:00:00');
  await page.clock.install({ time: now });
  await page.clock.pauseAt(new Date(now.getTime() + 1000));
  await page.goto('./');
  const word = page.locator('#hero-word');
  const replay = page.getByRole('button', { name: 'Replay reveal' });
  const hero = page.locator('#lab');
  await expect(page.getByRole('heading', { level: 1 })).toHaveAccessibleName('Show Me Your Tots.');
  await expect(word).toHaveText(words[0]);
  const stationary = await page.locator('.hero-heading').evaluate((el) => [el.offsetLeft, el.offsetTop, el.getBoundingClientRect().x, el.getBoundingClientRect().y]);
  for (const expected of words.slice(1)) {
    await page.clock.runFor(60);
    await expect(word).toHaveText(expected);
  }
  await page.clock.runFor(59);
  await expect(word).toHaveText('Greatness');
  await expect(hero).not.toHaveAttribute('data-settled');
  await page.clock.runFor(1);
  await expect(word).toHaveText('Tots');
  await expect(hero).toHaveAttribute('data-reveal');
  expect(await page.locator('.hero-heading').evaluate((el) => [el.offsetLeft, el.offsetTop, el.getBoundingClientRect().x, el.getBoundingClientRect().y])).toEqual(stationary);
  await page.clock.runFor(900);
  await expect(word).toHaveText('Tots');
  await replay.evaluate((el) => el.click());
  await expect(word).toHaveText('Strength');
  await page.clock.runFor(3000);
  await expect(word).toHaveText('Tots');
});

test('hero occupies the viewport at wide, tablet, and compact widths without overflow', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('./');
  await page.evaluate(() => document.fonts.ready);
  for (const [width, height] of [[2560, 1080], [1440, 900], [1280, 600], [1024, 768], [820, 1180], [740, 640], [430, 932], [390, 844], [320, 568], [568, 320], [667, 375], [844, 390]]) {
    await page.setViewportSize({ width, height });
    const layout = await page.evaluate(() => ({
      rosterTop: document.querySelector('#tots').getBoundingClientRect().top,
      width: document.documentElement.scrollWidth,
      buttonsBottom: document.querySelector('.hero-actions').getBoundingClientRect().bottom,
      cueBottom: document.querySelector('.scroll-cue').getBoundingClientRect().bottom,
      unreachable: [...document.querySelectorAll('.hero-tot, .hero-actions > *, .scroll-cue')].filter((el) => {
        const rect = el.getBoundingClientRect();
        const hit = document.elementFromPoint(rect.x + rect.width / 2, rect.y + rect.height / 2);
        return !el.contains(hit);
      }).map((el) => el.ariaLabel || el.innerText),
    }));
    expect(layout.rosterTop).toBe(height);
    expect(layout.width).toBe(width);
    expect(layout.buttonsBottom).toBeLessThan(height);
    expect(layout.cueBottom).toBeLessThanOrEqual(height);
    expect(layout.unreachable, 'Reachable targets at ' + width + ' × ' + height).toEqual([]);
  }
});

test('landscape navigation fits, follows the keyboard, and keeps the active link', async ({ page }) => {
  await page.setViewportSize({ width: 568, height: 320 });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('./');
  const menu = page.getByRole('button', { name: 'Navigation menu' });
  const nav = page.getByRole('navigation', { name: 'Main' });
  await menu.press('Enter');
  await expect(nav.getByText('The Lab')).toBeFocused();
  await expect(nav.getByText('About')).toBeInViewport({ ratio: 1 });
  await page.keyboard.press('Escape');
  await expect(menu).toBeFocused();
  await menu.press('Space');
  await nav.getByText('Factory').press('Enter');
  await expect(page).toHaveURL(/#generator$/);
  await expect(menu).toHaveAttribute('aria-expanded', 'false');
  await expect(page.locator('#generator-title')).toBeInViewport();
  await menu.press('Enter');
  await expect(nav.getByText('Factory')).toHaveAttribute('aria-current', 'location');
});

test('supports roster inspection, interactions, secrets, and saved accessibility settings', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('./');
  await expect(page.locator('#hero-word')).toHaveText('Tots');
  const sound = page.getByRole('button', { name: 'Sound effects' });
  await expect(sound).toHaveAttribute('aria-pressed', 'false');
  await sound.click();
  await expect(sound).toHaveAttribute('aria-pressed', 'true');
  const spudnik = page.getByRole('button', { name: 'Interact with Spudnik' });
  await spudnik.click();
  await expect(page.locator('#hero-announcement')).toContainText(/Signal acquired|Rare golden tot/);
  const kaleido = page.getByRole('button', { name: 'Interact with Kaleido' });
  for (let i = 0; i < 3; i++) await kaleido.focus().then(() => page.keyboard.press('Enter'));
  await expect(page.locator('#lab')).toHaveAttribute('data-psychedelic');
  await page.getByRole('link', { name: 'Scroll to explore' }).click();
  await expect(page).toHaveURL(/#tots$/);
  await expect(page.getByRole('navigation').getByText('The Tots')).toHaveAttribute('aria-current', 'location');
  const roster = page.getByRole('group', { name: 'Specimen roster' });
  await expect(roster.getByRole('button')).toHaveCount(10);
  const descartot = roster.getByRole('button', { name: /Descartot/ });
  for (let i = 0; i < 5; i++) await descartot.click();
  await expect(page.locator('#dossier')).toContainText('EXISTENTIAL AUDIT OPEN');
  await expect(page.locator('#dossier-origin')).toContainText('paper basket');
  const settings = page.getByRole('button', { name: 'Display settings' });
  await settings.click();
  await page.getByLabel('Animation').selectOption('reduce');
  await page.getByLabel('Reduce transparency').check();
  await page.keyboard.press('Escape');
  await expect(settings).toBeFocused();
  await page.reload();
  await expect(page).toHaveURL(/#tots$/);
  await expect(sound).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('html')).toHaveAttribute('data-reduce');
  await expect(page.locator('html')).toHaveAttribute('data-solid');
  await expect(page.getByRole('navigation').getByText('The Tots')).toHaveAttribute('aria-current', 'location');
});

test('playground supports mouse drag, fling, all controls, and keyboard nudges', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('./#playground');
  const gravity = page.getByRole('slider', { name: 'Gravity' });
  const zero = page.getByRole('button', { name: 'Zero gravity' });
  const slow = page.getByRole('button', { name: 'Slow motion' });
  await expect(gravity).toHaveValue('100');
  await gravity.fill('135');
  await expect(page.locator('#gravity-value')).toHaveText('135%');
  await zero.click();
  await expect(gravity).toHaveValue('0');
  await expect(zero).toHaveAttribute('aria-pressed', 'true');
  await zero.click();
  await expect(gravity).toHaveValue('135');
  await slow.click();
  await expect(slow).toHaveAttribute('aria-pressed', 'true');
  await page.getByRole('button', { name: 'Crumb burst' }).click();
  await expect(page.locator('#play-status')).toHaveText('Crumb burst deployed.');
  await page.getByRole('button', { name: 'Reset', exact: true }).click();
  await expect(slow).toHaveAttribute('aria-pressed', 'false');
  await expect(gravity).toHaveValue('100');
  const canvas = page.locator('#play-canvas');
  await canvas.scrollIntoViewIfNeeded();
  const box = await canvas.boundingBox();
  const x = box.x + box.width / 6;
  const y = box.y + box.height - 59;
  const end = { x: x + 125, y: y - 142 };
  const alphaAt = (point) => canvas.evaluate((el, pt) => {
    const rect = el.getBoundingClientRect();
    const ratio = el.width / rect.width;
    return el.getContext('2d').getImageData((pt.x - rect.x) * ratio, (pt.y - rect.y) * ratio, 1, 1).data[3];
  }, point);
  expect(await alphaAt({ x, y })).toBeGreaterThan(200);
  expect(await alphaAt(end)).toBe(0);
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(end.x, end.y, { steps: 7 });
  expect(await alphaAt(end)).toBeGreaterThan(200);
  await page.mouse.up();
  await expect.poll(() => alphaAt(end)).toBeLessThan(100);
  await canvas.focus();
  await canvas.press('Space');
  await expect(page.locator('#play-status')).toContainText('Frywire selected');
  await canvas.press('ArrowUp');
  await expect(page.locator('#play-status')).toContainText('Frywire nudged up');
});

test('factory updates every option and exports a centered 1536px JPEG set in the factory', async ({ page }) => {
  await page.goto('./#generator');
  const expression = page.getByRole('combobox', { name: 'Expression' });
  const accessory = page.getByRole('combobox', { name: 'Accessory' });
  await expression.selectOption('existential');
  await accessory.selectOption('visor');
  await page.getByRole('slider', { name: 'Crispiness' }).fill('95');
  const background = page.getByRole('combobox', { name: 'Background' });
  await background.selectOption('daylight');
  await expect(page.getByRole('img', { name: /Existential tot, Cyber shades, 95% crispy, Day shift studio background/ })).toBeVisible();
  await expect(page.locator('#generator')).toHaveAttribute('data-factory-ready');
  await expect(page.locator('#crisp-value')).toHaveText('95%');
  const [download] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'Download JPEG' }).click()]);
  expect(download.suggestedFilename()).toBe('tatortot-existential.jpeg');
  const bytes = await readFile(await download.path());
  expect(bytes.subarray(0, 3).toString('hex')).toBe('ffd8ff');
  expect(bytes.subarray(-2).toString('hex')).toBe('ffd9');
  const decoded = await page.evaluate(async (data) => {
    const response = await fetch('data:image/jpeg;base64,' + data);
    const bitmap = await createImageBitmap(await response.blob());
    const ctx = new OffscreenCanvas(bitmap.width, bitmap.height).getContext('2d');
    ctx.drawImage(bitmap, 0, 0);
    return {
      size: [bitmap.width, bitmap.height],
      corner: [...ctx.getImageData(0, 0, 1, 1).data],
      center: [...ctx.getImageData(768, 675, 1, 1).data],
      backgroundDetails: new Set(Array.from({ length: 10 }, (_, i) => [...ctx.getImageData(200, 150 + i * 65, 1, 1).data].join(','))).size,
    };
  }, bytes.toString('base64'));
  expect(decoded.size).toEqual([1536, 1536]);
  expect(decoded.corner[3]).toBe(255);
  expect(decoded.center[0]).toBeGreaterThan(decoded.center[2] + 35);
  expect(decoded.backgroundDetails).toBeGreaterThan(5);
  await expect(page.locator('#generator-status')).toContainText('portrait exported');
  await page.getByRole('button', { name: 'Randomize' }).click();
  await expect(expression).not.toHaveValue('existential');
  await expect(accessory).not.toHaveValue('visor');
  await expect(background).not.toHaveValue('daylight');
});

test('Tot Factory exposes 1,024 distinct variant recipes per family and renders changes for all four controls', async ({ page }) => {
  expect(variantCount).toBe(1024);
  expect(new Set(Array.from({ length: variantCount }, (_, i) => variantAxes(i).join('-'))).size).toBe(variantCount);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('./#generator');
  await page.getByText('Fine-tune variants').click();
  await expect(page.getByLabel('Accessory variant')).toBeDisabled();
  await page.getByRole('combobox', { name: 'Accessory' }).selectOption('crown');
  const canvas = page.locator('#generator-canvas');
  const variants = ['expression', 'accessory', 'crisp', 'background'];
  for (const category of variants) {
    const control = page.locator('#' + category + '-variant');
    await expect(control).toHaveAttribute('max', '1024');
    const frames = new Set();
    for (const value of [1, 2, 5, 17, 65, 257, 1024]) {
      await control.fill(String(value));
      const frame = await canvas.evaluate((el) => new Promise((resolve) => {
        requestAnimationFrame(() => requestAnimationFrame(() => resolve(el.toDataURL('image/webp', .5))));
      }));
      frames.add(frame);
    }
    expect(frames.size, category).toBe(7);
  }
  await expect(page.locator('#crisp-value')).toHaveText('100%');
  await page.getByRole('combobox', { name: 'Background' }).selectOption('daylight');
  await expect(page.getByLabel('Background variant')).toBeEnabled();
  await page.getByRole('button', { name: 'Randomize' }).click();
  for (const category of variants) await expect(page.locator('#' + category + '-variant')).not.toHaveValue('1024');
});

test('mobile drawer, direct links, and touch dragging work', async ({ browser, baseURL }) => {
  const context = await browser.newContext({
    baseURL, viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, reducedMotion: 'reduce',
  });
  const page = await context.newPage();
  await page.goto('./');
  const spudnik = page.getByRole('button', { name: 'Interact with Spudnik' });
  await spudnik.tap();
  await expect(page.locator('#hero-announcement')).toContainText(/Signal acquired|Rare golden tot/);
  const menu = page.getByRole('button', { name: 'Navigation menu' });
  await menu.tap();
  await expect(menu).toHaveAttribute('aria-expanded', 'true');
  await page.getByRole('navigation').getByText('Playground').tap();
  await expect(menu).toHaveAttribute('aria-expanded', 'false');
  await expect(page).toHaveURL(/#playground$/);
  await page.reload();
  const canvas = page.locator('#play-canvas');
  await canvas.scrollIntoViewIfNeeded();
  const box = await canvas.boundingBox();
  const x = Math.round(box.x + box.width * (.1 + .8 / 6));
  const y = Math.round(box.y + box.height - 43);
  const client = await context.newCDPSession(page);
  await client.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] });
  await client.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: x + 45, y: y - 110 }] });
  const pixelDuringDrag = await canvas.evaluate((el, { x, y }) => {
    const rect = el.getBoundingClientRect();
    const ratio = el.width / rect.width;
    return el.getContext('2d').getImageData((x - rect.left) * ratio, (y - rect.top) * ratio, 1, 1).data[3];
  }, { x: x + 45, y: y - 110 });
  expect(pixelDuringDrag).toBeGreaterThan(200);
  await client.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  await expect(page.getByRole('heading', { name: 'Tot Playground.' })).toBeVisible();
  await context.close();
});

test('mobile generator keeps the preview visible and defers full-size art until export', async ({ browser, baseURL }) => {
  const context = await browser.newContext({
    baseURL, viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, reducedMotion: 'reduce',
  });
  const page = await context.newPage();
  const artRequests = new Set();
  page.on('request', (request) => {
    const name = new URL(request.url()).pathname.split('/').at(-1);
    if (/^(?:tot-body|factory-bay)(?:-mobile)?\.webp$/.test(name)) artRequests.add(name);
  });
  await page.goto('./');
  expect([...artRequests]).toEqual(['tot-body-mobile.webp']);
  await page.goto('./#generator');
  await expect(page.locator('#generator')).toHaveAttribute('data-factory-ready');
  await page.locator('.generator-grid').evaluate((el) => window.scrollBy(0, el.getBoundingClientRect().top + 29));
  const preview = await page.locator('.generator-preview').boundingBox();
  expect(preview.y).toBeGreaterThan(62);
  expect(preview.y).toBeLessThan(80);
  expect([...artRequests].sort()).toEqual(['factory-bay-mobile.webp', 'tot-body-mobile.webp']);
  const [mobileDownload] = await Promise.all([page.waitForEvent('download', { timeout: 7000 }), page.getByRole('button', { name: 'Download JPEG' }).tap()]);
  expect(mobileDownload.suggestedFilename()).toBe('tatortot-happy.jpeg');
  expect(artRequests.has('tot-body.webp')).toBe(true);
  expect(artRequests.has('factory-bay.webp')).toBe(true);
  await context.close();
});

test('mobile Factory sliders, exact numbers, shuffle undo and tab storage stay in sync', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('./#generator');
  await expect(page.locator('#generator')).toHaveAttribute('data-factory-ready');
  await page.getByText('Fine-tune variants').click();
  const slider = page.getByRole('slider', { name: 'Browse accessory styles' });
  await expect(slider).toBeDisabled();
  await page.getByRole('combobox', { name: 'Accessory' }).selectOption('halo');
  await slider.fill('1001');
  await expect(page.locator('#accessory-variant')).toHaveValue('1001');
  await page.locator('#expression-variant').fill('451');
  await expect(page.getByRole('slider', { name: 'Browse expression styles' })).toHaveValue('451');
  await page.getByRole('slider', { name: 'Browse crispiness styles' }).fill('1');
  await expect(page.locator('#crisp-value')).toHaveText('0%');
  await page.getByRole('slider', { name: 'Browse background styles' }).fill('822');
  await expect(page.locator('#background-variant')).toHaveValue('822');
  await page.getByRole('button', { name: 'Randomize' }).click();
  await page.getByRole('button', { name: 'Undo shuffle' }).click();
  await expect(slider).toHaveValue('1001');
  await expect(page.locator('#expression-variant')).toHaveValue('451');
  await page.reload();
  await expect(page.locator('#generator')).toHaveAttribute('data-factory-ready');
  await expect(page.locator('#accessory')).toHaveValue('halo');
  await expect(page.locator('#crisp-value')).toHaveText('0%');
  await expect(page.locator('#background-variant')).toHaveValue('822');
});

test('Tot Files routes load directly, survive refresh, and fit compact screens', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 690 });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('./#guide');
  await page.getByRole('link', { name: /How to make tots/ }).click();
  await expect(page).toHaveURL(/\/recipe\/$/);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('How to make tots.');
  await expect(page.getByRole('heading', { name: 'Ingredients' })).toBeVisible();
  await expect.poll(() => page.locator('.recipe-hero img').evaluate((img) => img.naturalWidth)).toBeGreaterThan(0);
  await page.reload();
  await expect(page.getByRole('heading', { name: 'Method' })).toBeVisible();
  const nav = page.getByRole('navigation', { name: 'Tot Files', exact: true });
  await nav.getByRole('link', { name: 'History' }).click();
  await expect(page).toHaveURL(/\/history\/$/);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('A short history of tots.');
  await expect(nav.getByRole('link', { name: 'History' })).toHaveAttribute('aria-current', 'page');
  await expect(page.getByRole('link', { name: 'Minnesota Historical Society' })).toBeVisible();
  await page.reload();
  await nav.getByRole('link', { name: 'Crunch science' }).click();
  await expect(page).toHaveURL(/\/science\/$/);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Anatomy of a crunch.');
  await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
  await page.getByRole('link', { name: 'All Tot Files' }).click();
  await expect(page).toHaveURL(/#guide$/);
  await expect(page.getByRole('heading', { name: 'The Tot Files.' })).toBeVisible();
});

test('passes automated accessibility checks on the home page and every Tot File', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('./');
  await page.getByRole('button', { name: 'Display settings' }).click();
  const scan = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze();
  expect(scan.violations.map(({ id, nodes }) => ({ id, targets: nodes.map((node) => node.target) }))).toEqual([]);
  await page.setViewportSize({ width: 430, height: 932 });
  for (const route of ['recipe', 'history', 'science']) {
    await page.goto('./' + route + '/');
    await page.evaluate(() => document.fonts.ready);
    expect(await page.evaluate(() => document.documentElement.scrollWidth), route).toBe(430);
    const article = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze();
    expect(article.violations.map(({ id, nodes }) => ({ id, targets: nodes.map((node) => node.target) })), route).toEqual([]);
  }
});
