// Roadside scenery drawn as flat vector shapes at projected scale:
// palms and a lighthouse on the coast, pines in the pass, lamps and
// dock buildings at the harbour, plus billboards, grandstands and the
// start gantry that frames the finish line.

function poly(ctx, points, fill) {
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.moveTo(points[0][0], points[0][1]);
  for (let i = 1; i < points.length; i++) ctx.lineTo(points[i][0], points[i][1]);
  ctx.closePath();
  ctx.fill();
}

function drawPine(ctx, x, y, s) {
  ctx.fillStyle = '#5b3a24';
  ctx.fillRect(x - s * 0.03, y - s * 0.22, s * 0.06, s * 0.22);
  const greens = ['#1e5c3a', '#256e46', '#2d8152'];
  for (let i = 0; i < 3; i++) {
    const w = s * (0.52 - i * 0.13);
    const top = y - s * (0.55 + i * 0.30);
    poly(ctx, [[x - w / 2, top + s * 0.42], [x + w / 2, top + s * 0.42], [x, top]], greens[i]);
  }
}

function drawPalm(ctx, x, y, s) {
  ctx.strokeStyle = '#7a5230';
  ctx.lineWidth = Math.max(1, s * 0.045);
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.quadraticCurveTo(x + s * 0.10, y - s * 0.55, x + s * 0.24, y - s * 0.92);
  ctx.stroke();
  const topX = x + s * 0.24, topY = y - s * 0.92;
  ctx.strokeStyle = '#2f9e63';
  ctx.lineWidth = Math.max(1, s * 0.035);
  for (let i = 0; i < 7; i++) {
    const a = Math.PI * (0.05 + i * 0.15);
    ctx.beginPath();
    ctx.moveTo(topX, topY);
    ctx.quadraticCurveTo(
      topX + Math.cos(a) * s * 0.34, topY - Math.sin(a) * s * 0.30,
      topX + Math.cos(a) * s * 0.52, topY - Math.sin(a) * s * 0.12 + s * 0.16);
    ctx.stroke();
  }
}

function drawRock(ctx, x, y, s) {
  poly(ctx, [
    [x - s * 0.34, y], [x - s * 0.20, y - s * 0.30], [x + s * 0.02, y - s * 0.42],
    [x + s * 0.30, y - s * 0.22], [x + s * 0.38, y],
  ], '#6b7280');
  poly(ctx, [
    [x - s * 0.20, y - s * 0.30], [x + s * 0.02, y - s * 0.42],
    [x + s * 0.10, y - s * 0.12], [x - s * 0.08, y - s * 0.10],
  ], '#9aa3b2');
}

function drawSign(ctx, x, y, s, dir = 1) {
  ctx.fillStyle = '#4b5563';
  ctx.fillRect(x - s * 0.02, y - s * 0.62, s * 0.04, s * 0.62);
  poly(ctx, [
    [x - dir * s * 0.30, y - s * 0.62], [x + dir * s * 0.16, y - s * 0.62],
    [x + dir * s * 0.34, y - s * 0.50], [x + dir * s * 0.16, y - s * 0.38],
    [x - dir * s * 0.30, y - s * 0.38],
  ], '#f59e0b');
  ctx.fillStyle = '#111827';
  ctx.font = `900 ${Math.round(s * 0.20)}px system-ui, sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(dir > 0 ? '>' : '<', x - dir * s * 0.04, y - s * 0.49);
}

function drawLamp(ctx, x, y, s, night) {
  ctx.strokeStyle = '#374151';
  ctx.lineWidth = Math.max(1, s * 0.035);
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(x, y - s * 1.05);
  ctx.lineTo(x + s * 0.28, y - s * 1.12);
  ctx.stroke();
  ctx.fillStyle = night ? '#fde68a' : '#d1d5db';
  if (night) { ctx.shadowColor = '#fbbf24'; ctx.shadowBlur = s * 0.22; }
  ctx.beginPath();
  ctx.arc(x + s * 0.30, y - s * 1.10, s * 0.07, 0, Math.PI * 2);
  ctx.fill();
  ctx.shadowBlur = 0;
}

function drawBuilding(ctx, x, y, s) {
  const w = s * 0.85, h = s * 1.5;
  ctx.fillStyle = '#16233f';
  ctx.fillRect(x - w / 2, y - h, w, h);
  ctx.fillStyle = '#0d1730';
  ctx.fillRect(x - w / 2, y - h, w, s * 0.10);
  for (let row = 0; row < 6; row++) {
    for (let col = 0; col < 4; col++) {
      const lit = ((row * 7 + col * 3 + Math.round(x)) % 5) !== 0;
      ctx.fillStyle = lit ? 'rgba(253,224,171,0.92)' : 'rgba(71,85,105,0.7)';
      ctx.fillRect(x - w / 2 + s * 0.10 + col * s * 0.19, y - h + s * 0.22 + row * s * 0.20, s * 0.11, s * 0.12);
    }
  }
}

function drawCrate(ctx, x, y, s) {
  const colors = ['#b45309', '#2563eb', '#15803d'];
  for (let i = 0; i < 3; i++) {
    ctx.fillStyle = colors[i];
    const w = s * 0.72, h = s * 0.24;
    ctx.fillRect(x - w / 2 + (i % 2) * s * 0.05, y - h * (i + 1), w, h);
    ctx.strokeStyle = 'rgba(0,0,0,0.35)';
    ctx.lineWidth = Math.max(1, s * 0.015);
    ctx.strokeRect(x - w / 2 + (i % 2) * s * 0.05, y - h * (i + 1), w, h);
  }
}

function drawBillboard(ctx, x, y, s, text) {
  ctx.fillStyle = '#374151';
  ctx.fillRect(x - s * 0.05, y - s * 0.75, s * 0.10, s * 0.75);
  const w = s * 1.55, h = s * 0.62;
  const grad = ctx.createLinearGradient(x - w / 2, y - s * 1.45, x + w / 2, y - s * 0.8);
  grad.addColorStop(0, '#7c3aed');
  grad.addColorStop(1, '#db2777');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.roundRect(x - w / 2, y - s * 1.45, w, h, s * 0.05);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.75)';
  ctx.lineWidth = Math.max(1, s * 0.02);
  ctx.stroke();
  ctx.fillStyle = '#ffffff';
  const label = text || 'AURORA APEX';
  let fontSize = s * 0.24;
  ctx.font = `900 ${Math.round(fontSize)}px system-ui, sans-serif`;
  const measured = ctx.measureText(label).width;
  if (measured > w * 0.88) {
    fontSize *= (w * 0.88) / measured;
    ctx.font = `900 ${Math.round(fontSize)}px system-ui, sans-serif`;
  }
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, x, y - s * 1.13);
}

function drawGrandstand(ctx, x, y, s) {
  const w = s * 2.3, h = s * 0.95;
  poly(ctx, [
    [x - w / 2, y], [x - w / 2 + s * 0.25, y - h],
    [x + w / 2 - s * 0.25, y - h], [x + w / 2, y],
  ], '#334155');
  const crowd = ['#f87171', '#fbbf24', '#38bdf8', '#f8fafc', '#a78bfa'];
  for (let row = 0; row < 5; row++) {
    for (let col = 0; col < 22; col++) {
      ctx.fillStyle = crowd[(row * 3 + col * 7) % crowd.length];
      const cx = x - w / 2 + s * 0.22 + col * (w - s * 0.44) / 21;
      const cy = y - h + s * 0.16 + row * s * 0.155;
      ctx.beginPath();
      ctx.arc(cx, cy, Math.max(1, s * 0.035), 0, Math.PI * 2);
      ctx.fill();
    }
  }
  poly(ctx, [
    [x - w / 2 - s * 0.08, y - h - s * 0.02], [x + w / 2 + s * 0.08, y - h - s * 0.02],
    [x + w / 2 - s * 0.18, y - h - s * 0.24], [x - w / 2 + s * 0.18, y - h - s * 0.24],
  ], '#e8442e');
}

function drawLighthouse(ctx, x, y, s) {
  const h = s * 2.6;
  for (let i = 0; i < 5; i++) {
    const w0 = s * (0.42 - i * 0.035), w1 = s * (0.42 - (i + 1) * 0.035);
    poly(ctx, [
      [x - w0 / 2, y - h * i / 5], [x + w0 / 2, y - h * i / 5],
      [x + w1 / 2, y - h * (i + 1) / 5], [x - w1 / 2, y - h * (i + 1) / 5],
    ], i % 2 === 0 ? '#f8fafc' : '#dc2626');
  }
  ctx.fillStyle = '#1f2937';
  ctx.fillRect(x - s * 0.16, y - h - s * 0.22, s * 0.32, s * 0.22);
  ctx.fillStyle = '#fde68a';
  ctx.shadowColor = '#fbbf24';
  ctx.shadowBlur = s * 0.35;
  ctx.beginPath();
  ctx.arc(x, y - h - s * 0.11, s * 0.09, 0, Math.PI * 2);
  ctx.fill();
  ctx.shadowBlur = 0;
  poly(ctx, [[x - s * 0.22, y - h - s * 0.22], [x + s * 0.22, y - h - s * 0.22], [x, y - h - s * 0.44]], '#111827');
}

// The gantry spans the road: x is the road centre, w the road width.
export function drawGantry(ctx, x, y, w, night) {
  const postH = w * 0.62;
  ctx.fillStyle = '#1f2937';
  ctx.fillRect(x - w * 0.62, y - postH, w * 0.045, postH);
  ctx.fillRect(x + w * 0.575, y - postH, w * 0.045, postH);
  const grad = ctx.createLinearGradient(x - w * 0.65, 0, x + w * 0.65, 0);
  grad.addColorStop(0, '#312e81');
  grad.addColorStop(0.5, '#7c3aed');
  grad.addColorStop(1, '#db2777');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.roundRect(x - w * 0.68, y - postH - w * 0.17, w * 1.36, w * 0.19, w * 0.02);
  ctx.fill();
  // Chequered strip under the banner.
  const cell = w * 1.36 / 24;
  for (let i = 0; i < 24; i++) {
    ctx.fillStyle = i % 2 === 0 ? '#f8fafc' : '#111827';
    ctx.fillRect(x - w * 0.68 + i * cell, y - postH + w * 0.02, cell, w * 0.035);
  }
  ctx.fillStyle = '#ffffff';
  if (night) { ctx.shadowColor = '#e879f9'; ctx.shadowBlur = w * 0.03; }
  ctx.font = `900 ${Math.round(w * 0.105)}px system-ui, sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('AURORA APEX', x, y - postH - w * 0.075);
  ctx.shadowBlur = 0;
  // Start lights hanging from the banner.
  for (let i = 0; i < 5; i++) {
    ctx.fillStyle = '#111827';
    ctx.beginPath();
    ctx.arc(x + (i - 2) * w * 0.09, y - postH + w * 0.10, w * 0.032, 0, Math.PI * 2);
    ctx.fill();
  }
}

export function drawScenery(ctx, kind, x, y, s, opts = {}) {
  if (s < 2) return;
  switch (kind) {
    case 'pine': drawPine(ctx, x, y, s); break;
    case 'palm': drawPalm(ctx, x, y, s); break;
    case 'rock': drawRock(ctx, x, y, s); break;
    case 'sign': drawSign(ctx, x, y, s, opts.dir); break;
    case 'lamp': drawLamp(ctx, x, y, s, opts.night); break;
    case 'building': drawBuilding(ctx, x, y, s); break;
    case 'crate': drawCrate(ctx, x, y, s); break;
    case 'billboard': drawBillboard(ctx, x, y, s, opts.text); break;
    case 'grandstand': drawGrandstand(ctx, x, y, s); break;
    case 'lighthouse': drawLighthouse(ctx, x, y, s); break;
    default: drawPine(ctx, x, y, s);
  }
}

export const SCENERY_WIDTH = {
  pine: 0.55, palm: 0.9, rock: 0.75, sign: 0.65, lamp: 0.4,
  building: 0.9, crate: 0.8, billboard: 1.0, grandstand: 0.8, lighthouse: 0.5,
};
