// worlds/ch05_019_gantryBay8.js — #019 GANTRY BAY 8 (Chapter 05 • Slot 3 World)
// Nocturne Instrument Cinema v2: Midnight Container Port & Hammerhead Gantry Crane.
// Palette: Sodium Harbor Coral (#FF7844) • Marine Prussian (#2E689E) • Telemetry Teal (#45E6D4).
// Input Grammar (ANCHORED_OCTAVES — 2-Tap Harbor Tower-of-Hanoi Crane across 8 Berths 0..7):
//   - 1st Tap (heldCrate === null): Trolleys overhead crane to Bay `col` (0..7) and magnet-lifts
//     the top intermodal container of `stacks[col]` (if non-empty).
//   - 2nd Tap (heldCrate !== null):
//     • Same bay (`col === sourceCol`): gently sets container back down at 0 move cost.
//     • Target bay (`col !== sourceCol`): validates Hanoi size ordering (`size < topSize`) AND
//       berth structural rules ('BLOCKED', 'TIMBER_MAX2', 'BARGE_MAX1', 'QUAY', 'SHIP_HOLD').
//       Refusals recoil smoothly with a hazard flash + clang at 0 move cost!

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

const CORAL = '#FF7844';
const CORAL_RGB = '255, 120, 68';
const PRUSSIAN = '#2E689E';
const PRUSSIAN_RGB = '46, 104, 158';
const TEAL = '#45E6D4';
const TEAL_RGB = '69, 230, 212';

const NUM_BERTHS = 8;

const CRATE_SPECS = {
  1: {
    widthFrac: 0.48,
    code: '10T',
    stroke: '#45E6D4',
    rgb: '69, 230, 212',
    bodyFill: 'rgba(13, 38, 44, 0.94)',
    ribs: 4,
  },
  2: {
    widthFrac: 0.64,
    code: '20T',
    stroke: '#4A9EE8',
    rgb: '74, 158, 232',
    bodyFill: 'rgba(14, 30, 52, 0.94)',
    ribs: 6,
  },
  3: {
    widthFrac: 0.79,
    code: '30T',
    stroke: '#FFB038',
    rgb: '255, 176, 56',
    bodyFill: 'rgba(42, 28, 12, 0.94)',
    ribs: 8,
  },
  4: {
    widthFrac: 0.94,
    code: '40T',
    stroke: '#FF7844',
    rgb: '255, 120, 68',
    bodyFill: 'rgba(46, 20, 14, 0.95)',
    ribs: 10,
  },
};

const SHIFTS = [
  {
    // Shift 0 (Warmup 2-Crate Load):
    // Stack [2, 1] at Bay 01 (col 0). Open concrete quay at Bay 04 (col 3, right on E|F channel!).
    // Classic 3-move transfer: 0->3, 0->7, 3->7.
    label: 'Shift I: Coastal Feeder',
    berths: [
      'QUAY',
      'BLOCKED',
      'BLOCKED',
      'QUAY',
      'BLOCKED',
      'BLOCKED',
      'BLOCKED',
      'SHIP_HOLD',
    ],
    blockedKinds: [null, 'TUG', 'SILO', null, 'TUG', 'SILO', 'TUG', null],
    initialStacks: {
      0: [2, 1],
    },
    target: [2, 1],
    parMoves: 3,
  },
  {
    // Shift 1 (The Timber Jetty Insight — 3 Crates [3, 2, 1]):
    // Starts at Bay 02 (col 1). Auxiliary Bay 04 (col 3) is TIMBER_MAX2 (size <= 2, height <= 2).
    // Heavy crate 3 cannot touch Bay 04, teaching that 3 moves directly 1 -> 7 while [2, 1] stage on Bay 04!
    // Optimal 7-move Hanoi sequence: 1->7, 1->3, 7->3, 1->7, 3->1, 3->7, 1->7.
    label: 'Shift II: Timber Jetty',
    berths: [
      'BLOCKED',
      'QUAY',
      'BLOCKED',
      'TIMBER_MAX2',
      'BLOCKED',
      'BLOCKED',
      'BLOCKED',
      'SHIP_HOLD',
    ],
    blockedKinds: ['SILO', null, 'TUG', null, 'SILO', 'TUG', 'SILO', null],
    initialStacks: {
      1: [3, 2, 1],
    },
    target: [3, 2, 1],
    parMoves: 7,
  },
  {
    // Shift 2 (Split Cargo Assembly — 4 Crates [4, 3, 2, 1]):
    // Pre-staged turnaround: [4, 2] on Bay 01 (col 0) and [3, 1] on Bay 03 (col 2).
    // Bay 05 (col 4) is TIMBER_MAX2, Bay 06 (col 5) is heavy QUAY, Bay 07 (col 6) is BARGE_MAX1,
    // Bay 08 (col 7) is Outbound Ship Hold. Clean 7-move assembly: 0->4, 0->7, 2->4, 2->7, 4->5, 4->7, 5->7!
    label: 'Shift III: Panamax Turnaround',
    berths: [
      'QUAY',
      'BLOCKED',
      'QUAY',
      'BLOCKED',
      'TIMBER_MAX2',
      'QUAY',
      'BARGE_MAX1',
      'SHIP_HOLD',
    ],
    blockedKinds: [null, 'SILO', null, 'TUG', null, null, null, null],
    initialStacks: {
      0: [4, 2],
      2: [3, 1],
    },
    target: [4, 3, 2, 1],
    parMoves: 7,
  },
];

export const gantryBay8World = {
  id: '019_gantry_bay_8',
  number: 19,
  chapter: 5,
  slotInChapter: 3,
  title: 'GANTRY BAY 8',
  subtitle: 'Midnight Container Port',
  normalizationMode: 'ANCHORED_OCTAVES',
  pacing: 'untimed',

  create() {
    let foley = null;
    let shiftIdx = 0;
    let craneCol = 0;
    let heldCrate = null; // { size, settle: SmoothSpring } | null
    let sourceCol = null;
    let stacks = []; // Array<Array<{ size, settle: SmoothSpring }>>
    let moves = 0;

    const trolleyXSpring = new SmoothSpring(0, 185, 21);
    const hoistNormSpring = new SmoothSpring(0, 210, 22); // 0 = high transit, >0 = dip impulse on grab/drop
    const berthSinkSprings = Array.from({ length: NUM_BERTHS }, () => new SmoothSpring(0, 160, 17));

    // Coupled damped pendulum state for overhead steel cables + hoisted container
    let pendulumAngle = 0;
    let pendulumVel = 0;
    let prevTrolleyVal = 0;

    // Feedback FX (deterministic dt-driven)
    let hazardCol = -1;
    let hazardReason = '';
    let hazardTimer = 0;
    let clangSparks = [];
    let waterRipples = [];
    let lockRings = [];
    let advanceTimer = 0;
    let clearHold = 0;
    let time = 0;

    function makeCrate(size) {
      return {
        size,
        settle: new SmoothSpring(0, 240, 18),
      };
    }

    function syncBerthWeights() {
      const sh = SHIFTS[shiftIdx];
      for (let c = 0; c < NUM_BERTHS; c++) {
        const totalMass = stacks[c].reduce((acc, cr) => acc + cr.size, 0);
        const type = sh.berths[c];
        if (type === 'TIMBER_MAX2') {
          berthSinkSprings[c].target = totalMass * 2.2;
        } else if (type === 'BARGE_MAX1') {
          berthSinkSprings[c].target = totalMass * 3.4;
        } else if (type === 'SHIP_HOLD') {
          berthSinkSprings[c].target = totalMass * 0.9;
        } else {
          berthSinkSprings[c].target = 0;
        }
      }
    }

    function loadShift(idx) {
      shiftIdx = idx;
      const sh = SHIFTS[idx];
      stacks = Array.from({ length: NUM_BERTHS }, (_, c) => {
        const init = sh.initialStacks[c] || [];
        return init.map((sz) => makeCrate(sz));
      });

      const firstCargoCol = Object.keys(sh.initialStacks)
        .map(Number)
        .sort((a, b) => a - b)[0] ?? 0;

      craneCol = firstCargoCol;
      heldCrate = null;
      sourceCol = null;
      moves = 0;

      trolleyXSpring.snap(craneCol);
      prevTrolleyVal = craneCol;
      hoistNormSpring.snap(0);
      pendulumAngle = 0;
      pendulumVel = 0;

      for (let c = 0; c < NUM_BERTHS; c++) {
        berthSinkSprings[c].snap(0);
      }
      syncBerthWeights();

      hazardCol = -1;
      hazardReason = '';
      hazardTimer = 0;
      clangSparks = [];
      waterRipples = [];
      lockRings = [];
      advanceTimer = 0;
    }

    function validateDrop(sh, col, crate) {
      const berthType = sh.berths[col];
      const destStack = stacks[col];

      if (berthType === 'BLOCKED') {
        return { ok: false, reason: 'Berth occupied' };
      }
      if (berthType === 'TIMBER_MAX2') {
        if (crate.size > 2) {
          return { ok: false, reason: 'Jetty limit: 20T crates or lighter only' };
        }
        if (destStack.length >= 2) {
          return { ok: false, reason: 'Jetty limit: stack up to 2 crates' };
        }
      }
      if (berthType === 'BARGE_MAX1') {
        if (crate.size > 2) {
          return { ok: false, reason: 'Barge limit: 20T crates or lighter only' };
        }
        if (destStack.length >= 1) {
          return { ok: false, reason: 'Barge limit: holds 1 crate at a time' };
        }
      }
      if (destStack.length > 0) {
        const topCrate = destStack[destStack.length - 1];
        if (crate.size > topCrate.size) {
          return { ok: false, reason: 'A heavier crate cannot sit on a lighter one' };
        }
      }
      return { ok: true, reason: '' };
    }

    function triggerRefusal(col, reason) {
      hazardCol = col;
      hazardReason = reason;
      hazardTimer = 0.62;
      hoistNormSpring.kick(-3.4);
      pendulumVel += (seeded(time * 37 + col) - 0.5) * 3.2;
      foley?.playGraniteClang?.();

      for (let i = 0; i < 8; i++) {
        const ang = -Math.PI * 0.15 - seeded(i * 13.7 + time) * Math.PI * 0.7;
        const spd = 48 + seeded(i * 5.3 + col) * 86;
        clangSparks.push({
          col,
          ox: 0,
          oy: 0,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd,
          life: 0,
        });
      }
    }

    function isShiftSolved(sh) {
      if (heldCrate !== null) return false;
      const hold = stacks[7];
      if (hold.length !== sh.target.length) return false;
      for (let i = 0; i < sh.target.length; i++) {
        if (hold[i].size !== sh.target[i]) return false;
      }
      return true;
    }

    return {
      init(env) {
        foley = env?.foley || null;
        clearHold = 0;
        time = 0;
        loadShift(0);
      },

      resetRoom() {
        foley?.playResetSoft?.();
        loadShift(shiftIdx);
      },

      onInput(evt, frame) {
        if (evt.type !== 'noteOn' || advanceTimer > 0 || clearHold > 0) return;

        const col =
          evt.whiteSlot8 !== undefined
            ? evt.whiteSlot8
            : evt.isBlack
            ? null
            : frame?.whiteSlot8?.(evt.note) ?? null;

        if (col === null || col < 0 || col >= NUM_BERTHS) return;

        const sh = SHIFTS[shiftIdx];
        craneCol = col;
        trolleyXSpring.target = col;

        // 1ST TAP: Trolley to `col` and magnet-lift top container (if non-empty)
        if (heldCrate === null) {
          const st = stacks[col];
          if (st.length === 0) {
            hoistNormSpring.kick(1.4);
            foley?.playResetSoft?.();
            return;
          }

          heldCrate = st.pop();
          heldCrate.settle.snap(0.35);
          heldCrate.settle.target = 0;
          sourceCol = col;
          hoistNormSpring.snap(0.65);
          hoistNormSpring.target = 0;
          syncBerthWeights();
          foley?.playElevatorStep?.(col);
          return;
        }

        // 2ND TAP (same berth): Gently set crate back down at 0 move cost!
        if (col === sourceCol) {
          heldCrate.settle.snap(-0.28);
          heldCrate.settle.target = 0;
          stacks[col].push(heldCrate);
          heldCrate = null;
          sourceCol = null;
          hoistNormSpring.snap(0.45);
          hoistNormSpring.target = 0;
          syncBerthWeights();
          waterRipples.push({ col, r: 8, alpha: 0.55, color: PRUSSIAN });
          foley?.playTokenDrop?.(col);
          return;
        }

        // 2ND TAP (target berth): Validate Hanoi size rule + Berth structural constraints
        const check = validateDrop(sh, col, heldCrate);
        if (!check.ok) {
          triggerRefusal(col, check.reason);
          return;
        }

        // Valid drop onto stacks[col]!
        const droppedSize = heldCrate.size;
        heldCrate.settle.snap(-0.42);
        heldCrate.settle.target = 0;
        stacks[col].push(heldCrate);
        heldCrate = null;
        sourceCol = null;
        moves++;

        hoistNormSpring.snap(0.55);
        hoistNormSpring.target = 0;
        berthSinkSprings[col].kick(droppedSize * 14);
        syncBerthWeights();

        waterRipples.push({
          col,
          r: 10,
          alpha: 0.85,
          color: col === 7 ? TEAL : CORAL,
        });
        foley?.playTokenDrop?.(col);

        if (isShiftSolved(sh)) {
          foley?.playFossilPickup?.();
          lockRings.push({ col: 7, r: 14, alpha: 1, color: TEAL });
          if (shiftIdx + 1 < SHIFTS.length) {
            advanceTimer = 0.56;
          } else {
            clearHold = 0.01;
            foley?.playWorldStinger?.('blueprint');
          }
        }
      },

      update(dt) {
        time += dt;
        const step = Math.min(dt, 0.05);

        const prevX = prevTrolleyVal;
        const curX = trolleyXSpring.update(step);
        const trolleyVel = (curX - prevX) / Math.max(0.001, step);
        prevTrolleyVal = curX;

        // Coupled crane cable pendulum sway driven by trolley lateral velocity changes
        const targetSway = clamp(-trolleyVel * 0.032, -0.26, 0.26);
        const pendAcc = (targetSway - pendulumAngle) * 68 - pendulumVel * 8.5;
        pendulumVel += pendAcc * step;
        pendulumAngle = clamp(pendulumAngle + pendulumVel * step, -0.34, 0.34);

        hoistNormSpring.update(step);
        for (let c = 0; c < NUM_BERTHS; c++) {
          berthSinkSprings[c].update(step);
          for (const cr of stacks[c]) {
            cr.settle.update(step);
          }
        }
        if (heldCrate) {
          heldCrate.settle.update(step);
        }

        if (hazardTimer > 0) {
          hazardTimer = Math.max(0, hazardTimer - step);
          if (hazardTimer === 0) {
            hazardCol = -1;
            hazardReason = '';
          }
        }

        for (let i = clangSparks.length - 1; i >= 0; i--) {
          const sp = clangSparks[i];
          sp.life += step;
          sp.ox += sp.vx * step;
          sp.oy += sp.vy * step;
          sp.vy += 210 * step;
          if (sp.life > 0.38) clangSparks.splice(i, 1);
        }

        for (let i = waterRipples.length - 1; i >= 0; i--) {
          waterRipples[i].r += step * 84;
          waterRipples[i].alpha -= step * 1.25;
          if (waterRipples[i].alpha <= 0) waterRipples.splice(i, 1);
        }

        for (let i = lockRings.length - 1; i >= 0; i--) {
          lockRings[i].r += step * 135;
          lockRings[i].alpha -= step * 1.65;
          if (lockRings[i].alpha <= 0) lockRings.splice(i, 1);
        }

        if (advanceTimer > 0) {
          advanceTimer -= step;
          if (advanceTimer <= 0) {
            loadShift(shiftIdx + 1);
          }
          return null;
        }

        if (clearHold > 0) {
          clearHold += step;
          if (clearHold >= 0.85) {
            return { cleared: true };
          }
        }

        return null;
      },

      render(ctx, w, h) {
        const sh = SHIFTS[shiftIdx];

        paintStageBackdrop(ctx, w, h, {
          spotX: w * 0.56,
          spotY: h * 0.44,
          spotColor: 'rgba(42, 82, 122, 0.28)',
        });

        const portW = Math.min(980, w * 0.88);
        const portX = (w - portW) * 0.5;
        const portRight = portX + portW;
        const bayW = portW / NUM_BERTHS;

        const boomTopY = Math.max(54, Math.floor(h * 0.11));
        const boomH = 26;
        const boomBotY = boomTopY + boomH;
        const waterY = Math.floor(h * 0.74);
        const quayDeckY = waterY - 22;
        const crateH = Math.max(24, Math.min(34, Math.floor((quayDeckY - boomBotY - 120) / 4.4)));

        // Atmospheric Sodium Harbor Floodlights & Distant Breakwater Horizon
        drawLightPool(ctx, portX + bayW * 0.6, boomBotY + 34, 150, CORAL_RGB, 0.16);
        drawLightPool(ctx, portX + bayW * 7.5, quayDeckY - 40, 210, TEAL_RGB, 0.15);

        const horizonY = Math.floor(waterY - (waterY - boomBotY) * 0.34);
        ctx.beginPath();
        ctx.moveTo(0, horizonY);
        ctx.lineTo(w, horizonY);
        strokeInk(ctx, 'rgba(46, 104, 158, 0.18)', 1.0, 0);

        // Distant Port Breakwater Lighthouse & Warehouses Silhouette
        ctx.beginPath();
        ctx.rect(portX + bayW * 1.1, horizonY - 18, bayW * 0.9, 18);
        ctx.rect(portX + bayW * 2.15, horizonY - 12, bayW * 0.7, 12);
        ctx.fillStyle = 'rgba(8, 13, 22, 0.85)';
        ctx.fill();
        strokeInk(ctx, 'rgba(46, 104, 158, 0.25)', 1.0, 0);

        // Top-Left World Header & Shift Telemetry
        drawStageHeader(ctx, portX, 32, `${sh.label} · Moves: ${moves}`, CORAL);

        drawStageDiamonds(ctx, portRight, 32, SHIFTS.length, shiftIdx, TEAL);

        // --- PANAMAX OUTBOUND CONTAINER VESSEL AT BAY 08 (col = 7) ---
        drawPanamaxFreighter(ctx, {
          bay7Center: portX + 7.5 * bayW,
          bayW,
          waterY,
          quayDeckY,
          crateH,
          targetStack: sh.target,
          currentHold: stacks[7],
          sink: berthSinkSprings[7].value,
          isCleared: clearHold > 0,
          time,
        });

        // --- GANTRY PORTAL LEGS & LATTICED STEEL HAMMERHEAD BOOM ---
        drawGantrySuperstructure(ctx, {
          portX,
          portRight,
          bayW,
          boomTopY,
          boomH,
          quayDeckY,
          waterY,
          time,
        });

        // --- E|F HARBOR NAVIGATION SLIP DIVIDER (Between Bay 03 [E] and Bay 04 [F]) ---
        const slipX = portX + 3 * bayW;
        ctx.save();
        ctx.setLineDash([4, 6]);
        ctx.beginPath();
        ctx.moveTo(slipX, boomBotY + 12);
        ctx.lineTo(slipX, waterY - 4);
        strokeInk(ctx, 'rgba(69, 230, 212, 0.16)', 1.1, 0);
        ctx.restore();

        // --- BERTH STRUCTURES & CONTAINER STACKS (Bays 01..08) ---
        for (let c = 0; c < NUM_BERTHS; c++) {
          const bcx = portX + (c + 0.5) * bayW;
          const bType = sh.berths[c];
          const sink = berthSinkSprings[c].value;
          const isSelected = c === craneCol;
          const isSource = c === sourceCol && heldCrate !== null;
          const isHazard = c === hazardCol && hazardTimer > 0;

          // Subtle active bay vertical guide beam from gantry trolley
          if (isSelected) {
            ctx.beginPath();
            ctx.moveTo(bcx, boomBotY + 18);
            ctx.lineTo(bcx, quayDeckY - 6);
            strokeInk(
              ctx,
              isHazard ? 'rgba(255, 74, 74, 0.26)' : 'rgba(69, 230, 212, 0.14)',
              1.1,
              0
            );
          }

          const stackBaseY = getBerthStackBaseY(bType, quayDeckY, waterY, sink);

          drawBerthStructure(ctx, {
            col: c,
            bcx,
            bayW,
            bType,
            blockedKind: sh.blockedKinds[c],
            quayDeckY,
            waterY,
            sink,
            isSelected,
            isSource,
            isHazard,
            time,
          });

          // Stacked Corrugated Containers on Berth `c`
          const st = stacks[c];
          for (let i = 0; i < st.length; i++) {
            const cr = st[i];
            const cyBottom = stackBaseY - i * (crateH + 2) - cr.settle.value * 10;
            drawCorrugatedContainer(ctx, {
              cx: bcx,
              bottomY: cyBottom,
              bayW,
              crateH,
              size: cr.size,
              inHold: c === 7,
              highlighted: isSelected && heldCrate === null && i === st.length - 1,
            });
          }
        }

        // --- OVERHEAD TROLLEY, COUPLED PENDULUM CABLES, MAGNETIC SPREADER & HELD CRATE ---
        const trolleyX = portX + (trolleyXSpring.value + 0.5) * bayW;
        const trolleyY = boomBotY + 2;
        const baseCableLen = Math.max(38, Math.min(62, (quayDeckY - boomBotY) * 0.22));
        const cableLen = baseCableLen + hoistNormSpring.value * 28;
        const spreaderX = trolleyX + Math.sin(pendulumAngle) * cableLen;
        const spreaderY = trolleyY + Math.cos(pendulumAngle) * cableLen;
        const hazardActive = hazardTimer > 0;

        drawCraneTrolleyAndSpreader(ctx, {
          trolleyX,
          trolleyY,
          spreaderX,
          spreaderY,
          pendulumAngle,
          bayW,
          crateH,
          heldCrate,
          hazardActive,
        });

        // --- DARK HARBOR WATERLINE, SODIUM REFLECTIONS & DROP RIPPLES ---
        drawHarborWater(ctx, {
          w,
          h,
          portX,
          portRight,
          bayW,
          waterY,
          waterRipples,
          trolleyX,
          time,
        });

        // Metallic Refusal Sparks
        if (clangSparks.length > 0) {
          ctx.beginPath();
          for (const sp of clangSparks) {
            const sx = portX + (sp.col + 0.5) * bayW + sp.ox;
            const sy = spreaderY + 12 + sp.oy;
            ctx.moveTo(sx, sy);
            ctx.lineTo(sx - sp.vx * 0.04, sy - sp.vy * 0.04);
          }
          strokeInk(ctx, INK.crimson, 1.7, 8);
        }

        // Hold Completion Harmonic Lock Rings
        for (const lr of lockRings) {
          const lx = portX + (lr.col + 0.5) * bayW;
          const ly = quayDeckY - crateH * 1.4;
          ctx.save();
          ctx.globalAlpha = Math.max(0, lr.alpha);
          ctx.beginPath();
          ctx.arc(lx, ly, lr.r, 0, Math.PI * 2);
          strokeInk(ctx, lr.color, 2.0, 12);
          ctx.restore();
        }

        // Hazard Refusal Banner (Non-lethal recoil explanation)
        if (hazardTimer > 0 && hazardReason) {
          const bannerW = Math.min(420, w * 0.72);
          const bx = (w - bannerW) * 0.5;
          const by = boomBotY + 14;
          drawTechFrame(
            ctx,
            bx,
            by,
            bannerW,
            26,
            INK.crimson,
            'rgba(28, 8, 12, 0.92)',
            8
          );
          ctx.font = '600 10.5px "IBM Plex Mono", monospace';
          ctx.textAlign = 'center';
          ctx.fillStyle = INK.crimson;
          ctx.fillText(hazardReason, w * 0.5, by + 13);
        }

        // Bottom Bay Telemetry Footer
        let actionHint =
          'Numbered white keys pick Bays 1 to 8. Tap a bay to lift a crate, then stack heaviest-first in Hold 8.';
        let captionAccent = CORAL;
        if (advanceTimer > 0) {
          actionHint = 'Cargo loaded. Clearing the berth for the next shift.';
          captionAccent = TEAL;
        } else if (clearHold > 0) {
          actionHint = 'All three cargo shifts loaded.';
          captionAccent = TEAL;
        } else if (heldCrate) {
          actionHint = `Holding ${CRATE_SPECS[heldCrate.size].code} from Bay 0${sourceCol + 1}. Tap a bay to drop it, or tap Bay 0${sourceCol + 1} to set it back.`;
          captionAccent = TEAL;
        }

        drawStageCaption(ctx, w, h, actionHint, {
          color: INK.chalkSoft,
          accent: captionAccent,
        });
      },

      getPianoSpec(frame) {
        const anchor = frame?.octaveAnchorC ?? 60;
        const keyLabels = {};
        [0, 2, 4, 5, 7, 9, 11, 12].forEach((off, i) => {
          keyLabels[anchor + off] = String(i + 1);
        });
        return { range: [48, 72], keyLabels, leftNote: 'BAYS 1 TO 8' };
      },

      destroy() {},
    };
  },
};

function getBerthStackBaseY(bType, quayDeckY, waterY, sink) {
  if (bType === 'TIMBER_MAX2') return quayDeckY + 4 + sink;
  if (bType === 'BARGE_MAX1') return waterY - 10 + sink;
  if (bType === 'SHIP_HOLD') return waterY - 12 + sink;
  return quayDeckY;
}

function drawGantrySuperstructure(ctx, opts) {
  const { portX, portRight, bayW, boomTopY, boomH, quayDeckY, waterY } = opts;
  const boomLeft = portX - 24;
  const boomRight = portRight + 32;
  const boomBotY = boomTopY + boomH;

  // Left & Right Heavy Steel A-Frame Portal Legs
  const leftLegX = portX + 0.16 * bayW;
  const rightLegX = portX + 6.92 * bayW;

  ctx.beginPath();
  // Left portal leg
  ctx.moveTo(leftLegX - 10, boomBotY);
  ctx.lineTo(leftLegX - 22, quayDeckY);
  ctx.moveTo(leftLegX + 8, boomBotY);
  ctx.lineTo(leftLegX + 16, quayDeckY);
  // Cross-ties on left leg
  for (let t = 0.25; t < 0.95; t += 0.25) {
    const ly = lerp(boomBotY, quayDeckY, t);
    const lx0 = lerp(leftLegX - 10, leftLegX - 22, t);
    const lx1 = lerp(leftLegX + 8, leftLegX + 16, t);
    ctx.moveTo(lx0, ly);
    ctx.lineTo(lx1, ly);
  }
  // Right waterside portal leg on pierhead before Bay 08 Ship Hold
  ctx.moveTo(rightLegX - 8, boomBotY);
  ctx.lineTo(rightLegX - 16, waterY);
  ctx.moveTo(rightLegX + 8, boomBotY);
  ctx.lineTo(rightLegX + 14, waterY);
  for (let t = 0.25; t < 0.95; t += 0.25) {
    const ry = lerp(boomBotY, waterY, t);
    const rx0 = lerp(rightLegX - 8, rightLegX - 16, t);
    const rx1 = lerp(rightLegX + 8, rightLegX + 14, t);
    ctx.moveTo(rx0, ry);
    ctx.lineTo(rx1, ry);
  }
  strokeInk(ctx, PRUSSIAN, 1.8, 0);

  // Suspended Operator Control Cab under Left Portal Leg
  const cabX = leftLegX + 12;
  const cabY = boomBotY + 14;
  drawLightPool(ctx, cabX + 12, cabY + 12, 38, CORAL_RGB, 0.26);
  ctx.beginPath();
  ctx.moveTo(cabX, cabY);
  ctx.lineTo(cabX + 24, cabY);
  ctx.lineTo(cabX + 20, cabY + 20);
  ctx.lineTo(cabX, cabY + 20);
  ctx.closePath();
  ctx.fillStyle = 'rgba(14, 20, 32, 0.94)';
  ctx.fill();
  strokeInk(ctx, CORAL, 1.5, 4);

  // Hammerhead Truss Girder Backdrop Fill
  ctx.beginPath();
  ctx.moveTo(boomLeft, boomTopY);
  ctx.lineTo(boomRight, boomTopY);
  ctx.lineTo(boomRight - 14, boomBotY);
  ctx.lineTo(boomLeft + 8, boomBotY);
  ctx.closePath();
  ctx.fillStyle = 'rgba(9, 14, 24, 0.92)';
  ctx.fill();
  strokeInk(ctx, CORAL, 1.8, 5);

  // Diagonal Warren-Truss Webbing across the Hammerhead Boom
  ctx.beginPath();
  const stepX = 28;
  let flip = false;
  for (let x = boomLeft + 10; x < boomRight - 22; x += stepX) {
    if (flip) {
      ctx.moveTo(x, boomTopY + 2);
      ctx.lineTo(x + stepX, boomBotY - 2);
    } else {
      ctx.moveTo(x, boomBotY - 2);
      ctx.lineTo(x + stepX, boomTopY + 2);
    }
    flip = !flip;
  }
  // Lower Trolley I-Beam Track Rail
  ctx.moveTo(boomLeft + 6, boomBotY + 2);
  ctx.lineTo(boomRight - 12, boomBotY + 2);
  strokeInk(ctx, PRUSSIAN, 1.25, 0);

  // Overhead A-Frame Suspension Forestays above Hammerhead Boom
  const towerApexX = rightLegX;
  const towerApexY = Math.max(16, boomTopY - 26);
  ctx.beginPath();
  ctx.moveTo(rightLegX - 10, boomTopY);
  ctx.lineTo(towerApexX, towerApexY);
  ctx.lineTo(rightLegX + 10, boomTopY);
  ctx.moveTo(towerApexX, towerApexY);
  ctx.lineTo(boomRight - 18, boomTopY);
  ctx.moveTo(towerApexX, towerApexY);
  ctx.lineTo(portX + 2.2 * bayW, boomTopY);
  strokeInk(ctx, 'rgba(255, 120, 68, 0.52)', 1.2, 0);

  // Bay Stencil Plaques along Gantry Girder (01..08)
  ctx.font = '600 10px "IBM Plex Mono", monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  for (let c = 0; c < NUM_BERTHS; c++) {
    const bx = portX + (c + 0.5) * bayW;
    ctx.fillStyle = c === 7 ? TEAL : INK.chalkSoft;
    ctx.fillText(`0${c + 1}`, bx, boomTopY + boomH * 0.5);
  }
}

function drawPanamaxFreighter(ctx, opts) {
  const {
    bay7Center,
    bayW,
    waterY,
    quayDeckY,
    crateH,
    targetStack,
    currentHold,
    sink,
    isCleared,
    time,
  } = opts;

  const hullLeft = bay7Center - bayW * 0.52;
  const hullRight = bay7Center + bayW * 1.18;
  const sheerY = quayDeckY - 6 + sink;
  const holdBottomY = waterY - 12 + sink;

  // Illuminated White/Prussian Stern Bridge Superstructure (Right of Hold)
  const bridgeLeft = bay7Center + bayW * 0.48;
  const bridgeW = bayW * 0.56;
  const bridgeTop = sheerY - 76;

  drawLightPool(ctx, bridgeLeft + bridgeW * 0.5, bridgeTop + 26, 68, CORAL_RGB, 0.22);

  ctx.beginPath();
  ctx.rect(bridgeLeft, bridgeTop + 18, bridgeW, sheerY - (bridgeTop + 18));
  ctx.rect(bridgeLeft - 6, bridgeTop + 6, bridgeW + 12, 14);
  ctx.fillStyle = 'rgba(11, 18, 30, 0.96)';
  ctx.fill();
  strokeInk(ctx, PRUSSIAN, 1.5, 0);

  // Illuminated Navigation Bridge Windows & Rotating Radar Scanner
  ctx.beginPath();
  const winCount = 4;
  for (let i = 0; i < winCount; i++) {
    const wx = bridgeLeft - 1 + (i + 0.25) * ((bridgeW + 4) / winCount);
    ctx.rect(wx, bridgeTop + 10, 6, 5);
  }
  ctx.fillStyle = CORAL;
  ctx.fill();

  const mastX = bridgeLeft + bridgeW * 0.5;
  const radarSpan = Math.cos(time * 2.8) * 10;
  ctx.beginPath();
  ctx.moveTo(mastX, bridgeTop + 6);
  ctx.lineTo(mastX, bridgeTop - 12);
  ctx.moveTo(mastX - radarSpan, bridgeTop - 12);
  ctx.lineTo(mastX + radarSpan, bridgeTop - 12);
  strokeInk(ctx, TEAL, 1.5, 4);

  // Open Cellular Cargo Hold Guides & Ghost Target Blueprint Silhouette
  const guideLeft = bay7Center - bayW * 0.49;
  const guideRight = bay7Center + bayW * 0.49;
  const guideTop = holdBottomY - targetStack.length * (crateH + 2) - 10;

  ctx.beginPath();
  ctx.moveTo(guideLeft, holdBottomY);
  ctx.lineTo(guideLeft, guideTop);
  ctx.moveTo(guideRight, holdBottomY);
  ctx.lineTo(guideRight, guideTop);
  strokeInk(ctx, isCleared ? TEAL : 'rgba(69, 230, 212, 0.45)', 1.5, isCleared ? 8 : 0);

  // Ghost Target Stack Outlines inside Hold
  for (let i = 0; i < targetStack.length; i++) {
    const sz = targetStack[i];
    const spec = CRATE_SPECS[sz];
    const gw = bayW * spec.widthFrac;
    const gy = holdBottomY - (i + 1) * (crateH + 2) + 2;
    const matched = currentHold[i] && currentHold[i].size === sz;

    ctx.save();
    ctx.setLineDash([4, 4]);
    ctx.beginPath();
    ctx.rect(bay7Center - gw * 0.5, gy, gw, crateH - 2);
    strokeInk(
      ctx,
      matched ? TEAL : 'rgba(69, 230, 212, 0.34)',
      1.2,
      matched ? 6 : 0
    );
    ctx.restore();

    if (!currentHold[i]) {
      ctx.font = '500 9.5px "IBM Plex Mono", monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = 'rgba(69, 230, 212, 0.48)';
      ctx.fillText(spec.code, bay7Center, gy + (crateH - 2) * 0.5);
    }
  }

  // Panamax Steel Hull Coaming (Cutaway around Bay 08 Cargo Hold so stacked crates show cleanly)
  ctx.beginPath();
  ctx.moveTo(hullLeft - 10, sheerY);
  ctx.lineTo(guideLeft, sheerY);
  ctx.lineTo(guideLeft, holdBottomY);
  ctx.lineTo(guideRight, holdBottomY);
  ctx.lineTo(guideRight, sheerY - 8);
  ctx.lineTo(hullRight, sheerY - 8);
  ctx.lineTo(hullRight - 18, waterY + 6);
  ctx.lineTo(hullLeft + 4, waterY + 6);
  ctx.closePath();
  ctx.fillStyle = 'rgba(10, 17, 29, 0.96)';
  ctx.fill();
  strokeInk(ctx, isCleared ? TEAL : CORAL, 1.8, isCleared ? 10 : 4);

  // Plimsoll Load Line & Ship Name Stencil
  ctx.font = '600 9.5px "IBM Plex Mono", monospace';
  ctx.textAlign = 'left';
  ctx.fillStyle = TEAL;
  ctx.fillText('Hold 08', guideRight + 6, waterY - 6 + sink);
}

function drawBerthStructure(ctx, opts) {
  const {
    col,
    bcx,
    bayW,
    bType,
    blockedKind,
    quayDeckY,
    waterY,
    sink,
    isSelected,
    isSource,
    isHazard,
    time,
  } = opts;

  if (bType === 'SHIP_HOLD') {
    return;
  }

  const halfW = bayW * 0.46;
  const accent = isHazard
    ? INK.crimson
    : isSource
    ? CORAL
    : isSelected
    ? TEAL
    : PRUSSIAN;

  if (bType === 'QUAY') {
    // Reinforced Concrete Harbor Pier Caisson
    ctx.beginPath();
    ctx.rect(bcx - halfW, quayDeckY, halfW * 2, waterY - quayDeckY + 4);
    ctx.fillStyle = 'rgba(13, 19, 31, 0.95)';
    ctx.fill();
    strokeInk(ctx, accent, isSelected ? 1.9 : 1.4, isSelected ? 6 : 0);

    // Beveled concrete coping + mooring bollards
    ctx.beginPath();
    ctx.moveTo(bcx - halfW + 4, quayDeckY + 5);
    ctx.lineTo(bcx + halfW - 4, quayDeckY + 5);
    ctx.rect(bcx - halfW + 6, quayDeckY - 4, 6, 4);
    ctx.rect(bcx + halfW - 12, quayDeckY - 4, 6, 4);
    strokeInk(ctx, INK.slate, 1.1, 0);

    ctx.font = '600 9.5px "IBM Plex Mono", monospace';
    ctx.textAlign = 'center';
    ctx.fillStyle = isSelected ? TEAL : INK.slate;
    ctx.fillText(`Quay 0${col + 1}`, bcx, quayDeckY + 14);
    return;
  }

  if (bType === 'TIMBER_MAX2') {
    // Creaky Wooden Jetty on Driven Timber Pilings
    const deckY = quayDeckY + 4 + sink;
    const p1 = bcx - halfW * 0.68;
    const p2 = bcx;
    const p3 = bcx + halfW * 0.68;

    // Pilings & X-bracing
    ctx.beginPath();
    [p1, p2, p3].forEach((px) => {
      ctx.moveTo(px - 2, deckY + 5);
      ctx.lineTo(px - 2, waterY + 4);
      ctx.moveTo(px + 2, deckY + 5);
      ctx.lineTo(px + 2, waterY + 4);
    });
    ctx.moveTo(p1, deckY + 6);
    ctx.lineTo(p2, waterY);
    ctx.moveTo(p2, deckY + 6);
    ctx.lineTo(p1, waterY);
    ctx.moveTo(p2, deckY + 6);
    ctx.lineTo(p3, waterY);
    ctx.moveTo(p3, deckY + 6);
    ctx.lineTo(p2, waterY);
    strokeInk(ctx, isHazard ? INK.crimson : '#C8925A', 1.2, 0);

    // Slatted Timber Plank Deck
    ctx.beginPath();
    ctx.rect(bcx - halfW, deckY, halfW * 2, 6);
    ctx.fillStyle = 'rgba(28, 20, 13, 0.95)';
    ctx.fill();
    strokeInk(ctx, isHazard ? INK.crimson : isSelected ? TEAL : '#E0A868', 1.7, isSelected ? 6 : 0);

    ctx.font = '600 9px "IBM Plex Mono", monospace';
    ctx.textAlign = 'center';
    ctx.fillStyle = isHazard ? INK.crimson : '#E0A868';
    ctx.fillText('Max 2, ≤20T', bcx, waterY - 2);
    return;
  }

  if (bType === 'BARGE_MAX1') {
    // Floating Crane Pontoon Barge
    const bob = Math.sin(time * 2.3 + col) * 1.6;
    const topY = waterY - 10 + sink + bob;
    const bw = halfW * 0.92;

    ctx.beginPath();
    ctx.moveTo(bcx - bw, topY);
    ctx.lineTo(bcx + bw, topY);
    ctx.lineTo(bcx + bw * 0.82, topY + 13);
    ctx.lineTo(bcx - bw * 0.82, topY + 13);
    ctx.closePath();
    ctx.fillStyle = 'rgba(14, 24, 36, 0.96)';
    ctx.fill();
    strokeInk(ctx, isHazard ? INK.crimson : isSelected ? TEAL : INK.amber, 1.7, isSelected ? 6 : 0);

    ctx.font = '600 8.5px "IBM Plex Mono", monospace';
    ctx.textAlign = 'center';
    ctx.fillStyle = isHazard ? INK.crimson : INK.amber;
    ctx.fillText('Barge: 1×20T', bcx, topY + 9);
    return;
  }

  // 'BLOCKED' Berth: Alternating Moored Harbor Tugboat or Cylindrical Fuel Silo
  if (blockedKind === 'SILO') {
    // Pier Deck + Cylindrical Port Fuel Silo with Obstruction Beacon
    ctx.beginPath();
    ctx.rect(bcx - halfW * 0.88, quayDeckY, halfW * 1.76, waterY - quayDeckY + 4);
    ctx.fillStyle = 'rgba(11, 16, 26, 0.94)';
    ctx.fill();
    strokeInk(ctx, isHazard ? INK.crimson : INK.dim, 1.3, 0);

    const sw = halfW * 1.1;
    const shH = 44;
    const sy = quayDeckY - shH;
    ctx.beginPath();
    ctx.rect(bcx - sw * 0.5, sy + 8, sw, shH - 8);
    ctx.ellipse(bcx, sy + 8, sw * 0.5, 6, 0, Math.PI, 0);
    ctx.fillStyle = 'rgba(15, 20, 32, 0.96)';
    ctx.fill();
    strokeInk(ctx, isHazard ? INK.crimson : INK.slate, 1.4, isHazard ? 8 : 0);

    // Spiral inspection ladder & red beacon
    ctx.beginPath();
    ctx.moveTo(bcx - sw * 0.35, quayDeckY - 6);
    ctx.lineTo(bcx + sw * 0.35, sy + 14);
    strokeInk(ctx, INK.dim, 1.1, 0);

    ctx.beginPath();
    ctx.arc(bcx, sy - 1, 2.6, 0, Math.PI * 2);
    ctx.fillStyle = INK.crimson;
    ctx.fill();
  } else {
    // Moored Harbor Tugboat Bobbing in Berth
    const bob = Math.sin(time * 2.1 + col * 1.7) * 2.0;
    const hullY = waterY - 8 + bob;
    const tw = halfW * 0.9;

    ctx.beginPath();
    ctx.moveTo(bcx - tw, hullY);
    ctx.lineTo(bcx + tw * 0.72, hullY);
    ctx.lineTo(bcx + tw, hullY - 5);
    ctx.lineTo(bcx + tw * 0.82, hullY + 11);
    ctx.lineTo(bcx - tw * 0.84, hullY + 11);
    ctx.closePath();
    ctx.fillStyle = 'rgba(16, 22, 34, 0.95)';
    ctx.fill();
    strokeInk(ctx, isHazard ? INK.crimson : PRUSSIAN, 1.5, isHazard ? 8 : 0);

    // Tug wheelhouse + smokestack
    ctx.beginPath();
    ctx.rect(bcx - tw * 0.38, hullY - 16, tw * 0.68, 16);
    ctx.rect(bcx - tw * 0.62, hullY - 22, 6, 22);
    ctx.fillStyle = 'rgba(12, 17, 28, 0.95)';
    ctx.fill();
    strokeInk(ctx, isHazard ? INK.crimson : INK.slate, 1.3, 0);

    // Warm wheelhouse porthole
    ctx.beginPath();
    ctx.arc(bcx + tw * 0.05, hullY - 9, 2.2, 0, Math.PI * 2);
    ctx.fillStyle = CORAL;
    ctx.fill();
  }
}

function drawCorrugatedContainer(ctx, opts) {
  const { cx, bottomY, bayW, crateH, size, inHold, highlighted } = opts;
  const spec = CRATE_SPECS[size] || CRATE_SPECS[1];
  const cw = bayW * spec.widthFrac;
  const x = cx - cw * 0.5;
  const y = bottomY - crateH;

  if (highlighted || inHold) {
    drawLightPool(ctx, cx, y + crateH * 0.5, cw * 0.65, spec.rgb, highlighted ? 0.22 : 0.14);
  }

  // Main beveled container shell
  ctx.beginPath();
  ctx.rect(x, y, cw, crateH);
  ctx.fillStyle = spec.bodyFill;
  ctx.fill();
  strokeInk(
    ctx,
    highlighted ? INK.chalk : spec.stroke,
    highlighted ? 2.0 : 1.6,
    highlighted ? 8 : inHold ? 5 : 0
  );

  // Vertical corrugated steel ribs across side panel
  ctx.beginPath();
  const margin = 8;
  const innerW = Math.max(8, cw - margin * 2);
  for (let r = 1; r < spec.ribs; r++) {
    const rx = x + margin + (r / spec.ribs) * innerW;
    ctx.moveTo(rx, y + 4);
    ctx.lineTo(rx, y + crateH - 4);
  }
  strokeInk(ctx, `rgba(${spec.rgb}, 0.30)`, 1.1, 0);

  // ISO Corner Castings
  const cs = 4;
  ctx.fillStyle = spec.stroke;
  ctx.fillRect(x, y, cs, cs);
  ctx.fillRect(x + cw - cs, y, cs, cs);
  ctx.fillRect(x, y + crateH - cs, cs, cs);
  ctx.fillRect(x + cw - cs, y + crateH - cs, cs, cs);

  // Center Stencil Rating Plate
  const plateW = Math.min(cw - 12, 34);
  const plateH = Math.min(crateH - 8, 15);
  ctx.fillStyle = 'rgba(5, 7, 12, 0.88)';
  ctx.fillRect(cx - plateW * 0.5, y + (crateH - plateH) * 0.5, plateW, plateH);

  ctx.font = '700 10px "IBM Plex Mono", monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = highlighted ? INK.chalk : spec.stroke;
  ctx.fillText(spec.code, cx, y + crateH * 0.5 + 0.5);
}

function drawCraneTrolleyAndSpreader(ctx, opts) {
  const {
    trolleyX,
    trolleyY,
    spreaderX,
    spreaderY,
    pendulumAngle,
    bayW,
    crateH,
    heldCrate,
    hazardActive,
  } = opts;

  const spreaderHalfW = heldCrate
    ? bayW * CRATE_SPECS[heldCrate.size].widthFrac * 0.5
    : bayW * 0.24;

  // Wheeled Steel Trolley Carriage on Gantry Rail
  ctx.beginPath();
  ctx.rect(trolleyX - 18, trolleyY - 6, 36, 10);
  ctx.fillStyle = 'rgba(16, 24, 38, 0.96)';
  ctx.fill();
  strokeInk(ctx, CORAL, 1.7, 5);

  // Twin Hoist Wire Ropes Coupling Trolley -> Pendulum Spreader
  ctx.beginPath();
  ctx.moveTo(trolleyX - 11, trolleyY + 4);
  ctx.lineTo(spreaderX - Math.min(16, spreaderHalfW * 0.65), spreaderY);
  ctx.moveTo(trolleyX + 11, trolleyY + 4);
  ctx.lineTo(spreaderX + Math.min(16, spreaderHalfW * 0.65), spreaderY);
  strokeInk(ctx, INK.chalkSoft, 1.3, 0);

  // Rotated Spreader Frame & Hoisted Container
  ctx.save();
  ctx.translate(spreaderX, spreaderY);
  ctx.rotate(pendulumAngle * 0.65);

  const lockColor = hazardActive ? INK.crimson : heldCrate ? TEAL : CORAL;
  drawLightPool(
    ctx,
    0,
    8,
    46,
    hazardActive ? '255, 74, 74' : heldCrate ? TEAL_RGB : CORAL_RGB,
    0.22
  );

  // Telescoping Twist-Lock Spreader Beam
  ctx.beginPath();
  ctx.rect(-spreaderHalfW - 2, 0, (spreaderHalfW + 2) * 2, 7);
  ctx.fillStyle = 'rgba(12, 18, 28, 0.96)';
  ctx.fill();
  strokeInk(ctx, lockColor, 1.7, heldCrate || hazardActive ? 8 : 3);

  if (heldCrate) {
    drawCorrugatedContainer(ctx, {
      cx: 0,
      bottomY: 8 + crateH + heldCrate.settle.value * 8,
      bayW,
      crateH,
      size: heldCrate.size,
      inHold: false,
      highlighted: !hazardActive,
    });
  } else {
    // Open Corner Twist-Lock Claws
    ctx.beginPath();
    ctx.moveTo(-spreaderHalfW, 7);
    ctx.lineTo(-spreaderHalfW - 3, 13);
    ctx.moveTo(spreaderHalfW, 7);
    ctx.lineTo(spreaderHalfW + 3, 13);
    strokeInk(ctx, TEAL, 1.5, 4);
  }

  ctx.restore();
}

function drawHarborWater(ctx, opts) {
  const { w, h, portX, portRight, bayW, waterY, waterRipples, trolleyX, time } = opts;

  const waterGrad = ctx.createLinearGradient(0, waterY, 0, h);
  waterGrad.addColorStop(0, 'rgba(11, 24, 42, 0.88)');
  waterGrad.addColorStop(1, 'rgba(4, 6, 11, 0.98)');
  ctx.fillStyle = waterGrad;
  ctx.fillRect(0, waterY, w, h - waterY);

  // Crisp Waterline Meniscus
  ctx.beginPath();
  ctx.moveTo(0, waterY);
  ctx.lineTo(w, waterY);
  strokeInk(ctx, PRUSSIAN, 1.6, 4);

  // Shimmering Sodium Coral & Telemetry Teal Horizontal Water Reflections (Zero dots!)
  for (let row = 0; row < 5; row++) {
    const wy = waterY + 10 + row * 12;
    if (wy > h - 34) break;
    const drift = Math.sin(time * 1.9 + row * 1.3) * 14;

    ctx.beginPath();
    for (let seg = 0; seg < NUM_BERTHS; seg++) {
      const sx = portX + (seg + 0.2) * bayW + drift * (row % 2 === 0 ? 1 : -0.7);
      const len = bayW * (0.48 - row * 0.05);
      ctx.moveTo(sx, wy);
      ctx.lineTo(sx + len, wy);
    }
    strokeInk(
      ctx,
      row === 0 ? 'rgba(69, 230, 212, 0.22)' : 'rgba(46, 104, 158, 0.22)',
      1.15,
      0
    );
  }

  // Warm Sodium Reflection Beneath Active Trolley
  ctx.beginPath();
  for (let i = 0; i < 3; i++) {
    const ry = waterY + 7 + i * 8;
    const span = 22 - i * 5 + Math.sin(time * 3.4 + i) * 4;
    ctx.moveTo(trolleyX - span, ry);
    ctx.lineTo(trolleyX + span, ry);
  }
  strokeInk(ctx, 'rgba(255, 120, 68, 0.34)', 1.3, 0);

  // Concentric Elliptical Drop Ripples
  for (const rp of waterRipples) {
    const rx = portX + (rp.col + 0.5) * bayW;
    ctx.save();
    ctx.globalAlpha = Math.max(0, rp.alpha);
    ctx.beginPath();
    ctx.ellipse(rx, waterY + 5, rp.r, rp.r * 0.22, 0, 0, Math.PI * 2);
    strokeInk(ctx, rp.color, 1.5, 6);
    ctx.restore();
  }
}
