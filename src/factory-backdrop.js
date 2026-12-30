import { variantAxes } from './variants.js';

export const factoryPalettes = {
  nebula: { tones: ['#925cea', '#6b7cf3', '#cc64df', '#b472f3'], edge: '#1c122d', accent: '#ddaaff' },
  crimson: { tones: ['#d15672', '#e9695e', '#a84282', '#e76f96'], edge: '#29131e', accent: '#ffb8b5' },
  amber: { tones: ['#deab62', '#e68d52', '#e7c65a', '#d9885c'], edge: '#2a1921', accent: '#ffd88e' },
  aqua: { tones: ['#5aaab2', '#5298d8', '#57b997', '#88accc'], edge: '#102431', accent: '#a7f2e6' },
  daylight: { tones: ['#f1d9c7', '#ced9ef', '#d5efdf', '#e7d2f0'], edge: '#2d2735', accent: '#f3dfd5' },
};

const useCompact = matchMedia('(max-width: 650px)').matches;
const textures = new Map();

function textureName(detailed) {
  return useCompact && !detailed ? 'factory-bay-mobile.webp' : 'factory-bay.webp';
}

export function factoryTextureUrl(detailed = false) {
  return new URL(import.meta.env.BASE_URL + textureName(detailed), document.baseURI).href;
}

export function loadFactoryBackdrop(detailed = false) {
  const name = textureName(detailed);
  if (!textures.has(name)) {
    const image = new Image();
    image.crossOrigin = 'anonymous';
    image.src = factoryTextureUrl(detailed);
    textures.set(name, { image, ready: image.decode().then(() => true, () => false) });
  }
  return textures.get(name).ready;
}

function drawFactoryStructure(ctx, size, edge) {
  const middle = size / 2;
  const wall = size * .51;
  const ceiling = ctx.createLinearGradient(0, 0, 0, wall);
  ceiling.addColorStop(0, '#131219');
  ceiling.addColorStop(1, '#393347');
  ctx.fillStyle = ceiling;
  ctx.fillRect(0, 0, size, wall);
  const floor = ctx.createLinearGradient(0, wall, 0, size);
  floor.addColorStop(0, '#353543');
  floor.addColorStop(.43, '#242132');
  floor.addColorStop(1, edge);
  ctx.fillStyle = floor;
  ctx.fillRect(0, wall, size, size - wall);
  ctx.lineWidth = 1.7;
  for (let i = -5; i <= 5; i++) {
    ctx.strokeStyle = '#8c89a048';
    ctx.beginPath();
    ctx.moveTo(middle + i * size * .016, wall);
    ctx.lineTo(middle + i * size * .20, size);
    ctx.stroke();
  }
  for (const side of [1, -1]) {
    ctx.save();
    ctx.translate(side < 0 ? size : 0, 0);
    ctx.scale(side, 1);
    ctx.fillStyle = '#07070ebf';
    ctx.fillRect(0, size * .055, size * .17, wall * .81);
    ctx.fillStyle = '#575566';
    ctx.fillRect(size * .16, size * .079, size * .018, wall * .78);
    ctx.fillStyle = '#a2a1b0';
    ctx.fillRect(size * .093, size * .20, size * .012, size * .18);
    ctx.fillStyle = '#6b6875';
    ctx.beginPath();
    ctx.moveTo(0, size * .55);
    ctx.lineTo(size * .333, wall - 12);
    ctx.lineTo(size * .374, wall + 29);
    ctx.lineTo(size * .20, size * .67);
    ctx.lineTo(0, size * .64);
    ctx.closePath();
    ctx.fill();
    for (let i = 0; i < 13; i++) {
      const x = i * size * .025;
      ctx.strokeStyle = '#202330';
      ctx.lineWidth = 6 - i * .19;
      ctx.beginPath();
      ctx.moveTo(x, size * (.55 - i * .004));
      ctx.lineTo(x + size * .045, size * (.633 - i * .007));
      ctx.stroke();
    }
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.strokeStyle = '#a6a2aa';
    ctx.lineWidth = size * .023;
    ctx.beginPath();
    ctx.moveTo(size * .19, size * .557);
    ctx.lineTo(size * .21, size * .36);
    ctx.lineTo(size * .30, size * .31);
    ctx.lineTo(size * .35, size * .43);
    ctx.stroke();
    ctx.strokeStyle = '#ffb45c7f';
    ctx.lineWidth = size * .006;
    ctx.stroke();
    ctx.restore();
  }
  ctx.fillStyle = '#20212e';
  ctx.beginPath();
  ctx.ellipse(middle, size * .759, size * .37, size * .091, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#8b859c';
  ctx.lineWidth = 2;
  ctx.stroke();
}

export function drawFactoryBackdrop(ctx, size, family, variant, detailed) {
  const { tones, edge, accent } = factoryPalettes[family];
  const [tone, offset, orbit, runway, shimmer] = variantAxes(variant);
  const sharp = textures.get(textureName(detailed))?.image;
  const preview = textures.get(textureName(false))?.image;
  const scene = sharp?.naturalWidth ? sharp : preview;
  const middle = size * .5;
  const floorY = size * .759;

  ctx.save();
  if (scene?.naturalWidth) {
    ctx.drawImage(scene, 0, 0, size, size);
  } else {
    drawFactoryStructure(ctx, size, edge);
  }

  const x = size * [.48, .30, .70, .51][offset];
  const y = size * [.35, .30, .31, .21][offset];
  const ambient = ctx.createRadialGradient(x, y, 8, x, y, size * .67);
  ambient.addColorStop(0, tones[tone]);
  ambient.addColorStop(.64, tones[tone] + '78');
  ambient.addColorStop(1, tones[tone] + '00');
  ctx.globalCompositeOperation = 'soft-light';
  ctx.globalAlpha = family === 'daylight' ? .68 : .91;
  ctx.fillStyle = ambient;
  ctx.fillRect(0, 0, size, size);
  ctx.globalCompositeOperation = 'source-over';
  ctx.globalAlpha = 1;
  const fill = ctx.createRadialGradient(x, y, 0, x, y, size * .59);
  fill.addColorStop(0, tones[tone] + (family === 'daylight' ? '44' : '29'));
  fill.addColorStop(1, tones[tone] + '00');
  ctx.fillStyle = fill;
  ctx.fillRect(0, 0, size, size);

  const stage = ctx.createRadialGradient(middle, floorY, size * .035, middle, floorY, size * .35);
  stage.addColorStop(0, tones[tone] + '52');
  stage.addColorStop(1, tones[tone] + '00');
  ctx.save();
  ctx.translate(0, floorY);
  ctx.scale(1, .26);
  ctx.translate(0, -floorY);
  ctx.fillStyle = stage;
  ctx.fillRect(0, floorY - size * .35, size, size * .70);
  ctx.restore();

  ctx.strokeStyle = accent;
  ctx.globalAlpha = .29 + shimmer * .10;
  ctx.lineWidth = 1.35 + shimmer * .33;
  ctx.beginPath();
  ctx.ellipse(middle, floorY, size * [.308, .280, .33, .352][orbit], size * [.073, .080, .075, .064][orbit], 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.globalAlpha = .23 + shimmer * .07;
  ctx.setLineDash([5 + runway * 4, 7 + runway * 3]);
  ctx.beginPath();
  ctx.ellipse(middle, floorY, size * [.279, .254, .294, .322][orbit], size * [.061, .065, .056, .055][orbit], 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);

  ctx.globalAlpha = .37 + shimmer * .09;
  ctx.fillStyle = accent;
  for (const direction of [-1, 1]) {
    for (let i = 0; i < 4 + runway; i++) {
      const dx = size * (.23 + i * .025);
      const dy = size * (.018 + i * .009);
      ctx.fillRect(middle + direction * dx - 2, floorY + dy, 4 + shimmer, 1.7);
    }
  }
  ctx.globalAlpha = 1;
  const shadow = ctx.createRadialGradient(middle, 0, 1, middle, 0, size * .23);
  shadow.addColorStop(0, '#0b0616aa');
  shadow.addColorStop(.72, '#0b061630');
  shadow.addColorStop(1, '#0b061600');
  ctx.translate(0, size * .777);
  ctx.scale(1, .21);
  ctx.fillStyle = shadow;
  ctx.fillRect(0, -size * .23, size, size * .46);
  ctx.restore();
}
