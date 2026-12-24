// audio.js — every sound is synthesised live with WebAudio: soft footsteps,
// the cart bell, pickup chimes, a small quest fanfare, and a looping bed of
// wind and distant birds. No audio files, nothing fetched.

export function createValeAudio() {
  let ctx = null, master = null, ambientStarted = false;

  function ensureContext() {
    if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return ctx; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = 0.5;
    master.connect(ctx.destination);
    return ctx;
  }

  function tone(freq, dur, type, gain, when, slideTo) {
    if (!ensureContext()) return;
    const t0 = ctx.currentTime + (when || 0);
    const osc = ctx.createOscillator();
    const env = ctx.createGain();
    osc.type = type || 'sine';
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
    env.gain.setValueAtTime(0, t0);
    env.gain.linearRampToValueAtTime(gain || 0.16, t0 + 0.015);
    env.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(env); env.connect(master);
    osc.start(t0); osc.stop(t0 + dur + 0.05);
  }

  function noiseBurst(dur, filterFreq, gain, when) {
    if (!ensureContext()) return;
    const t0 = ctx.currentTime + (when || 0);
    const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
    const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = ctx.createBufferSource(); src.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass'; filter.frequency.value = filterFreq;
    const env = ctx.createGain(); env.gain.value = gain;
    src.connect(filter); filter.connect(env); env.connect(master);
    src.start(t0);
  }

  return {
    unlock() { ensureContext(); },
    footstep(onRoad) { noiseBurst(0.09, onRoad ? 900 : 520, 0.10); },
    cartRumble(speed) { if (speed > 60) noiseBurst(0.14, 300 + speed, 0.045); },
    bell() { tone(1568, 0.5, 'sine', 0.14); tone(2093, 0.38, 'sine', 0.08); tone(1568, 0.5, 'sine', 0.11, 0.16); },
    pickup() { tone(880, 0.16, 'triangle', 0.16); tone(1318, 0.24, 'triangle', 0.16, 0.09); },
    tokenChime() { tone(1568, 0.2, 'sine', 0.13); tone(2093, 0.3, 'sine', 0.11, 0.07); },
    stampThump() { tone(196, 0.22, 'sine', 0.22, 0, 98); noiseBurst(0.08, 700, 0.08); },
    delivered() {
      [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.34, 'triangle', 0.17, i * 0.11));
      tone(1318, 0.5, 'triangle', 0.14, 0.46);
    },
    valeMasterFanfare() {
      [392, 523, 659, 784, 1046, 784, 1046, 1318].forEach((f, i) => tone(f, 0.42, 'triangle', 0.17, i * 0.15));
    },
    uiClick() { tone(660, 0.07, 'triangle', 0.08); },
    startAmbient() {
      if (!ensureContext() || ambientStarted) return;
      ambientStarted = true;
      // Wind: looping filtered noise breathing slowly.
      const len = ctx.sampleRate * 4;
      const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      let last = 0;
      for (let i = 0; i < len; i++) {
        const white = Math.random() * 2 - 1;
        last = last * 0.97 + white * 0.03;
        data[i] = last * 3.2;
      }
      const src = ctx.createBufferSource();
      src.buffer = buffer; src.loop = true;
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass'; filter.frequency.value = 420;
      const gain = ctx.createGain(); gain.gain.value = 0.05;
      const lfo = ctx.createOscillator(); lfo.frequency.value = 0.07;
      const lfoGain = ctx.createGain(); lfoGain.gain.value = 0.025;
      lfo.connect(lfoGain); lfoGain.connect(gain.gain);
      src.connect(filter); filter.connect(gain); gain.connect(master);
      src.start(); lfo.start();
      // Occasional distant birdsong: two-note chirps at random.
      const chirp = () => {
        if (!ctx) return;
        const base = 2200 + Math.random() * 900;
        tone(base, 0.11, 'sine', 0.028, 0, base * 1.24);
        tone(base * 1.12, 0.13, 'sine', 0.024, 0.16, base * 0.92);
        setTimeout(chirp, 2600 + Math.random() * 6500);
      };
      setTimeout(chirp, 1400);
    },
  };
}
