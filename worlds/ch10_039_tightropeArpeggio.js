// worlds/ch10_039_tightropeArpeggio.js · #039 TIGHTROPE ARPEGGIO (Chapter 10 · Slot 3)
// Nocturne Instrument Cinema v2: Midnight Circus Big-Top Rafters.
// Palette: Circus Coral (#FF5D6C) · Starlight Gold (#F7CF65) · Canvas Cobalt (#5378C8) on #05070C.
// Mechanics (LOCAL_RELATIVE · Sneaky Arpeggio Skips):
//   - First note anchors the unicycle acrobat on Ring 0 (left platform) with zero penalty.
//   - Subsequent hoops require a relative interval leap from prevNote:
//       third (+3 or +4), fourth (+5), downFifth (-7).
//   - Act 0 is forgiving per-hoop; Acts 1 & 2 drop softly to the safety net (0.45s) on a slip.

import {
  INK,
  seeded,
  clamp,
  lerp,
  SmoothSpring,
  paintStageBackdrop,
  drawLightPool,
  fillLuminousShape,
  strokeInk,
  drawTechFrame,
  drawStageDiamonds,
  drawStageCaption,
  drawStageHeader,
} from '../engine/lineArt.js';

const PAL = {
  coral: '#FF5D6C',
  coralRgb: '255, 93, 108',
  gold: '#F7CF65',
  goldRgb: '247, 207, 101',
  cobalt: '#5378C8',
  cobaltRgb: '83, 120, 200',
  ivory: '#FAF4E6',
  ivoryRgb: '250, 244, 230',
  canopyDeep: '#0B1020',
  canopyMid: '#131C33',
  rigIron: '#1C263D',
  rigRim: '#3D4F76',
  netBlue: '#3F5D9E',
  emerald: '#34E89E',
  emeraldRgb: '52, 232, 158',
};

const INTERVALS = {
  third: {
    deltas: [3, 4],
    label: 'UP A 3RD',
    sub: '+3 / +4',
    pips: 2,
    dir: 1,
    hint: 'Leap up a 3rd (+3 or +4 semitones)',
  },
  fourth: {
    deltas: [5],
    label: 'UP A 4TH',
    sub: '+5',
    pips: 3,
    dir: 1,
    hint: 'Leap up a 4th (+5 semitones)',
  },
  downFifth: {
    deltas: [-7],
    label: 'DOWN A 5TH',
    sub: '-7',
    pips: 4,
    dir: -1,
    hint: 'Drop down a 5th (-7 semitones)',
  },
};

const ACTS = [
  {
    name: 'Act I: Open Triad',
    ringElevs: [0, 0.34, 0.72],
    leaps: ['third', 'third'],
    forgiving: true,
    caption: 'Play any low key to mount Ring 1, then leap up a 3rd (+3 or +4) through each hoop.',
  },
  {
    name: 'Act II: Full Octave Arpeggio',
    ringElevs: [0, 0.3, 0.62, 1.0],
    leaps: ['third', 'third', 'fourth'],
    forgiving: false,
    caption: 'Climb the full arpeggio in one run: up a 3rd, up a 3rd, then up a 4th (+5).',
  },
  {
    name: 'Act III: Trapeze Finale',
    ringElevs: [0, 0.32, 0.66, 1.0, 0.44],
    leaps: ['third', 'third', 'fourth', 'downFifth'],
    forgiving: false,
    caption: 'Finale: climb +3/+4, +3/+4, +5 to the apex, then drop down a 5th (-7) to finish.',
  },
];

function computeStageMetrics(w, h) {
  const wireL = w * 0.14;
  const wireR = w * 0.86;
  const baseWireY = h * 0.63;
  const apexRise = h * 0.23;
  const netY = h * 0.79;
  const canopyPeakY = h * 0.08;
  return { wireL, wireR, baseWireY, apexRise, netY, canopyPeakY };
}

function getRingPos(act, idx, metrics) {
  const count = act.ringElevs.length;
  const t = count > 1 ? idx / (count - 1) : 0;
  const x = lerp(metrics.wireL, metrics.wireR, t);
  const y = metrics.baseWireY - act.ringElevs[idx] * metrics.apexRise;
  return { x, y, t };
}

export const tightropeArpeggioWorld = {
  id: '039_tightrope_arpeggio',
  number: 39,
  chapter: 10,
  slotInChapter: 3,
  title: 'TIGHTROPE ARPEGGIO',
  subtitle: 'Midnight Circus Rafters',
  normalizationMode: 'LOCAL_RELATIVE',
  pacing: 'untimed',

  create() {
    let foley = null;
    let stageIdx = 0;
    let ringIdx = -1; // -1 = waiting for first anchor key
    let anchorNote = null;
    let prevNote = null;
    let caughtFlags = [];
    let hoopSprings = [];

    let advanceTimer = 0;
    let clearHold = 0;
    let netFallTimer = 0;
    let wobbleTimer = 0;
    let wobbleText = '';
    let burstTimer = 0;
    let wheelAngle = 0;
    let time = 0;

    // Critically-damped springs for expressive unicycle & pole physics
    const acroPosSpring = new SmoothSpring(0, 145, 18);
    const hopSpring = new SmoothSpring(0, 260, 17);
    const fallDropSpring = new SmoothSpring(0, 180, 16);
    const poleTiltSpring = new SmoothSpring(0, 130, 11);
    const netSagSpring = new SmoothSpring(0, 190, 12);
    const capTiltSpring = new SmoothSpring(0, 160, 14);

    function loadAct(idx) {
      stageIdx = idx;
      const act = ACTS[idx];
      ringIdx = -1;
      anchorNote = null;
      prevNote = null;
      caughtFlags = act.ringElevs.map(() => false);
      hoopSprings = act.ringElevs.map(() => new SmoothSpring(0, 165, 16));
      advanceTimer = 0;
      netFallTimer = 0;
      wobbleTimer = 0;
      wobbleText = '';
      burstTimer = 0;
      acroPosSpring.snap(0);
      hopSpring.snap(0);
      fallDropSpring.snap(0);
      poleTiltSpring.snap(0);
      netSagSpring.snap(0);
      capTiltSpring.snap(0);
    }

    function resetActiveRun() {
      const act = ACTS[stageIdx];
      ringIdx = -1;
      anchorNote = null;
      prevNote = null;
      caughtFlags = act.ringElevs.map(() => false);
      hoopSprings = act.ringElevs.map(() => new SmoothSpring(0, 165, 16));
      acroPosSpring.target = 0;
      fallDropSpring.target = 0;
      poleTiltSpring.target = 0;
      capTiltSpring.target = 0;
    }

    function catchRing(idx, note, dir = 1) {
      const act = ACTS[stageIdx];
      ringIdx = idx;
      if (idx === 0) anchorNote = note;
      prevNote = note;
      caughtFlags[idx] = true;
      hoopSprings[idx].target = 1;
      hoopSprings[idx].kick(3.2);

      acroPosSpring.target = idx;
      hopSpring.kick(-9.0);
      poleTiltSpring.kick(dir * 2.8);
      capTiltSpring.kick(-dir * 2.2);
      wheelAngle += dir * 1.4;
      burstTimer = 0.42;
      wobbleTimer = 0;
      wobbleText = '';

      foley?.playBellChime(note);

      if (ringIdx === act.ringElevs.length - 1) {
        foley?.playChordBloom('major', anchorNote ?? note);
        if (stageIdx + 1 < ACTS.length) {
          advanceTimer = 0.72;
        } else {
          foley?.playWorldStinger('tabletop');
          clearHold = 0.01;
        }
      }
    }

    function triggerSlip(msg, dropToNet) {
      wobbleTimer = 0.65;
      wobbleText = msg;
      poleTiltSpring.kick(4.6);
      capTiltSpring.kick(-3.4);
      foley?.playResetSoft();

      if (dropToNet) {
        netFallTimer = 0.45;
        fallDropSpring.target = 1;
        netSagSpring.kick(5.2);
      }
    }

    return {
      init(env) {
        foley = env?.foley || null;
        clearHold = 0;
        time = 0;
        loadAct(0);
      },

      resetRoom() {
        foley?.playResetSoft();
        loadAct(stageIdx);
      },

      onInput(evt) {
        if (!evt || evt.type !== 'noteOn') return;
        if (clearHold > 0 || advanceTimer > 0 || netFallTimer > 0) return;

        const act = ACTS[stageIdx];
        const note = evt.note;

        // First note mounts Ring 0 cleanly with zero penalty
        if (ringIdx < 0) {
          catchRing(0, note, 1);
          return;
        }

        if (ringIdx >= act.ringElevs.length - 1) return;

        const delta = note - prevNote;
        if (delta === 0) {
          poleTiltSpring.kick(0.7);
          return;
        }

        const leapKey = act.leaps[ringIdx];
        const spec = INTERVALS[leapKey];
        if (spec.deltas.includes(delta)) {
          catchRing(ringIdx + 1, note, spec.dir);
          return;
        }

        // Gentle slip feedback
        if (act.forgiving) {
          // If still on Ring 0 and player ran out of high keys by pressing lower, re-anchor cleanly
          if (ringIdx === 0 && delta < 0) {
            prevNote = note;
            anchorNote = note;
          }
          triggerSlip(spec.hint, false);
        } else {
          triggerSlip(spec.hint, true);
        }
      },

      update(dt) {
        const step = Math.min(dt, 0.05);
        time += step;

        const prevPos = acroPosSpring.value;
        acroPosSpring.update(step);
        wheelAngle += (acroPosSpring.value - prevPos) * 4.8;

        hopSpring.update(step);
        fallDropSpring.update(step);
        poleTiltSpring.update(step);
        netSagSpring.update(step);
        capTiltSpring.update(step);

        for (let i = 0; i < hoopSprings.length; i++) {
          hoopSprings[i].update(step);
        }

        if (wobbleTimer > 0) wobbleTimer = Math.max(0, wobbleTimer - step);
        if (burstTimer > 0) burstTimer = Math.max(0, burstTimer - step);

        if (netFallTimer > 0) {
          netFallTimer -= step;
          if (netFallTimer <= 0) {
            netFallTimer = 0;
            resetActiveRun();
          }
        }

        if (clearHold > 0) {
          clearHold += step;
          if (clearHold >= 1.38) return { cleared: true };
          return null;
        }

        if (advanceTimer > 0) {
          advanceTimer -= step;
          if (advanceTimer <= 0) {
            loadAct(stageIdx + 1);
          }
        }

        return null;
      },

      render(ctx, w, h) {
        const act = ACTS[stageIdx];
        const count = act.ringElevs.length;
        const m = computeStageMetrics(w, h);

        paintStageBackdrop(ctx, w, h, {
          spotX: w * 0.5,
          spotY: h * 0.34,
          spotR: Math.max(w, h) * 0.68,
          spotColor: 'rgba(83, 120, 200, 0.16)',
        });

        ctx.save();

        // 1. Big-Top Canopy Ribs & Scalloped Valance
        const apexX = w * 0.5;
        const apexY = m.canopyPeakY;

        drawLightPool(ctx, apexX, apexY + 26, Math.min(w, h) * 0.24, PAL.goldRgb, 0.12);

        // Curved tent roof ribs radiating from apex
        const ribCount = 9;
        for (let i = 0; i < ribCount; i++) {
          const frac = i / (ribCount - 1);
          const endX = lerp(w * 0.02, w * 0.98, frac);
          const endY = h * 0.28 + Math.sin(frac * Math.PI) * 18;
          const ctrlX = lerp(apexX, endX, 0.54);
          const ctrlY = lerp(apexY, endY, 0.34);

          ctx.beginPath();
          ctx.moveTo(apexX, apexY);
          ctx.quadraticCurveTo(ctrlX, ctrlY, endX, endY);
          strokeInk(
            ctx,
            i % 2 === 0 ? 'rgba(83, 120, 200, 0.24)' : 'rgba(255, 93, 108, 0.18)',
            1.4,
            0
          );
        }

        // Scalloped big-top valance swags along top rafters
        const swagCount = 8;
        const swagW = (w * 0.92) / swagCount;
        ctx.beginPath();
        for (let i = 0; i < swagCount; i++) {
          const sx0 = w * 0.04 + i * swagW;
          const sx1 = sx0 + swagW;
          const sy = h * 0.13 + Math.abs(i - (swagCount - 1) * 0.5) * 4;
          ctx.moveTo(sx0, sy);
          ctx.quadraticCurveTo((sx0 + sx1) * 0.5, sy + 20, sx1, sy);
        }
        strokeInk(ctx, 'rgba(247, 207, 101, 0.24)', 1.3, 0);

        // Twin Rigging Floodlight Cones from upper rafters
        const lamps = [
          { lx: w * 0.23, ly: h * 0.12, tx: w * 0.38, ty: h * 0.66, rgb: PAL.goldRgb, color: PAL.gold },
          { lx: w * 0.77, ly: h * 0.12, tx: w * 0.62, ty: h * 0.66, rgb: PAL.coralRgb, color: PAL.coral },
        ];
        lamps.forEach((lp) => {
          const beamG = ctx.createLinearGradient(lp.lx, lp.ly, lp.tx, lp.ty);
          beamG.addColorStop(0, `rgba(${lp.rgb}, 0.16)`);
          beamG.addColorStop(0.65, `rgba(${lp.rgb}, 0.05)`);
          beamG.addColorStop(1, `rgba(${lp.rgb}, 0)`);

          ctx.beginPath();
          ctx.moveTo(lp.lx - 6, lp.ly + 4);
          ctx.lineTo(lp.lx + 6, lp.ly + 4);
          ctx.lineTo(lp.tx + w * 0.13, lp.ty);
          ctx.lineTo(lp.tx - w * 0.13, lp.ty);
          ctx.closePath();
          ctx.fillStyle = beamG;
          ctx.fill();

          // Floodlight housing silhouette
          ctx.beginPath();
          ctx.arc(lp.lx, lp.ly, 7, 0, Math.PI * 2);
          ctx.fillStyle = PAL.rigIron;
          ctx.fill();
          strokeInk(ctx, lp.color, 1.5, 6);
        });

        // 2. Rigging Platforms & Safety Net Below
        const p0 = getRingPos(act, 0, m);
        const pLast = getRingPos(act, count - 1, m);

        [
          { px: p0.x, py: p0.y, side: -1 },
          { px: pLast.x, py: pLast.y, side: 1 },
        ].forEach((plat) => {
          const pw = 46;
          const postX = plat.px + plat.side * 12;
          // Tower stanchion
          ctx.beginPath();
          ctx.moveTo(postX - 9, h * 0.9);
          ctx.lineTo(postX - 5, plat.py + 16);
          ctx.lineTo(postX + 5, plat.py + 16);
          ctx.lineTo(postX + 9, h * 0.9);
          strokeInk(ctx, PAL.rigRim, 1.8, 0);

          // Platform deck curve
          ctx.beginPath();
          ctx.moveTo(plat.px - pw * 0.5, plat.py + 14);
          ctx.quadraticCurveTo(plat.px, plat.py + 11, plat.px + pw * 0.5, plat.py + 14);
          ctx.lineTo(plat.px + pw * 0.42, plat.py + 21);
          ctx.lineTo(plat.px - pw * 0.42, plat.py + 21);
          ctx.closePath();
          ctx.fillStyle = PAL.rigIron;
          ctx.fill();
          strokeInk(ctx, PAL.gold, 1.4, 4);
        });

        // Curved Catenary Safety Net
        const netL = m.wireL - 22;
        const netR = m.wireR + 22;
        const netSag = 16 + netSagSpring.value * 14;
        for (let r = 0; r < 3; r++) {
          ctx.beginPath();
          ctx.moveTo(netL, m.netY + r * 6);
          ctx.quadraticCurveTo(w * 0.5, m.netY + netSag + r * 7, netR, m.netY + r * 6);
          strokeInk(ctx, `rgba(83, 120, 200, ${0.34 - r * 0.09})`, 1.2, 0);
        }
        // Net vertical mesh threads
        const meshCols = 14;
        for (let c = 1; c < meshCols; c++) {
          const mt = c / meshCols;
          const mx = lerp(netL, netR, mt);
          const sagAt = 4 * mt * (1 - mt) * netSag;
          ctx.beginPath();
          ctx.moveTo(mx, m.netY + sagAt);
          ctx.lineTo(mx, m.netY + sagAt + 13);
          strokeInk(ctx, 'rgba(83, 120, 200, 0.22)', 1.0, 0);
        }

        // 3. Taut High-Wire Path + Visual Key-Distance Rung Indicators Under Wire
        const curPosIdx = clamp(acroPosSpring.value, 0, count - 1);
        const curSeg = Math.min(count - 2, Math.floor(curPosIdx));
        const curSegFrac = curPosIdx - curSeg;
        const segA = getRingPos(act, curSeg, m);
        const segB = getRingPos(act, curSeg + 1, m);
        const acroBaseX = lerp(segA.x, segB.x, curSegFrac);
        const acroBaseY = lerp(segA.y, segB.y, curSegFrac);

        // Draw continuous wire segments with subtle weight dip near acrobat
        ctx.beginPath();
        for (let i = 0; i < count; i++) {
          const rp = getRingPos(act, i, m);
          if (i === 0) ctx.moveTo(rp.x, rp.y + 12);
          else {
            const prevRp = getRingPos(act, i - 1, m);
            const midX = (prevRp.x + rp.x) * 0.5;
            const midY = (prevRp.y + rp.y) * 0.5 + 4;
            ctx.quadraticCurveTo(midX, midY, rp.x, rp.y + 12);
          }
        }
        strokeInk(ctx, 'rgba(250, 244, 230, 0.55)', 2.0, 4);

        // Draw each leap span's key-distance pip rungs & interval label under the wire
        for (let i = 0; i < count - 1; i++) {
          const rpA = getRingPos(act, i, m);
          const rpB = getRingPos(act, i + 1, m);
          const leapSpec = INTERVALS[act.leaps[i]];
          const isCurrentLeap = ringIdx === i;
          const isCompleted = i < ringIdx;

          const midX = (rpA.x + rpB.x) * 0.5;
          const midY = (rpA.y + rpB.y) * 0.5 + 36;

          // Curved directional arc under the wire
          ctx.beginPath();
          ctx.moveTo(rpA.x + 14, rpA.y + 24);
          ctx.quadraticCurveTo(midX, midY + (leapSpec.dir < 0 ? 16 : 6), rpB.x - 14, rpB.y + 24);
          strokeInk(
            ctx,
            isCompleted
              ? 'rgba(52, 232, 158, 0.58)'
              : isCurrentLeap
                ? 'rgba(247, 207, 101, 0.85)'
                : 'rgba(83, 120, 200, 0.34)',
            isCurrentLeap ? 1.8 : 1.2,
            isCurrentLeap ? 6 : 0
          );

          // Tiny arrow head at destination end of arc
          const arrX = rpB.x - 14;
          const arrY = rpB.y + 24;
          ctx.beginPath();
          ctx.moveTo(arrX - 6, arrY - 3);
          ctx.lineTo(arrX, arrY);
          ctx.lineTo(arrX - 5, arrY + 5);
          strokeInk(
            ctx,
            isCompleted ? PAL.emerald : isCurrentLeap ? PAL.gold : 'rgba(83, 120, 200, 0.5)',
            1.4,
            0
          );

          // White-key step rung pips so players feel skip distance physically
          const pipCount = leapSpec.pips + 1;
          const pipSpan = Math.min(48, (rpB.x - rpA.x) * 0.44);
          for (let p = 0; p < pipCount; p++) {
            const pt = pipCount > 1 ? p / (pipCount - 1) : 0.5;
            const px = midX + (pt - 0.5) * pipSpan;
            const py = midY + 11;
            const isTargetPip = p === pipCount - 1;
            ctx.beginPath();
            ctx.roundRect(px - 3, py - 5, 6, 10, 2);
            if (isTargetPip) {
              ctx.fillStyle = isCompleted ? PAL.emerald : isCurrentLeap ? PAL.gold : PAL.coral;
              ctx.fill();
            } else {
              ctx.fillStyle = 'rgba(250, 244, 230, 0.14)';
              ctx.fill();
              strokeInk(ctx, 'rgba(83, 120, 200, 0.45)', 0.9, 0);
            }
          }

          // Interval placard text
          ctx.save();
          ctx.font = `600 ${Math.max(9.5, Math.min(11, w * 0.011)).toFixed(1)}px "IBM Plex Mono", monospace`;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillStyle = isCompleted
            ? PAL.emerald
            : isCurrentLeap
              ? PAL.gold
              : 'rgba(242, 244, 248, 0.54)';
          ctx.fillText(`${leapSpec.label} (${leapSpec.sub})`, midX, midY + 29);
          ctx.restore();
        }

        // 4. Suspended Flaming / Golden Acrobat Hoops
        const hoopR = clamp(Math.min(w, h) * 0.056, 22, 34);
        for (let i = 0; i < count; i++) {
          const rp = getRingPos(act, i, m);
          const caught = caughtFlags[i];
          const isNextTarget = (ringIdx < 0 && i === 0) || (ringIdx >= 0 && i === ringIdx + 1);
          const springVal = hoopSprings[i].value;
          const pulse = isNextTarget ? Math.sin(time * 4.4) * 2.5 : 0;
          const ringCenterY = rp.y - hoopR * 0.35;

          // Overhead rigging suspension cable
          ctx.beginPath();
          ctx.moveTo(rp.x, h * 0.11);
          ctx.lineTo(rp.x, ringCenterY - hoopR - 2);
          strokeInk(ctx, 'rgba(83, 120, 200, 0.32)', 1.1, 0);

          // Glow pool behind active or caught hoop
          if (caught || isNextTarget) {
            drawLightPool(
              ctx,
              rp.x,
              ringCenterY,
              hoopR * (caught ? 2.4 : 2.1),
              caught ? PAL.goldRgb : PAL.coralRgb,
              caught ? 0.25 : 0.2
            );
          }

          // Outer decorative hoop ring (flattened slightly for 3/4 big-top depth)
          ctx.save();
          ctx.translate(rp.x, ringCenterY);
          ctx.scale(0.84 + springVal * 0.08, 1.0 + springVal * 0.06);

          ctx.beginPath();
          ctx.arc(0, 0, hoopR + pulse * 0.4, 0, Math.PI * 2);
          if (caught) {
            fillLuminousShape(ctx, {
              cx: 0,
              cy: 0,
              radius: hoopR,
              strokeColor: PAL.gold,
              innerRgb: PAL.goldRgb,
              coreAlpha: 0.26,
              edgeAlpha: 0.04,
              lineWidth: 2.3,
              glow: 12,
            });
          } else {
            strokeInk(
              ctx,
              isNextTarget ? PAL.coral : 'rgba(247, 207, 101, 0.38)',
              isNextTarget ? 2.4 : 1.5,
              isNextTarget ? 10 : 0
            );
          }

          // Inner brass collar ring
          ctx.beginPath();
          ctx.arc(0, 0, hoopR * 0.78, 0, Math.PI * 2);
          strokeInk(
            ctx,
            caught ? 'rgba(250, 244, 230, 0.7)' : 'rgba(83, 120, 200, 0.32)',
            1.0,
            0
          );

          // Stylized flame / starlight tongues around top of active/caught hoop
          if (isNextTarget || caught) {
            const flameColor = caught ? PAL.gold : PAL.coral;
            for (let f = -2; f <= 2; f++) {
              const ang = -Math.PI * 0.5 + f * 0.42;
              const fx = Math.cos(ang) * (hoopR + 2);
              const fy = Math.sin(ang) * (hoopR + 2);
              const flicker = 5 + Math.sin(time * 8 + f * 1.9 + i) * 2.2;
              ctx.beginPath();
              ctx.moveTo(fx - 3, fy);
              ctx.quadraticCurveTo(
                fx + Math.cos(ang) * flicker,
                fy + Math.sin(ang) * flicker - 3,
                fx + 3,
                fy
              );
              strokeInk(ctx, flameColor, 1.5, 6);
            }
          }
          ctx.restore();

          // Hoop index badge above ring
          ctx.save();
          ctx.font = '600 10px "IBM Plex Mono", monospace';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillStyle = caught ? PAL.gold : isNextTarget ? PAL.coral : INK.slate;
          ctx.fillText(i === 0 ? 'START' : `HOOP ${i}`, rp.x, ringCenterY - hoopR - 14);
          ctx.restore();
        }

        // 5. Expressive Unicycle Acrobat + Long Glowing Balance Pole + Tilted Circus Cap
        const wheelR = clamp(Math.min(w, h) * 0.028, 12, 18);
        const dropY = fallDropSpring.value * (m.netY - acroBaseY - 12);
        const acrobatX = acroBaseX;
        const acrobatY = acroBaseY + 12 + hopSpring.value * 4.2 + dropY;
        const poleTilt = poleTiltSpring.value * 0.14 + Math.sin(time * 2.8) * 0.025;
        const bodyLean = poleTilt * 0.65;

        drawLightPool(ctx, acrobatX, acrobatY - 30, 56, PAL.goldRgb, 0.18);

        ctx.save();
        ctx.translate(acrobatX, acrobatY);

        // Unicycle wheel resting on wire
        const wheelCy = -wheelR;
        ctx.save();
        ctx.translate(0, wheelCy);
        ctx.rotate(wheelAngle);
        ctx.beginPath();
        ctx.arc(0, 0, wheelR, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(19, 28, 51, 0.85)';
        ctx.fill();
        strokeInk(ctx, PAL.gold, 2.0, 6);
        for (let sp = 0; sp < 4; sp++) {
          const sa = (sp * Math.PI) / 4;
          ctx.beginPath();
          ctx.moveTo(Math.cos(sa) * -wheelR, Math.sin(sa) * -wheelR);
          ctx.lineTo(Math.cos(sa) * wheelR, Math.sin(sa) * wheelR);
          strokeInk(ctx, 'rgba(247, 207, 101, 0.5)', 1.0, 0);
        }
        ctx.restore();

        // Fork, seat post & articulated legs pedaling
        ctx.save();
        ctx.translate(0, wheelCy);
        ctx.rotate(bodyLean);

        // Seat tube & saddle
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(0, -wheelR - 12);
        strokeInk(ctx, PAL.ivory, 2.0, 0);
        ctx.beginPath();
        ctx.moveTo(-7, -wheelR - 12);
        ctx.quadraticCurveTo(0, -wheelR - 15, 7, -wheelR - 12);
        strokeInk(ctx, PAL.coral, 2.6, 0);

        // Articulated legs cycling
        const pedalX = Math.cos(wheelAngle) * (wheelR * 0.45);
        const pedalY = Math.sin(wheelAngle) * (wheelR * 0.45);
        const hipY = -wheelR - 13;
        ctx.beginPath();
        ctx.moveTo(-2, hipY);
        ctx.quadraticCurveTo(pedalX * 0.5 - 6, hipY * 0.5, pedalX, pedalY);
        ctx.moveTo(2, hipY);
        ctx.quadraticCurveTo(-pedalX * 0.5 + 6, hipY * 0.5, -pedalX, -pedalY);
        strokeInk(ctx, PAL.ivory, 2.1, 0);

        // Expressive acrobatic torso silhouette
        const shoulderY = hipY - 22;
        ctx.beginPath();
        ctx.moveTo(-6, hipY);
        ctx.quadraticCurveTo(-9, hipY - 12, -8, shoulderY);
        ctx.lineTo(8, shoulderY);
        ctx.quadraticCurveTo(9, hipY - 12, 6, hipY);
        ctx.closePath();
        ctx.fillStyle = PAL.coral;
        ctx.fill();
        strokeInk(ctx, PAL.ivory, 1.5, 4);

        // Head & Tilted Circus Cap with golden feather plume
        const headY = shoulderY - 9;
        ctx.beginPath();
        ctx.arc(0, headY, 6.5, 0, Math.PI * 2);
        ctx.fillStyle = PAL.ivory;
        ctx.fill();
        strokeInk(ctx, PAL.gold, 1.3, 4);

        ctx.save();
        ctx.translate(1, headY - 4.5);
        ctx.rotate(0.24 + capTiltSpring.value * 0.14);
        ctx.beginPath();
        ctx.moveTo(-7, 2);
        ctx.lineTo(0, -11);
        ctx.lineTo(7, 2);
        ctx.closePath();
        ctx.fillStyle = PAL.cobalt;
        ctx.fill();
        strokeInk(ctx, PAL.gold, 1.4, 4);
        // Cap plume / pom
        ctx.beginPath();
        ctx.arc(0, -12, 2.5, 0, Math.PI * 2);
        ctx.fillStyle = PAL.gold;
        ctx.fill();
        ctx.restore();

        // Outstretched arms gripping the long glowing balance pole
        const handY = shoulderY + 6;
        ctx.save();
        ctx.translate(0, handY);
        ctx.rotate(poleTilt);
        const poleHalf = clamp(w * 0.08, 46, 78);

        // Arms reaching to pole grip
        ctx.beginPath();
        ctx.moveTo(-7, -6);
        ctx.quadraticCurveTo(-14, 2, -18, 0);
        ctx.moveTo(7, -6);
        ctx.quadraticCurveTo(14, 2, 18, 0);
        strokeInk(ctx, PAL.ivory, 1.9, 0);

        // Curved flexing balance pole with glowing gold weighted tips
        ctx.beginPath();
        ctx.moveTo(-poleHalf, 6);
        ctx.quadraticCurveTo(0, -3, poleHalf, 6);
        strokeInk(ctx, PAL.gold, 2.4, 10);

        [-poleHalf, poleHalf].forEach((tipX) => {
          drawLightPool(ctx, tipX, 6, 16, PAL.goldRgb, 0.28);
          ctx.beginPath();
          ctx.arc(tipX, 6, 4.2, 0, Math.PI * 2);
          ctx.fillStyle = PAL.coral;
          ctx.fill();
          strokeInk(ctx, PAL.ivory, 1.2, 4);
        });
        ctx.restore();

        ctx.restore();
        ctx.restore();

        // 6. Celebration burst halo on hoop catch
        if (burstTimer > 0 && ringIdx >= 0) {
          const rp = getRingPos(act, ringIdx, m);
          const prog = 1 - burstTimer / 0.42;
          ctx.beginPath();
          ctx.arc(rp.x, rp.y - hoopR * 0.35, hoopR + prog * 28, 0, Math.PI * 2);
          strokeInk(ctx, `rgba(247, 207, 101, ${(1 - prog) * 0.65})`, 1.8, 8);
        }

        // 7. Gentle slip banner
        if (wobbleTimer > 0 && wobbleText) {
          const bw = Math.min(340, w - 48);
          const bx = w * 0.5 - bw * 0.5;
          const by = h * 0.17;
          drawTechFrame(ctx, bx, by, bw, 28, PAL.coral, 'rgba(11, 16, 32, 0.88)', 8);
          ctx.save();
          ctx.font = '500 11px "IBM Plex Mono", monospace';
          ctx.fillStyle = PAL.ivory;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(wobbleText, w * 0.5, by + 14.5);
          ctx.restore();
        }

        // 8. Top-Left Header, Top-Right Diamonds & Bottom Plain-English Caption
        drawStageHeader(ctx, 30, 32, act.name.toUpperCase(), PAL.gold);
        drawStageDiamonds(ctx, w - 44, 32, ACTS.length, stageIdx, PAL.coral);

        const captionText =
          clearHold > 0
            ? 'Bravo! Final arpeggio landed cleanly across the high wire.'
            : ringIdx < 0
              ? act.caption
              : ringIdx < act.leaps.length
                ? `Ring ${ringIdx + 1} anchored. Next hoop: ${INTERVALS[act.leaps[ringIdx]].hint}.`
                : 'Arpeggio complete!';
        drawStageCaption(ctx, w, h, captionText, {
          color: clearHold > 0 ? PAL.gold : INK.chalkSoft,
          accent: clearHold > 0 ? PAL.gold : PAL.cobalt,
        });

        ctx.restore();
      },

      destroy() {},
    };
  },
};
