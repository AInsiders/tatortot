const pageSize = 12;

export function initStyleLibrary({ form, settings, ready, readRecipe, paintPreview, applyStyle }) {
  const dialog = document.querySelector('#style-library');
  const heading = dialog.querySelector('h2');
  const family = dialog.querySelector('#library-family');
  const familyField = dialog.querySelector('[data-library-family-field]');
  const grid = dialog.querySelector('.library-grid');
  const count = dialog.querySelector('.library-count');
  const previous = dialog.querySelector('[data-library-prev]');
  const next = dialog.querySelector('[data-library-next]');
  const jump = dialog.querySelector('.library-jump');
  const number = jump.querySelector('input');
  let category;
  let page = 0;
  let trigger;
  let baseRecipe;
  let handles = 0;
  let revision = 0;

  function range() {
    if (!category.variants || (category.control && !family.value)) return 0;
    if (category.key === 'accessory' && family.value === 'none') return 1;
    return category.variants;
  }

  function selectPreview(value, variant) {
    applyStyle(category.key, value, variant);
    dialog.close();
  }

  function drawPage() {
    cancelAnimationFrame(handles);
    const current = ++revision;
    const available = range();
    const paged = available > pageSize;
    const start = page * pageSize;
    const end = Math.min(start + pageSize, available);
    grid.replaceChildren();
    previous.hidden = next.hidden = !paged;
    previous.disabled = page === 0;
    next.disabled = end >= available;
    jump.hidden = !paged;
    familyField.hidden = !category.control || !category.variants;
    if (available) number.value = String(start + 1);
    const options = category.control ? [...category.control.options] : [];
    const previews = available
      ? Array.from({ length: end - start }, (_, i) => ({
        name: family.value === 'none' ? 'Bare tot' : 'Variant ' + (start + i + 1),
        value: family.value,
        variant: start + i,
      }))
      : options.map((option) => ({ name: option.text, value: option.value, variant: category.variants ? 0 : undefined }));
    const familyChoices = !available && category.variants
      ? options.filter((option) => category.key !== 'accessory' || option.value !== 'none').length * category.variants
      : 0;
    count.textContent = paged
      ? (start + 1) + '–' + end + ' of ' + available.toLocaleString()
      : familyChoices ? familyChoices.toLocaleString() + ' variants'
      : previews.length + (previews.length === 1 ? ' style' : ' styles');
    const jobs = previews.map(({ name, value, variant }) => {
      const button = document.createElement('button');
      button.className = 'style-card';
      button.type = 'button';
      const active = category.control ? baseRecipe[category.key] === value : true;
      button.setAttribute('aria-pressed', String(active && (variant === undefined || baseRecipe[category.variantKey] === variant || value === 'none')));
      const canvas = document.createElement('canvas');
      canvas.width = canvas.height = 128;
      canvas.setAttribute('aria-hidden', 'true');
      const label = document.createElement('span');
      label.textContent = name;
      button.append(canvas, label);
      button.addEventListener('click', () => selectPreview(value, variant));
      grid.append(button);
      const sample = { ...baseRecipe };
      if (category.control) sample[category.key] = value;
      if (variant !== undefined) sample[category.variantKey] = variant;
      if (category.key === 'expression') sample.accessory = 'none';
      if (category.key !== 'format') sample.format = 'square';
      return { canvas, sample };
    });
    function paintBatch() {
      if (!dialog.open || current !== revision) return;
      for (const { canvas, sample } of jobs.splice(0, 4)) paintPreview(canvas, sample);
      if (jobs.length) handles = requestAnimationFrame(paintBatch);
    }
    ready.then(() => {
      if (dialog.open && current === revision) handles = requestAnimationFrame(paintBatch);
    });
  }

  for (const button of form.querySelectorAll('[data-browse]')) {
    button.setAttribute('aria-haspopup', 'dialog');
    button.addEventListener('click', () => {
      trigger = button;
      category = settings[button.dataset.browse];
      baseRecipe = readRecipe();
      family.replaceChildren();
      if (category.control && category.variants) {
        family.append(new Option('All styles', ''));
        for (const option of category.control.options) family.append(new Option(option.text, option.value));
      }
      const current = baseRecipe[category.variantKey] ?? 0;
      page = category.control ? 0 : Math.floor(current / pageSize);
      heading.textContent = category.title;
      dialog.showModal();
      drawPage();
    });
  }
  family.addEventListener('change', () => { page = 0; drawPage(); });
  previous.addEventListener('click', () => { page--; drawPage(); });
  next.addEventListener('click', () => { page++; drawPage(); });
  jump.addEventListener('submit', (event) => {
    event.preventDefault();
    const requested = Math.max(1, Math.min(range(), Math.round(Number(number.value))));
    page = Math.floor((requested - 1) / pageSize);
    drawPage();
    number.value = requested;
    grid.children[(requested - 1) % pageSize]?.focus();
  });
  dialog.querySelector('[data-library-close]').addEventListener('click', () => dialog.close());
  dialog.addEventListener('close', () => {
    cancelAnimationFrame(handles);
    trigger?.focus({ preventScroll: true });
  });
}
