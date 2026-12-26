// worlds/ch11_041_stainedGlassRose.js · #041 STAINED GLASS ROSE (Chapter 11 · Slot 1)
// Nocturne Instrument Cinema v2: Midnight Gothic Rose-Window Studio.
// Palette: Amber Sun (#FFB840) · Chartres Cobalt (#4B8BFF) · Silver Lead (#CBD8EC) · Emerald Lead (#4AE09E) on #05070C.
// Mechanics (CHORD_SHAPE · Onboarding Harmonic Grip on ANY Root Key):
//   - Reads frame.chordInfo continuously in update(dt, frame).
//   - Hold the active ring's target chord quality on ANY root key for 0.42s to bloom that leaded petal ring permanently.
//   - 3 Rose Windows:
//       Window 0 (Dusk Rose):            ['major', 'minor']
//       Window 1 (Clerestory Triad):     ['fifth', 'major', 'minor']
//       Window 2 (Grand Cathedral Rose): ['major', 'minor', 'fifth', 'octave']

import {
  INK,
  clamp,
  lerp,
  SmoothSpring,
  paintStageBackdrop,
  drawLightPool,
  fillLuminousShape,
  strokeInk,
  drawStageDiamonds,
  drawStageCaption,
  drawStageHeader,
} from '../engine/lineArt.js';

const PAL = {
  amber: '#FFB840',
  amberRgb: '255, 184, 64',
  cobalt: '#4B8BFF',
  cobaltRgb: '75, 139, 255',
  silver: '#CBD8EC',
  silverRgb: '203, 216, 236',
  emerald: '#4AE09E',
  emeraldRgb: '74, 224, 158',
  stoneDark: '#0B0F1A',
  stoneMid: '#151D2F',
  stoneRim: '#2E3B56',
  leadDark: '#1C2436',
  oakDark: '#111623',
  brass: '#D4A857',
};

const CHORD_META = {
  major: {
    label: 'Sun Shape',
    intervals: [0, 4, 7],
    spacingText: '3 dots · wide left gap',
    pipGuide: '● · · · ● · · ●',
    color: PAL.amber,
    rgb: PAL.amberRgb,
    motif: 'sun',
  },
  minor: {
    label: 'Moon Shape',
    intervals: [0, 3, 7],
    spacingText: '3 dots · close left gap',
    pipGuide: '● · · ● · · · ●',
    color: PAL.cobalt,
    rgb: PAL.cobaltRgb,
    motif: 'moon',
  },
  fifth: {
    label: 'Arch Span',
    intervals: [0, 7],
    spacingText: '2 dots · 7 steps apart',
    pipGuide: '● · · · · · · ●',
    color: PAL.emerald,
    rgb: PAL.emeraldRgb,
    motif: 'arch',
  },
  octave: {
    label: 'Star Span',
    intervals: [0, 12],
    spacingText: '2 dots · matching key higher',
    pipGuide: '● · · · · · · · · · · · ●',
    color: PAL.silver,
    rgb: PAL.silverRgb,
    motif: 'star',
  },
};

const WINDOWS = [
  {
    name: 'Dusk Rose',
    rings: ['major', 'minor'],
    caption: 'Hold the matching glowing dot shape on the piano strip (or press Latch [L]).',
  },
  {
    name: 'Clerestory Triad',
    rings: ['fifth', 'major', 'minor'],
    caption: 'Start with the green Arch Span dots, then amber Sun and cobalt Moon.',
  },
  {
    name: 'Grand Cathedral Rose',
    rings: ['major', 'minor', 'fifth', 'octave'],
    caption: 'Bloom all four glass rings by matching each dot pattern on any starting key.',
  },
];

const HOLD_DURATION = 0.30;
const BLACK_SEMITONES = new Set([1, 3, 6, 8, 10]);

function matchesChordTarget(frame, targetQuality) {
  const notes = frame?.sortedNotes;
  if (!notes || notes.length < 2) {
    return { matched: false, rootNote: 60, heldQuality: null, heldIntervals: [] };
  }

  const lo = notes[0];
  const rawIntervals = notes.map((n) => n - lo);
  const uniqPc = [...new Set(rawIntervals.map((iv) => ((iv % 12) + 12) % 12))].sort((a, b) => a - b);
  const sig = uniqPc.join(',');
  const ciQuality = frame?.chordInfo?.quality || null;

  let effectiveQuality = ciQuality;
  if (notes.length === 2) {
    const span = notes[1] - lo;
    if (span === 12) effectiveQuality = 'octave';
    else if (((span % 12) + 12) % 12 === 7) effectiveQuality = 'fifth';
  } else if (sig === '0,7') {
    effectiveQuality = 'fifth';
  } else if (sig === '0' && notes[notes.length - 1] - lo === 12) {
    effectiveQuality = 'octave';
  }

  let matched = false;
  if (targetQuality === 'major') {
    matched = ciQuality === 'major';
  } else if (targetQuality === 'minor') {
    matched = ciQuality === 'minor';
  } else if (targetQuality === 'fifth') {
    matched =
      ciQuality === 'fifth' ||
      (notes.length === 2 && ((notes[1] - lo) % 12 === 7)) ||
      sig === '0,7';
  } else if (targetQuality === 'octave') {
    matched =
      ciQuality === 'octave' ||
      (notes.length === 2 && notes[1] - lo === 12) ||
      (notes.length >= 2 && notes[notes.length - 1] - lo === 12 && sig === '0');
  }

  return {
    matched,
    rootNote: frame?.chordInfo?.rootNote ?? lo,
    heldQuality: effectiveQuality,
    heldIntervals: rawIntervals.filter((iv) => iv >= 0 && iv <= 12),
  };
}

function traceLancetPetal(ctx, cx, cy, rIn, rOut, centerAngle, halfAng) {
  const rMid = lerp(rIn, rOut, 0.56);
  const aL = centerAngle - halfAng;
  const aR = centerAngle + halfAng;
  const aInL = centerAngle - halfAng * 0.62;
  const aInR = centerAngle + halfAng * 0.62;

  const pInLx = cx + Math.cos(aInL) * rIn;
  const pInLy = cy + Math.sin(aInL) * rIn;
  const pInRx = cx + Math.cos(aInR) * rIn;
  const pInRy = cy + Math.sin(aInR) * rIn;

  const pMidLx = cx + Math.cos(aL) * rMid;
  const pMidLy = cy + Math.sin(aL) * rMid;
  const pMidRx = cx + Math.cos(aR) * rMid;
  const pMidRy = cy + Math.sin(aR) * rMid;

  const pTipX = cx + Math.cos(centerAngle) * rOut;
  const pTipY = cy + Math.sin(centerAngle) * rOut;

  const ctrlOut = lerp(rMid, rOut, 0.62);
  const cLx = cx + Math.cos(centerAngle - halfAng * 0.55) * ctrlOut;
  const cLy = cy + Math.sin(centerAngle - halfAng * 0.55) * ctrlOut;
  const cRx = cx + Math.cos(centerAngle + halfAng * 0.55) * ctrlOut;
  const cRy = cy + Math.sin(centerAngle + halfAng * 0.55) * ctrlOut;

  ctx.beginPath();
  ctx.moveTo(pInLx, pInLy);
  ctx.lineTo(pMidLx, pMidLy);
  ctx.quadraticCurveTo(cLx, cLy, pTipX, pTipY);
  ctx.quadraticCurveTo(cRx, cRy, pMidRx, pMidRy);
  ctx.lineTo(pInRx, pInRy);
  ctx.arc(cx, cy, rIn, aInR, aInL, true);
  ctx.closePath();
}

function drawPetalMotif(ctx, motif, mx, my, size, color, alpha = 0.85) {
  if (size < 3 || alpha <= 0.02) return;
  ctx.save();
  ctx.globalAlpha = alpha;
  if (motif === 'sun') {
    ctx.beginPath();
    ctx.arc(mx, my, size * 0.42, 0, Math.PI * 2);
    ctx.fillStyle = color;
    ctx.fill();
    ctx.beginPath();
    for (let k = 0; k < 6; k++) {
      const a = (k / 6) * Math.PI * 2;
      ctx.moveTo(mx + Math.cos(a) * size * 0.58, my + Math.sin(a) * size * 0.58);
      ctx.lineTo(mx + Math.cos(a) * size * 0.96, my + Math.sin(a) * size * 0.96);
    }
    strokeInk(ctx, color, 1.1, 0);
  } else if (motif === 'moon') {
    ctx.beginPath();
    ctx.arc(mx, my, size * 0.68, -0.9, 2.3, false);
    ctx.arc(mx + size * 0.34, my - size * 0.16, size * 0.54, 2.1, -0.7, true);
    ctx.closePath();
    ctx.fillStyle = color;
    ctx.fill();
  } else if (motif === 'arch') {
    const hw = size * 0.52;
    ctx.beginPath();
    ctx.moveTo(mx - hw, my + size * 0.6);
    ctx.lineTo(mx - hw, my - size * 0.1);
    ctx.quadraticCurveTo(mx, my - size * 0.9, mx + hw, my - size * 0.1);
    ctx.lineTo(mx + hw, my + size * 0.6);
    strokeInk(ctx, color, 1.3, 0);
  } else {
    ctx.beginPath();
    ctx.moveTo(mx, my - size * 0.85);
    ctx.lineTo(mx + size * 0.25, my - size * 0.25);
    ctx.lineTo(mx + size * 0.85, my);
    ctx.lineTo(mx + size * 0.25, my + size * 0.25);
    ctx.lineTo(mx, my + size * 0.85);
    ctx.lineTo(mx - size * 0.25, my + size * 0.25);
    ctx.lineTo(mx - size * 0.85, my);
    ctx.lineTo(mx - size * 0.25, my - size * 0.25);
    ctx.closePath();
    ctx.fillStyle = color;
    ctx.fill();
  }
  ctx.restore();
}

function drawGothicArchFrame(ctx, cx, cy, roseR, overallGlow) {
  const archW = roseR * 2.52;
  const hw = archW * 0.5;
  const springY = cy + roseR * 0.16;
  const apexY = cy - roseR * 1.48;
  const baseBottomY = cy + roseR * 1.18;

  // Outer recessed gothic bay shadow
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(cx - hw, baseBottomY);
  ctx.lineTo(cx - hw, springY);
  ctx.quadraticCurveTo(cx - hw * 0.86, apexY + roseR * 0.36, cx, apexY);
  ctx.quadraticCurveTo(cx + hw * 0.86, apexY + roseR * 0.36, cx + hw, springY);
  ctx.lineTo(cx + hw, baseBottomY);
  ctx.closePath();
  ctx.fillStyle = 'rgba(8, 12, 22, 0.82)';
  ctx.fill();
  strokeInk(ctx, PAL.stoneRim, 2.0, overallGlow > 0.2 ? 8 : 0);

  // Inner arch molding rib
  const inset = roseR * 0.11;
  const ihw = hw - inset;
  ctx.beginPath();
  ctx.moveTo(cx - ihw, baseBottomY - 6);
  ctx.lineTo(cx - ihw, springY);
  ctx.quadraticCurveTo(cx - ihw * 0.86, apexY + inset + roseR * 0.34, cx, apexY + inset * 1.15);
  ctx.quadraticCurveTo(cx + ihw * 0.86, apexY + inset + roseR * 0.34, cx + ihw, springY);
  ctx.lineTo(cx + ihw, baseBottomY - 6);
  strokeInk(ctx, 'rgba(203, 216, 236, 0.22)', 1.2, 0);

  // Trefoil spandrel rosettes in upper arch shoulders
  const spandrelOffsetX = roseR * 0.78;
  const spandrelY = cy - roseR * 0.82;
  const spandrelR = Math.max(6, roseR * 0.12);
  for (const dir of [-1, 1]) {
    ctx.beginPath();
    ctx.arc(cx + dir * spandrelOffsetX, spandrelY, spandrelR, 0, Math.PI * 2);
    strokeInk(ctx, 'rgba(203, 216, 236, 0.26)', 1.1, 0);
  }
  ctx.restore();
}

function drawLecternGuide(ctx, cx, topY, width, height, targetQuality, heldCheck, chargeProgress) {
  const meta = CHORD_META[targetQuality];
  const lx = cx - width * 0.5;

  ctx.save();
  // Brass support brackets
  ctx.beginPath();
  ctx.moveTo(cx - width * 0.28, topY + height);
  ctx.lineTo(cx - width * 0.34, topY + height + 10);
  ctx.moveTo(cx + width * 0.28, topY + height);
  ctx.lineTo(cx + width * 0.34, topY + height + 10);
  strokeInk(ctx, PAL.brass, 1.6, 0);

  // Lectern board
  ctx.beginPath();
  ctx.roundRect(lx, topY, width, height, 10);
  ctx.fillStyle = 'rgba(13, 18, 30, 0.92)';
  ctx.fill();
  strokeInk(ctx, meta.color, 1.5, chargeProgress > 0.05 ? 10 : 3);

  // Inset filigree rim
  ctx.beginPath();
  ctx.roundRect(lx + 5, topY + 5, width - 10, height - 10, 7);
  strokeInk(ctx, 'rgba(203, 216, 236, 0.16)', 1.0, 0);

  // Top label row inside lectern
  const compact = height < 72;
  const labelY = topY + (compact ? 17 : 20);
  ctx.font = `600 ${compact ? 11 : 12.5}px "IBM Plex Mono", monospace`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = meta.color;
  ctx.fillText(`${meta.label}  ·  ${meta.pipGuide}`, cx, labelY);

  // 13-semitone mini keybed pip strip (0..12)
  const pipCount = 13;
  const stripW = Math.min(width - 42, compact ? 270 : 350);
  const stepX = stripW / (pipCount - 1);
  const startX = cx - stripW * 0.5;
  const basePipY = topY + (compact ? 43 : 51);
  const targetSet = new Set(meta.intervals);
  const heldSet = new Set(heldCheck.heldIntervals);

  // Horizontal connecting rail
  ctx.beginPath();
  ctx.moveTo(startX, basePipY);
  ctx.lineTo(startX + stripW, basePipY);
  strokeInk(ctx, 'rgba(203, 216, 236, 0.18)', 1.1, 0);

  for (let iv = 0; iv < pipCount; iv++) {
    const px = startX + iv * stepX;
    const isBlackStep = BLACK_SEMITONES.has(iv);
    const py = basePipY + (isBlackStep ? -5 : 3);
    const isTarget = targetSet.has(iv);
    const isHeld = heldSet.has(iv);
    const r = isTarget ? (compact ? 6.2 : 7.2) : (compact ? 3.2 : 3.6);

    if (isTarget) {
      drawLightPool(ctx, px, py, r * 2.6, meta.rgb, isHeld ? 0.45 : 0.2);
    }

    ctx.beginPath();
    ctx.arc(px, py, r, 0, Math.PI * 2);
    if (isHeld && isTarget) {
      ctx.fillStyle = meta.color;
      ctx.fill();
      strokeInk(ctx, INK.chalk, 1.5, 6);
    } else if (isTarget) {
      ctx.fillStyle = `rgba(${meta.rgb}, 0.22)`;
      ctx.fill();
      strokeInk(ctx, meta.color, 1.5, 4);
    } else if (isHeld) {
      ctx.fillStyle = INK.cyan;
      ctx.fill();
      strokeInk(ctx, INK.chalk, 1.1, 4);
    } else {
      ctx.fillStyle = isBlackStep ? '#121826' : '#1E273B';
      ctx.fill();
      strokeInk(ctx, 'rgba(203, 216, 236, 0.24)', 0.9, 0);
    }

    if (isTarget && !compact) {
      ctx.font = '500 9.5px "IBM Plex Mono", monospace';
      ctx.fillStyle = isHeld ? INK.chalk : 'rgba(242, 244, 248, 0.65)';
      ctx.textAlign = 'center';
      ctx.fillText(String(iv), px, basePipY + 18);
    }
  }

  // Gentle live feedback line if holding a different chord shape
  if (!heldCheck.matched && heldCheck.heldIntervals.length >= 2) {
    const heldLabel = CHORD_META[heldCheck.heldQuality]?.label || `${heldCheck.heldIntervals.length}-note shape`;
    ctx.font = '500 10px "IBM Plex Mono", monospace';
    ctx.fillStyle = 'rgba(242, 244, 248, 0.62)';
    ctx.textAlign = 'center';
    ctx.fillText(`Holding ${heldLabel} · match the lit dots below`, cx, topY + height - 10);
  }
  ctx.restore();
}

export const stainedGlassRoseWorld = {
  id: '041_stained_glass_rose',
  number: 41,
  chapter: 11,
  slotInChapter: 1,
  title: 'STAINED GLASS ROSE',
  subtitle: 'Chartres Cathedral Loom',
  normalizationMode: 'CHORD_SHAPE',
  pacing: 'untimed',

  create() {
    let foley = null;
    let stageIdx = 0;
    let activeRingIdx = 0;
    let ringLit = [];
    let ringBloomSprings = [];
    let holdTimer = 0;
    let advanceTimer = 0;
    let clearHold = 0;
    let time = 0;
    let lastHeldCheck = { matched: false, rootNote: 60, heldQuality: null, heldIntervals: [] };

    const chargeSpring = new SmoothSpring(0, 210, 22);
    const oculusSpring = new SmoothSpring(0.25, 140, 16);

    function loadStage(idx) {
      stageIdx = idx;
      const win = WINDOWS[idx];
      activeRingIdx = 0;
      ringLit = win.rings.map(() => false);
      ringBloomSprings = win.rings.map(() => new SmoothSpring(0, 140, 15));
      holdTimer = 0;
      advanceTimer = 0;
      chargeSpring.snap(0);
      oculusSpring.snap(0.25);
    }

    function bloomActiveRing(rootNote) {
      const win = WINDOWS[stageIdx];
      const quality = win.rings[activeRingIdx];
      ringLit[activeRingIdx] = true;
      ringBloomSprings[activeRingIdx].target = 1;
      ringBloomSprings[activeRingIdx].kick(2.8);
      oculusSpring.kick(2.2);
      oculusSpring.target = Math.min(1, 0.35 + ((activeRingIdx + 1) / win.rings.length) * 0.65);

      foley?.playChordBloom(quality, rootNote);

      holdTimer = 0;
      chargeSpring.snap(0);

      if (activeRingIdx + 1 < win.rings.length) {
        activeRingIdx += 1;
      } else {
        activeRingIdx = win.rings.length;
        if (stageIdx + 1 < WINDOWS.length) {
          advanceTimer = 0.72;
        } else {
          foley?.playWorldStinger('brass');
          clearHold = 0.01;
        }
      }
    }

    return {
      init(env) {
        foley = env?.foley || null;
        clearHold = 0;
        time = 0;
        lastHeldCheck = { matched: false, rootNote: 60, heldQuality: null, heldIntervals: [] };
        loadStage(0);
      },

      resetRoom() {
        foley?.playResetSoft();
        clearHold = 0;
        lastHeldCheck = { matched: false, rootNote: 60, heldQuality: null, heldIntervals: [] };
        loadStage(stageIdx);
      },

      onInput() {
        // Chord recognition happens continuously from held notes in update(dt, frame).
      },

      update(dt, frame) {
        const step = Math.min(dt, 0.05);
        time += step;

        chargeSpring.update(step);
        oculusSpring.update(step);
        for (let i = 0; i < ringBloomSprings.length; i++) {
          ringBloomSprings[i].update(step);
        }

        if (clearHold > 0) {
          clearHold += step;
          if (clearHold >= 0.85) return { cleared: true };
          return null;
        }

        if (advanceTimer > 0) {
          advanceTimer -= step;
          if (advanceTimer <= 0) {
            loadStage(stageIdx + 1);
          }
          return null;
        }

        const win = WINDOWS[stageIdx];
        if (activeRingIdx < win.rings.length) {
          const targetQuality = win.rings[activeRingIdx];
          const check = matchesChordTarget(frame, targetQuality);
          lastHeldCheck = check;

          if (check.matched) {
            holdTimer += step;
            chargeSpring.target = clamp(holdTimer / HOLD_DURATION, 0, 1);
            if (holdTimer >= HOLD_DURATION) {
              bloomActiveRing(check.rootNote);
            }
          } else {
            holdTimer = Math.max(0, holdTimer - step * 2.2);
            chargeSpring.target = clamp(holdTimer / HOLD_DURATION, 0, 1);
          }
        }

        return null;
      },

      render(ctx, w, h, frame) {
        const win = WINDOWS[stageIdx];
        const ringCount = win.rings.length;
        const litCount = ringLit.filter(Boolean).length;
        const overallGlow = litCount / Math.max(1, ringCount);

        const compact = h < 500;
        const roseR = clamp(Math.min(w * 0.25, h * (compact ? 0.25 : 0.26)), 74, 195);
        const roseCx = w * 0.5;
        const roseCy = compact ? h * 0.39 : h * 0.40;

        paintStageBackdrop(ctx, w, h, {
          spotX: roseCx,
          spotY: roseCy,
          spotR: Math.max(w, h) * 0.65,
          spotColor: overallGlow > 0.45 ? 'rgba(75, 139, 255, 0.22)' : 'rgba(28, 42, 74, 0.24)',
        });

        ctx.save();

        // 1. Ambient stained-glass glow behind rose window
        if (overallGlow > 0 || chargeSpring.value > 0.05) {
          const activeMeta = CHORD_META[win.rings[Math.min(activeRingIdx, ringCount - 1)]];
          drawLightPool(
            ctx,
            roseCx,
            roseCy,
            roseR * (1.55 + overallGlow * 0.35),
            activeMeta.rgb,
            0.12 + overallGlow * 0.16 + chargeSpring.value * 0.12
          );
        }

        // 2. Gothic Cathedral Stone Arch Frame
        drawGothicArchFrame(ctx, roseCx, roseCy, roseR, overallGlow);

        // 3. Outer Leaded Stone Wheel Rim
        ctx.beginPath();
        ctx.arc(roseCx, roseCy, roseR * 1.03, 0, Math.PI * 2);
        ctx.fillStyle = PAL.stoneDark;
        ctx.fill();
        strokeInk(ctx, PAL.silver, 1.8, overallGlow > 0.5 ? 8 : 2);

        // 4. Concentric Leaded Petal Rings (inner -> outer)
        const oculusR = roseR * 0.19;
        const ringBandSpan = (roseR * 0.96 - oculusR) / ringCount;

        for (let rIdx = 0; rIdx < ringCount; rIdx++) {
          const quality = win.rings[rIdx];
          const meta = CHORD_META[quality];
          const isLit = ringLit[rIdx];
          const isActive = rIdx === activeRingIdx && advanceTimer <= 0 && clearHold <= 0;
          const bloomVal = clamp(ringBloomSprings[rIdx]?.value ?? (isLit ? 1 : 0), 0, 1.25);
          const chargeVal = isActive ? clamp(chargeSpring.value, 0, 1) : 0;

          const rIn = oculusR + rIdx * ringBandSpan + 3;
          const rOut = oculusR + (rIdx + 1) * ringBandSpan - 3;
          const petalCount = 8 + rIdx * 4;
          const stepAng = (Math.PI * 2) / petalCount;
          const halfAng = stepAng * 0.42;

          // Subtle ring track ring
          ctx.beginPath();
          ctx.arc(roseCx, roseCy, (rIn + rOut) * 0.5, 0, Math.PI * 2);
          strokeInk(
            ctx,
            isActive ? `rgba(${meta.rgb}, 0.36)` : 'rgba(203, 216, 236, 0.12)',
            isActive ? 1.4 : 0.9,
            0
          );

          for (let p = 0; p < petalCount; p++) {
            const ang = -Math.PI * 0.5 + p * stepAng;
            const petalCharge = isLit
              ? 1
              : isActive
              ? clamp(chargeVal * petalCount - p + 0.35, 0, 1)
              : 0;
            const petalLit = clamp(Math.max(bloomVal, petalCharge), 0, 1.2);

            traceLancetPetal(ctx, roseCx, roseCy, rIn, rOut, ang, halfAng);

            if (petalLit > 0.03) {
              const midR = (rIn + rOut) * 0.5;
              const px = roseCx + Math.cos(ang) * midR;
              const py = roseCy + Math.sin(ang) * midR;
              fillLuminousShape(ctx, {
                cx: px,
                cy: py,
                radius: Math.max(10, (rOut - rIn) * 0.85),
                strokeColor: isLit ? meta.color : lerp(0.5, 1, petalLit) > 0.7 ? meta.color : PAL.silver,
                innerRgb: meta.rgb,
                coreAlpha: 0.16 + 0.38 * Math.min(1, petalLit),
                edgeAlpha: 0.05 + 0.12 * Math.min(1, petalLit),
                lineWidth: isLit ? 1.7 : 1.35,
                glow: isLit ? 9 : 4,
              });

              const motifR = lerp(rIn, rOut, 0.52);
              const mx = roseCx + Math.cos(ang) * motifR;
              const my = roseCy + Math.sin(ang) * motifR;
              const motifSize = Math.min(rOut - rIn, rOut * stepAng) * 0.28;
              drawPetalMotif(ctx, meta.motif, mx, my, motifSize, meta.color, 0.4 + 0.6 * Math.min(1, petalLit));
            } else {
              ctx.fillStyle = isActive ? 'rgba(20, 28, 46, 0.78)' : 'rgba(11, 15, 26, 0.72)';
              ctx.fill();
              strokeInk(
                ctx,
                isActive ? `rgba(${meta.rgb}, 0.52)` : 'rgba(203, 216, 236, 0.2)',
                isActive ? 1.3 : 1.0,
                0
              );
            }
          }

          // Smooth golden progress arc around the active ring while holding
          if (isActive && chargeVal > 0.02) {
            ctx.beginPath();
            ctx.arc(
              roseCx,
              roseCy,
              rOut + 2,
              -Math.PI * 0.5,
              -Math.PI * 0.5 + Math.PI * 2 * chargeVal
            );
            strokeInk(ctx, meta.color, 2.6, 10);
          }
        }

        // 5. Central Sun Oculus Medallion
        const ocLevel = clamp(oculusSpring.value, 0.2, 1.2);
        drawLightPool(ctx, roseCx, roseCy, oculusR * 2.2, PAL.amberRgb, 0.16 + 0.24 * ocLevel);
        ctx.beginPath();
        ctx.arc(roseCx, roseCy, oculusR, 0, Math.PI * 2);
        fillLuminousShape(ctx, {
          cx: roseCx,
          cy: roseCy,
          radius: oculusR,
          strokeColor: PAL.silver,
          innerRgb: PAL.amberRgb,
          coreAlpha: 0.24 + 0.34 * Math.min(1, ocLevel),
          edgeAlpha: 0.08,
          lineWidth: 2.0,
          glow: 10,
        });
        drawPetalMotif(ctx, 'sun', roseCx, roseCy, oculusR * 0.54, PAL.amber, 0.65 + 0.35 * Math.min(1, ocLevel));

        // 6. Workbench Lectern & Live Chord Spacing Pip Guide below the rose
        const activeQuality = win.rings[Math.min(activeRingIdx, ringCount - 1)];
        const liveCheck = frame ? matchesChordTarget(frame, activeQuality) : lastHeldCheck;
        const lecternW = clamp(w * (compact ? 0.82 : 0.48), 320, 560);
        const lecternH = compact ? 68 : 88;
        const lecternY = Math.min(h - lecternH - 42, roseCy + roseR + (compact ? 22 : 34));
        drawLecternGuide(ctx, roseCx, lecternY, lecternW, lecternH, activeQuality, liveCheck, chargeSpring.value);

        // 7. Standard Top-Left Stage Header, Top-Right Progress Diamonds, Bottom Caption
        drawStageHeader(
          ctx,
          28,
          32,
          `Rose ${stageIdx + 1} of ${WINDOWS.length} · ${win.name} (${litCount}/${ringCount})`,
          PAL.amber
        );
        drawStageDiamonds(ctx, w - 44, 32, WINDOWS.length, stageIdx, PAL.amber);

        let captionText = win.caption;
        if (clearHold > 0) {
          captionText = 'All three stained-glass rose windows are radiant.';
        } else if (advanceTimer > 0) {
          captionText = `${win.name} illuminated. Preparing the next rose frame.`;
        } else if (activeRingIdx < ringCount) {
          const m = CHORD_META[win.rings[activeRingIdx]];
          captionText = `Ring ${activeRingIdx + 1} of ${ringCount}: hold the ${m.label} dots (${m.spacingText}) on any starting key.`;
        }

        drawStageCaption(ctx, w, h, captionText, {
          color: INK.chalkSoft,
          accent: 'rgba(255, 184, 64, 0.34)',
        });

        ctx.restore();
      },

      getPianoSpec(frame) {
        const win = WINDOWS[stageIdx];
        const q = win.rings[Math.min(activeRingIdx, win.rings.length - 1)];
        const meta = CHORD_META[q] || CHORD_META.major;
        const anchor = frame?.sortedNotes?.length ? clamp(frame.sortedNotes[0], 48, 60) : 60;
        const highlights = meta.intervals
          .map((iv) => anchor + iv)
          .filter((n) => n >= 48 && n <= 72)
          .map((n) => ({ note: n, color: meta.color, dot: true }));
        return {
          range: [48, 72],
          highlights,
          holdProgress: chargeSpring.value > 0.02 ? clamp(chargeSpring.value, 0, 1) : 0,
          holdColor: meta.color,
          leftNote: `${meta.label.toUpperCase()}`,
        };
      },

      destroy() {},
    };
  },
};
