// Race state and simulation: player physics, rival AI, laps and ranking.
// Progress is total distance travelled; a car's place on the circuit is
// its progress wrapped into the track length, which makes lap counting
// and the running order simple comparisons of one number.

import { MAX_SPEED, SEGMENT_LENGTH, buildTrack, findSegment, wrapProgress } from './tracks.js';
import { RIVALS } from './cars.js';

export const STEP = 1 / 60;
const CENTRIFUGAL = 0.21;
const OFFROAD_LIMIT = 0.26;
const PLAYER_Z = 1050 * 0.84;

export function createRace(track, car) {
  const built = buildTrack(track);
  const rivals = RIVALS.map((r, i) => ({
    ...r,
    isPlayer: false,
    // Staggered grid: four rivals ahead of the player, three behind.
    progress: (i - 3) * 1350 + (i % 2) * 320,
    offset: (i % 2 === 0 ? -0.48 : 0.48),
    speed: 0,
    laneSeed: i * 1.7 + 0.6,
    finishedAt: null,
  }));
  return {
    track, car, built,
    time: 0,
    countdown: 3.6,
    finished: false,
    player: {
      isPlayer: true, name: 'YOU', number: car.number,
      body: car.body, accent: car.accent,
      progress: 0, offset: 0, speed: 0, finishedAt: null,
    },
    rivals,
    boost: 0.35,
    drifting: false,
    nitro: false,
    shake: 0,
    sparks: 0,
    lap: 1,
    lapStart: 0,
    lapTimes: [],
    lastLap: null,
    bestLap: null,
    message: '',
    messageAt: -10,
    events: [],
    skyOffset: 0,
    hillOffset: 0,
    position: 5,
  };
}

export function playerSegment(state) {
  return findSegment(state.built, wrapProgress(state.built, state.player.progress + PLAYER_Z));
}

export function curveAhead(state, progress, segmentsAhead) {
  const z = wrapProgress(state.built, progress + segmentsAhead * SEGMENT_LENGTH);
  return findSegment(state.built, z).curve;
}

function overlap(x1, w1, x2, w2) {
  const half = (w1 + w2) / 2;
  return Math.abs(x1 - x2) < half;
}

function stepRival(state, rival, dt) {
  const curve = curveAhead(state, rival.progress, 26);
  let target = MAX_SPEED * rival.skill;
  target *= 1 - Math.min(0.30, Math.abs(curve) * 0.038);
  // Gentle rubber-banding keeps the field close for the whole race.
  const gap = rival.progress - state.player.progress;
  if (gap < -6000) target *= 1.06;
  if (gap > 6000) target *= 0.94;
  const rate = rival.speed < target ? MAX_SPEED / 5 : MAX_SPEED / 2.2;
  rival.speed += Math.max(-rate * dt, Math.min(rate * dt, target - rival.speed));
  rival.progress += rival.speed * dt;
  const wanted = Math.sin(state.time * 0.35 + rival.laneSeed) * 0.55
    - Math.max(-0.6, Math.min(0.6, curve * 0.09));
  rival.offset += Math.max(-dt * 0.5, Math.min(dt * 0.5, wanted - rival.offset));
  if (rival.finishedAt === null && rival.progress >= state.track.laps * state.built.length) {
    rival.finishedAt = state.time;
  }
}

export function ranking(state) {
  const all = [state.player, ...state.rivals];
  return all.slice().sort((a, b) => {
    const af = a.finishedAt !== null, bf = b.finishedAt !== null;
    if (af && bf) return a.finishedAt - b.finishedAt;
    if (af !== bf) return af ? -1 : 1;
    return b.progress - a.progress;
  });
}

export function stepRace(state, input, dt) {
  state.events.length = 0;
  if (state.countdown > 0) {
    const before = Math.ceil(state.countdown);
    state.countdown -= dt;
    const after = Math.ceil(state.countdown);
    if (after !== before && after >= 0) state.events.push(after === 0 ? 'go' : 'beep');
    if (state.countdown > 0) return;
    state.countdown = 0;
  }
  state.time += dt;
  const car = state.car;
  const player = state.player;
  const seg = playerSegment(state);
  const speedPct = player.speed / MAX_SPEED;
  const dx = dt * 2.6 * Math.min(1, speedPct * 1.6) * car.grip;

  state.drifting = input.drift && Math.abs(input.steer) > 0 && speedPct > 0.38;
  player.offset += dx * input.steer * (state.drifting ? 1.65 : 1);
  player.offset -= dx * speedPct * seg.curve * CENTRIFUGAL / car.grip;
  player.offset = Math.max(-2.4, Math.min(2.4, player.offset));
  state.skyOffset += seg.curve * speedPct * dt * 0.55;
  state.hillOffset += seg.curve * speedPct * dt * 0.18;

  const offroad = Math.abs(player.offset) > 1.02;
  state.nitro = input.nitro && state.boost > 0.01 && player.speed > MAX_SPEED * 0.25;
  if (state.nitro) state.boost = Math.max(0, state.boost - dt * 0.42);
  if (state.drifting) state.boost = Math.min(1, state.boost + dt * 0.30);

  const topSpeed = MAX_SPEED * car.topFactor * (state.nitro ? 1.17 : 1);
  if (input.throttle) {
    player.speed += (MAX_SPEED / 4.6) * car.accel * dt * (state.nitro ? 1.7 : 1);
  } else {
    player.speed -= (MAX_SPEED / 7) * dt;
  }
  if (input.brake) player.speed -= (MAX_SPEED / 1.15) * dt;
  if (state.drifting) player.speed -= (MAX_SPEED / 16) * dt;
  if (offroad && player.speed > MAX_SPEED * OFFROAD_LIMIT) {
    player.speed -= (MAX_SPEED / 1.5) * dt;
    state.shake = Math.max(state.shake, 0.25);
  }
  player.speed = Math.max(0, Math.min(topSpeed, player.speed));

  const beforeLap = Math.floor(player.progress / state.built.length);
  player.progress += player.speed * dt;
  const afterLap = Math.floor(player.progress / state.built.length);

  for (const rival of state.rivals) stepRival(state, rival, dt);

  // Collisions with a rival the player has just run into.
  for (const rival of state.rivals) {
    const gap = rival.progress - player.progress;
    if (gap < -160 || gap > 420) continue;
    if (!overlap(player.offset, 0.62, rival.offset, 0.62)) continue;
    if (player.speed > rival.speed) {
      player.speed = rival.speed * 0.9;
      state.shake = 1;
      state.sparks = 1;
      state.events.push('crash');
      player.offset += player.offset < rival.offset ? -0.12 : 0.12;
    }
  }

  if (afterLap > beforeLap && player.progress > 0) {
    const lapTime = state.time - state.lapStart;
    if (state.lapStart > 0 || afterLap >= 1) {
      state.lastLap = lapTime;
      state.lapTimes.push(lapTime);
      if (state.bestLap === null || lapTime < state.bestLap) state.bestLap = lapTime;
    }
    state.lapStart = state.time;
    state.lap = Math.min(state.track.laps, afterLap + 1);
    if (afterLap >= state.track.laps) {
      player.finishedAt = state.time;
      state.finished = true;
      state.events.push('finish');
    } else if (afterLap === state.track.laps - 1) {
      state.message = 'FINAL LAP!';
      state.messageAt = state.time;
      state.events.push('finalLap');
    } else {
      state.message = `LAP ${state.lap}`;
      state.messageAt = state.time;
    }
  }

  state.position = ranking(state).indexOf(player) + 1;
  state.shake = Math.max(0, state.shake - dt * 2.4);
  state.sparks = Math.max(0, state.sparks - dt * 3);
}

export function formatTime(seconds) {
  if (seconds === null || seconds === undefined || !isFinite(seconds)) return '--:--.-';
  const m = Math.floor(seconds / 60);
  const s = seconds - m * 60;
  return `${m}:${s.toFixed(1).padStart(4, '0')}`;
}
