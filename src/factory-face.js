import { variantAxes } from './variants.js';

const palettes = {
  eye: ['#34233f', '#2c6d83', '#62843d', '#a15328'],
  brow: ['#562837', '#6b361b', '#292031', '#98552a'],
  mouth: ['#49243c', '#833445', '#361a2a', '#85276c'],
};

export function featureVariant(part, variant) {
  if (!palettes[part]) return {};
  const [color, size, height, detail, angle] = variantAxes(variant);
  const values = {
    [part + 'Color']: palettes[part][color],
    [part + 'Size']: [100, 77, 115, 132][size],
    [part + 'Height']: [0, -7, 5, 10][height],
  };
  if (part === 'eye') {
    values.eyeSpacing = [100, 82, 119, 136][detail];
    values.eyeLook = [0, -58, 48, 94][angle];
  } else {
    values[part + 'Width'] = [100, 77, 118, 137][detail];
    values[part + 'Angle'] = [0, -13, 12, 23][angle];
  }
  return values;
}

const legacyFeatures = {
  happy: ['round', 'soft', 'grin'],
  dreamy: ['oval', 'soft', 'o'],
  paranoid: ['wide', 'angry', 'frown'],
  sleepy: ['half', 'straight', 'o'],
  existential: ['half', 'wave', 'flat'],
  chaos: ['wide', 'arched', 'yell'],
  psychedelic: ['spiral', 'wave', 'grin'],
  curious: ['switch', 'soft', 'smile'],
  surprised: ['wide', 'arched', 'o'],
  smug: ['switch', 'arched', 'smirk'],
  grumpy: ['half', 'angry', 'frown'],
};

export function migrateFace(recipe) {
  if (!recipe || recipe.eyeStyle || !legacyFeatures[recipe.expression]) return recipe;
  const [eyeStyle, browStyle, mouthStyle] = legacyFeatures[recipe.expression];
  const variant = Number.isInteger(recipe.expressionVariant) ? recipe.expressionVariant : 0;
  return {
    ...recipe,
    eyeStyle, browStyle, mouthStyle,
    ...featureVariant('eye', variant),
    ...featureVariant('brow', variant),
    ...featureVariant('mouth', variant),
    eyeVariant: variant, browVariant: variant, mouthVariant: variant,
  };
}

function fillOval(ctx, x, y, rx, ry, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
}

function stroke(ctx, color, weight, path) {
  ctx.beginPath();
  ctx.strokeStyle = color;
  ctx.lineWidth = weight;
  ctx.lineJoin = ctx.lineCap = 'round';
  path();
  ctx.stroke();
}

function eye(ctx, style, color, look, side) {
  const closed = style === 'close' || (style === 'wink' && side === 1);
  if (closed) {
    stroke(ctx, color, 3.2, () => {
      ctx.moveTo(-9, -1);
      ctx.quadraticCurveTo(look * 5, -9 + look * 2, 9, -1);
    });
    return;
  }
  const height = { oval: 15, half: 6, wide: 14, switch: side < 0 ? 8 : 11 }[style] || 11;
  const width = style === 'wide' ? 11 : style === 'oval' ? 8 : 10;
  fillOval(ctx, 0, 1.3, width + 1.3, height + 1.55, '#49222b');
  fillOval(ctx, 0, 0, width, height, '#fff4d6');
  if (style === 'spiral') {
    stroke(ctx, color, 1.8, () => {
      for (let i = 0; i < 30; i++) {
        const angle = i / 3.1;
        const r = i * .245;
        if (i === 0) ctx.moveTo(0, 0);
        else ctx.lineTo(Math.cos(angle) * r + look * 1.3, Math.sin(angle) * r);
      }
    });
    return;
  }
  const x = look * 3 + (style === 'switch' ? 2.7 : 0);
  if (style === 'sparkle') {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(x, -8);
    ctx.quadraticCurveTo(x + 2, -2, x + 7, 0);
    ctx.quadraticCurveTo(x + 2, 2, x, 8);
    ctx.quadraticCurveTo(x - 2, 2, x - 7, 0);
    ctx.quadraticCurveTo(x - 2, -2, x, -8);
    ctx.fill();
  } else {
    fillOval(ctx, x, .3, style === 'wide' ? 5.5 : 5, Math.min(7, height * .85), color);
    fillOval(ctx, x - 1.4, -Math.min(2.4, height * .4), 1.6, 1.55, '#fff8ea');
  }
}

function brow(ctx, style, color, side) {
  if (style === 'dots') {
    for (let i = -1; i <= 1; i++) fillOval(ctx, i * 4.7, i === 0 ? -2 : 0, 1.8, 1.65, color);
    return;
  }
  stroke(ctx, color, style === 'thick' ? 5.5 : 3.2, () => {
    if (style === 'angry') {
      ctx.moveTo(-7, side * 3.5);
      ctx.lineTo(7, side * -3.5);
    } else {
      ctx.moveTo(-7, 0);
      if (style === 'straight') ctx.lineTo(7, 0);
      else if (style === 'wave') ctx.bezierCurveTo(-3, -7, 3, 5, 7, -2);
      else ctx.quadraticCurveTo(0, style === 'arched' ? -10 : -5, 7, 0);
    }
  });
}

function mouth(ctx, style, color) {
  if (style === 'o' || style === 'yell') {
    const big = style === 'yell';
    fillOval(ctx, 0, 0, big ? 12 : 6.4, big ? 12.5 : 7.3, color);
    fillOval(ctx, .8, big ? 5 : 3.3, big ? 6.2 : 3.2, big ? 3.8 : 2.1, '#e98694');
    return;
  }
  if (style === 'grin' || style === 'tooth') {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(-15, -5);
    ctx.quadraticCurveTo(0, 1, 15, -6);
    ctx.bezierCurveTo(13, 17, -11, 17, -15, -5);
    ctx.fill();
    if (style === 'tooth') fillOval(ctx, .2, -1, 9.5, 2, '#fff5e7');
    else fillOval(ctx, 1, 7.5, 6.5, 2.7, '#ee8892');
    return;
  }
  stroke(ctx, color, 3.5, () => {
    ctx.moveTo(-10, style === 'smirk' ? 3 : 0);
    if (style === 'smile') ctx.quadraticCurveTo(0, 11, 10, 0);
    else if (style === 'frown') ctx.quadraticCurveTo(0, -10, 10, 0);
    else if (style === 'smirk') ctx.quadraticCurveTo(5, 7, 10, -4);
    else if (style === 'cat') {
      ctx.quadraticCurveTo(-4, 9, 0, 0);
      ctx.quadraticCurveTo(4, 9, 10, 0);
    } else ctx.quadraticCurveTo(0, -1, 10, 0);
  });
}

export function drawFactoryFace(ctx, recipe) {
  fillOval(ctx, 66, 134, 8, 3.5, '#e369667d');
  fillOval(ctx, 135, 134, 8, 3.5, '#e369667d');
  for (const side of [-1, 1]) {
    ctx.save();
    ctx.translate(101 + side * 18.5 * recipe.eyeSpacing / 100, 116 - recipe.eyeHeight);
    ctx.scale(recipe.eyeSize / 100, recipe.eyeSize / 100);
    eye(ctx, recipe.eyeStyle, recipe.eyeColor, recipe.eyeLook / 100, side);
    ctx.restore();

    if (recipe.browStyle === 'none') continue;
    ctx.save();
    ctx.translate(101 + side * 18.5, 97 - recipe.browHeight);
    ctx.rotate(recipe.browAngle * Math.PI / 180 * side);
    ctx.scale(recipe.browSize * recipe.browWidth / 10000, recipe.browSize / 100);
    brow(ctx, recipe.browStyle, recipe.browColor, side);
    ctx.restore();
  }
  if (recipe.mouthStyle === 'none') return;
  ctx.save();
  ctx.translate(102, 146 - recipe.mouthHeight);
  ctx.rotate(recipe.mouthAngle * Math.PI / 180);
  ctx.scale(recipe.mouthSize * recipe.mouthWidth / 10000, recipe.mouthSize / 100);
  mouth(ctx, recipe.mouthStyle, recipe.mouthColor);
  ctx.restore();
}
