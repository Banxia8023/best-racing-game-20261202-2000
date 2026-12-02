// Synthesized sound: an engine note that climbs with speed, countdown
// beeps, a crash thud and a little finish fanfare. No audio files.

export function createAudio() {
  let ctx = null;
  let engineOsc = null;
  let engineGain = null;
  let muted = false;

  function ensure() {
    if (ctx) return true;
    try {
      ctx = new (window.AudioContext || window.webkitAudioContext)();
    } catch {
      return false;
    }
    engineOsc = ctx.createOscillator();
    engineOsc.type = 'sawtooth';
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 900;
    engineGain = ctx.createGain();
    engineGain.gain.value = 0;
    engineOsc.connect(filter).connect(engineGain).connect(ctx.destination);
    engineOsc.start();
    return true;
  }

  function tone(freq, seconds, type = 'sine', volume = 0.16, delay = 0) {
    if (muted || !ensure()) return;
    const start = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(volume, start);
    gain.gain.exponentialRampToValueAtTime(0.001, start + seconds);
    osc.connect(gain).connect(ctx.destination);
    osc.start(start);
    osc.stop(start + seconds + 0.02);
  }

  return {
    unlock() {
      if (ensure() && ctx.state === 'suspended') ctx.resume();
    },
    toggleMute() {
      muted = !muted;
      if (engineGain) engineGain.gain.value = 0;
      return muted;
    },
    engine(speedPct, racing) {
      if (!ctx || muted) return;
      const target = racing ? 0.028 + speedPct * 0.05 : 0;
      engineGain.gain.setTargetAtTime(target, ctx.currentTime, 0.08);
      engineOsc.frequency.setTargetAtTime(55 + speedPct * 210, ctx.currentTime, 0.05);
    },
    beep() { tone(440, 0.18, 'square', 0.10); },
    go() { tone(880, 0.42, 'square', 0.13); },
    crash() {
      tone(82, 0.22, 'triangle', 0.28);
      tone(55, 0.30, 'sine', 0.30, 0.02);
    },
    finalLap() {
      tone(659, 0.16, 'square', 0.10);
      tone(880, 0.24, 'square', 0.10, 0.16);
    },
    fanfare() {
      [523, 659, 784, 1047].forEach((freq, i) => tone(freq, 0.34, 'triangle', 0.16, i * 0.15));
    },
  };
}
