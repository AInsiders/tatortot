import { expect, test } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { readFile } from 'node:fs/promises';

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
  for (const [width, height] of [[2560, 1080], [1440, 900], [820, 1180], [390, 844], [320, 568], [844, 390]]) {
    await page.setViewportSize({ width, height });
    const layout = await page.evaluate(() => ({
      rosterTop: document.querySelector('#tots').getBoundingClientRect().top,
      width: document.documentElement.scrollWidth,
      buttonsBottom: document.querySelector('.hero-actions').getBoundingClientRect().bottom,
      cueBottom: document.querySelector('.scroll-cue').getBoundingClientRect().bottom,
    }));
    expect(layout.rosterTop).toBe(height);
    expect(layout.width).toBe(width);
    expect(layout.buttonsBottom).toBeLessThan(height);
    expect(layout.cueBottom).toBeLessThanOrEqual(height);
  }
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

test('generator updates every option and exports a 768px transparent PNG', async ({ page }) => {
  await page.goto('./#generator');
  await page.getByLabel('Expression').selectOption('existential');
  await page.getByLabel('Accessory').selectOption('visor');
  await page.getByLabel('Crispiness').fill('95');
  const background = page.getByRole('combobox', { name: 'Background' });
  await background.selectOption('transparent');
  await expect(page.getByRole('img', { name: /Existential tot, Cyber shades, 95% crispy, Transparent background/ })).toBeVisible();
  await expect(page.locator('#crisp-value')).toHaveText('95%');
  const [download] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'Download PNG' }).click()]);
  expect(download.suggestedFilename()).toBe('tatortot-existential.png');
  const bytes = await readFile(await download.path());
  expect(bytes.subarray(0, 8).toString('hex')).toBe('89504e470d0a1a0a');
  expect(bytes.readUInt32BE(16)).toBe(768);
  expect(bytes.readUInt32BE(20)).toBe(768);
  expect(bytes[25]).toBe(6);
  const transparency = await page.evaluate(async (data) => {
    const response = await fetch('data:image/png;base64,' + data);
    const bitmap = await createImageBitmap(await response.blob());
    const ctx = new OffscreenCanvas(768, 768).getContext('2d');
    ctx.drawImage(bitmap, 0, 0);
    return [ctx.getImageData(0, 0, 1, 1).data[3], ctx.getImageData(384, 384, 1, 1).data[3]];
  }, bytes.toString('base64'));
  expect(transparency).toEqual([0, 255]);
  await expect(page.locator('#generator-status')).toContainText('portrait exported');
  await page.getByRole('button', { name: 'Randomize' }).click();
  await expect(page.getByLabel('Expression')).not.toHaveValue('existential');
  await expect(page.getByLabel('Accessory')).not.toHaveValue('visor');
  await expect(background).not.toHaveValue('transparent');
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

test('passes automated accessibility checks', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('./');
  await page.getByRole('button', { name: 'Display settings' }).click();
  const scan = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze();
  expect(scan.violations.map(({ id, nodes }) => ({ id, targets: nodes.map((node) => node.target) }))).toEqual([]);
});
