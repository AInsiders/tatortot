const bodyImage = new Image();
bodyImage.src = import.meta.env.BASE_URL + 'tot-body.webp';
export const artReady = bodyImage.decode().catch(() => {});
const bodyCache = new Map();
artReady.then(() => bodyCache.clear());

function makeBody(crisp, gold) {
  const reference = document.createElement('canvas');
  reference.width = 440;
  reference.height = 528;
  const ctx = reference.getContext('2d');
  ctx.scale(2.2, 2.2);
  if (bodyImage.naturalWidth) {
    ctx.filter = gold ? 'brightness(1.32) saturate(1.38)' :
      'brightness(' + (1.2 - crisp * .0035) + ') saturate(' + (.68 + crisp * .005) + ') contrast(' + (.83 + crisp * .0032) + ')';
    ctx.drawImage(bodyImage, 18, 21, 164, 196);
    ctx.filter = 'none';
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
  }
  return reference;
}

function bodyFor(crisp, gold) {
  const key = gold ? 'gold' : Math.round(crisp / 2) * 2;
  if (!bodyCache.has(key)) {
    if (bodyCache.size >= 32) bodyCache.delete(bodyCache.keys().next().value);
    bodyCache.set(key, makeBody(Number(key), gold));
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
};

function drawFace(ctx, expression, blink, lookX, lookY) {
  const face = faces[expression] || faces.happy;
  const [defaultX, defaultY] = face.look || [0, 0];
  const y = 116;
  ellipse(ctx, 66, 134, 9, 4, '#e36966aa');
  ellipse(ctx, 136, 134, 9, 4, '#e36966aa');
  for (const [i, x] of [82, 119].entries()) {
    const tilt = (i === 0 ? -1 : 1) * face.brows[i];
    line(ctx, '#492322', 3.2, () => {
      ctx.moveTo(x - 6, y - 18 + tilt);
      ctx.quadraticCurveTo(x, y - 22, x + 6, y - 18 - tilt);
    });
    eye(ctx, x, y + (i === 0 ? 0 : 1), face.eyes[i], Math.max(blink, face.blink || 0),
      Math.max(-1, Math.min(1, lookX + defaultX)), Math.max(-1, Math.min(1, lookY + defaultY)), face.spiral);
  }
  const ink = '#391c25';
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
}

function drawAccessory(ctx, type, hue) {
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
    glass.addColorStop(.48, '#51328d');
    glass.addColorStop(1, '#100b23');
    ctx.fillStyle = glass;
    ctx.fill();
    ctx.strokeStyle = '#dbacff';
    ctx.lineWidth = 2.4;
    ctx.stroke();
    line(ctx, '#ef8ef4', 2.1, () => { ctx.moveTo(69, 115); ctx.lineTo(133, 112); });
  } else if (type === 'antenna') {
    line(ctx, '#4c2e39', 5, () => { ctx.moveTo(102, 35); ctx.lineTo(110, 11); });
    line(ctx, '#e4b3dc', 1.8, () => { ctx.moveTo(101, 32); ctx.lineTo(109, 12); });
    ctx.shadowBlur = 11;
    ctx.shadowColor = hue;
    ellipse(ctx, 111, 9, 6, 6, hue);
    ctx.shadowBlur = 0;
    ellipse(ctx, 110, 7, 2.3, 2.3, '#fff0fd');
  } else if (type === 'bow') {
    ctx.fillStyle = '#8c385d';
    ctx.strokeStyle = '#fb9bc6';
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
    ctx.fillStyle = '#e8a937';
    ctx.strokeStyle = '#ffe6a0';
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
    line(ctx, '#ffe4ad', 2.6, () => { ctx.ellipse(100, 13, 26, 6, -.08, 0, Math.PI * 2); });
  }
}

export function drawTot(ctx, x, y, width, tot, motion = {}) {
  const { angle = 0, blink = 0, lookX = 0, lookY = 0, surprise = false, gold = false, lean = 1 } = motion;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.scale(width / 200 * (tot.build || 1) * lean, width / 200);
  ctx.translate(-100, -120);
  ctx.drawImage(bodyFor(tot.crisp, gold), 0, 0, 200, 240);
  drawFace(ctx, surprise ? 'surprised' : tot.expression, blink, lookX, lookY);
  drawAccessory(ctx, gold ? 'crown' : tot.accessory, tot.hue || '#e094ff');
  ctx.restore();
}

export function blinkAt(now, index) {
  const period = 3100 + index * 427;
  const time = (now + index * 689) % period;
  return time < 190 ? Math.sin(time / 190 * Math.PI) : 0;
}
