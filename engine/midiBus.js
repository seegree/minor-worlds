// engine/midiBus.js — Universal 25-to-88 Key Normalization & HUD-Free Escape Protocol
// Implements all 4 normalization modes from 01_DESIGN_BIBLE.md + Both-Extreme-Ends Retry/Menu gesture.

const QWERTY_MAP = {
  // Lower octave: C3 (48) -> B3 (59)
  KeyZ: 48,
  KeyS: 49,
  KeyX: 50,
  KeyD: 51,
  KeyC: 52,
  KeyV: 53,
  KeyG: 54,
  KeyB: 55,
  KeyH: 56,
  KeyN: 57,
  KeyJ: 58,
  KeyM: 59,
  Comma: 60,
  // Upper octave: C4 (60) -> C5 (72)
  KeyQ: 60,
  Digit2: 61,
  KeyW: 62,
  Digit3: 63,
  KeyE: 64,
  KeyR: 65,
  Digit5: 66,
  KeyT: 67,
  Digit6: 68,
  KeyY: 69,
  Digit7: 70,
  KeyU: 71,
  KeyI: 72,
};

export const NOTE_TO_QWERTY = {
  48: 'Z',
  49: 'S',
  50: 'X',
  51: 'D',
  52: 'C',
  53: 'V',
  54: 'G',
  55: 'B',
  56: 'H',
  57: 'N',
  58: 'J',
  59: 'M',
  60: 'Q',
  61: '2',
  62: 'W',
  63: '3',
  64: 'E',
  65: 'R',
  66: '5',
  67: 'T',
  68: '6',
  69: 'Y',
  70: '7',
  71: 'U',
  72: 'I',
};

const KNOWN_CONTROLLERS = [
  { regex: /\b88\b|hammer\s*88|fp-?(?:10|30|60|90)|p-?(?:45|125|145|225)/i, min: 21, max: 108, keys: 88 },
  { regex: /\b76\b|\b73\b/i, min: 28, max: 103, keys: 76 },
  { regex: /\b61\b/i, min: 36, max: 96, keys: 61 },
  { regex: /\b49\b/i, min: 36, max: 84, keys: 49 },
  { regex: /\b37\b/i, min: 48, max: 84, keys: 37 },
  { regex: /\b32\b/i, min: 48, max: 79, keys: 32 },
  { regex: /\b25\b|mpk\s*mini|lpk\s*25|minilab|launchkey\s*mini|apc\s*key/i, min: 48, max: 72, keys: 25 },
];

const WHITE_PC_TO_SLOT = {
  0: 0,  // C
  2: 1,  // D
  4: 2,  // E
  5: 3,  // F
  7: 4,  // G
  9: 5,  // A
  11: 6, // B
};

const OCTAVE_WHITE_POS = [0.0, 0.5, 1.0, 1.5, 2.0, 3.0, 3.5, 4.0, 4.5, 5.0, 5.5, 6.0];

export function isBlackKey(note) {
  const pc = ((note % 12) + 12) % 12;
  return pc === 1 || pc === 3 || pc === 6 || pc === 8 || pc === 10;
}

// Position-invariant physical keybed coordinate in White-Key Widths (1.0 = 1 white key, +0.5 = raised black key)
export function physicalKeyPos(note) {
  const oct = Math.floor(note / 12);
  const pc = ((note % 12) + 12) % 12;
  return oct * 7.0 + OCTAVE_WHITE_POS[pc];
}

// Maps any octave's C..C' 8 white keys cleanly to discrete board/lock slots 0..7!
// (If top C of an octave is played above lower notes or at octave top, maps to slot 7)
export function getOctaveWhiteSlot(note, anchorOctaveBase = null) {
  if (isBlackKey(note)) return null;
  const pc = ((note % 12) + 12) % 12;
  if (anchorOctaveBase !== null && note === anchorOctaveBase + 12) {
    return 7;
  }
  return WHITE_PC_TO_SLOT[pc] ?? null;
}

// Finds nearest 'D' (pitch class 2, the piano's natural physical mirror axis!) near center of span
export function getCenterMirrorAxisD(minNote, maxNote) {
  const mid = Math.round((minNote + maxNote) * 0.5);
  let bestD = 62;
  let bestDist = 999;
  for (let n = minNote + 4; n <= maxNote - 4; n++) {
    if (((n % 12) + 12) % 12 === 2) {
      const d = Math.abs(n - mid);
      if (d < bestDist) {
        bestDist = d;
        bestD = n;
      }
    }
  }
  return bestD;
}

// Semantic Dynamic Velocity Tiers ('p' soft, 'mf' medium, 'f' hard)
export function getDynamicTier(velocity = 78) {
  if (velocity < 58) return 'p';
  if (velocity <= 96) return 'mf';
  return 'f';
}

// Classify held notes on ANY root key into foundational harmony & interval qualities
export function classifyChord(sortedNotes) {
  if (!sortedNotes || sortedNotes.length < 2) return null;
  const lo = sortedNotes[0];
  const count = sortedNotes.length;
  const intervals = sortedNotes.map((n) => n - lo);

  if (count === 2) {
    const span = sortedNotes[1] - lo;
    const mod = ((span % 12) + 12) % 12;
    let quality = 'dyad';
    if (span === 12) quality = 'octave';
    else if (mod === 1 || mod === 2) quality = 'step';
    else if (mod === 3) quality = 'minor3';
    else if (mod === 4) quality = 'major3';
    else if (mod === 5) quality = 'fourth';
    else if (mod === 6) quality = 'tritone';
    else if (mod === 7) quality = 'fifth';
    return { quality, rootNote: lo, intervals, count };
  }

  // Fold unique pitch classes relative to lowest held note
  const uniqPc = [...new Set(intervals.map((iv) => ((iv % 12) + 12) % 12))].sort((a, b) => a - b);
  const sig = uniqPc.join(',');
  let quality = 'cluster';
  if (sig === '0,4,7') quality = 'major';
  else if (sig === '0,3,7') quality = 'minor';
  else if (sig === '0,3,8') quality = 'major_inv1';
  else if (sig === '0,5,9') quality = 'major_inv2';
  else if (sig === '0,4,9') quality = 'minor_inv1';
  else if (sig === '0,5,8') quality = 'minor_inv2';
  else if (sig === '0,3,6') quality = 'diminished';
  else if (sig === '0,4,8') quality = 'augmented';

  return { quality, rootNote: lo, intervals, count };
}

// Isometric 4-Way Diamond Mapping:
// Works naturally on ANY octave's 2-black group (C#/D# over C/D/E) OR 3-black group (F#/G#/A# over F/G/A/B)!
export function getDiamondDirection(note) {
  const pc = ((note % 12) + 12) % 12;
  switch (pc) {
    case 1: // C#
    case 6: // F#
      return 'UL';
    case 3: // D#
    case 8: // G#
    case 10: // A#
      return 'UR';
    case 0: // C
    case 5: // F
      return 'DL';
    case 2: // D
    case 4: // E
    case 7: // G
    case 9: // A
    case 11: // B
      return 'DR';
    default:
      return null;
  }
}

export class MidiControllerBus {
  constructor() {
    this.midiAccess = null;
    this.hardwareInputs = [];
    this.deviceName = '';
    this.autoDetectedKeys = null;
    this.isCalibrated = false;

    this.minNote = 48; // C3
    this.maxNote = 72; // C5
    this._octaveAnchorC = 60; // Smart C..C' 8-white-key window anchor (auto-follows active octave)

    // Held notes: Map<note, { velocity, downAt, normX, isBlack }>
    this.heldNotes = new Map();
    this.listeners = new Set();

    // HUD-Free Escape Gesture State (Both Extreme Ends: minNote + maxNote)
    this.bothEndsDownAt = null;
    this.bothEndsMenuFired = false;
    this.escapeHoldProgress = 0; // 0..1 while holding minNote+maxNote

    // Menu transition input gate
    this._gateUntil = 0;

    // Silent QWERTY Dev Fallback
    this._qwertyDown = new Set();
    this._spaceHeld = false;
    this._shiftHeld = false;

    // Accessibility: Hold-Latch mode & live piano strip toggle
    this.latchMode = false;
    this.latchScope = 'all'; // 'all' | 'left' (Ch. 12 two-hand mode latches left hand only!)
    this._latchedNotes = new Set();
    this.showPianoGuide = true;

    // Live feedback telemetry & reliable QWERTY velocity controls
    this._softNextNote = false;
    this.qwertyTouchOverride = null; // null | 'p' | 'mf' | 'f'
    this.lastNote = null;
    this.lastVelocity = 78;
    this.lastDynamicTier = 'mf';
    this.lastNoteAt = 0;
  }

  setLatchScope(scope) {
    this.latchScope = scope === 'left' ? 'left' : 'all';
    if (this.latchScope === 'left') {
      // Release any latched right-hand keys when entering left-only mode
      for (const n of [...this._latchedNotes]) {
        if (this.normX(n) >= 0.48) {
          this._latchedNotes.delete(n);
          if (this.heldNotes.has(n)) {
            this.heldNotes.delete(n);
            this._emit({ type: 'noteOff', note: n, isBlack: isBlackKey(n), normX: this.normX(n) });
          }
        }
      }
    }
  }

  cycleQwertyTouch() {
    const order = [null, 'p', 'mf', 'f'];
    const idx = order.indexOf(this.qwertyTouchOverride);
    this.qwertyTouchOverride = order[(idx + 1) % order.length];
    const previewTier = this.qwertyTouchOverride || 'mf';
    this.lastDynamicTier = previewTier;
    this.lastVelocity = previewTier === 'p' ? 32 : previewTier === 'f' ? 114 : 78;
    this._emit({ type: 'touchChanged', qwertyTouchOverride: this.qwertyTouchOverride });
    return this.qwertyTouchOverride;
  }

  toggleLatch() {
    this.latchMode = !this.latchMode;
    if (!this.latchMode) {
      this.clearLatched();
    } else {
      this._emit({ type: 'latchChanged', latchMode: true });
    }
    return this.latchMode;
  }

  clearLatched() {
    const toRelease = [...this._latchedNotes];
    this._latchedNotes.clear();
    for (const n of toRelease) {
      if (this.heldNotes.has(n)) {
        this.heldNotes.delete(n);
        this._emit({
          type: 'noteOff',
          note: n,
          isBlack: isBlackKey(n),
          normX: this.normX(n),
        });
      }
    }
    this._emit({ type: 'latchChanged', latchMode: this.latchMode });
  }

  togglePianoGuide() {
    this.showPianoGuide = !this.showPianoGuide;
    this._emit({ type: 'guideChanged', showPianoGuide: this.showPianoGuide });
    return this.showPianoGuide;
  }

  get hasHardwareMidi() {
    return this.hardwareInputs.length > 0;
  }

  get deviceSummary() {
    if (this.hasHardwareMidi) {
      const span = this.maxNote - this.minNote + 1;
      return `${this.deviceName} (${span} keys)`;
    }
    return 'QWERTY Dev Fallback (25 keys: Z–M / Q–I)';
  }

  subscribe(fn) {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  }

  _emit(evt) {
    const frame = this.getFrame();
    for (const fn of this.listeners) {
      fn(evt, frame);
    }
  }

  gateInput(ms = 260) {
    this._gateUntil = performance.now() + ms;
  }

  setCalibration(a, b) {
    const lo = Math.min(a, b);
    const hi = Math.max(a, b);
    if (hi - lo >= 11) {
      this.minNote = lo;
      this.maxNote = hi;
      this.isCalibrated = true;
    }
  }

  normX(note) {
    const span = Math.max(1, this.maxNote - this.minNote);
    return Math.max(0, Math.min(1, (note - this.minNote) / span));
  }

  columnIndex(note, numCols) {
    const nx = this.normX(note);
    return Math.min(numCols - 1, Math.max(0, Math.floor(nx * numCols + 0.0001)));
  }

  async init() {
    window.addEventListener('keydown', (e) => this._onKeyDown(e));
    window.addEventListener('keyup', (e) => this._onKeyUp(e));
    window.addEventListener('blur', () => this._releaseAll());

    if (navigator.requestMIDIAccess) {
      try {
        this.midiAccess = await navigator.requestMIDIAccess({ sysex: false });
        this._syncInputs();
        this.midiAccess.onstatechange = () => this._syncInputs();
      } catch {
        this.hardwareInputs = [];
      }
    }

    return {
      hasHardwareMidi: this.hasHardwareMidi,
      autoDetectedKeys: this.autoDetectedKeys,
      deviceName: this.deviceName,
    };
  }

  _syncInputs() {
    if (!this.midiAccess) return;
    const connected = [];
    for (const input of this.midiAccess.inputs.values()) {
      if (input.state === 'connected') {
        input.onmidimessage = (msg) => this._onMidiMessage(msg);
        connected.push(input);
      }
    }
    this.hardwareInputs = connected;

    if (connected.length > 0) {
      if (this._qwertyDown.size > 0) {
        this._qwertyDown.clear();
        this._releaseAll();
      }
      this.deviceName = connected[0].name || connected[0].manufacturer || 'MIDI Controller';
      const joined = connected.map((i) => `${i.manufacturer || ''} ${i.name || ''}`).join(' ');
      for (const preset of KNOWN_CONTROLLERS) {
        if (preset.regex.test(joined)) {
          this.minNote = preset.min;
          this.maxNote = preset.max;
          this.autoDetectedKeys = preset.keys;
          this.isCalibrated = true;
          break;
        }
      }
    } else {
      this.deviceName = '';
      this.autoDetectedKeys = null;
      this.minNote = 48;
      this.maxNote = 72;
    }

    this._emit({ type: 'devicesChanged' });
  }

  _onMidiMessage(msg) {
    const d = msg.data;
    if (!d || d.length < 2) return;
    const cmd = d[0] & 0xf0;
    const note = d[1];
    const vel = d.length > 2 ? d[2] : 0;

    if (cmd === 0x90 && vel > 0) {
      this._noteOn(note, vel, 'midi');
    } else if (cmd === 0x80 || (cmd === 0x90 && vel === 0)) {
      this._noteOff(note);
    }
  }

  _onKeyDown(e) {
    if (e.metaKey || e.ctrlKey) return;

    // Universal safety escape & room-reset keys ALWAYS work, even when hardware MIDI is plugged in!
    if (e.code === 'Escape') {
      e.preventDefault();
      if (!e.repeat) this._emit({ type: 'escapeMenu' });
      return;
    }
    if (e.code === 'Backspace') {
      e.preventDefault();
      if (!e.repeat) this._emit({ type: 'escapeRetry' });
      return;
    }
    if (e.code === 'Enter') {
      e.preventDefault();
      if (!e.repeat) this._emit({ type: 'menuConfirm' });
      return;
    }
    if (e.code === 'KeyK') {
      e.preventDefault();
      if (!e.repeat) this.togglePianoGuide();
      return;
    }
    if (e.code === 'KeyL') {
      e.preventDefault();
      if (!e.repeat) this.toggleLatch();
      return;
    }
    if (e.code === 'Slash' || e.code === 'KeyP') {
      if (this._latchedNotes.size > 0) {
        e.preventDefault();
        if (!e.repeat) this.clearLatched();
        return;
      }
    }

    // Musical QWERTY fallback keys are strictly inactive when hardware MIDI is connected
    if (this.hasHardwareMidi) return;
    if (e.code === 'Space') {
      this._spaceHeld = true;
      this._softNextNote = true;
      this.lastDynamicTier = 'p';
      e.preventDefault();
      return;
    }
    if (e.code === 'ShiftLeft' || e.code === 'ShiftRight') {
      this._shiftHeld = true;
      this.lastDynamicTier = 'f';
      return;
    }

    if (e.repeat) return;
    const note = QWERTY_MAP[e.code];
    if (note === undefined) return;
    e.preventDefault();
    if (this._qwertyDown.has(e.code)) return;
    this._qwertyDown.add(e.code);

    const isHard = this._shiftHeld || Boolean(e.shiftKey);
    const isSoft = this._spaceHeld || this._softNextNote;
    let vel = 78;
    if (isHard) {
      vel = 114;
      this._softNextNote = false;
    } else if (isSoft) {
      vel = 32;
      this._softNextNote = false;
    } else if (this.qwertyTouchOverride === 'p') {
      vel = 32;
    } else if (this.qwertyTouchOverride === 'f') {
      vel = 114;
    } else if (this.qwertyTouchOverride === 'mf') {
      vel = 78;
    }
    this._noteOn(note, vel, 'qwerty');
  }

  _onKeyUp(e) {
    if (e.code === 'Space') {
      this._spaceHeld = false;
      return;
    }
    if (e.code === 'ShiftLeft' || e.code === 'ShiftRight') {
      this._shiftHeld = false;
      return;
    }
    if (!this._qwertyDown.has(e.code)) return;
    this._qwertyDown.delete(e.code);
    const note = QWERTY_MAP[e.code];
    if (note !== undefined) this._noteOff(note);
  }

  _releaseAll() {
    for (const n of [...this.heldNotes.keys()]) {
      this._noteOff(n);
    }
  }

  _noteOn(note, velocity, source) {
    const now = performance.now();

    // If an octave-shifted MIDI controller sends notes outside assumed bounds, expand bounds live
    if (source === 'midi') {
      if (note < this.minNote) this.minNote = note;
      if (note > this.maxNote) this.maxNote = note;
    }

    // In Hold-Latch mode, tapping an already-latched key unlatches & releases it
    if (this.latchMode && this._latchedNotes.has(note)) {
      this._latchedNotes.delete(note);
      this.heldNotes.delete(note);
      this._emit({
        type: 'noteOff',
        note,
        isBlack: isBlackKey(note),
        normX: this.normX(note),
      });
      return;
    }

    const black = isBlackKey(note);
    const nx = this.normX(note);

    this.heldNotes.set(note, {
      velocity,
      downAt: now,
      normX: nx,
      isBlack: black,
    });
    if (this.latchMode && (this.latchScope !== 'left' || nx < 0.48)) {
      this._latchedNotes.add(note);
    }

    this.lastNote = note;
    this.lastVelocity = velocity;
    this.lastDynamicTier = getDynamicTier(velocity);
    this.lastNoteAt = now;

    // Update smart 8-white-key octave window [anchorC .. anchorC + 12]
    if (!black) {
      if (note < this._octaveAnchorC) {
        this._octaveAnchorC = Math.floor(note / 12) * 12;
      } else if (note > this._octaveAnchorC + 12) {
        const pc = ((note % 12) + 12) % 12;
        this._octaveAnchorC = pc === 0 ? note - 12 : Math.floor(note / 12) * 12;
      }
    }

    // Check HUD-Free Escape Gesture: Extreme Low + Extreme High ends struck co-synchronously!
    const notesHeld = [...this.heldNotes.keys()];
    const loHeld = notesHeld.find((n) => n <= this.minNote + 1);
    const hiHeld = notesHeld.find((n) => n >= this.maxNote - 1);
    if (
      notesHeld.length === 2 &&
      loHeld !== undefined &&
      hiHeld !== undefined &&
      hiHeld - loHeld >= 14
    ) {
      const loT = this.heldNotes.get(loHeld).downAt;
      const hiT = this.heldNotes.get(hiHeld).downAt;
      if (Math.abs(hiT - loT) <= 180 && this.bothEndsDownAt === null) {
        this.bothEndsDownAt = now;
        this.bothEndsMenuFired = false;
        this.escapeHoldProgress = 0.01;
        return;
      }
    }

    if (now < this._gateUntil) return;

    const axisD = getCenterMirrorAxisD(this.minNote, this.maxNote);
    this._emit({
      type: 'noteOn',
      note,
      velocity,
      dynamicTier: getDynamicTier(velocity),
      handZone: nx < 0.48 ? 'L' : 'R',
      mirrorOffset: note - axisD,
      isBlack: black,
      isWhite: !black,
      normX: nx,
      physicalPos: physicalKeyPos(note),
      whiteSlot8: black
        ? null
        : note === this._octaveAnchorC + 12
        ? 7
        : note === this._octaveAnchorC
        ? 0
        : WHITE_PC_TO_SLOT[((note % 12) + 12) % 12] ?? null,
      diamondDir: getDiamondDirection(note),
      source,
    });
  }

  _noteOff(note) {
    if (!this.heldNotes.has(note)) return;
    // Keep key logically held while latched in Hold-Latch mode
    if (this._latchedNotes.has(note)) return;
    const now = performance.now();
    this.heldNotes.delete(note);

    // Check if releasing Both-Ends gesture before 0.85s -> Quick Tap = Instant Room Retry!
    if (this.bothEndsDownAt !== null && (note <= this.minNote + 1 || note >= this.maxNote - 1)) {
      const heldDur = (now - this.bothEndsDownAt) / 1000;
      const firedMenu = this.bothEndsMenuFired;
      this.bothEndsDownAt = null;
      this.bothEndsMenuFired = false;
      this.escapeHoldProgress = 0;

      if (!firedMenu && heldDur < 0.85) {
        this._emit({ type: 'escapeRetry' });
        return;
      }
    }

    this._emit({
      type: 'noteOff',
      note,
      isBlack: isBlackKey(note),
      normX: this.normX(note),
    });
  }

  update(_dt) {
    if (this.bothEndsDownAt !== null) {
      const elapsed = (performance.now() - this.bothEndsDownAt) / 1000;
      this.escapeHoldProgress = Math.min(1, elapsed / 0.85);
      if (elapsed >= 0.85 && !this.bothEndsMenuFired) {
        this.bothEndsMenuFired = true;
        this.escapeHoldProgress = 0;
        this.bothEndsDownAt = null;
        this._emit({ type: 'escapeMenu' });
      }
    }
  }

  getFrame() {
    let whiteCount = 0;
    let blackCount = 0;
    let leftCount = 0;
    let rightCount = 0;
    const notes = [];
    const leftHeldNotes = [];
    const rightHeldNotes = [];

    for (const [n, info] of this.heldNotes.entries()) {
      notes.push(n);
      if (info.isBlack) blackCount++;
      else whiteCount++;
      if (info.normX < 0.5) leftCount++;
      else rightCount++;
      if (info.normX < 0.48) leftHeldNotes.push(n);
      else rightHeldNotes.push(n);
    }
    notes.sort((a, b) => a - b);
    leftHeldNotes.sort((a, b) => a - b);
    rightHeldNotes.sort((a, b) => a - b);

    const axisD = getCenterMirrorAxisD(this.minNote, this.maxNote);
    const mirrorPairs = [];
    for (const ln of notes) {
      if (ln < axisD) {
        const twin = 2 * axisD - ln;
        if (this.heldNotes.has(twin)) {
          mirrorPairs.push({ left: ln, right: twin, dist: axisD - ln });
        }
      }
    }

    return {
      minNote: this.minNote,
      maxNote: this.maxNote,
      heldNotes: this.heldNotes,
      sortedNotes: notes,
      leftHeldNotes,
      rightHeldNotes,
      heldCount: notes.length,
      whiteCount,
      blackCount,
      signedTrim: blackCount - whiteCount, // +1 per Black (buoyant air), -1 per White (ballast)
      leftCount,
      rightCount,
      intervalSpan: notes.length >= 2 ? notes[notes.length - 1] - notes[0] : null,
      caliperSpan:
        notes.length >= 2
          ? Math.round((physicalKeyPos(notes[notes.length - 1]) - physicalKeyPos(notes[0])) * 2) / 2
          : null,
      chordInfo: classifyChord(notes),
      mirrorPairs,
      dynamicTier: getDynamicTier,
      escapeHoldProgress: this.escapeHoldProgress,
      hasHardwareMidi: this.hasHardwareMidi,
      deviceSummary: this.deviceSummary,
      latchMode: this.latchMode,
      latchScope: this.latchScope,
      latchedNotes: this._latchedNotes,
      latchedCount: this._latchedNotes.size,
      qwertyTouchOverride: this.qwertyTouchOverride,
      softArmed: this._softNextNote,
      showPianoGuide: this.showPianoGuide,
      lastNote: this.lastNote,
      lastVelocity: this.lastVelocity,
      lastDynamicTier: this.lastDynamicTier,
      lastNoteAt: this.lastNoteAt,
      spaceHeld: this._spaceHeld,
      shiftHeld: this._shiftHeld,
      noteToQwerty: (n) => NOTE_TO_QWERTY[n] || '',
      normX: (n) => this.normX(n),
      physicalPos: (n) => physicalKeyPos(n),
      columnIndex: (n, cols) => this.columnIndex(n, cols),
      diamondDir: (n) => getDiamondDirection(n),
      mirrorAxisD: axisD,
      mirrorTwin: (n) => 2 * axisD - n,
      octaveAnchorC: this._octaveAnchorC,
      whiteSlot8: (n) => {
        if (isBlackKey(n)) return null;
        if (n === this._octaveAnchorC + 12) return 7;
        if (n === this._octaveAnchorC) return 0;
        const pc = ((n % 12) + 12) % 12;
        return WHITE_PC_TO_SLOT[pc] ?? null;
      },
    };
  }
}
