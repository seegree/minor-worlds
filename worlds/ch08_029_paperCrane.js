// worlds/ch08_029_paperCrane.js — #029 PAPER CRANE (Chapter 08 • Onboarding Mirror Hands)
// Nocturne Instrument Cinema v2: Midnight Origami Bench & Lantern-Lit Washi Folding.
// Palette: Washi Cream (#F4EBDD) • Kyoto Coral (#F05E54) • Ink Slate (#5D7EA8) on #05070C.
// Input Grammar (MIRROR_SYMMETRY):
//   - Center D (axisD, default D4 = 62) splits the keybed into true mirror twins (±1..±7 semitones).
//   - Match the active crease ±dist by pressing both mirror keys together OR tapping left & right within 0.55s.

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
  drawStageDiamonds,
  drawStageCaption,
  drawStageHeader,
} from '../engine/lineArt.js';
import { isBlackKey } from '../engine/midiBus.js';

const PAL = {
  washi: '#F4EBDD',
  washiRgb: '244, 235, 221',
  washiDim: 'rgba(244, 235, 221, 0.45)',
  coral: '#F05E54',
  coralRgb: '240, 94, 84',
  slate: '#5D7EA8',
  slateRgb: '93, 126, 168',
  brass: '#E2B963',
  brassRgb: '226, 185, 99',
  woodDark: '#120C0A',
  woodMid: '#241713',
  matBg: '#0B1019',
  matRim: '#2B3A52',
};

const SEQUENTIAL_WINDOW = 0.65;

const STAGES = [
  {
    name: 'Paper Boat',
    creases: [{ dist: 2, rightShift: 0 }, { dist: 4, rightShift: 0 }],
    caption: 'Press matching keys equally left and right of the glowing fold line.',
  },
  {
    name: 'Winged Crane',
    creases: [{ dist: 1, rightShift: 0 }, { dist: 2, rightShift: 0 }, { dist: 5, rightShift: 0 }],
    caption: 'Match each glowing crease pair across the center fold. Black mirrors black.',
  },
  {
    name: 'Cracked Prism Moth',
    creases: [
      { dist: 2, rightShift: 0 },
      { dist: 4, rightShift: 0 },
      { dist: 2, rightShift: 1 },
      { dist: 4, rightShift: 1 },
    ],
    caption: 'Amber prism shifts the right side +1 key outward. Match the lit dots.',
  },
];

function pairKeyInfo(dist, rightShift = 0) {
  const isBlack = [1, 4, 6].includes(dist);
  return { leftDist: dist, rightDist: dist + rightShift, rightShift, isBlack };
}

export const paperCraneWorld = {
  id: '029_paper_crane',
  number: 29,
  chapter: 8,
  slotInChapter: 1,
  title: 'PAPER CRANE',
  subtitle: 'Midnight Origami Bench',
  normalizationMode: 'MIRROR_SYMMETRY',
  pacing: 'untimed',

  create() {
    let foley = null;
    let stageIdx = 0;
    let creaseIdx = 0;
    let phase = 'FOLD'; // 'FOLD' | 'ADVANCE' | 'CLEAR'
    let advanceTimer = 0;
    let clearHold = 0;
    let time = 0;

    // Tactile crease springs (max 4 creases per sheet)
    const foldSprings = [
      new SmoothSpring(0, 165, 19),
      new SmoothSpring(0, 165, 19),
      new SmoothSpring(0, 165, 19),
      new SmoothSpring(0, 165, 19),
    ];
    const sheetEnterSpring = new SmoothSpring(1, 180, 21);
    const spinePulseSpring = new SmoothSpring(0, 220, 18);
    const rustleSpring = new SmoothSpring(0, 240, 16);
    const mothLiftoffSpring = new SmoothSpring(0, 110, 16);
    const boneSlideSpring = new SmoothSpring(0, 190, 20);

    // Input tracking for simultaneous & sequential (<= 0.55s) matching
    let prevHeldSet = new Set();
    let recentLeft = new Map(); // dist -> age (seconds)
    let recentRight = new Map(); // dist -> age (seconds)
    let lastWrongPairSig = '';
    let hintText = '';
    let hintTimer = 0;

    function loadStage(idx) {
      stageIdx = idx;
      creaseIdx = 0;
      phase = 'FOLD';
      advanceTimer = 0;
      hintText = '';
      hintTimer = 0;
      lastWrongPairSig = '';
      recentLeft.clear();
      recentRight.clear();

      for (let i = 0; i < foldSprings.length; i++) {
        foldSprings[i].snap(0);
      }
      sheetEnterSpring.snap(0.05);
      sheetEnterSpring.target = 1;
      spinePulseSpring.snap(0);
      rustleSpring.snap(0);
      mothLiftoffSpring.snap(0);
      boneSlideSpring.snap(0);
    }

    function completeCrease(completedIdx) {
      foldSprings[completedIdx].target = 1;
      foldSprings[completedIdx].kick(2.4);
      spinePulseSpring.kick(3.5);
      boneSlideSpring.target = (completedIdx % 2 === 0 ? 1 : -1) * 14;
      boneSlideSpring.kick(12);
      foley?.playOrigamiCrease(completedIdx);

      recentLeft.clear();
      recentRight.clear();
      lastWrongPairSig = '';
      hintText = '';
      hintTimer = 0;

      const stg = STAGES[stageIdx];
      if (creaseIdx + 1 < stg.creases.length) {
        creaseIdx += 1;
      } else if (stageIdx + 1 < STAGES.length) {
        foley?.playFossilPickup();
        phase = 'ADVANCE';
        advanceTimer = 0.9;
      } else {
        foley?.playFossilPickup();
        foley?.playWorldStinger('tabletop');
        phase = 'CLEAR';
        clearHold = 0.01;
        mothLiftoffSpring.target = 1;
      }
    }

    function registerPress(note, axisD) {
      if (note === axisD) {
        spinePulseSpring.kick(4.2);
        return;
      }
      const dist = Math.abs(note - axisD);
      if (note < axisD) {
        recentLeft.set(dist, 0);
        rustleSpring.kick(-3.2);
      } else {
        recentRight.set(dist, 0);
        rustleSpring.kick(3.2);
      }
    }

    function syncInput(frame, evt = null) {
      if (!frame || phase !== 'FOLD' || clearHold > 0 || advanceTimer > 0) return;
      const axisD = frame.mirrorAxisD ?? 62;
      const sortedNotes = frame.sortedNotes || [];
      const currentHeld = new Set(sortedNotes);
      let newPressHappened = false;

      if (evt && evt.type === 'noteOn' && typeof evt.note === 'number') {
        registerPress(evt.note, axisD);
        newPressHappened = true;
      }

      for (const n of sortedNotes) {
        if (!prevHeldSet.has(n)) {
          if (!evt || evt.type !== 'noteOn' || evt.note !== n) {
            registerPress(n, axisD);
            newPressHappened = true;
          }
        }
      }
      prevHeldSet = currentHeld;

      const stg = STAGES[stageIdx];
      const creaseObj = stg.creases[creaseIdx];
      const targetDist = typeof creaseObj === 'number' ? creaseObj : creaseObj.dist;
      const rightShift = typeof creaseObj === 'number' ? 0 : creaseObj.rightShift || 0;
      const needL = axisD - targetDist;
      const needR = axisD + targetDist + rightShift;

      // 1. Check simultaneous pair (supports asymmetric prism shift on Stage 3!)
      const framePairs = Array.isArray(frame.mirrorPairs) ? frame.mirrorPairs : [];
      let matchedSimultaneous =
        rightShift === 0
          ? framePairs.some((p) => p.dist === targetDist)
          : currentHeld.has(needL) && currentHeld.has(needR);
      if (!matchedSimultaneous && currentHeld.has(needL) && currentHeld.has(needR)) {
        matchedSimultaneous = true;
      }
      if (matchedSimultaneous) {
        completeCrease(creaseIdx);
        return;
      }

      // 2. Check sequential tap within window
      const leftAge = recentLeft.get(targetDist);
      const rightAge = recentRight.get(targetDist + rightShift);
      if (
        leftAge !== undefined &&
        rightAge !== undefined &&
        leftAge <= SEQUENTIAL_WINDOW &&
        rightAge <= SEQUENTIAL_WINDOW
      ) {
        completeCrease(creaseIdx);
        return;
      }

      // 3. Gentle off-target pair feedback (never resets progress)
      if (newPressHappened && framePairs.length > 0) {
        const wrong = framePairs[0];
        if (wrong && (rightShift !== 0 || wrong.dist !== targetDist)) {
          const sig = `${wrong.dist}@${creaseIdx}`;
          if (sig !== lastWrongPairSig) {
            lastWrongPairSig = sig;
            hintText =
              rightShift > 0
                ? `Prism active: match -${targetDist} left with +${targetDist + rightShift} right.`
                : `Match ${targetDist} keys left and ${targetDist} keys right of the fold line.`;
            hintTimer = 1.65;
            rustleSpring.kick(5.5);
          }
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

        // Age sequential tap windows
        for (const [d, age] of recentLeft.entries()) {
          const next = age + step;
          if (next > SEQUENTIAL_WINDOW) recentLeft.delete(d);
          else recentLeft.set(d, next);
        }
        for (const [d, age] of recentRight.entries()) {
          const next = age + step;
          if (next > SEQUENTIAL_WINDOW) recentRight.delete(d);
          else recentRight.set(d, next);
        }

        if (hintTimer > 0) {
          hintTimer = Math.max(0, hintTimer - step);
          if (hintTimer === 0) hintText = '';
        }

        syncInput(frame, null);

        for (let i = 0; i < foldSprings.length; i++) {
          foldSprings[i].update(step);
        }
        sheetEnterSpring.update(step);
        spinePulseSpring.update(step);
        rustleSpring.update(step);
        mothLiftoffSpring.update(step);
        boneSlideSpring.update(step);
        boneSlideSpring.target = lerp(boneSlideSpring.target, 0, clamp(step * 4, 0, 1));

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

        return null;
      },

      render(ctx, w, h, frame) {
        const stg = STAGES[stageIdx];
        const axisD = frame?.mirrorAxisD ?? 62;
        const creaseObj = stg.creases[creaseIdx] ?? stg.creases[stg.creases.length - 1];
        const targetDist = typeof creaseObj === 'number' ? creaseObj : creaseObj.dist;
        const rightShift = typeof creaseObj === 'number' ? 0 : creaseObj.rightShift || 0;
        const lanternX = w * 0.16;
        const lanternY = h * 0.17;

        paintStageBackdrop(ctx, w, h, {
          spotX: w * 0.5,
          spotY: h * 0.43,
          spotR: Math.max(w, h) * 0.66,
          spotColor: 'rgba(42, 60, 92, 0.25)',
        });

        // Overhead paper lantern glow spilling across the workbench
        drawLightPool(ctx, lanternX, lanternY + 18, Math.max(w, h) * 0.44, PAL.brassRgb, 0.12);
        drawLightPool(ctx, w * 0.5, h * 0.44, Math.min(w, h) * 0.42, PAL.washiRgb, 0.08);

        // 1. Woodgrain Bench & Cutting Mat
        const benchTopY = Math.round(h * 0.13);
        const benchBotY = Math.round(h * 0.72);
        const matW = Math.min(w * 0.78, 760);
        const matH = Math.min(h * 0.52, benchBotY - benchTopY - 22);
        const matX = w * 0.5 - matW * 0.5;
        const matY = h * 0.42 - matH * 0.5;

        drawWorkbenchAndMat(ctx, w, h, matX, matY, matW, matH, time);

        // 2. Overhead Chochin Paper Lantern (top-left)
        drawPaperLantern(ctx, lanternX, lanternY, Math.min(w, h) * 0.055, time);

        // 3. Brass Folding Bone & Hanko Seal Stamp (bench props)
        drawBenchProps(ctx, matX, matY, matW, matH, boneSlideSpring.value, stg.creases.length, creaseIdx);

        // 4. Center D Crease Spine through the Origami Sheet
        const cx = w * 0.5;
        const cy = matY + matH * 0.5;
        const sheetSize = Math.min(matW * 0.34, matH * 0.72, 162);
        const liftoff = mothLiftoffSpring.value;

        drawCenterSpineGuide(ctx, cx, matY + 14, matY + matH - 14, spinePulseSpring.value);

        // 5. Morphing Origami Polygon (Boat -> Crane -> Moon Moth)
        const folds = [
          clamp(foldSprings[0].value, 0, 1.12),
          clamp(foldSprings[1].value, 0, 1.12),
          clamp(foldSprings[2].value, 0, 1.12),
          clamp(foldSprings[3].value, 0, 1.12),
        ];

        ctx.save();
        const enterScale = lerp(0.84, 1, clamp(sheetEnterSpring.value, 0, 1.08));
        const liftY = -liftoff * Math.min(82, h * 0.13);
        const wingBeat = phase === 'CLEAR' ? Math.sin(time * 8.5) * 0.08 : 0;
        ctx.translate(cx, cy + liftY);
        ctx.rotate(rustleSpring.value * 0.015);
        ctx.scale(enterScale * (1 - wingBeat * 0.4), enterScale * (1 + wingBeat * 0.2));

        if (stageIdx === 0) {
          drawPaperBoatOrigami(ctx, sheetSize, folds, creaseIdx, phase === 'FOLD');
        } else if (stageIdx === 1) {
          drawWingedCraneOrigami(ctx, sheetSize, folds, creaseIdx, phase === 'FOLD');
        } else {
          drawMoonMothOrigami(ctx, sheetSize, folds, creaseIdx, phase === 'FOLD', time, liftoff);
        }
        ctx.restore();

        // 6. Miniature Mirror Key-Strip Diagram (G3..A4 centered on D4)
        const stripY = Math.round(h * 0.815);
        const stripW = Math.min(w * 0.84, 620);
        const stripH = clamp(h * 0.105, 44, 66);
        drawMirrorKeyStrip(ctx, w * 0.5, stripY, stripW, stripH, {
          axisD,
          targetDist,
          rightShift,
          heldNotes: frame?.heldNotes || new Map(),
          recentLeft,
          recentRight,
          isClear: phase !== 'FOLD',
          time,
        });

        // 7. Diegetic Header, Stage Diamonds, & Bottom Caption
        const info = pairKeyInfo(targetDist, rightShift);
        const headerText = `Sheet ${stageIdx + 1}/${STAGES.length} · ${stg.name}`;
        drawStageHeader(ctx, 28, 32, headerText, PAL.washi);
        drawStageDiamonds(ctx, w - 44, 32, STAGES.length, stageIdx, rightShift > 0 ? PAL.brass : PAL.coral);

        if (rightShift > 0 && phase === 'FOLD') {
          ctx.save();
          ctx.font = '600 10px "IBM Plex Mono", monospace';
          ctx.fillStyle = PAL.brass;
          ctx.textAlign = 'center';
          ctx.fillText('PRISM SHIFT: RIGHT +1 KEY', w * 0.66, 62);
          ctx.restore();
        }

        let captionText = stg.caption;
        if (hintText) {
          captionText = hintText;
        } else if (phase === 'ADVANCE') {
          captionText = `${stg.name} folded. Unfolding next sheet.`;
        } else if (phase === 'CLEAR') {
          captionText = 'The moon moth lifts toward the lantern.';
        } else if (rightShift > 0) {
          captionText = `Crease ${creaseIdx + 1} of ${stg.creases.length}: prism shifts the right key +1 outward. Match the lit dots.`;
        } else {
          captionText = `Crease ${creaseIdx + 1} of ${stg.creases.length}: press ${targetDist === 1 ? '1 key' : `${targetDist} keys`} left and ${targetDist} right of the fold line.`;
        }

        drawStageCaption(ctx, w, h, captionText, {
          color: PAL.washi,
          accent: rightShift > 0 ? PAL.brass : info.isBlack ? PAL.coral : PAL.slate,
          yOffset: 16,
        });
      },

      getPianoSpec(frame) {
        const axisD = frame?.mirrorAxisD ?? 62;
        const stg = STAGES[stageIdx];
        const creaseObj = stg.creases[creaseIdx] ?? stg.creases[stg.creases.length - 1];
        const targetDist = typeof creaseObj === 'number' ? creaseObj : creaseObj.dist;
        const rightShift = typeof creaseObj === 'number' ? 0 : creaseObj.rightShift || 0;
        const needL = axisD - targetDist;
        const needR = axisD + targetDist + rightShift;
        const keyLabels = {};
        const highlights = [
          { note: needL, color: PAL.coral, dot: true },
          { note: needR, color: rightShift > 0 ? PAL.brass : PAL.coral, dot: true },
        ];
        keyLabels[needL] = `L`;
        keyLabels[needR] = rightShift > 0 ? `R+1` : `R`;
        return {
          range: [48, 72],
          mirrorAxis: axisD,
          highlights,
          keyLabels,
          leftNote: rightShift > 0 ? 'PRISM: RIGHT +1' : 'MIRROR ACROSS FOLD',
        };
      },

      destroy() {},
    };
  },
};

function drawWorkbenchAndMat(ctx, w, h, matX, matY, matW, matH, time) {
  // Subtle curved woodgrain ribbons across the dark bench backdrop
  ctx.save();
  for (let i = 0; i < 6; i++) {
    const y0 = h * (0.14 + i * 0.11);
    const amp = 8 + seeded(i + 3) * 10;
    ctx.beginPath();
    ctx.moveTo(0, y0);
    ctx.bezierCurveTo(w * 0.3, y0 - amp, w * 0.7, y0 + amp, w, y0 - amp * 0.4);
    strokeInk(ctx, 'rgba(226, 185, 99, 0.045)', 1.2, 0);
  }
  ctx.restore();

  // Folding mat body with rounded corners & double architectural border
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(matX, matY, matW, matH, 12);
  const g = ctx.createLinearGradient(matX, matY, matX, matY + matH);
  g.addColorStop(0, '#0D1420');
  g.addColorStop(1, '#080C14');
  ctx.fillStyle = g;
  ctx.fill();
  strokeInk(ctx, PAL.matRim, 1.5, 0);

  ctx.beginPath();
  ctx.roundRect(matX + 8, matY + 8, matW - 16, matH - 16, 8);
  strokeInk(ctx, 'rgba(93, 126, 168, 0.24)', 1.0, 0);

  // Subtle millimeter/inch tick marks along top & bottom mat edge
  ctx.beginPath();
  const step = 28;
  for (let x = matX + 24; x <= matX + matW - 24; x += step) {
    const major = Math.round((x - matX) / step) % 2 === 0;
    const len = major ? 6 : 3.5;
    ctx.moveTo(x, matY + 8);
    ctx.lineTo(x, matY + 8 + len);
    ctx.moveTo(x, matY + matH - 8);
    ctx.lineTo(x, matY + matH - 8 - len);
  }
  strokeInk(ctx, 'rgba(93, 126, 168, 0.22)', 1.0, 0);

  // Corner registration crosshairs
  const corners = [
    [matX + 18, matY + 18],
    [matX + matW - 18, matY + 18],
    [matX + 18, matY + matH - 18],
    [matX + matW - 18, matY + matH - 18],
  ];
  ctx.beginPath();
  for (const [cx, cy] of corners) {
    ctx.moveTo(cx - 4, cy);
    ctx.lineTo(cx + 4, cy);
    ctx.moveTo(cx, cy - 4);
    ctx.lineTo(cx, cy + 4);
  }
  strokeInk(ctx, `rgba(244, 235, 221, ${0.18 + Math.sin(time * 1.5) * 0.03})`, 1.0, 0);
  ctx.restore();
}

function drawPaperLantern(ctx, x, y, r, time) {
  const sway = Math.sin(time * 1.3) * 2.5;
  const lx = x + sway;
  const ly = y;

  ctx.save();
  // Hanging cord
  ctx.beginPath();
  ctx.moveTo(x, 0);
  ctx.quadraticCurveTo(x + sway * 0.4, ly * 0.5, lx, ly - r * 1.15);
  strokeInk(ctx, 'rgba(244, 235, 221, 0.35)', 1.2, 0);

  // Inner lantern glow
  drawLightPool(ctx, lx, ly, r * 3.1, PAL.coralRgb, 0.18);
  drawLightPool(ctx, lx, ly, r * 1.9, PAL.brassRgb, 0.26);

  // Ribbed ovoid lantern body
  ctx.beginPath();
  ctx.ellipse(lx, ly, r * 0.88, r * 1.1, 0, 0, Math.PI * 2);
  fillLuminousShape(ctx, {
    cx: lx,
    cy: ly,
    radius: r * 1.2,
    strokeColor: PAL.washi,
    innerRgb: PAL.brassRgb,
    coreAlpha: 0.45,
    edgeAlpha: 0.14,
    lineWidth: 1.5,
    glow: 10,
  });

  // Bamboo horizontal hoops
  for (let i = -2; i <= 2; i++) {
    const ry = ly + i * r * 0.36;
    const hw = Math.sqrt(Math.max(0.05, 1 - Math.pow(i * 0.33, 2))) * r * 0.86;
    ctx.beginPath();
    ctx.moveTo(lx - hw, ry);
    ctx.quadraticCurveTo(lx, ry + 3.5, lx + hw, ry);
    strokeInk(ctx, 'rgba(240, 94, 84, 0.45)', 1.0, 0);
  }

  // Top & bottom lacquer caps
  ctx.beginPath();
  ctx.roundRect(lx - r * 0.34, ly - r * 1.2, r * 0.68, r * 0.18, 2);
  ctx.roundRect(lx - r * 0.3, ly + r * 1.02, r * 0.6, r * 0.16, 2);
  ctx.fillStyle = '#1E1414';
  ctx.fill();
  strokeInk(ctx, PAL.coral, 1.2, 0);

  // Coral silk tassel
  ctx.beginPath();
  ctx.moveTo(lx, ly + r * 1.18);
  ctx.lineTo(lx - 2.5, ly + r * 1.68);
  ctx.moveTo(lx, ly + r * 1.18);
  ctx.lineTo(lx + 2.5, ly + r * 1.68);
  ctx.moveTo(lx, ly + r * 1.18);
  ctx.lineTo(lx + sway * 0.25, ly + r * 1.75);
  strokeInk(ctx, PAL.coral, 1.35, 3);
  ctx.restore();
}

function drawBenchProps(ctx, matX, matY, matW, matH, boneSlide, totalCreases, doneCreases) {
  // Right-side Brass Folding Bone (Hera)
  const bx = matX + matW - 44 + boneSlide * 0.45;
  const by = matY + matH * 0.56;

  ctx.save();
  ctx.translate(bx, by);
  ctx.rotate(-0.24 + boneSlide * 0.008);

  ctx.beginPath();
  ctx.moveTo(-7, -46);
  ctx.quadraticCurveTo(0, -56, 7, -46);
  ctx.lineTo(9, 34);
  ctx.quadraticCurveTo(0, 48, -9, 34);
  ctx.closePath();
  fillLuminousShape(ctx, {
    cx: 0,
    cy: -4,
    radius: 56,
    strokeColor: PAL.brass,
    innerRgb: PAL.brassRgb,
    coreAlpha: 0.24,
    edgeAlpha: 0.06,
    lineWidth: 1.4,
    glow: 5,
  });

  // Central bevel ridge on bone
  ctx.beginPath();
  ctx.moveTo(0, -44);
  ctx.lineTo(0, 34);
  strokeInk(ctx, 'rgba(244, 235, 221, 0.35)', 1.0, 0);

  // Left-side miniature folded tally markers (completed creases glow coral)
  ctx.restore();

  const tx = matX + 40;
  const ty = matY + matH * 0.5;
  ctx.save();
  for (let i = 0; i < totalCreases; i++) {
    const py = ty + (i - (totalCreases - 1) * 0.5) * 26;
    const active = i < doneCreases;
    const isCurrent = i === doneCreases;
    ctx.beginPath();
    ctx.moveTo(tx, py - 8);
    ctx.lineTo(tx + 8, py);
    ctx.lineTo(tx, py + 8);
    ctx.lineTo(tx - 8, py);
    ctx.closePath();
    if (active) {
      ctx.fillStyle = PAL.coral;
      ctx.fill();
    }
    strokeInk(ctx, active ? PAL.coral : isCurrent ? PAL.washi : PAL.slate, 1.35, active ? 6 : 0);
  }
  ctx.restore();
}

function drawCenterSpineGuide(ctx, cx, yTop, yBot, pulse) {
  const glowAlpha = clamp(0.28 + Math.abs(pulse) * 0.12, 0.28, 0.75);
  ctx.save();
  ctx.setLineDash([5, 6]);
  ctx.beginPath();
  ctx.moveTo(cx, yTop);
  ctx.lineTo(cx, yBot);
  strokeInk(ctx, `rgba(240, 94, 84, ${glowAlpha.toFixed(2)})`, 1.4, Math.abs(pulse) > 0.2 ? 8 : 0);
  ctx.restore();

  // Small top 'FOLD' spine pill tag
  ctx.save();
  ctx.font = '600 9.5px "IBM Plex Mono", monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = PAL.coral;
  ctx.fillText('FOLD', cx, yTop - 4);
  ctx.restore();
}

function drawPolygon(ctx, pts, fillStyle, strokeColor, lineWidth = 1.6, glow = 0) {
  if (!pts.length) return;
  ctx.beginPath();
  ctx.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) {
    ctx.lineTo(pts[i][0], pts[i][1]);
  }
  ctx.closePath();
  if (fillStyle) {
    ctx.fillStyle = fillStyle;
    ctx.fill();
  }
  if (strokeColor) {
    strokeInk(ctx, strokeColor, lineWidth, glow);
  }
}

function lerpPts(a, b, t) {
  return a.map((p, i) => [lerp(p[0], b[i][0], t), lerp(p[1], b[i][1], t)]);
}

function drawPaperBoatOrigami(ctx, s, folds, creaseIdx, showGuide) {
  const f0 = clamp(folds[0], 0, 1); // side corners fold inward
  const f1 = clamp(folds[1], 0, 1); // prow/stern lift into boat

  // Base diamond corners
  const top = [0, lerp(-s * 0.92, -s * 0.62, f1)];
  const bot = [0, lerp(s * 0.92, s * 0.44, f1)];
  const leftOuter = [lerp(-s * 0.88, -s * 0.36, f0), lerp(0, s * 0.08, f1)];
  const rightOuter = [lerp(s * 0.88, s * 0.36, f0), lerp(0, s * 0.08, f1)];

  // Hull shadow backdrop
  drawLightPool(ctx, 0, 8, s * 1.15, PAL.washiRgb, 0.11);

  // Main sail / upper diamond
  const leftSail = [top, [0, lerp(s * 0.25, s * 0.14, f1)], leftOuter];
  const rightSail = [top, rightOuter, [0, lerp(s * 0.25, s * 0.14, f1)]];
  drawPolygon(ctx, leftSail, 'rgba(244, 235, 221, 0.14)', PAL.washi, 1.7, 5);
  drawPolygon(ctx, rightSail, 'rgba(93, 126, 168, 0.16)', PAL.washi, 1.7, 5);

  // Lower hull / folded prow & stern flaps
  const hullL = lerpPts(
    [leftOuter, [0, s * 0.25], bot],
    [[-s * 0.82, -s * 0.05], [-s * 0.36, s * 0.12], [-s * 0.56, s * 0.46]],
    f1
  );
  const hullR = lerpPts(
    [rightOuter, [0, s * 0.25], bot],
    [[s * 0.82, -s * 0.05], [s * 0.36, s * 0.12], [s * 0.56, s * 0.46]],
    f1
  );

  // Boat base hull band (appears strongly as f1 grows)
  if (f1 > 0.04) {
    const boatHull = [
      [-s * 0.82 * f1, -s * 0.05],
      [0, s * 0.14],
      [s * 0.82 * f1, -s * 0.05],
      [s * 0.56 * f1, s * 0.44],
      [-s * 0.56 * f1, s * 0.44],
    ];
    drawPolygon(ctx, boatHull, `rgba(240, 94, 84, ${(0.22 * f1).toFixed(2)})`, PAL.coral, 1.6, 8 * f1);
  } else {
    drawPolygon(ctx, hullL, 'rgba(244, 235, 221, 0.08)', PAL.washi, 1.5, 0);
    drawPolygon(ctx, hullR, 'rgba(93, 126, 168, 0.10)', PAL.washi, 1.5, 0);
  }

  // Symmetric fold wing triangles for crease 1
  if (f1 > 0.05) {
    drawPolygon(ctx, hullL, 'rgba(244, 235, 221, 0.16)', PAL.washi, 1.4, 3);
    drawPolygon(ctx, hullR, 'rgba(244, 235, 221, 0.12)', PAL.washi, 1.4, 3);
  }

  // Active target crease guide lines
  if (showGuide) {
    ctx.save();
    ctx.setLineDash([4, 4]);
    ctx.beginPath();
    if (creaseIdx === 0) {
      ctx.moveTo(-s * 0.42, -s * 0.46);
      ctx.lineTo(-s * 0.42, s * 0.46);
      ctx.moveTo(s * 0.42, -s * 0.46);
      ctx.lineTo(s * 0.42, s * 0.46);
    } else {
      ctx.moveTo(-s * 0.36, s * 0.08);
      ctx.lineTo(-s * 0.68, -s * 0.08);
      ctx.moveTo(s * 0.36, s * 0.08);
      ctx.lineTo(s * 0.68, -s * 0.08);
    }
    strokeInk(ctx, 'rgba(240, 94, 84, 0.72)', 1.3, 4);
    ctx.restore();
  }
}

function drawWingedCraneOrigami(ctx, s, folds, creaseIdx, showGuide) {
  const f0 = clamp(folds[0], 0, 1); // kite narrow fold
  const f1 = clamp(folds[1], 0, 1); // neck & tail lift
  const f2 = clamp(folds[2], 0, 1); // wide crane wings unfurl

  drawLightPool(ctx, 0, 0, s * 1.25, PAL.slateRgb, 0.14);

  // Body core diamond
  const bodyTop = [0, lerp(-s * 0.88, -s * 0.42, f2)];
  const bodyBot = [0, lerp(s * 0.88, s * 0.34, f1)];
  const waist = lerp(s * 0.72, s * 0.24, f0);

  // Left & Right Wings morphing outward on f2
  const lWingTip = [lerp(-waist, -s * 0.98, f2), lerp(0, -s * 0.34, f2)];
  const rWingTip = [lerp(waist, s * 0.98, f2), lerp(0, -s * 0.34, f2)];

  const leftWing = [bodyTop, [0, s * 0.12], [-waist * 0.65, s * 0.18], lWingTip];
  const rightWing = [bodyTop, rWingTip, [waist * 0.65, s * 0.18], [0, s * 0.12]];

  drawPolygon(ctx, leftWing, 'rgba(244, 235, 221, 0.15)', PAL.washi, 1.65, 4);
  drawPolygon(ctx, rightWing, 'rgba(93, 126, 168, 0.18)', PAL.washi, 1.65, 4);

  // Neck & Tail rising on f1
  if (f1 > 0.04) {
    const neckPts = [
      [-s * 0.12, s * 0.04],
      [-s * 0.56 * f1, -s * 0.68 * f1],
      [-s * 0.72 * f1, -s * 0.54 * f1], // folded crane beak
      [-s * 0.48 * f1, -s * 0.48 * f1],
      [-s * 0.04, s * 0.2],
    ];
    const tailPts = [
      [s * 0.12, s * 0.04],
      [s * 0.66 * f1, -s * 0.74 * f1],
      [s * 0.04, s * 0.2],
    ];
    drawPolygon(ctx, neckPts, 'rgba(240, 94, 84, 0.22)', PAL.coral, 1.55, 6 * f1);
    drawPolygon(ctx, tailPts, 'rgba(244, 235, 221, 0.14)', PAL.washi, 1.55, 3);
  } else {
    drawPolygon(ctx, [[-waist, 0], [0, s * 0.12], bodyBot], 'rgba(244, 235, 221, 0.08)', PAL.washi, 1.4, 0);
    drawPolygon(ctx, [[waist, 0], [0, s * 0.12], bodyBot], 'rgba(93, 126, 168, 0.10)', PAL.washi, 1.4, 0);
  }

  // Center breast fold triangle
  drawPolygon(ctx, [[0, -s * 0.22], [-s * 0.18, s * 0.18], [0, s * 0.3], [s * 0.18, s * 0.18]], 'rgba(244, 235, 221, 0.12)', PAL.washi, 1.35, 0);

  if (showGuide) {
    ctx.save();
    ctx.setLineDash([4, 4]);
    ctx.beginPath();
    if (creaseIdx === 0) {
      ctx.moveTo(-s * 0.35, -s * 0.5);
      ctx.lineTo(-s * 0.18, s * 0.4);
      ctx.moveTo(s * 0.35, -s * 0.5);
      ctx.lineTo(s * 0.18, s * 0.4);
    } else if (creaseIdx === 1) {
      ctx.moveTo(-s * 0.12, s * 0.15);
      ctx.lineTo(-s * 0.54, -s * 0.58);
      ctx.moveTo(s * 0.12, s * 0.15);
      ctx.lineTo(s * 0.54, -s * 0.58);
    } else {
      ctx.moveTo(-s * 0.25, -s * 0.2);
      ctx.lineTo(-s * 0.92, -s * 0.32);
      ctx.moveTo(s * 0.25, -s * 0.2);
      ctx.lineTo(s * 0.92, -s * 0.32);
    }
    strokeInk(ctx, 'rgba(240, 94, 84, 0.72)', 1.3, 4);
    ctx.restore();
  }
}

function drawMoonMothOrigami(ctx, s, folds, creaseIdx, showGuide, time, liftoff) {
  const f0 = clamp(folds[0], 0, 1); // thorax pleat
  const f1 = clamp(folds[1], 0, 1); // forewings
  const f2 = clamp(folds[2], 0, 1); // swallowtails
  const f3 = clamp(folds[3], 0, 1); // antennae + eyespots bloom

  drawLightPool(ctx, 0, 0, s * (1.2 + liftoff * 0.4), PAL.coralRgb, 0.13 + f3 * 0.12);

  // Forewings (sweep wide as f1 completes)
  const fwW = lerp(s * 0.58, s * 1.05, f1);
  const fwTopY = lerp(-s * 0.72, -s * 0.48, f1);
  const fwMidY = lerp(0, -s * 0.08, f1);
  const lFore = [[0, -s * 0.32], [-fwW * 0.55, fwTopY], [-fwW, fwMidY], [-s * 0.24, s * 0.18], [0, s * 0.08]];
  const rFore = [[0, -s * 0.32], [fwW * 0.55, fwTopY], [fwW, fwMidY], [s * 0.24, s * 0.18], [0, s * 0.08]];
  drawPolygon(ctx, lFore, 'rgba(244, 235, 221, 0.15)', PAL.washi, 1.65, 5);
  drawPolygon(ctx, rFore, 'rgba(93, 126, 168, 0.17)', PAL.washi, 1.65, 5);

  // Hindwings & Swallowtail streamers (extend as f2 completes)
  const hwW = lerp(s * 0.44, s * 0.68, f2);
  const tailY = lerp(s * 0.68, s * 0.98, f2);
  const lHind = [[0, s * 0.05], [-hwW, s * 0.16], [-hwW * 0.65, s * 0.58], [-s * 0.28, tailY], [-s * 0.08, s * 0.44], [0, s * 0.36]];
  const rHind = [[0, s * 0.05], [hwW, s * 0.16], [hwW * 0.65, s * 0.58], [s * 0.28, tailY], [s * 0.08, s * 0.44], [0, s * 0.36]];
  drawPolygon(ctx, lHind, 'rgba(93, 126, 168, 0.14)', PAL.washi, 1.5, 4);
  drawPolygon(ctx, rHind, 'rgba(244, 235, 221, 0.12)', PAL.washi, 1.5, 4);

  // Central pleated thorax
  const thW = lerp(s * 0.22, s * 0.11, f0);
  const thorax = [[0, -s * 0.44], [thW, -s * 0.08], [thW * 0.8, s * 0.4], [0, s * 0.5], [-thW * 0.8, s * 0.4], [-thW, -s * 0.08]];
  drawPolygon(ctx, thorax, 'rgba(240, 94, 84, 0.22)', PAL.coral, 1.6, 6 * f0);

  // Glowing moon moth eyespots & feathered antennae on final crease
  if (f3 > 0.05) {
    ctx.save();
    ctx.globalAlpha = clamp(f3, 0, 1);
    for (const side of [-1, 1]) {
      const ex = side * s * 0.54;
      const ey = -s * 0.18;
      ctx.beginPath();
      ctx.arc(ex, ey, s * 0.11 * f3, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(240, 94, 84, 0.28)';
      ctx.fill();
      strokeInk(ctx, PAL.coral, 1.5, 8);

      ctx.beginPath();
      ctx.arc(ex + side * 2, ey, s * 0.045 * f3, 0, Math.PI * 2);
      ctx.fillStyle = PAL.washi;
      ctx.fill();

      // Feathered antennae
      const sway = Math.sin(time * 4 + side) * 2.2;
      ctx.beginPath();
      ctx.moveTo(side * 4, -s * 0.42);
      ctx.quadraticCurveTo(side * s * 0.22, -s * 0.72, side * s * 0.34 + sway, -s * 0.78);
      strokeInk(ctx, PAL.brass, 1.5, 5);
    }
    ctx.restore();
  }

  if (showGuide) {
    ctx.save();
    ctx.setLineDash([4, 4]);
    ctx.beginPath();
    if (creaseIdx === 0) {
      ctx.moveTo(-s * 0.14, -s * 0.38);
      ctx.lineTo(-s * 0.14, s * 0.38);
      ctx.moveTo(s * 0.14, -s * 0.38);
      ctx.lineTo(s * 0.14, s * 0.38);
    } else if (creaseIdx === 1) {
      ctx.moveTo(-s * 0.2, -s * 0.28);
      ctx.lineTo(-s * 0.96, -s * 0.14);
      ctx.moveTo(s * 0.2, -s * 0.28);
      ctx.lineTo(s * 0.96, -s * 0.14);
    } else if (creaseIdx === 2) {
      ctx.moveTo(-s * 0.15, s * 0.14);
      ctx.lineTo(-s * 0.45, s * 0.84);
      ctx.moveTo(s * 0.15, s * 0.14);
      ctx.lineTo(s * 0.45, s * 0.84);
    } else {
      ctx.moveTo(-s * 0.54, -s * 0.18);
      ctx.lineTo(-s * 0.34, -s * 0.76);
      ctx.moveTo(s * 0.54, -s * 0.18);
      ctx.lineTo(s * 0.34, -s * 0.76);
    }
    strokeInk(ctx, 'rgba(240, 94, 84, 0.72)', 1.3, 4);
    ctx.restore();
  }
}

function drawMirrorKeyStrip(ctx, cx, cy, totalW, totalH, state) {
  const { axisD, targetDist, rightShift = 0, heldNotes, recentLeft, recentRight, isClear, time } = state;
  // Display 15 semitones: axisD - 7 .. axisD + 7 (9 white keys wide across the strip)
  const minN = axisD - 7;
  const maxN = axisD + 7;
  const whiteNotes = [];
  for (let n = minN; n <= maxN; n++) {
    if (!isBlackKey(n)) whiteNotes.push(n);
  }
  const whiteW = totalW / whiteNotes.length;
  const x0 = cx - totalW * 0.5;
  const y0 = cy - totalH * 0.5;

  // Map each white note to its slot x center
  const keyRects = new Map();
  whiteNotes.forEach((n, idx) => {
    const kx = x0 + idx * whiteW;
    keyRects.set(n, { x: kx + 1.5, y: y0, w: whiteW - 3, h: totalH, cx: kx + whiteW * 0.5, isBlack: false });
  });

  // Black keys sit neatly over the seam between white neighbors
  for (let n = minN; n <= maxN; n++) {
    if (!isBlackKey(n)) continue;
    const leftWhite = keyRects.get(n - 1);
    if (!leftWhite) continue;
    const bw = whiteW * 0.58;
    const bh = totalH * 0.58;
    const bx = leftWhite.x + leftWhite.w + 1.5 - bw * 0.5;
    keyRects.set(n, { x: bx, y: y0, w: bw, h: bh, cx: bx + bw * 0.5, isBlack: true });
  }

  const targetLeft = axisD - targetDist;
  const targetRight = axisD + targetDist + rightShift;
  const pulse = 0.5 + 0.5 * Math.sin(time * 5.2);

  // Draw white keys first, then black keys
  for (const isBlackPass of [false, true]) {
    for (let n = minN; n <= maxN; n++) {
      const r = keyRects.get(n);
      if (!r || r.isBlack !== isBlackPass) continue;

      const dist = Math.abs(n - axisD);
      const isAxis = n === axisD;
      const isTargetR = !isClear && n === targetRight;
      const isTarget = !isClear && (n === targetLeft || isTargetR);
      const isPrismTarget = isTargetR && rightShift > 0;
      const targetColor = isPrismTarget ? PAL.brass : PAL.coral;
      const isHeld = heldNotes.has(n);
      const hasRecent =
        (n < axisD && recentLeft.has(dist)) || (n > axisD && recentRight.has(dist));

      ctx.beginPath();
      ctx.roundRect(r.x, r.y, r.w, r.h, r.isBlack ? 3 : 4);

      if (isHeld) {
        ctx.fillStyle = isTarget ? PAL.coral : PAL.washi;
        ctx.fill();
      } else if (isTarget) {
        ctx.fillStyle = isPrismTarget
          ? `rgba(226, 185, 99, ${(0.24 + pulse * 0.16).toFixed(2)})`
          : `rgba(240, 94, 84, ${(0.22 + pulse * 0.16).toFixed(2)})`;
        ctx.fill();
      } else if (hasRecent) {
        ctx.fillStyle = 'rgba(244, 235, 221, 0.25)';
        ctx.fill();
      } else if (isAxis) {
        ctx.fillStyle = 'rgba(93, 126, 168, 0.28)';
        ctx.fill();
      } else {
        ctx.fillStyle = r.isBlack ? '#0C111C' : 'rgba(244, 235, 221, 0.08)';
        ctx.fill();
      }

      const strokeCol = isTarget
        ? targetColor
        : isAxis
        ? PAL.slate
        : isHeld
        ? PAL.washi
        : r.isBlack
        ? '#394863'
        : 'rgba(244, 235, 221, 0.34)';
      strokeInk(ctx, strokeCol, isTarget || isHeld ? 1.6 : 1.1, isTarget ? 7 : 0);

      // Center fold marker & target distance markers
      if (isAxis) {
        ctx.save();
        ctx.font = '600 9.5px "IBM Plex Mono", monospace';
        ctx.fillStyle = PAL.washi;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('◆', r.cx, r.y + r.h - 10);
        ctx.restore();
      } else if (isTarget) {
        ctx.save();
        ctx.font = '600 9px "IBM Plex Mono", monospace';
        ctx.fillStyle = isHeld ? '#05070C' : PAL.washi;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(isPrismTarget ? `+${dist}` : n < axisD ? `-${dist}` : `+${dist}`, r.cx, r.y + r.h - 9);
        ctx.restore();
      }
    }
  }

  // Symmetrical mirror arc linking the two active twin keys above the key strip
  if (!isClear) {
    const lRect = keyRects.get(targetLeft);
    const rRect = keyRects.get(targetRight);
    const dRect = keyRects.get(axisD);
    if (lRect && rRect && dRect) {
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(lRect.cx, y0 - 4);
      ctx.quadraticCurveTo(dRect.cx, y0 - 20, rRect.cx, y0 - 4);
      strokeInk(ctx, 'rgba(240, 94, 84, 0.65)', 1.35, 5);
      ctx.restore();
    }
  }
}
