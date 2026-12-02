// STARFALL HARVEST — synthesized sound effects and music.
// One clear job: every beep, boom and bass note, made with WebAudio
// oscillators only. No audio files, no network.
'use strict';

const Sfx = {
  ctx: null,
  muted: false,
  musicTimer: null,
  musicStep: 0,

  ensure() {
    if (!Sfx.ctx) {
      try {
        const AC = window.AudioContext || window.webkitAudioContext;
        Sfx.ctx = new AC();
      } catch (err) {
        Sfx.ctx = null;
      }
    }
    if (Sfx.ctx && Sfx.ctx.state === 'suspended') Sfx.ctx.resume();
    return Sfx.ctx;
  },

  toggleMute() {
    Sfx.muted = !Sfx.muted;
    return Sfx.muted;
  },

  // One short oscillator blip with a pitch slide and an exponential fade.
  blip(freq, endFreq, dur, type, vol) {
    if (Sfx.muted || !Sfx.ensure()) return;
    const t = Sfx.ctx.currentTime;
    const osc = Sfx.ctx.createOscillator();
    const gain = Sfx.ctx.createGain();
    osc.type = type || 'square';
    osc.frequency.setValueAtTime(freq, t);
    if (endFreq && endFreq !== freq) osc.frequency.exponentialRampToValueAtTime(Math.max(1, endFreq), t + dur);
    gain.gain.setValueAtTime(vol || 0.12, t);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(gain).connect(Sfx.ctx.destination);
    osc.start(t);
    osc.stop(t + dur + 0.02);
  },

  noise(dur, vol, lowpass) {
    if (Sfx.muted || !Sfx.ensure()) return;
    const t = Sfx.ctx.currentTime;
    const len = Math.max(1, Math.floor(Sfx.ctx.sampleRate * dur));
    const buffer = Sfx.ctx.createBuffer(1, len, Sfx.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = Sfx.ctx.createBufferSource();
    src.buffer = buffer;
    const filter = Sfx.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = lowpass || 1200;
    const gain = Sfx.ctx.createGain();
    gain.gain.setValueAtTime(vol || 0.2, t);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(filter).connect(gain).connect(Sfx.ctx.destination);
    src.start(t);
  },

  shoot() { Sfx.blip(880, 320, 0.09, 'square', 0.06); },
  catchShard(combo) {
    const base = 520 + Math.min(combo, 24) * 22;
    Sfx.blip(base, base * 1.5, 0.1, 'sine', 0.14);
  },
  meteorHit() { Sfx.noise(0.28, 0.25, 900); Sfx.blip(160, 40, 0.3, 'sawtooth', 0.16); },
  playerHit() { Sfx.noise(0.4, 0.3, 700); Sfx.blip(220, 50, 0.4, 'sawtooth', 0.2); },
  powerup() {
    Sfx.blip(660, 660, 0.08, 'sine', 0.14);
    setTimeout(() => Sfx.blip(990, 990, 0.12, 'sine', 0.14), 70);
  },
  waveClear() {
    [523, 659, 784, 1047].forEach((f, i) => setTimeout(() => Sfx.blip(f, f, 0.14, 'triangle', 0.15), i * 90));
  },
  gameOver() {
    [392, 330, 262, 196].forEach((f, i) => setTimeout(() => Sfx.blip(f, f * 0.94, 0.22, 'triangle', 0.16), i * 160));
  },
  comboLost() { Sfx.blip(300, 140, 0.16, 'sine', 0.08); },

  // Tiny bass + sparkle loop: 8 steps, scheduled ahead every 240 ms.
  startMusic() {
    if (!Sfx.ensure() || Sfx.musicTimer) return;
    const bass = [55, 0, 65.4, 0, 49, 0, 58.3, 73.4];
    const spark = [880, 0, 1047, 0, 1319, 0, 1047, 1175];
    Sfx.musicTimer = setInterval(() => {
      if (Sfx.muted || !Sfx.ctx) return;
      const step = Sfx.musicStep % 8;
      if (bass[step]) Sfx.blip(bass[step], bass[step], 0.22, 'triangle', 0.10);
      if (spark[step]) Sfx.blip(spark[step], spark[step], 0.12, 'sine', 0.035);
      Sfx.musicStep++;
    }, 240);
  },

  stopMusic() {
    if (Sfx.musicTimer) { clearInterval(Sfx.musicTimer); Sfx.musicTimer = null; }
  }
};
