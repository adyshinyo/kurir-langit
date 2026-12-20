// Suara Kurir Langit: mesin, angin, peringatan, ring, mendarat, confetti,
// plus suara ATC dan pilot lewat speechSynthesis (pitch sesuai pilot).

export class FlightAudio {
  constructor() {
    this.ctx = null;
    this.enabled = true;
    this.voiceEnabled = true;
    this.engineOsc = null;
    this.engineGain = null;
    this.windGain = null;
  }

  ensureStarted() {
    if (this.ctx || !this.enabled) return;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    this.ctx = new AC();
    // Mesin: dua osilator rendah + gain mengikuti throttle.
    this.engineGain = this.ctx.createGain();
    this.engineGain.gain.value = 0;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 520;
    this.engineOsc = this.ctx.createOscillator();
    this.engineOsc.type = 'sawtooth';
    this.engineOsc.frequency.value = 72;
    const sub = this.ctx.createOscillator();
    sub.type = 'triangle';
    sub.frequency.value = 36;
    this.engineOsc.connect(filter);
    sub.connect(filter);
    filter.connect(this.engineGain).connect(this.ctx.destination);
    this.engineOsc.start();
    sub.start();
    // Angin: noise putih disaring, gain mengikuti kecepatan.
    const len = this.ctx.sampleRate * 2;
    const buffer = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    const noise = this.ctx.createBufferSource();
    noise.buffer = buffer;
    noise.loop = true;
    const band = this.ctx.createBiquadFilter();
    band.type = 'bandpass';
    band.frequency.value = 900;
    band.Q.value = 0.6;
    this.windGain = this.ctx.createGain();
    this.windGain.gain.value = 0;
    noise.connect(band).connect(this.windGain).connect(this.ctx.destination);
    noise.start();
  }

  setFlightSound(throttle, speed, flying, gust = 0) {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    const engine = flying ? 0.035 + throttle * 0.05 : 0;
    this.engineGain.gain.setTargetAtTime(engine, t, 0.12);
    this.engineOsc.frequency.setTargetAtTime(58 + throttle * 95 + speed * 0.12, t, 0.12);
    this.windGain.gain.setTargetAtTime(flying ? Math.min(0.09, speed / 4200 + Math.abs(gust) / 900) : 0, t, 0.2);
  }

  tone(freq, dur = 0.14, type = 'sine', gain = 0.08, when = 0, slideTo = null) {
    if (!this.ctx || !this.enabled) return;
    const t0 = this.ctx.currentTime + when;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
    g.gain.setValueAtTime(gain, t0);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(g).connect(this.ctx.destination);
    osc.start(t0);
    osc.stop(t0 + dur + 0.02);
  }

  click() { this.tone(660, 0.06, 'triangle', 0.05); }
  ringChime() { this.tone(880, 0.16, 'sine', 0.09); this.tone(1320, 0.22, 'sine', 0.07, 0.07); }
  stormHit() { this.tone(140, 0.35, 'sawtooth', 0.12, 0, 55); this.tone(90, 0.4, 'square', 0.06, 0.03, 45); }
  warning() { this.tone(980, 0.1, 'square', 0.045); this.tone(980, 0.1, 'square', 0.045, 0.14); }
  touchdown(smooth) {
    this.tone(smooth ? 220 : 110, 0.3, 'triangle', 0.12, 0, 60);
    if (smooth) [523, 659, 784, 1046].forEach((f, i) => this.tone(f, 0.24, 'triangle', 0.07, 0.12 + i * 0.11));
  }
  crash() { this.tone(180, 0.6, 'sawtooth', 0.14, 0, 40); }
  fanfare() { [392, 523, 659, 784].forEach((f, i) => this.tone(f, 0.3, 'triangle', 0.08, i * 0.13)); }

  speak(text, pitch = 1, rate = 1) {
    if (!this.voiceEnabled || !('speechSynthesis' in window)) return;
    try {
      const u = new SpeechSynthesisUtterance(text);
      u.lang = 'id-ID';
      u.pitch = pitch;
      u.rate = rate;
      u.volume = 0.85;
      const voices = window.speechSynthesis.getVoices();
      const idVoice = voices.find((v) => v.lang && v.lang.toLowerCase().startsWith('id'));
      if (idVoice) u.voice = idVoice;
      window.speechSynthesis.cancel();
      window.speechSynthesis.speak(u);
    } catch { /* suara opsional */ }
  }

  startMusic() {
    this.ensureStarted();
    if (!this.ctx || this.musicTimer) return;
    const chords = [[261.6, 329.6, 392], [220, 261.6, 329.6], [174.6, 220, 261.6], [196, 246.9, 293.7]];
    let i = 0;
    const play = () => { chords[i % 4].forEach((f) => this.tone(f, 2.6, 'triangle', 0.018)); i++; };
    play();
    this.musicTimer = setInterval(play, 2600);
  }
  stopMusic() { if (this.musicTimer) { clearInterval(this.musicTimer); this.musicTimer = null; } }

  speakAtc(text) {
    // Radio ATC: bunyi squelch dulu, baru suara menara.
    this.ensureStarted();
    this.tone(1240, 0.07, 'square', 0.035);
    this.tone(880, 0.06, 'square', 0.03, 0.09);
    setTimeout(() => this.speak(text, 0.8, 0.98), 180);
  }
  speakPilot(pilot, text) { this.speak(text, pilot.voicePitch, pilot.voiceRate); }
}
