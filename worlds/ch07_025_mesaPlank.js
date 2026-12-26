// worlds/ch07_025_mesaPlank.js — #025 MESA PLANK (Chapter 07 • Onboarding Micro-Story)
// Nocturne Instrument Cinema v2: Moonlit Monument Valley Expedition & Extendable Timber-Iron Truss.
// Palette: Navajo Terracotta (#DE6E46) • Turquoise Moon (#62D8CC) • Bleached Timber (#F2E2CC) on #05070C.
// Input Grammar (LOCAL_RELATIVE):
//   - Hold any 2 keys: live Vernier caliperSpan (1..8 White-Key Widths) extends the timber-and-iron
//     truss gangplank across the chasm.
//   - Release both keys (heldCount === 0): drops the truss bridge onto the canyon rim!

import {
  INK,
  seeded,
  clamp,
  lerp,
  SmoothSpring,
  paintStageBackdrop,
  drawLightPool,
  strokeInk,
  fillLuminousShape,
  traceStrataCurve,
  drawStageCaption,
  drawStageDiamonds,
} from '../engine/lineArt.js';

const PAL = {
  terracotta: '#DE6E46',
  terracottaRgb: '222, 110, 70',
  turquoise: '#62D8CC',
  turquoiseRgb: '98, 216, 204',
  timber: '#F2E2CC',
  timberRgb: '242, 226, 204',
  iron: '#3E4B63',
  sandDark: '#120B0E',
  sandMid: '#241314',
  ochre: '#FFB84D',
  ochreRgb: '255, 184, 77',
};

const STAGES = [
  {
    caption: 'Hold two white keys to size the bridge. Release both to drop it.',
    chasms: [3, 5],
    mesaWidths: [2.7, 2.2, 2.8],
    hasCampfire: false,
  },
  {
    caption: 'Match each canyon width by holding two keys at that exact spacing.',
    chasms: [2, 5, 4],
    mesaWidths: [2.2, 1.75, 1.75, 2.25],
    hasCampfire: false,
  },
  {
    caption: 'Half-step rim: pair a white key with a raised black key to reach .5 widths.',
    chasms: [2.5, 4.5, 3.5],
    mesaWidths: [2.2, 1.75, 1.75, 2.75],
    hasCampfire: true,
  },
];

function buildMesaLayout(stage) {
  const mesas = [];
  let cursor = 0;
  for (let i = 0; i < stage.mesaWidths.length; i++) {
    const w = stage.mesaWidths[i];
    mesas.push({ idx: i, leftU: cursor, rightU: cursor + w, widthU: w });
    cursor += w + (stage.chasms[i] || 0);
  }
  return { mesas, totalU: cursor };
}

export const mesaPlankWorld = {
  id: '025_mesa_plank',
  number: 25,
  chapter: 7,
  slotInChapter: 1,
  title: 'MESA PLANK',
  subtitle: 'Moonlit Canyon Truss',
  normalizationMode: 'LOCAL_RELATIVE',
  pacing: 'untimed',

  create() {
    let foley = null;
    let stageIdx = 0;
    let chasmIdx = 0;
    let layout = buildMesaLayout(STAGES[0]);

    // Phase: 'AIM' | 'WALK' | 'FAIL_SHORT' | 'FAIL_LONG' | 'ADVANCE' | 'CLEAR'
    let phase = 'AIM';
    let armedSpan = 0;
    let committedSpan = 0;
    let placedBridges = []; // array of spans for completed chasms in current stage

    let surveyorU = 0;
    let walkFromU = 0;
    let walkToU = 0;
    let walkT = 0;
    let walkDur = 0.65;
    let stepBell = 0;

    let failTimer = 0;
    const FAIL_DUR = 0.42;
    let advanceTimer = 0;
    let clearHold = 0;
    let time = 0;

    // Tactile critically-damped springs
    const plankLenSpring = new SmoothSpring(0, 230, 22);
    const plankLiftSpring = new SmoothSpring(1, 210, 20); // 1 = raised in winch cradle, 0 = seated on stone rim
    const sagSpring = new SmoothSpring(0, 190, 15);
    const hoodooShakeSpring = new SmoothSpring(0, 320, 14);
    const recoilSpring = new SmoothSpring(0, 200, 18);

    function standPosForMesa(mIdx, stg, lay) {
      const m = lay.mesas[mIdx];
      if (mIdx === lay.mesas.length - 1) {
        return m.leftU + Math.min(1.25, m.widthU * 0.48);
      }
      return m.rightU - 0.56;
    }

    function armNextChasm(cIdx) {
      chasmIdx = cIdx;
      phase = 'AIM';
      armedSpan = 0;
      committedSpan = 0;
      failTimer = 0;
      plankLenSpring.snap(0);
      plankLiftSpring.snap(1);
      sagSpring.snap(0);
      hoodooShakeSpring.snap(0);
      recoilSpring.snap(0);
      surveyorU = standPosForMesa(cIdx, STAGES[stageIdx], layout);
    }

    function loadStage(idx) {
      stageIdx = idx;
      layout = buildMesaLayout(STAGES[idx]);
      placedBridges = [];
      advanceTimer = 0;
      armNextChasm(0);
    }

    function commitArmedPlank() {
      const stg = STAGES[stageIdx];
      const targetGap = stg.chasms[chasmIdx];
      committedSpan = armedSpan;
      armedSpan = 0;
      plankLenSpring.target = committedSpan;

      if (committedSpan === targetGap) {
        phase = 'WALK';
        plankLiftSpring.target = 0;
        plankLiftSpring.kick(-3.2);
        walkFromU = surveyorU;
        walkToU = standPosForMesa(chasmIdx + 1, stg, layout);
        walkT = 0;
        walkDur = 0.34 + committedSpan * 0.025;
        stepBell = 0;
        foley?.playSurfaceStep(0.15);
      } else if (committedSpan < targetGap) {
        phase = 'FAIL_SHORT';
        failTimer = FAIL_DUR;
        plankLiftSpring.target = 0;
        recoilSpring.snap(1);
        recoilSpring.target = 0;
        foley?.playResetSoft();
      } else {
        phase = 'FAIL_LONG';
        failTimer = FAIL_DUR;
        plankLiftSpring.target = 0.25;
        hoodooShakeSpring.kick(18);
        recoilSpring.snap(1);
        recoilSpring.target = 0;
        foley?.playResetSoft();
      }
    }

    function syncInputFrame(frame) {
      if (!frame || phase !== 'AIM' || clearHold > 0 || advanceTimer > 0) return;
      const heldCount = frame.heldCount ?? 0;
      const rawSpan = frame.caliperSpan;

      if (heldCount >= 2 && rawSpan !== null && rawSpan !== undefined) {
        const snapped = clamp(Math.round(rawSpan * 2) / 2, 1, 8);
        if (snapped !== armedSpan) {
          armedSpan = snapped;
          plankLenSpring.target = armedSpan;
          plankLenSpring.kick(3.5);
          foley?.playCaliperSnap(armedSpan);
        }
        plankLiftSpring.target = 1;
      } else if (heldCount === 0 && armedSpan > 0) {
        commitArmedPlank();
      }
    }

    return {
      init(env) {
        foley = env?.foley || null;
        clearHold = 0;
        time = 0;
        loadStage(0);
      },

      resetRoom() {
        foley?.playResetSoft();
        loadStage(stageIdx);
      },

      onInput(_evt, frame) {
        syncInputFrame(frame);
      },

      update(dt, frame) {
        time += dt;
        syncInputFrame(frame);

        if (phase === 'AIM' && armedSpan === 0) {
          plankLenSpring.target = 0;
          plankLiftSpring.target = 1;
        }

        plankLenSpring.update(dt);
        plankLiftSpring.update(dt);
        sagSpring.update(dt);
        hoodooShakeSpring.update(dt);
        recoilSpring.update(dt);

        if (clearHold > 0) {
          clearHold += dt;
          if (clearHold >= 0.85) return { cleared: true };
          return null;
        }

        if (advanceTimer > 0) {
          advanceTimer -= dt;
          if (advanceTimer <= 0) {
            loadStage(stageIdx + 1);
          }
          return null;
        }

        if (phase === 'WALK') {
          const stg = STAGES[stageIdx];
          const targetGap = stg.chasms[chasmIdx];
          walkT = Math.min(1, walkT + dt / walkDur);
          const smooth = walkT < 0.5 ? 2 * walkT * walkT : 1 - Math.pow(-2 * walkT + 2, 2) / 2;
          surveyorU = lerp(walkFromU, walkToU, smooth);

          const bridgeStartU = layout.mesas[chasmIdx].rightU;
          const bridgeEndU = layout.mesas[chasmIdx + 1].leftU;
          if (surveyorU >= bridgeStartU && surveyorU <= bridgeEndU) {
            const uBridge = (surveyorU - bridgeStartU) / Math.max(1, targetGap);
            sagSpring.target = Math.sin(uBridge * Math.PI) * (5.5 + targetGap * 0.95);
          } else {
            sagSpring.target = 0;
          }

          stepBell += dt;
          if (stepBell >= 0.16) {
            stepBell -= 0.16;
            foley?.playSurfaceStep(clamp(walkT, 0, 1));
            sagSpring.kick(22);
          }

          if (walkT >= 1) {
            placedBridges[chasmIdx] = committedSpan;
            sagSpring.target = 0;
            if (chasmIdx + 1 < stg.chasms.length) {
              armNextChasm(chasmIdx + 1);
            } else if (stageIdx + 1 < STAGES.length) {
              foley?.playFossilPickup();
              phase = 'ADVANCE';
              advanceTimer = 0.48;
            } else {
              foley?.playFossilPickup();
              foley?.playWorldStinger('earth');
              phase = 'CLEAR';
              clearHold = 0.01;
            }
          }
        } else if (phase === 'FAIL_SHORT' || phase === 'FAIL_LONG') {
          failTimer -= dt;
          if (failTimer <= 0) {
            armNextChasm(chasmIdx);
          }
        }

        return null;
      },

      render(ctx, w, h) {
        const stg = STAGES[stageIdx];
        paintStageBackdrop(ctx, w, h, {
          spotX: w * 0.52,
          spotY: h * 0.36,
          spotColor: 'rgba(68, 108, 138, 0.28)',
        });

        const marginX = Math.max(48, w * 0.075);
        const usableW = Math.max(320, w - marginX * 2);
        const unitPx = usableW / layout.totalU;
        const rimY = Math.floor(h * 0.58);
        const horizonY = Math.floor(h * 0.35);

        const toX = (u) => marginX + u * unitPx;

        // 1. LUMINOUS CRESCENT MOON & DISTANT MONUMENT VALLEY MITTEN BUTTES
        drawDesertHorizonAndMoon(ctx, w, h, horizonY, time);

        // 2. CANYON CHASM VERNIER DATUM NOTCHES (Read 1..7 units directly along the stone rim!)
        for (let c = 0; c < stg.chasms.length; c++) {
          const gap = stg.chasms[c];
          const x0 = toX(layout.mesas[c].rightU);
          const x1 = toX(layout.mesas[c + 1].leftU);
          const isCurrent = c === chasmIdx && phase !== 'CLEAR' && phase !== 'ADVANCE';
          const isDone = c < chasmIdx || phase === 'CLEAR' || phase === 'ADVANCE';
          drawChasmDatumNotches(ctx, x0, x1, rimY, gap, unitPx, isCurrent, isDone, armedSpan);
        }

        // 3. STRATIFIED NAVAJO SANDSTONE MESAS & CHISELED LANDING MORTISES
        for (let m = 0; m < layout.mesas.length; m++) {
          const mesa = layout.mesas[m];
          const mx0 = toX(mesa.leftU);
          const mx1 = toX(mesa.rightU);
          drawSandstoneMesa(ctx, mx0, mx1, rimY, h, m + stageIdx * 7);

          // Rising sandstone hoodoo backstop spire right behind each chasm's landing mortise!
          if (m > 0) {
            const isReceivingActive = m === chasmIdx + 1;
            const shake = isReceivingActive ? hoodooShakeSpring.value : 0;
            const isIntermediate = m < layout.mesas.length - 1;
            drawHoodooBackstop(ctx, mx0, rimY, unitPx, isIntermediate, shake, m + stageIdx * 5);
          }
        }

        // 4. STARTING RIM BRASS THEODOLITE TRIPOD & WARM OIL LANTERN
        const startMesa = layout.mesas[0];
        const propsX = toX(startMesa.leftU + 0.72);
        drawStartingSurveyProps(ctx, propsX, rimY, time);

        // 5. FINAL MESA GOAL: WARM MESA CAMPFIRE (Stage 2) OR CARVED EXPEDITION CAIRN (Stages 0..1)
        const endMesa = layout.mesas[layout.mesas.length - 1];
        const goalX = toX(endMesa.leftU + Math.min(2.05, endMesa.widthU * 0.74));
        if (stg.hasCampfire) {
          drawMesaCampfire(ctx, goalX, rimY, time, phase === 'CLEAR');
        } else {
          drawSurveyCairn(ctx, goalX, rimY, time, phase === 'ADVANCE');
        }

        // 6. PREVIOUSLY SEATED TIMBER-AND-IRON TRUSS BRIDGES
        for (let c = 0; c < stg.chasms.length; c++) {
          if (placedBridges[c] !== undefined) {
            const bx0 = toX(layout.mesas[c].rightU);
            drawTimberIronTruss(ctx, bx0, rimY, placedBridges[c], unitPx, {
              liftPx: 0,
              tiltRad: 0,
              sagPx: 0,
              status: 'LOCKED',
            });
          }
        }

        // 7. ACTIVE CHASM EXTENDABLE TIMBER-AND-IRON TRUSS GANGPLANK
        if (chasmIdx < stg.chasms.length && placedBridges[chasmIdx] === undefined) {
          const hingeX = toX(layout.mesas[chasmIdx].rightU);
          const targetGap = stg.chasms[chasmIdx];
          drawWinchAnchor(ctx, hingeX, rimY);

          const liveSpan = plankLenSpring.value;
          if (liveSpan > 0.04) {
            let liftPx = plankLiftSpring.value * 16;
            let tiltRad = -plankLiftSpring.value * 0.045;
            let sagPx = sagSpring.value;
            let status = 'PREVIEW';

            if (phase === 'AIM') {
              if (armedSpan === targetGap) status = 'MATCH';
              else if (armedSpan > targetGap) status = 'OVER';
            } else if (phase === 'WALK') {
              status = 'LOCKED';
            } else if (phase === 'FAIL_SHORT') {
              const p = 1 - clamp(failTimer / FAIL_DUR, 0, 1);
              const easeIn = p * p;
              tiltRad = easeIn * 0.76;
              liftPx = -easeIn * 36;
              status = 'FAIL';
            } else if (phase === 'FAIL_LONG') {
              const p = 1 - clamp(failTimer / FAIL_DUR, 0, 1);
              const bounce = Math.sin(p * Math.PI * 3.5) * (1 - p);
              tiltRad = -0.14 - bounce * 0.16;
              liftPx = 6 + Math.abs(bounce) * 10;
              status = 'FAIL';

              // Impact shock arc at hoodoo spire face
              const impactX = toX(layout.mesas[chasmIdx + 1].leftU) + unitPx * 0.44;
              drawBonkShockArc(ctx, impactX, rimY - 22, 1 - p);
            }

            drawTimberIronTruss(ctx, hingeX, rimY, liveSpan, unitPx, {
              liftPx,
              tiltRad,
              sagPx,
              status,
              discreteNotches: phase === 'AIM' ? armedSpan : committedSpan,
            });
          }
        }

        // 8. EXPEDITION SURVEYOR FIGURE (Smooth Stride, Mid-Span Deflection & Lantern Glow)
        const survX = toX(surveyorU) - recoilSpring.value * 8;
        let survY = rimY;
        if (phase === 'WALK') {
          const b0 = layout.mesas[chasmIdx].rightU;
          const b1 = layout.mesas[chasmIdx + 1].leftU;
          if (surveyorU >= b0 && surveyorU <= b1) {
            const u = (surveyorU - b0) / Math.max(1, stg.chasms[chasmIdx]);
            survY = rimY + 4 * u * (1 - u) * sagSpring.value;
          }
        }
        drawSurveyorFigure(
          ctx,
          survX,
          survY,
          phase === 'WALK' ? walkT * committedSpan * 2.2 : 0,
          phase === 'WALK',
          recoilSpring.value,
          phase === 'CLEAR',
          time
        );

        // 9. STAGE PROGRESS DIAMONDS & BOTTOM STAGE CAPTION
        drawStageDiamonds(ctx, w - 42, 36, STAGES.length, stageIdx, PAL.turquoise);

        const activeGap = stg.chasms[chasmIdx];
        let captionText = stg.caption;
        if (phase === 'FAIL_SHORT') {
          captionText = 'Too short for the chasm. Reach wider with two keys before releasing.';
        } else if (phase === 'FAIL_LONG') {
          captionText = 'Too long, and it struck the stone spire. Use a narrower two-key span.';
        } else if (phase === 'AIM' && activeGap !== undefined && armedSpan === activeGap) {
          captionText = 'Exact span matched. Release both keys to drop the bridge.';
        }

        drawStageCaption(ctx, w, h, captionText, {
          color:
            phase === 'FAIL_SHORT' || phase === 'FAIL_LONG'
              ? PAL.terracotta
              : phase === 'AIM' && activeGap !== undefined && armedSpan === activeGap
              ? PAL.turquoise
              : INK.chalkSoft,
          accent:
            phase === 'FAIL_SHORT' || phase === 'FAIL_LONG'
              ? 'rgba(222, 110, 70, 0.45)'
              : phase === 'AIM' && activeGap !== undefined && armedSpan === activeGap
              ? 'rgba(98, 216, 204, 0.45)'
              : null,
          yOffset: 18,
        });
      },

      getPianoSpec(frame) {
        const activeGap = STAGES[stageIdx].chasms[chasmIdx];
        const sorted = frame?.sortedNotes || [];
        let spanPair = null;
        let spanColor = PAL.turquoise;
        if (sorted.length >= 2) {
          spanPair = [sorted[0], sorted[sorted.length - 1]];
          const spanVal = frame?.caliperSpan ?? 0;
          spanColor = spanVal === activeGap ? '#34E89E' : PAL.terracotta;
        } else if (stageIdx === 2 && activeGap !== undefined) {
          // Sample white + raised black pair showing a .5 half-step reach
          const targetEnd = activeGap === 2.5 ? 64 : activeGap === 4.5 ? 67 : 66;
          spanPair = [60, targetEnd];
          spanColor = PAL.ochre;
        }
        return {
          range: [48, 72],
          spanPair,
          spanColor,
          leftNote: activeGap !== undefined ? `GAP: ${activeGap}` : 'CLEARED',
        };
      },

      destroy() {},
    };
  },
};

function drawDesertHorizonAndMoon(ctx, w, h, horizonY, time) {
  const moonX = w * 0.52;
  const moonY = h * 0.2;
  const moonR = Math.min(36, h * 0.062);

  // Atmospheric turquoise moon halo
  drawLightPool(ctx, moonX, moonY, moonR * 4.4, PAL.turquoiseRgb, 0.22);
  drawLightPool(ctx, moonX, moonY, moonR * 1.9, PAL.timberRgb, 0.16);

  // Exact two-circle intersection crescent moon (needle-sharp horns, zero dark cutout disc!)
  ctx.save();
  const dx = moonR * 0.48;
  const dy = -moonR * 0.24;
  const d = Math.hypot(dx, dy);
  const r2 = moonR * 0.92;
  const baseAng = Math.atan2(dy, dx);
  const alpha1 = Math.acos((moonR * moonR + d * d - r2 * r2) / (2 * moonR * d));
  const alpha2 = Math.acos((r2 * r2 + d * d - moonR * moonR) / (2 * r2 * d));

  ctx.beginPath();
  // Outer sunlit lunar limb (sweep the long way opposite (dx, dy))
  ctx.arc(moonX, moonY, moonR, baseAng + alpha1, baseAng - alpha1 + Math.PI * 2, false);
  // Inner shadow terminator arc back to first cusp
  ctx.arc(moonX + dx, moonY + dy, r2, Math.PI + baseAng + alpha2, Math.PI + baseAng - alpha2, true);
  ctx.closePath();
  fillLuminousShape(ctx, {
    cx: moonX - moonR * 0.38,
    cy: moonY + moonR * 0.18,
    radius: moonR * 1.25,
    strokeColor: PAL.timber,
    innerRgb: PAL.turquoiseRgb,
    coreAlpha: 0.78,
    edgeAlpha: 0.3,
    lineWidth: 1.6,
    glow: 10,
  });
  ctx.restore();

  // Subtle nocturnal high-desert cirrus bands (smooth Bezier strokes, ZERO dots)
  const drift = Math.sin(time * 0.35) * 8;
  ctx.beginPath();
  ctx.moveTo(moonX - 190 + drift, moonY + 14);
  ctx.bezierCurveTo(
    moonX - 120 + drift,
    moonY + 8,
    moonX - 70 + drift,
    moonY + 18,
    moonX - 24 + drift,
    moonY + 13
  );
  ctx.moveTo(moonX + 36 - drift, moonY - 12);
  ctx.bezierCurveTo(
    moonX + 95 - drift,
    moonY - 18,
    moonX + 150 - drift,
    moonY - 8,
    moonX + 210 - drift,
    moonY - 13
  );
  strokeInk(ctx, 'rgba(98, 216, 204, 0.18)', 1.2, 0);

  // Distant Monument Valley West & East Mitten Buttes framing the crescent moon
  drawDistantMittenButte(ctx, moonX - Math.min(185, w * 0.16), horizonY, 94, 72, 1);
  drawDistantMittenButte(ctx, moonX + Math.min(190, w * 0.165), horizonY, 102, 78, -1);

  // Far desert plateau horizon contour
  traceStrataCurve(ctx, 0, w, horizonY, 4, 3, 40);
  strokeInk(ctx, 'rgba(222, 110, 70, 0.28)', 1.2, 0);
}

function drawDistantMittenButte(ctx, cx, baseY, width, height, thumbSide) {
  const half = width * 0.5;
  const topY = baseY - height;
  const mainL = thumbSide > 0 ? cx - half * 0.52 : cx - half * 0.18;
  const mainR = thumbSide > 0 ? cx + half * 0.18 : cx + half * 0.52;
  const thumbX = cx + thumbSide * half * 0.44;

  ctx.beginPath();
  ctx.moveTo(cx - half, baseY);
  if (thumbSide < 0) {
    ctx.lineTo(thumbX - 10, baseY - height * 0.42);
    ctx.lineTo(thumbX - 5, baseY - height * 0.78);
    ctx.lineTo(thumbX + 4, baseY - height * 0.78);
    ctx.lineTo(thumbX + 7, baseY - height * 0.46);
  }
  ctx.lineTo(mainL - 8, baseY - height * 0.48);
  ctx.lineTo(mainL, topY);
  ctx.lineTo(mainR, topY + 3);
  ctx.lineTo(mainR + 9, baseY - height * 0.46);
  if (thumbSide > 0) {
    ctx.lineTo(thumbX - 7, baseY - height * 0.46);
    ctx.lineTo(thumbX - 4, baseY - height * 0.78);
    ctx.lineTo(thumbX + 5, baseY - height * 0.78);
    ctx.lineTo(thumbX + 10, baseY - height * 0.42);
  }
  ctx.lineTo(cx + half, baseY);
  ctx.closePath();

  const g = ctx.createLinearGradient(cx, topY, cx, baseY);
  g.addColorStop(0, 'rgba(64, 34, 36, 0.78)');
  g.addColorStop(1, 'rgba(10, 13, 22, 0.94)');
  ctx.fillStyle = g;
  ctx.fill();
  strokeInk(ctx, 'rgba(222, 110, 70, 0.44)', 1.3, 0);
}

function drawChasmDatumNotches(ctx, x0, x1, rimY, gap, unitPx, isCurrent, isDone, armedSpan) {
  const datumY = rimY + 22;

  // Subtle taut surveyor datum chain across chasm
  ctx.beginPath();
  ctx.moveTo(x0, datumY);
  ctx.lineTo(x1, datumY);
  strokeInk(
    ctx,
    isCurrent ? 'rgba(98, 216, 204, 0.42)' : isDone ? 'rgba(242, 226, 204, 0.2)' : 'rgba(92, 102, 125, 0.24)',
    1.1,
    0
  );

  // Chiseled unit Vernier blocks / plumb-teeth for each 1.0 unit across the chasm (1..gap)
  for (let i = 0; i < gap; i++) {
    const segL = x0 + i * unitPx;
    const segR = segL + unitPx;
    const midX = (segL + segR) * 0.5;
    const litByPreview = isCurrent && armedSpan > i;
    const exactMatch = isCurrent && armedSpan === gap;

    // Beveled stone/brass Vernier tooth suspended along the rim datum
    const pad = Math.min(5, unitPx * 0.12);
    ctx.beginPath();
    ctx.moveTo(segL + pad, datumY - 4);
    ctx.lineTo(segR - pad, datumY - 4);
    ctx.lineTo(segR - pad - 2, datumY + 4);
    ctx.lineTo(segL + pad + 2, datumY + 4);
    ctx.closePath();

    ctx.fillStyle = litByPreview
      ? exactMatch
        ? 'rgba(98, 216, 204, 0.34)'
        : 'rgba(242, 226, 204, 0.22)'
      : 'rgba(14, 19, 30, 0.82)';
    ctx.fill();

    strokeInk(
      ctx,
      litByPreview
        ? exactMatch
          ? PAL.turquoise
          : PAL.timber
        : isCurrent
        ? 'rgba(242, 226, 204, 0.56)'
        : 'rgba(92, 102, 125, 0.34)',
      litByPreview ? 1.5 : 1.15,
      exactMatch ? 6 : 0
    );

    // Crisp divider tick at unit boundary
    if (i > 0) {
      ctx.beginPath();
      ctx.moveTo(segL, datumY - 8);
      ctx.lineTo(segL, datumY + 7);
      strokeInk(ctx, isCurrent ? PAL.turquoise : 'rgba(92, 102, 125, 0.36)', 1.1, 0);
    }

    // Center chisel notch
    ctx.beginPath();
    ctx.moveTo(midX, datumY - 2);
    ctx.lineTo(midX, datumY + 2);
    strokeInk(ctx, isCurrent ? PAL.timber : INK.slate, 1.0, 0);
  }
}

function drawSandstoneMesa(ctx, x0, x1, rimY, h, seed) {
  const skirtSpread = 16;
  const mortiseW = 8;
  const mortiseH = 7;

  ctx.save();
  ctx.beginPath();
  // Left chiseled landing mortise pocket
  ctx.moveTo(x0 - skirtSpread, h + 4);
  ctx.lineTo(x0 - 3, rimY + 62);
  ctx.lineTo(x0, rimY + mortiseH);
  ctx.lineTo(x0 + mortiseW, rimY + mortiseH);
  ctx.lineTo(x0 + mortiseW, rimY);
  // Flat sandstone caprock deck
  ctx.lineTo(x1 - mortiseW, rimY);
  // Right chiseled launch mortise pocket
  ctx.lineTo(x1 - mortiseW, rimY + mortiseH);
  ctx.lineTo(x1, rimY + mortiseH);
  ctx.lineTo(x1 + 3, rimY + 62);
  ctx.lineTo(x1 + skirtSpread, h + 4);
  ctx.closePath();

  const grad = ctx.createLinearGradient(0, rimY, 0, h);
  grad.addColorStop(0, '#2B1615');
  grad.addColorStop(0.32, '#1A0F13');
  grad.addColorStop(1, '#06080E');
  ctx.fillStyle = grad;
  ctx.fill();

  // Clip horizontal Navajo sandstone geological strata inside mesa cliff face
  ctx.save();
  ctx.clip();

  // Warm rim caprock band
  ctx.fillStyle = 'rgba(222, 110, 70, 0.18)';
  ctx.fillRect(x0 - 4, rimY, x1 - x0 + 8, 16);

  for (let band = 1; band <= 5; band++) {
    const by = rimY + 22 + band * 38;
    traceStrataCurve(ctx, x0 - 20, x1 + 20, by, 4.5, seed + band * 2.3, 18);
    strokeInk(
      ctx,
      band % 2 === 1 ? 'rgba(222, 110, 70, 0.34)' : 'rgba(98, 216, 204, 0.14)',
      band === 1 ? 1.4 : 1.0,
      0
    );
  }

  // Vertical cliff joint fissures
  const fissures = Math.max(1, Math.floor((x1 - x0) / 48));
  ctx.beginPath();
  for (let f = 1; f <= fissures; f++) {
    const fx = lerp(x0 + 14, x1 - 14, f / (fissures + 1)) + (seeded(seed + f) - 0.5) * 10;
    const topF = rimY + 18 + seeded(seed * 3 + f) * 24;
    const botF = topF + 46 + seeded(seed * 7 + f) * 52;
    ctx.moveTo(fx, topF);
    ctx.lineTo(fx + 2, (topF + botF) * 0.5);
    ctx.lineTo(fx - 1, botF);
  }
  strokeInk(ctx, 'rgba(222, 110, 70, 0.2)', 1.0, 0);
  ctx.restore();

  // Crisp illuminated Navajo terracotta rim & double architectural contour
  strokeInk(ctx, PAL.terracotta, 1.85, 5);

  ctx.beginPath();
  ctx.moveTo(x0 + mortiseW + 2, rimY + 4);
  ctx.lineTo(x1 - mortiseW - 2, rimY + 4);
  strokeInk(ctx, 'rgba(242, 226, 204, 0.38)', 1.1, 0);
  ctx.restore();
}

function drawHoodooBackstop(ctx, mesaLeftX, rimY, unitPx, hasTrailArch, shakeOffset, seed) {
  const cx = mesaLeftX + Math.min(26, unitPx * 0.46) + shakeOffset;
  const hTotal = 48 + seeded(seed) * 10;
  const topY = rimY - hTotal;
  const shaftW = Math.min(18, unitPx * 0.32);
  const capW = shaftW * 1.42;

  ctx.save();
  // Main hoodoo spire column
  ctx.beginPath();
  ctx.moveTo(cx - shaftW * 0.62, rimY);
  ctx.lineTo(cx - shaftW * 0.46, topY + 13);
  ctx.lineTo(cx - capW * 0.55, topY + 9);
  ctx.lineTo(cx - capW * 0.42, topY);
  ctx.lineTo(cx + capW * 0.44, topY + 1);
  ctx.lineTo(cx + capW * 0.56, topY + 9);
  ctx.lineTo(cx + shaftW * 0.46, topY + 13);
  ctx.lineTo(cx + shaftW * 0.62, rimY);
  ctx.closePath();

  fillLuminousShape(ctx, {
    cx,
    cy: rimY - hTotal * 0.5,
    radius: hTotal * 0.85,
    strokeColor: PAL.terracotta,
    innerRgb: PAL.terracottaRgb,
    coreAlpha: 0.3,
    edgeAlpha: 0.08,
    lineWidth: 1.65,
    glow: Math.abs(shakeOffset) > 0.4 ? 10 : 3,
  });

  // Eroded horizontal bedding neck under the capstone
  ctx.beginPath();
  ctx.moveTo(cx - shaftW * 0.45, topY + 13);
  ctx.lineTo(cx + shaftW * 0.45, topY + 13);
  strokeInk(ctx, PAL.timber, 1.1, 0);

  // Keyhole trail arch at base on intermediate spires so surveyor walks cleanly through while long planks bonk overhead!
  if (hasTrailArch) {
    const archW = Math.max(7, shaftW * 0.48);
    const archH = 19;
    ctx.beginPath();
    ctx.moveTo(cx - archW * 0.5, rimY + 1);
    ctx.lineTo(cx - archW * 0.5, rimY - archH + archW * 0.5);
    ctx.arc(cx, rimY - archH + archW * 0.5, archW * 0.5, Math.PI, 0);
    ctx.lineTo(cx + archW * 0.5, rimY + 1);
    ctx.closePath();
    ctx.fillStyle = INK.void;
    ctx.fill();
    strokeInk(ctx, 'rgba(242, 226, 204, 0.45)', 1.1, 0);
  }
  ctx.restore();
}

function drawStartingSurveyProps(ctx, x, rimY, time) {
  // Warm oil lantern on starting rim
  const lx = x + 22;
  const flicker = 1 + Math.sin(time * 7.4) * 0.06;
  drawLightPool(ctx, lx, rimY - 10, 48 * flicker, PAL.ochreRgb, 0.26);

  ctx.beginPath();
  ctx.rect(lx - 4.5, rimY - 13, 9, 13);
  ctx.moveTo(lx - 6.5, rimY);
  ctx.lineTo(lx + 6.5, rimY);
  ctx.moveTo(lx - 6, rimY - 13);
  ctx.lineTo(lx, rimY - 18);
  ctx.lineTo(lx + 6, rimY - 13);
  strokeInk(ctx, PAL.timber, 1.35, 0);

  ctx.beginPath();
  ctx.arc(lx, rimY - 6.5, 2.8, 0, Math.PI * 2);
  ctx.fillStyle = PAL.ochre;
  ctx.fill();

  // Brass Theodolite Tripod
  const tx = x - 6;
  const headY = rimY - 26;
  ctx.beginPath();
  ctx.moveTo(tx - 11, rimY);
  ctx.lineTo(tx - 2, headY);
  ctx.moveTo(tx + 11, rimY);
  ctx.lineTo(tx + 2, headY);
  ctx.moveTo(tx, rimY);
  ctx.lineTo(tx, headY);
  strokeInk(ctx, PAL.timber, 1.3, 0);

  // Azimuth mount & telescope barrel aimed across canyon
  ctx.beginPath();
  ctx.rect(tx - 4, headY - 5, 8, 5);
  ctx.moveTo(tx - 9, headY - 8);
  ctx.lineTo(tx + 11, headY - 8);
  ctx.moveTo(tx + 11, headY - 10.5);
  ctx.lineTo(tx + 11, headY - 5.5);
  strokeInk(ctx, PAL.turquoise, 1.5, 5);
}

function drawWinchAnchor(ctx, hingeX, rimY) {
  ctx.beginPath();
  ctx.moveTo(hingeX - 14, rimY);
  ctx.lineTo(hingeX - 8, rimY - 12);
  ctx.lineTo(hingeX - 3, rimY);
  strokeInk(ctx, PAL.timber, 1.4, 0);

  ctx.beginPath();
  ctx.arc(hingeX - 8, rimY - 12, 3, 0, Math.PI * 2);
  ctx.fillStyle = PAL.turquoise;
  ctx.fill();
}

function drawMesaCampfire(ctx, cx, rimY, time, celebrated) {
  const pulse = (celebrated ? 1.28 : 1.0) + Math.sin(time * 9.5) * 0.08;
  drawLightPool(ctx, cx, rimY - 16, 76 * pulse, PAL.ochreRgb, 0.32);
  drawLightPool(ctx, cx, rimY - 10, 42 * pulse, PAL.terracottaRgb, 0.28);

  // Crossed bleached driftwood logs
  ctx.beginPath();
  ctx.moveTo(cx - 16, rimY - 1);
  ctx.lineTo(cx + 14, rimY - 8);
  ctx.moveTo(cx + 16, rimY - 1);
  ctx.lineTo(cx - 14, rimY - 8);
  strokeInk(ctx, PAL.timber, 2.4, 0);

  // Outer terracotta flame tongue (smooth Bezier)
  const sway = Math.sin(time * 8.2) * 3.5;
  ctx.beginPath();
  ctx.moveTo(cx - 10, rimY - 5);
  ctx.bezierCurveTo(cx - 12, rimY - 18, cx - 4 + sway, rimY - 26, cx + sway, rimY - 34 * pulse);
  ctx.bezierCurveTo(cx + 6 + sway, rimY - 25, cx + 12, rimY - 18, cx + 10, rimY - 5);
  ctx.closePath();
  fillLuminousShape(ctx, {
    cx,
    cy: rimY - 16,
    radius: 26,
    strokeColor: PAL.terracotta,
    innerRgb: PAL.terracottaRgb,
    coreAlpha: 0.48,
    edgeAlpha: 0.14,
    lineWidth: 1.6,
    glow: 10,
  });

  // Inner golden-ochre flame core
  ctx.beginPath();
  ctx.moveTo(cx - 5, rimY - 5);
  ctx.quadraticCurveTo(cx - 4 + sway * 0.6, rimY - 16, cx + sway * 0.6, rimY - 23 * pulse);
  ctx.quadraticCurveTo(cx + 4 + sway * 0.6, rimY - 16, cx + 5, rimY - 5);
  ctx.closePath();
  ctx.fillStyle = PAL.ochre;
  ctx.fill();

  // S-curve woodsmoke ribbon rising into night sky (ZERO dots)
  ctx.beginPath();
  ctx.moveTo(cx + sway, rimY - 38);
  ctx.bezierCurveTo(
    cx - 12 + sway,
    rimY - 58,
    cx + 14 - sway,
    rimY - 78,
    cx - 4 + sway * 0.5,
    rimY - 98
  );
  strokeInk(ctx, 'rgba(242, 226, 204, 0.22)', 1.2, 0);
}

function drawSurveyCairn(ctx, cx, rimY, time, lit) {
  drawLightPool(ctx, cx, rimY - 18, lit ? 54 : 34, PAL.turquoiseRgb, lit ? 0.3 : 0.16);

  // Stacked flat desert sandstone cairn stones
  const tiers = [
    { w: 22, h: 6, y: rimY - 6 },
    { w: 16, h: 5.5, y: rimY - 11.5 },
    { w: 11, h: 5, y: rimY - 16.5 },
  ];
  for (const t of tiers) {
    ctx.beginPath();
    ctx.rect(cx - t.w * 0.5, t.y, t.w, t.h);
    ctx.fillStyle = '#1B1418';
    ctx.fill();
    strokeInk(ctx, PAL.timber, 1.35, 0);
  }

  // Fluttering turquoise survey pennant
  const wave = Math.sin(time * 5.2) * 2.5;
  ctx.beginPath();
  ctx.moveTo(cx, rimY - 16.5);
  ctx.lineTo(cx, rimY - 38);
  strokeInk(ctx, PAL.timber, 1.4, 0);

  ctx.beginPath();
  ctx.moveTo(cx, rimY - 38);
  ctx.quadraticCurveTo(cx + 9, rimY - 36 + wave, cx + 17, rimY - 33 + wave);
  ctx.lineTo(cx, rimY - 28);
  ctx.closePath();
  ctx.fillStyle = 'rgba(98, 216, 204, 0.32)';
  ctx.fill();
  strokeInk(ctx, PAL.turquoise, 1.45, 6);
}

function drawTimberIronTruss(ctx, hingeX, rimY, spanUnits, unitPx, opts) {
  const {
    liftPx = 0,
    tiltRad = 0,
    sagPx = 0,
    status = 'PREVIEW',
    discreteNotches = Math.round(spanUnits),
  } = opts;

  const totalPx = spanUnits * unitPx;
  const trussH = 11;
  const seatOverlap = 6;

  ctx.save();
  ctx.translate(hingeX - seatOverlap, rimY - liftPx);
  ctx.rotate(tiltRad);

  const lengthWithSeat = totalPx + seatOverlap * 2;
  const bays = Math.max(1, Math.ceil(spanUnits - 0.02));

  const chordColor =
    status === 'MATCH'
      ? PAL.turquoise
      : status === 'FAIL' || status === 'OVER'
      ? PAL.terracotta
      : PAL.timber;

  const sagAt = (xFrac) => 4 * xFrac * (1 - xFrac) * sagPx;

  // Taut derrick winch cable while lifted in aiming cradle
  if (liftPx > 1.5 && status !== 'FAIL') {
    const attachX = Math.min(lengthWithSeat * 0.65, unitPx * 2.2);
    ctx.beginPath();
    ctx.moveTo(0, -12 + liftPx);
    ctx.lineTo(attachX, -trussH);
    strokeInk(ctx, 'rgba(98, 216, 204, 0.38)', 1.1, 0);
  }

  // Dark iron truss web backing
  ctx.beginPath();
  const segs = 16;
  for (let i = 0; i <= segs; i++) {
    const u = i / segs;
    const x = u * lengthWithSeat;
    const y = sagAt(u) - trussH;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  for (let i = segs; i >= 0; i--) {
    const u = i / segs;
    const x = u * lengthWithSeat;
    const y = sagAt(u);
    ctx.lineTo(x, y);
  }
  ctx.closePath();
  ctx.fillStyle = 'rgba(12, 16, 26, 0.86)';
  ctx.fill();

  // Wrought-iron vertical posts & X-brace diagonals per 1.0 White-Key unit bay!
  ctx.beginPath();
  for (let b = 0; b < bays; b++) {
    const xA = seatOverlap + b * unitPx;
    const xB = Math.min(lengthWithSeat - seatOverlap, seatOverlap + (b + 1) * unitPx);
    if (xB <= xA + 2) continue;
    const uA = xA / lengthWithSeat;
    const uB = xB / lengthWithSeat;
    const yA = sagAt(uA);
    const yB = sagAt(uB);

    // Vertical posts
    ctx.moveTo(xA, yA);
    ctx.lineTo(xA, yA - trussH);
    ctx.moveTo(xB, yB);
    ctx.lineTo(xB, yB - trussH);

    // Timber-and-iron X-bracing
    ctx.moveTo(xA, yA);
    ctx.lineTo(xB, yB - trussH);
    ctx.moveTo(xA, yA - trussH);
    ctx.lineTo(xB, yB);
  }
  strokeInk(
    ctx,
    status === 'MATCH' ? 'rgba(98, 216, 204, 0.72)' : 'rgba(242, 226, 204, 0.42)',
    1.2,
    0
  );

  // Top & Bottom Bleached Timber Chords (curved smoothly with mid-span sag!)
  ctx.beginPath();
  for (let i = 0; i <= segs; i++) {
    const u = i / segs;
    const x = u * lengthWithSeat;
    const y = sagAt(u);
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  for (let i = 0; i <= segs; i++) {
    const u = i / segs;
    const x = u * lengthWithSeat;
    const y = sagAt(u) - trussH;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  strokeInk(ctx, chordColor, 2.0, status === 'MATCH' ? 8 : status === 'LOCKED' ? 3 : 5);

  // Vernier tip caliper jaw & vertical plumb guide while aiming
  if (status === 'PREVIEW' || status === 'MATCH' || status === 'OVER') {
    const tipX = seatOverlap + totalPx;
    ctx.beginPath();
    ctx.moveTo(tipX, -trussH - 4);
    ctx.lineTo(tipX + 5, -trussH * 0.5);
    ctx.lineTo(tipX, 4);
    strokeInk(ctx, status === 'OVER' ? PAL.terracotta : PAL.turquoise, 2.0, 8);

    if (liftPx > 2 && discreteNotches > 0) {
      ctx.save();
      ctx.setLineDash([3, 3]);
      ctx.beginPath();
      ctx.moveTo(tipX, 4);
      ctx.lineTo(tipX, liftPx + 18);
      strokeInk(
        ctx,
        status === 'MATCH'
          ? PAL.turquoise
          : status === 'OVER'
          ? PAL.terracotta
          : 'rgba(242, 226, 204, 0.55)',
        1.2,
        0
      );
      ctx.restore();
    }
  }

  ctx.restore();
}

function drawBonkShockArc(ctx, x, y, alpha) {
  if (alpha <= 0) return;
  ctx.save();
  ctx.globalAlpha = clamp(alpha, 0, 1);
  const r = 8 + (1 - alpha) * 20;
  ctx.beginPath();
  ctx.arc(x, y, r, Math.PI * 0.65, Math.PI * 1.35);
  strokeInk(ctx, PAL.terracotta, 2.0, 8);
  ctx.restore();
}

function drawSurveyorFigure(ctx, x, footY, stridePhase, walking, recoil, resting, time) {
  const stride = walking ? Math.sin(stridePhase * Math.PI * 2) * 5.5 : 0;
  const bob = walking ? Math.abs(Math.cos(stridePhase * Math.PI * 2)) * 2.2 : 0;
  const lean = recoil * -0.18 + (walking ? 0.08 : 0);

  ctx.save();
  ctx.translate(x, footY - bob);
  ctx.rotate(lean);

  // Subtle ground shadow
  ctx.fillStyle = 'rgba(0, 0, 0, 0.45)';
  ctx.beginPath();
  ctx.ellipse(0, bob + 1, 8, 2.4, 0, 0, Math.PI * 2);
  ctx.fill();

  // Articulated legs / boots
  ctx.beginPath();
  ctx.moveTo(-2, -11);
  ctx.lineTo(-3 - stride, 0);
  ctx.moveTo(2, -11);
  ctx.lineTo(3 + stride, 0);
  strokeInk(ctx, PAL.timber, 1.8, 0);

  // Desert surveyor poncho / field coat silhouette
  ctx.beginPath();
  ctx.moveTo(-4.5, -23);
  ctx.lineTo(4.5, -23);
  ctx.lineTo(7, -10);
  ctx.lineTo(-6.5, -10);
  ctx.closePath();
  ctx.fillStyle = '#18131B';
  ctx.fill();
  strokeInk(ctx, PAL.timber, 1.65, 2);

  // Terracotta poncho stripe
  ctx.beginPath();
  ctx.moveTo(-5.2, -15);
  ctx.lineTo(5.6, -15);
  strokeInk(ctx, PAL.terracotta, 1.5, 0);

  // Head & wide-brimmed desert campaign hat
  ctx.beginPath();
  ctx.arc(0, -27.5, 3.6, 0, Math.PI * 2);
  ctx.fillStyle = '#18131B';
  ctx.fill();
  strokeInk(ctx, PAL.timber, 1.5, 0);

  ctx.beginPath();
  ctx.moveTo(-9.5, -29.5);
  ctx.quadraticCurveTo(0, -31.2, 9.5, -29.5);
  ctx.moveTo(-4.5, -29.8);
  ctx.lineTo(-3, -34);
  ctx.lineTo(3, -34);
  ctx.lineTo(4.5, -29.8);
  strokeInk(ctx, PAL.timber, 1.55, 0);

  // Outstretched hand-lantern casting turquoise-warm pool ahead
  const swing = Math.sin(time * 4.6 + stride * 0.4) * 1.6;
  const lx = (resting ? 8 : 10) + swing;
  const ly = -14;
  drawLightPool(ctx, lx, ly, 20, PAL.turquoiseRgb, 0.25);

  ctx.beginPath();
  ctx.moveTo(4, -20);
  ctx.lineTo(lx, -18);
  ctx.lineTo(lx, ly);
  strokeInk(ctx, PAL.timber, 1.25, 0);

  ctx.beginPath();
  ctx.arc(lx, ly + 1.5, 2.3, 0, Math.PI * 2);
  ctx.fillStyle = PAL.turquoise;
  ctx.fill();

  ctx.restore();
}
