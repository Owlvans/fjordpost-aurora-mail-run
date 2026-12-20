// All sound is synthesised: a puttering radial engine, wind over the
// wing, ring chimes, a stall horn and the thump of a firm arrival.
export class FjordAudio {
  constructor() { this.ctx = null; this.muted = false; }
  ensure() {
    if (this.ctx || this.muted) return;
    try {
      this.ctx = new (window.AudioContext || window.webkitAudioContext)();
      const c = this.ctx;
      this.master = c.createGain(); this.master.gain.value = 0.5; this.master.connect(c.destination);
      this.engineOsc = c.createOscillator(); this.engineOsc.type = 'sawtooth';
      this.engineFilter = c.createBiquadFilter(); this.engineFilter.type = 'lowpass'; this.engineFilter.frequency.value = 420;
      this.engineGain = c.createGain(); this.engineGain.gain.value = 0;
      this.engineOsc.connect(this.engineFilter).connect(this.engineGain).connect(this.master);
      this.engineOsc.start();
      const len = c.sampleRate * 2, buf = c.createBuffer(1, len, c.sampleRate), d = buf.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
      this.wind = c.createBufferSource(); this.wind.buffer = buf; this.wind.loop = true;
      this.windFilter = c.createBiquadFilter(); this.windFilter.type = 'bandpass'; this.windFilter.frequency.value = 700;
      this.windGain = c.createGain(); this.windGain.gain.value = 0;
      this.wind.connect(this.windFilter).connect(this.windGain).connect(this.master);
      this.wind.start();
    } catch { this.ctx = null; }
  }
  update(plane, rain) {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    this.engineOsc.frequency.setTargetAtTime(52 + plane.throttle * 88 + plane.speedKt * 0.22, t, 0.08);
    this.engineGain.gain.setTargetAtTime(plane.crashed ? 0 : 0.035 + plane.throttle * 0.075, t, 0.1);
    this.windGain.gain.setTargetAtTime(Math.min(0.16, plane.speedKt / 900) + rain * 0.05, t, 0.2);
    this.windFilter.frequency.setTargetAtTime(480 + plane.speedKt * 6, t, 0.2);
  }
  tone(freq, dur = 0.18, type = 'sine', gain = 0.16, slide = 0) {
    if (!this.ctx || this.muted) return;
    const c = this.ctx, o = c.createOscillator(), g = c.createGain(), t = c.currentTime;
    o.type = type; o.frequency.setValueAtTime(freq, t);
    if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, freq + slide), t + dur);
    g.gain.setValueAtTime(gain, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    o.connect(g).connect(this.master); o.start(t); o.stop(t + dur + 0.02);
  }
  chime(centre) { this.tone(centre ? 1318 : 880, 0.28, 'sine', 0.18); if (centre) setTimeout(() => this.tone(1760, 0.34, 'sine', 0.16), 90); }
  thump(hard) { this.tone(hard ? 58 : 84, 0.32, 'sine', 0.34, -34); }
  horn() { this.tone(392, 0.16, 'square', 0.05); }
  click() { this.tone(660, 0.07, 'triangle', 0.1); }
  toggleMute() { this.muted = !this.muted; if (this.master) this.master.gain.value = this.muted ? 0 : 0.5; return this.muted; }
}
