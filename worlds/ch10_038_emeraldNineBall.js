// worlds/ch10_038_emeraldNineBall.js · #038 EMERALD NINE-BALL (Chapter 10 · Slot 2)
// Nocturne Instrument Cinema v2: Midnight Velvet Parlor Billiards Table.
// Palette: Baize Emerald (#26A678) · Chalk Ivory (#F4EFE4) · Mahogany Brass (#D89B48) on #05070C.
// Mechanics (ANCHORED_OCTAVES · "Run the Balls in Numerical Order"):
//   - 8 White keys (C..C', whiteSlot8 = 0..7) aim straight up Rail Diamonds I..VIII.
//   - 5 Black keys (C#, D#, F#, G#, A#) bank diagonally off raised Top-Rail Cushion Sights
//     around Brass Blocker Bumpers into snookered balls.
//   - Every remaining ball must be pocketed in strict numerical order (1 -> 2 -> 3 -> ...).

import {
  INK,
  clamp,
  lerp,
  SmoothSpring,
  paintStageBackdrop,
  drawLightPool,
  strokeInk,
  drawStageDiamonds,
  drawStageCaption,
  drawStageHeader,
} from '../engine/lineArt.js';

const PAL = {
  baize: '#26A678',
  baizeBright: '#32C78F',
  baizeDeep: '#0E4735',
  baizeRgb: '38, 166, 120',
  ivory: '#F4EFE4',
  ivoryRgb: '244, 239, 228',
  brass: '#D89B48',
  brassHi: '#F3C77B',
  brassRgb: '216, 155, 72',
  mahoganyDark: '#190B09',
  mahoganyMid: '#2D1410',
  mahoganyRim: '#4D251C',
  chalkBlue: '#3A8CE0',
  chalkBlueHi: '#6BB2F5',
  foulRed: '#FF5252',
  foulRgb: '255, 82, 82',
};

const BALL_STYLES = {
  1: { color: '#F5C451', stripe: false },
  2: { color: '#3B82F6', stripe: false },
  3: { color: '#EF4444', stripe: false },
  4: { color: '#A855F7', stripe: false },
  5: { color: '#F97316', stripe: false },
  6: { color: '#22C55E', stripe: false },
  7: { color: '#B91C1C', stripe: false },
  8: { color: '#171B24', stripe: false },
  9: { color: '#F5C451', stripe: true },
};

const LANE_LABELS = ['1', '2', '3', '4', '5', '6', '7', '8'];
const ROMAN_SIGHTS = ['1', '2', '3', '4', '5', '6', '7', '8'];

const BANK_SEAMS = [
  { pc: 1, seam: 0.5, label: '◆1', laneL: 0, laneR: 1 },
  { pc: 3, seam: 1.5, label: '◆2', laneL: 1, laneR: 2 },
  { pc: 6, seam: 3.5, label: '◆3', laneL: 3, laneR: 4 },
  { pc: 8, seam: 4.5, label: '◆4', laneL: 4, laneR: 5 },
  { pc: 10, seam: 5.5, label: '◆5', laneL: 5, laneR: 6 },
];

const WHITE_PC_TO_SLOT = {
  0: 0,
  2: 1,
  4: 2,
  5: 3,
  7: 4,
  9: 5,
  11: 6,
};

const RACKS = [
  {
    name: 'Parlor Run',
    balls: [
      { num: 1, lane: 2, v: 1.48 },
      { num: 2, lane: 5, v: 1.28 },
      { num: 3, lane: 1, v: 1.66 },
      { num: 4, lane: 6, v: 1.42 },
      { num: 5, lane: 4, v: 1.20 },
    ],
    blockers: [],
    caption: 'Pocket balls 1 to 5 in order using the numbered white keys.',
  },
  {
    name: 'Brass Bumper Bank',
    balls: [
      { num: 1, lane: 0, v: 1.56 },
      { num: 2, lane: 7, v: 1.38 },
      { num: 3, lane: 2, v: 1.52, bankPc: 3 },
      { num: 4, lane: 3, v: 1.46 },
      { num: 5, lane: 4, v: 1.26 },
      { num: 6, lane: 6, v: 1.62 },
    ],
    blockers: [{ lane: 2, v: 2.26 }],
    caption: 'A bumper blocks lane 3. Press the glowing raised black key to bank around it.',
  },
  {
    name: 'Grand Bank Finale',
    balls: [
      { num: 1, lane: 1, v: 1.62 },
      { num: 2, lane: 7, v: 1.32 },
      { num: 3, lane: 2, v: 1.50, bankPc: 3 },
      { num: 4, lane: 4, v: 1.58 },
      { num: 5, lane: 0, v: 1.26 },
      { num: 6, lane: 5, v: 1.52, bankPc: 8 },
      { num: 7, lane: 3, v: 1.36 },
    ],
    blockers: [
      { lane: 2, v: 2.26 },
      { lane: 5, v: 2.26 },
    ],
    caption: 'Clear #1 and #4 to open the bank lanes for #3 and #6, then finish #7.',
  },
];

// Normalized table coordinates: u in [0, 8] (lanes 0..7 centered at c + 0.5), v in [0, 3.4]
const TABLE_U = 8.0;
const TABLE_V = 3.4;
const CUE_BASE_V = 2.86;
const TOP_CUSHION_V = 0.12;

const POCKETS = [
  { id: 'TL', u: 0.12, v: 0.14 },
  { id: 'TR', u: 7.88, v: 0.14 },
  { id: 'ML', u: 0.06, v: 1.70 },
  { id: 'MR', u: 7.94, v: 1.70 },
  { id: 'BL', u: 0.12, v: 3.26 },
  { id: 'BR', u: 7.88, v: 3.26 },
];

function computeTableMetrics(w, h) {
  const baseW = Math.min(w * 0.78, h * 1.46);
  const tableH = Math.min(h * 0.54, baseW * 0.45);
  const topRatio = 0.875;
  const cx = w * 0.5;
  const topY = h * 0.45 - tableH * 0.49;

  function toScreen(u, v) {
    const tV = v / TABLE_V;
    const halfW = lerp(baseW * 0.5 * topRatio, baseW * 0.5, tV);
    const sx = cx + ((u / TABLE_U) - 0.5) * 2 * halfW;
    const sy = topY + tV * tableH;
    const scale = lerp(topRatio, 1.0, tV);
    return { x: sx, y: sy, scale };
  }

  return { baseW, tableH, topRatio, cx, topY, toScreen };
}

function resolveKeyAction(evt, frame) {
  const note = evt.note;
  const pc = ((note % 12) + 12) % 12;
  const bank = BANK_SEAMS.find((b) => b.pc === pc);
  if (evt.isBlack || bank) {
    return bank ? { kind: 'bank', ...bank } : null;
  }

  let slot = evt.whiteSlot8;
  if (slot === undefined || slot === null) {
    if (frame && typeof frame.whiteSlot8 === 'function') {
      slot = frame.whiteSlot8(note);
    }
  }
  if (slot === undefined || slot === null) {
    if (pc === 0 && note >= 72) slot = 7;
    else slot = WHITE_PC_TO_SLOT[pc] ?? 0;
  }
  return { kind: 'straight', lane: clamp(slot, 0, 7) };
}

export const emeraldNineBallWorld = {
  id: '038_emerald_nine_ball',
  number: 38,
  chapter: 10,
  slotInChapter: 2,
  title: 'EMERALD NINE-BALL',
  subtitle: 'Midnight Velvet Billiards',
  normalizationMode: 'ANCHORED_OCTAVES',
  pacing: 'untimed',

  create() {
    let foley = null;
    let rackIdx = 0;
    let balls = [];
    let blockers = [];
    let nextBallNum = 1;

    // Phase: 'AIM' | 'ROLL' | 'FOUL' | 'ADVANCE' | 'CLEAR'
    let phase = 'AIM';
    let foulTimer = 0;
    let foulReason = '';
    let foulSpot = null;
    let advanceTimer = 0;
    let clearHold = 0;
    let time = 0;

    // Active shot animation state
    let activeShot = null;
    let shotTrace = null;
    let shotTraceAlpha = 0;
    let pocketFlashes = []; // { id, alpha }

    // Tactile springs
    const cueUSpring = new SmoothSpring(0.5, 220, 22);
    const cueVSpring = new SmoothSpring(CUE_BASE_V, 240, 22);
    const cueStickPullSpring = new SmoothSpring(0, 320, 20);
    const tableBumpSpring = new SmoothSpring(0, 280, 14);

    function loadRack(idx) {
      rackIdx = idx;
      const r = RACKS[idx];
      balls = r.balls.map((b) => ({
        num: b.num,
        lane: b.lane,
        baseU: b.lane + 0.5,
        baseV: b.v,
        u: b.lane + 0.5,
        v: b.v,
        bankHint: b.bankPc !== undefined ? BANK_SEAMS.find((s) => s.pc === b.bankPc)?.label || null : b.bankHint || null,
        bankPc: b.bankPc !== undefined ? b.bankPc : null,
        pocketed: false,
        pocketing: false,
        alpha: 1,
      }));
      blockers = r.blockers.map((bl) => ({ lane: bl.lane, u: bl.lane + 0.5, v: bl.v }));
      nextBallNum = 1;
      phase = 'AIM';
      foulTimer = 0;
      foulReason = '';
      foulSpot = null;
      advanceTimer = 0;
      activeShot = null;
      shotTrace = null;
      shotTraceAlpha = 0;
      pocketFlashes = [];

      const firstBall = balls.find((b) => b.num === 1);
      const startU = firstBall ? firstBall.baseU : 4.0;
      cueUSpring.snap(startU);
      cueVSpring.snap(CUE_BASE_V);
      cueStickPullSpring.snap(0);
      tableBumpSpring.snap(0);
    }

    function pickPocketForBall(ball, hitDirU, hitDirV) {
      if (Math.abs(hitDirU) > 0.22) {
        // Banked diagonally toward right or left
        return hitDirU > 0
          ? (hitDirV > 0 ? POCKETS[3] : POCKETS[1])
          : (hitDirV > 0 ? POCKETS[2] : POCKETS[0]);
      }
      return ball.lane <= 3 ? POCKETS[0] : POCKETS[1];
    }

    function finalizeActiveShotIfValid() {
      if (phase !== 'ROLL' || !activeShot) return;
      if (activeShot.outcome === 'pocket' && activeShot.targetBall) {
        const tb = activeShot.targetBall;
        tb.pocketed = true;
        tb.pocketing = false;
        tb.alpha = 0;
        nextBallNum += 1;
        cueUSpring.snap(tb.baseU);
        cueVSpring.snap(CUE_BASE_V);
      }
      activeShot = null;
      phase = 'AIM';
    }

    function checkRackCompletion() {
      if (nextBallNum > balls.length) {
        if (rackIdx + 1 < RACKS.length) {
          foley?.playFossilPickup();
          phase = 'ADVANCE';
          advanceTimer = 0.58;
        } else {
          foley?.playFossilPickup();
          foley?.playWorldStinger('tabletop');
          phase = 'CLEAR';
          clearHold = 0.01;
        }
        return true;
      }
      return false;
    }

    function launchStraightShot(lane) {
      const laneU = lane + 0.5;
      cueUSpring.snap(laneU);
      cueVSpring.snap(CUE_BASE_V);
      cueStickPullSpring.snap(-0.9);
      cueStickPullSpring.target = 0;

      const blocker = blockers.find((bl) => bl.lane === lane);
      const ball = balls.find((b) => !b.pocketed && b.lane === lane);

      // Check if blocker sits in front of the ball (higher v = closer to cue ball)
      if (blocker && (!ball || blocker.v > ball.v)) {
        // Foul into Brass Blocker Bumper
        phase = 'ROLL';
        const pts = [
          { u: laneU, v: CUE_BASE_V },
          { u: laneU, v: blocker.v + 0.16 },
        ];
        shotTrace = pts;
        shotTraceAlpha = 1;
        activeShot = {
          kind: 'straight',
          outcome: 'foul_blocker',
          t: 0,
          dur: 0.16,
          cuePath: pts,
          impactT: 0.72,
          hitFired: false,
          foulMsg: 'Blocked by brass bumper. Use a raised black key to bank around it.',
          foulAt: { u: laneU, v: blocker.v },
        };
        return;
      }

      if (!ball) {
        // Empty lane: gentle cushion tap rebound without wiping rack
        phase = 'ROLL';
        const pts = [
          { u: laneU, v: CUE_BASE_V },
          { u: laneU, v: TOP_CUSHION_V + 0.06 },
        ];
        shotTrace = pts;
        shotTraceAlpha = 0.85;
        activeShot = {
          kind: 'straight',
          outcome: 'miss',
          t: 0,
          dur: 0.30,
          cuePath: pts,
          impactT: 0.55,
          hitFired: false,
        };
        return;
      }

      if (ball.num !== nextBallNum) {
        // Wrong numerical order -> FOUL!
        phase = 'ROLL';
        const pts = [
          { u: laneU, v: CUE_BASE_V },
          { u: laneU, v: ball.baseV + 0.14 },
        ];
        shotTrace = pts;
        shotTraceAlpha = 1;
        activeShot = {
          kind: 'straight',
          outcome: 'foul_order',
          targetBall: ball,
          t: 0,
          dur: 0.25,
          cuePath: pts,
          impactT: 0.68,
          hitFired: false,
          foulMsg: `Out of order! Hit #${ball.num} instead of #${nextBallNum}.`,
          foulAt: { u: ball.baseU, v: ball.baseV },
        };
        return;
      }

      // Valid straight pocket shot!
      const pocket = pickPocketForBall(ball, 0, -1);
      phase = 'ROLL';
      const pts = [
        { u: laneU, v: CUE_BASE_V },
        { u: laneU, v: ball.baseV + 0.12 },
      ];
      shotTrace = [...pts, { u: pocket.u, v: pocket.v }];
      shotTraceAlpha = 1;
      activeShot = {
        kind: 'straight',
        outcome: 'pocket',
        targetBall: ball,
        pocket,
        t: 0,
        dur: 0.22,
        cuePath: pts,
        impactT: 0.42,
        hitFired: false,
        pocketFired: false,
      };
    }

    function launchBankShot(bank) {
      const seamU = bank.seam + 0.5;
      const bLeft = balls.find((b) => !b.pocketed && b.lane === bank.laneL);
      const bRight = balls.find((b) => !b.pocketed && b.lane === bank.laneR);

      // Determine bank direction:
      // Standard bank through clear laneL off seamU into laneR, OR if laneL has target and laneR is clear, vice-versa.
      let launchFromLeft = true;
      let targetBall = bRight || null;
      if (bLeft && !bRight) {
        launchFromLeft = false;
        targetBall = bLeft;
      } else if (bLeft && bRight) {
        // If target is on laneL and laneR has wrong ball, laneR blocks right->left, so try left->right
        launchFromLeft = bLeft.num !== nextBallNum;
        targetBall = launchFromLeft ? bRight : bLeft;
      }

      const startU = clamp(launchFromLeft ? seamU - 0.95 : seamU + 0.95, 0.25, 7.75);
      const bankApex = { u: seamU, v: TOP_CUSHION_V };
      const targetLane = launchFromLeft ? bank.laneR : bank.laneL;
      const targetU = targetLane + 0.5;
      const clearLane = launchFromLeft ? bank.laneL : bank.laneR;
      const clearLaneBlocker = blockers.find((bl) => bl.lane === clearLane);
      const clearLaneBall = balls.find((b) => !b.pocketed && b.lane === clearLane);

      cueUSpring.snap(startU);
      cueVSpring.snap(CUE_BASE_V);
      cueStickPullSpring.snap(-0.95);
      cueStickPullSpring.target = 0;

      // Check if an unpocketed ball in the approach lane obstructs the bank launch
      if (clearLaneBall) {
        phase = 'ROLL';
        const pts = [
          { u: startU, v: CUE_BASE_V },
          { u: clearLaneBall.baseU, v: clearLaneBall.baseV + 0.14 },
        ];
        shotTrace = pts;
        shotTraceAlpha = 1;
        activeShot = {
          kind: 'bank',
          outcome: 'foul_order',
          targetBall: clearLaneBall,
          t: 0,
          dur: 0.26,
          cuePath: pts,
          impactT: 0.68,
          hitFired: false,
          foulMsg: `Ball #${clearLaneBall.num} blocks the ${bank.label} bank lane.`,
          foulAt: { u: clearLaneBall.baseU, v: clearLaneBall.baseV },
        };
        return;
      }

      if (clearLaneBlocker) {
        phase = 'ROLL';
        const pts = [
          { u: startU, v: CUE_BASE_V },
          { u: clearLaneBlocker.u, v: clearLaneBlocker.v + 0.14 },
        ];
        shotTrace = pts;
        shotTraceAlpha = 1;
        activeShot = {
          kind: 'bank',
          outcome: 'foul_blocker',
          t: 0,
          dur: 0.24,
          cuePath: pts,
          impactT: 0.70,
          hitFired: false,
          foulMsg: 'Brass bumper blocks the bank approach!',
          foulAt: { u: clearLaneBlocker.u, v: clearLaneBlocker.v },
        };
        return;
      }

      if (!targetBall) {
        // Empty bank lane: clean cushion rebound back to baseline
        phase = 'ROLL';
        const bounceEnd = { u: targetU, v: 2.35 };
        const pts = [
          { u: startU, v: CUE_BASE_V },
          bankApex,
          bounceEnd,
        ];
        shotTrace = pts;
        shotTraceAlpha = 0.85;
        activeShot = {
          kind: 'bank',
          outcome: 'miss',
          t: 0,
          dur: 0.34,
          cuePath: pts,
          impactT: 0.45,
          hitFired: false,
        };
        return;
      }

      const hitPoint = { u: targetU, v: targetBall.baseV - 0.10 };
      const pts = [
        { u: startU, v: CUE_BASE_V },
        bankApex,
        hitPoint,
      ];

      if (targetBall.num !== nextBallNum) {
        phase = 'ROLL';
        shotTrace = pts;
        shotTraceAlpha = 1;
        activeShot = {
          kind: 'bank',
          outcome: 'foul_order',
          targetBall,
          t: 0,
          dur: 0.32,
          cuePath: pts,
          impactT: 0.75,
          hitFired: false,
          foulMsg: `Out of order! Banked #${targetBall.num} instead of #${nextBallNum}.`,
          foulAt: { u: targetBall.baseU, v: targetBall.baseV },
        };
        return;
      }

      // Valid cushion bank pocket!
      const dirU = targetU - bankApex.u;
      const pocket = pickPocketForBall(targetBall, dirU, 0.5);
      phase = 'ROLL';
      shotTrace = [...pts, { u: pocket.u, v: pocket.v }];
      shotTraceAlpha = 1;
      activeShot = {
        kind: 'bank',
        outcome: 'pocket',
        targetBall,
        pocket,
        t: 0,
        dur: 0.26,
        cuePath: pts,
        impactT: 0.52,
        hitFired: false,
        pocketFired: false,
      };
    }

    function samplePolyPath(pts, progress) {
      if (pts.length === 1) return pts[0];
      const segs = [];
      let total = 0;
      for (let i = 0; i < pts.length - 1; i++) {
        const dx = pts[i + 1].u - pts[i].u;
        const dy = pts[i + 1].v - pts[i].v;
        const len = Math.hypot(dx, dy);
        segs.push(len);
        total += len;
      }
      const dist = clamp(progress, 0, 1) * total;
      let acc = 0;
      for (let i = 0; i < segs.length; i++) {
        const len = segs[i];
        if (acc + len >= dist || i === segs.length - 1) {
          const localT = len > 0.0001 ? clamp((dist - acc) / len, 0, 1) : 1;
          return {
            u: lerp(pts[i].u, pts[i + 1].u, localT),
            v: lerp(pts[i].v, pts[i + 1].v, localT),
          };
        }
        acc += len;
      }
      return pts[pts.length - 1];
    }

    return {
      init(env) {
        foley = env?.foley || null;
        clearHold = 0;
        time = 0;
        loadRack(0);
      },

      resetRoom() {
        foley?.playResetSoft();
        loadRack(rackIdx);
      },

      onInput(evt, frame) {
        if (!evt || evt.type !== 'noteOn') return;
        if (clearHold > 0 || advanceTimer > 0 || phase === 'FOUL') return;

        // If a previous valid shot is still rolling into a pocket, snap-finish it so fast scales never drop!
        if (phase === 'ROLL') {
          if (activeShot && activeShot.outcome === 'pocket') {
            finalizeActiveShotIfValid();
            if (checkRackCompletion()) return;
          } else {
            return;
          }
        }

        const action = resolveKeyAction(evt, frame);
        if (!action) return;

        if (action.kind === 'straight') {
          launchStraightShot(action.lane);
        } else if (action.kind === 'bank') {
          launchBankShot(action);
        }
      },

      update(dt) {
        const step = Math.min(dt, 0.05);
        time += step;

        cueUSpring.update(step);
        cueVSpring.update(step);
        cueStickPullSpring.update(step);
        tableBumpSpring.update(step);

        if (shotTraceAlpha > 0 && phase !== 'ROLL') {
          shotTraceAlpha = Math.max(0, shotTraceAlpha - step * 1.9);
        }

        for (let i = pocketFlashes.length - 1; i >= 0; i--) {
          pocketFlashes[i].alpha -= step * 2.1;
          if (pocketFlashes[i].alpha <= 0) pocketFlashes.splice(i, 1);
        }

        if (clearHold > 0) {
          clearHold += step;
          if (clearHold >= 0.85) return { cleared: true };
          return null;
        }

        if (advanceTimer > 0) {
          advanceTimer -= step;
          if (advanceTimer <= 0) {
            loadRack(rackIdx + 1);
          }
          return null;
        }

        if (phase === 'FOUL') {
          foulTimer -= step;
          if (foulTimer <= 0) {
            loadRack(rackIdx);
          }
          return null;
        }

        if (phase === 'ROLL' && activeShot) {
          activeShot.t += step / activeShot.dur;
          const p = clamp(activeShot.t, 0, 1);

          if (p < activeShot.impactT) {
            const cueProg = p / activeShot.impactT;
            const pos = samplePolyPath(activeShot.cuePath, cueProg);
            cueUSpring.snap(pos.u);
            cueVSpring.snap(pos.v);
          } else {
            if (!activeShot.hitFired) {
              activeShot.hitFired = true;
              if (activeShot.outcome === 'pocket') {
                foley?.playBilliardClack(0.88);
                tableBumpSpring.kick(2.2);
              } else if (activeShot.outcome === 'miss') {
                foley?.playBilliardClack(0.35);
              } else {
                foley?.playGraniteClang();
                tableBumpSpring.kick(9.5);
                foulReason = activeShot.foulMsg;
                foulSpot = activeShot.foulAt;
              }
            }

            const postT = (p - activeShot.impactT) / (1 - activeShot.impactT);
            const endPt = activeShot.cuePath[activeShot.cuePath.length - 1];

            if (activeShot.outcome === 'pocket' && activeShot.targetBall) {
              const tb = activeShot.targetBall;
              tb.pocketing = true;
              tb.u = lerp(tb.baseU, activeShot.pocket.u, Math.pow(postT, 0.78));
              tb.v = lerp(tb.baseV, activeShot.pocket.v, Math.pow(postT, 0.78));
              tb.alpha = postT > 0.75 ? clamp(1 - (postT - 0.75) / 0.25, 0, 1) : 1;
              if (postT >= 0.78 && !activeShot.pocketFired) {
                activeShot.pocketFired = true;
                foley?.playPocketDrop();
                pocketFlashes.push({ id: activeShot.pocket.id, alpha: 1 });
              }
              // Cue ball recoils slightly backward after impact
              cueUSpring.snap(lerp(endPt.u, endPt.u * 0.96 + 0.16, postT * 0.4));
              cueVSpring.snap(lerp(endPt.v, Math.min(CUE_BASE_V, endPt.v + 0.35), postT));
            } else {
              // Rebound slightly back from cushion/bumper/wrong ball
              cueUSpring.snap(endPt.u);
              cueVSpring.snap(lerp(endPt.v, Math.min(CUE_BASE_V, endPt.v + 0.42), postT));
            }
          }

          if (p >= 1) {
            if (activeShot.outcome === 'pocket') {
              finalizeActiveShotIfValid();
              checkRackCompletion();
            } else if (activeShot.outcome === 'miss') {
              activeShot = null;
              phase = 'AIM';
              const nextTarget = balls.find((b) => b.num === nextBallNum);
              cueUSpring.target = nextTarget ? nextTarget.baseU : 4.0;
              cueVSpring.target = CUE_BASE_V;
            } else {
              activeShot = null;
              phase = 'FOUL';
              foulTimer = 0.55;
            }
          }
        } else if (phase === 'AIM') {
          const targetBall = balls.find((b) => !b.pocketed && b.num === nextBallNum);
          if (targetBall) {
            if (targetBall.bankHint) {
              const b = BANK_SEAMS.find((s) => s.label === targetBall.bankHint);
              cueUSpring.target = b ? clamp(b.seam + 0.5 - 0.95, 0.35, 7.65) : targetBall.baseU;
            } else {
              cueUSpring.target = targetBall.baseU;
            }
          }
          cueVSpring.target = CUE_BASE_V;
        }

        return null;
      },

      render(ctx, w, h) {
        const rack = RACKS[rackIdx];
        const m = computeTableMetrics(w, h);
        const shakeX = Math.sin(time * 46) * tableBumpSpring.value;

        paintStageBackdrop(ctx, w, h, {
          spotX: w * 0.5,
          spotY: h * 0.48,
          spotR: Math.max(w, h) * 0.64,
          spotColor: 'rgba(22, 92, 68, 0.22)',
        });

        ctx.save();
        ctx.translate(shakeX, 0);

        // Overhead Billiard Parlor Pool Table Glow
        drawLightPool(ctx, m.cx, m.topY + m.tableH * 0.48, m.baseW * 0.62, PAL.baizeRgb, 0.16);

        // 1. Outer Mahogany Frame & Cushion Lip
        const padU = 0.48;
        const padVTop = 0.44;
        const padVBot = 0.48;
        const oTL = m.toScreen(-padU, -padVTop);
        const oTR = m.toScreen(TABLE_U + padU, -padVTop);
        const oBR = m.toScreen(TABLE_U + padU, TABLE_V + padVBot);
        const oBL = m.toScreen(-padU, TABLE_V + padVBot);

        // Shadow under table
        ctx.save();
        ctx.beginPath();
        ctx.moveTo(oTL.x - 10, oTL.y + 14);
        ctx.lineTo(oTR.x + 10, oTR.y + 14);
        ctx.lineTo(oBR.x + 16, oBR.y + 26);
        ctx.lineTo(oBL.x - 16, oBL.y + 26);
        ctx.closePath();
        ctx.fillStyle = 'rgba(0, 0, 0, 0.58)';
        ctx.fill();
        ctx.restore();

        // Mahogany outer body
        ctx.beginPath();
        ctx.moveTo(oTL.x, oTL.y);
        ctx.lineTo(oTR.x, oTR.y);
        ctx.lineTo(oBR.x, oBR.y);
        ctx.lineTo(oBL.x, oBL.y);
        ctx.closePath();
        const mahGrad = ctx.createLinearGradient(0, oTL.y, 0, oBL.y);
        mahGrad.addColorStop(0, PAL.mahoganyMid);
        mahGrad.addColorStop(0.5, PAL.mahoganyDark);
        mahGrad.addColorStop(1, '#26110E');
        ctx.fillStyle = mahGrad;
        ctx.fill();
        strokeInk(ctx, PAL.brass, 1.8, 0);

        // Inner Mahogany Cushion Bevel
        const iTL = m.toScreen(0, 0);
        const iTR = m.toScreen(TABLE_U, 0);
        const iBR = m.toScreen(TABLE_U, TABLE_V);
        const iBL = m.toScreen(0, TABLE_V);

        // 2. Baize Emerald Velvet Felt Bed
        ctx.beginPath();
        ctx.moveTo(iTL.x, iTL.y);
        ctx.lineTo(iTR.x, iTR.y);
        ctx.lineTo(iBR.x, iBR.y);
        ctx.lineTo(iBL.x, iBL.y);
        ctx.closePath();
        const feltGrad = ctx.createRadialGradient(
          m.cx,
          m.topY + m.tableH * 0.44,
          14,
          m.cx,
          m.topY + m.tableH * 0.48,
          m.baseW * 0.62
        );
        feltGrad.addColorStop(0, PAL.baize);
        feltGrad.addColorStop(0.65, '#197555');
        feltGrad.addColorStop(1, PAL.baizeDeep);
        ctx.fillStyle = feltGrad;
        ctx.fill();
        strokeInk(ctx, '#4BE2AA', 1.2, 0);

        // Subtle lane guide lines & chalk baulk line across the felt
        for (let c = 0; c < 8; c++) {
          const topPt = m.toScreen(c + 0.5, 0.14);
          const botPt = m.toScreen(c + 0.5, TABLE_V - 0.12);
          ctx.beginPath();
          ctx.moveTo(topPt.x, topPt.y);
          ctx.lineTo(botPt.x, botPt.y);
          strokeInk(ctx, 'rgba(244, 239, 228, 0.08)', 1.0, 0);
        }
        const baulkL = m.toScreen(0.05, CUE_BASE_V - 0.22);
        const baulkR = m.toScreen(TABLE_U - 0.05, CUE_BASE_V - 0.22);
        ctx.beginPath();
        ctx.moveTo(baulkL.x, baulkL.y);
        ctx.lineTo(baulkR.x, baulkR.y);
        strokeInk(ctx, 'rgba(244, 239, 228, 0.22)', 1.1, 0);

        // 3. Brass Corner Pocket Castings & 6 Deep Leather Pockets
        const cornerCastings = [oTL, oTR, oBR, oBL];
        for (const cp of cornerCastings) {
          ctx.beginPath();
          ctx.arc(cp.x, cp.y, 10, 0, Math.PI * 2);
          ctx.fillStyle = PAL.brass;
          ctx.fill();
          strokeInk(ctx, PAL.ivory, 0.9, 0);
        }

        const ballRBase = clamp(m.baseW * 0.025, 10, 21);
        for (const pk of POCKETS) {
          const sp = m.toScreen(pk.u, pk.v);
          const pr = ballRBase * 1.38 * sp.scale;
          const flash = pocketFlashes.find((f) => f.id === pk.id);

          // Leather collar
          ctx.beginPath();
          ctx.arc(sp.x, sp.y, pr * 1.24, 0, Math.PI * 2);
          ctx.fillStyle = PAL.mahoganyRim;
          ctx.fill();
          strokeInk(ctx, PAL.brass, 1.5, 0);

          // Deep pocket well
          ctx.beginPath();
          ctx.arc(sp.x, sp.y, pr, 0, Math.PI * 2);
          ctx.fillStyle = '#04060A';
          ctx.fill();

          if (flash) {
            drawLightPool(ctx, sp.x, sp.y, pr * 2.9, PAL.brassRgb, 0.55 * flash.alpha);
            ctx.beginPath();
            ctx.arc(sp.x, sp.y, pr * (1.2 + (1 - flash.alpha) * 0.9), 0, Math.PI * 2);
            strokeInk(ctx, PAL.brassHi, 2.2, 10);
          }
        }

        // 4. 8 Ivory-and-Brass Rail Diamond Sights (I..VIII) & 5 Raised Bank Cushion Sights
        const targetBall = balls.find((b) => !b.pocketed && b.num === nextBallNum);
        const activeLane = targetBall && !targetBall.bankHint ? targetBall.lane : -1;

        for (let c = 0; c < 8; c++) {
          const botSight = m.toScreen(c + 0.5, TABLE_V + 0.24);
          const topSight = m.toScreen(c + 0.5, -0.20);
          const isLit = c === activeLane;

          for (const pt of [botSight, topSight]) {
            const dw = 5.5 * pt.scale;
            const dh = 4.0 * pt.scale;
            ctx.beginPath();
            ctx.moveTo(pt.x, pt.y - dh);
            ctx.lineTo(pt.x + dw, pt.y);
            ctx.lineTo(pt.x, pt.y + dh);
            ctx.lineTo(pt.x - dw, pt.y);
            ctx.closePath();
            ctx.fillStyle = isLit ? PAL.brassHi : PAL.ivory;
            ctx.fill();
            strokeInk(ctx, PAL.brass, isLit ? 1.5 : 0.9, isLit ? 8 : 0);
          }

          // Roman numeral + white-key letter under bottom rail
          ctx.save();
          ctx.font = `600 ${Math.max(9, Math.round(10.5 * botSight.scale))}px "IBM Plex Mono", monospace`;
          ctx.fillStyle = isLit ? PAL.brassHi : 'rgba(244, 239, 228, 0.72)';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(`${LANE_LABELS[c]}`, botSight.x, botSight.y + 15 * botSight.scale);
          ctx.restore();
        }

        // 5 Raised Cushion Bank Sights (C#, D#, F#, G#, A#) along Top Rail
        for (const bank of BANK_SEAMS) {
          const seamU = bank.seam + 0.5;
          const pt = m.toScreen(seamU, -0.02);
          const isBankTarget = targetBall && targetBall.bankHint === bank.label;
          const pulse = isBankTarget ? 1 + Math.sin(time * 5.2) * 0.16 : 1;

          if (isBankTarget) {
            drawLightPool(ctx, pt.x, pt.y, 32 * pulse, PAL.brassRgb, 0.45);
          }

          // Angled dark-ebony & brass cushion deflector diamond
          const wPad = 8.5 * pt.scale * pulse;
          const hPad = 5.5 * pt.scale * pulse;
          ctx.beginPath();
          ctx.moveTo(pt.x - wPad, pt.y - hPad);
          ctx.lineTo(pt.x + wPad, pt.y - hPad);
          ctx.lineTo(pt.x + wPad * 0.78, pt.y + hPad);
          ctx.lineTo(pt.x, pt.y + hPad * 1.45);
          ctx.lineTo(pt.x - wPad * 0.78, pt.y + hPad);
          ctx.closePath();
          ctx.fillStyle = isBankTarget ? PAL.brass : '#1B181C';
          ctx.fill();
          strokeInk(ctx, isBankTarget ? PAL.ivory : PAL.brass, isBankTarget ? 1.7 : 1.1, isBankTarget ? 10 : 0);

          ctx.save();
          ctx.font = `600 ${Math.max(8.5, Math.round(9.5 * pt.scale))}px "IBM Plex Mono", monospace`;
          ctx.fillStyle = isBankTarget ? PAL.brassHi : 'rgba(216, 155, 72, 0.78)';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'bottom';
          ctx.fillText(bank.label, pt.x, pt.y - 10 * pt.scale);
          ctx.restore();
        }

        // 5. Blue Chalk Cube resting on Lower-Right Mahogany Rail Corner
        const chalkPos = m.toScreen(TABLE_U + 0.22, TABLE_V + 0.22);
        const cs = 11 * chalkPos.scale;
        ctx.save();
        ctx.translate(chalkPos.x, chalkPos.y);
        // Top chalk face
        ctx.beginPath();
        ctx.moveTo(0, -cs * 0.9);
        ctx.lineTo(cs, -cs * 0.35);
        ctx.lineTo(0, cs * 0.2);
        ctx.lineTo(-cs, -cs * 0.35);
        ctx.closePath();
        ctx.fillStyle = PAL.chalkBlueHi;
        ctx.fill();
        strokeInk(ctx, PAL.ivory, 0.9, 0);
        // Left face
        ctx.beginPath();
        ctx.moveTo(-cs, -cs * 0.35);
        ctx.lineTo(0, cs * 0.2);
        ctx.lineTo(0, cs * 0.95);
        ctx.lineTo(-cs, cs * 0.4);
        ctx.closePath();
        ctx.fillStyle = PAL.chalkBlue;
        ctx.fill();
        // Right face
        ctx.beginPath();
        ctx.moveTo(0, cs * 0.2);
        ctx.lineTo(cs, -cs * 0.35);
        ctx.lineTo(cs, cs * 0.4);
        ctx.lineTo(0, cs * 0.95);
        ctx.closePath();
        ctx.fillStyle = '#255F9E';
        ctx.fill();
        // Chalk dish circle
        ctx.beginPath();
        ctx.ellipse(0, -cs * 0.35, cs * 0.42, cs * 0.22, 0, 0, Math.PI * 2);
        ctx.fillStyle = '#2A6DB8';
        ctx.fill();
        ctx.restore();

        // 6. Bank Cushion Aim Chevrons (when a snookered ball is active) & Live Aim Preview
        if (phase === 'AIM' && targetBall) {
          if (targetBall.bankHint) {
            const b = BANK_SEAMS.find((s) => s.label === targetBall.bankHint);
            if (b) {
              const seamU = b.seam + 0.5;
              const p0 = m.toScreen(clamp(seamU - 0.95, 0.25, 7.75), CUE_BASE_V);
              const p1 = m.toScreen(seamU, TOP_CUSHION_V);
              const p2 = m.toScreen(targetBall.baseU, targetBall.baseV);

              ctx.save();
              ctx.beginPath();
              ctx.moveTo(p0.x, p0.y);
              ctx.lineTo(p1.x, p1.y);
              ctx.lineTo(p2.x, p2.y);
              ctx.setLineDash([6, 6]);
              ctx.lineDashOffset = -time * 26;
              strokeInk(ctx, `rgba(${PAL.brassRgb}, 0.72)`, 1.7, 6);
              ctx.restore();

              // Crisp bounce chevron at top cushion apex
              ctx.beginPath();
              ctx.arc(p1.x, p1.y + 4, 5, 0, Math.PI * 2);
              strokeInk(ctx, PAL.brassHi, 1.6, 6);
            }
          } else {
            const p0 = m.toScreen(cueUSpring.value, cueVSpring.value);
            const p1 = m.toScreen(targetBall.baseU, targetBall.baseV);
            ctx.save();
            ctx.beginPath();
            ctx.moveTo(p0.x, p0.y);
            ctx.lineTo(p1.x, p1.y);
            ctx.setLineDash([5, 6]);
            ctx.lineDashOffset = -time * 22;
            strokeInk(ctx, 'rgba(244, 239, 228, 0.34)', 1.3, 0);
            ctx.restore();
          }
        } else if (shotTrace && shotTraceAlpha > 0.02) {
          ctx.save();
          ctx.beginPath();
          const s0 = m.toScreen(shotTrace[0].u, shotTrace[0].v);
          ctx.moveTo(s0.x, s0.y);
          for (let i = 1; i < shotTrace.length; i++) {
            const si = m.toScreen(shotTrace[i].u, shotTrace[i].v);
            ctx.lineTo(si.x, si.y);
          }
          ctx.setLineDash([5, 5]);
          strokeInk(ctx, `rgba(${PAL.ivoryRgb}, ${0.55 * shotTraceAlpha})`, 1.6, 0);
          ctx.restore();
        }

        // 7. Brass Blocker Bumpers
        for (const bl of blockers) {
          const sp = m.toScreen(bl.u, bl.v);
          const bw = ballRBase * 1.45 * sp.scale;
          const bh = ballRBase * 0.68 * sp.scale;

          ctx.beginPath();
          ctx.roundRect(sp.x - bw, sp.y - bh, bw * 2, bh * 2, 5);
          const bg = ctx.createLinearGradient(0, sp.y - bh, 0, sp.y + bh);
          bg.addColorStop(0, PAL.brassHi);
          bg.addColorStop(0.55, PAL.brass);
          bg.addColorStop(1, '#7A511D');
          ctx.fillStyle = bg;
          ctx.fill();
          strokeInk(ctx, PAL.mahoganyDark, 1.5, 0);

          // Brass mounting rivets
          for (const rx of [-bw * 0.62, bw * 0.62]) {
            ctx.beginPath();
            ctx.arc(sp.x + rx, sp.y, 2.3 * sp.scale, 0, Math.PI * 2);
            ctx.fillStyle = PAL.mahoganyDark;
            ctx.fill();
          }
        }

        // 8. Authentic Object Pool Balls (1..7)
        for (const b of balls) {
          if (b.pocketed || b.alpha <= 0.01) continue;
          const sp = m.toScreen(b.u, b.v);
          const r = ballRBase * sp.scale;
          const st = BALL_STYLES[b.num] || BALL_STYLES[1];
          const isTarget = b.num === nextBallNum;

          ctx.save();
          ctx.globalAlpha = b.alpha;

          // Target spotlight halo
          if (isTarget && phase !== 'FOUL') {
            const pulse = 1 + Math.sin(time * 5.0) * 0.14;
            drawLightPool(ctx, sp.x, sp.y, r * 2.8 * pulse, PAL.ivoryRgb, 0.28);
            ctx.beginPath();
            ctx.arc(sp.x, sp.y, r * (1.36 + Math.sin(time * 5.0) * 0.08), 0, Math.PI * 2);
            strokeInk(ctx, PAL.ivory, 1.5, 8);
          }

          // Felt contact shadow
          ctx.beginPath();
          ctx.ellipse(sp.x + r * 0.18, sp.y + r * 0.28, r * 0.96, r * 0.66, 0, 0, Math.PI * 2);
          ctx.fillStyle = 'rgba(4, 12, 9, 0.56)';
          ctx.fill();

          // Ball sphere body
          ctx.beginPath();
          ctx.arc(sp.x, sp.y, r, 0, Math.PI * 2);
          ctx.fillStyle = st.stripe ? PAL.ivory : st.color;
          ctx.fill();

          // 9-ball style center band if striped
          if (st.stripe) {
            ctx.save();
            ctx.clip();
            ctx.beginPath();
            ctx.roundRect(sp.x - r, sp.y - r * 0.48, r * 2, r * 0.96, 2);
            ctx.fillStyle = st.color;
            ctx.fill();
            ctx.restore();
            ctx.beginPath();
            ctx.arc(sp.x, sp.y, r, 0, Math.PI * 2);
          }

          // Spherical gloss shading
          const shGrad = ctx.createRadialGradient(
            sp.x - r * 0.34,
            sp.y - r * 0.34,
            r * 0.08,
            sp.x,
            sp.y,
            r
          );
          shGrad.addColorStop(0, 'rgba(255, 255, 255, 0.38)');
          shGrad.addColorStop(0.45, 'rgba(255, 255, 255, 0)');
          shGrad.addColorStop(1, 'rgba(0, 0, 0, 0.42)');
          ctx.fillStyle = shGrad;
          ctx.fill();
          strokeInk(ctx, b.num === 8 ? PAL.ivory : 'rgba(10, 14, 18, 0.72)', 1.2, 0);

          // Centered ivory number disc
          const numR = r * 0.46;
          ctx.beginPath();
          ctx.arc(sp.x, sp.y, numR, 0, Math.PI * 2);
          ctx.fillStyle = PAL.ivory;
          ctx.fill();

          ctx.font = `700 ${Math.max(8, Math.round(r * 0.72))}px "IBM Plex Mono", monospace`;
          ctx.fillStyle = '#11161E';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(String(b.num), sp.x, sp.y + 0.5);

          ctx.restore();
        }

        // 9. Ivory Cue Ball & Animated Wooden Cue Stick
        const cuePt = m.toScreen(cueUSpring.value, cueVSpring.value);
        const cueR = ballRBase * 0.98 * cuePt.scale;

        // Cue ball shadow
        ctx.beginPath();
        ctx.ellipse(cuePt.x + cueR * 0.16, cuePt.y + cueR * 0.28, cueR * 0.95, cueR * 0.64, 0, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(4, 12, 9, 0.56)';
        ctx.fill();

        // Cue ball body
        ctx.beginPath();
        ctx.arc(cuePt.x, cuePt.y, cueR, 0, Math.PI * 2);
        const cueGrad = ctx.createRadialGradient(
          cuePt.x - cueR * 0.32,
          cuePt.y - cueR * 0.32,
          cueR * 0.08,
          cuePt.x,
          cuePt.y,
          cueR
        );
        cueGrad.addColorStop(0, '#FFFFFF');
        cueGrad.addColorStop(0.6, PAL.ivory);
        cueGrad.addColorStop(1, '#BEB49E');
        ctx.fillStyle = cueGrad;
        ctx.fill();
        strokeInk(ctx, 'rgba(244, 239, 228, 0.65)', 1.0, 0);

        // Animated Wooden Cue Stick behind Cue Ball (visible in AIM and brief strike follow-through)
        if (phase === 'AIM' || (phase === 'ROLL' && activeShot && activeShot.t < 0.28)) {
          let aimScreen = m.toScreen(cueUSpring.value, 0.2);
          if (targetBall && targetBall.bankHint) {
            const b = BANK_SEAMS.find((s) => s.label === targetBall.bankHint);
            if (b) aimScreen = m.toScreen(b.seam + 0.5, TOP_CUSHION_V);
          }
          const dirX = aimScreen.x - cuePt.x;
          const dirY = aimScreen.y - cuePt.y;
          const len = Math.max(1, Math.hypot(dirX, dirY));
          const ux = dirX / len;
          const uy = dirY / len;
          const nx = -uy;
          const ny = ux;

          const pullback = 12 - cueStickPullSpring.value * 20;
          const stickLen = clamp(h * 0.17, 78, 124);
          const tipX = cuePt.x - ux * (cueR + pullback);
          const tipY = cuePt.y - uy * (cueR + pullback);
          const buttX = tipX - ux * stickLen;
          const buttY = tipY - uy * stickLen;

          // Cue tip (blue chalked leather + ivory ferrule)
          ctx.beginPath();
          ctx.moveTo(tipX + nx * 2.2, tipY + ny * 2.2);
          ctx.lineTo(tipX - ux * 8 + nx * 2.4, tipY - uy * 8 + ny * 2.4);
          ctx.lineTo(tipX - ux * 8 - nx * 2.4, tipY - uy * 8 - ny * 2.4);
          ctx.lineTo(tipX - nx * 2.2, tipY - ny * 2.2);
          ctx.closePath();
          ctx.fillStyle = PAL.ivory;
          ctx.fill();

          // Maple & mahogany tapered cue shaft
          ctx.beginPath();
          ctx.moveTo(tipX - ux * 8 + nx * 2.4, tipY - uy * 8 + ny * 2.4);
          ctx.lineTo(buttX + nx * 5.2, buttY + ny * 5.2);
          ctx.lineTo(buttX - nx * 5.2, buttY - ny * 5.2);
          ctx.lineTo(tipX - ux * 8 - nx * 2.4, tipY - uy * 8 - ny * 2.4);
          ctx.closePath();
          const stickGrad = ctx.createLinearGradient(tipX, tipY, buttX, buttY);
          stickGrad.addColorStop(0, '#E9D3B0');
          stickGrad.addColorStop(0.55, '#B57B48');
          stickGrad.addColorStop(0.60, '#2B1510');
          stickGrad.addColorStop(1, '#1A0C09');
          ctx.fillStyle = stickGrad;
          ctx.fill();
          strokeInk(ctx, PAL.brass, 1.0, 0);
        }

        // 10. Foul Impact Flash & Message
        if (phase === 'FOUL' && foulSpot) {
          const fp = m.toScreen(foulSpot.u, foulSpot.v);
          const fAlpha = clamp(foulTimer / 0.55, 0, 1);
          drawLightPool(ctx, fp.x, fp.y, 44 * fAlpha, PAL.foulRgb, 0.52 * fAlpha);
          ctx.beginPath();
          ctx.arc(fp.x, fp.y, 18 * (1.2 - fAlpha * 0.4), 0, Math.PI * 2);
          strokeInk(ctx, PAL.foulRed, 2.2, 10);

          if (foulReason) {
            ctx.save();
            ctx.font = '600 11px "IBM Plex Mono", monospace';
            ctx.fillStyle = PAL.foulRed;
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText(foulReason, w * 0.5, 58);
            ctx.restore();
          }
        }

        ctx.restore();

        // 11. Top-Left Header, Top-Right Stage Diamonds, Bottom Caption
        const remaining = balls.filter((b) => !b.pocketed).length;
        const headerStatus =
          remaining > 0
            ? `Rack ${rackIdx + 1} of ${RACKS.length} · ${rack.name} · Next: #${nextBallNum}`
            : `Rack ${rackIdx + 1} of ${RACKS.length} · Table cleared`;

        drawStageHeader(ctx, 28, 32, headerStatus, PAL.brassHi);
        drawStageDiamonds(ctx, w - 44, 32, RACKS.length, rackIdx, PAL.brassHi);

        const captionText =
          phase === 'FOUL'
            ? 'Foul! Rack resetting to try the run again.'
            : remaining === 0
            ? rackIdx + 1 < RACKS.length
              ? 'Rack cleared! Racking next table.'
              : 'All racks cleared in order.'
            : rack.caption;

        drawStageCaption(ctx, w, h, captionText, {
          color: INK.chalkSoft,
          accent: 'rgba(216, 155, 72, 0.36)',
        });
      },

      getPianoSpec(frame) {
        const anchor = frame?.octaveAnchorC ?? 60;
        const whiteOffs = [0, 2, 4, 5, 7, 9, 11, 12];
        const keyLabels = {};
        const highlights = [];
        whiteOffs.forEach((off, i) => {
          keyLabels[anchor + off] = String(i + 1);
        });
        const targetBall = balls.find((b) => !b.pocketed && b.num === nextBallNum);
        if (targetBall) {
          if (targetBall.bankPc !== null && targetBall.bankPc !== undefined) {
            const bankNote = anchor + targetBall.bankPc;
            highlights.push({ note: bankNote, color: PAL.brassHi, dot: true });
            keyLabels[bankNote] = '◆';
          } else {
            highlights.push({ note: anchor + whiteOffs[targetBall.lane], color: PAL.baizeBright, dot: false });
          }
        }
        return {
          range: [48, 72],
          keyLabels,
          highlights,
          leftNote: targetBall ? `NEXT: #${targetBall.num}` : 'CLEARED',
        };
      },

      destroy() {},
    };
  },
};
