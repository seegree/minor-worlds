// worlds/ch12_046_backgammonDuel.js · #046 BACKGAMMON DUEL (Chapter 12 · Slot 2)
// Nocturne Instrument Cinema v2: Candlelit Moroccan Walnut & Velvet Backgammon Case.
// Palette: Saffron Point (#F2B146) · Obsidian Point (#4A648C) · Ivory Pip (#F5F0E4) · Ruby Blot (#E8506B) on #05070C.
// Mechanics (TWO_HAND_SPLIT · Untimed):
//   - Left Hand OPEN (0 notes held): Brass toggle selects Die A.
//   - Left Hand HELD (>= 1 note held): Brass toggle switches to Die B.
//   - Right Hand white keys C..A (slots 0..5): Lift a checker from Point 1..6 and move rightward by the selected die,
//     bearing off past Point 6, hitting single Ruby Blots, and avoiding 2-stack Ruby Anchors.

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
  saffron: '#F2B146',
  saffronRgb: '242, 177, 70',
  obsidian: '#4A648C',
  obsidianRgb: '74, 100, 140',
  ivory: '#F5F0E4',
  ivoryRgb: '245, 240, 228',
  ruby: '#E8506B',
  rubyRgb: '232, 80, 107',
  walnutDark: '#1C110B',
  walnutMid: '#2E1C13',
  walnutRim: '#784E32',
  velvet: '#0B0F18',
  brass: '#E7BC5C',
  emerald: '#34E89E',
};

const KEY_LABELS = ['C', 'D', 'E', 'F', 'G', 'A'];

const BOARDS = [
  {
    name: 'Bear-Off Sprint',
    player: [0, 0, 1, 0, 1, 0],
    opponents: [0, 0, 0, 0, 0, 0],
    turns: [[4, 2]],
    caption: 'Leave Left Hand open for Die A (4) on Point 3, then hold Left Hand for Die B (2) on Point 5.',
  },
  {
    name: 'Hit & Run Blot',
    player: [1, 1, 0, 0, 0, 0],
    opponents: [0, 0, 0, 2, 0, 1],
    turns: [
      [3, 5],
      [4, 2],
    ],
    caption: 'Avoid the 2-stack anchor on Point 4. Hit the single Ruby blot on Point 6 with Die B, then step forward.',
  },
  {
    name: 'Saffron Endgame',
    player: [1, 1, 1, 0, 0, 0],
    opponents: [0, 0, 0, 1, 2, 1],
    turns: [
      [3, 2],
      [5, 3],
      [6, 4],
    ],
    caption: 'Clear all three ivory checkers across three turns using Left Hand to switch between Die A and Die B.',
  },
];

const PIP_LAYOUTS = {
  1: [[0, 0]],
  2: [
    [-0.45, -0.45],
    [0.45, 0.45],
  ],
  3: [
    [-0.48, -0.48],
    [0, 0],
    [0.48, 0.48],
  ],
  4: [
    [-0.45, -0.45],
    [0.45, -0.45],
    [-0.45, 0.45],
    [0.45, 0.45],
  ],
  5: [
    [-0.48, -0.48],
    [0.48, -0.48],
    [0, 0],
    [-0.48, 0.48],
    [0.48, 0.48],
  ],
  6: [
    [-0.45, -0.52],
    [0.45, -0.52],
    [-0.45, 0],
    [0.45, 0],
    [-0.45, 0.52],
    [0.45, 0.52],
  ],
};

function isLeftHandNote(evt) {
  if (!evt) return false;
  if (evt.handZone === 'L') return true;
  if (evt.handZone === 'R') return false;
  if (typeof evt.normX === 'number') return evt.normX < 0.48;
  return typeof evt.note === 'number' && evt.note < 60;
}

function resolveWhitePoint(evt) {
  if (!evt) return null;
  if (evt.isBlack) return null;
  if (typeof evt.note === 'number') {
    const pc = ((evt.note % 12) + 12) % 12;
    const map = { 0: 0, 2: 1, 4: 2, 5: 3, 7: 4, 9: 5, 11: 6 };
    return map[pc] ?? null;
  }
  if (typeof evt.whiteSlot8 === 'number') {
    return evt.whiteSlot8;
  }
  return null;
}

function drawCarvedChecker(ctx, cx, cy, r, isPlayer, highlight = false, blockedPulse = 0) {
  ctx.save();
  if (highlight) {
    drawLightPool(ctx, cx, cy, r * 2.1, isPlayer ? PAL.saffronRgb : PAL.rubyRgb, 0.2);
  }

  // Soft drop shadow on velvet bed
  ctx.beginPath();
  ctx.ellipse(cx + 1.5, cy + 3, r * 1.02, r * 0.9, 0, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(0, 0, 0, 0.48)';
  ctx.fill();

  // Outer carved checker rim
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  const grad = ctx.createRadialGradient(cx - r * 0.3, cy - r * 0.3, r * 0.1, cx, cy, r);
  if (isPlayer) {
    grad.addColorStop(0, '#FFFDF7');
    grad.addColorStop(0.68, PAL.ivory);
    grad.addColorStop(1, '#BEB49E');
  } else {
    grad.addColorStop(0, '#FF8197');
    grad.addColorStop(0.65, PAL.ruby);
    grad.addColorStop(1, '#842034');
  }
  ctx.fillStyle = grad;
  ctx.fill();
  strokeInk(
    ctx,
    blockedPulse > 0 ? '#FFB8C4' : isPlayer ? '#FFF7E4' : '#FF9AAE',
    highlight || blockedPulse > 0 ? 1.8 : 1.2,
    blockedPulse > 0 ? 8 : 0
  );

  // Turned-lathe concentric groove rings
  ctx.beginPath();
  ctx.arc(cx, cy, r * 0.68, 0, Math.PI * 2);
  strokeInk(ctx, isPlayer ? 'rgba(130, 112, 82, 0.48)' : 'rgba(65, 10, 22, 0.5)', 1.1, 0);

  ctx.beginPath();
  ctx.arc(cx, cy, r * 0.32, 0, Math.PI * 2);
  strokeInk(ctx, isPlayer ? 'rgba(130, 112, 82, 0.35)' : 'rgba(65, 10, 22, 0.4)', 0.9, 0);

  ctx.restore();
}

function drawIvoryDie(ctx, cx, cy, size, value, active, used, tumbleVal) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(tumbleVal * 0.35);

  const half = size * 0.5;
  if (active && !used) {
    drawLightPool(ctx, 0, 0, size * 1.45, PAL.saffronRgb, 0.28);
  }

  ctx.beginPath();
  ctx.roundRect(-half, -half, size, size, size * 0.22);
  ctx.fillStyle = used ? 'rgba(245, 240, 228, 0.18)' : active ? '#FAF5EA' : 'rgba(245, 240, 228, 0.68)';
  ctx.fill();
  strokeInk(
    ctx,
    used ? 'rgba(140, 134, 122, 0.45)' : active ? PAL.saffron : 'rgba(245, 240, 228, 0.7)',
    active && !used ? 2.2 : 1.3,
    active && !used ? 10 : 0
  );

  const pips = PIP_LAYOUTS[clamp(value, 1, 6)] || PIP_LAYOUTS[1];
  const pipR = size * 0.088;
  for (const [px, py] of pips) {
    ctx.beginPath();
    ctx.arc(px * half * 1.15, py * half * 1.15, pipR, 0, Math.PI * 2);
    ctx.fillStyle = used ? 'rgba(120, 114, 106, 0.5)' : '#1C140E';
    ctx.fill();
  }

  ctx.restore();
}

export const backgammonDuelWorld = {
  id: '046_backgammon_duel',
  number: 46,
  chapter: 12,
  slotInChapter: 2,
  title: 'BACKGAMMON DUEL',
  subtitle: 'Moroccan Walnut Case',
  normalizationMode: 'TWO_HAND_SPLIT',
  pacing: 'untimed',

  create() {
    let foley = null;
    let stageIdx = 0;
    let player = [];
    let opponents = [];
    let turnIdx = 0;
    let used = [false, false];
    let borneOff = 0;
    let barHits = 0;

    let leftHeld = false;
    let internalLeftHeld = new Set();

    let flyingCheckers = []; // { fromPt, toPt, bearOff, progressSpring, arcH }
    let hitBlots = []; // { fromPt, progressSpring }
    let anchorShake = Array(6).fill(0);
    let pointPulse = Array.from({ length: 6 }, () => new SmoothSpring(0, 220, 18));

    let noticeTimer = 0;
    let noticeText = '';
    let turnRollTimer = 0;
    let stallTimer = 0;
    let advanceTimer = 0;
    let clearHold = 0;
    let time = 0;

    const toggleSpring = new SmoothSpring(0, 210, 19);
    const dieASpring = new SmoothSpring(0, 180, 13);
    const dieBSpring = new SmoothSpring(0, 180, 13);

    function readLeftHeld(frame) {
      if (frame && Array.isArray(frame.leftHeldNotes)) {
        return frame.leftHeldNotes.length >= 1;
      }
      return internalLeftHeld.size >= 1;
    }

    function totalPlayerCheckers() {
      let sum = 0;
      for (let i = 0; i < 6; i++) sum += player[i];
      return sum;
    }

    function canPlayDie(dieVal) {
      for (let pt = 0; pt < 6; pt++) {
        if (player[pt] <= 0) continue;
        const dest = pt + dieVal;
        if (dest >= 6 || opponents[dest] < 2) return true;
      }
      return false;
    }

    function hasAnyLegalMove() {
      const dice = BOARDS[stageIdx].turns[turnIdx];
      for (let d = 0; d < 2; d++) {
        if (!used[d] && canPlayDie(dice[d])) return true;
      }
      return false;
    }

    function loadStage(idx, frame = null) {
      stageIdx = idx;
      const b = BOARDS[idx];
      player = [...b.player];
      opponents = [...b.opponents];
      turnIdx = 0;
      used = [false, false];
      borneOff = 0;
      barHits = 0;

      leftHeld = readLeftHeld(frame);
      toggleSpring.snap(leftHeld ? 1 : 0);
      dieASpring.snap(0);
      dieBSpring.snap(0);
      dieASpring.kick(2.5);
      dieBSpring.kick(-2.5);

      flyingCheckers = [];
      hitBlots = [];
      anchorShake = Array(6).fill(0);
      pointPulse.forEach((p) => p.snap(0));

      noticeTimer = 0;
      noticeText = '';
      turnRollTimer = 0;
      stallTimer = 0;
      advanceTimer = 0;
    }

    function showNotice(msg, dur = 1.1) {
      noticeText = msg;
      noticeTimer = dur;
    }

    return {
      init(env) {
        foley = env?.foley || null;
        clearHold = 0;
        time = 0;
        internalLeftHeld.clear();
        loadStage(0, null);
      },

      destroy() {
        internalLeftHeld.clear();
      },

      resetRoom() {
        foley?.playResetSoft();
        loadStage(stageIdx, null);
      },

      onInput(evt, frame) {
        if (!evt) return;

        if (evt.type === 'noteOn' && isLeftHandNote(evt)) {
          internalLeftHeld.add(evt.note);
        } else if (evt.type === 'noteOff') {
          internalLeftHeld.delete(evt.note);
        }

        const nextLeft = readLeftHeld(frame);
        if (nextLeft !== leftHeld) {
          leftHeld = nextLeft;
          toggleSpring.target = leftHeld ? 1 : 0;
          foley?.playMenuMove();
        }

        if (
          evt.type !== 'noteOn' ||
          advanceTimer > 0 ||
          clearHold > 0 ||
          turnRollTimer > 0 ||
          stallTimer > 0
        ) {
          return;
        }
        if (isLeftHandNote(evt)) return;

        const pt = resolveWhitePoint(evt);
        if (pt === null || pt < 0 || pt > 5) {
          foley?.playResetSoft();
          showNotice('Play white keys C through A to select points 1 to 6.');
          return;
        }

        pointPulse[pt].kick(3.4);

        if (player[pt] <= 0) {
          foley?.playResetSoft();
          showNotice(`No ivory checker on Point ${pt + 1}.`);
          return;
        }

        const board = BOARDS[stageIdx];
        const dice = board.turns[turnIdx];
        const activeDieIdx = leftHeld ? 1 : 0;

        if (used[activeDieIdx]) {
          foley?.playResetSoft();
          toggleSpring.kick(activeDieIdx === 0 ? 2.4 : -2.4);
          showNotice(
            activeDieIdx === 0
              ? 'Die A is used. Hold Left Hand to select Die B.'
              : 'Die B is used. Release Left Hand to select Die A.'
          );
          return;
        }

        const dieVal = dice[activeDieIdx];
        const dest = pt + dieVal;

        if (dest >= 6) {
          // Bear off into tray
          player[pt]--;
          borneOff++;
          used[activeDieIdx] = true;
          const sp = new SmoothSpring(0, 175, 19);
          sp.target = 1;
          flyingCheckers.push({ fromPt: pt, toPt: 6, bearOff: true, progressSpring: sp });
          foley?.playWeightClink(borneOff);
        } else if (opponents[dest] >= 2) {
          // Blocked by 2+ Crimson Anchor
          anchorShake[dest] = 0.55;
          foley?.playGraniteClang();
          showNotice(`Point ${dest + 1} is held by two rival checkers.`);
          return;
        } else {
          // Legal move to dest
          player[pt]--;
          player[dest]++;
          used[activeDieIdx] = true;
          const sp = new SmoothSpring(0, 195, 20);
          sp.target = 1;
          flyingCheckers.push({ fromPt: pt, toPt: dest, bearOff: false, progressSpring: sp });

          if (opponents[dest] === 1) {
            opponents[dest] = 0;
            barHits++;
            const hitSp = new SmoothSpring(0, 165, 17);
            hitSp.target = 1;
            hitBlots.push({ fromPt: dest, progressSpring: hitSp });
            foley?.playDominoSnap();
            showNotice(`Hit the rival blot on Point ${dest + 1}.`, 0.9);
          } else {
            foley?.playWoodCheckerJump(dest);
          }
        }

        // Check board completion or turn transition
        if (totalPlayerCheckers() === 0) {
          foley?.playFossilPickup();
          if (stageIdx + 1 < BOARDS.length) {
            advanceTimer = 0.78;
          } else {
            foley?.playWorldStinger('tabletop');
            clearHold = 0.01;
          }
          return;
        }

        if (used[0] && used[1]) {
          if (turnIdx + 1 < board.turns.length) {
            turnRollTimer = 0.42;
          } else {
            stallTimer = 0.95;
            showNotice('Out of turns with checkers left. Resetting board.', 0.95);
          }
          return;
        }

        if (!hasAnyLegalMove()) {
          stallTimer = 0.95;
          showNotice('No legal move left for remaining die. Resetting board.', 0.95);
        }
      },

      update(dt, frame) {
        const step = Math.min(dt, 0.05);
        time += step;

        const leftNow = readLeftHeld(frame);
        if (leftNow !== leftHeld) {
          leftHeld = leftNow;
          toggleSpring.target = leftHeld ? 1 : 0;
        }

        toggleSpring.update(step);
        dieASpring.update(step);
        dieBSpring.update(step);
        for (let i = 0; i < 6; i++) {
          pointPulse[i].update(step);
          if (anchorShake[i] > 0) anchorShake[i] = Math.max(0, anchorShake[i] - step);
        }

        for (let i = flyingCheckers.length - 1; i >= 0; i--) {
          const fc = flyingCheckers[i];
          fc.progressSpring.update(step);
          if (fc.progressSpring.value >= 0.992 && Math.abs(fc.progressSpring.vel) < 0.05) {
            flyingCheckers.splice(i, 1);
          }
        }

        for (let i = hitBlots.length - 1; i >= 0; i--) {
          const hb = hitBlots[i];
          hb.progressSpring.update(step);
          if (hb.progressSpring.value >= 0.992 && Math.abs(hb.progressSpring.vel) < 0.05) {
            hitBlots.splice(i, 1);
          }
        }

        if (noticeTimer > 0) noticeTimer = Math.max(0, noticeTimer - step);

        if (clearHold > 0) {
          clearHold += step;
          if (clearHold >= 1.38) return { cleared: true };
          return null;
        }

        if (advanceTimer > 0) {
          advanceTimer -= step;
          if (advanceTimer <= 0) {
            loadStage(stageIdx + 1, frame);
          }
          return null;
        }

        if (turnRollTimer > 0) {
          turnRollTimer -= step;
          if (turnRollTimer <= 0) {
            turnIdx++;
            used = [false, false];
            dieASpring.kick(4.2);
            dieBSpring.kick(-4.2);
            foley?.playTokenDrop(turnIdx);
          }
          return null;
        }

        if (stallTimer > 0) {
          stallTimer -= step;
          if (stallTimer <= 0) {
            foley?.playResetSoft();
            loadStage(stageIdx, frame);
          }
        }

        return null;
      },

      render(ctx, w, h) {
        const board = BOARDS[stageIdx];
        const dice = board.turns[turnIdx];
        const activeDieIdx = leftHeld ? 1 : 0;

        paintStageBackdrop(ctx, w, h, {
          spotX: w * 0.5,
          spotY: h * 0.52,
          spotR: Math.max(w, h) * 0.64,
          spotColor: 'rgba(242, 177, 70, 0.13)',
        });

        ctx.save();

        // 1. Moroccan Walnut Case Frame & Velvet Bed Geometry
        const caseW = Math.min(w * 0.88, h * 1.48);
        const caseH = Math.min(h * 0.59, caseW * 0.55);
        const caseX = (w - caseW) * 0.5;
        const caseY = h * 0.225;

        const trayW = clamp(caseW * 0.13, 56, 84);
        const barW = clamp(caseW * 0.055, 22, 34);
        const innerPad = clamp(caseW * 0.028, 12, 20);
        const bedX = caseX + innerPad + barW + 8;
        const bedY = caseY + innerPad;
        const bedW = caseW - innerPad * 2 - barW - trayW - 22;
        const bedH = caseH - innerPad * 2;
        const trayX = bedX + bedW + 12;

        // Soft ambient candle glow around the walnut case
        drawLightPool(ctx, w * 0.5, caseY + caseH * 0.5, caseW * 0.62, PAL.saffronRgb, 0.09);

        // Outer Carved Walnut Case
        ctx.beginPath();
        ctx.roundRect(caseX, caseY, caseW, caseH, 16);
        const walnutGrad = ctx.createLinearGradient(caseX, caseY, caseX, caseY + caseH);
        walnutGrad.addColorStop(0, PAL.walnutMid);
        walnutGrad.addColorStop(0.5, PAL.walnutDark);
        walnutGrad.addColorStop(1, '#120A06');
        ctx.fillStyle = walnutGrad;
        ctx.fill();
        strokeInk(ctx, PAL.walnutRim, 2.2, 0);

        // Inset mitered brass inlay trim
        ctx.beginPath();
        ctx.roundRect(caseX + 6, caseY + 6, caseW - 12, caseH - 12, 12);
        strokeInk(ctx, 'rgba(231, 188, 92, 0.34)', 1.1, 0);

        // Brass Clasps & Hinges along top and bottom walnut rails
        for (const cx of [caseX + caseW * 0.28, caseX + caseW * 0.72]) {
          for (const cy of [caseY - 2, caseY + caseH - 6]) {
            ctx.beginPath();
            ctx.roundRect(cx - 12, cy, 24, 8, 3);
            ctx.fillStyle = PAL.brass;
            ctx.fill();
            strokeInk(ctx, '#FFF2C8', 0.9, 0);
          }
        }

        // Left Walnut Bar (holds hit Ruby Blots)
        const barX = caseX + innerPad;
        ctx.beginPath();
        ctx.roundRect(barX, bedY, barW, bedH, 6);
        ctx.fillStyle = '#170E09';
        ctx.fill();
        strokeInk(ctx, 'rgba(231, 188, 92, 0.25)', 1.1, 0);

        // Draw hit Ruby Blots resting on the walnut bar
        const blotR = clamp(barW * 0.36, 6, 11);
        for (let b = 0; b < barHits; b++) {
          drawCarvedChecker(ctx, barX + barW * 0.5, bedY + bedH * 0.5 - b * (blotR * 1.9), blotR, false);
        }

        // Deep Velvet Playing Bed (Points 1..6)
        ctx.beginPath();
        ctx.roundRect(bedX, bedY, bedW, bedH, 8);
        ctx.fillStyle = PAL.velvet;
        ctx.fill();
        strokeInk(ctx, 'rgba(242, 177, 70, 0.28)', 1.3, 0);

        // Bear-Off Tray (right side)
        ctx.beginPath();
        ctx.roundRect(trayX, bedY, trayW, bedH, 8);
        ctx.fillStyle = '#090C14';
        ctx.fill();
        strokeInk(ctx, 'rgba(245, 240, 228, 0.3)', 1.4, 0);

        ctx.save();
        ctx.font = '500 9.5px "IBM Plex Mono", monospace';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillStyle = INK.chalkDim;
        ctx.fillText('BEAR OFF', trayX + trayW * 0.5, bedY + 14);
        ctx.restore();

        // 2. Draw 6 Alternating Marquetry Points (1..6 left-to-right)
        const ptW = bedW / 6;
        const pointH = bedH * 0.78;
        const pointCenterX = (i) => bedX + i * ptW + ptW * 0.5;
        const checkerR = clamp(Math.min(ptW * 0.33, bedH * 0.1), 10, 22);

        const activeDieVal = !used[activeDieIdx] ? dice[activeDieIdx] : null;

        for (let i = 0; i < 6; i++) {
          const px = pointCenterX(i);
          const xL = bedX + i * ptW + 4;
          const xR = bedX + (i + 1) * ptW - 4;
          const baseBottom = bedY + bedH - 2;
          const tipY = baseBottom - pointH;
          const isSaffron = i % 2 === 0;
          const pulse = pointPulse[i].value;

          // Tapered pointed marquetry triangle
          ctx.beginPath();
          ctx.moveTo(xL, baseBottom);
          ctx.lineTo(px, tipY);
          ctx.lineTo(xR, baseBottom);
          ctx.closePath();

          const triGrad = ctx.createLinearGradient(px, baseBottom, px, tipY);
          if (isSaffron) {
            triGrad.addColorStop(0, `rgba(${PAL.saffronRgb}, ${(0.34 + pulse * 0.08).toFixed(3)})`);
            triGrad.addColorStop(1, 'rgba(242, 177, 70, 0.07)');
          } else {
            triGrad.addColorStop(0, `rgba(${PAL.obsidianRgb}, ${(0.42 + pulse * 0.08).toFixed(3)})`);
            triGrad.addColorStop(1, 'rgba(74, 100, 140, 0.08)');
          }
          ctx.fillStyle = triGrad;
          ctx.fill();
          strokeInk(
            ctx,
            isSaffron ? 'rgba(242, 177, 70, 0.6)' : 'rgba(118, 150, 198, 0.55)',
            1.3,
            pulse > 0.2 ? 6 : 0
          );

          // Delicate geometric mother-of-pearl pip diamond inside triangle
          const inlayY = baseBottom - pointH * 0.25;
          ctx.beginPath();
          ctx.moveTo(px, inlayY - 4);
          ctx.lineTo(px + 3, inlayY);
          ctx.lineTo(px, inlayY + 4);
          ctx.lineTo(px - 3, inlayY);
          ctx.closePath();
          ctx.fillStyle = 'rgba(245, 240, 228, 0.2)';
          ctx.fill();

          // Legal destination arc preview for occupied points under active die
          if (activeDieVal !== null && player[i] > 0 && turnRollTimer <= 0) {
            const dest = i + activeDieVal;
            const destX = dest >= 6 ? trayX + trayW * 0.5 : pointCenterX(dest);
            const destY = dest >= 6 ? bedY + bedH * 0.5 : bedY + 26;
            const blocked = dest < 6 && opponents[dest] >= 2;
            ctx.save();
            ctx.setLineDash([4, 4]);
            ctx.beginPath();
            ctx.moveTo(px, bedY + 22);
            ctx.quadraticCurveTo((px + destX) * 0.5, bedY - 12, destX, destY);
            strokeInk(
              ctx,
              blocked
                ? 'rgba(232, 80, 107, 0.36)'
                : dest >= 6
                ? 'rgba(52, 232, 158, 0.55)'
                : 'rgba(242, 177, 70, 0.45)',
              1.3,
              0
            );
            ctx.restore();
          }

          // Draw Player Ivory Checkers stacked cleanly from bottom upward
          const pCount = player[i];
          for (let c = 0; c < pCount; c++) {
            const cy = baseBottom - checkerR - 4 - c * (checkerR * 1.92);
            drawCarvedChecker(ctx, px, cy, checkerR, true, activeDieVal !== null);
          }

          // Draw Rival Ruby Checkers (exposed blot vs 2-stack locked anchor)
          const oCount = opponents[i];
          const shakeX = anchorShake[i] > 0 ? Math.sin(time * 48) * 4 * (anchorShake[i] / 0.55) : 0;
          for (let c = 0; c < oCount; c++) {
            const cy = baseBottom - checkerR - 4 - c * (checkerR * 1.92);
            drawCarvedChecker(ctx, px + shakeX, cy, checkerR, false, oCount === 1, anchorShake[i]);
          }
          if (oCount >= 2) {
            const lockY = baseBottom - checkerR * 2 - 4;
            ctx.save();
            ctx.font = '500 9px "IBM Plex Mono", monospace';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillStyle = '#FFD3DC';
            ctx.fillText('LOCK', px + shakeX, lockY);
            ctx.restore();
          }

          // Brass Point Number & Piano White-Key Plaque below each column
          const labelY = caseY + caseH + 16;
          ctx.save();
          ctx.font = '500 11px "IBM Plex Mono", monospace';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillStyle = player[i] > 0 ? PAL.saffron : INK.chalkSoft;
          ctx.fillText(`${i + 1} (${KEY_LABELS[i]})`, px, labelY);
          ctx.restore();
        }

        // 3. Borne-off Ivory Checkers in Bear-Off Tray
        const trayCx = trayX + trayW * 0.5;
        for (let b = 0; b < borneOff; b++) {
          const slotY = bedY + bedH - 22 - b * 24;
          ctx.beginPath();
          ctx.roundRect(trayCx - trayW * 0.34, slotY - 7, trayW * 0.68, 14, 5);
          ctx.fillStyle = PAL.ivory;
          ctx.fill();
          strokeInk(ctx, PAL.saffron, 1.3, 4);
        }

        // 4. Flying Checkers & Hit Blots on Spring Arcs
        for (const fc of flyingCheckers) {
          const t = clamp(fc.progressSpring.value, 0, 1);
          const x0 = pointCenterX(fc.fromPt);
          const x1 = fc.bearOff ? trayX + trayW * 0.5 : pointCenterX(fc.toPt);
          const y0 = bedY + bedH * 0.62;
          const y1 = fc.bearOff ? bedY + bedH - 22 - borneOff * 18 : bedY + bedH * 0.62;
          const arcLift = Math.sin(t * Math.PI) * bedH * 0.34;
          drawCarvedChecker(ctx, lerp(x0, x1, t), lerp(y0, y1, t) - arcLift, checkerR, true, true);
        }

        for (const hb of hitBlots) {
          const t = clamp(hb.progressSpring.value, 0, 1);
          const x0 = pointCenterX(hb.fromPt);
          const x1 = barX + barW * 0.5;
          const y0 = bedY + bedH * 0.72;
          const y1 = bedY + bedH * 0.45;
          const arcLift = Math.sin(t * Math.PI) * bedH * 0.28;
          drawCarvedChecker(ctx, lerp(x0, x1, t), lerp(y0, y1, t) - arcLift, blotR, false, true);
        }

        // 5. Carved Ivory Dice Pair (Die A & Die B) + Left-Hand Brass Toggle
        const diceY = h * 0.145;
        const dieSize = clamp(Math.min(w, h) * 0.068, 30, 44);
        const dieAX = w * 0.5 - dieSize * 1.15;
        const dieBX = w * 0.5 + dieSize * 1.15;

        drawIvoryDie(ctx, dieAX, diceY, dieSize, dice[0], activeDieIdx === 0, used[0], dieASpring.value);
        drawIvoryDie(ctx, dieBX, diceY, dieSize, dice[1], activeDieIdx === 1, used[1], dieBSpring.value);

        // Sliding Brass Toggle Indicator beneath Die A / Die B
        const toggleX = lerp(dieAX, dieBX, clamp(toggleSpring.value, 0, 1));
        const toggleY = diceY + dieSize * 0.76;
        ctx.beginPath();
        ctx.moveTo(toggleX, toggleY - 5);
        ctx.lineTo(toggleX + 6, toggleY + 4);
        ctx.lineTo(toggleX - 6, toggleY + 4);
        ctx.closePath();
        ctx.fillStyle = PAL.saffron;
        ctx.fill();

        ctx.save();
        ctx.font = '500 10px "IBM Plex Mono", monospace';
        ctx.textAlign = 'right';
        ctx.textBaseline = 'middle';
        ctx.fillStyle = !leftHeld ? PAL.saffron : INK.chalkDim;
        ctx.fillText('Left Open: Die A', dieAX - dieSize * 0.78, diceY);

        ctx.textAlign = 'left';
        ctx.fillStyle = leftHeld ? PAL.saffron : INK.chalkDim;
        ctx.fillText('Left Held: Die B', dieBX + dieSize * 0.78, diceY);
        ctx.restore();

        // 6. Gentle Notice Banner if blocked or empty point tapped
        if (noticeTimer > 0 && noticeText) {
          ctx.save();
          ctx.font = '500 11px "IBM Plex Mono", monospace';
          ctx.fillStyle = PAL.ruby;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(noticeText, w * 0.5, caseY - 14);
          ctx.restore();
        }

        // 7. Standard Top-Left Stage Header, Top-Right Progress Diamonds, Bottom Caption
        drawStageHeader(
          ctx,
          28,
          32,
          `Board ${stageIdx + 1} of ${BOARDS.length}: ${board.name} (Turn ${turnIdx + 1}/${board.turns.length})`,
          PAL.saffron
        );
        drawStageDiamonds(ctx, w - 44, 32, BOARDS.length, stageIdx, PAL.saffron);

        const captionText =
          totalPlayerCheckers() === 0
            ? stageIdx + 1 < BOARDS.length
              ? 'All ivory checkers borne off. Setting the next board.'
              : 'All Moroccan walnut backgammon boards cleared.'
            : board.caption;

        drawStageCaption(ctx, w, h, captionText, {
          color: INK.chalkSoft,
          accent: 'rgba(242, 177, 70, 0.36)',
        });

        ctx.restore();
      },
    };
  },
};
