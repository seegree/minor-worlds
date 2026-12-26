// worlds/ch12_048_counterweightKeep.js — #048 COUNTERWEIGHT KEEP (Chapter 12 · Slot 4)
// Nocturne Instrument Cinema v2: Two-Story Gothic Limestone Belltower & Pulley Keep.
// Palette: Castle Limestone (#D8E2F0) · Signal Crimson (#FF4B6E) · Torch Amber (#FFB444) · Cable Teal (#4AE6D8) on #05070C.
// Mechanics (TWO_HAND_SPLIT — Inverse Counterweight Coupling):
//   - Left Hand (frame.leftHeldNotes.length >= 1): Pulls the iron counterweight rope:
//       - Center Elevator Platform (col 2) RISES to the Upper Parapet (floor 1),
//       - Lower Drawbridge (col 1) TIPS UP (closing the lower crossing),
//       - Upper Portcullis (between col 3 & 4) LOWERS SHUT.
//     Releasing Left Hand lowers the elevator, drops the drawbridge flat, and opens the portcullis!
//   - Right Hand (evt.type === 'noteOn' && evt.handZone === 'R'):
//       - Lower half (normX < 0.74, e.g. C4..F4) walks Left (-1).
//       - Upper half (normX >= 0.74, e.g. F#4..C5) walks Right (+1).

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
  limestone: '#D8E2F0',
  limestoneRgb: '216, 226, 240',
  crimson: '#FF4B6E',
  crimsonRgb: '255, 75, 110',
  amber: '#FFB444',
  amberRgb: '255, 180, 68',
  teal: '#4AE6D8',
  tealRgb: '74, 230, 216',
  stoneDark: '#0D121D',
  stoneMid: '#182132',
  stoneLight: '#28364F',
  stoneRim: '#586A8A',
};

const KEEPS = [
  {
    name: 'Courtyard Lift',
    hasDrawbridge: false,
    hasPortcullis: false,
    caption: 'Walk right onto the center lift (top right-hand keys), then hold a left-hand key to rise to the bell.',
  },
  {
    name: 'Coupled Drawbridge',
    hasDrawbridge: true,
    hasPortcullis: false,
    caption: 'Release left hand to drop the drawbridge, walk onto the lift, then hold left to hoist up.',
  },
  {
    name: 'Twin Coupling Finale',
    hasDrawbridge: true,
    hasPortcullis: true,
    caption: 'Hoist to the upper stone catwalk, then release left hand so the portcullis opens for the sanctuary bell.',
  },
];

function traceLancetArch(ctx, cx, bottomY, archW, archH) {
  const hw = archW * 0.5;
  const springY = bottomY - archH * 0.56;
  ctx.beginPath();
  ctx.moveTo(cx - hw, bottomY);
  ctx.lineTo(cx - hw, springY);
  ctx.quadraticCurveTo(cx - hw * 0.85, bottomY - archH * 0.88, cx, bottomY - archH);
  ctx.quadraticCurveTo(cx + hw * 0.85, bottomY - archH * 0.88, cx + hw, springY);
  ctx.lineTo(cx + hw, bottomY);
  ctx.closePath();
}

export const counterweightKeepWorld = {
  id: '048_counterweight_keep',
  number: 48,
  chapter: 12,
  slotInChapter: 4,
  title: 'COUNTERWEIGHT KEEP',
  subtitle: 'Two-Story Belltower Pulley',
  normalizationMode: 'TWO_HAND_SPLIT',
  pacing: 'untimed',

  create() {
    let foley = null;
    let stageIdx = 0;
    let col = 0;
    let floor = 0;
    let pulled = false;
    let facing = 1;
    let stepCount = 0;
    let bellRung = false;

    let hintTimer = 0;
    let hintMsg = '';
    let advanceTimer = 0;
    let clearHold = 0;
    let time = 0;
    let bellRings = [];

    const cableSpring = new SmoothSpring(0, 140, 18);
    const walkerColSpring = new SmoothSpring(0, 190, 20);
    const walkerFloorSpring = new SmoothSpring(0, 140, 18);
    const hopSpring = new SmoothSpring(0, 280, 16);
    const capeSpring = new SmoothSpring(0, 140, 14);
    const lanternSwingSpring = new SmoothSpring(0, 130, 11);
    const bumpSpring = new SmoothSpring(0, 260, 16);
    const bellSwingSpring = new SmoothSpring(0, 120, 7);

    function syncPulleyState(nextPulled, playSound = true) {
      if (nextPulled === pulled) return;
      pulled = nextPulled;
      cableSpring.target = pulled ? 1 : 0;
      if (playSound) {
        foley?.playSluiceGate(pulled);
      }

      const stage = KEEPS[stageIdx];
      // Bell-ringer standing on Center Elevator (col 2) rides smoothly up or down
      if (col === 2) {
        floor = pulled ? 1 : 0;
        walkerFloorSpring.target = floor;
        capeSpring.kick(pulled ? 3.2 : -3.2);
        lanternSwingSpring.kick(pulled ? 2.8 : -2.8);
      } else if (stage.hasDrawbridge && pulled && col === 1 && floor === 0) {
        // Drawbridge tips up beneath feet -> gently slide back to safe courtyard ledge col 0
        col = 0;
        facing = -1;
        walkerColSpring.target = 0;
        hopSpring.kick(-3.2);
        hintTimer = 1.8;
        hintMsg = 'Drawbridge tipped up! Release left hand to cross.';
        foley?.playResetSoft();
      }
    }

    function canStep(fromCol, toCol, curFloor, isPulled, stage) {
      if (toCol < 0 || toCol > 4) {
        return { ok: false, msg: '' };
      }
      if (curFloor === 0) {
        if (toCol === 0) return { ok: true };
        if (toCol === 1) {
          if (!stage.hasDrawbridge || !isPulled) return { ok: true };
          return { ok: false, msg: 'Drawbridge is raised. Release left hand to lower it.' };
        }
        if (toCol === 2) {
          if (!isPulled) return { ok: true };
          return { ok: false, msg: 'Lift is hoisted up. Release left hand to bring it down.' };
        }
        return { ok: false, msg: 'Solid tower wall below. Hold left hand on the lift to climb.' };
      }

      // Upper floor (floor 1)
      if (toCol === 0 || toCol === 1) {
        return { ok: false, msg: 'Parapet edge. Walk right toward the sanctuary bell.' };
      }
      if (toCol === 2) {
        if (isPulled) return { ok: true };
        return { ok: false, msg: 'Lift shaft is open. Hold left hand to hoist the lift back up.' };
      }
      if (toCol === 3) {
        return { ok: true };
      }
      if (toCol === 4) {
        if (stage.hasPortcullis && fromCol === 3 && isPulled) {
          return { ok: false, msg: 'Portcullis gate is shut. Release left hand while on the catwalk!' };
        }
        return { ok: true };
      }
      return { ok: false, msg: '' };
    }

    function loadStage(idx, frame = null) {
      stageIdx = idx;
      col = 0;
      floor = 0;
      facing = 1;
      stepCount = 0;
      bellRung = false;
      hintTimer = 0;
      hintMsg = '';
      advanceTimer = 0;
      bellRings = [];

      const heldLeft = frame && Array.isArray(frame.leftHeldNotes) && frame.leftHeldNotes.length > 0;
      pulled = Boolean(heldLeft);
      cableSpring.snap(pulled ? 1 : 0);
      walkerColSpring.snap(0);
      walkerFloorSpring.snap(0);
      hopSpring.snap(0);
      capeSpring.snap(0);
      lanternSwingSpring.snap(0);
      bumpSpring.snap(0);
      bellSwingSpring.snap(0);
    }

    return {
      init(env) {
        foley = env?.foley || null;
        clearHold = 0;
        time = 0;
        loadStage(0, null);
      },

      resetRoom() {
        foley?.playResetSoft();
        loadStage(stageIdx, null);
      },

      onInput(evt, frame) {
        if (!evt) return;
        if (clearHold > 0 || advanceTimer > 0) return;

        // Always sync counterweight pulley from live left-hand state first
        const leftHeld = frame && Array.isArray(frame.leftHeldNotes) ? frame.leftHeldNotes.length >= 1 : false;
        syncPulleyState(leftHeld, true);

        if (evt.type !== 'noteOn' || evt.handZone !== 'R') return;
        if (bellRung) return;

        // Lower half of Right Hand (< 0.74, e.g. C4..F4) walks Left; Upper half (>= 0.74, F#4..C5) walks Right
        const dir = evt.normX < 0.74 ? -1 : 1;
        facing = dir;
        const nextCol = col + dir;
        const stage = KEEPS[stageIdx];
        const check = canStep(col, nextCol, floor, pulled, stage);

        if (!check.ok) {
          bumpSpring.kick(dir * 3.8);
          hopSpring.kick(-2.0);
          if (check.msg) {
            hintTimer = 2.0;
            hintMsg = check.msg;
            foley?.playResetSoft();
          }
          return;
        }

        col = nextCol;
        walkerColSpring.target = col;
        hopSpring.kick(-5.8);
        capeSpring.kick(-dir * 4.2);
        lanternSwingSpring.kick(-dir * 3.6);
        stepCount += 1;
        hintTimer = 0;
        hintMsg = '';
        foley?.playChessSlide(stepCount);

        if (col === 4 && floor === 1) {
          bellRung = true;
          bellSwingSpring.kick(11.0);
          bellRings.push({ age: 0, dur: 0.95 });
          if (stageIdx + 1 < KEEPS.length) {
            foley?.playBellChime(72);
            foley?.playFossilPickup();
            advanceTimer = 0.72;
          } else {
            foley?.playBellChime(76);
            foley?.playWorldStinger('brass');
            clearHold = 0.01;
          }
        }
      },

      update(dt, frame) {
        const step = Math.min(dt, 0.05);
        time += step;

        if (clearHold > 0) {
          clearHold += step;
          cableSpring.update(step);
          walkerColSpring.update(step);
          walkerFloorSpring.update(step);
          hopSpring.update(step);
          capeSpring.update(step);
          lanternSwingSpring.update(step);
          bumpSpring.update(step);
          bellSwingSpring.update(step);
          for (let i = bellRings.length - 1; i >= 0; i--) {
            bellRings[i].age += step;
            if (bellRings[i].age >= bellRings[i].dur) bellRings.splice(i, 1);
          }
          if (clearHold >= 0.85) return { cleared: true };
          return null;
        }

        if (advanceTimer > 0) {
          advanceTimer -= step;
          cableSpring.update(step);
          walkerColSpring.update(step);
          walkerFloorSpring.update(step);
          hopSpring.update(step);
          capeSpring.update(step);
          lanternSwingSpring.update(step);
          bumpSpring.update(step);
          bellSwingSpring.update(step);
          for (let i = bellRings.length - 1; i >= 0; i--) {
            bellRings[i].age += step;
            if (bellRings[i].age >= bellRings[i].dur) bellRings.splice(i, 1);
          }
          if (advanceTimer <= 0) {
            loadStage(stageIdx + 1, frame);
          }
          return null;
        }

        if (frame && Array.isArray(frame.leftHeldNotes)) {
          const leftHeld = frame.leftHeldNotes.length >= 1;
          syncPulleyState(leftHeld, true);
        }

        if (hintTimer > 0) {
          hintTimer = Math.max(0, hintTimer - step);
        }

        cableSpring.update(step);
        walkerColSpring.update(step);
        walkerFloorSpring.update(step);
        hopSpring.update(step);
        capeSpring.update(step);
        lanternSwingSpring.update(step);
        bumpSpring.update(step);
        bellSwingSpring.update(step);

        for (let i = bellRings.length - 1; i >= 0; i--) {
          bellRings[i].age += step;
          if (bellRings[i].age >= bellRings[i].dur) bellRings.splice(i, 1);
        }

        return null;
      },

      render(ctx, w, h, frame) {
        const stage = KEEPS[stageIdx];
        const safeFrame = frame || { leftHeldNotes: [], rightHeldNotes: [], heldNotes: new Map() };
        const cab = clamp(cableSpring.value, 0, 1);

        paintStageBackdrop(ctx, w, h, {
          spotX: w * 0.56,
          spotY: h * 0.44,
          spotColor: pulled ? 'rgba(34, 78, 86, 0.25)' : 'rgba(54, 44, 74, 0.24)',
        });

        const keepLeft = Math.round(w * 0.13);
        const keepRight = Math.round(w * 0.87);
        const keepW = keepRight - keepLeft;
        const colW = keepW / 5;
        const colX = (c) => keepLeft + (c + 0.5) * colW;

        const roofY = Math.round(h * 0.17);
        const floor1Y = Math.round(h * 0.44);
        const floor0Y = Math.round(h * 0.74);
        const pitY = Math.round(h * 0.84);

        // --- 1. OUTER GOTHIC CASTLE SILHOUETTE & CRENELLATED BATTLEMENT ---
        ctx.beginPath();
        ctx.moveTo(keepLeft - 24, pitY);
        ctx.lineTo(keepLeft - 24, roofY + 14);
        // Battlement merlons along roof
        const merlons = 10;
        const mW = (keepW + 48) / merlons;
        for (let m = 0; m < merlons; m++) {
          const mx0 = keepLeft - 24 + m * mW;
          const mx1 = mx0 + mW * 0.55;
          const mx2 = mx0 + mW;
          ctx.lineTo(mx0, roofY);
          ctx.lineTo(mx1, roofY);
          ctx.lineTo(mx1, roofY + 14);
          ctx.lineTo(mx2, roofY + 14);
        }
        ctx.lineTo(keepRight + 24, pitY);
        ctx.closePath();
        ctx.fillStyle = PAL.stoneDark;
        ctx.fill();
        strokeInk(ctx, PAL.stoneRim, 1.5, 0);

        // Belfry Gothic arched windows in background
        for (const wc of [0.4, 2, 3.6]) {
          const wx = colX(wc);
          traceLancetArch(ctx, wx, floor1Y - 12, colW * 0.46, (floor1Y - roofY) * 0.58);
          ctx.fillStyle = '#070A12';
          ctx.fill();
          strokeInk(ctx, '#253147', 1.2, 0);
        }

        // Wall torch sconces casting warm amber pools
        for (const tx of [colX(0), colX(3.5)]) {
          const ty = floor0Y - 62;
          drawLightPool(ctx, tx, ty, 44, PAL.amberRgb, 0.18 + Math.sin(time * 5.2 + tx) * 0.03);
          ctx.beginPath();
          ctx.moveTo(tx - 3, ty + 10);
          ctx.lineTo(tx + 3, ty + 10);
          ctx.lineTo(tx + 4, ty);
          ctx.lineTo(tx - 4, ty);
          ctx.closePath();
          ctx.fillStyle = PAL.stoneLight;
          ctx.fill();
          ctx.beginPath();
          ctx.arc(tx, ty - 4, 4.2, 0, Math.PI * 2);
          ctx.fillStyle = PAL.amber;
          ctx.fill();
        }

        // --- 2. FLOOR 0 COURTYARD, MOAT & COUPLED DRAWBRIDGE ---
        // Courtyard stone col 0
        ctx.beginPath();
        ctx.rect(keepLeft - 12, floor0Y, colW + 12, pitY - floor0Y);
        ctx.fillStyle = PAL.stoneMid;
        ctx.fill();
        strokeInk(ctx, PAL.limestone, 1.5, 0);

        // Col 1: Either solid stone (Keep 0) or Coupled Drawbridge over moat gap (Keep 1 & 2)
        const c1Left = colX(1) - colW * 0.5;
        const c1Right = colX(1) + colW * 0.5;
        if (!stage.hasDrawbridge) {
          ctx.beginPath();
          ctx.rect(c1Left, floor0Y, colW, pitY - floor0Y);
          ctx.fillStyle = PAL.stoneMid;
          ctx.fill();
          strokeInk(ctx, PAL.limestone, 1.4, 0);
        } else {
          // Dark water moat beneath drawbridge gap
          ctx.beginPath();
          ctx.rect(c1Left, pitY - 12, colW, 12);
          ctx.fillStyle = 'rgba(74, 230, 216, 0.10)';
          ctx.fill();
          strokeInk(ctx, 'rgba(74, 230, 216, 0.35)', 1.1, 0);

          // Hinged Drawbridge plank at c1Left (flat at cab=0, tipped up -78deg at cab=1)
          ctx.save();
          ctx.translate(c1Left + 2, floor0Y + 3);
          ctx.rotate(-cab * Math.PI * 0.43);
          ctx.beginPath();
          ctx.moveTo(0, -4);
          ctx.lineTo(colW - 4, -4);
          ctx.lineTo(colW - 4, 5);
          ctx.lineTo(0, 5);
          ctx.closePath();
          ctx.fillStyle = cab < 0.5 ? '#2B2118' : '#26141C';
          ctx.fill();
          strokeInk(ctx, cab < 0.5 ? PAL.teal : PAL.crimson, 1.8, cab < 0.5 ? 5 : 4);
          ctx.restore();
        }

        // Lower keep masonry under cols 3..4 (blocks floor 0 right side, supports floor 1 parapet)
        const c3Left = colX(3) - colW * 0.5;
        ctx.beginPath();
        ctx.rect(c3Left, floor0Y, colW * 2 + 12, pitY - floor0Y);
        ctx.fillStyle = PAL.stoneMid;
        ctx.fill();
        strokeInk(ctx, PAL.stoneRim, 1.4, 0);

        // --- 3. FLOOR 1 UPPER PARAPET & PORTCULLIS ---
        // Stone parapet spanning col 3 & col 4
        ctx.beginPath();
        ctx.rect(c3Left, floor1Y, colW * 2 + 12, 16);
        ctx.fillStyle = PAL.stoneLight;
        ctx.fill();
        strokeInk(ctx, PAL.limestone, 1.6, 0);

        // Stone support arch under col 3..4
        traceLancetArch(ctx, colX(3.5), floor0Y, colW * 1.4, floor0Y - floor1Y - 24);
        ctx.fillStyle = '#0A0F18';
        ctx.fill();
        strokeInk(ctx, PAL.stoneRim, 1.3, 0);

        // Counterweight Portcullis Gate between col 3 & col 4 (Keep 2)
        const gateX = colX(3.5);
        const gateH = 58;
        if (stage.hasPortcullis) {
          // Portcullis drops down when cab -> 1 (pulled), lifts open when cab -> 0 (released)
          const gateBottomY = lerp(floor1Y - gateH + 10, floor1Y, cab);
          const gateTopY = gateBottomY - gateH;
          ctx.save();
          // Iron bars & spikes
          for (let bar = -1; bar <= 1; bar++) {
            const bx = gateX + bar * 6;
            ctx.beginPath();
            ctx.moveTo(bx, gateTopY);
            ctx.lineTo(bx, gateBottomY);
            strokeInk(ctx, cab > 0.5 ? PAL.crimson : PAL.teal, 2.0, 4);
          }
          for (let cross = 0.25; cross <= 0.85; cross += 0.3) {
            const cy = lerp(gateTopY, gateBottomY, cross);
            ctx.beginPath();
            ctx.moveTo(gateX - 10, cy);
            ctx.lineTo(gateX + 10, cy);
            strokeInk(ctx, cab > 0.5 ? PAL.crimson : PAL.teal, 1.5, 0);
          }
          // Spiked bottom teeth
          for (let bar = -1; bar <= 1; bar++) {
            const bx = gateX + bar * 6;
            ctx.beginPath();
            ctx.moveTo(bx - 3, gateBottomY);
            ctx.lineTo(bx, gateBottomY + 6);
            ctx.lineTo(bx + 3, gateBottomY);
            ctx.closePath();
            ctx.fillStyle = cab > 0.5 ? PAL.crimson : PAL.teal;
            ctx.fill();
          }
          ctx.restore();
        }

        // --- 4. OVERHEAD PULLEYS, COUNTERWEIGHT & CENTER ELEVATOR ---
        const shaftCenterX = colX(2);
        const pulleyY = roofY + 34;
        const elevY = lerp(floor0Y, floor1Y, cab);

        // Elevator guide rails
        for (const rx of [shaftCenterX - colW * 0.42, shaftCenterX + colW * 0.42]) {
          ctx.beginPath();
          ctx.moveTo(rx, pulleyY + 12);
          ctx.lineTo(rx, floor0Y + 8);
          strokeInk(ctx, '#2C3A52', 1.5, 0);
        }

        // Pulley wheels overhead (left over drawbridge/shaft, center over elevator, right over portcullis)
        const pulleyPositions = [
          { x: colX(1.35), y: pulleyY, r: 15 },
          { x: shaftCenterX, y: pulleyY, r: 19 },
          { x: gateX, y: pulleyY, r: 15 },
        ];

        // Taut Cable Teal counterweight lines connecting pulleys -> lift, drawbridge, portcullis
        ctx.beginPath();
        // Center elevator cable
        ctx.moveTo(shaftCenterX, pulleyY);
        ctx.lineTo(shaftCenterX, elevY - 22);
        // Cross beam cable to drawbridge tip
        if (stage.hasDrawbridge) {
          const tipAngle = -cab * Math.PI * 0.43;
          const tipX = c1Left + 2 + Math.cos(tipAngle) * (colW - 6);
          const tipY = floor0Y + 3 + Math.sin(tipAngle) * (colW - 6);
          ctx.moveTo(shaftCenterX, pulleyY);
          ctx.lineTo(pulleyPositions[0].x, pulleyY);
          ctx.lineTo(tipX, tipY);
        }
        // Cross beam cable to portcullis
        if (stage.hasPortcullis) {
          const gateBottomY = lerp(floor1Y - gateH + 10, floor1Y, cab);
          ctx.moveTo(shaftCenterX, pulleyY);
          ctx.lineTo(gateX, pulleyY);
          ctx.lineTo(gateX, gateBottomY - gateH);
        }
        strokeInk(ctx, pulled ? PAL.teal : 'rgba(74, 230, 216, 0.55)', 1.5, pulled ? 5 : 0);

        // Side iron counterweight block moving OPPOSITE to the elevator!
        const cwX = colX(2.58);
        const cwY = lerp(floor1Y - 12, floor0Y - 20, cab);
        ctx.beginPath();
        ctx.moveTo(shaftCenterX + 14, pulleyY);
        ctx.lineTo(cwX, pulleyY);
        ctx.lineTo(cwX, cwY);
        strokeInk(ctx, 'rgba(216, 226, 240, 0.45)', 1.2, 0);
        ctx.beginPath();
        ctx.moveTo(cwX - 8, cwY);
        ctx.lineTo(cwX + 8, cwY);
        ctx.lineTo(cwX + 10, cwY + 20);
        ctx.lineTo(cwX - 10, cwY + 20);
        ctx.closePath();
        ctx.fillStyle = '#253147';
        ctx.fill();
        strokeInk(ctx, PAL.amber, 1.3, 0);

        // Draw rotating spoked pulley wheels
        for (const pw of pulleyPositions) {
          ctx.save();
          ctx.translate(pw.x, pw.y);
          ctx.rotate(cab * Math.PI * 2.4);
          ctx.beginPath();
          ctx.arc(0, 0, pw.r, 0, Math.PI * 2);
          ctx.fillStyle = PAL.stoneMid;
          ctx.fill();
          strokeInk(ctx, PAL.limestone, 1.6, 0);
          for (let s = 0; s < 3; s++) {
            const ang = (s * Math.PI) / 3;
            ctx.beginPath();
            ctx.moveTo(Math.cos(ang) * -pw.r, Math.sin(ang) * -pw.r);
            ctx.lineTo(Math.cos(ang) * pw.r, Math.sin(ang) * pw.r);
            strokeInk(ctx, PAL.teal, 1.3, 0);
          }
          ctx.beginPath();
          ctx.arc(0, 0, 3.2, 0, Math.PI * 2);
          ctx.fillStyle = PAL.amber;
          ctx.fill();
          ctx.restore();
        }

        // Center Elevator Platform + iron suspension yoke
        const platW = colW * 0.84;
        ctx.beginPath();
        ctx.moveTo(shaftCenterX - platW * 0.44, elevY);
        ctx.lineTo(shaftCenterX, elevY - 22);
        ctx.lineTo(shaftCenterX + platW * 0.44, elevY);
        strokeInk(ctx, PAL.teal, 1.5, 4);

        ctx.beginPath();
        ctx.roundRect(shaftCenterX - platW * 0.5, elevY, platW, 12, 3);
        ctx.fillStyle = '#1E2C3E';
        ctx.fill();
        strokeInk(ctx, PAL.teal, 1.8, 6);

        // --- 5. BRONZE SANCTUARY BELL (col 4, floor 1) ---
        const bellX = colX(4);
        const bellPivotY = floor1Y - 68;
        drawLightPool(ctx, bellX, bellPivotY + 20, bellRung ? 66 : 44, PAL.amberRgb, bellRung ? 0.34 : 0.20);

        // Timber bell frame
        ctx.beginPath();
        ctx.moveTo(bellX - 24, floor1Y);
        ctx.lineTo(bellX - 18, bellPivotY - 12);
        ctx.lineTo(bellX + 18, bellPivotY - 12);
        ctx.lineTo(bellX + 24, floor1Y);
        strokeInk(ctx, '#4C3D31', 2.4, 0);

        ctx.save();
        ctx.translate(bellX, bellPivotY);
        ctx.rotate(bellSwingSpring.value * 0.14);

        // Flared bronze bell silhouette
        ctx.beginPath();
        ctx.moveTo(-7, 0);
        ctx.quadraticCurveTo(-13, 16, -21, 30);
        ctx.lineTo(21, 30);
        ctx.quadraticCurveTo(13, 16, 7, 0);
        ctx.closePath();
        fillLuminousShape(ctx, {
          cx: 0,
          cy: 18,
          radius: 26,
          strokeColor: PAL.amber,
          innerRgb: PAL.amberRgb,
          coreAlpha: bellRung ? 0.65 : 0.38,
          edgeAlpha: 0.12,
          lineWidth: 1.8,
          glow: bellRung ? 12 : 6,
        });

        // Clapper ball
        ctx.beginPath();
        ctx.arc(0, 32, 4.2, 0, Math.PI * 2);
        ctx.fillStyle = PAL.limestone;
        ctx.fill();
        ctx.restore();

        // Expanding bell harmonic rings
        for (const br of bellRings) {
          const p = br.age / br.dur;
          ctx.beginPath();
          ctx.arc(bellX, bellPivotY + 20, 18 + p * 68, 0, Math.PI * 2);
          strokeInk(ctx, `rgba(${PAL.amberRgb}, ${(1 - p).toFixed(2)})`, 1.8, 6);
        }

        // --- 6. TINY CLOAKED BELL-RINGER WITH SWINGING AMBER LANTERN ---
        const wx = colX(walkerColSpring.value) + bumpSpring.value * 6;
        // When standing on col 2, anchor smoothly to the rising/falling elevator platform!
        const floorBaseY = lerp(floor0Y, floor1Y, walkerFloorSpring.value);
        const wy = (col === 2 ? lerp(floorBaseY, elevY, 0.92) : floorBaseY) + hopSpring.value * 3.5;

        ctx.save();
        ctx.translate(wx, wy);
        const charScale = clamp(w / 1000, 0.72, 1.12);
        ctx.scale(charScale, charScale);

        // Boots
        const stride = Math.sin(walkerColSpring.value * Math.PI * 2) * 3.5;
        ctx.beginPath();
        ctx.moveTo(-4 + stride, 0);
        ctx.lineTo(-3, -10);
        ctx.moveTo(4 - stride, 0);
        ctx.lineTo(3, -10);
        strokeInk(ctx, PAL.limestone, 2.2, 0);

        // Flowing hooded cloak
        const capeTail = capeSpring.value * 3.2;
        ctx.beginPath();
        ctx.moveTo(-9 - capeTail, -3);
        ctx.quadraticCurveTo(-11 - capeTail * 0.5, -20, -4, -30);
        ctx.quadraticCurveTo(0, -37, 6, -30);
        ctx.quadraticCurveTo(10, -18, 8, -3);
        ctx.closePath();
        ctx.fillStyle = '#192338';
        ctx.fill();
        strokeInk(ctx, PAL.crimson, 1.6, 5);

        // Hooded face silhouette
        ctx.beginPath();
        ctx.arc(facing * 2, -29, 4.5, 0, Math.PI * 2);
        ctx.fillStyle = '#0C101A';
        ctx.fill();
        strokeInk(ctx, PAL.limestone, 1.2, 0);

        // Outstretched arm & swinging Torch Amber lantern
        const handX = facing * 13;
        const handY = -20;
        ctx.beginPath();
        ctx.moveTo(facing * 3, -22);
        ctx.lineTo(handX, handY);
        strokeInk(ctx, PAL.limestone, 1.8, 0);

        const swingX = handX + Math.sin(lanternSwingSpring.value * 0.25 + Math.sin(time * 2.5) * 0.1) * 9;
        const swingY = handY + 11;
        ctx.beginPath();
        ctx.moveTo(handX, handY);
        ctx.lineTo(swingX, swingY);
        strokeInk(ctx, PAL.amber, 1.2, 0);

        drawLightPool(ctx, swingX, swingY + 3, 28, PAL.amberRgb, 0.36);
        ctx.beginPath();
        ctx.arc(swingX, swingY + 3, 4.0, 0, Math.PI * 2);
        ctx.fillStyle = PAL.amber;
        ctx.fill();
        strokeInk(ctx, '#FFF4CE', 1.0, 4);

        ctx.restore();

        // --- 7. DIEGETIC COUNTERWEIGHT BADGE & HEADER / CAPTION ---
        const badgeW = 148;
        const badgeH = 26;
        const badgeX = w * 0.5 - badgeW * 0.5;
        const badgeY = 18;
        drawTechFrame(
          ctx,
          badgeX,
          badgeY,
          badgeW,
          badgeH,
          pulled ? PAL.teal : PAL.amber,
          'rgba(9, 13, 22, 0.85)',
          pulled ? 6 : 0
        );
        ctx.save();
        ctx.font = '600 10.5px "IBM Plex Mono", monospace';
        ctx.fillStyle = pulled ? PAL.teal : PAL.amber;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(pulled ? 'ROPE PULLED: LIFT UP' : 'ROPE SLACK: LIFT DOWN', w * 0.5, badgeY + badgeH * 0.5 + 0.5);
        ctx.restore();

        drawStageHeader(ctx, 24, 30, `Keep ${stageIdx + 1}/${KEEPS.length}: ${stage.name}`, PAL.limestone);
        drawStageDiamonds(ctx, w - 44, 32, KEEPS.length, stageIdx, PAL.amber);

        let caption = stage.caption;
        let captionColor = INK.chalkSoft;
        let captionAccent = null;

        if (clearHold > 0) {
          caption = 'Sanctuary bell rung across the keep. All counterweights balanced.';
          captionColor = PAL.teal;
          captionAccent = PAL.teal;
        } else if (hintTimer > 0 && hintMsg) {
          caption = hintMsg;
          captionColor = PAL.crimson;
          captionAccent = PAL.crimson;
        } else if (safeFrame.leftHeldNotes && safeFrame.leftHeldNotes.length > 0 && stage.hasPortcullis && col === 3 && floor === 1) {
          caption = 'Now release your left hand to drop the lift and raise the portcullis ahead.';
          captionColor = PAL.teal;
          captionAccent = PAL.teal;
        }

        drawStageCaption(ctx, w, h, caption, {
          color: captionColor,
          accent: captionAccent,
          yOffset: 22,
        });
      },

      getPianoSpec() {
        return {
          range: [48, 72],
          splitNote: 60,
          zones: [
            { fromNote: 48, toNote: 59, label: 'HOLD: LIFT', color: INK.cyan },
            { fromNote: 60, toNote: 65, label: '← WALK', color: INK.amber },
            { fromNote: 66, toNote: 72, label: 'WALK →', color: INK.amber },
          ],
        };
      },

      destroy() {},
    };
  },
};
