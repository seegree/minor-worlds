// worlds/ch12_045_canalLocks.js · #045 CANAL LOCKS (Chapter 12 · Slot 1)
// Nocturne Instrument Cinema v2: Moonlit Bruges Brick Canal & Brass Sluice-Gates.
// Palette: Canal Turquoise (#42D9E8) · Brick Terracotta (#E07052) · Lantern Gold (#F7CC5E) on #05070C.
// Mechanics (TWO_HAND_SPLIT · Untimed):
//   - Left Hand held (>= 1 note): Closes the brass sluice and floods floodable chambers to HIGH (1).
//     Releasing Left Hand drains floodable chambers smoothly back to LOW (0).
//   - Right Hand noteOn: Chugs the tugboat forward 1 chamber if the next chamber's water matches
//     the tugboat's current chamber elevation; otherwise bumps the timber gate with a clear hint.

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

const PAL = {
  canal: '#42D9E8',
  canalRgb: '66, 217, 232',
  brick: '#E07052',
  brickRgb: '224, 112, 82',
  gold: '#F7CC5E',
  goldRgb: '247, 204, 94',
  stoneDeep: '#0B1019',
  stoneMid: '#151E2E',
  stoneRim: '#32435E',
  timber: '#8A5A3C',
  timberDark: '#3A2317',
  capRed: '#E84D4D',
  coatNavy: '#1C2E4A',
  emerald: '#34E89E',
  emeraldRgb: '52, 232, 158',
};

const CANALS = [
  {
    name: 'Single Lock',
    chambers: [
      { kind: 'fixed', baseElev: 0, label: 'Basin' },
      { kind: 'floodable', baseElev: 0, label: 'Lock 1' },
      { kind: 'fixed', baseElev: 1, label: 'Harbor' },
    ],
    caption: 'Tap any Right Hand key to enter Lock 1, then hold Left Hand to flood up to the harbor.',
  },
  {
    name: 'Step Lock Up-Down',
    chambers: [
      { kind: 'fixed', baseElev: 0, label: 'Basin' },
      { kind: 'floodable', baseElev: 0, label: 'Lock 1' },
      { kind: 'fixed', baseElev: 1, label: 'Terrace' },
      { kind: 'floodable', baseElev: 0, label: 'Lock 2' },
      { kind: 'fixed', baseElev: 0, label: 'Dock' },
    ],
    caption: 'Hold Left Hand to flood up onto the high terrace, enter Lock 2 high, then release Left Hand to drain.',
  },
  {
    name: 'Grand Aqueduct',
    chambers: [
      { kind: 'fixed', baseElev: 0, label: 'West Quay' },
      { kind: 'floodable', baseElev: 0, label: 'Lock A' },
      { kind: 'fixed', baseElev: 1, label: 'Aqueduct' },
      { kind: 'floodable', baseElev: 0, label: 'Lock B' },
      { kind: 'fixed', baseElev: 0, label: 'Basin' },
      { kind: 'floodable', baseElev: 0, label: 'Lock C' },
      { kind: 'fixed', baseElev: 1, label: 'East Dock' },
    ],
    caption: 'Alternate flooding and draining with your Left Hand while stepping forward with your Right Hand.',
  },
];

function isLeftHandNote(evt) {
  if (!evt) return false;
  if (evt.handZone === 'L') return true;
  if (evt.handZone === 'R') return false;
  if (typeof evt.normX === 'number') return evt.normX < 0.48;
  return typeof evt.note === 'number' && evt.note < 60;
}

function drawSteppedGableHouse(ctx, cx, baseY, width, height, steps, seedVal, litWindow) {
  const hw = width * 0.5;
  const eaveY = baseY - height * 0.62;
  const peakY = baseY - height;
  const stepH = (eaveY - peakY) / steps;
  const stepW = hw / steps;

  ctx.beginPath();
  ctx.moveTo(cx - hw, baseY);
  ctx.lineTo(cx - hw, eaveY);
  for (let s = 0; s < steps; s++) {
    const x0 = cx - hw + s * stepW;
    const y0 = eaveY - s * stepH;
    ctx.lineTo(x0, y0 - stepH);
    ctx.lineTo(x0 + stepW, y0 - stepH);
  }
  ctx.lineTo(cx + hw, peakY);
  for (let s = steps - 1; s >= 0; s--) {
    const xRight = cx + hw - s * stepW;
    const y0 = eaveY - s * stepH;
    ctx.lineTo(xRight - stepW, y0 - stepH);
    ctx.lineTo(xRight, y0 - stepH);
  }
  ctx.lineTo(cx + hw, eaveY);
  ctx.lineTo(cx + hw, baseY);
  ctx.closePath();

  const grad = ctx.createLinearGradient(cx, peakY, cx, baseY);
  grad.addColorStop(0, 'rgba(34, 24, 30, 0.86)');
  grad.addColorStop(1, 'rgba(12, 16, 26, 0.94)');
  ctx.fillStyle = grad;
  ctx.fill();
  strokeInk(ctx, 'rgba(224, 112, 82, 0.34)', 1.2, 0);

  // Arched mullioned windows
  const rows = 2;
  for (let r = 0; r < rows; r++) {
    const wy = eaveY + 12 + r * (height * 0.22);
    if (wy + 14 > baseY) continue;
    const cols = width > 56 ? 2 : 1;
    for (let c = 0; c < cols; c++) {
      const wx = cols === 1 ? cx : cx + (c === 0 ? -hw * 0.38 : hw * 0.38);
      const isLit = litWindow && seeded(seedVal + r * 7 + c * 13) > 0.32;
      if (isLit) {
        drawLightPool(ctx, wx, wy, 20, PAL.goldRgb, 0.12);
      }
      ctx.beginPath();
      ctx.roundRect(wx - 4.5, wy - 7, 9, 13, [4, 4, 1, 1]);
      ctx.fillStyle = isLit ? 'rgba(247, 204, 94, 0.62)' : 'rgba(18, 25, 38, 0.9)';
      ctx.fill();
      strokeInk(ctx, isLit ? PAL.gold : 'rgba(92, 102, 125, 0.35)', 0.9, 0);
    }
  }
}

export const canalLocksWorld = {
  id: '045_canal_locks',
  number: 45,
  chapter: 12,
  slotInChapter: 1,
  title: 'CANAL LOCKS',
  subtitle: 'Bruges Midnight Sluice',
  normalizationMode: 'TWO_HAND_SPLIT',
  pacing: 'untimed',

  create() {
    let foley = null;
    let stageIdx = 0;
    let boatChamber = 0;
    let sluiceClosed = false;
    let prevSluiceClosed = false;
    let internalLeftHeld = new Set();

    let waterSprings = [];
    let gateOpenSprings = [];
    let smokeRings = [];
    let wakeRipples = [];

    let advanceTimer = 0;
    let clearHold = 0;
    let bumpTimer = 0;
    let warningText = '';
    let time = 0;
    let idlePuffTimer = 0.7;

    const boatXSpring = new SmoothSpring(0, 145, 19);
    const boatElevSpring = new SmoothSpring(0, 120, 17);
    const boatBobSpring = new SmoothSpring(0, 210, 14);
    const boatPitchSpring = new SmoothSpring(0, 160, 15);
    const boatBumpSpring = new SmoothSpring(0, 260, 16);
    const captainArmSpring = new SmoothSpring(0.2, 180, 14);
    const sluiceWheelSpring = new SmoothSpring(0, 135, 16);

    function getTargetElev(chambers, idx, closed) {
      const ch = chambers[idx];
      if (!ch) return 0;
      return ch.kind === 'floodable' ? (closed ? 1 : 0) : ch.baseElev;
    }

    function spawnSmokeRing(count = 1) {
      for (let i = 0; i < count; i++) {
        smokeRings.push({
          age: -i * 0.08,
          life: 1.55 + i * 0.15,
          driftX: -8 - i * 5,
          riseSpeed: 28 + i * 5,
          startR: 3.5 + i * 1.2,
          endR: 15 + i * 3,
        });
      }
    }

    function spawnWakeRipple(chamberIdx, color = PAL.canalRgb) {
      wakeRipples.push({
        chamberIdx,
        age: 0,
        life: 0.9,
        color,
      });
    }

    function syncWaterTargets(chambers, closed, playAudio = false) {
      for (let i = 0; i < chambers.length; i++) {
        const target = getTargetElev(chambers, i, closed);
        if (waterSprings[i]) waterSprings[i].target = target;
      }
      boatElevSpring.target = getTargetElev(chambers, boatChamber, closed);
      sluiceWheelSpring.target = closed ? 1 : 0;

      for (let i = 0; i < chambers.length - 1; i++) {
        const match = getTargetElev(chambers, i, closed) === getTargetElev(chambers, i + 1, closed);
        if (gateOpenSprings[i]) gateOpenSprings[i].target = match ? 1 : 0;
      }

      if (playAudio) {
        foley?.playSluiceGate(closed);
        for (let i = 0; i < chambers.length; i++) {
          if (chambers[i].kind === 'floodable') {
            spawnWakeRipple(i, closed ? PAL.canalRgb : PAL.goldRgb);
          }
        }
        if (chambers[boatChamber]?.kind === 'floodable') {
          boatBobSpring.kick(closed ? -2.4 : 2.2);
          spawnSmokeRing(1);
        }
      }
    }

    function loadStage(idx, currentFrame = null) {
      stageIdx = idx;
      const canal = CANALS[idx];
      boatChamber = 0;
      const heldNow =
        currentFrame && Array.isArray(currentFrame.leftHeldNotes)
          ? currentFrame.leftHeldNotes.length >= 1
          : internalLeftHeld.size >= 1;
      sluiceClosed = heldNow;
      prevSluiceClosed = heldNow;

      waterSprings = canal.chambers.map(
        (ch) => new SmoothSpring(ch.kind === 'floodable' ? (heldNow ? 1 : 0) : ch.baseElev, 95, 16)
      );
      gateOpenSprings = [];
      for (let i = 0; i < canal.chambers.length - 1; i++) {
        const open =
          getTargetElev(canal.chambers, i, heldNow) === getTargetElev(canal.chambers, i + 1, heldNow);
        gateOpenSprings.push(new SmoothSpring(open ? 1 : 0, 160, 18));
      }

      boatXSpring.snap(0);
      boatElevSpring.snap(getTargetElev(canal.chambers, 0, heldNow));
      boatBobSpring.snap(0);
      boatPitchSpring.snap(0);
      boatBumpSpring.snap(0);
      captainArmSpring.snap(0.2);
      sluiceWheelSpring.snap(heldNow ? 1 : 0);

      smokeRings = [];
      wakeRipples = [];
      advanceTimer = 0;
      bumpTimer = 0;
      warningText = '';
      idlePuffTimer = 0.6;
    }

    function readLeftHeld(frame) {
      if (frame && Array.isArray(frame.leftHeldNotes)) {
        return frame.leftHeldNotes.length >= 1;
      }
      return internalLeftHeld.size >= 1;
    }

    function buildBumpHint(canal, currIdx, nextIdx, currElev, nextElev) {
      const curr = canal.chambers[currIdx];
      const next = canal.chambers[nextIdx];
      if (curr.kind === 'floodable') {
        return currElev < nextElev
          ? 'Hold Left Hand to flood this lock up to high water.'
          : 'Release Left Hand to drain this lock down to low water.';
      }
      if (next.kind === 'floodable') {
        return currElev > nextElev
          ? 'Hold Left Hand so the next lock rises to match.'
          : 'Release Left Hand so the next lock drains to match.';
      }
      return 'Match the water elevation before crossing the gate.';
    }

    function drawTugboat(ctx, x, waterY, scale, pitchRad, armAngle, timeSec) {
      ctx.save();
      ctx.translate(x, waterY);
      ctx.rotate(pitchRad);
      ctx.scale(scale, scale);

      // Soft reflection halo beneath hull
      drawLightPool(ctx, 0, 4, 62, PAL.goldRgb, 0.14);

      // Brass smokestack
      ctx.beginPath();
      ctx.moveTo(-14, -18);
      ctx.lineTo(-11, -46);
      ctx.lineTo(-3, -46);
      ctx.lineTo(-1, -18);
      ctx.closePath();
      ctx.fillStyle = '#1E2534';
      ctx.fill();
      strokeInk(ctx, PAL.gold, 1.3, 0);

      // Smokestack collar band
      ctx.beginPath();
      ctx.moveTo(-11.5, -40);
      ctx.lineTo(-2.5, -40);
      strokeInk(ctx, PAL.brick, 2.6, 0);

      // Wheelhouse cabin
      ctx.beginPath();
      ctx.moveTo(-20, -14);
      ctx.lineTo(-18, -32);
      ctx.quadraticCurveTo(-10, -35, 2, -32);
      ctx.lineTo(4, -14);
      ctx.closePath();
      ctx.fillStyle = PAL.stoneMid;
      ctx.fill();
      strokeInk(ctx, INK.chalkSoft, 1.4, 0);

      // Glowing wheelhouse window
      drawLightPool(ctx, -7, -23, 18, PAL.goldRgb, 0.2);
      ctx.beginPath();
      ctx.roundRect(-14, -28, 13, 8, 2);
      ctx.fillStyle = 'rgba(247, 204, 94, 0.78)';
      ctx.fill();
      strokeInk(ctx, PAL.gold, 1.0, 0);

      // Cheerful Red-Capped Tugboat Captain standing on foredeck
      const capX = 14;
      const capY = -15;
      const waveY = Math.sin(timeSec * 3.6) * 0.8;

      // Navy peacoat torso
      ctx.beginPath();
      ctx.moveTo(capX - 5, capY);
      ctx.quadraticCurveTo(capX - 6, capY - 12, capX, capY - 14);
      ctx.quadraticCurveTo(capX + 6, capY - 12, capX + 5, capY);
      ctx.closePath();
      ctx.fillStyle = PAL.coatNavy;
      ctx.fill();
      strokeInk(ctx, INK.chalkSoft, 1.2, 0);

      // Captain articulated waving/steering arm
      ctx.save();
      ctx.translate(capX + 3, capY - 10);
      ctx.rotate(-0.55 - armAngle);
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.quadraticCurveTo(4, -5, 8, -9);
      strokeInk(ctx, PAL.coatNavy, 3.4, 0);
      strokeInk(ctx, INK.chalkSoft, 1.1, 0);
      ctx.beginPath();
      ctx.arc(8.5, -9.5, 2.2, 0, Math.PI * 2);
      ctx.fillStyle = '#F3C7A4';
      ctx.fill();
      ctx.restore();

      // Captain head & rosy beard
      ctx.beginPath();
      ctx.arc(capX, capY - 18 + waveY, 4.6, 0, Math.PI * 2);
      ctx.fillStyle = '#F3C7A4';
      ctx.fill();
      strokeInk(ctx, INK.chalkSoft, 1.0, 0);

      // White beard / mustache tuft
      ctx.beginPath();
      ctx.arc(capX + 1.5, capY - 16.3 + waveY, 3.1, 0.1, Math.PI - 0.1);
      ctx.fillStyle = INK.chalk;
      ctx.fill();

      // Cheerful red knit cap & pom-pom
      ctx.beginPath();
      ctx.arc(capX - 0.5, capY - 20.5 + waveY, 4.7, Math.PI, 0);
      ctx.closePath();
      ctx.fillStyle = PAL.capRed;
      ctx.fill();
      strokeInk(ctx, '#FFD3C8', 1.0, 0);
      ctx.beginPath();
      ctx.arc(capX - 1.5, capY - 25.5 + waveY, 1.9, 0, Math.PI * 2);
      ctx.fillStyle = INK.chalk;
      ctx.fill();

      // Brass deck railing
      ctx.beginPath();
      ctx.moveTo(-26, -13);
      ctx.lineTo(28, -13);
      for (let rx = -22; rx <= 26; rx += 12) {
        ctx.moveTo(rx, -13);
        ctx.lineTo(rx, -8);
      }
      strokeInk(ctx, PAL.gold, 1.2, 0);

      // Curved harbor tug hull (terracotta shear strake & deep timber hull)
      ctx.beginPath();
      ctx.moveTo(-32, -8);
      ctx.quadraticCurveTo(-8, -6, 36, -11);
      ctx.quadraticCurveTo(38, 1, 24, 7);
      ctx.lineTo(-24, 7);
      ctx.quadraticCurveTo(-34, 3, -32, -8);
      ctx.closePath();
      const hullGrad = ctx.createLinearGradient(0, -10, 0, 8);
      hullGrad.addColorStop(0, '#2C3B55');
      hullGrad.addColorStop(0.45, '#192233');
      hullGrad.addColorStop(1, '#0F1521');
      ctx.fillStyle = hullGrad;
      ctx.fill();
      strokeInk(ctx, PAL.brick, 1.8, 4);

      // Bow fender & brass portholes
      ctx.beginPath();
      ctx.moveTo(-31, -4);
      ctx.quadraticCurveTo(0, -2, 34, -6);
      strokeInk(ctx, PAL.gold, 1.3, 0);

      for (const px of [-14, -4, 6]) {
        ctx.beginPath();
        ctx.arc(px, 0, 2.3, 0, Math.PI * 2);
        ctx.fillStyle = PAL.gold;
        ctx.fill();
      }

      // Bow foam curl
      ctx.beginPath();
      ctx.moveTo(29, 4);
      ctx.quadraticCurveTo(38, 1, 41, 6);
      strokeInk(ctx, PAL.canal, 1.5, 4);

      ctx.restore();
    }

    return {
      init(env) {
        foley = env?.foley || null;
        clearHold = 0;
        time = 0;
        internalLeftHeld.clear();
        loadStage(0, null);
      },

      getPianoSpec() {
        return {
          range: [48, 72],
          splitNote: 60,
          rightNote: 'L: HOLD FLOOD · R: SAIL',
        };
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

        // Sync sluice immediately on any Left Hand change
        const canal = CANALS[stageIdx];
        const nextClosed = readLeftHeld(frame);
        if (nextClosed !== sluiceClosed && clearHold === 0 && advanceTimer === 0) {
          sluiceClosed = nextClosed;
          prevSluiceClosed = nextClosed;
          syncWaterTargets(canal.chambers, sluiceClosed, true);
        }

        if (evt.type !== 'noteOn' || advanceTimer > 0 || clearHold > 0) return;
        if (isLeftHandNote(evt)) return;

        // Right Hand chugs tugboat forward 1 chamber
        if (boatChamber >= canal.chambers.length - 1) return;

        const nextIdx = boatChamber + 1;
        const currElev = getTargetElev(canal.chambers, boatChamber, sluiceClosed);
        const nextElev = getTargetElev(canal.chambers, nextIdx, sluiceClosed);

        if (currElev === nextElev) {
          boatChamber = nextIdx;
          boatXSpring.target = boatChamber;
          boatBobSpring.kick(-3.8);
          boatPitchSpring.kick(-1.5);
          captainArmSpring.kick(2.6);
          bumpTimer = 0;
          warningText = '';

          spawnSmokeRing(2);
          spawnWakeRipple(boatChamber, PAL.canalRgb);
          foley?.playOarSplash();

          if (boatChamber === canal.chambers.length - 1) {
            foley?.playFossilPickup();
            spawnSmokeRing(3);
            if (stageIdx + 1 < CANALS.length) {
              advanceTimer = 0.72;
            } else {
              foley?.playWorldStinger('blueprint');
              clearHold = 0.01;
            }
          }
        } else {
          boatBumpSpring.kick(5.6);
          boatPitchSpring.kick(1.9);
          captainArmSpring.kick(-1.4);
          bumpTimer = 1.05;
          warningText = buildBumpHint(canal, boatChamber, nextIdx, currElev, nextElev);
          spawnWakeRipple(boatChamber, PAL.brickRgb);
          foley?.playGraniteClang();
        }
      },

      update(dt, frame) {
        const step = Math.min(dt, 0.05);
        time += step;

        const canal = CANALS[stageIdx];

        // Keep sluice synced with frame.leftHeldNotes even if held across stage transitions
        const leftNow = readLeftHeld(frame);
        if (leftNow !== sluiceClosed && clearHold === 0 && advanceTimer === 0) {
          sluiceClosed = leftNow;
          prevSluiceClosed = leftNow;
          syncWaterTargets(canal.chambers, sluiceClosed, true);
        }

        boatXSpring.update(step);
        boatElevSpring.update(step);
        boatBobSpring.update(step);
        boatPitchSpring.update(step);
        boatBumpSpring.update(step);
        captainArmSpring.update(step);
        sluiceWheelSpring.update(step);

        for (let i = 0; i < waterSprings.length; i++) waterSprings[i].update(step);
        for (let i = 0; i < gateOpenSprings.length; i++) gateOpenSprings[i].update(step);

        // Periodic gentle tugboat smoke ring
        idlePuffTimer -= step;
        if (idlePuffTimer <= 0) {
          idlePuffTimer = sluiceClosed ? 0.95 : 1.35;
          spawnSmokeRing(1);
        }

        for (let i = smokeRings.length - 1; i >= 0; i--) {
          smokeRings[i].age += step;
          if (smokeRings[i].age >= smokeRings[i].life) smokeRings.splice(i, 1);
        }

        for (let i = wakeRipples.length - 1; i >= 0; i--) {
          wakeRipples[i].age += step;
          if (wakeRipples[i].age >= wakeRipples[i].life) wakeRipples.splice(i, 1);
        }

        if (bumpTimer > 0) bumpTimer = Math.max(0, bumpTimer - step);

        if (clearHold > 0) {
          clearHold += step;
          if (clearHold >= 0.85) return { cleared: true };
          return null;
        }

        if (advanceTimer > 0) {
          advanceTimer -= step;
          if (advanceTimer <= 0) {
            loadStage(stageIdx + 1, frame);
          }
        }

        return null;
      },

      render(ctx, w, h) {
        const canal = CANALS[stageIdx];
        const count = canal.chambers.length;

        paintStageBackdrop(ctx, w, h, {
          spotX: w * 0.52,
          spotY: h * 0.44,
          spotR: Math.max(w, h) * 0.66,
          spotColor: 'rgba(66, 217, 232, 0.14)',
        });

        ctx.save();

        // 1. Crescent Moon & Bruges Stepped-Gable Waterfront Skyline
        const moonX = w * 0.14;
        const moonY = h * 0.18;
        const moonR = clamp(Math.min(w, h) * 0.04, 16, 28);
        drawLightPool(ctx, moonX, moonY, moonR * 4.5, PAL.canalRgb, 0.16);
        ctx.save();
        ctx.beginPath();
        ctx.arc(moonX, moonY, moonR, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(226, 248, 252, 0.88)';
        ctx.fill();
        ctx.beginPath();
        ctx.arc(moonX + moonR * 0.36, moonY - moonR * 0.18, moonR * 0.84, 0, Math.PI * 2);
        ctx.fillStyle = INK.void;
        ctx.fill();
        ctx.restore();

        // Canal wall horizon & distant arched bridge
        const wallTopY = h * 0.45;
        const quayLeft = w * 0.07;
        const quayRight = w * 0.93;

        // Distant houses along quay
        const houseCount = 9;
        for (let i = 0; i < houseCount; i++) {
          const t = (i + 0.5) / houseCount;
          const hx = lerp(quayLeft + 40, quayRight - 40, t);
          const hw = clamp((quayRight - quayLeft) / houseCount * 0.82, 34, 72);
          const hh = hw * (1.25 + seeded(stageIdx * 31 + i * 7) * 0.65);
          const steps = 3 + Math.floor(seeded(i * 11 + stageIdx) * 3);
          drawSteppedGableHouse(ctx, hx, wallTopY, hw, hh, steps, i + stageIdx * 19, true);
        }

        // 2. Chamber Layout Geometry
        const padX = Math.max(46, w * 0.08);
        const totalSpan = w - padX * 2;
        const gateGap = clamp(totalSpan * 0.022, 8, 16);
        const chamberW = (totalSpan - gateGap * (count - 1)) / count;
        const floorY = h * 0.78;
        const lowWaterY = h * 0.68;
        const highWaterY = h * 0.52;
        const wallH = floorY - wallTopY;

        const chamberCenterX = (i) => padX + i * (chamberW + gateGap) + chamberW * 0.5;
        const elevToY = (e) => lerp(lowWaterY, highWaterY, clamp(e, 0, 1.1));

        // Quay stone retaining wall behind all chambers
        ctx.beginPath();
        ctx.moveTo(padX - 18, wallTopY);
        ctx.lineTo(padX + totalSpan + 18, wallTopY);
        ctx.lineTo(padX + totalSpan + 24, floorY + 28);
        ctx.lineTo(padX - 24, floorY + 28);
        ctx.closePath();
        const wallGrad = ctx.createLinearGradient(0, wallTopY, 0, floorY + 28);
        wallGrad.addColorStop(0, PAL.stoneMid);
        wallGrad.addColorStop(1, '#080C13');
        ctx.fillStyle = wallGrad;
        ctx.fill();
        strokeInk(ctx, PAL.stoneRim, 1.6, 0);

        // Brass Sluice Conduit Pipe running along top coping to floodable locks
        const pipeY = wallTopY - 6;
        ctx.beginPath();
        ctx.moveTo(padX - 12, pipeY);
        ctx.lineTo(padX + totalSpan + 12, pipeY);
        strokeInk(ctx, sluiceClosed ? PAL.gold : 'rgba(247, 204, 94, 0.35)', sluiceClosed ? 3.2 : 2.0, sluiceClosed ? 8 : 0);

        // Left-Hand Sluice Wheel Station on West Quay
        const wheelX = padX - 8;
        const wheelY = wallTopY - 24;
        const wheelR = clamp(Math.min(w, h) * 0.028, 11, 16);
        if (sluiceClosed) {
          drawLightPool(ctx, wheelX, wheelY, wheelR * 3.2, PAL.goldRgb, 0.28);
        }
        ctx.save();
        ctx.translate(wheelX, wheelY);
        ctx.rotate(sluiceWheelSpring.value * Math.PI * 1.15);
        ctx.beginPath();
        ctx.arc(0, 0, wheelR, 0, Math.PI * 2);
        strokeInk(ctx, sluiceClosed ? PAL.gold : PAL.stoneRim, 2.2, sluiceClosed ? 8 : 0);
        for (let sp = 0; sp < 4; sp++) {
          const a = (sp * Math.PI) / 2;
          ctx.moveTo(-Math.cos(a) * wheelR, -Math.sin(a) * wheelR);
          ctx.lineTo(Math.cos(a) * wheelR, Math.sin(a) * wheelR);
        }
        strokeInk(ctx, sluiceClosed ? PAL.gold : PAL.stoneRim, 1.4, 0);
        ctx.restore();

        // 3. Draw Each Lock Chamber & Luminous Water Column
        for (let i = 0; i < count; i++) {
          const ch = canal.chambers[i];
          const cx = chamberCenterX(i);
          const x0 = cx - chamberW * 0.5;
          const x1 = cx + chamberW * 0.5;
          const waterLevel = waterSprings[i] ? waterSprings[i].value : ch.baseElev;
          const waterY = elevToY(waterLevel);
          const isFloodable = ch.kind === 'floodable';
          const isGoal = i === count - 1;

          // Recessed stone chamber bay
          ctx.beginPath();
          ctx.roundRect(x0 + 2, wallTopY + 8, chamberW - 4, wallH - 4, 6);
          ctx.fillStyle = PAL.stoneDeep;
          ctx.fill();
          strokeInk(ctx, isFloodable ? 'rgba(247, 204, 94, 0.42)' : 'rgba(66, 217, 232, 0.22)', 1.2, 0);

          // Sluice drop-pipe for floodable locks
          if (isFloodable) {
            ctx.beginPath();
            ctx.moveTo(cx, pipeY);
            ctx.lineTo(cx, wallTopY + 14);
            strokeInk(ctx, sluiceClosed ? PAL.gold : 'rgba(247, 204, 94, 0.35)', 2.2, sluiceClosed ? 6 : 0);

            // Valve collar
            ctx.beginPath();
            ctx.arc(cx, wallTopY + 4, 4.5, 0, Math.PI * 2);
            ctx.fillStyle = sluiceClosed ? PAL.gold : PAL.stoneMid;
            ctx.fill();
            strokeInk(ctx, PAL.gold, 1.2, 0);
          }

          // Water elevation guide ticks (LOW / HIGH)
          const tickLoY = elevToY(0);
          const tickHiY = elevToY(1);
          ctx.beginPath();
          ctx.moveTo(x0 + 5, tickLoY);
          ctx.lineTo(x0 + 13, tickLoY);
          ctx.moveTo(x0 + 5, tickHiY);
          ctx.lineTo(x0 + 13, tickHiY);
          strokeInk(ctx, 'rgba(242, 244, 248, 0.28)', 1.1, 0);

          // Luminous undulating water volume inside chamber
          ctx.save();
          ctx.beginPath();
          ctx.roundRect(x0 + 3, wallTopY + 8, chamberW - 6, wallH - 5, 5);
          ctx.clip();

          const segs = 14;
          const waveAmp = isFloodable && Math.abs(waterLevel - (sluiceClosed ? 1 : 0)) > 0.04 ? 3.2 : 1.4;
          ctx.beginPath();
          ctx.moveTo(x0 + 2, floorY + 8);
          for (let s = 0; s <= segs; s++) {
            const st = s / segs;
            const wx = lerp(x0 + 2, x1 - 2, st);
            const wy = waterY + Math.sin(st * Math.PI * 2.5 + time * 2.6 + i * 1.4) * waveAmp;
            ctx.lineTo(wx, wy);
          }
          ctx.lineTo(x1 - 2, floorY + 8);
          ctx.closePath();

          fillLuminousShape(ctx, {
            cx,
            cy: (waterY + floorY) * 0.5,
            radius: Math.max(chamberW * 0.72, floorY - waterY + 24),
            strokeColor: isFloodable && sluiceClosed ? PAL.gold : PAL.canal,
            innerRgb: isFloodable && sluiceClosed ? PAL.goldRgb : PAL.canalRgb,
            coreAlpha: 0.3,
            edgeAlpha: 0.08,
            lineWidth: 2.0,
            glow: 9,
          });

          // Wake ripples inside chamber
          for (const rip of wakeRipples) {
            if (rip.chamberIdx !== i) continue;
            const rt = rip.age / rip.life;
            const rr = lerp(6, chamberW * 0.42, rt);
            ctx.beginPath();
            ctx.ellipse(cx, waterY + 5, rr, rr * 0.22, 0, 0, Math.PI * 2);
            strokeInk(ctx, `rgba(${rip.color}, ${(1 - rt) * 0.65})`, 1.4, 0);
          }

          ctx.restore();

          // Harbor Goal Lantern Post on final chamber
          if (isGoal) {
            const postX = x1 - 14;
            const postBaseY = wallTopY;
            const lanternY = postBaseY - 30;
            drawLightPool(ctx, postX, lanternY, 38, PAL.goldRgb, 0.28);
            ctx.beginPath();
            ctx.moveTo(postX, postBaseY);
            ctx.lineTo(postX, lanternY + 6);
            strokeInk(ctx, PAL.gold, 2.0, 0);
            ctx.beginPath();
            ctx.arc(postX, lanternY, 5.5, 0, Math.PI * 2);
            ctx.fillStyle = PAL.gold;
            ctx.fill();
            strokeInk(ctx, '#FFF5D6', 1.2, 8);
          }

          // Chamber nameplate below sill
          ctx.save();
          ctx.font = '500 10px "IBM Plex Mono", monospace';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillStyle = i === boatChamber ? PAL.canal : isFloodable ? PAL.gold : INK.chalkSoft;
          ctx.fillText(ch.label, cx, floorY + 16);
          ctx.restore();
        }

        // 4. Timber Lock Gates & Iron Counterbalances between chambers
        for (let i = 0; i < count - 1; i++) {
          const gx = chamberCenterX(i) + chamberW * 0.5 + gateGap * 0.5;
          const openAmt = gateOpenSprings[i] ? gateOpenSprings[i].value : 0;
          const isMatched =
            getTargetElev(canal.chambers, i, sluiceClosed) ===
            getTargetElev(canal.chambers, i + 1, sluiceClosed);

          // Timber gate leaf lifts smoothly out of the canal when levels match
          const gateBottom = lerp(floorY - 2, wallTopY + 12, openAmt);
          const gateTop = gateBottom - (floorY - highWaterY + 18);

          ctx.beginPath();
          ctx.roundRect(gx - 4.5, Math.max(wallTopY - 14, gateTop), 9, Math.max(12, gateBottom - Math.max(wallTopY - 14, gateTop)), 3);
          ctx.fillStyle = isMatched ? 'rgba(52, 232, 158, 0.26)' : PAL.timberDark;
          ctx.fill();
          strokeInk(ctx, isMatched ? PAL.emerald : PAL.brick, 1.5, isMatched ? 6 : 0);

          // Gate status beacon atop timber post
          const beaconY = wallTopY - 16;
          drawLightPool(ctx, gx, beaconY, 16, isMatched ? PAL.emeraldRgb : PAL.brickRgb, 0.24);
          ctx.beginPath();
          ctx.arc(gx, beaconY, 3.6, 0, Math.PI * 2);
          ctx.fillStyle = isMatched ? PAL.emerald : PAL.brick;
          ctx.fill();
        }

        // 5. Harbor Tugboat & Rising Smoke Rings
        const boatScale = clamp(chamberW / 108, 0.64, 1.08);
        const boatX =
          padX +
          boatXSpring.value * (chamberW + gateGap) +
          chamberW * 0.5 +
          boatBumpSpring.value * 1.8;
        const boatWaterY =
          elevToY(boatElevSpring.value) +
          boatBobSpring.value +
          Math.sin(time * 2.2) * 1.8;
        const pitch = boatPitchSpring.value * 0.045 + Math.cos(time * 1.9) * 0.02;

        // Smoke rings above smokestack
        const stackTipX = boatX - 9 * boatScale;
        const stackTipY = boatWaterY - 46 * boatScale;
        for (const ring of smokeRings) {
          if (ring.age < 0) continue;
          const rt = clamp(ring.age / ring.life, 0, 1);
          const rx = stackTipX + ring.driftX * rt;
          const ry = stackTipY - ring.riseSpeed * ring.age;
          const rad = lerp(ring.startR, ring.endR, rt) * boatScale;
          const alpha = (1 - rt) * 0.56;
          ctx.beginPath();
          ctx.ellipse(rx, ry, rad, rad * 0.45, 0, 0, Math.PI * 2);
          strokeInk(ctx, `rgba(242, 244, 248, ${alpha.toFixed(3)})`, 1.4, 0);
        }

        drawTugboat(ctx, boatX, boatWaterY, boatScale, pitch, captainArmSpring.value, time);

        // 6. Diegetic Two-Hand Control Badges (Left Hand Sluice / Right Hand Throttle)
        const pillY = h * 0.125;
        const leftBadgeX = w * 0.28;
        const rightBadgeX = w * 0.72;
        const badgeW = clamp(w * 0.26, 148, 220);

        // Left-Hand Sluice Pill
        ctx.beginPath();
        ctx.roundRect(leftBadgeX - badgeW * 0.5, pillY - 14, badgeW, 28, 7);
        ctx.fillStyle = sluiceClosed ? 'rgba(247, 204, 94, 0.16)' : 'rgba(11, 16, 25, 0.8)';
        ctx.fill();
        strokeInk(ctx, sluiceClosed ? PAL.gold : 'rgba(92, 102, 125, 0.45)', 1.3, sluiceClosed ? 7 : 0);
        ctx.font = '500 10.5px "IBM Plex Mono", monospace';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillStyle = sluiceClosed ? PAL.gold : INK.chalkSoft;
        ctx.fillText(
          sluiceClosed ? 'Left Hand Held: Flood High' : 'Left Hand Open: Drain Low',
          leftBadgeX,
          pillY + 0.5
        );

        // Right-Hand Chug Pill
        ctx.beginPath();
        ctx.roundRect(rightBadgeX - badgeW * 0.5, pillY - 14, badgeW, 28, 7);
        ctx.fillStyle = 'rgba(11, 16, 25, 0.8)';
        ctx.fill();
        strokeInk(ctx, 'rgba(66, 217, 232, 0.45)', 1.3, 0);
        ctx.fillStyle = PAL.canal;
        ctx.fillText('Right Hand Tap: Sail Forward', rightBadgeX, pillY + 0.5);

        // 7. Gentle gate bump warning if player tapped R at mismatched height
        if (bumpTimer > 0 && warningText) {
          ctx.save();
          ctx.font = '500 11px "IBM Plex Mono", monospace';
          ctx.fillStyle = PAL.brick;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(warningText, w * 0.5, h * 0.2);
          ctx.restore();
        }

        // 8. Top-Left Stage Header, Top-Right Progress Diamonds, Bottom Caption
        drawStageHeader(
          ctx,
          28,
          32,
          `Canal ${stageIdx + 1} of ${CANALS.length}: ${canal.name} (${boatChamber + 1}/${count})`,
          PAL.gold
        );
        drawStageDiamonds(ctx, w - 44, 32, CANALS.length, stageIdx, PAL.gold);

        const captionText =
          boatChamber === count - 1
            ? stageIdx + 1 < CANALS.length
              ? 'Harbor reached. Sailing toward the next canal.'
              : 'All Bruges canal locks cleared.'
            : canal.caption;

        drawStageCaption(ctx, w, h, captionText, {
          color: INK.chalkSoft,
          accent: 'rgba(66, 217, 232, 0.36)',
        });

        ctx.restore();
      },
    };
  },
};
