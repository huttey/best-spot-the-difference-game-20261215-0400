// WebAudio sound bank: every sound is synthesised, no audio files, no network.
export class SoundBank {
  constructor() {
    this.ctx = null;
    this.muted = false;
  }
  ensureContext() {
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) this.ctx = new AC();
    }
    if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume();
    return this.ctx;
  }
  tone(freq, startOffset, duration, type, gainValue) {
    const ctx = this.ensureContext();
    if (!ctx || this.muted) return;
    const t = ctx.currentTime + startOffset;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type || 'sine';
    osc.frequency.setValueAtTime(freq, t);
    gain.gain.setValueAtTime(gainValue || 0.12, t);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + duration);
    osc.connect(gain).connect(ctx.destination);
    osc.start(t);
    osc.stop(t + duration + 0.02);
  }
  playFind(streak) {
    const base = 660 + Math.min(streak, 8) * 45;
    this.tone(base, 0, 0.16, 'sine', 0.14);
    this.tone(base * 1.25, 0.07, 0.18, 'sine', 0.12);
    this.tone(base * 1.5, 0.14, 0.24, 'triangle', 0.12);
  }
  playMistake() {
    this.tone(140, 0, 0.22, 'sawtooth', 0.07);
    this.tone(98, 0.05, 0.26, 'sine', 0.14);
  }
  playHint() {
    this.tone(880, 0, 0.12, 'triangle', 0.1);
    this.tone(1174, 0.1, 0.18, 'triangle', 0.1);
  }
  playComplete() {
    [523, 659, 784, 1046, 1318].forEach((f, i) => this.tone(f, i * 0.11, 0.34, 'triangle', 0.13));
  }
  playTick() { this.tone(1200, 0, 0.05, 'square', 0.04); }
  playSelect() { this.tone(740, 0, 0.08, 'triangle', 0.07); }
  toggleMute() {
    this.muted = !this.muted;
    return this.muted;
  }
}
