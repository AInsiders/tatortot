import { artReady, drawTot, loadDetailedArt } from './tot-art.js';
import { beep } from './preferences.js';
import { variantCount } from './variants.js';
import { initStyleLibrary } from './style-library.js';
import { featureVariant, migrateFace } from './factory-face.js';

const formats = {
  square: [1536, 1536],
  portrait: [1200, 1800],
  landscape: [1800, 1200],
};
const shapes = {
  classic: [1, 1],
  barrel: [1.17, .94],
  tall: [.88, 1.08],
  mini: [1.01, .77],
};

function variantIndex(value) {
  return Math.round(Math.max(1, Math.min(variantCount, Number(value) || 1))) - 1;
}

function drawPortrait(canvas, recipe, detailed, zoom = 1) {
  const ctx = canvas.getContext('2d', { alpha: !detailed });
  const [formatWidth, formatHeight] = formats[recipe.format];
  const scale = Math.min(canvas.width / formatWidth, canvas.height / formatHeight);
  const width = formatWidth * scale;
  const height = formatHeight * scale;
  const [build, heightScale] = shapes[recipe.shape];
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  const left = (canvas.width - width) / 2;
  const top = (canvas.height - height) / 2;
  const background = ctx.createLinearGradient(left, top, left + width * .55, top + height);
  background.addColorStop(0, '#301e46');
  background.addColorStop(.62, '#52305a');
  background.addColorStop(1, '#28182f');
  ctx.fillStyle = background;
  ctx.fillRect(left, top, width, height);
  const mood = ctx.createRadialGradient(canvas.width / 2, top + height * .46, 0, canvas.width / 2, top + height * .46, height * .57);
  mood.addColorStop(0, '#b866b64d');
  mood.addColorStop(1, '#b866b600');
  ctx.fillStyle = mood;
  ctx.fillRect(left, top, width, height);
  const size = Math.min(width, height) * .66 * recipe.portraitScale / 100 * zoom;
  const crisp = recipe.crispVariant * 100 / (variantCount - 1);
  drawTot(ctx, canvas.width / 2, canvas.height / 2, size, { ...recipe, crisp, build, heightScale }, {
    angle: recipe.tilt * Math.PI / 180, detailed,
  });
}

function initTabs(form) {
  const tabs = [...form.querySelectorAll('[role="tab"]')];
  function show(wanted) {
    for (const tab of tabs) {
      const selected = tab === wanted;
      tab.setAttribute('aria-selected', String(selected));
      tab.tabIndex = selected ? 0 : -1;
      document.getElementById(tab.getAttribute('aria-controls')).hidden = !selected;
    }
  }
  tabs.forEach((tab, index) => {
    tab.addEventListener('click', () => show(tab));
    tab.addEventListener('keydown', (event) => {
      const next = { ArrowLeft: (index + tabs.length - 1) % tabs.length, ArrowRight: (index + 1) % tabs.length, Home: 0, End: tabs.length - 1 }[event.key];
      if (next === undefined) return;
      event.preventDefault();
      show(tabs[next]);
      tabs[next].focus();
    });
  });
}

export function initGenerator() {
  const form = document.querySelector('#generator-form');
  const canvas = document.querySelector('#generator-canvas');
  const note = document.querySelector('#generator-status');
  const save = document.querySelector('#download');
  const saveLabel = save.querySelector('.download-label');
  const random = document.querySelector('#randomize');
  const undo = document.querySelector('#undo-shuffle');
  const reset = document.querySelector('#reset-factory');
  const { eyeStyle, browStyle, mouthStyle, accessory, accessoryColor, accessoryCustomColor, accessorySize, crispiness, shape, seasoning, format, portraitScale, tilt, accessoryVariant, crispVariant } = form.elements;
  const numbers = [accessoryVariant, crispVariant];
  const appearance = [eyeStyle, browStyle, mouthStyle, accessory, shape, seasoning];
  const selects = [...appearance, format];
  const features = [...form.querySelectorAll('[data-face-part]')];
  const colorInputs = [...features.filter((input) => input.type === 'color'), accessoryColor];
  const ranges = [...features.filter((input) => input.type === 'range'), accessorySize, portraitScale, tilt];
  const choice = { eyeVariant: 0, browVariant: 0, mouthVariant: 0 };
  const shuffleHistory = [];
  const storageKey = 'tatortot-factory-v1';
  let pending;
  const sliders = numbers.map((number) => {
    const slider = document.createElement('input');
    slider.type = 'range';
    slider.min = '1';
    slider.max = variantCount;
    slider.step = '1';
    slider.setAttribute('aria-label', 'Browse ' + number.labels[0].textContent.split(' ')[0].toLowerCase() + ' styles');
    slider.addEventListener('input', () => { number.value = slider.value; });
    number.before(slider);
    number.enterKeyHint = 'done';
    return slider;
  });
  initTabs(form);

  function readRecipe() {
    const recipe = { ...choice, ...Object.fromEntries([...selects, ...colorInputs].map((input) => [input.name, input.value])) };
    for (const input of numbers) recipe[input.name] = variantIndex(input.value);
    for (const input of ranges) recipe[input.name] = Number(input.value);
    recipe.accessoryCustomColor = accessoryCustomColor.checked;
    recipe.crisp = recipe.crispVariant * 100 / (variantCount - 1);
    return recipe;
  }

  function restore(recipe) {
    if (!recipe) return;
    for (const select of selects) {
      if ([...select.options].some((option) => option.value === recipe[select.name])) select.value = recipe[select.name];
    }
    for (const number of numbers) {
      const value = recipe[number.name];
      if (Number.isInteger(value) && value >= 0 && value < variantCount) number.value = value + 1;
    }
    for (const input of ranges) {
      if (Number.isFinite(recipe[input.name])) input.value = recipe[input.name];
    }
    for (const input of colorInputs) {
      if (/^#[\da-f]{6}$/i.test(recipe[input.name])) input.value = recipe[input.name];
    }
    for (const key of Object.keys(choice)) {
      if (Number.isInteger(recipe[key])) choice[key] = recipe[key];
    }
    if (typeof recipe.accessoryCustomColor === 'boolean') accessoryCustomColor.checked = recipe.accessoryCustomColor;
  }

  function remember() {
    try { sessionStorage.setItem(storageKey, JSON.stringify(readRecipe())); }
    catch { /* The editor works without storage. */ }
  }

  const defaults = readRecipe();
  try { restore(migrateFace(JSON.parse(sessionStorage.getItem(storageKey)))); }
  catch { /* An unavailable or invalid saved recipe can be ignored. */ }

  function render() {
    const recipe = readRecipe();
    const rounded = Math.round(recipe.crisp);
    crispiness.value = rounded;
    for (const [control, label, value, suffix, spoken] of [
      [crispiness, '#crisp-value', rounded, '%', ' percent'],
      [portraitScale, '#portrait-scale-value', recipe.portraitScale, '%', ' percent'],
      [tilt, '#tilt-value', recipe.tilt, '°', ' degrees'],
    ]) {
      document.querySelector(label).textContent = value + suffix;
      control.setAttribute('aria-valuetext', value + spoken);
    }
    for (const control of [...features, accessorySize, accessoryColor]) {
      const unit = control.dataset.unit || '';
      const output = form.querySelector('output[for="' + control.id + '"]');
      output.textContent = control.value + unit;
      if (control.type === 'range') {
        const spoken = { '%': ' percent', 'px': ' pixels', '°': ' degrees' }[unit] || '';
        control.setAttribute('aria-valuetext', control.value + spoken);
      }
      control.disabled = recipe[(control.dataset.facePart || 'accessory') + (control.dataset.facePart ? 'Style' : '')] === 'none';
    }
    accessoryVariant.disabled = accessoryCustomColor.disabled = recipe.accessory === 'none';
    sliders.forEach((slider, i) => {
      slider.disabled = numbers[i].disabled;
      slider.value = variantIndex(numbers[i].value) + 1;
    });
    const [width, height] = formats[recipe.format];
    const previewScale = 640 / Math.max(width, height);
    const w = Math.round(width * previewScale);
    const h = Math.round(height * previewScale);
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
    }
    canvas.setAttribute('aria-label', 'Custom tot with ' + selects.slice(0, 4).map((select) => select.selectedOptions[0].text).join(', ') + ' on a violet backdrop');
    drawPortrait(canvas, recipe, false);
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
    if (event.target.dataset.facePart) choice[event.target.dataset.facePart + 'Variant'] = -1;
    if (event.target === accessoryColor) accessoryCustomColor.checked = true;
    note.textContent = '';
    queueRender();
  });
  form.addEventListener('change', (event) => {
    if (numbers.includes(event.target)) event.target.value = variantIndex(event.target.value) + 1;
    remember();
    queueRender();
  });
  random.addEventListener('click', () => {
    if (shuffleHistory.length === 12) shuffleHistory.shift();
    shuffleHistory.push(readRecipe());
    undo.hidden = false;
    for (const select of appearance) {
      const step = 1 + Math.floor(Math.random() * (select.length - 1));
      select.selectedIndex = (select.selectedIndex + step) % select.length;
    }
    for (const input of numbers) {
      const step = 1 + Math.floor(Math.random() * (variantCount - 1));
      input.value = (variantIndex(input.value) + step) % variantCount + 1;
    }
    for (const part of ['eye', 'brow', 'mouth']) {
      const variant = Math.floor(Math.random() * variantCount);
      restore({ ...featureVariant(part, variant), [part + 'Variant']: variant });
    }
    render();
    remember();
    note.textContent = 'New tot shuffled.';
    beep();
  });
  undo.addEventListener('click', () => {
    restore(shuffleHistory.pop());
    render();
    remember();
    if (!shuffleHistory.length) {
      undo.hidden = true;
      random.focus({ preventScroll: true });
    }
    note.textContent = 'Previous tot restored.';
    beep();
  });
  reset.addEventListener('click', () => {
    restore(defaults);
    shuffleHistory.length = 0;
    undo.hidden = true;
    render();
    remember();
    note.textContent = 'Tot reset.';
  });
  save.addEventListener('click', async () => {
    const recipe = readRecipe();
    save.disabled = true;
    saveLabel.textContent = 'Exporting…';
    try {
      await loadDetailedArt();
      const image = document.createElement('canvas');
      [image.width, image.height] = formats[recipe.format];
      drawPortrait(image, recipe, true);
      const blob = await new Promise((resolve) => image.toBlob(resolve, 'image/jpeg', .96));
      if (!blob || blob.type !== 'image/jpeg') throw new Error('JPEG export was unavailable.');
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = 'tatortot-' + recipe.eyeStyle + '-' + recipe.mouthStyle + '.jpeg';
      form.append(link);
      link.click();
      link.remove();
      setTimeout(() => URL.revokeObjectURL(url), 30000);
      note.textContent = 'JPEG downloaded.';
      beep();
    } catch {
      note.textContent = 'Download failed. Try again.';
    } finally {
      saveLabel.textContent = 'Download JPEG';
      save.disabled = false;
    }
  });
  const settings = {
    eyeStyle: { key: 'eyeStyle', control: eyeStyle, title: 'Eyes', variants: variantCount, variantKey: 'eyeVariant', part: 'eye' },
    browStyle: { key: 'browStyle', control: browStyle, title: 'Eyebrows', variants: variantCount, variantKey: 'browVariant', part: 'brow' },
    mouthStyle: { key: 'mouthStyle', control: mouthStyle, title: 'Mouths', variants: variantCount, variantKey: 'mouthVariant', part: 'mouth' },
    accessory: { key: 'accessory', control: accessory, title: 'Accessories', variants: variantCount, variantKey: 'accessoryVariant' },
    crispVariant: { key: 'crispVariant', title: 'Crispiness', variants: variantCount, variantKey: 'crispVariant' },
    shape: { key: 'shape', control: shape, title: 'Shapes' },
    seasoning: { key: 'seasoning', control: seasoning, title: 'Seasonings' },
    format: { key: 'format', control: format, title: 'Print formats' },
  };
  initStyleLibrary({
    form, settings, ready: artReady, readRecipe,
    paintPreview: (target, recipe, setting) => {
      const preset = setting.part ? featureVariant(setting.part, recipe[setting.variantKey]) : {};
      drawPortrait(target, { ...recipe, ...preset }, false, setting.part ? 1.35 : 1);
    },
    applyStyle(key, value, variant) {
      const setting = settings[key];
      if (setting.control) setting.control.value = value;
      if (setting.part) restore({ ...featureVariant(setting.part, variant), [setting.variantKey]: variant });
      else if (setting.variantKey && variant !== undefined) form.elements[setting.variantKey].value = variant + 1;
      render();
      remember();
      note.textContent = (setting.control?.selectedOptions[0].text || 'Crispiness') + (variant && value !== 'none' ? ' · Variant ' + (variant + 1) : '') + ' applied.';
      beep();
    },
  });
  render();
  artReady.then(() => {
    render();
    canvas.setAttribute('data-ready', '');
  });
}
