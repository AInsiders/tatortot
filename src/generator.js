import { artReady, drawTot } from './tot-art.js';
import { beep } from './preferences.js';

const palettes = {
  nebula: ['#65408b', '#1c122d', '#d7a5ff'],
  crimson: ['#8a3c5b', '#2a111e', '#ff9da1'],
  amber: ['#9a682e', '#2a1921', '#ffcd79'],
  aqua: ['#295f64', '#0d2630', '#9de3d7'],
  transparent: ['transparent', 'transparent', '#ffc6fc'],
};

export function initGenerator() {
  const form = document.querySelector('#generator-form');
  const canvas = document.querySelector('#generator-canvas');
  const ctx = canvas.getContext('2d');
  const crispValue = document.querySelector('#crisp-value');
  const note = document.querySelector('#generator-status');
  const save = document.querySelector('#download');
  const random = document.querySelector('#randomize');

  function render() {
    const { expression, accessory, crispiness, background } = form.elements;
    const [center, edge, accent] = palettes[background.value];
    const size = canvas.width;
    const mid = size / 2;
    const crisp = Number(crispiness.value);
    crispValue.textContent = crisp + '%';
    crispiness.setAttribute('aria-valuetext', crispValue.textContent);
    canvas.parentElement.toggleAttribute('data-transparent', background.value === 'transparent');
    canvas.parentElement.style.setProperty('--preview-edge', edge);
    canvas.setAttribute('aria-label', expression.selectedOptions[0].text + ' tot, ' + accessory.selectedOptions[0].text + ', ' + crisp + '% crispy, ' + background.selectedOptions[0].text + ' background');
    ctx.clearRect(0, 0, size, size);
    if (background.value !== 'transparent') {
      const glow = ctx.createRadialGradient(mid, mid * .98, 34, mid, mid, mid * 1.3);
      glow.addColorStop(0, center);
      glow.addColorStop(1, edge);
      ctx.fillStyle = glow;
      ctx.fillRect(0, 0, size, size);
      ctx.save();
      ctx.globalAlpha = .14;
      ctx.fillStyle = accent;
      for (let x = 32; x < size; x += 35) {
        for (let y = 32; y < size; y += 35) ctx.fillRect(x, y, 2, 2);
      }
      ctx.globalAlpha = .41;
      ctx.strokeStyle = accent;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.arc(mid, mid, mid * .66, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([5, 10]);
      ctx.beginPath();
      ctx.arc(mid, mid, mid * .73, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.beginPath();
      ctx.ellipse(mid, mid * 1.1, mid * .87, mid * .22, -.26, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
      ctx.fillStyle = '#0b06177c';
      ctx.beginPath();
      ctx.ellipse(mid, mid * 1.67, mid * .41, mid * .053, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    drawTot(ctx, mid, mid, size * .55, { expression: expression.value, accessory: accessory.value, crisp, hue: accent }, { angle: -.14 });
  }

  form.addEventListener('submit', (event) => event.preventDefault());
  form.addEventListener('input', () => {
    render();
    note.textContent = 'Includes passport-grade crunch.';
  });
  random.addEventListener('click', () => {
    for (const select of form.querySelectorAll('select')) {
      const step = 1 + Math.floor(Math.random() * (select.length - 1));
      select.selectedIndex = (select.selectedIndex + step) % select.length;
    }
    form.elements.crispiness.value = Math.floor(Math.random() * 101);
    render();
    note.textContent = 'Random specimen generated. The fryer works in mysterious ways.';
    beep();
  });
  save.addEventListener('click', async () => {
    save.disabled = true;
    try {
      await artReady;
      render();
      const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/png'));
      if (!blob) throw new Error('PNG export was unavailable.');
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = 'tatortot-' + form.elements.expression.value + '.png';
      form.append(link);
      link.click();
      link.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1500);
      note.textContent = 'Official specimen portrait exported.';
      beep();
    } catch {
      note.textContent = 'Portrait export failed. Try downloading again.';
    } finally {
      save.disabled = false;
    }
  });
  render();
  artReady.then(render);
}
