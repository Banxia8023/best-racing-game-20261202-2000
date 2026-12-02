// Pseudo-3D road rendering: project each segment, paint the road from
// far to near with fog, then the scenery and rival cars back to front,
// and the player's car large in the foreground.

import {
  CAMERA_DEPTH, CAMERA_HEIGHT, DRAW_DISTANCE, FOG_DENSITY, MAX_SPEED,
  ROAD_WIDTH, SEGMENT_LENGTH, findSegment, percentRemaining, wrapProgress,
} from './tracks.js';
import { drawCarRear, drawSmoke, drawSparks } from './car-art.js';
import { SCENERY_WIDTH, drawGantry, drawScenery } from './scenery.js';

const PLAYER_Z = CAMERA_HEIGHT * CAMERA_DEPTH;

function project(p, cameraX, cameraY, cameraZ, width, height) {
  p.camera.x = (p.world.x || 0) - cameraX;
  p.camera.y = (p.world.y || 0) - cameraY;
  p.camera.z = (p.world.z || 0) - cameraZ;
  p.screen.scale = CAMERA_DEPTH / Math.max(1, p.camera.z);
  p.screen.x = Math.round(width / 2 + p.screen.scale * p.camera.x * width / 2);
  p.screen.y = Math.round(height / 2 - p.screen.scale * p.camera.y * height / 2);
  p.screen.w = Math.round(p.screen.scale * ROAD_WIDTH * width / 2);
}

function polygon(ctx, x1, y1, x2, y2, x3, y3, x4, y4, fill) {
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.lineTo(x3, y3);
  ctx.lineTo(x4, y4);
  ctx.closePath();
  ctx.fill();
}

function expFog(distance) {
  return 1 - Math.pow(Math.E, -(distance * distance * FOG_DENSITY));
}

function drawSky(ctx, width, height, state, time) {
  const pal = state.track.palette;
  const horizon = height * 0.52;
  const grad = ctx.createLinearGradient(0, 0, 0, horizon);
  grad.addColorStop(0, pal.skyTop);
  grad.addColorStop(0.55, pal.skyMid);
  grad.addColorStop(1, pal.skyLow);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, width, horizon + 2);

  const night = state.track.scenery === 'harbor';
  if (night || pal.aurora) {
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    for (let i = 0; i < 90; i++) {
      const x = (i * 173.3) % width;
      const y = (i * 97.7) % (height * 0.34);
      const twinkle = 0.4 + 0.6 * Math.abs(Math.sin(time * 1.3 + i));
      ctx.globalAlpha = twinkle * (night ? 0.95 : 0.55);
      ctx.fillRect(x, y, i % 7 === 0 ? 2.4 : 1.4, i % 7 === 0 ? 2.4 : 1.4);
    }
    ctx.globalAlpha = 1;
  }

  // Sun low over the coast, moon over the harbour.
  const sunX = width * 0.72 - (state.skyOffset * 12 % (width * 0.2));
  const sunY = horizon - height * (night ? 0.30 : 0.16);
  const glow = ctx.createRadialGradient(sunX, sunY, 4, sunX, sunY, height * 0.30);
  glow.addColorStop(0, pal.sun);
  glow.addColorStop(0.18, night ? 'rgba(232,241,255,0.35)' : 'rgba(255,180,90,0.55)');
  glow.addColorStop(1, 'rgba(255,180,90,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(sunX - height * 0.32, sunY - height * 0.32, height * 0.64, height * 0.64);
  ctx.fillStyle = pal.sun;
  ctx.beginPath();
  ctx.arc(sunX, sunY, height * (night ? 0.035 : 0.052), 0, Math.PI * 2);
  ctx.fill();
  if (night) {
    ctx.fillStyle = pal.skyMid;
    ctx.beginPath();
    ctx.arc(sunX + height * 0.018, sunY - height * 0.010, height * 0.030, 0, Math.PI * 2);
    ctx.fill();
  }

  if (pal.aurora) {
    for (let band = 0; band < 3; band++) {
      ctx.beginPath();
      for (let x = 0; x <= width; x += 16) {
        const y = height * (0.10 + band * 0.055)
          + Math.sin(x / width * 5.2 + time * 0.35 + band * 1.4) * height * 0.035;
        if (x === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      }
      ctx.strokeStyle = band === 1 ? 'rgba(45,230,168,0.30)' : 'rgba(96,200,255,0.18)';
      ctx.lineWidth = height * 0.028;
      ctx.lineCap = 'round';
      ctx.stroke();
    }
  }

  // Two silhouette ridges drifting with the corners for parallax.
  ridge(ctx, width, horizon, height * 0.20, state.skyOffset * 26, pal.far, 1.7);
  ridge(ctx, width, horizon, height * 0.12, state.skyOffset * 58 + state.hillOffset * 20, pal.near, 3.1);

  ctx.fillStyle = pal.groundA;
  ctx.fillRect(0, horizon, width, height - horizon);
  if (pal.sea) {
    ctx.fillStyle = pal.sea;
    ctx.fillRect(0, horizon, width * 0.30, height * 0.05);
    ctx.fillRect(width * 0.74, horizon, width * 0.26, height * 0.05);
    ctx.fillStyle = 'rgba(255,255,255,0.28)';
    for (let i = 0; i < 22; i++) {
      const x = (i * 211.7 + time * 14) % width;
      if (x > width * 0.30 && x < width * 0.74) continue;
      ctx.fillRect(x, horizon + 4 + (i % 5) * height * 0.009, 16 + (i % 4) * 9, 1.6);
    }
  }
}

function ridge(ctx, width, horizon, amp, offset, fill, seed) {
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.moveTo(0, horizon + 2);
  for (let x = 0; x <= width; x += 14) {
    const t = (x + offset) / width;
    const y = horizon - amp * (0.45
      + 0.34 * Math.abs(Math.sin(t * 9.4 + seed))
      + 0.21 * Math.abs(Math.sin(t * 23.7 + seed * 2)));
    ctx.lineTo(x, y);
  }
  ctx.lineTo(width, horizon + 2);
  ctx.closePath();
  ctx.fill();
}

function renderSegment(ctx, width, seg, pal) {
  const p1 = seg.p1.screen, p2 = seg.p2.screen;
  const r1 = p1.w * 0.14, r2 = p2.w * 0.14;
  const l1 = p1.w * 0.035, l2 = p2.w * 0.035;
  ctx.fillStyle = seg.shade ? pal.groundA : pal.groundB;
  ctx.fillRect(0, p2.y, width, p1.y - p2.y);
  polygon(ctx, p1.x - p1.w - r1, p1.y, p1.x - p1.w, p1.y, p2.x - p2.w, p2.y, p2.x - p2.w - r2, p2.y,
    seg.shade ? pal.rumbleA : pal.rumbleB);
  polygon(ctx, p1.x + p1.w + r1, p1.y, p1.x + p1.w, p1.y, p2.x + p2.w, p2.y, p2.x + p2.w + r2, p2.y,
    seg.shade ? pal.rumbleA : pal.rumbleB);
  polygon(ctx, p1.x - p1.w, p1.y, p1.x + p1.w, p1.y, p2.x + p2.w, p2.y, p2.x - p2.w, p2.y,
    seg.shade ? pal.roadA : pal.roadB);

  if (seg.index < 3) {
    // Chequered start/finish line painted across the road.
    const cells = 10;
    for (let i = 0; i < cells; i++) {
      const a1 = p1.x - p1.w + (2 * p1.w * i) / cells;
      const a2 = p1.x - p1.w + (2 * p1.w * (i + 1)) / cells;
      const b1 = p2.x - p2.w + (2 * p2.w * i) / cells;
      const b2 = p2.x - p2.w + (2 * p2.w * (i + 1)) / cells;
      polygon(ctx, a1, p1.y, a2, p1.y, b2, p2.y, b1, p2.y,
        (i + seg.index) % 2 === 0 ? '#f8fafc' : '#111827');
    }
  } else if (seg.shade) {
    for (const laneX of [-1 / 3, 1 / 3]) {
      polygon(ctx,
        p1.x + laneX * p1.w - l1 / 2, p1.y, p1.x + laneX * p1.w + l1 / 2, p1.y,
        p2.x + laneX * p2.w + l2 / 2, p2.y, p2.x + laneX * p2.w - l2 / 2, p2.y,
        pal.lane);
    }
  }
  if (seg.fog > 0.01) {
    ctx.fillStyle = `${pal.fog}${Math.min(0.55, seg.fog).toFixed(3)})`;
    ctx.fillRect(0, p2.y, width, p1.y - p2.y);
  }
}

export function renderScene(ctx, width, height, state, input, time) {
  const built = state.built;
  const pal = state.track.palette;
  const night = state.track.scenery === 'harbor';
  const position = wrapProgress(built, state.player.progress - PLAYER_Z);
  const baseSegment = findSegment(built, position);
  const basePercent = percentRemaining(position, SEGMENT_LENGTH);
  const playerSegment = findSegment(built, wrapProgress(built, state.player.progress + PLAYER_Z));
  const playerPercent = percentRemaining(state.player.progress + PLAYER_Z, SEGMENT_LENGTH);
  const playerY = playerSegment.p1.world.y
    + (playerSegment.p2.world.y - playerSegment.p1.world.y) * playerPercent;

  drawSky(ctx, width, height, state, time);

  for (const seg of built.segments) seg.cars.length = 0;
  for (const rival of state.rivals) {
    findSegment(built, wrapProgress(built, rival.progress)).cars.push(rival);
  }

  let maxy = height;
  let x = 0;
  let dx = -(baseSegment.curve * basePercent);
  const drawn = [];
  for (let n = 0; n < DRAW_DISTANCE; n++) {
    const seg = built.segments[(baseSegment.index + n) % built.segments.length];
    seg.looped = seg.index < baseSegment.index;
    seg.fog = expFog(n / DRAW_DISTANCE);
    seg.clip = maxy;
    const camZ = position - (seg.looped ? built.length : 0);
    project(seg.p1, state.player.offset * ROAD_WIDTH - x, playerY + CAMERA_HEIGHT, camZ, width, height);
    project(seg.p2, state.player.offset * ROAD_WIDTH - x - dx, playerY + CAMERA_HEIGHT, camZ, width, height);
    x += dx;
    dx += seg.curve;
    if (seg.p1.camera.z <= CAMERA_DEPTH || seg.p2.screen.y >= seg.p1.screen.y || seg.p2.screen.y >= maxy) {
      continue;
    }
    renderSegment(ctx, width, seg, pal);
    drawn.push(seg);
    maxy = seg.p1.screen.y;
  }

  // Scenery and rival cars, far to near, clipped by the hill crest.
  for (let n = drawn.length - 1; n >= 0; n--) {
    const seg = drawn[n];
    const scale = seg.p1.screen.scale;
    for (const sprite of seg.sprites) {
      if (n < 2) continue;
      if (n < 6 && ['grandstand', 'billboard', 'building', 'lighthouse'].includes(sprite.kind)) continue;
      if (sprite.kind === 'sign' && Math.abs(seg.curve) < 1.6) continue;
      if (sprite.kind === 'gantry') {
        drawGantry(ctx, seg.p1.screen.x, seg.p1.screen.y, seg.p1.screen.w * 2, night);
        continue;
      }
      const destX = seg.p1.screen.x + scale * sprite.offset * ROAD_WIDTH * width / 2;
      const size = scale * width / 2 * 3000 * (SCENERY_WIDTH[sprite.kind] || 0.6);
      if (destX < -size * 2 || destX > width + size * 2) continue;
      ctx.save();
      ctx.beginPath();
      ctx.rect(0, 0, width, seg.clip);
      ctx.clip();
      drawScenery(ctx, sprite.kind, destX, seg.p1.screen.y, size,
        { night, text: sprite.text, dir: seg.curve < 0 ? -1 : 1 });
      ctx.restore();
    }
    for (const rival of seg.cars) {
      const destX = seg.p1.screen.x + scale * rival.offset * ROAD_WIDTH * width / 2;
      const carW = scale * ROAD_WIDTH * width / 2 * 0.62;
      if (carW < 4 || destX < -carW || destX > width + carW) continue;
      ctx.save();
      ctx.beginPath();
      ctx.rect(0, 0, width, seg.clip);
      ctx.clip();
      drawCarRear(ctx, destX, seg.p1.screen.y, carW, rival, { night, braking: rival.speed < MAX_SPEED * 0.6 });
      ctx.restore();
    }
  }

  // Player car in the foreground, leaning into the steering.
  const speedPct = state.player.speed / MAX_SPEED;
  const bounce = Math.sin(time * 31) * speedPct * height * 0.004
    + (state.shake > 0 ? (Math.random() - 0.5) * state.shake * 14 : 0);
  const carW = width * 0.275;
  const carX = width / 2 + input.steer * width * 0.018;
  const carY = height * 0.985 + bounce;
  if (state.drifting) drawSmoke(ctx, carX, carY, carW, 1, time);
  drawCarRear(ctx, carX, carY, carW, state.car, {
    tilt: input.steer * 0.035 + (state.drifting ? input.steer * 0.07 : 0),
    braking: input.brake,
    nitro: state.nitro,
    night,
  });
  drawSparks(ctx, carX, carY, carW, state.sparks);

  if (state.nitro || speedPct > 0.92) {
    ctx.strokeStyle = 'rgba(255,255,255,0.30)';
    ctx.lineWidth = 2;
    for (let i = 0; i < 18; i++) {
      const edge = i % 2 === 0 ? 0 : width;
      const y = (i * 89.3 + time * 900) % height;
      const len = 40 + (i % 5) * 22;
      ctx.beginPath();
      ctx.moveTo(edge, y);
      ctx.lineTo(edge + (edge === 0 ? len : -len), y + len * 0.16);
      ctx.stroke();
    }
  }

  const vignette = ctx.createRadialGradient(
    width / 2, height / 2, height * 0.42, width / 2, height / 2, height * 0.95);
  vignette.addColorStop(0, 'rgba(0,0,0,0)');
  vignette.addColorStop(1, 'rgba(4,6,18,0.42)');
  ctx.fillStyle = vignette;
  ctx.fillRect(0, 0, width, height);
}
