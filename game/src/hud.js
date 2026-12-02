// Heads-up display and screens: lap and position plates, the speed
// gauge, a circuit map with every car on it, the title menu with track
// and car choice, countdown lights and the results table.

import { MAX_SPEED } from './tracks.js';
import { formatTime, ranking } from './race.js';
import { drawCarRear } from './car-art.js';

function plate(ctx, x, y, w, h, alpha = 0.55) {
  ctx.fillStyle = `rgba(8,10,24,${alpha})`;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 14);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.22)';
  ctx.lineWidth = 1.5;
  ctx.stroke();
}

function text(ctx, value, x, y, size, color = '#ffffff', align = 'left', weight = 800) {
  ctx.fillStyle = color;
  ctx.font = `${weight} ${size}px system-ui, sans-serif`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillText(value, x, y);
}

export function mapPoint(track, fraction, x, y, w, h) {
  const pts = track.map;
  const lengths = [];
  let total = 0;
  for (let i = 0; i < pts.length; i++) {
    const a = pts[i], b = pts[(i + 1) % pts.length];
    const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
    lengths.push(len);
    total += len;
  }
  let dist = ((fraction % 1) + 1) % 1 * total;
  for (let i = 0; i < pts.length; i++) {
    if (dist <= lengths[i] || i === pts.length - 1) {
      const a = pts[i], b = pts[(i + 1) % pts.length];
      const t = lengths[i] === 0 ? 0 : dist / lengths[i];
      return [x + (a[0] + (b[0] - a[0]) * t) * w, y + (a[1] + (b[1] - a[1]) * t) * h];
    }
    dist -= lengths[i];
  }
  return [x + pts[0][0] * w, y + pts[0][1] * h];
}

export function drawCircuitMap(ctx, state, x, y, w, h, big = false) {
  const track = state ? state.track : null;
  ctx.save();
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  const trace = (widthPx, style) => {
    ctx.strokeStyle = style;
    ctx.lineWidth = widthPx;
    ctx.beginPath();
    track.map.forEach(([mx, my], i) => {
      const px = x + mx * w, py = y + my * h;
      if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    });
    ctx.closePath();
    ctx.stroke();
  };
  trace(big ? 13 : 9, 'rgba(248,250,252,0.92)');
  trace(big ? 8 : 5.5, '#232838');
  // Start/finish tick on the map.
  const [sx, sy] = mapPoint(track, 0, x, y, w, h);
  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(sx - 5, sy - 5, 10, 10);
  ctx.fillStyle = '#111827';
  ctx.fillRect(sx - 5, sy - 5, 5, 5);
  ctx.fillRect(sx, sy, 5, 5);
  if (state) {
    for (const rival of state.rivals) {
      const f = rival.progress / state.built.length;
      const [rx, ry] = mapPoint(track, f, x, y, w, h);
      ctx.fillStyle = rival.body;
      ctx.beginPath();
      ctx.arc(rx, ry, big ? 5 : 4, 0, Math.PI * 2);
      ctx.fill();
    }
    const f = state.player.progress / state.built.length;
    const [px, py] = mapPoint(track, f, x, y, w, h);
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(px, py, big ? 8 : 6.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = state.car.body;
    ctx.beginPath();
    ctx.arc(px, py, big ? 5.5 : 4.5, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

export function drawHud(ctx, width, height, state, time) {
  const u = height / 720;
  // Lap and position plate, top left.
  plate(ctx, 22 * u, 20 * u, 308 * u, 104 * u);
  text(ctx, `LAP ${state.lap}/${state.track.laps}`, 40 * u, 52 * u, 38 * u);
  text(ctx, `POS ${state.position}/8`, 40 * u, 98 * u, 29 * u, '#ffd23f');
  text(ctx, formatTime(state.time), 314 * u, 52 * u, 24 * u, '#cbd5e1', 'right', 700);
  if (state.lastLap !== null) {
    text(ctx, `LAST ${formatTime(state.lastLap)}`, 314 * u, 98 * u, 18 * u, '#94a3b8', 'right', 700);
  }

  // Circuit map, top right.
  plate(ctx, width - 252 * u, 20 * u, 230 * u, 158 * u, 0.48);
  text(ctx, state.track.name.toUpperCase(), width - 137 * u, 42 * u, 17 * u, '#e2e8f0', 'center', 800);
  drawCircuitMap(ctx, state, width - 238 * u, 54 * u, 202 * u, 112 * u);

  // Next-corner warning arrow.
  const seg = state.built.segments[
    Math.floor(((state.player.progress % state.built.length) + state.built.length)
      % state.built.length / 200 + 30) % state.built.segments.length];
  if (Math.abs(seg.curve) >= 3.4 && state.player.speed > MAX_SPEED * 0.55) {
    const dir = seg.curve > 0 ? 1 : -1;
    ctx.save();
    ctx.translate(width / 2, 92 * u);
    ctx.scale(dir, 1);
    ctx.fillStyle = 'rgba(245,158,11,0.92)';
    ctx.beginPath();
    ctx.moveTo(26 * u, 0);
    ctx.lineTo(-8 * u, -22 * u);
    ctx.lineTo(-8 * u, -8 * u);
    ctx.lineTo(-34 * u, -8 * u);
    ctx.lineTo(-34 * u, 8 * u);
    ctx.lineTo(-8 * u, 8 * u);
    ctx.lineTo(-8 * u, 22 * u);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  // Speed gauge and boost meter, bottom right.
  const kmh = Math.round(state.player.speed / MAX_SPEED * state.car.topKmh);
  plate(ctx, width - 272 * u, height - 150 * u, 250 * u, 128 * u);
  text(ctx, String(kmh), width - 118 * u, height - 102 * u, 66 * u, '#ffffff', 'right', 900);
  text(ctx, 'km/h', width - 40 * u, height - 84 * u, 22 * u, '#94a3b8', 'right', 700);
  ctx.fillStyle = 'rgba(255,255,255,0.16)';
  ctx.beginPath();
  ctx.roundRect(width - 252 * u, height - 52 * u, 212 * u, 16 * u, 8 * u);
  ctx.fill();
  const boostGrad = ctx.createLinearGradient(width - 252 * u, 0, width - 40 * u, 0);
  boostGrad.addColorStop(0, '#2563eb');
  boostGrad.addColorStop(1, '#2ee6a8');
  ctx.fillStyle = state.nitro ? '#7dd3fc' : boostGrad;
  ctx.beginPath();
  ctx.roundRect(width - 252 * u, height - 52 * u, Math.max(16 * u, 212 * u * state.boost), 16 * u, 8 * u);
  ctx.fill();
  text(ctx, 'NITRO', width - 252 * u, height - 66 * u, 15 * u, '#7dd3fc', 'left', 800);

  if (state.drifting) {
    text(ctx, 'DRIFT +NITRO', width / 2, height - 168 * u, 26 * u, '#2ee6a8', 'center', 900);
  }
  if (state.message && time - state.messageAt < 2.2) {
    const a = Math.min(1, (2.2 - (time - state.messageAt)) * 2);
    ctx.globalAlpha = a;
    text(ctx, state.message, width / 2, height * 0.30, 64 * u, '#ffd23f', 'center', 900);
    ctx.globalAlpha = 1;
  }
}

export function drawCountdown(ctx, width, height, state) {
  const u = height / 720;
  const lights = state.countdown > 2.6 ? 1 : state.countdown > 1.6 ? 2
    : state.countdown > 0.6 ? 3 : 0;
  plate(ctx, width / 2 - 150 * u, 56 * u, 300 * u, 92 * u, 0.62);
  for (let i = 0; i < 3; i++) {
    ctx.fillStyle = state.countdown <= 0.6 ? '#22c55e' : i < lights ? '#ef4444' : '#334155';
    if (i < lights || state.countdown <= 0.6) {
      ctx.shadowColor = ctx.fillStyle;
      ctx.shadowBlur = 22 * u;
    }
    ctx.beginPath();
    ctx.arc(width / 2 + (i - 1) * 84 * u, 102 * u, 30 * u, 0, Math.PI * 2);
    ctx.fill();
    ctx.shadowBlur = 0;
  }
  if (state.countdown <= 0.6) {
    text(ctx, 'GO!', width / 2, height * 0.34, 84 * u, '#22c55e', 'center', 900);
  }
}

// Clickable rectangles on the menu, shared by drawing and input.
export function menuLayout(width, height) {
  const u = height / 720;
  return {
    tracks: [0, 1, 2].map((i) => ({
      x: width * 0.055 + i * width * 0.205, y: height * 0.545,
      w: width * 0.19, h: height * 0.185,
    })),
    cars: [0, 1, 2].map((i) => ({
      x: width * 0.055 + i * width * 0.205, y: height * 0.765,
      w: width * 0.19, h: height * 0.145,
    })),
    start: { x: width * 0.715, y: height * 0.765, w: width * 0.23, h: height * 0.145 },
    u,
  };
}

export function drawMenu(ctx, width, height, tracks, cars, trackIndex, carIndex, previewState, time) {
  const layout = menuLayout(width, height);
  const u = layout.u;
  ctx.fillStyle = 'rgba(5,8,22,0.38)';
  ctx.fillRect(0, 0, width, height);
  text(ctx, 'AURORA APEX', width * 0.055, height * 0.115, 84 * u, '#ffffff', 'left', 900);
  text(ctx, 'NEON COAST GRAND PRIX', width * 0.058, height * 0.185, 30 * u, '#ffd23f', 'left', 800);
  text(ctx, '3 laps · 8 cars · drift to charge nitro · first to the chequered flag wins',
    width * 0.058, height * 0.235, 21 * u, '#e2e8f0', 'left', 600);
  text(ctx, 'Arrows / WASD drive · SPACE drift · SHIFT nitro · P pause · M mute',
    width * 0.058, height * 0.272, 19 * u, '#94a3b8', 'left', 600);

  // Big circuit map of the chosen track.
  plate(ctx, width * 0.715, height * 0.075, width * 0.23, height * 0.42, 0.52);
  text(ctx, tracks[trackIndex].name.toUpperCase(), width * 0.83, height * 0.115, 24 * u, '#ffffff', 'center', 900);
  drawCircuitMap(ctx, previewState, width * 0.735, height * 0.145, width * 0.19, height * 0.27, true);
  const tagWords = tracks[trackIndex].tagline.split(' ');
  const tagMid = Math.ceil(tagWords.length / 2);
  text(ctx, tagWords.slice(0, tagMid).join(' '), width * 0.83, height * 0.445, 16.5 * u, '#cbd5e1', 'center', 600);
  text(ctx, tagWords.slice(tagMid).join(' '), width * 0.83, height * 0.472, 16.5 * u, '#cbd5e1', 'center', 600);

  text(ctx, 'CHOOSE YOUR TRACK', width * 0.055, height * 0.515, 20 * u, '#7dd3fc', 'left', 900);
  tracks.forEach((track, i) => {
    const r = layout.tracks[i];
    plate(ctx, r.x, r.y, r.w, r.h, i === trackIndex ? 0.78 : 0.5);
    if (i === trackIndex) {
      ctx.strokeStyle = '#ffd23f';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.roundRect(r.x, r.y, r.w, r.h, 14);
      ctx.stroke();
    }
    const mini = { track, built: previewState.built, rivals: [], player: { progress: 0 }, car: cars[carIndex] };
    drawCircuitMap(ctx, mini, r.x + r.w * 0.16, r.y + 8 * u, r.w * 0.68, r.h * 0.62);
    text(ctx, track.name, r.x + r.w / 2, r.y + r.h - 20 * u, 21 * u,
      i === trackIndex ? '#ffd23f' : '#ffffff', 'center', 900);
  });

  text(ctx, 'CHOOSE YOUR CAR', width * 0.055, height * 0.745, 20 * u, '#7dd3fc', 'left', 900);
  cars.forEach((car, i) => {
    const r = layout.cars[i];
    plate(ctx, r.x, r.y, r.w, r.h, i === carIndex ? 0.78 : 0.5);
    if (i === carIndex) {
      ctx.strokeStyle = '#ffd23f';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.roundRect(r.x, r.y, r.w, r.h, 14);
      ctx.stroke();
    }
    drawCarRear(ctx, r.x + r.w * 0.30, r.y + r.h * 0.78, r.w * 0.46, car, {});
    text(ctx, car.name, r.x + r.w * 0.56, r.y + 20 * u, 21 * u,
      i === carIndex ? '#ffd23f' : '#ffffff', 'left', 900);
    text(ctx, `${car.topKmh} km/h`, r.x + r.w * 0.56, r.y + 43 * u, 17 * u, '#cbd5e1', 'left', 700);
    const bars = [['SPD', car.topFactor / 1.1], ['ACC', car.accel / 1.25], ['GRP', car.grip / 1.25]];
    bars.forEach(([label, value], j) => {
      const by = r.y + r.h - 34 * u + j * 14 * u;
      text(ctx, label, r.x + r.w * 0.56, by, 12 * u, '#94a3b8', 'left', 800);
      ctx.fillStyle = 'rgba(255,255,255,0.18)';
      ctx.fillRect(r.x + r.w * 0.70, by - 4 * u, r.w * 0.24, 8 * u);
      ctx.fillStyle = '#2ee6a8';
      ctx.fillRect(r.x + r.w * 0.70, by - 4 * u, r.w * 0.24 * Math.min(1, value), 8 * u);
    });
  });

  const s = layout.start;
  const pulse = 0.5 + 0.5 * Math.sin(time * 4);
  ctx.fillStyle = `rgba(220,38,38,${0.88 + pulse * 0.12})`;
  ctx.beginPath();
  ctx.roundRect(s.x, s.y, s.w, s.h, 16);
  ctx.fill();
  ctx.strokeStyle = '#ffd23f';
  ctx.lineWidth = 3;
  ctx.stroke();
  text(ctx, 'START RACE', s.x + s.w / 2, s.y + s.h * 0.40, 38 * u, '#ffffff', 'center', 900);
  text(ctx, 'or press ENTER', s.x + s.w / 2, s.y + s.h * 0.70, 18 * u, '#fecaca', 'center', 700);
}

export function drawResults(ctx, width, height, state) {
  const u = height / 720;
  ctx.fillStyle = 'rgba(5,8,22,0.55)';
  ctx.fillRect(0, 0, width, height);
  const order = ranking(state);
  const place = order.indexOf(state.player) + 1;
  const headline = place === 1 ? 'VICTORY!' : place <= 3 ? `PODIUM — P${place}` : `FINISHED P${place}`;
  text(ctx, headline, width / 2, height * 0.13, 68 * u, place === 1 ? '#ffd23f' : '#ffffff', 'center', 900);
  text(ctx, `${state.track.name} · best lap ${formatTime(state.bestLap)} · total ${formatTime(state.player.finishedAt)}`,
    width / 2, height * 0.20, 22 * u, '#cbd5e1', 'center', 700);
  const panelW = width * 0.46, panelX = width / 2 - panelW / 2;
  plate(ctx, panelX, height * 0.245, panelW, height * 0.56, 0.72);
  order.forEach((entry, i) => {
    const y = height * 0.245 + (i + 0.62) * height * 0.064;
    if (entry.isPlayer) {
      ctx.fillStyle = 'rgba(255,210,63,0.20)';
      ctx.beginPath();
      ctx.roundRect(panelX + 12 * u, y - 24 * u, panelW - 24 * u, 48 * u, 10);
      ctx.fill();
    }
    text(ctx, `P${i + 1}`, panelX + 44 * u, y, 26 * u, i === 0 ? '#ffd23f' : '#e2e8f0', 'center', 900);
    ctx.fillStyle = entry.body;
    ctx.beginPath();
    ctx.roundRect(panelX + 82 * u, y - 13 * u, 38 * u, 26 * u, 6);
    ctx.fill();
    text(ctx, entry.isPlayer ? `YOU · ${state.car.name}` : entry.name,
      panelX + 138 * u, y, 24 * u, '#ffffff', 'left', 800);
    const detail = entry.finishedAt !== null
      ? formatTime(entry.finishedAt)
      : `+${Math.max(0, Math.round((state.player.progress - entry.progress) / 900))}s`;
    text(ctx, detail, panelX + panelW - 36 * u, y, 22 * u, '#94a3b8', 'right', 700);
  });
  text(ctx, 'ENTER race again · ESC back to menu', width / 2, height * 0.875, 21 * u, '#e2e8f0', 'center', 700);
}

export function drawPause(ctx, width, height) {
  const u = height / 720;
  ctx.fillStyle = 'rgba(5,8,22,0.55)';
  ctx.fillRect(0, 0, width, height);
  text(ctx, 'PAUSED', width / 2, height * 0.42, 64 * u, '#ffffff', 'center', 900);
  text(ctx, 'P resume · ESC menu · R restart', width / 2, height * 0.52, 22 * u, '#cbd5e1', 'center', 700);
}
