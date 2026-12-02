// Screenshot scenes behind ?shot=cover|start|drift|finish. Each scene
// drives the real race simulation with a simple autopilot — steer for
// the racing line, brake for sharp corners, spend nitro on straights —
// so every frame is a moment a player could actually reach.

import { MAX_SPEED } from './tracks.js';
import { STEP, createRace, curveAhead, stepRace } from './race.js';

export function autopilotInput(state) {
  const curve = curveAhead(state, state.player.progress, 34);
  const speedPct = state.player.speed / MAX_SPEED;
  let targetLane = Math.max(-0.62, Math.min(0.62, -curve * 0.10));
  // Swing around a rival directly ahead instead of rear-ending it.
  for (const rival of state.rivals) {
    const gap = rival.progress - state.player.progress;
    if (gap > 0 && gap < 4600 && Math.abs(rival.offset - state.player.offset) < 0.72) {
      targetLane = rival.offset > 0 ? rival.offset - 0.95 : rival.offset + 0.95;
    }
  }
  targetLane = Math.max(-0.72, Math.min(0.72, targetLane));
  const steer = Math.max(-1, Math.min(1, (targetLane - state.player.offset) * 2.8));
  const sharp = Math.abs(curve) >= 3.6;
  const brake = sharp && speedPct > 0.74;
  return {
    steer,
    throttle: !brake && !(sharp && speedPct > 0.64),
    brake,
    drift: Math.abs(curve) >= 4.4 && speedPct > 0.5 && Math.abs(steer) > 0.35,
    nitro: Math.abs(curve) < 0.8 && state.boost > 0.55 && speedPct > 0.7,
  };
}

function driveUntil(state, done, maxSeconds, tweak) {
  const steps = Math.floor(maxSeconds / STEP);
  for (let i = 0; i < steps; i++) {
    const input = autopilotInput(state);
    if (tweak) tweak(input, state, i);
    stepRace(state, input, STEP);
    if (done(state)) return input;
  }
  return autopilotInput(state);
}

export function stageShot(name, track, car) {
  const state = createRace(track, car);
  if (name === 'start') {
    // Two red lights lit, grid formed, engines revving.
    state.countdown = 1.9;
    return { state, screen: 'race', input: { steer: 0, throttle: true, brake: false, drift: false, nitro: false } };
  }
  if (name === 'drift') {
    const input = driveUntil(state,
      (s) => s.time > 24 && Math.abs(curveAhead(s, s.player.progress, 12)) >= 4.2
        && s.player.speed > MAX_SPEED * 0.52,
      90,
      (inp, s) => { if (s.time > 23) inp.drift = true; });
    input.drift = true;
    if (Math.abs(input.steer) < 0.4) input.steer = curveAhead(state, state.player.progress, 12) > 0 ? 0.8 : -0.8;
    state.drifting = true;
    return { state, screen: 'race', input };
  }
  if (name === 'finish') {
    const input = driveUntil(state, (s) => s.finished, 420);
    return { state, screen: 'results', input };
  }
  // Cover: lap 2, closing on the finish gantry with the field around.
  const input = driveUntil(state,
    (s) => s.player.progress >= s.built.length * 1.945,
    240);
  return { state, screen: 'race', input };
}
