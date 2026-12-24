/* ============================================================
   PERJUANGAN SEMUT — SUARA & MUSIK (WebAudio, tanpa file audio)
   ============================================================ */

const Sound = {
  ctx: null,
  master: null,
  sfxBus: null,
  musicBus: null,
  sfxOn: true,
  musicOn: true,
  _musicTimer: null,
  _step: 0,
  _thunderCd: 0,

  init() {
    if (this.ctx) return;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    try {
      this.ctx = new AC();
      this.master = this.ctx.createGain();
      this.master.gain.value = 0.85;
      this.master.connect(this.ctx.destination);

      this.sfxBus = this.ctx.createGain();
      this.sfxBus.gain.value = 0.55;
      this.sfxBus.connect(this.master);

      this.musicBus = this.ctx.createGain();
      this.musicBus.gain.value = 0.14;
      this.musicBus.connect(this.master);
    } catch (e) {
      this.ctx = null;
    }
  },

  unlock() {
    this.init();
    if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
    if (this.musicOn) this.startMusic();
  },

  setSfx(on) { this.sfxOn = !!on; },
  setMusic(on) {
    this.musicOn = !!on;
    if (on) this.startMusic();
    else this.stopMusic();
  },

  _tone(freq, dur, type = 'sine', vol = 0.2, when = 0, bus = 'sfx', slideTo = null) {
    if (!this.ctx) return;
    const t0 = this.ctx.currentTime + when;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
    gain.gain.setValueAtTime(0.0001, t0);
    gain.gain.exponentialRampToValueAtTime(vol, t0 + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(gain);
    gain.connect(bus === 'music' ? this.musicBus : this.sfxBus);
    osc.start(t0);
    osc.stop(t0 + dur + 0.03);
  },

  _noise(dur, vol = 0.2, when = 0, freq = 1200) {
    if (!this.ctx) return;
    const t0 = this.ctx.currentTime + when;
    const len = Math.max(1, Math.floor(this.ctx.sampleRate * dur));
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    const filt = this.ctx.createBiquadFilter();
    filt.type = 'bandpass';
    filt.frequency.value = freq;
    const g = this.ctx.createGain();
    g.gain.value = vol;
    src.connect(filt); filt.connect(g); g.connect(this.sfxBus);
    src.start(t0);
  },

  play(name) {
    if (!this.sfxOn) return;
    this.init();
    if (!this.ctx) return;
    if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
    switch (name) {
      case 'click': this._tone(620, 0.05, 'triangle', 0.14); break;
      case 'pickup': this._tone(520, 0.08, 'sine', 0.2, 0, 'sfx', 860); break;
      case 'deposit':
        this._tone(660, 0.08, 'triangle', 0.18);
        this._tone(880, 0.1, 'triangle', 0.18, 0.06);
        this._tone(1175, 0.16, 'triangle', 0.16, 0.12);
        break;
      case 'bite': this._tone(240, 0.08, 'square', 0.1, 0, 'sfx', 110); this._noise(0.05, 0.12, 0, 2200); break;
      case 'swipe': this._tone(190, 0.06, 'triangle', 0.08, 0, 'sfx', 120); break;
      case 'hit': this._tone(150, 0.12, 'sawtooth', 0.14, 0, 'sfx', 70); this._noise(0.07, 0.16, 0, 900); break;
      case 'hurt': this._tone(300, 0.18, 'sawtooth', 0.14, 0, 'sfx', 110); break;
      case 'die':
        this._tone(400, 0.1, 'triangle', 0.16, 0, 'sfx', 200);
        this._tone(200, 0.22, 'triangle', 0.14, 0.08, 'sfx', 90);
        break;
      case 'hatch':
        this._tone(700, 0.08, 'sine', 0.18, 0, 'sfx', 1000);
        this._tone(1050, 0.14, 'sine', 0.16, 0.08);
        break;
      case 'purchase':
        this._tone(784, 0.09, 'triangle', 0.18);
        this._tone(1047, 0.2, 'triangle', 0.18, 0.08);
        break;
      case 'error': this._tone(180, 0.14, 'sawtooth', 0.1, 0, 'sfx', 120); break;
      case 'alarm':
        this._tone(520, 0.16, 'square', 0.09); this._tone(392, 0.2, 'square', 0.09, 0.2);
        this._tone(520, 0.16, 'square', 0.09, 0.42); break;
      case 'horn':
        this._tone(196, 0.5, 'sawtooth', 0.09, 0, 'sfx', 146);
        this._tone(233, 0.5, 'sawtooth', 0.07, 0.05, 'sfx', 174);
        break;
      case 'success':
        [523, 659, 784, 1047].forEach((f, i) => this._tone(f, 0.18, 'triangle', 0.18, i * 0.07));
        break;
      case 'victory':
        [523, 659, 784, 1047, 1319, 1568, 2093].forEach((f, i) => this._tone(f, 0.3, 'triangle', 0.18, i * 0.1));
        break;
      case 'wash': this._tone(340, 0.2, 'sine', 0.1, 0, 'sfx', 140); break;
      case 'heal':
        this._tone(660, 0.1, 'sine', 0.12);
        this._tone(880, 0.16, 'sine', 0.12, 0.08);
        break;
      case 'thunder': this._noise(0.7, 0.28, 0, 160); break;
      case 'levelup':
        [523, 659, 784, 1047, 1319, 1568].forEach((f, i) => this._tone(f, 0.28, 'triangle', 0.18, i * 0.09));
        break;
      default: this._tone(500, 0.06, 'sine', 0.1);
    }
  },

  /* ---------- Musik latar ceria (pentatonik) ---------- */
  startMusic() {
    this.init();
    if (!this.ctx || this._musicTimer || !this.musicOn) return;
    if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
    this._step = 0;
    const STEP = 0.32;
    const NOTE = {
      C3: 130.81, A2: 110.0, F2: 87.31, G2: 98.0, D3: 146.83,
      C4: 261.63, D4: 293.66, E4: 329.63, G4: 392.0, A4: 440.0,
      C5: 523.25, D5: 587.33, E5: 659.25, G5: 783.99, A5: 880.0
    };
    const MELODY = [
      'C5', 'A4', 'G4', 'A4', 'C5', null, 'D5', 'C5',
      'A4', 'G4', 'E4', 'G4', 'A4', null, 'G4', null,
      'E4', 'G4', 'A4', 'C5', 'D5', 'C5', 'A4', 'G4',
      'A4', 'C5', 'A4', 'G4', 'E4', 'D4', 'C4', null
    ];
    const BASS = ['C3', 'A2', 'F2', 'G2'];
    const CHORD = {
      C3: ['E4', 'G4'], A2: ['C4', 'E4'], F2: ['A4', 'C5'], G2: ['D4', 'G4']
    };

    this._musicTimer = setInterval(() => {
      if (!this.ctx || !this.musicOn) return;
      if (this.ctx.state !== 'running') return;
      const s = this._step % 32;
      if (s % 8 === 0) {
        const b = BASS[(s / 8) % 4];
        this._tone(NOTE[b], 2.0, 'sine', 0.5, 0, 'music');
        CHORD[b].forEach((n, i) => this._tone(NOTE[n], 1.7, 'triangle', 0.09, 0.02 + i * 0.03, 'music'));
      }
      const m = MELODY[s];
      if (m) {
        this._tone(NOTE[m], 0.42, 'triangle', 0.22, 0, 'music');
        this._tone(NOTE[m] * 2, 0.25, 'sine', 0.05, 0, 'music');
      }
      if (s % 4 === 2) this._tone(NOTE['C5'] * 0.5, 0.06, 'square', 0.05, 0, 'music');
      this._step++;
    }, STEP * 1000);
  },

  stopMusic() {
    if (this._musicTimer) {
      clearInterval(this._musicTimer);
      this._musicTimer = null;
    }
  }
};
