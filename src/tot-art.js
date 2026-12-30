import { variantAxes, variantCount } from './variants.js';
import { drawFactoryFace } from './factory-face.js';

const compactArtwork = matchMedia('(max-width: 650px)').matches;
const bodyImage = new Image();
bodyImage.crossOrigin = 'anonymous';
bodyImage.src = import.meta.env.BASE_URL + (compactArtwork ? 'tot-body-mobile.webp' : 'tot-body.webp');
let decoded = false;
export const artReady = bodyImage.decode().catch(() => {}).then(() => { decoded = true; });
const bodyCache = new Map();
let detailedBody;
let detailedReady;

export function loadDetailedArt() {
  if (!compactArtwork) return artReady;
  if (!detailedReady) {
    detailedBody = new Image();
    detailedBody.crossOrigin = 'anonymous';
    detailedBody.src = import.meta.env.BASE_URL + 'tot-body.webp';
    detailedReady = detailedBody.decode().catch(() => {});
  }
  return detailedReady;
}

function makeBody(crisp, gold, source, crispVariant, scale) {
  const reference = document.createElement('canvas');
  reference.width = Math.round(200 * scale);
  reference.height = Math.round(240 * scale);
  const ctx = reference.getContext('2d');
  ctx.scale(scale, scale);
  if (source.naturalWidth) {
    const brightness = gold ? 1.32 : 1.2 - crisp * .0035;
    const saturation = gold ? 1.38 : .68 + crisp * .005;
    const contrast = gold ? 1 : .83 + crisp * .0032;
    const nativeFilter = typeof ctx.filter === 'string';
    if (nativeFilter) ctx.filter = 'brightness(' + brightness + ') saturate(' + saturation + ') contrast(' + contrast + ')';
    ctx.drawImage(source, 18, 21, 164, 196);
    if (nativeFilter) {
      ctx.filter = 'none';
    } else {
      const pixels = ctx.getImageData(0, 0, reference.width, reference.height);
      const data = pixels.data;
      const gain = brightness * contrast;
      const offset = 127.5 * (1 - contrast);
      for (let i = 0; i < data.length; i += 4) {
        if (!data[i + 3]) continue;
        const luminance = data[i] * .2126 + data[i + 1] * .7152 + data[i + 2] * .0722;
        const mix = luminance * (1 - saturation) * gain + offset;
        data[i] = data[i] * saturation * gain + mix;
        data[i + 1] = data[i + 1] * saturation * gain + mix;
        data[i + 2] = data[i + 2] * saturation * gain + mix;
      }
      ctx.putImageData(pixels, 0, 0);
    }
  } else {
    const shade = ctx.createLinearGradient(18, 50, 178, 190);
    shade.addColorStop(0, '#ffd789');
    shade.addColorStop(.46, '#d2822e');
    shade.addColorStop(1, '#713019');
    ctx.beginPath();
    ctx.roundRect(18, 21, 164, 196, [47, 43, 44, 41]);
    ctx.fillStyle = shade;
    ctx.fill();
    ctx.clip();
    ctx.save();
    let state = 73;
    const rand = () => ((state = (Math.imul(state, 1664525) + 1013904223) >>> 0) / 4294967296);
    for (let i = 0; i < 355; i++) {
      const x = 15 + rand() * 170;
      const y = 18 + rand() * 200;
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate((rand() - .5) * 2.5);
      ctx.fillStyle = ['#e9a047', '#f8b967', '#6b351b', '#b75923', '#cf7a2e'][i % 5];
      ctx.globalAlpha = .32 + rand() * .48;
      ctx.beginPath();
      ctx.roundRect(0, 0, 4 + rand() * 15, 2 + rand() * 6, 3);
      ctx.fill();
      ctx.restore();
    }
    ctx.restore();
  }
  if (crispVariant !== undefined) {
    const intensity = crispVariant / (variantCount - 1);
    const pattern = variantAxes(crispVariant);
    ctx.globalCompositeOperation = 'source-atop';
    // Small groups of shreds toast at different rates as the crunch setting changes.
    for (let zone = 0; zone < pattern.length; zone++) {
      const stage = pattern[zone];
      const x = [54, 104, 143, 70, 133][zone];
      const y = [72, 48, 92, 166, 177][zone];
      ctx.globalAlpha = .08 + intensity * .11;
      for (let fleck = 0; fleck < 12 + stage * 4; fleck++) {
        const angle = fleck * 2.39996 + stage * .37;
        const radius = 4 + (fleck % 10) * 2.15;
        ctx.fillStyle = (fleck + stage) % 3 === 0 ? '#71270d' : '#ffe7a3';
        ctx.beginPath();
        ctx.ellipse(x + Math.cos(angle) * radius, y + Math.sin(angle) * radius, 1.5 + stage * .5, .6 + intensity, angle * .38, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }
  return reference;
}

function bodyFor(crisp, gold, detailed, crispVariant, width) {
  const source = detailed && detailedBody?.naturalWidth ? detailedBody : bodyImage;
  const stage = crispVariant === undefined ? Math.round(crisp / 2) * 2 : crisp;
  const scale = detailed ? 3.6 : width <= 200 ? 1 : 2.2;
  const key = scale + '-' + (gold ? 'gold' : crispVariant === undefined ? stage : 'factory-' + crispVariant);
  if (!bodyCache.has(key)) {
    if (bodyCache.size >= 18) bodyCache.delete(bodyCache.keys().next().value);
    bodyCache.set(key, makeBody(stage, gold, source, crispVariant, scale));
  }
  return bodyCache.get(key);
}

function ellipse(ctx, x, y, rx, ry, fill) {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  ctx.fillStyle = fill;
  ctx.fill();
}

function line(ctx, color, width, draw) {
  ctx.beginPath();
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  draw();
  ctx.stroke();
}

function eye(ctx, x, y, size, blink, lookX, lookY, spiral) {
  const height = size * (1 - .94 * blink);
  ellipse(ctx, x, y + 1.8, size * .90, height + 1.5, '#3b1e23');
  ellipse(ctx, x, y, size * .79, height, '#fff5dd');
  if (blink > .65) return;
  if (spiral) {
    line(ctx, '#861970', 2.3, () => {
      for (let i = 0; i <= 32; i++) {
        const a = i / 3.7;
        const r = i / 32 * size * .58;
        const px = x + Math.cos(a) * r;
        const py = y + Math.sin(a) * r;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
    });
    return;
  }
  const px = x + lookX * size * .27;
  const py = y + lookY * size * .26;
  ellipse(ctx, px, py, size * .47, Math.min(height * .85, size * .63), '#271626');
  ellipse(ctx, px - size * .13, py - size * .20, size * .14, size * .15, '#fff7e6');
}

const faces = {
  dreamy: { eyes: [12, 11], brows: [-2, 3], mouth: 'o', look: [-.25, -.34] },
  psychedelic: { eyes: [13, 13], brows: [-2, -2], mouth: 'grin', spiral: true },
  happy: { eyes: [11, 11], brows: [0, 0], mouth: 'grin' },
  paranoid: { eyes: [10, 15], brows: [2, -3], mouth: 'grimace', look: [.55, 0] },
  sleepy: { eyes: [11, 11], brows: [1, 1], mouth: 'o', blink: .88 },
  chaos: { eyes: [15, 11], brows: [-4, -2], mouth: 'yell', look: [.2, -.3] },
  curious: { eyes: [10, 13], brows: [2, -2], mouth: 'smile', look: [.35, 0] },
  existential: { eyes: [10, 10], brows: [3, 3], mouth: 'flat', look: [-.20, .3], blink: .37 },
  surprised: { eyes: [14, 14], brows: [-3, -3], mouth: 'yell' },
  smug: { eyes: [12, 10], brows: [-1, 3], mouth: 'smile', blink: .28, look: [.48, -.15] },
  grumpy: { eyes: [12, 12], brows: [5, -5], mouth: 'grimace', blink: .32 },
};

function drawFace(ctx, expression, blink, lookX, lookY, variant) {
  const face = faces[expression] || faces.happy;
  const [defaultX, defaultY] = face.look || [0, 0];
  const [spacing, size, arch, offset, mouth] = variantAxes(variant);
  const y = 116 + [0, -3, 3, 6][offset];
  const spread = [18.5, 15.5, 21.5, 24][spacing];
  ellipse(ctx, 66, 134, 9, 4, '#e36966aa');
  ellipse(ctx, 136, 134, 9, 4, '#e36966aa');
  for (const [i, x] of [100.5 - spread, 100.5 + spread].entries()) {
    const tilt = (i === 0 ? -1 : 1) * face.brows[i];
    const browShift = [0, -4, 3.5, 6][arch];
    line(ctx, '#492322', 3.2, () => {
      ctx.moveTo(x - 6, y - 18 + tilt - browShift);
      ctx.quadraticCurveTo(x, y - 22 - browShift * 1.5, x + 6, y - 18 - tilt - browShift);
    });
    eye(ctx, x, y + (i === 0 ? 0 : 1), face.eyes[i] * [1, .83, 1.15, 1.28][size], Math.max(blink, face.blink || 0),
      Math.max(-1, Math.min(1, lookX + defaultX)), Math.max(-1, Math.min(1, lookY + defaultY)), face.spiral);
  }
  const ink = '#391c25';
  ctx.save();
  ctx.translate(102 + [0, -1.3, 1.6, 3][spacing], 146 + (y - 116) * .7 + arch * 1.2);
  ctx.rotate([0, -.065, .07, .15][size]);
  ctx.scale([1, .80, 1.16, 1.34][mouth], [1, 1.22, .82, 1.35][mouth]);
  ctx.translate(-102, -146);
  if (face.mouth === 'o' || face.mouth === 'yell') {
    const shout = face.mouth === 'yell';
    ellipse(ctx, 102, 146, shout ? 12 : 6.5, shout ? 13 : 8, ink);
    ellipse(ctx, 102, shout ? 152 : 149, shout ? 6 : 3, shout ? 4 : 2.4, '#e77b88');
  } else if (face.mouth === 'grin') {
    ctx.beginPath();
    ctx.moveTo(87, 140);
    ctx.quadraticCurveTo(102, 146, 117, 138);
    ctx.bezierCurveTo(114, 164, 92, 166, 87, 140);
    ctx.fillStyle = ink;
    ctx.fill();
    ellipse(ctx, 102, 151.5, 7, 3, '#f48c91');
  } else {
    line(ctx, ink, 3.8, () => {
      ctx.moveTo(93, 146);
      if (face.mouth === 'grimace') ctx.quadraticCurveTo(102, 137, 111, 147);
      else if (face.mouth === 'flat') ctx.quadraticCurveTo(101, 145, 110, 147);
      else ctx.quadraticCurveTo(104, 153, 112, 141);
    });
  }
  ctx.restore();
}

const accessoryCenters = {
  visor: [101, 116], antenna: [106, 22], bow: [101, 183], crown: [101, 22], halo: [101, 15],
  cap: [99, 38], headphones: [100, 65], beanie: [101, 38], goggles: [100, 114],
  scarf: [100, 170], badge: [139, 159], flower: [148, 51], chef: [100, 32],
};
const accessoryTrim = {
  visor: [121, 119], antenna: [111, 8], bow: [108, 184], crown: [111, 29], halo: [113, 9],
  cap: [114, 51], headphones: [144, 64], beanie: [110, 42], goggles: [128, 112],
  scarf: [126, 173], badge: [135, 157], flower: [147, 49], chef: [112, 36],
};

function lightAccent(hex) {
  const rgb = Number.parseInt(hex.slice(1), 16);
  return 'rgb(' + [16, 8, 0].map((shift) => Math.round(((rgb >> shift) & 255) * .65 + 255 * .35)).join(',') + ')';
}

function drawAccessory(ctx, type, hue, variant, customColor, sizePercent = 100) {
  const center = accessoryCenters[type];
  if (!center) return;
  const [palette, size, rotation, offset, trim] = variantAxes(variant);
  const accent = customColor ? lightAccent(customColor) : [null, '#ffd890', '#8ff4dc', '#ff9acf'][palette];
  ctx.save();
  const [x, y] = center;
  ctx.translate(x + [0, -5, 4, 8][offset], y + [0, 1, -3, 5][offset]);
  ctx.rotate([0, -.17, .12, .25][rotation]);
  const scale = [1, .87, 1.12, 1.24][size] * sizePercent / 100;
  ctx.scale(scale, scale);
  ctx.translate(-x, -y);
  if (type === 'visor') {
    ctx.beginPath();
    ctx.moveTo(62, 103);
    ctx.quadraticCurveTo(101, 96, 140, 103);
    ctx.lineTo(136, 124);
    ctx.quadraticCurveTo(128, 136, 112, 129);
    ctx.lineTo(102, 122);
    ctx.lineTo(92, 129);
    ctx.quadraticCurveTo(73, 136, 66, 123);
    ctx.closePath();
    const glass = ctx.createLinearGradient(70, 101, 130, 137);
    glass.addColorStop(0, '#241849');
    glass.addColorStop(.48, customColor || ['#51328d', '#845425', '#235f60', '#70396e'][palette]);
    glass.addColorStop(1, '#100b23');
    ctx.fillStyle = glass;
    ctx.fill();
    ctx.strokeStyle = accent || '#dbacff';
    ctx.lineWidth = 2.4;
    ctx.stroke();
    line(ctx, accent || '#ef8ef4', 2.1, () => { ctx.moveTo(69, 115); ctx.lineTo(133, 112); });
  } else if (type === 'antenna') {
    line(ctx, '#4c2e39', 5, () => { ctx.moveTo(102, 35); ctx.lineTo(110, 11); });
    line(ctx, '#e4b3dc', 1.8, () => { ctx.moveTo(101, 32); ctx.lineTo(109, 12); });
    ctx.shadowBlur = 11;
    ctx.shadowColor = accent || hue;
    ellipse(ctx, 111, 9, 6, 6, customColor || accent || hue);
    ctx.shadowBlur = 0;
    ellipse(ctx, 110, 7, 2.3, 2.3, '#fff0fd');
  } else if (type === 'bow') {
    ctx.fillStyle = customColor || '#8c385d';
    ctx.strokeStyle = accent || '#fb9bc6';
    ctx.lineWidth = 1.7;
    ctx.beginPath();
    ctx.moveTo(101, 182);
    ctx.lineTo(82, 174);
    ctx.lineTo(83, 193);
    ctx.lineTo(101, 186);
    ctx.lineTo(119, 193);
    ctx.lineTo(119, 174);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ellipse(ctx, 101, 183, 5, 5, '#e987b1');
  } else if (type === 'crown') {
    ctx.fillStyle = customColor || '#e8a937';
    ctx.strokeStyle = accent || '#ffe6a0';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(75, 33);
    ctx.lineTo(71, 10);
    ctx.lineTo(88, 21);
    ctx.lineTo(100, 6);
    ctx.lineTo(112, 21);
    ctx.lineTo(130, 10);
    ctx.lineTo(125, 33);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ellipse(ctx, 100, 26, 4, 4, '#9d4388');
  } else if (type === 'halo') {
    line(ctx, customColor || accent || '#ffe4ad', 2.6, () => { ctx.ellipse(100, 13, 26, 6, -.08, 0, Math.PI * 2); });
  } else if (type === 'cap') {
    ctx.fillStyle = customColor || ['#482c69', '#693144', '#20514e', '#633554'][palette];
    ctx.strokeStyle = accent || '#d0a5ed';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(53, 54);
    ctx.bezierCurveTo(54, 8, 145, 7, 147, 51);
    ctx.quadraticCurveTo(153, 57, 173, 63);
    ctx.quadraticCurveTo(143, 76, 114, 63);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ellipse(ctx, 102, 39, 6, 4, accent || '#d0a5ed');
  } else if (type === 'headphones') {
    line(ctx, accent || '#cda1f7', 7, () => {
      ctx.moveTo(43, 99);
      ctx.bezierCurveTo(33, 19, 166, 19, 157, 99);
    });
    for (const x of [40, 160]) {
      ellipse(ctx, x, 100, 12, 21, '#27192f');
      ellipse(ctx, x, 100, 6, 14, customColor || accent || '#cda1f7');
    }
  } else if (type === 'beanie') {
    const yarn = customColor || ['#7b3bb5', '#8d561f', '#247369', '#a53a6a'][palette];
    ellipse(ctx, 101, 12, 10, 10, accent || '#dd9cff');
    ctx.fillStyle = yarn;
    ctx.beginPath();
    ctx.moveTo(49, 52);
    ctx.quadraticCurveTo(50, 15, 101, 18);
    ctx.quadraticCurveTo(147, 18, 150, 51);
    ctx.closePath();
    ctx.fill();
    line(ctx, accent || '#e1adff', 12, () => { ctx.moveTo(51, 49); ctx.quadraticCurveTo(102, 56, 148, 49); });
  } else if (type === 'goggles') {
    const rim = customColor || accent || '#a6d0ff';
    line(ctx, '#2b1d39', 8, () => { ctx.moveTo(43, 115); ctx.lineTo(157, 115); });
    for (const x of [80, 122]) {
      ellipse(ctx, x, 115, 20, 16, rim);
      ellipse(ctx, x, 115, 16, 12, '#26374b');
      line(ctx, '#e4f4f8', 1.4, () => { ctx.moveTo(x - 9, 115); ctx.lineTo(x + 5, 109); });
    }
  } else if (type === 'scarf') {
    const knit = customColor || ['#833256', '#8c4c2b', '#327969', '#bd4e76'][palette];
    line(ctx, knit, 18, () => { ctx.moveTo(43, 167); ctx.quadraticCurveTo(96, 188, 154, 167); });
    line(ctx, knit, 13, () => { ctx.moveTo(130, 178); ctx.lineTo(144, 207); });
    line(ctx, accent || '#ffc5d8', 3, () => { ctx.moveTo(136, 198); ctx.lineTo(149, 194); });
  } else if (type === 'badge') {
    ellipse(ctx, 139, 160, 15, 15, '#5d314c');
    ellipse(ctx, 139, 160, 11, 11, customColor || accent || '#ffd09a');
    line(ctx, '#4e2948', 2, () => { ctx.moveTo(134, 160); ctx.lineTo(138, 164); ctx.lineTo(145, 155); });
  } else if (type === 'flower') {
    line(ctx, '#4d682c', 3, () => { ctx.moveTo(142, 70); ctx.quadraticCurveTo(155, 61, 148, 51); });
    for (let i = 0; i < 5; i++) {
      const angle = i * Math.PI * .4;
      ellipse(ctx, 148 + Math.cos(angle) * 9, 49 + Math.sin(angle) * 9, 6, 6, customColor || accent || '#ffd1eb');
    }
    ellipse(ctx, 148, 49, 5, 5, '#de9b47');
  } else if (type === 'chef') {
    const cotton = customColor || ['#fff2d9', '#ffdda8', '#d6f1e6', '#ffe6f2'][palette];
    for (const [x, y, r] of [[70, 24, 17], [101, 15, 24], [131, 24, 19]]) ellipse(ctx, x, y, r, r, cotton);
    ctx.fillStyle = cotton;
    ctx.fillRect(64, 24, 73, 23);
    line(ctx, accent || '#bf9a9a', 4, () => { ctx.moveTo(64, 44); ctx.lineTo(136, 44); });
  }
  if (trim) {
    const [rimX, rimY] = accessoryTrim[type];
    for (let i = 0; i < trim; i++) {
      const color = type === 'chef' ? '#6b4259' : '#fff4d9';
      ellipse(ctx, rimX + i * 4.4, rimY - i * 1.6, 1.4, 1.4, color);
    }
  }
  ctx.restore();
}

const seasonings = {
  salt: ['#fff1cc', 24, 1.25],
  paprika: ['#a52c21', 38, 1.5],
  herb: ['#4c642c', 27, 1.7],
  pepper: ['#3e2028', 32, .9],
};

function drawSeasoning(ctx, type) {
  if (!seasonings[type]) return;
  const [color, count, scale] = seasonings[type];
  for (let i = 0; i < count; i++) {
    const angle = i * 2.39996;
    const radius = Math.sqrt((i + 1) / count);
    const x = 101 + Math.cos(angle) * radius * 64;
    const y = 123 + Math.sin(angle) * radius * 81;
    ellipse(ctx, x, y, scale * (1 + (i % 4) / 4), scale * .56, color);
  }
}

export function drawTot(ctx, x, y, width, tot, motion = {}) {
  // All surfaces repaint on decode. Reserve the procedural crust for a failed
  // request instead of rendering a temporary texture for every initial actor.
  if (!decoded) return;
  const { angle = 0, blink = 0, lookX = 0, lookY = 0, surprise = false, gold = false, lean = 1, detailed = false } = motion;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.scale(width / 200 * (tot.build || 1) * lean, width / 200 * (tot.heightScale || 1));
  ctx.translate(-100, -120);
  ctx.drawImage(bodyFor(tot.crisp, gold, detailed, tot.crispVariant, width), 0, 0, 200, 240);
  drawSeasoning(ctx, tot.seasoning);
  if (tot.eyeStyle) drawFactoryFace(ctx, tot);
  else drawFace(ctx, surprise ? 'surprised' : tot.expression, blink, lookX, lookY, tot.expressionVariant);
  drawAccessory(ctx, gold ? 'crown' : tot.accessory, tot.hue || '#e094ff', tot.accessoryVariant,
    tot.accessoryCustomColor ? tot.accessoryColor : null, tot.accessorySize);
  ctx.restore();
}

export function blinkAt(now, index) {
  const period = 3100 + index * 427;
  const time = (now + index * 689) % period;
  return time < 190 ? Math.sin(time / 190 * Math.PI) : 0;
}
