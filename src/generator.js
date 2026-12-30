import { artReady, drawTot, loadDetailedArt } from './tot-art.js';
import { beep } from './preferences.js';
import { variantCount } from './variants.js';
import { drawFactoryBackdrop, factoryPalettes, factoryTextureUrl, loadFactoryBackdrop } from './factory-backdrop.js';

const exportSize = 1536;

function variantIndex(value) {
  return Math.round(Math.max(1, Math.min(variantCount, Number(value) || 1))) - 1;
}

function drawPortrait(ctx, size, recipe, detailed = false) {
  const mid = size / 2;
  ctx.clearRect(0, 0, size, size);
  drawFactoryBackdrop(ctx, size, recipe.background, recipe.backgroundVariant, detailed);
  const hue = factoryPalettes[recipe.background].accent;
  drawTot(ctx, mid, mid, size * .55, { ...recipe, hue }, { angle: -.092, detailed });
}

export function initGenerator() {
  const form = document.querySelector('#generator-form');
  const canvas = document.querySelector('#generator-canvas');
  const ctx = canvas.getContext('2d');
  const crispValue = document.querySelector('#crisp-value');
  const note = document.querySelector('#generator-status');
  const save = document.querySelector('#download');
  const saveLabel = save.querySelector('.download-label');
  const random = document.querySelector('#randomize');
  const { expression, accessory, crispiness, background, expressionVariant, accessoryVariant, crispVariant, backgroundVariant } = form.elements;
  const numbers = [expressionVariant, accessoryVariant, crispVariant, backgroundVariant];
  let pending;

  function readRecipe() {
    const crisp = variantIndex(crispVariant.value);
    return {
      expression: expression.value,
      accessory: accessory.value,
      background: background.value,
      expressionVariant: variantIndex(expressionVariant.value),
      accessoryVariant: variantIndex(accessoryVariant.value),
      backgroundVariant: variantIndex(backgroundVariant.value),
      crispVariant: crisp,
      crisp: crisp * 100 / (variantCount - 1),
    };
  }

  function render() {
    const recipe = readRecipe();
    const size = canvas.width;
    const rounded = Math.round(recipe.crisp);
    crispiness.value = rounded;
    crispValue.textContent = rounded + '%';
    crispiness.setAttribute('aria-valuetext', crispValue.textContent);
    accessoryVariant.disabled = recipe.accessory === 'none';
    const preview = canvas.parentElement;
    preview.style.setProperty('--preview-edge', factoryPalettes[recipe.background].edge);
    const styleName = expression.selectedOptions[0].text + ' tot, ' + accessory.selectedOptions[0].text + ', ' +
      rounded + '% crispy, ' + background.selectedOptions[0].text + ' background';
    canvas.setAttribute('aria-label', styleName);
    drawPortrait(ctx, size, recipe);
  }

  function queueRender() {
    if (pending) return;
    pending = requestAnimationFrame(() => {
      pending = undefined;
      render();
    });
  }

  form.addEventListener('submit', (event) => event.preventDefault());
  form.addEventListener('input', (event) => {
    if (event.target === crispiness) crispVariant.value = Math.round(Number(crispiness.value) / 100 * (variantCount - 1)) + 1;
    queueRender();
    if (note.textContent !== 'Includes passport-grade crunch.') note.textContent = 'Includes passport-grade crunch.';
  });
  form.addEventListener('change', (event) => {
    if (numbers.includes(event.target)) event.target.value = variantIndex(event.target.value) + 1;
    queueRender();
  });
  random.addEventListener('click', () => {
    for (const select of form.querySelectorAll('select')) {
      const step = 1 + Math.floor(Math.random() * (select.length - 1));
      select.selectedIndex = (select.selectedIndex + step) % select.length;
    }
    for (const input of numbers) {
      const step = 1 + Math.floor(Math.random() * (variantCount - 1));
      input.value = (variantIndex(input.value) + step) % variantCount + 1;
    }
    render();
    note.textContent = 'Random specimen generated. The fryer works in mysterious ways.';
    beep();
  });
  save.addEventListener('click', async () => {
    const recipe = readRecipe();
    save.disabled = true;
    saveLabel.textContent = 'Exporting JPEG…';
    try {
      await Promise.all([loadDetailedArt(), loadFactoryBackdrop(true)]);
      const image = document.createElement('canvas');
      image.width = image.height = exportSize;
      const output = image.getContext('2d', { alpha: false });
      output.scale(exportSize / canvas.width, exportSize / canvas.width);
      drawPortrait(output, canvas.width, recipe, true);
      const blob = await new Promise((resolve) => image.toBlob(resolve, 'image/jpeg', .96));
      if (!blob || blob.type !== 'image/jpeg') throw new Error('JPEG export was unavailable.');
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = 'tatortot-' + recipe.expression + '.jpeg';
      form.append(link);
      link.click();
      link.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1500);
      note.textContent = 'Official specimen portrait exported.';
      beep();
    } catch {
      note.textContent = 'Portrait export failed. Try downloading again.';
    } finally {
      saveLabel.textContent = 'Download JPEG';
      save.disabled = false;
    }
  });
  render();
  artReady.then(queueRender);
  const section = form.closest('.generator-section');
  const observer = new IntersectionObserver(([entry]) => {
    if (!entry.isIntersecting) return;
    observer.disconnect();
    loadFactoryBackdrop().then((loaded) => {
      if (loaded) {
        section.style.setProperty('--factory-wall', 'url("' + factoryTextureUrl() + '")');
        section.setAttribute('data-factory-ready', '');
      }
      queueRender();
    });
  }, { rootMargin: '280px 0px' });
  observer.observe(section);
}
