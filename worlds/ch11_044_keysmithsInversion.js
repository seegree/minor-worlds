// worlds/ch11_044_keysmithsInversion.js · #044 KEYSMITH'S INVERSION (Chapter 11 · Slot 4)
// Nocturne Instrument Cinema v2: Clockwork Safe-Vault & Cutaway Pin-Tumbler Cylinder.
// Palette: Burnished Brass (#E8B654) · Emerald Pin (#3FE3A2) · Steel Blue (#6C98C8) · Amber Core (#FFB038) on #05070C.
// Mechanics (CHORD_SHAPE · Chord Inversions):
//   - Lock 0 (Root Position Warmup): Hold any Major triad ('major', [0,4,7]) for 0.48s.
//   - Lock 1 (1st Inversion Flip): Cylinder turns 120 deg; hold 1st-inversion Major ('major_inv1', [0,3,8]).
//   - Lock 2 (2nd Inversion + Home Resolve): Hold 2nd-inversion Major ('major_inv2', [0,5,9]), then resolve to Root Major ('major', [0,4,7]).

import {
  INK,
  clamp,
  lerp,
  SmoothSpring,
  paintStageBackdrop,
  drawLightPool,
  strokeInk,
  drawTechFrame,
  drawStageDiamonds,
  drawStageCaption,
  drawStageHeader,
} from '../engine/lineArt.js';

const PAL = {
  brass: '#E8B654',
  brassRgb: '232, 182, 84',
  emerald: '#3FE3A2',
  emeraldRgb: '63, 227, 162',
  steel: '#6C98C8',
  steelRgb: '108, 152, 200',
  amber: '#FFB038',
  amberRgb: '255, 176, 56',
  tonic: '#FFCB57',
  third: '#4CE6D8',
  fifth: '#3FE3A2',
  vaultDark: '#0B0F18',
  vaultMid: '#131A29',
  vaultRim: '#2E3C56',
  warn: '#FF6B5A',
};

const LOCK_HOLD = 0.48;
const STEP_TURN_PAUSE = 0.34;

const ROLE_META = {
  tonic: { label: 'TONIC', short: '1', color: PAL.tonic, rgb: '255, 203, 87' },
  third: { label: 'THIRD', short: '3', color: PAL.third, rgb: '76, 230, 216' },
  fifth: { label: 'FIFTH', short: '5', color: PAL.fifth, rgb: '63, 227, 162' },
};

const LOCKS = [
  {
    name: 'Outer Brass Tumbler',
    steps: [
      {
        quality: 'major',
        title: 'Root Triad',
        intervals: [0, 4, 7],
        roles: ['tonic', 'third', 'fifth'],
        gapRange: null,
        hint: 'Hold any three-note major triad to align the three brass pins at the shear line.',
      },
    ],
  },
  {
    name: 'First Cylinder Flip',
    steps: [
      {
        quality: 'major_inv1',
        title: '1st Inversion',
        intervals: [0, 3, 8],
        roles: ['third', 'fifth', 'tonic'],
        gapRange: [3, 8],
        hint: 'The cylinder flipped 120 deg. Move the lowest root up an octave for a wide gap on top (e.g. E-G-C).',
      },
    ],
  },
  {
    name: 'Master Vault Bolts',
    steps: [
      {
        quality: 'major_inv2',
        title: '2nd Inversion',
        intervals: [0, 5, 9],
        roles: ['fifth', 'tonic', 'third'],
        gapRange: [0, 5],
        hint: 'Step 1 of 2: Put the wide leap at the bottom (2nd inversion, e.g. G-C-E).',
      },
      {
        quality: 'major',
        title: 'Home Resolve',
        intervals: [0, 4, 7],
        roles: ['tonic', 'third', 'fifth'],
        gapRange: null,
        hint: 'Step 2 of 2: Resolve back to a root-position major triad (e.g. C-E-G) to throw the vault bolts.',
      },
    ],
  },
];

function wrongChordHint(playedQuality, targetQuality) {
  if (targetQuality === 'major_inv1' && playedQuality === 'major') {
    return 'Root triad won\'t fit this flip. Move the lowest note up an octave (e.g. E-G-C).';
  }
  if (targetQuality === 'major_inv2' && playedQuality === 'major') {
    return 'Too tight at the bottom. Put the 5-semitone leap on the bottom (e.g. G-C-E).';
  }
  if (targetQuality === 'major_inv2' && playedQuality === 'major_inv1') {
    return 'That\'s 1st inversion (wide leap on top). Shift the wide leap to the bottom (e.g. G-C-E).';
  }
  if (targetQuality === 'major' && (playedQuality === 'major_inv1' || playedQuality === 'major_inv2')) {
    return 'Hold a compact root-position major triad (4 then 3 semitones, e.g. C-E-G).';
  }
  if (playedQuality === 'minor' || playedQuality === 'minor_inv1' || playedQuality === 'minor_inv2') {
    return 'Minor color detected. Use a major triad shape for these brass pins.';
  }
  return 'Three-note triad doesn\'t match the pin gaps yet. Adjust finger spacing.';
}

export const keysmithsInversionWorld = {
  id: '044_keysmiths_inversion',
  number: 44,
  chapter: 11,
  slotInChapter: 4,
  title: "KEYSMITH'S INVERSION",
  subtitle: 'Brass Pin-Tumbler Safe',
  normalizationMode: 'CHORD_SHAPE',
  pacing: 'untimed',

  create() {
    let foley = null;
    let stageIdx = 0;
    let stepIdx = 0;

    let time = 0;
    let holdTimer = 0;
    let wrongHoldTimer = 0;
    let lastWrongSig = '';
    let diagnosticHint = '';
    let diagnosticTimer = 0;

    let turnPauseTimer = 0;
    let advanceTimer = 0;
    let clearHold = 0;

    // Springs for clockwork vault & cutaway tumblers
    const cylinderRotSpring = new SmoothSpring(0, 115, 16);
    const pinAlignSpring = new SmoothSpring(0, 175, 18);
    const keySlideSpring = new SmoothSpring(0, 190, 20);
    const rattleSpring = new SmoothSpring(0, 420, 13);
    const boltRetractSpring = new SmoothSpring(0, 95, 14);
    const coreGlowSpring = new SmoothSpring(0.25, 110, 16);

    function currentStep() {
      return LOCKS[stageIdx].steps[stepIdx];
    }

    function loadLock(idx) {
      stageIdx = idx;
      stepIdx = 0;
      holdTimer = 0;
      wrongHoldTimer = 0;
      lastWrongSig = '';
      diagnosticHint = '';
      diagnosticTimer = 0;
      turnPauseTimer = 0;
      advanceTimer = 0;

      cylinderRotSpring.target = idx * 120;
      pinAlignSpring.target = 0;
      boltRetractSpring.target = 0;
      coreGlowSpring.target = 0.25 + idx * 0.14;
    }

    function completeStep(rootNote) {
      const lock = LOCKS[stageIdx];
      const spec = currentStep();
      holdTimer = 0;
      wrongHoldTimer = 0;
      lastWrongSig = '';
      diagnosticHint = '';
      diagnosticTimer = 0;

      foley?.playPinTumbler(true);
      foley?.playChordBloom(spec.quality, rootNote);
      pinAlignSpring.snap(1);
      cylinderRotSpring.kick(42);
      coreGlowSpring.kick(1.8);

      if (stepIdx + 1 < lock.steps.length) {
        stepIdx += 1;
        cylinderRotSpring.target += 120;
        turnPauseTimer = STEP_TURN_PAUSE;
        pinAlignSpring.target = 0;
      } else if (stageIdx + 1 < LOCKS.length) {
        cylinderRotSpring.target = (stageIdx + 1) * 120;
        boltRetractSpring.target = (stageIdx + 1) * 0.22;
        advanceTimer = 0.72;
      } else {
        // Vault completely unlocked!
        cylinderRotSpring.target += 120;
        boltRetractSpring.target = 1.0;
        boltRetractSpring.kick(2.5);
        coreGlowSpring.target = 1.0;
        foley?.playWorldStinger('brass');
        clearHold = 0.01;
      }
    }

    return {
      init(env) {
        foley = env?.foley || null;
        time = 0;
        clearHold = 0;
        cylinderRotSpring.snap(0);
        pinAlignSpring.snap(0);
        keySlideSpring.snap(0);
        rattleSpring.snap(0);
        boltRetractSpring.snap(0);
        coreGlowSpring.snap(0.25);
        loadLock(0);
      },

      resetRoom() {
        foley?.playResetSoft();
        loadLock(stageIdx);
      },

      destroy() {},

      onInput(evt) {
        if (!evt) return;
        if (evt.type === 'noteOn') {
          keySlideSpring.kick(1.5);
        }
      },

      update(dt, frame) {
        const step = Math.min(dt, 0.05);
        time += step;

        cylinderRotSpring.update(step);
        pinAlignSpring.update(step);
        keySlideSpring.update(step);
        rattleSpring.update(step);
        boltRetractSpring.update(step);
        coreGlowSpring.update(step);

        if (diagnosticTimer > 0) diagnosticTimer = Math.max(0, diagnosticTimer - step);

        if (clearHold > 0) {
          clearHold += step;
          if (clearHold >= 1.38) return { cleared: true };
          return null;
        }

        if (advanceTimer > 0) {
          advanceTimer -= step;
          if (advanceTimer <= 0) {
            loadLock(stageIdx + 1);
          }
          return null;
        }

        if (turnPauseTimer > 0) {
          turnPauseTimer = Math.max(0, turnPauseTimer - step);
          return null;
        }

        const spec = currentStep();
        const heldNotes = frame?.sortedNotes || [];
        keySlideSpring.target = heldNotes.length > 0 ? 1 : 0;

        const quality = frame?.chordInfo?.quality || null;

        if (quality === spec.quality) {
          holdTimer += step;
          wrongHoldTimer = 0;
          lastWrongSig = '';
          pinAlignSpring.target = clamp(holdTimer / LOCK_HOLD, 0.2, 1);

          if (holdTimer >= LOCK_HOLD) {
            const rootNote = frame?.chordInfo?.rootNote ?? heldNotes[0] ?? 60;
            completeStep(rootNote);
          }
          return null;
        }

        // Not matching target yet
        holdTimer = Math.max(0, holdTimer - step * 3.0);
        pinAlignSpring.target = heldNotes.length > 0 ? 0.14 : 0;

        if (heldNotes.length >= 3 && quality) {
          wrongHoldTimer += step;
          const sig = `${stageIdx}:${stepIdx}:${heldNotes.join(',')}`;
          if (wrongHoldTimer >= 0.16 && sig !== lastWrongSig) {
            lastWrongSig = sig;
            rattleSpring.kick(8.5);
            foley?.playPinTumbler(false);
            diagnosticHint = wrongChordHint(quality, spec.quality);
            diagnosticTimer = 2.0;
          }
        } else {
          wrongHoldTimer = 0;
          lastWrongSig = '';
        }

        return null;
      },

      render(ctx, w, h, frame) {
        const lock = LOCKS[stageIdx];
        const spec = currentStep();
        const heldNotes = frame?.sortedNotes || [];
        const holdRatio = clamp(holdTimer / LOCK_HOLD, 0, 1);
        const coreGlow = clamp(coreGlowSpring.value, 0, 1.2);
        const boltRetract = clamp(boltRetractSpring.value, 0, 1.1);
        const rattleOff = rattleSpring.value * 0.7;

        paintStageBackdrop(ctx, w, h, {
          spotX: w * 0.5,
          spotY: h * 0.49,
          spotR: Math.max(w, h) * 0.62,
          spotColor: 'rgba(108, 152, 200, 0.18)',
        });

        ctx.save();

        const cx = w * 0.5;
        const cy = h * 0.505;
        const minDim = Math.min(w, h);
        const vaultR = minDim * 0.355;
        const cylR = vaultR * 0.68;

        // 1. Heavy Vault Frame & Retractable Steel-Blue Locking Bolts
        const boltTravel = boltRetract * (vaultR * 0.24);
        const boltYOffsets = [-vaultR * 0.34, vaultR * 0.34];

        for (const side of [-1, 1]) {
          for (const byOff of boltYOffsets) {
            const by = cy + byOff;
            const bxOuter = cx + side * (vaultR * 1.12 - boltTravel);
            const bxInner = cx + side * (vaultR * 0.78 - boltTravel * 0.6);
            const xLeft = Math.min(bxOuter, bxInner);
            const xW = Math.abs(bxOuter - bxInner);

            ctx.save();
            ctx.beginPath();
            ctx.roundRect(xLeft, by - 12, xW, 24, 6);
            ctx.fillStyle = PAL.vaultMid;
            ctx.fill();
            strokeInk(ctx, boltRetract > 0.85 ? PAL.emerald : PAL.steel, 1.7, boltRetract > 0.85 ? 6 : 0);

            // Bolt collar sleeve
            const collarX = cx + side * vaultR * 0.94;
            ctx.beginPath();
            ctx.roundRect(collarX - 7, by - 16, 14, 32, 3);
            ctx.fillStyle = PAL.vaultDark;
            ctx.fill();
            strokeInk(ctx, PAL.brass, 1.2, 0);
            ctx.restore();
          }
        }

        // Amber core glow leaking around vault rim when unlocked
        drawLightPool(ctx, cx, cy, vaultR * (1.35 + boltRetract * 0.45), PAL.amberRgb, 0.14 + coreGlow * 0.22);

        // Outer Vault Door Bezel
        ctx.save();
        ctx.beginPath();
        ctx.arc(cx, cy, vaultR, 0, Math.PI * 2);
        ctx.fillStyle = PAL.vaultDark;
        ctx.fill();
        strokeInk(ctx, PAL.steel, 2.2, 4);

        // Inner bevel ring with rivets
        ctx.beginPath();
        ctx.arc(cx, cy, vaultR * 0.91, 0, Math.PI * 2);
        strokeInk(ctx, PAL.vaultRim, 1.3, 0);

        const rivetCount = 12;
        for (let r = 0; r < rivetCount; r++) {
          const ang = (r / rivetCount) * Math.PI * 2;
          const rx = cx + Math.cos(ang) * (vaultR * 0.955);
          const ry = cy + Math.sin(ang) * (vaultR * 0.955);
          ctx.beginPath();
          ctx.arc(rx, ry, 2.8, 0, Math.PI * 2);
          ctx.fillStyle = PAL.steel;
          ctx.fill();
        }
        ctx.restore();

        // 2. Rotating Brass Cylinder Housing & 120-deg Dial Markers
        const rotRad = (cylinderRotSpring.value * Math.PI) / 180;
        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate(rotRad);

        // Outer geared brass cylinder rim
        ctx.beginPath();
        const teeth = 24;
        for (let i = 0; i < teeth * 2; i++) {
          const a = (i / (teeth * 2)) * Math.PI * 2;
          const rad = i % 2 === 0 ? cylR * 1.07 : cylR * 1.01;
          const px = Math.cos(a) * rad;
          const py = Math.sin(a) * rad;
          if (i === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.closePath();
        ctx.fillStyle = '#18140C';
        ctx.fill();
        strokeInk(ctx, PAL.brass, 1.7, 4);

        // Three 120-degree inversion spoke arms
        for (let k = 0; k < 3; k++) {
          const ka = (k * 120 * Math.PI) / 180 - Math.PI * 0.5;
          ctx.beginPath();
          ctx.moveTo(Math.cos(ka) * (cylR * 0.88), Math.sin(ka) * (cylR * 0.88));
          ctx.lineTo(Math.cos(ka) * (cylR * 1.04), Math.sin(ka) * (cylR * 1.04));
          strokeInk(ctx, k === 0 ? PAL.amber : PAL.brass, k === 0 ? 3.0 : 1.8, k === 0 ? 6 : 0);
        }
        ctx.restore();

        // Hold-to-lock circular progress arc around the cylinder
        if (holdRatio > 0.01) {
          ctx.save();
          ctx.beginPath();
          ctx.arc(cx, cy, cylR * 1.13, -Math.PI * 0.5, -Math.PI * 0.5 + holdRatio * Math.PI * 2);
          strokeInk(ctx, PAL.emerald, 3.0, 10);
          ctx.restore();
        }

        // 3. Cutaway Pin-Tumbler Chamber & Vertical Semitone Pitch-Spacing Rack
        // Interior cutaway window remains upright so the player can always read the spacing slots cleanly!
        const winW = cylR * 1.48;
        const winH = cylR * 1.44;
        const winX = cx - winW * 0.5 + rattleOff * 0.5;
        const winY = cy - winH * 0.5;

        ctx.save();
        ctx.beginPath();
        ctx.roundRect(winX, winY, winW, winH, 14);
        ctx.fillStyle = 'rgba(7, 10, 18, 0.94)';
        ctx.fill();
        strokeInk(ctx, PAL.brass, 1.8, 3);

        // Semitone pitch ladder (0 = bottom slot, 10 = top slot)
        const rackTop = winY + winH * 0.16;
        const rackBot = winY + winH * 0.86;
        const maxSemi = 10;
        const semiToY = (semi) => lerp(rackBot, rackTop, clamp(semi, 0, maxSemi) / maxSemi);

        const shearX = winX + winW * 0.44;
        const keyHomeX = winX + winW * 0.21;
        const pinRightX = winX + winW * 0.80;

        // Faint semitone tick grid across the cutaway window
        for (let s = 0; s <= 9; s++) {
          const sy = semiToY(s);
          ctx.beginPath();
          ctx.moveTo(winX + 12, sy);
          ctx.lineTo(pinRightX, sy);
          strokeInk(ctx, 'rgba(108, 152, 200, 0.12)', 1.0, 0);
        }

        // Vertical Golden Shear Line
        ctx.beginPath();
        ctx.moveTo(shearX, rackTop - 12);
        ctx.lineTo(shearX, rackBot + 12);
        strokeInk(ctx, holdRatio > 0.1 ? PAL.emerald : PAL.amber, 1.6, holdRatio > 0.1 ? 8 : 3);

        ctx.font = '500 9px "IBM Plex Mono", monospace';
        ctx.fillStyle = PAL.amber;
        ctx.textAlign = 'center';
        ctx.fillText('SHEAR', shearX, rackTop - 18);

        // Highlight the 5-semitone WIDE GAP bracket when in 1st or 2nd inversion!
        if (spec.gapRange) {
          const gy0 = semiToY(spec.gapRange[0]);
          const gy1 = semiToY(spec.gapRange[1]);
          const gx = pinRightX + 10;
          ctx.beginPath();
          ctx.moveTo(gx - 5, gy0);
          ctx.lineTo(gx, gy0);
          ctx.lineTo(gx, gy1);
          ctx.lineTo(gx - 5, gy1);
          strokeInk(ctx, PAL.amber, 1.5, 4);

          ctx.save();
          ctx.font = '500 9px "IBM Plex Mono", monospace';
          ctx.fillStyle = PAL.amber;
          ctx.textAlign = 'left';
          ctx.textBaseline = 'middle';
          ctx.fillText('WIDE', gx + 4, (gy0 + gy1) * 0.5 - 6);
          ctx.fillText('GAP', gx + 4, (gy0 + gy1) * 0.5 + 6);
          ctx.restore();
        }

        // 4. Three Luminous Color-Coded Brass Pins (Tonic Gold, Third Cyan, Fifth Emerald)
        // Compute player's current held intervals relative to lowest note
        const heldIntervals =
          heldNotes.length > 0
            ? [...new Set(heldNotes.map((n) => ((n - heldNotes[0]) % 12 + 12) % 12))].sort((a, b) => a - b)
            : [];

        const alignT = clamp(pinAlignSpring.value, 0, 1);

        for (let p = 0; p < spec.intervals.length; p++) {
          const targetSemi = spec.intervals[p];
          const role = spec.roles[p];
          const rm = ROLE_META[role];
          const py = semiToY(targetSemi);

          const toothMatches = heldIntervals.includes(targetSemi);
          const pinSlide = toothMatches ? lerp(0.55, 1.0, alignT) : 0;
          const driverLeft = lerp(shearX + 14, shearX + 2, pinSlide) + (toothMatches ? 0 : rattleOff * 0.6);
          const driverW = Math.max(46, pinRightX - driverLeft);
          const pinPillW = Math.min(driverW - 6, Math.max(52, driverW * 0.72));

          // Upper spring coil behind the brass driver pin
          ctx.beginPath();
          const coilX0 = driverLeft + pinPillW + 2;
          const coilX1 = pinRightX - 2;
          if (coilX1 > coilX0 + 6) {
            for (let c = 0; c <= 6; c++) {
              const cxp = lerp(coilX0, coilX1, c / 6);
              const cyp = py + (c % 2 === 0 ? -4 : 4);
              if (c === 0) ctx.moveTo(cxp, py);
              else ctx.lineTo(cxp, cyp);
            }
            strokeInk(ctx, PAL.steel, 1.2, 0);
          }

          // Pin housing glow
          if (toothMatches) {
            drawLightPool(ctx, shearX + 16, py, 24, rm.rgb, 0.25 + alignT * 0.22);
          }

          // Rounded brass/color-coded tumbler pin body
          ctx.beginPath();
          ctx.roundRect(driverLeft, py - 8, pinPillW, 16, 5);
          ctx.fillStyle = toothMatches ? `rgba(${rm.rgb}, 0.34)` : 'rgba(22, 30, 44, 0.9)';
          ctx.fill();
          strokeInk(ctx, rm.color, toothMatches ? 2.0 : 1.4, toothMatches ? 8 : 0);

          // Role badge pill centered cleanly inside pin
          ctx.font = '600 9px "IBM Plex Mono", monospace';
          ctx.fillStyle = rm.color;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(rm.label, driverLeft + pinPillW * 0.5, py + 0.5);
        }

        // 5. Live Serrated Key Blade sliding in from left showing held chord teeth!
        const keySlide = clamp(keySlideSpring.value, 0, 1);
        if (heldIntervals.length > 0 || keySlide > 0.05) {
          const bladeX = lerp(winX - 20, keyHomeX, keySlide) + rattleOff * 0.45;
          const toothTipX = lerp(keyHomeX, shearX - 3, keySlide);

          ctx.save();
          // Vertical key spine
          ctx.beginPath();
          ctx.roundRect(bladeX - 10, rackTop - 6, 12, rackBot - rackTop + 12, 4);
          ctx.fillStyle = 'rgba(232, 182, 84, 0.25)';
          ctx.fill();
          strokeInk(ctx, PAL.brass, 1.6, 4);

          // Serrated teeth for each held pitch class relative to lowest held note
          for (const semi of heldIntervals) {
            if (semi > maxSemi) continue;
            const ty = semiToY(semi);
            const matched = spec.intervals.includes(semi);
            const toothColor = matched ? PAL.emerald : PAL.warn;

            ctx.beginPath();
            ctx.moveTo(bladeX + 2, ty - 5);
            ctx.lineTo(toothTipX - 6, ty - 5);
            ctx.lineTo(toothTipX, ty);
            ctx.lineTo(toothTipX - 6, ty + 5);
            ctx.lineTo(bladeX + 2, ty + 5);
            ctx.closePath();
            ctx.fillStyle = matched ? 'rgba(63, 227, 162, 0.32)' : 'rgba(255, 107, 90, 0.24)';
            ctx.fill();
            strokeInk(ctx, toothColor, 1.5, matched ? 6 : 0);
          }
          ctx.restore();
        }
        ctx.restore();

        // 6. Diegetic Pin-Order Plaque on left/right flank (only shown on wider viewports cleanly, scaled safely)
        const plaqueW = Math.min(148, Math.max(108, w * 0.17));
        const plaqueH = 88;
        const plaqueX = Math.max(18, cx - vaultR - plaqueW - 22);
        const plaqueY = cy - plaqueH * 0.5;
        if (plaqueX >= 14 && plaqueX + plaqueW < cx - vaultR + 8) {
          drawTechFrame(ctx, plaqueX, plaqueY, plaqueW, plaqueH, PAL.brass, 'rgba(9, 13, 22, 0.84)', 0);
          ctx.save();
          ctx.font = '500 10px "IBM Plex Mono", monospace';
          ctx.fillStyle = PAL.brass;
          ctx.textAlign = 'left';
          ctx.textBaseline = 'middle';
          ctx.fillText(spec.title, plaqueX + 10, plaqueY + 16);

          // Draw top-to-bottom pin order readout
          const orderRoles = [...spec.roles].reverse();
          for (let i = 0; i < orderRoles.length; i++) {
            const rm = ROLE_META[orderRoles[i]];
            const ry = plaqueY + 38 + i * 18;
            ctx.beginPath();
            ctx.arc(plaqueX + 16, ry, 4, 0, Math.PI * 2);
            ctx.fillStyle = rm.color;
            ctx.fill();
            ctx.fillStyle = INK.chalkSoft;
            ctx.fillText(`${i === 0 ? 'Top' : i === 1 ? 'Mid' : 'Bot'}: ${rm.label}`, plaqueX + 26, ry + 0.5);
          }
          ctx.restore();
        }

        // 7. Top-Left Header, Top-Right Diamonds & Bottom Caption
        const stepTag = lock.steps.length > 1 ? ` · Step ${stepIdx + 1}/${lock.steps.length}` : '';
        drawStageHeader(
          ctx,
          28,
          32,
          `Lock ${stageIdx + 1} of ${LOCKS.length} · ${lock.name}${stepTag}`,
          PAL.brass
        );
        drawStageDiamonds(ctx, w - 44, 32, LOCKS.length, stageIdx, PAL.brass);

        let captionText = spec.hint;
        if (clearHold > 0) {
          captionText = 'All brass tumblers aligned. Vault bolts thrown open.';
        } else if (holdRatio > 0.04) {
          captionText = `Pins aligned at shear line. Turning cylinder... ${Math.round(holdRatio * 100)}%`;
        } else if (diagnosticTimer > 0 && diagnosticHint) {
          captionText = diagnosticHint;
        }

        drawStageCaption(ctx, w, h, captionText, {
          color: INK.chalkSoft,
          accent: holdRatio > 0.04 ? PAL.emerald : 'rgba(232, 182, 84, 0.36)',
        });

        ctx.restore();
      },
    };
  },
};
