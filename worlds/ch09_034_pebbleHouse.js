// worlds/ch09_034_pebbleHouse.js - #034 PEBBLE HOUSE (Chapter 09 • Curling Weight & Lanes)
// Nocturne Instrument Cinema v2: Scottish Granite Curling Hall & Concentric Target House.
// Palette: Glacial Ice (#8BE0F5) • Granite Ruby (#E84A5F) • House Gold (#F2C94C) on #05070C.
// Input Grammar (VELOCITY_TOUCH):
//   - Lane = frame.columnIndex(evt.note, 5) (lanes 0..4, shown as 1..5; center Button is lane 2 / marker 3)
//   - Weight = evt.dynamicTier:
//     - 'p'  (Soft Guard): slides to Guard Zone (row 1)
//     - 'mf' (Medium Draw): glides to Golden Button House (row 2) if unobstructed
//     - 'f'  (Hard Takeout): blasts any blocking stone out of that lane off the ice

import {
  INK,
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
  ice: '#8BE0F5',
  iceRgb: '139, 224, 245',
  ruby: '#E84A5F',
  rubyRgb: '232, 74, 95',
  gold: '#F2C94C',
  goldRgb: '242, 201, 76',
  ringBlue: '#3A8FD6',
  ringBlueRgb: '58, 143, 214',
  iceWhite: '#EBF7FC',
  granite: '#2C3446',
  graniteTop: '#45516B',
  cedar: '#1C161A',
};

const ENDS = [
  {
    name: 'Open Draw',
    budget: 5,
    rivals: [],
    caption: 'Throw medium force in middle lane 3 to rest on the gold button.',
  },
  {
    name: 'Center Takeout',
    budget: 5,
    rivals: [{ id: 'r1', lane: 2, row: 2.0 }],
    caption: 'Blast the ruby stone out of lane 3 with a hard press, then draw medium to the button.',
  },
  {
    name: 'Split-Guard Steal',
    budget: 5,
    rivals: [
      { id: 'r1', lane: 1, row: 1.35 },
      { id: 'r2', lane: 3, row: 1.35 },
    ],
    caption: 'Clear both ruby guards on lanes 2 and 4 with hard presses, then draw medium on lane 3.',
  },
];

function resolveTier(evt) {
  if (evt?.dynamicTier === 'p' || evt?.dynamicTier === 'mf' || evt?.dynamicTier === 'f') {
    return evt.dynamicTier;
  }
  const vel = evt?.velocity ?? 78;
  if (vel < 58) return 'p';
  if (vel <= 96) return 'mf';
  return 'f';
}

function pFromRow(row) {
  return clamp(0.92 - row * 0.34, -0.1, 0.96);
}

export const pebbleHouseWorld = {
  id: '034_pebble_house',
  number: 34,
  chapter: 9,
  slotInChapter: 2,
  title: 'PEBBLE HOUSE',
  subtitle: 'Granite Curling Hall',
  normalizationMode: 'VELOCITY_TOUCH',
  pacing: 'untimed',

  create() {
    let foley = null;
    let stageIdx = 0;
    let stonesLeft = 5;
    let rivals = [];
    let playerStones = [];
    let flyingOut = [];

    // Phase: 'AIM' | 'SLIDE' | 'RERACK' | 'ADVANCE' | 'CLEAR'
    let phase = 'AIM';
    let activeShot = null;
    let lastLane = 2;
    let lastTier = 'mf';
    let feedbackMsg = '';
    let feedbackTone = 'info'; // 'info' | 'warn' | 'good'

    let rerackTimer = 0;
    let advanceTimer = 0;
    let clearHold = 0;
    let time = 0;

    // Springs for tactile slide, collision recoil, and impact ring
    const slideRowSpring = new SmoothSpring(0, 145, 19);
    const slideSideSpring = new SmoothSpring(0, 175, 16);
    const impactBounceSpring = new SmoothSpring(0, 260, 16);

    function loadEnd(idx) {
      stageIdx = idx;
      const end = ENDS[idx];
      stonesLeft = end.budget;
      rivals = end.rivals.map((r) => ({ ...r }));
      playerStones = [];
      flyingOut = [];
      activeShot = null;
      phase = 'AIM';
      feedbackMsg = '';
      feedbackTone = 'info';
      rerackTimer = 0;
      advanceTimer = 0;
      slideRowSpring.snap(0);
      slideSideSpring.snap(0);
      impactBounceSpring.snap(0);
    }

    function findFirstBlocker(lane) {
      const candidates = [];
      for (const r of rivals) {
        if (r.lane === lane) candidates.push({ kind: 'rival', stone: r });
      }
      for (const p of playerStones) {
        if (p.lane === lane) candidates.push({ kind: 'player', stone: p });
      }
      candidates.sort((a, b) => a.stone.row - b.stone.row);
      return candidates[0] || null;
    }

    function launchFlyingStone(stone, kind, dirSign) {
      flyingOut.push({
        kind,
        lane: stone.lane,
        row: stone.row,
        vxLane: dirSign * 1.4,
        vRow: 2.8,
        age: 0,
        dur: 0.48,
      });
    }

    function finishSlide() {
      const shot = activeShot;
      activeShot = null;
      if (!shot) return;

      if (shot.outcome === 'GUARD' || shot.outcome === 'DRAW') {
        playerStones.push({
          id: `p_${Date.now()}_${stonesLeft}`,
          lane: shot.lane,
          row: shot.restRow,
        });
        if (shot.outcome === 'GUARD') {
          feedbackMsg = 'Soft p shot rested in the guard zone. Use mf to glide to the button.';
          feedbackTone = 'info';
        } else if (shot.lane !== 2) {
          feedbackMsg = `Stone settled in lane ${shot.lane + 1}. The gold button sits in lane 3.`;
          feedbackTone = 'info';
        }
      } else if (shot.outcome === 'OVERSHOOT') {
        feedbackMsg = 'Too heavy: an f throw rockets past the house. Use mf to stop on the button.';
        feedbackTone = 'warn';
      }

      const allRivalsCleared = rivals.length === 0;
      const hasButtonStone = playerStones.some((s) => s.lane === 2 && Math.abs(s.row - 2.0) < 0.16);

      if (allRivalsCleared && hasButtonStone) {
        foley?.playFossilPickup();
        feedbackMsg = '';
        if (stageIdx + 1 < ENDS.length) {
          phase = 'ADVANCE';
          advanceTimer = 0.78;
        } else {
          foley?.playWorldStinger('tabletop');
          phase = 'CLEAR';
          clearHold = 0.01;
        }
        return;
      }

      if (stonesLeft <= 0) {
        phase = 'RERACK';
        rerackTimer = 0.65;
        feedbackMsg = 'Out of stones. Re-racking the end.';
        feedbackTone = 'warn';
        foley?.playResetSoft();
        return;
      }

      phase = 'AIM';
    }

    return {
      init(env) {
        foley = env?.foley || null;
        clearHold = 0;
        time = 0;
        lastLane = 2;
        lastTier = 'mf';
        loadEnd(0);
      },

      resetRoom() {
        foley?.playResetSoft();
        loadEnd(stageIdx);
      },

      onInput(evt, frame) {
        if (!evt || evt.type !== 'noteOn') return;
        if (phase !== 'AIM' || clearHold > 0 || advanceTimer > 0) return;

        const lane = frame?.columnIndex
          ? frame.columnIndex(evt.note, 5)
          : clamp(Math.floor(((evt.note - 48) / 24) * 5), 0, 4);
        const tier = resolveTier(evt);

        stonesLeft = Math.max(0, stonesLeft - 1);
        lastLane = lane;
        lastTier = tier;
        feedbackMsg = '';
        foley?.playCurlingSlide(tier);

        const blocker = findFirstBlocker(lane);
        let outcome = 'DRAW';
        let targetRow = 2.0;
        let restRow = 2.0;
        let impactAtT = null;
        let slideDur = 0.52;
        let sideKick = 0;

        if (tier === 'p') {
          slideDur = 0.44;
          if (blocker && blocker.stone.row <= 1.2) {
            outcome = 'BUMP';
            targetRow = Math.max(0.35, blocker.stone.row - 0.16);
            restRow = Math.max(0.25, targetRow - 0.2);
            impactAtT = 0.62;
            sideKick = lane <= 2 ? -0.55 : 0.55;
          } else {
            outcome = 'GUARD';
            targetRow = 1.0;
            restRow = 1.0;
          }
        } else if (tier === 'mf') {
          slideDur = 0.52;
          if (blocker && blocker.stone.row <= 2.15) {
            outcome = 'BUMP';
            targetRow = Math.max(0.45, blocker.stone.row - 0.16);
            restRow = targetRow - 0.18;
            impactAtT = 0.64;
            sideKick = lane <= 2 ? -0.75 : 0.75;
          } else {
            outcome = 'DRAW';
            targetRow = 2.0;
            restRow = 2.0;
          }
        } else {
          // 'f' Hard Takeout
          slideDur = 0.38;
          if (blocker) {
            outcome = 'TAKEOUT';
            targetRow = blocker.stone.row;
            restRow = 2.85;
            impactAtT = clamp(blocker.stone.row / 2.65, 0.3, 0.78);
          } else {
            outcome = 'OVERSHOOT';
            targetRow = 2.85;
            restRow = 2.85;
          }
        }

        phase = 'SLIDE';
        slideRowSpring.snap(0);
        slideRowSpring.target = targetRow;
        slideSideSpring.snap(0);
        slideSideSpring.target = 0;
        impactBounceSpring.snap(0);

        activeShot = {
          lane,
          tier,
          outcome,
          blocker,
          targetRow,
          restRow,
          impactAtT,
          impactDone: false,
          sideKick,
          elapsed: 0,
          dur: slideDur,
        };
      },

      update(dt) {
        const step = Math.min(dt, 0.05);
        time += step;

        slideRowSpring.update(step);
        slideSideSpring.update(step);
        impactBounceSpring.update(step);

        for (let i = flyingOut.length - 1; i >= 0; i--) {
          const f = flyingOut[i];
          f.age += step;
          f.lane += f.vxLane * step;
          f.row += f.vRow * step;
          if (f.age >= f.dur) {
            flyingOut.splice(i, 1);
          }
        }

        if (clearHold > 0) {
          clearHold += step;
          if (clearHold >= 0.85) return { cleared: true };
          return null;
        }

        if (advanceTimer > 0) {
          advanceTimer -= step;
          if (advanceTimer <= 0) {
            loadEnd(stageIdx + 1);
          }
          return null;
        }

        if (phase === 'RERACK') {
          rerackTimer -= step;
          if (rerackTimer <= 0) {
            loadEnd(stageIdx);
          }
          return null;
        }

        if (phase === 'SLIDE' && activeShot) {
          activeShot.elapsed += step;
          const u = clamp(activeShot.elapsed / activeShot.dur, 0, 1);

          if (!activeShot.impactDone && activeShot.impactAtT !== null && u >= activeShot.impactAtT) {
            activeShot.impactDone = true;
            foley?.playGraniteClang();
            impactBounceSpring.snap(1);
            impactBounceSpring.target = 0;

            if (activeShot.outcome === 'TAKEOUT' && activeShot.blocker) {
              const b = activeShot.blocker;
              if (b.kind === 'rival') {
                rivals = rivals.filter((r) => r.id !== b.stone.id);
              } else {
                playerStones = playerStones.filter((p) => p.id !== b.stone.id);
              }
              launchFlyingStone(b.stone, b.kind, activeShot.lane <= 2 ? 1 : -1);
              slideRowSpring.target = activeShot.restRow;
            } else if (activeShot.outcome === 'BUMP') {
              slideRowSpring.target = activeShot.restRow;
              slideSideSpring.target = activeShot.sideKick;
              feedbackMsg = `Lane ${activeShot.lane + 1} is blocked. Blast the stone clear with a hard press.`;
              feedbackTone = 'warn';
            }
          }

          if (u >= 1) {
            finishSlide();
          }
        }

        return null;
      },

      render(ctx, w, h) {
        const end = ENDS[stageIdx];

        paintStageBackdrop(ctx, w, h, {
          spotX: w * 0.5,
          spotY: h * 0.34,
          spotR: Math.max(w, h) * 0.68,
          spotColor: 'rgba(48, 96, 134, 0.24)',
        });

        const cx = w * 0.5;
        const sheetTopY = Math.round(h * 0.14);
        const sheetBotY = Math.round(h * 0.80);
        const topHalfW = Math.min(w * 0.23, 240);
        const botHalfW = Math.min(w * 0.36, 390);

        const geom = {
          cx,
          sheetTopY,
          sheetBotY,
          topHalfW,
          botHalfW,
          yAtP: (p) => lerp(sheetTopY, sheetBotY, p),
          halfWAtP: (p) => lerp(topHalfW, botHalfW, p),
          laneX: (laneF, p) => {
            const norm = (laneF - 2) / 2.45;
            return cx + norm * lerp(topHalfW, botHalfW, p);
          },
          stoneScale: (p) => lerp(0.68, 1.08, p) * clamp(Math.min(w / 920, h / 600), 0.72, 1.15),
        };

        // 1. Perspective Ice Sheet, Cedar Sideboards, Hog Lines & Guard Zone
        drawIceSheet(ctx, geom, w, h);

        // 2. Concentric Target House Rings & Golden Button
        drawTargetHouse(ctx, geom, rivals.length === 0, time);

        // 3. Lane Guides & Bottom Lane Markers (1..5)
        drawLaneMarkers(ctx, geom, lastLane, phase);

        // 4. Settled Rival & Player Stones (sorted back-to-front by row descending)
        const settled = [
          ...rivals.map((r) => ({ ...r, kind: 'rival' })),
          ...playerStones.map((p) => ({ ...p, kind: 'player' })),
        ].sort((a, b) => b.row - a.row);

        for (const st of settled) {
          const p = pFromRow(st.row);
          const sx = geom.laneX(st.lane, p);
          const sy = geom.yAtP(p);
          const sc = geom.stoneScale(p);
          drawCurlingStone(ctx, sx, sy, sc, st.kind, time, st.kind === 'rival');
        }

        // 5. Flying Knocked-Out Stones
        for (const f of flyingOut) {
          const alpha = clamp(1 - f.age / f.dur, 0, 1);
          const p = pFromRow(f.row);
          const fx = geom.laneX(f.lane, p);
          const fy = geom.yAtP(p);
          const sc = geom.stoneScale(p);
          ctx.save();
          ctx.globalAlpha = alpha;
          drawCurlingStone(ctx, fx, fy, sc, f.kind, time, false);
          ctx.restore();
        }

        // 6. Active Sliding Stone & Sweeping Ice Shimmer Trails
        if (phase === 'SLIDE' && activeShot) {
          const curRow = slideRowSpring.value;
          const p = pFromRow(curRow);
          if (p > -0.08) {
            const sx = geom.laneX(activeShot.lane + slideSideSpring.value, p);
            const sy = geom.yAtP(p);
            const sc = geom.stoneScale(p);
            const u = clamp(activeShot.elapsed / activeShot.dur, 0, 1);
            drawSweepingTrails(ctx, geom, activeShot.lane, curRow, sx, sy, sc, activeShot.tier, u, time);
            drawCurlingStone(ctx, sx, sy, sc, 'player', time, false, true);
          }
        }

        // Impact shockwave arc on stone-on-stone clack
        if (impactBounceSpring.value > 0.04 && activeShot?.blocker) {
          const bp = pFromRow(activeShot.blocker.stone.row);
          const bx = geom.laneX(activeShot.lane, bp);
          const by = geom.yAtP(bp);
          const alpha = clamp(impactBounceSpring.value, 0, 1);
          const rad = (14 + (1 - alpha) * 28) * geom.stoneScale(bp);
          ctx.save();
          ctx.globalAlpha = alpha;
          ctx.beginPath();
          ctx.arc(bx, by, rad, 0, Math.PI * 2);
          strokeInk(ctx, PAL.gold, 2.0, 10);
          ctx.restore();
        }

        // 7. Side Status Plaques: Stone Budget + Shot Weight Gauge
        const sideW = Math.round(134 * clamp(w / 960, 0.78, 1.06));
        drawStoneBudgetPlaque(ctx, 24, Math.round(h * 0.25), sideW, stonesLeft, end.budget);
        drawWeightGaugePlaque(
          ctx,
          w - sideW - 24,
          Math.round(h * 0.25),
          sideW,
          lastTier,
          lastLane,
          phase
        );

        // 8. Top-left header & top-right stage diamonds
        drawStageHeader(
          ctx,
          28,
          32,
          `End ${stageIdx + 1} of ${ENDS.length}  |  ${end.name}`,
          PAL.ice
        );
        drawStageDiamonds(ctx, w - 44, 32, ENDS.length, stageIdx, PAL.gold);

        // 9. Bottom plain-English caption
        let captionText = feedbackMsg || end.caption;
        let captionAccent = feedbackTone === 'warn' ? PAL.ruby : PAL.ice;
        if (phase === 'ADVANCE') {
          captionText = `${end.name} scored on the gold button. Sweeping for the next end.`;
          captionAccent = PAL.gold;
        } else if (phase === 'CLEAR') {
          captionText = 'All three ends scored on the button.';
          captionAccent = PAL.gold;
        }

        drawStageCaption(ctx, w, h, captionText, {
          color: INK.chalkSoft,
          accent: captionAccent,
        });
      },

      getPianoSpec() {
        return {
          range: [48, 72],
          showVelocity: true,
          zones: [
            { fromNote: 48, toNote: 52, label: '1', color: INK.slate },
            { fromNote: 53, toNote: 57, label: '2', color: INK.cyan },
            { fromNote: 58, toNote: 62, label: '3', color: INK.amber },
            { fromNote: 63, toNote: 67, label: '4', color: INK.cyan },
            { fromNote: 68, toNote: 72, label: '5', color: INK.slate },
          ],
        };
      },

      destroy() {},
    };
  },
};

function drawIceSheet(ctx, geom) {
  const { cx, sheetTopY, sheetBotY, topHalfW, botHalfW, yAtP, halfWAtP } = geom;

  // Cedar side-boards outer bevel
  ctx.beginPath();
  ctx.moveTo(cx - topHalfW - 10, sheetTopY - 8);
  ctx.lineTo(cx + topHalfW + 10, sheetTopY - 8);
  ctx.lineTo(cx + botHalfW + 14, sheetBotY + 8);
  ctx.lineTo(cx - botHalfW - 14, sheetBotY + 8);
  ctx.closePath();
  ctx.fillStyle = PAL.cedar;
  ctx.fill();
  strokeInk(ctx, 'rgba(139, 224, 245, 0.26)', 1.5, 0);

  // Translucent Glacial Ice Sheet surface
  ctx.beginPath();
  ctx.moveTo(cx - topHalfW, sheetTopY);
  ctx.lineTo(cx + topHalfW, sheetTopY);
  ctx.lineTo(cx + botHalfW, sheetBotY);
  ctx.lineTo(cx - botHalfW, sheetBotY);
  ctx.closePath();

  const iceGrad = ctx.createLinearGradient(cx, sheetTopY, cx, sheetBotY);
  iceGrad.addColorStop(0, 'rgba(20, 34, 52, 0.92)');
  iceGrad.addColorStop(0.45, 'rgba(15, 25, 40, 0.88)');
  iceGrad.addColorStop(1, 'rgba(10, 16, 28, 0.94)');
  ctx.fillStyle = iceGrad;
  ctx.fill();
  strokeInk(ctx, 'rgba(139, 224, 245, 0.44)', 1.6, 4);

  // Backline (p = 0.08), Tee Line (p = 0.24), Guard Zone band (p = 0.58), Hog Line (p = 0.74)
  const lines = [
    { p: 0.08, color: 'rgba(139, 224, 245, 0.28)', width: 1.2 },
    { p: 0.24, color: 'rgba(139, 224, 245, 0.34)', width: 1.2 },
    { p: 0.74, color: 'rgba(232, 74, 95, 0.55)', width: 2.2 },
  ];
  for (const ln of lines) {
    const y = yAtP(ln.p);
    const hw = halfWAtP(ln.p);
    ctx.beginPath();
    ctx.moveTo(cx - hw, y);
    ctx.lineTo(cx + hw, y);
    strokeInk(ctx, ln.color, ln.width, 0);
  }

  // Subtle Guard Zone (row 1, p = 0.58) guide line
  const guardY = yAtP(pFromRow(1.0));
  const guardHW = halfWAtP(pFromRow(1.0));
  ctx.save();
  ctx.setLineDash([5, 6]);
  ctx.beginPath();
  ctx.moveTo(cx - guardHW * 0.9, guardY);
  ctx.lineTo(cx + guardHW * 0.9, guardY);
  strokeInk(ctx, 'rgba(139, 224, 245, 0.26)', 1.1, 0);
  ctx.restore();

  ctx.save();
  ctx.font = '500 9.5px "IBM Plex Mono", monospace';
  ctx.fillStyle = 'rgba(139, 224, 245, 0.46)';
  ctx.textAlign = 'right';
  ctx.textBaseline = 'middle';
  ctx.fillText('Guard', cx - guardHW * 0.93, guardY);
  ctx.fillText('Hog', cx - halfWAtP(0.74) * 0.93, yAtP(0.74));
  ctx.restore();
}

function drawTargetHouse(ctx, geom, buttonReady, time) {
  const { cx, sheetTopY, sheetBotY, halfWAtP, yAtP } = geom;
  const pHouse = pFromRow(2.0);
  const hy = yAtP(pHouse);
  const rxOuter = halfWAtP(pHouse) * 0.76;
  const ryOuter = (sheetBotY - sheetTopY) * 0.14;

  drawLightPool(ctx, cx, hy, rxOuter * 1.4, PAL.iceRgb, 0.12);

  // Outer Blue ring (12-foot)
  ctx.beginPath();
  ctx.ellipse(cx, hy, rxOuter, ryOuter, 0, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(58, 143, 214, 0.26)';
  ctx.fill();
  strokeInk(ctx, PAL.ringBlue, 1.8, 6);

  // Inner White ring (8-foot)
  ctx.beginPath();
  ctx.ellipse(cx, hy, rxOuter * 0.66, ryOuter * 0.66, 0, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(235, 247, 252, 0.14)';
  ctx.fill();
  strokeInk(ctx, 'rgba(235, 247, 252, 0.65)', 1.4, 2);

  // Inner Ruby ring (4-foot)
  ctx.beginPath();
  ctx.ellipse(cx, hy, rxOuter * 0.36, ryOuter * 0.36, 0, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(232, 74, 95, 0.16)';
  ctx.fill();
  strokeInk(ctx, 'rgba(232, 74, 95, 0.55)', 1.3, 0);

  // Golden Button at dead center
  const pulse = buttonReady ? 0.5 + 0.5 * Math.sin(time * 4.5) : 0.2;
  drawLightPool(ctx, cx, hy, rxOuter * 0.42, PAL.goldRgb, 0.18 + pulse * 0.16);
  ctx.beginPath();
  ctx.ellipse(cx, hy, rxOuter * 0.15, ryOuter * 0.16, 0, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(242, 201, 76, 0.45)';
  ctx.fill();
  strokeInk(ctx, PAL.gold, 1.8, 8);
}

function drawLaneMarkers(ctx, geom, lastLane, phase) {
  const { yAtP, laneX } = geom;
  const pTop = 0.08;
  const pBot = 0.92;

  for (let lane = 0; lane < 5; lane++) {
    const isCenter = lane === 2;
    const isActive = lane === lastLane && phase === 'SLIDE';

    // Subtle converging lane guide groove
    ctx.save();
    ctx.setLineDash([3, 7]);
    ctx.beginPath();
    ctx.moveTo(laneX(lane, pTop), yAtP(pTop));
    ctx.lineTo(laneX(lane, pBot), yAtP(pBot));
    strokeInk(
      ctx,
      isActive ? PAL.ice : isCenter ? 'rgba(242, 201, 76, 0.24)' : 'rgba(139, 224, 245, 0.14)',
      isActive ? 1.5 : 1.0,
      0
    );
    ctx.restore();

    // Bottom lane pill marker (1..5)
    const mx = laneX(lane, 0.985);
    const my = yAtP(0.985) + 18;
    const r = 11.5;

    ctx.beginPath();
    ctx.arc(mx, my, r, 0, Math.PI * 2);
    ctx.fillStyle = isActive
      ? 'rgba(139, 224, 245, 0.24)'
      : isCenter
      ? 'rgba(242, 201, 76, 0.12)'
      : 'rgba(9, 13, 22, 0.86)';
    ctx.fill();
    strokeInk(
      ctx,
      isActive ? PAL.ice : isCenter ? PAL.gold : 'rgba(139, 224, 245, 0.35)',
      isActive || isCenter ? 1.5 : 1.1,
      isActive ? 6 : 0
    );

    ctx.save();
    ctx.font = '600 11px "IBM Plex Mono", monospace';
    ctx.fillStyle = isActive ? PAL.ice : isCenter ? PAL.gold : INK.chalkSoft;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(String(lane + 1), mx, my + 0.5);
    ctx.restore();
  }
}

function drawCurlingStone(ctx, x, y, scale, kind, time, targetPulse = false, isActive = false) {
  const rx = 21 * scale;
  const ry = 12 * scale;
  const height = 8.5 * scale;
  const isRival = kind === 'rival';

  ctx.save();
  ctx.translate(x, y);

  if (targetPulse) {
    const p = 0.5 + 0.5 * Math.sin(time * 5.2);
    ctx.beginPath();
    ctx.ellipse(0, 0, rx * (1.28 + p * 0.12), ry * (1.35 + p * 0.12), 0, 0, Math.PI * 2);
    strokeInk(ctx, 'rgba(232, 74, 95, 0.55)', 1.4, 6);
  }

  // Soft ice reflection shadow underneath stone
  ctx.fillStyle = 'rgba(0, 0, 0, 0.45)';
  ctx.beginPath();
  ctx.ellipse(0, 2.5 * scale, rx * 1.04, ry * 0.96, 0, 0, Math.PI * 2);
  ctx.fill();

  // Granite lower chamfered running band
  ctx.beginPath();
  ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
  ctx.fillStyle = PAL.granite;
  ctx.fill();
  strokeInk(ctx, isRival ? 'rgba(232, 74, 95, 0.6)' : 'rgba(139, 224, 245, 0.6)', 1.4, 0);

  // Polished upper granite dome
  ctx.beginPath();
  ctx.ellipse(0, -height, rx * 0.9, ry * 0.88, 0, 0, Math.PI * 2);
  fillLuminousShape(ctx, {
    cx: -rx * 0.25,
    cy: -height - ry * 0.2,
    radius: rx * 1.1,
    strokeColor: isRival ? PAL.ruby : isActive ? PAL.ice : PAL.gold,
    innerRgb: isRival ? PAL.rubyRgb : PAL.goldRgb,
    coreAlpha: isRival ? 0.32 : 0.28,
    edgeAlpha: 0.08,
    lineWidth: 1.6,
    glow: isActive ? 10 : 6,
  });

  // Turned metal gooseneck handle resting along top crown
  ctx.beginPath();
  ctx.moveTo(-rx * 0.25, -height - 2 * scale);
  ctx.quadraticCurveTo(0, -height - 9 * scale, rx * 0.36, -height - 4 * scale);
  strokeInk(ctx, isRival ? PAL.ruby : PAL.gold, 2.5 * scale, 4);

  ctx.restore();
}

function drawSweepingTrails(ctx, geom, lane, curRow, sx, sy, sc, tier, u, time) {
  // Curved broom-polished ice sheen trails behind the sliding stone (zero dust dots)
  const trailCount = tier === 'f' ? 3 : 2;
  const wakeStartRow = Math.max(0.05, curRow - 0.55);
  const pWake = pFromRow(wakeStartRow);
  const wx = geom.laneX(lane, pWake);
  const wy = geom.yAtP(pWake);

  for (let i = 0; i < trailCount; i++) {
    const offset = (i - (trailCount - 1) * 0.5) * 9 * sc;
    const wave = Math.sin(time * 24 + i * 2.1) * 4 * sc;
    ctx.beginPath();
    ctx.moveTo(wx + offset, wy);
    ctx.quadraticCurveTo((wx + sx) * 0.5 + offset + wave, (wy + sy) * 0.5, sx + offset, sy + 4 * sc);
    strokeInk(ctx, tier === 'f' ? 'rgba(242, 201, 76, 0.42)' : 'rgba(139, 224, 245, 0.38)', 1.5, 4);
  }

  // Animated twin sweeping brooms gliding just ahead of the stone
  if (u < 0.92) {
    const sweep = Math.sin(time * 26) * 14 * sc;
    for (const side of [-1, 1]) {
      const headX = sx + side * 20 * sc + sweep * 0.5;
      const headY = sy - 16 * sc;
      ctx.beginPath();
      ctx.moveTo(headX + side * 24 * sc, headY - 24 * sc);
      ctx.lineTo(headX, headY);
      strokeInk(ctx, 'rgba(242, 244, 248, 0.48)', 1.6, 0);

      ctx.beginPath();
      ctx.moveTo(headX - 8 * sc, headY);
      ctx.lineTo(headX + 8 * sc, headY);
      strokeInk(ctx, PAL.ice, 3.0 * sc, 4);
    }
  }
}

function drawStoneBudgetPlaque(ctx, x, y, w, stonesLeft, budget) {
  const h = 116;
  drawTechFrame(ctx, x, y, w, h, 'rgba(139, 224, 245, 0.3)', 'rgba(9, 13, 22, 0.84)', 0);

  ctx.save();
  ctx.font = '600 10.5px "IBM Plex Mono", monospace';
  ctx.fillStyle = PAL.ice;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('Stones Left', x + w * 0.5, y + 16);

  // Draw mini turned-stone medallions for the 5-stone budget
  for (let i = 0; i < budget; i++) {
    const row = Math.floor(i / 3);
    const col = i % 3;
    const colsInRow = row === 0 ? 3 : 2;
    const rowW = colsInRow * 28;
    const px = x + w * 0.5 - rowW * 0.5 + col * 28 + 14;
    const py = y + 48 + row * 32;
    const avail = i < stonesLeft;

    ctx.beginPath();
    ctx.ellipse(px, py, 9.5, 6.5, 0, 0, Math.PI * 2);
    ctx.fillStyle = avail ? 'rgba(242, 201, 76, 0.3)' : 'rgba(38, 45, 61, 0.28)';
    ctx.fill();
    strokeInk(ctx, avail ? PAL.gold : INK.dim, 1.4, avail ? 4 : 0);

    if (avail) {
      ctx.beginPath();
      ctx.moveTo(px - 3, py - 2);
      ctx.lineTo(px + 3, py - 2);
      strokeInk(ctx, PAL.gold, 1.5, 0);
    }
  }
  ctx.restore();
}

function drawWeightGaugePlaque(ctx, x, y, w, lastTier, lastLane, phase) {
  const h = 136;
  drawTechFrame(ctx, x, y, w, h, 'rgba(242, 201, 76, 0.3)', 'rgba(9, 13, 22, 0.84)', 0);

  ctx.save();
  ctx.font = '600 10.5px "IBM Plex Mono", monospace';
  ctx.fillStyle = PAL.gold;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('Throw Weight', x + w * 0.5, y + 16);

  const items = [
    { tier: 'f', label: 'Hard', role: 'Takeout', color: PAL.ruby, ry: y + 46 },
    { tier: 'mf', label: 'Med', role: 'Draw', color: PAL.gold, ry: y + 76 },
    { tier: 'p', label: 'Soft', role: 'Guard', color: PAL.ice, ry: y + 106 },
  ];

  for (const it of items) {
    const active = lastTier === it.tier && phase === 'SLIDE';
    if (active) {
      ctx.beginPath();
      ctx.roundRect(x + 10, it.ry - 12, w - 20, 24, 5);
      ctx.fillStyle = 'rgba(242, 201, 76, 0.14)';
      ctx.fill();
      strokeInk(ctx, it.color, 1.2, 4);
    }

    ctx.textAlign = 'left';
    ctx.font = '600 11px "IBM Plex Mono", monospace';
    ctx.fillStyle = active ? it.color : INK.chalkSoft;
    ctx.fillText(it.label, x + 16, it.ry);

    ctx.textAlign = 'right';
    ctx.font = '500 10.5px "IBM Plex Mono", monospace';
    ctx.fillStyle = active ? it.color : INK.chalkDim;
    ctx.fillText(it.role, x + w - 16, it.ry);
  }

  ctx.restore();
}
