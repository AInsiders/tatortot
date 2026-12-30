import { artReady, drawTot, loadDetailedArt } from './tot-art.js';
import { beep } from './preferences.js';
import { variantAxes, variantCount } from './variants.js';

const palettes = {
  nebula: { tones: ['#65408b', '#4c4f96', '#78417e', '#53316e'], edge: '#1c122d', accent: '#d7a5ff' },
  crimson: { tones: ['#8a3c5b', '#8f3f44', '#7d385d', '#9b476c'], edge: '#2a111e', accent: '#ff9da1' },
  amber: { tones: ['#9a682e', '#996036', '#927231', '#a35738'], edge: '#2a1921', accent: '#ffcd79' },
  aqua: { tones: ['#295f64', '#345d7a', '#2b765e', '#43656b'], edge: '#0d2630', accent: '#9de3d7' },
  paper: { tones: ['#fdfcfa', '#f5eee9', '#eff3fc', '#edf5ed'], edge: '#ffffff', accent: '#9483a0' },
};
const exportSize = 1536;

function variantIndex(value) {
  return Math.round(Math.max(1, Math.min(variantCount, Number(value) || 1))) - 1;
}

function drawPortrait(ctx, size, recipe, detailed = false) {
  const { accent, edge, tones } = palettes[recipe.background];
  const mid = size / 2;
  ctx.clearRect(0, 0, size, size);
  const plainPaper = recipe.background === 'paper' && recipe.backgroundVariant === 0;
  if (plainPaper) {
    ctx.fillStyle = '#fff';
    ctx.fillRect(0, 0, size, size);
  } else {
    const [tone, offset, orbit, grid, shimmer] = variantAxes(recipe.backgroundVariant);
    const cx = mid * [1, .79, 1.2, 1.05][offset];
    const cy = mid * [.98, 1.1, .91, .76][offset];
    const glow = ctx.createRadialGradient(cx, cy, 34, mid, mid, mid * 1.3);
    glow.addColorStop(0, tones[tone]);
    glow.addColorStop(1, edge);
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, size, size);
    ctx.save();
    ctx.globalAlpha = .14 + shimmer * .025;
    ctx.fillStyle = accent;
    const spacing = [35, 28, 49, 63][grid];
    for (let x = 32; x < size; x += spacing) {
      for (let y = 32; y < size; y += spacing) ctx.fillRect(x, y + (grid === 3 ? (x % 7) * 3 : 0), 2 + (grid === 2 ? 1 : 0), 2);
    }
    ctx.globalAlpha = .41;
    ctx.strokeStyle = accent;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.arc(mid, mid, mid * [.66, .59, .69, .74][orbit], 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([5 + shimmer * 2, 10 - shimmer]);
    ctx.beginPath();
    ctx.arc(mid, mid, mid * [.73, .66, .77, .82][orbit], 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.beginPath();
    ctx.ellipse(mid, mid * 1.1, mid * .87, mid * [.22, .27, .17, .30][orbit], [-.26, .32, -.48, .13][orbit], 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
    ctx.fillStyle = '#0b06177c';
    ctx.beginPath();
    ctx.ellipse(mid, mid * 1.67, mid * .41, mid * .053, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  drawTot(ctx, mid, mid, size * .55, { ...recipe, hue: accent }, { angle: -.14, detailed });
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
    preview.style.setProperty('--preview-edge', palettes[recipe.background].edge);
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
    note.textContent = 'Includes passport-grade crunch.';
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
      await loadDetailedArt();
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
}
