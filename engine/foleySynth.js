// engine/foleySynth.js — Genre-Matched Musical Foley Synthesizer
// Zero external samples, zero "piano-lesson" drills. Every pocket world speaks in its own authentic
// sonic texture (pixel earth crunches, blueprint elevator relays, glacier ice cracks, walnut board
// slides, ceramic pyramid chimes, brass apothecary weights, clockwork cogs, deep-sea ballast bubbles).

export function midiToHz(note) {
  return 440 * Math.pow(2, (note - 69) / 12);
}

export class FoleySynth {
  constructor() {
    this.ctx = null;
    this.out = null;
    this.reverbSend = null;
    this.noiseBuf = null;
  }

  async unlock() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      this.ctx = new AudioCtx({ latencyHint: 'interactive' });

      const comp = this.ctx.createDynamicsCompressor();
      comp.threshold.value = -14;
      comp.ratio.value = 4;

      const master = this.ctx.createGain();
      master.gain.value = 0.8;

      const conv = this.ctx.createConvolver();
      conv.buffer = this._makeImpulse(0.95, 3.2);
      this.reverbSend = this.ctx.createGain();
      this.reverbSend.gain.value = 0.18;

      this.reverbSend.connect(conv);
      conv.connect(comp);
      comp.connect(master);
      master.connect(this.ctx.destination);

      this.out = comp;
      this.noiseBuf = this._makeNoise(0.6);
    }
    if (this.ctx.state === 'suspended') {
      await this.ctx.resume();
    }
  }

  _makeImpulse(sec, decay) {
    const sr = this.ctx.sampleRate;
    const len = Math.floor(sr * sec);
    const buf = this.ctx.createBuffer(2, len, sr);
    for (let c = 0; c < 2; c++) {
      const ch = buf.getChannelData(c);
      for (let i = 0; i < len; i++) {
        ch[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, decay);
      }
    }
    return buf;
  }

  _makeNoise(sec) {
    const sr = this.ctx.sampleRate;
    const len = Math.floor(sr * sec);
    const buf = this.ctx.createBuffer(1, len, sr);
    const ch = buf.getChannelData(0);
    for (let i = 0; i < len; i++) ch[i] = Math.random() * 2 - 1;
    return buf;
  }

  _tone(type, freqStart, freqEnd, dur, gainPeak, opts = {}) {
    if (!this.ctx) return;
    const t0 = this.ctx.currentTime + (opts.delay || 0);
    const osc = this.ctx.createOscillator();
    osc.type = type;
    osc.frequency.setValueAtTime(freqStart, t0);
    if (freqEnd && freqEnd !== freqStart) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(24, freqEnd), t0 + dur);
    }

    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.linearRampToValueAtTime(gainPeak, t0 + (opts.attack || 0.005));
    g.gain.exponentialRampToValueAtTime(0.0005, t0 + dur);

    if (opts.filterFreq) {
      const f = this.ctx.createBiquadFilter();
      f.type = opts.filterType || 'lowpass';
      f.frequency.setValueAtTime(opts.filterFreq, t0);
      osc.connect(f);
      f.connect(g);
    } else {
      osc.connect(g);
    }

    g.connect(this.out);
    if (opts.wet) g.connect(this.reverbSend);
    osc.start(t0);
    osc.stop(t0 + dur + 0.02);
  }

  _noise(dur, gainPeak, filterType, freq, q = 1.8, delay = 0) {
    if (!this.ctx || !this.noiseBuf) return;
    const t0 = this.ctx.currentTime + delay;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuf;

    const f = this.ctx.createBiquadFilter();
    f.type = filterType;
    f.frequency.setValueAtTime(freq, t0);
    f.Q.value = q;

    const g = this.ctx.createGain();
    g.gain.setValueAtTime(gainPeak, t0);
    g.gain.exponentialRampToValueAtTime(0.0005, t0 + dur);

    src.connect(f);
    f.connect(g);
    g.connect(this.out);
    src.start(t0);
    src.stop(t0 + dur + 0.02);
  }

  // --- CHAPTER 02 FOLEY (Earth, Blueprint Lift, Glacier Ice, Granite Vault) ---

  playSurfaceStep(colNorm) {
    const f = 220 + colNorm * 140;
    this._tone('triangle', f, f * 0.72, 0.075, 0.14);
    this._noise(0.04, 0.07, 'bandpass', 1400, 2.2);
  }

  playDigCrunch(depth) {
    // Pitches deeper into the earth with each foot dug!
    const base = Math.max(72, 195 - depth * 22);
    this._tone('square', base, base * 0.55, 0.11, 0.15, { filterFreq: 680 });
    this._noise(0.085, 0.18, 'bandpass', Math.max(420, 1300 - depth * 140), 1.6);
  }

  playFossilPickup() {
    [587.3, 880, 1174.7].forEach((hz, i) => {
      this._tone('triangle', hz, hz, 0.28, 0.16, { delay: i * 0.055, wet: true });
    });
  }

  playMagmaSizzle() {
    this._noise(0.38, 0.25, 'lowpass', 620, 1.2);
    this._tone('sawtooth', 110, 52, 0.35, 0.2, { filterFreq: 420 });
  }

  playGraniteClang() {
    // Metallic spark bounce when trying to drill straight through solid granite!
    this._tone('square', 920, 410, 0.12, 0.16);
    this._tone('triangle', 1480, 1390, 0.16, 0.12, { wet: true });
  }

  playElevatorStep(floor) {
    const hz = midiToHz(52 + floor * 2);
    this._tone('sine', hz, hz, 0.1, 0.13);
    this._noise(0.03, 0.06, 'highpass', 2400);
  }

  playElevatorBell(isDelivery = false) {
    if (isDelivery) {
      this._tone('sine', 784, 784, 0.32, 0.18, { wet: true });
      this._tone('sine', 1046.5, 1046.5, 0.42, 0.18, { delay: 0.08, wet: true });
    } else {
      this._tone('sine', 659.3, 659.3, 0.22, 0.14, { wet: true });
    }
  }

  playIceCrack(depth) {
    const hz = 1280 - depth * 110;
    this._tone('sine', hz, hz * 0.6, 0.14, 0.15, { wet: true });
    this._noise(0.06, 0.12, 'bandpass', 2800, 4.0);
  }

  // --- CHAPTER 04 FOLEY (Ceramic Pyramid, Walnut Checkers, Alpine Ibex, Lithograph Stairs) ---

  playPyramidHop(litCount, alreadyGold = false) {
    const scale = [0, 2, 4, 7, 9, 12, 14, 16];
    const semi = scale[litCount % scale.length];
    const hz = midiToHz((alreadyGold ? 55 : 62) + semi);
    this._tone('sine', hz, hz, 0.24, 0.18, { wet: true });
    this._tone('triangle', hz * 2, hz * 2, 0.07, 0.09);
  }

  playWoodCheckerJump(comboIndex = 0) {
    const hz = 240 + comboIndex * 65;
    this._tone('triangle', hz, hz * 0.65, 0.09, 0.22, { filterFreq: 950 });
    this._noise(0.045, 0.14, 'bandpass', 1100, 3.2);
  }

  playCrownKing() {
    [523.25, 659.25, 783.99, 1046.5].forEach((hz, i) => {
      this._tone('triangle', hz, hz, 0.35, 0.16, { delay: i * 0.05, wet: true });
    });
  }

  playIbexHoof(row) {
    const hz = 310 + row * 48;
    this._tone('triangle', hz, hz * 0.5, 0.065, 0.16);
    this._noise(0.03, 0.09, 'bandpass', 1900, 3.5);
  }

  playStairStep(inverted, stepIdx) {
    const base = inverted ? 76 - (stepIdx % 6) * 2 : 57 + (stepIdx % 6) * 2;
    const hz = midiToHz(base);
    this._tone('sawtooth', hz, hz, 0.16, 0.11, { filterFreq: inverted ? 1100 : 1900, wet: true });
  }

  playGravityFlip() {
    this._tone('sine', 330, 660, 0.28, 0.18, { wet: true });
    this._tone('triangle', 660, 330, 0.28, 0.12, { wet: true });
  }

  // --- CHAPTER 06 FOLEY (Brass Apothecary Scale, Da Vinci Cogs, River Ferry, Bathysphere) ---

  playWeightClink(count) {
    const hz = midiToHz(58 + Math.min(14, count * 2));
    this._tone('sine', hz, hz, 0.22, 0.14, { wet: true });
    this._tone('sine', hz * 2.76, hz * 2.76, 0.08, 0.07);
  }

  playCogClick(count) {
    this._tone('square', 160 + count * 18, 95, 0.06, 0.13, { filterFreq: 700 });
    this._noise(0.035, 0.1, 'bandpass', 950, 2.5);
  }

  playWaterBallast(isAirBubble) {
    if (isAirBubble) {
      this._tone('sine', 360, 740, 0.14, 0.14, { wet: true });
      this._noise(0.08, 0.09, 'bandpass', 2200, 3.0);
    } else {
      this._tone('triangle', 145, 78, 0.16, 0.18, { filterFreq: 420 });
    }
  }

  playResetSoft() {
    this._tone('triangle', 240, 150, 0.18, 0.15);
  }

  playMenuMove() {
    this._tone('sine', 520, 580, 0.07, 0.11);
  }

  // --- EXTENDED ANTHOLOGY FOLEY (Board Tokens, Optics, Calipers, Mirrors, Locks, Sonar) ---

  playTokenDrop(col = 0) {
    const hz = 290 + col * 28;
    this._tone('triangle', hz * 1.4, hz, 0.085, 0.18, { filterFreq: 1300 });
    this._noise(0.04, 0.11, 'bandpass', 1650, 3.0);
  }

  playChessSlide(step = 0) {
    const hz = 185 + (step % 6) * 24;
    this._tone('triangle', hz, hz * 0.78, 0.11, 0.19, { filterFreq: 820 });
    this._noise(0.055, 0.12, 'lowpass', 920, 1.5);
  }

  playLaserToggle(split = false) {
    if (split) {
      this._tone('sine', 660, 990, 0.22, 0.15, { wet: true });
      this._tone('triangle', 990, 1320, 0.22, 0.11, { delay: 0.03, wet: true });
    } else {
      this._tone('sine', 540, 620, 0.09, 0.13, { wet: true });
    }
  }

  playCaliperSnap(span = 3) {
    const hz = Math.max(180, 580 - span * 32);
    this._tone('triangle', hz, hz * 0.85, 0.11, 0.17, { wet: true });
    this._noise(0.03, 0.09, 'highpass', 2100, 2.2);
  }

  playOrigamiCrease(pairIdx = 0) {
    const scale = [0, 2, 4, 7, 9, 12];
    const hz = midiToHz(64 + scale[pairIdx % scale.length]);
    this._tone('sine', hz, hz, 0.24, 0.15, { wet: true });
    this._noise(0.045, 0.1, 'bandpass', 2400, 2.8);
  }

  playPinTumbler(locked = false) {
    if (locked) {
      this._tone('square', 220, 440, 0.14, 0.15, { filterFreq: 1200, wet: true });
      this._tone('triangle', 587.3, 880, 0.26, 0.16, { delay: 0.05, wet: true });
    } else {
      this._tone('triangle', 760, 520, 0.055, 0.13);
    }
  }

  playSonarPing(proximity = 0.5) {
    // proximity: 0.0 (cold) -> 1.0 (dead-on hot!)
    const hz = 320 + proximity * 720;
    this._tone('sine', hz, hz * 0.98, 0.18 + proximity * 0.12, 0.12 + proximity * 0.08, {
      wet: true,
    });
  }

  playBilliardClack(power = 0.7) {
    const p = Math.max(0.25, Math.min(1.2, power));
    this._tone('triangle', 1420 * p, 620, 0.055, 0.2 * p);
    this._noise(0.025, 0.16 * p, 'bandpass', 2600, 3.6);
  }

  playPocketDrop() {
    this._tone('sine', 165, 74, 0.18, 0.2);
    this._noise(0.09, 0.14, 'lowpass', 540, 1.2, 0.04);
  }

  playGlassPuff(tier = 'mf') {
    const mult = tier === 'p' ? 0.85 : tier === 'f' ? 1.3 : 1.0;
    this._tone('sine', 440 * mult, 590 * mult, 0.18, tier === 'p' ? 0.1 : 0.17, { wet: true });
    this._noise(0.11, tier === 'p' ? 0.05 : 0.11, 'bandpass', 1850 * mult, 2.5);
  }

  playCurlingSlide(tier = 'mf') {
    const freq = tier === 'p' ? 480 : tier === 'f' ? 1150 : 760;
    this._noise(0.26, tier === 'p' ? 0.07 : 0.14, 'bandpass', freq, 2.2);
    this._tone('sine', 190, 120, 0.18, 0.09, { wet: true });
  }

  playDominoSnap() {
    this._tone('triangle', 840, 420, 0.045, 0.17);
    this._noise(0.02, 0.12, 'highpass', 2200, 1.8);
  }

  playChordBloom(quality = 'major', rootNote = 60) {
    const shapes = {
      major: [0, 4, 7],
      minor: [0, 3, 7],
      fifth: [0, 7, 12],
      octave: [0, 12],
      major_inv1: [0, 3, 8],
      major_inv2: [0, 5, 9],
      minor_inv1: [0, 4, 9],
      minor_inv2: [0, 5, 8],
      diminished: [0, 3, 6],
      augmented: [0, 4, 8],
    };
    const ivs = shapes[quality] || [0, 4, 7];
    ivs.forEach((iv, i) => {
      const hz = midiToHz(rootNote + iv);
      this._tone('triangle', hz, hz, 0.42, 0.13, { delay: i * 0.045, wet: true });
    });
  }

  playBellChime(note = 60) {
    const hz = midiToHz(note);
    this._tone('sine', hz, hz, 0.55, 0.16, { wet: true });
    this._tone('sine', hz * 2.0, hz * 2.0, 0.25, 0.07, { wet: true });
  }

  playSluiceGate(rising = true) {
    this._noise(0.28, 0.13, 'bandpass', rising ? 620 : 380, 1.4);
    this._tone('triangle', rising ? 150 : 240, rising ? 240 : 140, 0.22, 0.14);
  }

  playOarSplash() {
    this._noise(0.14, 0.11, 'bandpass', 920, 1.8);
    this._tone('sine', 240, 180, 0.12, 0.08, { wet: true });
  }

  // --- GENRE-SPECIFIC 1.4s WORLD CLEAR STINGERS ---
  playWorldStinger(style = 'earth') {
    if (!this.ctx) return;
    if (style === 'earth') {
      // 16-bit archaeological discovery cadence
      [261.6, 329.6, 392.0, 523.3, 659.3].forEach((hz, i) => {
        this._tone('square', hz, hz, i === 4 ? 0.55 : 0.14, 0.12, {
          delay: i * 0.08,
          filterFreq: 1600,
          wet: true,
        });
      });
    } else if (style === 'blueprint') {
      // Crisp mid-century vibraphone chord
      [349.2, 440.0, 523.3, 659.3, 784.0].forEach((hz, i) => {
        this._tone('sine', hz, hz, 0.65, 0.13, { delay: i * 0.055, wet: true });
      });
    } else if (style === 'tabletop') {
      // Warm wooden marimba & harmonic bell
      [293.7, 440.0, 554.4, 587.3, 880.0].forEach((hz, i) => {
        this._tone('triangle', hz, hz, 0.5, 0.15, { delay: i * 0.065, wet: true });
      });
    } else {
      // Deep harmonium & brass lock resolve
      [220, 277.2, 329.6, 440, 659.3].forEach((hz, i) => {
        this._tone('sawtooth', hz, hz, 0.72, 0.09, {
          delay: i * 0.04,
          filterFreq: 1200,
          wet: true,
        });
      });
    }
  }
}
