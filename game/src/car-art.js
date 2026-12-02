// Cars drawn as chunky rear-view vector shapes: wide haunches, a wing,
// glowing tail lights and a racing number, told apart by silhouette.

function shade(hex, factor) {
  const n = parseInt(hex.slice(1), 16);
  const r = Math.min(255, Math.round(((n >> 16) & 255) * factor));
  const g = Math.min(255, Math.round(((n >> 8) & 255) * factor));
  const b = Math.min(255, Math.round((n & 255) * factor));
  return `rgb(${r},${g},${b})`;
}

function poly(ctx, points, fill) {
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.moveTo(points[0][0], points[0][1]);
  for (let i = 1; i < points.length; i++) ctx.lineTo(points[i][0], points[i][1]);
  ctx.closePath();
  ctx.fill();
}

// Draw a car centred on cx with its tyres on baseY; w is the body width.
export function drawCarRear(ctx, cx, baseY, w, car, opts = {}) {
  const h = w * 0.42;
  const tilt = opts.tilt || 0;
  ctx.save();
  ctx.translate(cx, baseY);
  ctx.rotate(tilt);
  // Ground shadow.
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.beginPath();
  ctx.ellipse(0, -h * 0.02, w * 0.56, h * 0.10, 0, 0, Math.PI * 2);
  ctx.fill();
  // Tyres.
  ctx.fillStyle = '#101216';
  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.roundRect(side * w * 0.44 - w * 0.075, -h * 0.34, w * 0.15, h * 0.34, w * 0.03);
    ctx.fill();
    ctx.fillStyle = '#2c3038';
    ctx.beginPath();
    ctx.roundRect(side * w * 0.44 - w * 0.045, -h * 0.30, w * 0.09, h * 0.26, w * 0.02);
    ctx.fill();
    ctx.fillStyle = '#101216';
  }
  // Main body with flared haunches.
  poly(ctx, [
    [-w * 0.50, -h * 0.10], [-w * 0.52, -h * 0.42], [-w * 0.40, -h * 0.62],
    [-w * 0.24, -h * 0.70], [w * 0.24, -h * 0.70], [w * 0.40, -h * 0.62],
    [w * 0.52, -h * 0.42], [w * 0.50, -h * 0.10],
  ], car.body);
  // Shaded lower valance and diffuser fins.
  poly(ctx, [
    [-w * 0.50, -h * 0.10], [-w * 0.48, -h * 0.30],
    [w * 0.48, -h * 0.30], [w * 0.50, -h * 0.10],
  ], shade(car.body, 0.62));
  ctx.fillStyle = '#14161c';
  for (let i = -2; i <= 2; i++) {
    ctx.fillRect(i * w * 0.09 - w * 0.012, -h * 0.26, w * 0.024, h * 0.15);
  }
  // Cabin canopy.
  poly(ctx, [
    [-w * 0.27, -h * 0.66], [-w * 0.19, -h * 0.98],
    [w * 0.19, -h * 0.98], [w * 0.27, -h * 0.66],
  ], car.canopy || '#1c2438');
  poly(ctx, [
    [-w * 0.19, -h * 0.98], [-w * 0.05, -h * 0.98],
    [-w * 0.10, -h * 0.68], [-w * 0.24, -h * 0.68],
  ], 'rgba(190,225,255,0.35)');
  // Racing stripe over the deck.
  poly(ctx, [
    [-w * 0.07, -h * 0.70], [w * 0.07, -h * 0.70],
    [w * 0.10, -h * 0.30], [-w * 0.10, -h * 0.30],
  ], car.accent);
  // Rear wing on twin pylons.
  ctx.fillStyle = '#14161c';
  ctx.fillRect(-w * 0.20, -h * 0.94, w * 0.045, h * 0.26);
  ctx.fillRect(w * 0.155, -h * 0.94, w * 0.045, h * 0.26);
  poly(ctx, [
    [-w * 0.46, -h * 1.02], [w * 0.46, -h * 1.02],
    [w * 0.42, -h * 0.90], [-w * 0.42, -h * 0.90],
  ], shade(car.body, 0.8));
  ctx.fillStyle = car.accent;
  ctx.fillRect(-w * 0.46, -h * 1.02, w * 0.92, h * 0.035);
  // Tail light bar, lit when braking or always at night.
  const lit = opts.braking || opts.night;
  ctx.fillStyle = lit ? '#ff2d3f' : '#8c1f2a';
  if (lit) { ctx.shadowColor = '#ff2d3f'; ctx.shadowBlur = w * 0.06; }
  ctx.beginPath();
  ctx.roundRect(-w * 0.44, -h * 0.50, w * 0.88, h * 0.075, h * 0.04);
  ctx.fill();
  ctx.shadowBlur = 0;
  // Number roundel.
  ctx.fillStyle = '#f8fafc';
  ctx.beginPath();
  ctx.arc(0, -h * 0.50, w * 0.085, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#111827';
  ctx.font = `900 ${Math.round(w * 0.105)}px system-ui, sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(String(car.number), 0, -h * 0.49);
  // Exhausts, with nitro flames when boosting.
  for (const side of [-1, 1]) {
    const ex = side * w * 0.30;
    if (opts.nitro) {
      const flicker = 0.8 + Math.random() * 0.5;
      poly(ctx, [
        [ex - w * 0.045, -h * 0.16], [ex + w * 0.045, -h * 0.16],
        [ex, h * 0.22 * flicker],
      ], '#38bdf8');
      poly(ctx, [
        [ex - w * 0.025, -h * 0.16], [ex + w * 0.025, -h * 0.16],
        [ex, h * 0.12 * flicker],
      ], '#e0f2fe');
    }
    ctx.fillStyle = '#3a3f4a';
    ctx.beginPath();
    ctx.arc(ex, -h * 0.17, w * 0.042, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#0b0d11';
    ctx.beginPath();
    ctx.arc(ex, -h * 0.17, w * 0.026, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

// Drift smoke and scrape sparks behind the player car.
export function drawSmoke(ctx, cx, baseY, w, amount, time) {
  if (amount <= 0) return;
  for (let i = 0; i < 14; i++) {
    const phase = (time * 2.2 + i / 14) % 1;
    const side = i % 2 === 0 ? -1 : 1;
    const x = cx + side * w * (0.42 + phase * 0.35) + Math.sin(i * 7.3) * w * 0.05;
    const y = baseY - phase * w * 0.16;
    const r = w * (0.05 + phase * 0.13);
    ctx.fillStyle = `rgba(226,232,240,${0.34 * (1 - phase) * amount})`;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }
}

export function drawSparks(ctx, cx, baseY, w, amount) {
  if (amount <= 0) return;
  ctx.strokeStyle = `rgba(251,191,36,${amount})`;
  ctx.lineWidth = Math.max(1.5, w * 0.008);
  for (let i = 0; i < 16; i++) {
    const angle = Math.random() * Math.PI - Math.PI * 0.1;
    const len = w * (0.06 + Math.random() * 0.16) * amount;
    const x = cx + (Math.random() - 0.5) * w * 0.7;
    const y = baseY - Math.random() * w * 0.12;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + Math.cos(angle) * len, y - Math.abs(Math.sin(angle)) * len * 0.5);
    ctx.stroke();
  }
}
