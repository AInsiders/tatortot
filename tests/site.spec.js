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
      rosterTop: document.querySelector('#explore').getBoundingClientRect().top,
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
  await expect(nav.getByText('Home')).toBeFocused();
  await expect(nav.getByText('About')).toBeInViewport({ ratio: 1 });
  await page.keyboard.press('Escape');
  await expect(menu).toBeFocused();
  await menu.press('Space');
  await nav.getByText('Factory').press('Enter');
  await expect(page).toHaveURL(/\/factory\/$/);
  await expect(menu).toHaveAttribute('aria-expanded', 'false');
  await expect(page.locator('#generator-title')).toBeInViewport();
  await menu.press('Enter');
  await expect(nav.getByText('Factory')).toHaveAttribute('aria-current', 'page');
  await menu.press('Escape');
  const credit = page.getByRole('contentinfo').getByText('© 2027 Zack', { exact: true });
  await credit.scrollIntoViewIfNeeded();
  await expect(credit).toBeInViewport();
});

test('homepage separates the destinations and retains the featured tot', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('./');
  await expect(page.locator('.hero-tot')).toHaveCount(1);
  await expect(page.getByText('Tot Playground')).toHaveCount(0);
  await expect(page.locator('#generator-form')).toHaveCount(0);
  await page.getByRole('button', { name: 'Interact with Spudnik' }).click();
  await expect(page.locator('#hero-announcement')).toContainText(/Signal acquired|Rare golden tot/);
  await page.getByRole('link', { name: 'Scroll to explore' }).click();
  await expect(page).toHaveURL(/#explore$/);
  await page.getByRole('link', { name: /Meet the Tots Ten specimens/ }).click();
  await expect(page).toHaveURL(/\/tots\/$/);
  const roster = page.getByRole('group', { name: 'Specimen roster' });
  await expect(roster.getByRole('button')).toHaveCount(10);
  const descartot = roster.getByRole('button', { name: /Descartot/ });
  for (let i = 0; i < 5; i++) await descartot.click();
  await expect(page.locator('#dossier')).toContainText('EXISTENTIAL AUDIT OPEN');
  await page.getByRole('navigation', { name: 'Main' }).getByText('About').click();
  await expect(page.getByRole('heading', { level: 1 })).toContainText('Big questions.');
  const credits = page.getByRole('region', { name: 'Site credits' });
  await expect(credits.getByRole('term')).toHaveText(['Zack', 'Blake Zimmerman']);
  await expect(credits.getByRole('definition')).toHaveText(['Owner', 'Web Developer']);
  await expect(credits.getByRole('link', { name: 'Blake Zimmerman' })).toHaveAttribute('href', 'https://ainsidersnetwork.com/');
  const cards = credits.locator('.credit-card');
  await expect(cards).toHaveCount(2);
  const [ownerCard, developerCard] = await cards.evaluateAll((nodes) => nodes.map((node) => node.getBoundingClientRect().toJSON()));
  expect(ownerCard.top).toBe(developerCard.top);
  expect(ownerCard.right).toBeLessThan(developerCard.left);
  await page.setViewportSize({ width: 390, height: 844 });
  const [mobileOwner, mobileDeveloper] = await cards.evaluateAll((nodes) => nodes.map((node) => node.getBoundingClientRect().toJSON()));
  expect(mobileOwner.left).toBe(mobileDeveloper.left);
  expect(mobileOwner.bottom).toBeLessThan(mobileDeveloper.top);
  await page.reload();
  await expect(page).toHaveURL(/\/about\/$/);
});

test('site settings persist across the separate pages', async ({ page }) => {
  await page.goto('./');
  const sound = page.getByRole('button', { name: 'Sound effects' });
  await expect(sound).toHaveAttribute('aria-pressed', 'false');
  await sound.click();
  const settings = page.getByRole('button', { name: 'Display settings' });
  await settings.click();
  await page.getByLabel('Animation').selectOption('reduce');
  await page.getByLabel('Reduce transparency').check();
  await page.keyboard.press('Escape');
  await expect(settings).toBeFocused();
  await page.getByRole('link', { name: 'Build a Tot' }).click();
  await expect(page).toHaveURL(/\/factory\/$/);
  await expect(sound).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('html')).toHaveAttribute('data-reduce');
  await expect(page.locator('html')).toHaveAttribute('data-solid');
});

test('the Explore cue brings its heading and links into view on tall and compact screens', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  for (const [width, height] of [[390, 844], [1440, 960], [320, 568]]) {
    await page.setViewportSize({ width, height });
    await page.goto('./');
    const cue = page.getByRole('link', { name: 'Scroll to explore' });
    await cue.press('Enter');
    await expect(page).toHaveURL(/#explore$/);
    await expect(page.locator('#explore')).toBeFocused();
    await expect.poll(async () => {
      const section = await page.locator('#explore').boundingBox();
      return section?.y;
    }).toBeLessThanOrEqual(100);
    await expect(page.locator('#explore-title')).toBeInViewport();
    await page.keyboard.press('Tab');
    await expect(page.locator('#explore').getByRole('link', { name: /Tot Factory/ })).toBeFocused();
  }
});

test('legacy editor, roster and reference links still take you to their new pages', async ({ page }) => {
  for (const [anchor, route] of [['generator', 'factory'], ['tots', 'tots'], ['guide', 'files'], ['about', 'about']]) {
    await page.goto('./#' + anchor);
    await expect(page).toHaveURL(new RegExp('/' + route + '/$'));
  }
});

async function inspectDownload(page) {
  const [download] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'Download JPEG' }).click()]);
  expect(download.suggestedFilename()).toMatch(/\.jpeg$/);
  const bytes = await readFile(await download.path());
  expect(bytes.subarray(0, 3).toString('hex')).toBe('ffd8ff');
  expect(bytes.subarray(-2).toString('hex')).toBe('ffd9');
  return page.evaluate(async (data) => {
    const response = await fetch('data:image/jpeg;base64,' + data);
    const bitmap = await createImageBitmap(await response.blob());
    const { width, height } = bitmap;
    const ctx = new OffscreenCanvas(width, height).getContext('2d');
    ctx.drawImage(bitmap, 0, 0);
    const sample = (x, y) => [...ctx.getImageData(width * x, height * y, 1, 1).data];
    return {
      size: [width, height],
      edges: [[.01, .01], [.5, .01], [.01, .5], [.99, .5], [.99, .99]].map(([x, y]) => sample(x, y)),
      center: sample(.5, .45),
    };
  }, bytes.toString('base64'));
}

test('Factory exports a centered tot on its violet backdrop in all three print formats', async ({ page }) => {
  await page.goto('./factory/');
  await expect(page.locator('#generator-canvas')).toHaveAttribute('data-ready');
  await page.getByRole('combobox', { name: 'Eye style' }).selectOption('oval');
  await page.getByRole('tab', { name: 'Gear', exact: true }).click();
  await page.getByRole('combobox', { name: 'Accessory' }).selectOption('cap');
  await page.getByRole('tab', { name: 'Finish' }).click();
  await page.getByRole('combobox', { name: 'Shape' }).selectOption('barrel');
  await page.getByRole('combobox', { name: 'Seasoning' }).selectOption('herb');
  await page.getByRole('slider', { name: 'Crispiness', exact: true }).fill('95');
  await expect(page.locator('#crisp-value')).toHaveText('95%');
  await page.getByRole('tab', { name: 'Print' }).click();
  await page.getByRole('slider', { name: 'Tilt', exact: true }).fill('15');
  await page.getByLabel('Tot size').fill('110');
  for (const [format, size] of [['square', [1536, 1536]], ['portrait', [1200, 1800]], ['landscape', [1800, 1200]]]) {
    await page.getByLabel('Print size').selectOption(format);
    const image = await inspectDownload(page);
    expect(image.size).toEqual(size);
    expect(image.edges.every(([r, g, b, a]) => b > r + 4 && r > g && b < 155 && a === 255)).toBe(true);
    expect(image.center[0]).toBeGreaterThan(image.center[2] + 35);
  }
  await expect(page.locator('#generator-status')).toContainText('JPEG downloaded');
});

test('Factory variants, tabs, shuffle, undo and reset work on mobile', async ({ page }) => {
  expect(new Set(Array.from({ length: variantCount }, (_, i) => variantAxes(i).join('-'))).size).toBe(1024);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('./factory/');
  const canvas = page.locator('#generator-canvas');
  await expect(canvas).toHaveAttribute('data-ready');
  const face = page.getByRole('tab', { name: 'Face', exact: true });
  const gear = page.getByRole('tab', { name: 'Gear', exact: true });
  const finish = page.getByRole('tab', { name: 'Finish' });
  await face.press('ArrowRight');
  await expect(gear).toBeFocused();
  await gear.press('ArrowRight');
  await expect(finish).toBeFocused();
  await expect(finish).toHaveAttribute('aria-selected', 'true');
  const frame = () => canvas.evaluate((el) => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(() => resolve(el.toDataURL('image/webp', .5))))));
  const plain = await frame();
  await page.getByRole('combobox', { name: 'Shape' }).selectOption('mini');
  const mini = await frame();
  expect(mini).not.toBe(plain);
  await page.getByRole('combobox', { name: 'Seasoning' }).selectOption('pepper');
  expect(await frame()).not.toBe(mini);
  await page.getByText('Fine-tune the crust').click();
  await page.getByRole('slider', { name: 'Browse crispiness styles' }).fill('1024');
  await expect(page.locator('#crisp-value')).toHaveText('100%');
  await finish.press('ArrowLeft');
  await page.getByText('Fine-tune the accessory').click();
  await expect(page.getByLabel('Accessory variant')).toBeDisabled();
  await page.getByRole('combobox', { name: 'Accessory' }).selectOption('headphones');
  await page.getByRole('slider', { name: 'Browse accessory styles' }).fill('1001');
  await expect(page.getByLabel('Accessory variant')).toHaveValue('1001');
  await page.getByLabel('Accessory variant').fill('451');
  await expect(page.getByRole('slider', { name: 'Browse accessory styles' })).toHaveValue('451');
  await page.getByRole('button', { name: 'Shuffle', exact: true }).click();
  await page.getByRole('button', { name: 'Undo shuffle' }).click();
  await expect(page.getByLabel('Accessory variant')).toHaveValue('451');
  await page.reload();
  await gear.click();
  await expect(page.getByRole('combobox', { name: 'Accessory' })).toHaveValue('headphones');
  await page.getByRole('button', { name: 'Reset', exact: true }).click();
  await expect(page.getByRole('combobox', { name: 'Accessory' })).toHaveValue('none');
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(390);
});

test('Tot Files pages survive refresh and have their own navigation', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 690 });
  await page.goto('./files/');
  await page.getByRole('link', { name: /How to make tots/ }).click();
  await expect(page).toHaveURL(/\/recipe\/$/);
  await page.reload();
  await expect(page.getByRole('heading', { name: 'Method' })).toBeVisible();
  const nav = page.getByRole('navigation', { name: 'Tot Files', exact: true });
  await nav.getByRole('link', { name: 'History' }).click();
  await expect(page).toHaveURL(/\/history\/$/);
  await nav.getByRole('link', { name: 'Crunch science' }).click();
  await expect(page).toHaveURL(/\/science\/$/);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Anatomy of a crunch.');
  await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
  await page.getByRole('link', { name: 'All Tot Files' }).click();
  await expect(page).toHaveURL(/\/files\/$/);
});

test('automated accessibility checks pass across all eight pages', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  for (const route of ['', 'factory/', 'tots/', 'files/', 'about/', 'recipe/', 'history/', 'science/']) {
    await page.goto('./' + route);
    await page.evaluate(() => document.fonts.ready);
    await expect(page.getByRole('contentinfo').getByText('© 2027 Zack', { exact: true })).toBeVisible();
    const scan = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze();
    expect(scan.violations.map(({ id, nodes }) => ({ id, targets: nodes.map((node) => node.target) })), route).toEqual([]);
  }
});
test('the preview library shows accessory families and lets mobile visitors jump to a specific thumbnail', async ({ browser, baseURL }) => {
  const context = await browser.newContext({baseURL, viewport: {width: 390, height: 844}, isMobile: true, hasTouch: true, reducedMotion: 'reduce'});
  const page = await context.newPage();
  await page.goto('./factory/');
  await page.getByRole('tab', { name: 'Gear', exact: true }).tap();
  const open = page.getByRole('button', { name: 'Browse previews for accessory' });
  await open.tap();
  const dialog = page.getByRole('dialog', { name: 'Accessories' });
  await expect(dialog.getByText('13,312 variants')).toBeVisible();
  await expect(dialog.getByRole('button', { name: 'Chef hat', exact: true })).toBeVisible();
  await dialog.getByLabel('Style family').selectOption('goggles');
  await expect(dialog.getByText('1–12 of 1,024')).toBeVisible();
  const first = dialog.getByRole('button', { name: 'Variant 1', exact: true });
  const last = dialog.getByRole('button', { name: 'Variant 12', exact: true });
  const image = (tile) => tile.locator('canvas').evaluate((canvas) => canvas.toDataURL());
  await expect.poll(async () => (await image(first)) !== (await image(last))).toBe(true);
  await dialog.getByLabel('Jump to variant').fill('1024');
  await dialog.getByRole('button', { name: 'Go', exact: true }).tap();
  const choice = dialog.getByRole('button', { name: 'Variant 1024', exact: true });
  await expect(choice).toBeFocused();
  await choice.tap();
  await expect(dialog).toBeHidden();
  await expect(open).toBeFocused();
  await expect(page.getByRole('combobox', { name: 'Accessory' })).toHaveValue('goggles');
  await page.getByText('Fine-tune the accessory').tap();
  await expect(page.getByLabel('Accessory variant')).toHaveValue('1024');
  await page.getByRole('tab', { name: 'Face', exact: true }).tap();
  await page.getByRole('button', { name: 'Browse previews for eyes' }).tap();
  const eyes = page.getByRole('dialog', { name: 'Eyes' });
  await expect(eyes.getByText('9,216 variants')).toBeVisible();
  await eyes.getByRole('button', { name: 'Starry', exact: true }).tap();
  await expect(page.getByRole('combobox', { name: 'Eye style' })).toHaveValue('sparkle');
  await page.getByRole('tab', { name: 'Finish' }).tap();
  await page.getByRole('button', { name: 'Browse previews for seasoning' }).tap();
  await page.getByRole('button', { name: 'Garden herbs', exact: true }).tap();
  await expect(page.getByRole('combobox', { name: 'Seasoning' })).toHaveValue('herb');
  await context.close();
});

test('face parts have independent styles, color and size controls with live previews', async ({ page }) => {
  await page.setViewportSize({width: 390, height: 844});
  await page.goto('./factory/');
  const canvas = page.locator('#generator-canvas');
  await expect(canvas).toHaveAttribute('data-ready');
  const frame = () => canvas.evaluate((node) => node.toDataURL());
  const initial = await frame();
  await page.locator('#eye-style').selectOption('spiral');
  await page.locator('#eye-color').fill('#00aaff');
  await page.locator('#eye-size').fill('125');
  await expect.poll(frame).not.toBe(initial);
  const eyes = await frame();
  await page.getByText('Eyebrows', { exact: true }).click();
  await page.locator('#brow-style').selectOption('dots');
  await page.locator('#brow-color').fill('#b81464');
  await page.locator('#brow-size').fill('133');
  await expect.poll(frame).not.toBe(eyes);
  const brows = await frame();
  await page.getByText('Mouth', { exact: true }).click();
  await page.locator('#mouth-style').selectOption('yell');
  await page.locator('#mouth-color').fill('#16234c');
  await page.locator('#mouth-size').fill('80');
  await expect.poll(frame).not.toBe(brows);
  await expect(page.locator('#eye-color')).toHaveValue('#00aaff');
  await expect(page.locator('#brow-color')).toHaveValue('#b81464');
  await page.reload();
  await expect(page.locator('#eye-size')).toHaveValue('125');
  await expect(page.locator('#brow-size')).toHaveValue('133');
  await expect(page.locator('#mouth-color')).toHaveValue('#16234c');
  await page.getByRole('tab', { name: 'Gear', exact: true }).click();
  await page.locator('#accessory').selectOption('cap');
  await page.locator('#accessory-color').fill('#18bf82');
  await expect(page.getByText('Use my gear color')).toBeVisible();
  await expect(page.locator('[name=accessoryCustomColor]')).toBeChecked();
  await page.locator('#accessory-size').fill('135');
  await expect(page.locator('#accessory-size')).toHaveValue('135');
});
