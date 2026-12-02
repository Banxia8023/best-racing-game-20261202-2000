// Keyboard and mouse input. Held keys drive the car; taps are queued
// as named actions for the menu and pause screens.

export function createInput(canvas) {
  const held = new Set();
  const taps = [];
  let mouseSteer = 0;
  let mouseDown = false;

  const actionFor = (code) => ({
    Enter: 'confirm', NumpadEnter: 'confirm',
    Escape: 'back', KeyP: 'pause', KeyM: 'mute', KeyR: 'restart',
    ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right',
    ArrowUp: 'up', KeyW: 'up', ArrowDown: 'down', KeyS: 'down',
  })[code];

  window.addEventListener('keydown', (event) => {
    if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Space'].includes(event.code)) {
      event.preventDefault();
    }
    if (!event.repeat) {
      const action = actionFor(event.code);
      if (action) taps.push(action);
    }
    held.add(event.code);
  });
  window.addEventListener('keyup', (event) => held.delete(event.code));
  window.addEventListener('blur', () => held.clear());

  canvas.addEventListener('pointermove', (event) => {
    const rect = canvas.getBoundingClientRect();
    const x = (event.clientX - rect.left) / rect.width;
    mouseSteer = Math.max(-1, Math.min(1, (x - 0.5) * 2.6));
  });
  canvas.addEventListener('pointerdown', (event) => {
    mouseDown = true;
    const rect = canvas.getBoundingClientRect();
    taps.push({
      kind: 'click',
      x: (event.clientX - rect.left) / rect.width,
      y: (event.clientY - rect.top) / rect.height,
    });
  });
  window.addEventListener('pointerup', () => { mouseDown = false; });

  return {
    drive() {
      let steer = 0;
      if (held.has('ArrowLeft') || held.has('KeyA')) steer -= 1;
      if (held.has('ArrowRight') || held.has('KeyD')) steer += 1;
      if (steer === 0 && mouseDown) steer = mouseSteer;
      return {
        steer,
        throttle: held.has('ArrowUp') || held.has('KeyW') || mouseDown,
        brake: held.has('ArrowDown') || held.has('KeyS'),
        drift: held.has('Space'),
        nitro: held.has('ShiftLeft') || held.has('ShiftRight') || held.has('KeyE'),
      };
    },
    takeTaps() {
      return taps.splice(0, taps.length);
    },
  };
}
