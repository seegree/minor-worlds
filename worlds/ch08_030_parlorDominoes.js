// worlds/ch08_030_parlorDominoes.js — #030 PARLOR DOMINOES (Chapter 08 • Mirror Key Twist)
// Nocturne Instrument Cinema v2: Candlelit Havana Bone & Ebony Domino Salon.
// Palette: Ivory Bone (#F2ECD8) • Havana Gold (#E6AE4A) • Cigar Mahogany (#B85C42) on #05070C.
// Input Grammar (MIRROR_SYMMETRY):
//   - Distance from center D (axisD) is measured in white-key steps 1..6 on Left and Right.
//   - Hold (or tap within 0.55s) Left white step needL and Right white step needR to snap [needL | needR].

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
import { isBlackKey, physicalKeyPos } from '../engine/midiBus.js';

const PAL = {
  bone: '#F2ECD8',
  boneRgb: '242, 236, 216',
  boneShade: '#CFC5AB',
  gold: '#E6AE4A',
  goldRgb: '230, 174, 74',
  mahogany: '#B85C42',
  mahoganyRgb: '184, 92, 66',
  mahoganyDark: '#26120E',
  mahoganyMid: '#431F18',
  feltDark: '#091512',
  feltMid: '#11251F',
  ebony: '#0E1016',
};

const SEQUENTIAL_WINDOW = 0.55;

const STAGES = [
  {
    name: 'Symmetric Doubles',
    slots: [
      [2, 2],
      [4, 4],
    ],
    inferPips: false,
    chain: [
      { kind: 'anchor', l: 6, r: 2 },
      { kind: 'slot', slotIdx: 0, l: 2, r: 2 },
      { kind: 'anchor', l: 2, r: 4 },
      { kind: 'slot', slotIdx: 1, l: 4, r: 4 },
      { kind: 'anchor', l: 4, r: 1 },
    ],
    caption: 'Hold or tap white keys at matching steps left and right of the fold line.',
  },
  {
    name: 'Split Train',
    slots: [
      [1, 3],
      [4, 2],
      [3, 5],
    ],
    inferPips: true,
    chain: [
      { kind: 'anchor', l: 5, r: 1 },
      { kind: 'slot', slotIdx: 0, l: 1, r: 3 },
      { kind: 'anchor', l: 3, r: 4 },
      { kind: 'slot', slotIdx: 1, l: 4, r: 2 },
      { kind: 'anchor', l: 2, r: 3 },
      { kind: 'slot', slotIdx: 2, l: 3, r: 5 },
      { kind: 'anchor', l: 5, r: 6 },
    ],
    caption: 'Match the touching neighbor pips to bridge each open gap across the fold line.',
  },
  {
    name: 'Grand Spinner',
    slots: [
      [2, 5],
      [5, 1],
      [3, 4],
      [6, 2],
    ],
    inferPips: true,
    chain: [
      { kind: 'anchor', l: 1, r: 2 },
      { kind: 'slot', slotIdx: 0, l: 2, r: 5 },
      { kind: 'anchor', l: 5, r: 5 },
      { kind: 'slot', slotIdx: 1, l: 5, r: 1 },
      { kind: 'anchor', l: 1, r: 3 },
      { kind: 'slot', slotIdx: 2, l: 3, r: 4 },
      { kind: 'anchor', l: 4, r: 6 },
      { kind: 'slot', slotIdx: 3, l: 6, r: 2 },
      { kind: 'anchor', l: 2, r: 2 },
    ],
    caption: 'Read the neighboring domino halves to fill all four gaps in the chain.',
  },
];

function getWhiteStepSide(note, axisD) {
  if (isBlackKey(note) || note === axisD) return null;
  const step = Math.round(Math.abs(physicalKeyPos(note) - physicalKeyPos(axisD)));
  if (step < 1 || step > 6) return null;
  return { side: note < axisD ? 'L' : 'R', step };
}

export const parlorDominoesWorld = {
  id: '030_parlor_dominoes',
  number: 30,
  chapter: 8,
  slotInChapter: 2,
  title: 'PARLOR DOMINOES',
  subtitle: 'Havana Bone & Ebony Table',
  normalizationMode: 'MIRROR_SYMMETRY',
  pacing: 'untimed',

  create() {
    let foley = null;
    let stageIdx = 0;
    let slotIdx = 0;
    let phase = 'PLAY'; // 'PLAY' | 'ADVANCE' | 'CLEAR'
    let advanceTimer = 0;
    let clearHold = 0;
    let time = 0;

    // Springs for tactile domino snap & table response
    const tileSnapSprings = [
      new SmoothSpring(0, 210, 20),
      new SmoothSpring(0, 210, 20),
      new SmoothSpring(0, 210, 20),
      new SmoothSpring(0, 210, 20),
    ];
    const bumpSpring = new SmoothSpring(0, 310, 15);
    const tableGlowSpring = new SmoothSpring(0, 150, 18);

    // Input tracking (white steps 1..6 left & right of D)
    let prevHeldSet = new Set();
    let tapL = null; // { step, age }
    let tapR = null; // { step, age }
    let needFreshPress = false;
    let lastMismatchSig = '';
    let mismatchHint = '';
    let mismatchTimer = 0;

    function loadStage(idx) {
      stageIdx = idx;
      slotIdx = 0;
      phase = 'PLAY';
      advanceTimer = 0;
      tapL = null;
      tapR = null;
      needFreshPress = false;
      lastMismatchSig = '';
      mismatchHint = '';
      mismatchTimer = 0;

      for (let i = 0; i < tileSnapSprings.length; i++) {
        tileSnapSprings[i].snap(0);
      }
      bumpSpring.snap(0);
      tableGlowSpring.snap(0);
    }

    function snapSlot(completedIdx) {
      tileSnapSprings[completedIdx].snap(0);
      tileSnapSprings[completedIdx].target = 1;
      tileSnapSprings[completedIdx].kick(2.2);
      tableGlowSpring.kick(3.4);
      foley?.playDominoSnap();

      tapL = null;
      tapR = null;
      needFreshPress = true;
      lastMismatchSig = '';
      mismatchHint = '';
      mismatchTimer = 0;

      const stg = STAGES[stageIdx];
      if (slotIdx + 1 < stg.slots.length) {
        slotIdx += 1;
      } else if (stageIdx + 1 < STAGES.length) {
        foley?.playFossilPickup();
        phase = 'ADVANCE';
        advanceTimer = 0.92;
      } else {
        foley?.playFossilPickup();
        foley?.playWorldStinger('tabletop');
        phase = 'CLEAR';
        clearHold = 0.01;
      }
    }

    function syncInput(frame, evt = null) {
      if (!frame || phase !== 'PLAY' || clearHold > 0 || advanceTimer > 0) return;
      const axisD = frame.mirrorAxisD ?? 62;
      const sortedNotes = frame.sortedNotes || [];
      const currentHeld = new Set(sortedNotes);

      let justPressedThisSync = false;
      const registerNoteOn = (note) => {
        const info = getWhiteStepSide(note, axisD);
        if (!info) return;
        justPressedThisSync = true;
        needFreshPress = false;
        if (info.side === 'L') tapL = { step: info.step, age: 0 };
        else tapR = { step: info.step, age: 0 };
      };

      if (evt && evt.type === 'noteOn' && typeof evt.note === 'number') {
        registerNoteOn(evt.note);
      }
      for (const n of sortedNotes) {
        if (!prevHeldSet.has(n)) {
          if (!evt || evt.type !== 'noteOn' || evt.note !== n) {
            registerNoteOn(n);
          }
        }
      }
      prevHeldSet = currentHeld;

      if (currentHeld.size === 0 && !tapL && !tapR) {
        lastMismatchSig = '';
      }

      // Collect currently held white steps on Left & Right
      const heldL = [];
      const heldR = [];
      for (const n of sortedNotes) {
        const info = getWhiteStepSide(n, axisD);
        if (!info) continue;
        if (info.side === 'L') heldL.push(info.step);
        else heldR.push(info.step);
      }

      if (needFreshPress) return;

      const stg = STAGES[stageIdx];
      const [needL, needR] = stg.slots[slotIdx];

      const candL = heldL.includes(needL)
        ? needL
        : heldL.length > 0
        ? heldL[0]
        : tapL && tapL.age <= SEQUENTIAL_WINDOW
        ? tapL.step
        : null;

      const candR = heldR.includes(needR)
        ? needR
        : heldR.length > 0
        ? heldR[0]
        : tapR && tapR.age <= SEQUENTIAL_WINDOW
        ? tapR.step
        : null;

      if (candL !== null && candR !== null) {
        if (candL === needL && candR === needR) {
          snapSlot(slotIdx);
          return;
        }

        const sig = `${candL}:${candR}@${slotIdx}`;
        if (justPressedThisSync && sig !== lastMismatchSig) {
          lastMismatchSig = sig;
          bumpSpring.kick(13);
          foley?.playGraniteClang();
          mismatchHint = `Need ${needL} left and ${needR} right of D (played ${candL} and ${candR}).`;
          mismatchTimer = 1.65;
          tapL = null;
          tapR = null;
        }
      }
    }

    return {
      init(env) {
        foley = env?.foley || null;
        clearHold = 0;
        time = 0;
        prevHeldSet = new Set();
        loadStage(0);
      },

      resetRoom() {
        foley?.playResetSoft();
        prevHeldSet = new Set();
        loadStage(stageIdx);
      },

      onInput(evt, frame) {
        syncInput(frame, evt);
      },

      update(dt, frame) {
        const step = Math.min(dt, 0.05);
        time += step;

        if (tapL) {
          tapL.age += step;
          if (tapL.age > SEQUENTIAL_WINDOW) tapL = null;
        }
        if (tapR) {
          tapR.age += step;
          if (tapR.age > SEQUENTIAL_WINDOW) tapR = null;
        }
        if (mismatchTimer > 0) {
          mismatchTimer = Math.max(0, mismatchTimer - step);
          if (mismatchTimer === 0) mismatchHint = '';
        }

        syncInput(frame, null);

        for (let i = 0; i < tileSnapSprings.length; i++) {
          tileSnapSprings[i].update(step);
        }
        bumpSpring.update(step);
        tableGlowSpring.update(step);

        if (clearHold > 0) {
          clearHold += step;
          if (clearHold >= 1.38) return { cleared: true };
          return null;
        }

        if (advanceTimer > 0) {
          advanceTimer -= step;
          if (advanceTimer <= 0) {
            loadStage(stageIdx + 1);
          }
          return null;
        }

        return null;
      },

      render(ctx, w, h, frame) {
        const stg = STAGES[stageIdx];
        const axisD = frame?.mirrorAxisD ?? 62;
        const [needL, needR] = stg.slots[slotIdx] ?? stg.slots[stg.slots.length - 1];

        // Gather live held steps for subtle rail & preview feedback
        const heldLSteps = new Set();
        const heldRSteps = new Set();
        let centerDHeld = false;
        for (const n of frame?.sortedNotes || []) {
          if (n === axisD) centerDHeld = true;
          const info = getWhiteStepSide(n, axisD);
          if (!info) continue;
          if (info.side === 'L') heldLSteps.add(info.step);
          else heldRSteps.add(info.step);
        }

        paintStageBackdrop(ctx, w, h, {
          spotX: w * 0.45,
          spotY: h * 0.46,
          spotR: Math.max(w, h) * 0.66,
          spotColor: 'rgba(62, 34, 24, 0.28)',
        });

        // 1. Curved Mahogany Salon Table & Felt Baize
        const tableW = Math.min(w * 0.88, 920);
        const tableH = Math.min(h * 0.62, 430);
        const tableX = w * 0.5 - tableW * 0.5;
        const tableY = h * 0.47 - tableH * 0.5;
        drawHavanaTable(ctx, tableX, tableY, tableW, tableH, tableGlowSpring.value, time);

        // 2. Brass Candle Sconce (upper-left) & Turned Porcelain Coffee Cup (upper-right)
        const candleX = tableX + Math.min(54, tableW * 0.08);
        const candleY = tableY + Math.min(48, tableH * 0.16);
        drawCandleSconce(ctx, candleX, candleY, Math.min(w, h) * 0.036, time);

        const cupX = tableX + tableW - Math.min(58, tableW * 0.09);
        const cupY = tableY + Math.min(50, tableH * 0.18);
        drawPorcelainCup(ctx, cupX, cupY, Math.min(w, h) * 0.03, time);

        // 3. Carved Wooden Pip Tray (spare bone dominoes near top-center of felt)
        const trayY = tableY + Math.max(36, tableH * 0.17);
        drawCarvedPipTray(ctx, w * 0.5, trayY, stg.slots, slotIdx, phase !== 'PLAY');

        // 4. Active Domino Chain across the Felt Center
        const chainCount = stg.chain.length;
        const innerW = tableW - Math.max(56, tableW * 0.12);
        const tileGap = clamp(innerW * 0.012, 4, 10);
        const tileW = clamp((innerW - (chainCount - 1) * tileGap) / chainCount, 50, 92);
        const tileH = tileW * 0.52;
        const chainTotalW = chainCount * tileW + (chainCount - 1) * tileGap;
        const chainStartX = w * 0.5 - chainTotalW * 0.5;
        const chainY = tableY + tableH * 0.53;

        // Preview values for active slot
        const activeLVal =
          heldLSteps.has(needL)
            ? needL
            : heldLSteps.size > 0
            ? [...heldLSteps][0]
            : tapL
            ? tapL.step
            : null;
        const activeRVal =
          heldRSteps.has(needR)
            ? needR
            : heldRSteps.size > 0
            ? [...heldRSteps][0]
            : tapR
            ? tapR.step
            : null;

        for (let i = 0; i < chainCount; i++) {
          const item = stg.chain[i];
          const tx = chainStartX + i * (tileW + tileGap);
          const ty = chainY - tileH * 0.5;

          if (item.kind === 'anchor') {
            drawBoneDomino(ctx, tx, ty, tileW, tileH, item.l, item.r, {
              style: 'anchor',
            });
          } else {
            const sIdx = item.slotIdx;
            if (sIdx < slotIdx || phase !== 'PLAY') {
              const snapT = clamp(tileSnapSprings[sIdx].value, 0, 1);
              const slideY = lerp(trayY - chainY, 0, snapT);
              const scale = lerp(0.84, 1, snapT);
              ctx.save();
              ctx.translate(tx + tileW * 0.5, ty + tileH * 0.5 + slideY);
              ctx.scale(scale, scale);
              drawBoneDomino(ctx, -tileW * 0.5, -tileH * 0.5, tileW, tileH, item.l, item.r, {
                style: 'snapped',
                glowAmt: 1 - snapT * 0.5,
              });
              ctx.restore();
            } else if (sIdx === slotIdx) {
              const bumpX = bumpSpring.value * 0.9;
              drawActiveDominoGap(ctx, tx + bumpX, ty, tileW, tileH, item.l, item.r, {
                liveL: activeLVal,
                liveR: activeRVal,
                hideHint: Boolean(stg.inferPips),
                time,
              });
            } else {
              drawFutureDominoSlot(ctx, tx, ty, tileW, tileH, item.l, item.r);
            }
          }
        }

        // 5. Etched Step Ruler (6..1 | D | 1..6) along bottom mahogany rail
        const railW = Math.min(tableW * 0.88, 640);
        const railY = tableY + tableH - Math.max(22, tableH * 0.11);
        drawEtchedStepRail(ctx, w * 0.5, railY, railW, {
          needL,
          needR,
          heldLSteps,
          heldRSteps,
          tapL,
          tapR,
          centerDHeld,
          isClear: phase !== 'PLAY',
        });

        // 6. Header, Diamonds, & Bottom Caption
        drawStageHeader(ctx, 28, 32, `Table ${stageIdx + 1}/${STAGES.length} · ${stg.name}`, PAL.bone);
        drawStageDiamonds(ctx, w - 44, 32, STAGES.length, stageIdx, PAL.gold);

        let captionText = stg.caption;
        if (mismatchHint) {
          captionText = mismatchHint;
        } else if (phase === 'ADVANCE') {
          captionText = `${stg.name} complete. Dealing the next domino chain.`;
        } else if (phase === 'CLEAR') {
          captionText = 'The final ivory domino snaps cleanly into place.';
        } else {
          captionText = stg.inferPips
            ? `Slot ${slotIdx + 1} of ${stg.slots.length}: match the neighbor pips left and right of the fold line.`
            : `Slot ${slotIdx + 1} of ${stg.slots.length}: press white step ${needL} left and ${needR} right of the fold line.`;
        }

        drawStageCaption(ctx, w, h, captionText, {
          color: PAL.bone,
          accent: mismatchHint ? PAL.mahogany : PAL.gold,
          yOffset: 16,
        });
      },

      getPianoSpec(frame) {
        const axisD = frame?.mirrorAxisD ?? 62;
        const stg = STAGES[stageIdx];
        const keyLabels = {};
        const highlights = [];
        for (let n = 48; n <= 72; n++) {
          const info = getWhiteStepSide(n, axisD);
          if (info) {
            keyLabels[n] = String(info.step);
          }
        }
        if (!stg.inferPips) {
          const slot = stg.slots[slotIdx] || stg.slots[stg.slots.length - 1];
          if (slot) {
            for (let n = 48; n <= 72; n++) {
              const info = getWhiteStepSide(n, axisD);
              if (info && ((info.side === 'L' && info.step === slot[0]) || (info.side === 'R' && info.step === slot[1]))) {
                highlights.push({ note: n, color: PAL.gold, dot: false });
              }
            }
          }
        }
        return {
          range: [48, 72],
          mirrorAxis: axisD,
          keyLabels,
          highlights,
          leftNote: stg.inferPips ? 'MATCH NEIGHBORS' : 'WHITE STEPS 1..6',
        };
      },

      destroy() {},
    };
  },
};

function drawHavanaTable(ctx, x, y, w, h, glowPulse, time) {
  const radius = Math.min(36, h * 0.14);

  // Ambient candlelit warmth across table
  drawLightPool(ctx, x + w * 0.35, y + h * 0.38, Math.max(w, h) * 0.58, PAL.goldRgb, 0.11 + Math.sin(time * 3.1) * 0.015);
  if (glowPulse > 0.05) {
    drawLightPool(ctx, x + w * 0.5, y + h * 0.52, w * 0.42, PAL.goldRgb, clamp(glowPulse * 0.05, 0, 0.22));
  }

  ctx.save();
  // Outer mahogany rim
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, radius);
  const rimGrad = ctx.createLinearGradient(x, y, x, y + h);
  rimGrad.addColorStop(0, PAL.mahoganyMid);
  rimGrad.addColorStop(0.5, '#2E1510');
  rimGrad.addColorStop(1, PAL.mahoganyDark);
  ctx.fillStyle = rimGrad;
  ctx.fill();
  strokeInk(ctx, PAL.mahogany, 1.8, 4);

  // Inner brass inlay ring
  const pad = Math.max(14, Math.min(24, w * 0.025));
  ctx.beginPath();
  ctx.roundRect(x + pad * 0.55, y + pad * 0.55, w - pad * 1.1, h - pad * 1.1, Math.max(12, radius - 8));
  strokeInk(ctx, 'rgba(230, 174, 74, 0.34)', 1.0, 0);

  // Inner felt playing surface
  ctx.beginPath();
  ctx.roundRect(x + pad, y + pad, w - pad * 2, h - pad * 2, Math.max(10, radius - 12));
  const feltGrad = ctx.createRadialGradient(
    x + w * 0.44,
    y + h * 0.46,
    20,
    x + w * 0.5,
    y + h * 0.5,
    Math.max(w, h) * 0.55
  );
  feltGrad.addColorStop(0, PAL.feltMid);
  feltGrad.addColorStop(1, PAL.feltDark);
  ctx.fillStyle = feltGrad;
  ctx.fill();
  strokeInk(ctx, 'rgba(230, 174, 74, 0.28)', 1.2, 0);
  ctx.restore();
}

function drawCandleSconce(ctx, cx, cy, r, time) {
  const flicker = Math.sin(time * 9.5) * 1.1 + Math.cos(time * 5.7) * 0.7;

  ctx.save();
  // Warm radial pool from sconce flame
  drawLightPool(ctx, cx + 4, cy - r * 0.4, r * 4.2, PAL.goldRgb, 0.24);
  drawLightPool(ctx, cx + 4, cy - r * 0.4, r * 2.1, PAL.mahoganyRgb, 0.16);

  // Brass wall/table dish saucer
  ctx.beginPath();
  ctx.ellipse(cx, cy + r * 0.52, r * 0.92, r * 0.34, 0, 0, Math.PI * 2);
  ctx.fillStyle = '#2B1B12';
  ctx.fill();
  strokeInk(ctx, PAL.gold, 1.4, 4);

  // Brass finger loop handle
  ctx.beginPath();
  ctx.arc(cx - r * 0.92, cy + r * 0.42, r * 0.28, Math.PI * 0.3, Math.PI * 1.7);
  strokeInk(ctx, PAL.gold, 1.3, 0);

  // Ivory wax taper body
  ctx.beginPath();
  ctx.roundRect(cx - r * 0.26, cy - r * 0.18, r * 0.52, r * 0.72, 3);
  ctx.fillStyle = PAL.bone;
  ctx.fill();
  strokeInk(ctx, PAL.boneShade, 1.1, 0);

  // Flickering Bezier teardrop flame
  const fx = cx + flicker * 0.6;
  const fy = cy - r * 0.22;
  const fh = r * 0.78;
  ctx.beginPath();
  ctx.moveTo(cx, fy);
  ctx.bezierCurveTo(cx - r * 0.28, fy - fh * 0.35, fx - r * 0.14, fy - fh * 0.8, fx, fy - fh);
  ctx.bezierCurveTo(fx + r * 0.14, fy - fh * 0.8, cx + r * 0.28, fy - fh * 0.35, cx, fy);
  ctx.closePath();
  ctx.fillStyle = PAL.gold;
  ctx.fill();
  strokeInk(ctx, PAL.bone, 1.1, 8);
  ctx.restore();
}

function drawPorcelainCup(ctx, cx, cy, r, time) {
  ctx.save();
  // Porcelain saucer
  ctx.beginPath();
  ctx.arc(cx, cy, r * 1.15, 0, Math.PI * 2);
  ctx.fillStyle = '#181A1E';
  ctx.fill();
  strokeInk(ctx, 'rgba(242, 236, 216, 0.5)', 1.25, 0);

  // Cup handle
  ctx.beginPath();
  ctx.arc(cx + r * 0.78, cy, r * 0.28, -Math.PI * 0.45, Math.PI * 0.45);
  strokeInk(ctx, PAL.bone, 1.5, 0);

  // Cup rim & dark Havana espresso
  ctx.beginPath();
  ctx.arc(cx, cy, r * 0.74, 0, Math.PI * 2);
  ctx.fillStyle = '#201510';
  ctx.fill();
  strokeInk(ctx, PAL.bone, 1.6, 2);

  // Delicate coffee crema glint
  ctx.beginPath();
  ctx.arc(cx - r * 0.15, cy - r * 0.15, r * 0.44, Math.PI * 0.95, Math.PI * 1.65);
  strokeInk(ctx, 'rgba(230, 174, 74, 0.55)', 1.1, 0);

  // Subtle curling steam ribbon
  const sway = Math.sin(time * 1.9) * 3;
  ctx.beginPath();
  ctx.moveTo(cx - 2, cy - r * 0.35);
  ctx.bezierCurveTo(cx - 8 + sway, cy - r * 0.9, cx + 6 - sway, cy - r * 1.35, cx + sway * 0.5, cy - r * 1.8);
  strokeInk(ctx, 'rgba(242, 236, 216, 0.2)', 1.1, 0);
  ctx.restore();
}

function drawCarvedPipTray(ctx, cx, cy, slots, currentSlotIdx, isClear) {
  const remaining = isClear ? 0 : Math.max(0, slots.length - currentSlotIdx);
  const w = Math.max(150, slots.length * 48 + 28);
  const h = 34;

  ctx.save();
  ctx.beginPath();
  ctx.roundRect(cx - w * 0.5, cy - h * 0.5, w, h, 8);
  ctx.fillStyle = 'rgba(22, 12, 10, 0.85)';
  ctx.fill();
  strokeInk(ctx, 'rgba(184, 92, 66, 0.65)', 1.2, 0);

  // Small spare tile previews seated in the tray
  const miniW = 36;
  const miniH = 19;
  const gap = 10;
  const totalW = slots.length * miniW + (slots.length - 1) * gap;
  const x0 = cx - totalW * 0.5;
  for (let i = 0; i < slots.length; i++) {
    const mx = x0 + i * (miniW + gap);
    const my = cy - miniH * 0.5;
    if (i < currentSlotIdx || isClear) {
      // Empty recessed wood slot
      ctx.beginPath();
      ctx.roundRect(mx, my, miniW, miniH, 3);
      strokeInk(ctx, 'rgba(230, 174, 74, 0.2)', 1.0, 0);
    } else {
      drawBoneDomino(ctx, mx, my, miniW, miniH, slots[i][0], slots[i][1], {
        style: i === currentSlotIdx ? 'trayActive' : 'tray',
      });
    }
  }

  if (remaining > 0) {
    ctx.font = '500 9.5px "IBM Plex Mono", monospace';
    ctx.fillStyle = 'rgba(242, 236, 216, 0.55)';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'bottom';
    ctx.fillText('NEXT TILE', cx, cy - h * 0.5 - 3);
  }
  ctx.restore();
}

function drawBoneDomino(ctx, x, y, w, h, leftPips, rightPips, opts = {}) {
  const { style = 'anchor', glowAmt = 0 } = opts;
  const halfW = w * 0.5;
  const r = Math.min(6, h * 0.18);

  ctx.save();
  // Drop shadow on felt
  ctx.beginPath();
  ctx.roundRect(x + 2, y + 3, w, h, r);
  ctx.fillStyle = 'rgba(0, 0, 0, 0.42)';
  ctx.fill();

  // Bone body
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
  if (style === 'trayActive') {
    ctx.fillStyle = '#251D17';
  } else if (style === 'tray') {
    ctx.fillStyle = '#181414';
  } else if (style === 'snapped') {
    ctx.fillStyle = '#F6F0DF';
  } else {
    ctx.fillStyle = PAL.bone;
  }
  ctx.fill();

  const rimColor =
    style === 'snapped'
      ? PAL.gold
      : style === 'trayActive'
      ? PAL.gold
      : style === 'tray'
      ? 'rgba(242, 236, 216, 0.4)'
      : PAL.boneShade;
  strokeInk(ctx, rimColor, style === 'snapped' || style === 'trayActive' ? 1.6 : 1.3, style === 'snapped' ? 6 * glowAmt : 0);

  // Center ebony divider bar & brass spinner rivet
  ctx.beginPath();
  ctx.moveTo(x + halfW, y + 4);
  ctx.lineTo(x + halfW, y + h - 4);
  strokeInk(ctx, style === 'tray' || style === 'trayActive' ? 'rgba(230, 174, 74, 0.45)' : '#2A1D18', 1.2, 0);

  ctx.beginPath();
  ctx.arc(x + halfW, y + h * 0.5, Math.max(1.5, h * 0.06), 0, Math.PI * 2);
  ctx.fillStyle = PAL.gold;
  ctx.fill();

  const pipColor =
    style === 'trayActive'
      ? PAL.gold
      : style === 'tray'
      ? 'rgba(242, 236, 216, 0.65)'
      : style === 'snapped'
      ? PAL.mahogany
      : PAL.ebony;

  drawDominoPips(ctx, x, y, halfW, h, leftPips, pipColor);
  drawDominoPips(ctx, x + halfW, y, halfW, h, rightPips, pipColor);
  ctx.restore();
}

function drawActiveDominoGap(ctx, x, y, w, h, needL, needR, state) {
  const { liveL, liveR, hideHint, time } = state;
  const halfW = w * 0.5;
  const r = Math.min(6, h * 0.18);
  const pulse = 0.5 + 0.5 * Math.sin(time * 5.0);

  ctx.save();
  drawLightPool(ctx, x + halfW, y + h * 0.5, w * 0.72, PAL.goldRgb, 0.14 + pulse * 0.08);

  // Dashed target outline
  ctx.save();
  ctx.setLineDash([4, 3]);
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
  ctx.fillStyle = 'rgba(230, 174, 74, 0.08)';
  ctx.fill();
  strokeInk(ctx, PAL.gold, 1.65, 8);
  ctx.restore();

  // Divider line
  ctx.beginPath();
  ctx.moveTo(x + halfW, y + 4);
  ctx.lineTo(x + halfW, y + h - 4);
  strokeInk(ctx, 'rgba(230, 174, 74, 0.55)', 1.1, 0);

  // Target ghost pips
  if (!hideHint) {
    drawDominoPips(ctx, x, y, halfW, h, needL, `rgba(230, 174, 74, ${(0.55 + pulse * 0.35).toFixed(2)})`);
    drawDominoPips(ctx, x + halfW, y, halfW, h, needR, `rgba(230, 174, 74, ${(0.55 + pulse * 0.35).toFixed(2)})`);
  }

  // Live held/tapped pip overlay if player is pressing a number
  if (liveL !== null && (hideHint || liveL !== needL)) {
    drawDominoPips(ctx, x, y, halfW, h, liveL, liveL === needL ? PAL.gold : PAL.mahogany);
  }
  if (liveR !== null && (hideHint || liveR !== needR)) {
    drawDominoPips(ctx, x + halfW, y, halfW, h, liveR, liveR === needR ? PAL.gold : PAL.mahogany);
  }

  // Pip numeric tags neatly above the active gap
  ctx.font = '600 10px "IBM Plex Mono", monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'bottom';
  ctx.fillStyle = PAL.gold;
  ctx.fillText(hideHint ? '? | ?' : `${needL} | ${needR}`, x + halfW, y - 5);
  ctx.restore();
}

function drawFutureDominoSlot(ctx, x, y, w, h, needL, needR) {
  const halfW = w * 0.5;
  const r = Math.min(6, h * 0.18);
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
  ctx.fillStyle = 'rgba(5, 7, 12, 0.35)';
  ctx.fill();
  strokeInk(ctx, 'rgba(242, 236, 216, 0.22)', 1.0, 0);

  drawDominoPips(ctx, x, y, halfW, h, needL, 'rgba(242, 236, 216, 0.22)');
  drawDominoPips(ctx, x + halfW, y, halfW, h, needR, 'rgba(242, 236, 216, 0.22)');
  ctx.restore();
}

function drawDominoPips(ctx, x, y, cellW, cellH, count, color) {
  const padX = cellW * 0.26;
  const padY = cellH * 0.26;
  const cx = x + cellW * 0.5;
  const cy = y + cellH * 0.5;
  const lx = x + padX;
  const rx = x + cellW - padX;
  const ty = y + padY;
  const by = y + cellH - padY;
  const pipR = clamp(Math.min(cellW, cellH) * 0.088, 1.5, 3.3);

  const coords = [];
  if (count === 1) {
    coords.push([cx, cy]);
  } else if (count === 2) {
    coords.push([lx, ty], [rx, by]);
  } else if (count === 3) {
    coords.push([lx, ty], [cx, cy], [rx, by]);
  } else if (count === 4) {
    coords.push([lx, ty], [rx, ty], [lx, by], [rx, by]);
  } else if (count === 5) {
    coords.push([lx, ty], [rx, ty], [cx, cy], [lx, by], [rx, by]);
  } else if (count === 6) {
    coords.push([lx, ty], [rx, ty], [lx, cy], [rx, cy], [lx, by], [rx, by]);
  }

  ctx.fillStyle = color;
  for (const [px, py] of coords) {
    ctx.beginPath();
    ctx.arc(px, py, pipR, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawEtchedStepRail(ctx, cx, cy, railW, state) {
  const { needL, needR, heldLSteps, heldRSteps, tapL, tapR, centerDHeld, isClear } = state;
  // 13 white key slots: L6..L1, D, R1..R6
  const totalSlots = 13;
  const slotW = railW / totalSlots;
  const x0 = cx - railW * 0.5;
  const boxH = 26;
  const y0 = cy - boxH * 0.5;

  ctx.save();
  for (let idx = 0; idx < totalSlots; idx++) {
    const sx = x0 + idx * slotW + 1.5;
    const sw = slotW - 3;
    const isD = idx === 6;
    const isLeft = idx < 6;
    const step = isD ? 0 : isLeft ? 6 - idx : idx - 6;

    const isTarget = !isClear && !isD && ((isLeft && step === needL) || (!isLeft && step === needR));
    const isHeld = isD ? centerDHeld : isLeft ? heldLSteps.has(step) : heldRSteps.has(step);
    const isTap = !isD && ((isLeft && tapL?.step === step) || (!isLeft && tapR?.step === step));

    ctx.beginPath();
    ctx.roundRect(sx, y0, sw, boxH, 4);

    if (isHeld) {
      ctx.fillStyle = isTarget ? PAL.gold : PAL.bone;
      ctx.fill();
    } else if (isTarget) {
      ctx.fillStyle = 'rgba(230, 174, 74, 0.22)';
      ctx.fill();
    } else if (isTap) {
      ctx.fillStyle = 'rgba(242, 236, 216, 0.22)';
      ctx.fill();
    } else if (isD) {
      ctx.fillStyle = 'rgba(184, 92, 66, 0.22)';
      ctx.fill();
    } else {
      ctx.fillStyle = 'rgba(14, 16, 22, 0.72)';
      ctx.fill();
    }

    const strokeCol = isTarget
      ? PAL.gold
      : isD
      ? PAL.mahogany
      : isHeld
      ? PAL.bone
      : 'rgba(230, 174, 74, 0.28)';
    strokeInk(ctx, strokeCol, isTarget || isHeld ? 1.5 : 1.0, isTarget ? 6 : 0);

    ctx.font = '600 10.5px "IBM Plex Mono", monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = isHeld ? '#05070C' : isTarget ? PAL.gold : isD ? PAL.bone : 'rgba(242, 236, 216, 0.72)';
    ctx.fillText(isD ? 'FOLD' : String(step), sx + sw * 0.5, cy + 0.5);
  }
  ctx.restore();
}
