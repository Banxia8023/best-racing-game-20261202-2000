// Aurora Apex boot and screen flow: menu, countdown race, pause and
// results, on a fixed-step simulation with a canvas renderer.

import { TRACKS, MAX_SPEED } from './tracks.js';
import { PLAYER_CARS } from './cars.js';
import { STEP, createRace, stepRace } from './race.js';
import { renderScene } from './render.js';
import { drawCountdown, drawHud, drawMenu, drawPause, drawResults, menuLayout } from './hud.js';
import { createInput } from './input.js';
import { createAudio } from './audio.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const status = document.getElementById('status');
const input = createInput(canvas);
const audio = createAudio();

let width = 1280;
let height = 720;
function resize() {
  const scale = Math.min(window.devicePixelRatio || 1, 2);
  width = window.innerWidth;
  height = window.innerHeight;
  canvas.width = Math.round(width * scale);
  canvas.height = Math.round(height * scale);
  ctx.setTransform(scale, 0, 0, scale, 0, 0);
}
window.addEventListener('resize', resize);
resize();

let trackIndex = 0;
let carIndex = 0;
let screen = 'menu';
let state = createRace(TRACKS[trackIndex], PLAYER_CARS[carIndex]);

// A gentle attract mode behind the menu: the field cruising mid-circuit.
function attractSetup(race) {
  race.countdown = 0;
  race.player.progress = race.built.length * 0.32;
  race.player.speed = MAX_SPEED * 0.62;
  race.rivals.forEach((rival, i) => {
    rival.progress = race.player.progress + 3200 + i * 2600;
    rival.speed = MAX_SPEED * 0.6;
  });
}
attractSetup(state);

const shotName = new URLSearchParams(window.location.search).get('shot');
let shotInput = null;
if (shotName) {
  const staged = stageShot(shotName, TRACKS[0], PLAYER_CARS[0]);
  state = staged.state;
  screen = staged.screen;
  shotInput = staged.input;
  status.textContent = `Aurora Apex screenshot scene ${shotName}: lap ${state.lap}, position ${state.position} of 8`;
}

function startRace() {
  state = createRace(TRACKS[trackIndex], PLAYER_CARS[carIndex]);
  screen = 'race';
  audio.unlock();
  status.textContent = `Race started at ${TRACKS[trackIndex].name}, 3 laps`;
}

function toMenu() {
  state = createRace(TRACKS[trackIndex], PLAYER_CARS[carIndex]);
  attractSetup(state);
  screen = 'menu';
}

function handleTaps() {
  for (const tap of input.takeTaps()) {
    if (tap === 'mute') {
      status.textContent = audio.toggleMute() ? 'Sound muted' : 'Sound on';
      continue;
    }
    if (screen === 'menu') {
      if (tap === 'confirm') startRace();
      else if (tap === 'left') trackIndex = (trackIndex + TRACKS.length - 1) % TRACKS.length;
      else if (tap === 'right') trackIndex = (trackIndex + 1) % TRACKS.length;
      else if (tap === 'up') carIndex = (carIndex + PLAYER_CARS.length - 1) % PLAYER_CARS.length;
      else if (tap === 'down') carIndex = (carIndex + 1) % PLAYER_CARS.length;
      else if (tap && tap.kind === 'click') {
        const layout = menuLayout(width, height);
        const px = tap.x * width, py = tap.y * height;
        const inside = (r) => px >= r.x && px <= r.x + r.w && py >= r.y && py <= r.y + r.h;
        layout.tracks.forEach((r, i) => { if (inside(r)) trackIndex = i; });
        layout.cars.forEach((r, i) => { if (inside(r)) carIndex = i; });
        if (inside(layout.start)) startRace();
      }
      if (screen === 'menu') {
        state = createRace(TRACKS[trackIndex], PLAYER_CARS[carIndex]);
        attractSetup(state);
      }
    } else if (screen === 'race') {
      if (tap === 'pause') screen = 'pause';
      else if (tap === 'back') toMenu();
      else if (tap === 'restart') startRace();
    } else if (screen === 'pause') {
      if (tap === 'pause' || tap === 'confirm') screen = 'race';
      else if (tap === 'back') toMenu();
      else if (tap === 'restart') startRace();
    } else if (screen === 'results') {
      if (tap === 'confirm' || tap === 'restart') startRace();
      else if (tap === 'back') toMenu();
    }
  }
}

let last = performance.now();
let accumulator = 0;
let elapsed = 0;

function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(0.1, (now - last) / 1000);
  last = now;
  elapsed += dt;
  if (!shotName) handleTaps();

  const drive = shotInput || input.drive();
  if (screen === 'menu') {
    // Attract mode: cruise the circuit behind the menu panels.
    accumulator += dt;
    while (accumulator >= STEP) {
      stepRace(state, { steer: 0, throttle: true, brake: false, drift: false, nitro: false }, STEP);
      accumulator -= STEP;
    }
    renderScene(ctx, width, height, state, { steer: 0, brake: false }, elapsed);
    drawMenu(ctx, width, height, TRACKS, PLAYER_CARS, trackIndex, carIndex, state, elapsed);
    audio.engine(0, false);
    return;
  }

  if (screen === 'race' && !shotName) {
    accumulator += dt;
    while (accumulator >= STEP) {
      stepRace(state, drive, STEP);
      accumulator -= STEP;
      for (const event of state.events) {
        if (event === 'beep') audio.beep();
        else if (event === 'go') audio.go();
        else if (event === 'crash') audio.crash();
        else if (event === 'finalLap') audio.finalLap();
        else if (event === 'finish') {
          audio.fanfare();
          screen = 'results';
          status.textContent = `Finished in position ${state.position} of 8`;
        }
      }
    }
  }

  renderScene(ctx, width, height, state, drive, elapsed);
  if (screen === 'race' || screen === 'pause') {
    drawHud(ctx, width, height, state, state.time);
    if (state.countdown > 0) drawCountdown(ctx, width, height, state);
  }
  if (screen === 'pause') drawPause(ctx, width, height);
  if (screen === 'results') drawResults(ctx, width, height, state);
  audio.engine(state.player.speed / MAX_SPEED, screen === 'race' && !shotName);
}

requestAnimationFrame(frame);
