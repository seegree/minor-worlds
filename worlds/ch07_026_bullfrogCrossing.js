// worlds/ch07_026_bullfrogCrossing.js — #026 BULLFROG CROSSING (Chapter 07 • Familiar Classic + Twist)
// Nocturne Instrument Cinema v2: Ukiyo-e Nocturnal Lotus Pond, Drift Logs & Firefly Tally Loops.
// Palette: Lotus Jade (#38BD85) • Edo Koi Vermilion (#F25F46) • Rippling Moon-Silver (#C8DCF0) on #05070C.
// Input Grammar (LOCAL_RELATIVE):
//   - Hold any 2 keys: crouch & aim parabolic trajectory ribbon +1..+7 pads ahead (Math.round(caliperSpan)).
//   - Release both keys (heldCount === 0): launch parabolic leap within the 3-Hop Firefly Budget!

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
  drawStageCaption,
  drawStageDiamonds,
} from '../engine/lineArt.js';

const PAL = {
  jade: '#38BD85',
  jadeRgb: '56, 189, 133',
  vermilion: '#F25F46',
  vermilionRgb: '242, 95, 70',
  silver: '#C8DCF0',
  silverRgb: '200, 220, 240',
  rose: '#FF6B8B',
  roseRgb: '255, 107, 139',
  gold: '#F5C451',
  goldRgb: '245, 196, 81',
  cedar: '#C98A55',
  cedarRgb: '201, 138, 85',
};

const MAX_HOPS = 3;

const PONDS = [
  {
    // Pond 0 (Goal = 11, 3 Hops):
    // Greedy +7 hits Vermilion Pike at 7! Plan 3-hop chain: 0 --(+3)--> 3 --(+5)--> 8 --(+3)--> 11
    // (or 0 --(+2)--> 2 --(+6)--> 8 --(+3)--> 11).
    goal: 11,
    safePads: [2, 3, 8],
    driftLog: null,
    koiSwitchPad: null,
    requiresKoiSwitch: false,
    pikes: [5, 7, 10],
  },
  {
    // Pond 1 (Goal = 12, 3 Hops — Downstream Drift Log!):
    // Landing on Cedar Drift Log at 3 glides +2 downstream to 5:
    // 0 --(+3)--> 3~>5 --(+3)--> 8 --(+4)--> 12!
    goal: 12,
    safePads: [8, 10],
    driftLog: { from: 3, to: 5 },
    koiSwitchPad: null,
    requiresKoiSwitch: false,
    pikes: [4, 6, 9, 11],
  },
  {
    // Pond 2 (Goal = 13, 3 Hops — Koi Switch + Drift Log!):
    // Pad 5 awakens the Golden Koi to bloom the Rose Lotus at 13; Cedar Drift Log at 7 glides +2 to 9:
    // 0 --(+5)--> 5 --(+2)--> 7~>9 --(+4)--> 13!
    goal: 13,
    safePads: [2, 5],
    driftLog: { from: 7, to: 9 },
    koiSwitchPad: 5,
    requiresKoiSwitch: true,
    pikes: [3, 6, 11],
  },
];

export const bullfrogCrossingWorld = {
  id: '026_bullfrog_crossing',
  number: 26,
  chapter: 7,
  slotInChapter: 2,
  title: 'BULLFROG CROSSING',
  subtitle: 'Nocturne Lotus Pond',
  normalizationMode: 'LOCAL_RELATIVE',
  pacing: 'untimed',

  create() {
    let foley = null;
    let pondIdx = 0;

    // Phase: 'AIM' | 'LEAP' | 'DRIFT' | 'SPLASH' | 'ADVANCE' | 'CLEAR'
    let phase = 'AIM';
    let frogPad = 0;
    let hopsLeft = MAX_HOPS;
    let aimSpan = 0;

    let leapFrom = 0;
    let leapTo = 0;
    let leapSpan = 1;
    let leapT = 0;
    let leapDur = 0.36;

    let logDrifted = false;
    let driftT = 0;
    const DRIFT_DUR = 0.36;

    let koiSwitched = false;
    let splashTimer = 0;
    const SPLASH_DUR = 0.4;
    let splashPikeSlot = -1;

    let advanceTimer = 0;
    let clearHold = 0;
    let time = 0;

    // Springs & procedural water rings
    const crouchSpring = new SmoothSpring(0, 240, 20);
    const arcSpanSpring = new SmoothSpring(1, 250, 22);
    const logXSpring = new SmoothSpring(0, 180, 20);
    const logDipSpring = new SmoothSpring(0, 210, 15);
    const bloomSpring = new SmoothSpring(1, 160, 16);
    const koiSwimSpring = new SmoothSpring(0, 110, 16);
    const pikeSnapSpring = new SmoothSpring(0, 280, 15);
    let padDipSprings = [];
    let ripples = [];
    let releasedFireflies = [];

    function spawnRipple(slot, maxR = 34, color = PAL.silver, rings = 2) {
      for (let i = 0; i < rings; i++) {
        ripples.push({
          slot,
          r: 6 + i * 7,
          maxR: maxR + i * 11,
          alpha: 0.88 - i * 0.2,
          color,
        });
      }
    }

    function loadPond(idx) {
      pondIdx = idx;
      const p = PONDS[idx];
      phase = 'AIM';
      frogPad = 0;
      hopsLeft = MAX_HOPS;
      aimSpan = 0;
      leapT = 0;
      logDrifted = false;
      driftT = 0;
      koiSwitched = !p.requiresKoiSwitch;
      splashTimer = 0;
      splashPikeSlot = -1;
      advanceTimer = 0;

      crouchSpring.snap(0);
      arcSpanSpring.snap(1);
      logXSpring.snap(p.driftLog ? p.driftLog.from : 0);
      logDipSpring.snap(0);
      bloomSpring.snap(p.requiresKoiSwitch ? 0.16 : 1);
      koiSwimSpring.snap(p.requiresKoiSwitch ? 0 : 1);
      pikeSnapSpring.snap(0);

      padDipSprings = Array.from({ length: p.goal + 3 }, () => new SmoothSpring(0, 210, 14));
      ripples = [];
      releasedFireflies = [];
      spawnRipple(0, 26, PAL.jade, 1);
    }

    function triggerSplash(slot, isPike = false) {
      phase = 'SPLASH';
      splashTimer = SPLASH_DUR;
      splashPikeSlot = isPike ? slot : -1;
      if (isPike) {
        pikeSnapSpring.snap(1);
        pikeSnapSpring.target = 0;
      }
      spawnRipple(slot, 40, isPike ? PAL.vermilion : PAL.silver, 3);
      foley?.playWaterBallast(false);
      foley?.playResetSoft();
    }

    function resolveLanding() {
      const p = PONDS[pondIdx];
      frogPad = leapTo;

      // 1. Overshot pond or missed into open water?
      if (frogPad < 0 || frogPad > p.goal) {
        triggerSplash(clamp(frogPad, 0, p.goal + 1), false);
        return;
      }

      // 2. Blooming Rose Lotus Goal!
      if (frogPad === p.goal) {
        if (p.requiresKoiSwitch && !koiSwitched) {
          // Landed on closed lotus bud before activating Koi Switch!
          triggerSplash(frogPad, false);
          return;
        }
        padDipSprings[frogPad]?.kick(16);
        spawnRipple(frogPad, 46, PAL.rose, 3);
        foley?.playFossilPickup();
        if (pondIdx + 1 < PONDS.length) {
          phase = 'ADVANCE';
          advanceTimer = 0.52;
        } else {
          foley?.playWorldStinger('tabletop');
          phase = 'CLEAR';
          clearHold = 0.01;
        }
        return;
      }

      // 3. Downstream Cedar Drift Log!
      if (p.driftLog && !logDrifted && frogPad === p.driftLog.from) {
        logDipSpring.kick(14);
        spawnRipple(frogPad, 34, PAL.cedar, 2);
        foley?.playWaterBallast(false);
        phase = 'DRIFT';
        driftT = 0;
        return;
      }

      // 4. Safe Jade / Koi-Switch Lotus Pad (or already-docked Drift Log)!
      const onDockedLog = p.driftLog && logDrifted && frogPad === p.driftLog.to;
      const onSafePad = frogPad === 0 || p.safePads.includes(frogPad) || onDockedLog;

      if (onSafePad) {
        padDipSprings[frogPad]?.kick(13);
        spawnRipple(
          frogPad,
          34,
          frogPad === p.koiSwitchPad ? PAL.gold : PAL.jade,
          2
        );

        if (p.koiSwitchPad === frogPad && !koiSwitched) {
          koiSwitched = true;
          bloomSpring.target = 1;
          koiSwimSpring.target = 1;
          spawnRipple(p.goal, 38, PAL.gold, 2);
          foley?.playFossilPickup();
        } else {
          foley?.playSurfaceStep(frogPad / Math.max(1, p.goal));
        }

        if (hopsLeft <= 0) {
          // Exhausted 3-Hop Firefly Budget short of the Rose Lotus Goal
          triggerSplash(frogPad, false);
        } else {
          phase = 'AIM';
        }
        return;
      }

      // 5. Lurking Vermilion Pike or Open Dark Water!
      const hitPike = p.pikes.includes(frogPad);
      triggerSplash(frogPad, hitPike);
    }

    function launchLeap() {
      leapFrom = frogPad;
      leapSpan = aimSpan;
      leapTo = frogPad + aimSpan;
      aimSpan = 0;

      const spentIdx = MAX_HOPS - hopsLeft;
      hopsLeft = Math.max(0, hopsLeft - 1);
      releasedFireflies.push({ idx: spentIdx, life: 0 });

      crouchSpring.target = 0;
      if (padDipSprings[frogPad]) {
        padDipSprings[frogPad].target = 0;
        padDipSprings[frogPad].kick(11);
      }
      if (PONDS[pondIdx].driftLog && logDrifted && frogPad === PONDS[pondIdx].driftLog.to) {
        logDipSpring.kick(10);
      }

      spawnRipple(frogPad, 30, PAL.silver, 2);
      foley?.playWaterBallast(true);

      phase = 'LEAP';
      leapT = 0;
      leapDur = 0.3 + leapSpan * 0.024;
    }

    function syncInputFrame(frame) {
      if (!frame || phase !== 'AIM' || clearHold > 0 || advanceTimer > 0) return;
      const heldCount = frame.heldCount ?? 0;
      const rawSpan = frame.caliperSpan;

      if (heldCount >= 2 && rawSpan !== null && rawSpan !== undefined) {
        const nextAim = clamp(Math.round(rawSpan), 1, 7);
        if (nextAim !== aimSpan) {
          aimSpan = nextAim;
          arcSpanSpring.target = aimSpan;
          foley?.playCaliperSnap(aimSpan);
        }
        crouchSpring.target = 0.36 + (aimSpan / 7) * 0.64;
        if (padDipSprings[frogPad]) {
          padDipSprings[frogPad].target = 2.5 + aimSpan * 0.45;
        }
      } else if (heldCount === 0 && aimSpan > 0) {
        launchLeap();
      }
    }

    return {
      init(env) {
        foley = env?.foley || null;
        clearHold = 0;
        time = 0;
        loadPond(0);
      },

      resetRoom() {
        foley?.playResetSoft();
        loadPond(pondIdx);
      },

      onInput(_evt, frame) {
        syncInputFrame(frame);
      },

      update(dt, frame) {
        time += dt;
        syncInputFrame(frame);

        if (phase === 'AIM' && aimSpan === 0) {
          crouchSpring.target = 0;
          if (padDipSprings[frogPad]) padDipSprings[frogPad].target = 0;
        }

        crouchSpring.update(dt);
        arcSpanSpring.update(dt);
        logXSpring.update(dt);
        logDipSpring.update(dt);
        bloomSpring.update(dt);
        koiSwimSpring.update(dt);
        pikeSnapSpring.update(dt);
        for (const sp of padDipSprings) sp.update(dt);

        for (let i = ripples.length - 1; i >= 0; i--) {
          const rp = ripples[i];
          rp.r = lerp(rp.r, rp.maxR, Math.min(1, dt * 5.2));
          rp.alpha -= dt * 1.45;
          if (rp.alpha <= 0) ripples.splice(i, 1);
        }

        for (let i = releasedFireflies.length - 1; i >= 0; i--) {
          releasedFireflies[i].life += dt;
          if (releasedFireflies[i].life >= 0.9) releasedFireflies.splice(i, 1);
        }

        if (clearHold > 0) {
          clearHold += dt;
          if (clearHold >= 0.85) return { cleared: true };
          return null;
        }

        if (advanceTimer > 0) {
          advanceTimer -= dt;
          if (advanceTimer <= 0) {
            loadPond(pondIdx + 1);
          }
          return null;
        }

        if (phase === 'LEAP') {
          leapT = Math.min(1, leapT + dt / leapDur);
          if (leapT >= 1) {
            resolveLanding();
          }
        } else if (phase === 'DRIFT') {
          const dLog = PONDS[pondIdx].driftLog;
          driftT = Math.min(1, driftT + dt / DRIFT_DUR);
          const ease = driftT < 0.5 ? 2 * driftT * driftT : 1 - Math.pow(-2 * driftT + 2, 2) / 2;
          const curSlot = lerp(dLog.from, dLog.to, ease);
          logXSpring.snap(curSlot);

          if (driftT >= 1) {
            logDrifted = true;
            frogPad = dLog.to;
            logXSpring.snap(dLog.to);
            logDipSpring.kick(7);
            spawnRipple(dLog.to, 32, PAL.silver, 2);
            foley?.playSurfaceStep(dLog.to / PONDS[pondIdx].goal);

            if (hopsLeft <= 0) {
              triggerSplash(frogPad, false);
            } else {
              phase = 'AIM';
            }
          }
        } else if (phase === 'SPLASH') {
          splashTimer -= dt;
          if (splashTimer <= 0) {
            loadPond(pondIdx);
          }
        }

        return null;
      },

      render(ctx, w, h) {
        const p = PONDS[pondIdx];
        paintStageBackdrop(ctx, w, h, {
          spotX: w * 0.5,
          spotY: h * 0.52,
          spotColor: 'rgba(36, 98, 92, 0.28)',
        });

        const bankX = Math.max(76, w * 0.1);
        const goalX = Math.min(w - 72, w * 0.9);
        const slotStep = (goalX - bankX) / p.goal;
        const pondY = Math.floor(h * 0.6);

        const slotX = (s) => bankX + s * slotStep;
        const slotBaseY = (s) =>
          s === 0 || s === p.goal ? pondY : pondY + Math.sin(s * 1.9 + pondIdx) * 4;

        // 1. UKIYO-E MIRROR WATER SHEEN, CYPRESS ZIGZAG BRIDGE (TOP-RIGHT) & DISTANT REEDS
        drawNocturnePondAtmosphere(ctx, w, h, pondY, time);
        drawYatsuhashiZigzagBridge(ctx, w, h, pondY);

        // 2. SUBMERGED GOLDEN KOI THREAD (Pond 2 Switch -> Goal) & SINUOUS PIKE SILHOUETTES
        if (p.koiSwitchPad !== null) {
          drawGoldenKoiSwitchThread(
            ctx,
            slotX(p.koiSwitchPad),
            slotBaseY(p.koiSwitchPad),
            slotX(p.goal),
            slotBaseY(p.goal),
            koiSwimSpring.value,
            time
          );
        }

        for (const pk of p.pikes) {
          const snapAmt = splashPikeSlot === pk ? pikeSnapSpring.value : 0;
          drawSubmergedPike(ctx, slotX(pk), slotBaseY(pk), slotStep, snapAmt, time, pk);
        }

        // 3. INTEGER WATER COORDINATE MARKERS (Delicate moon-silver meniscus ticks on open water)
        for (let s = 1; s < p.goal; s++) {
          const isPad = p.safePads.includes(s);
          const isLogStart = p.driftLog && s === p.driftLog.from;
          const isLogEnd = p.driftLog && s === p.driftLog.to;
          if (!isPad && !isLogStart && !isLogEnd) {
            const sx = slotX(s);
            const sy = slotBaseY(s);
            ctx.beginPath();
            ctx.ellipse(sx, sy, Math.min(10, slotStep * 0.16), 3.6, 0, 0, Math.PI * 2);
            strokeInk(
              ctx,
              p.pikes.includes(s) ? 'rgba(242, 95, 70, 0.34)' : 'rgba(200, 220, 240, 0.22)',
              1.05,
              0
            );
          }
        }

        // 4. DOWNSTREAM DRIFT LOG CURRENT STREAMLINES & MOORING STAKES
        if (p.driftLog) {
          drawDriftCurrentStream(
            ctx,
            slotX(p.driftLog.from),
            slotX(p.driftLog.to),
            pondY,
            slotStep,
            logDrifted,
            time
          );
        }

        // 5. CONCENTRIC MOON-SILVER & JADE WATER RINGS
        for (const rp of ripples) {
          const rx = slotX(rp.slot);
          const ry = slotBaseY(rp.slot);
          ctx.save();
          ctx.globalAlpha = clamp(rp.alpha, 0, 1);
          ctx.beginPath();
          ctx.ellipse(rx, ry + 2, rp.r, rp.r * 0.42, 0, 0, Math.PI * 2);
          strokeInk(ctx, rp.color, 1.45, 5);
          ctx.restore();
        }

        // 6. LEFT BANK MOSSY STONE SHORE & CARVED GRANITE YUKIMI-DORO LANTERN (Pad 0)
        drawLeftShoreAndYukimiLantern(
          ctx,
          bankX,
          pondY,
          padDipSprings[0]?.value || 0,
          time
        );

        // 7. NOTCHED CIRCULAR JADE LOTUS PADS & KOI-SWITCH PAD
        const padRx = clamp(slotStep * 0.39, 16, 28);
        for (const s of p.safePads) {
          const dip = padDipSprings[s]?.value || 0;
          const isKoiPad = s === p.koiSwitchPad;
          drawLotusPad(
            ctx,
            slotX(s),
            slotBaseY(s) + dip,
            padRx,
            isKoiPad,
            koiSwitched,
            s + pondIdx * 3,
            time
          );
        }

        // 8. CEDAR DRIFT LOG
        if (p.driftLog) {
          const lx = slotX(logXSpring.value);
          const ly =
            lerp(slotBaseY(p.driftLog.from), slotBaseY(p.driftLog.to), logDrifted ? 1 : driftT) +
            logDipSpring.value +
            Math.sin(time * 2.8) * 1.4;
          drawCedarDriftLog(ctx, lx, ly, padRx * 1.18);
        }

        // 9. BLOOMING ROSE LOTUS GOAL (Final Pad)
        const goalDip = padDipSprings[p.goal]?.value || 0;
        drawBloomingRoseLotus(
          ctx,
          slotX(p.goal),
          slotBaseY(p.goal) + goalDip,
          padRx * 1.24,
          bloomSpring.value,
          time
        );

        // 10. SILVER WATER-BEAD PARABOLIC TRAJECTORY RIBBON (Live 2-Key Preview!)
        if (phase === 'AIM' && aimSpan > 0) {
          const spanVis = arcSpanSpring.value;
          const startX = slotX(frogPad);
          const startY = slotBaseY(frogPad) + (padDipSprings[frogPad]?.value || 0) - 6;
          const endSlot = frogPad + spanVis;
          const endX = slotX(endSlot);
          const endY = slotBaseY(clamp(Math.round(endSlot), 0, p.goal));
          drawSilverTrajectoryRibbon(ctx, startX, startY, endX, endY, aimSpan, slotStep, time);
        }

        // 11. BULLFROG (Crouch Compression, Parabolic Leap Stretch, Drift Glide, or Splash Bob)
        let fx = slotX(frogPad);
        let fy = slotBaseY(frogPad) + (padDipSprings[frogPad]?.value || 0);
        let airLift = 0;
        let stretch = 0;

        if (phase === 'LEAP') {
          const curS = lerp(leapFrom, leapTo, leapT);
          fx = slotX(curS);
          fy = lerp(slotBaseY(leapFrom), slotBaseY(clamp(leapTo, 0, p.goal)), leapT);
          airLift = 4 * leapT * (1 - leapT) * (36 + leapSpan * 7.5);
          stretch = Math.sin(leapT * Math.PI);
        } else if (phase === 'DRIFT' && p.driftLog) {
          fx = slotX(logXSpring.value);
          fy =
            lerp(slotBaseY(p.driftLog.from), slotBaseY(p.driftLog.to), driftT) +
            logDipSpring.value -
            3;
        } else if (phase === 'AIM' && p.driftLog && logDrifted && frogPad === p.driftLog.to) {
          fy += logDipSpring.value - 3;
        }

        if (phase === 'SPLASH') {
          const sink = 1 - clamp(splashTimer / SPLASH_DUR, 0, 1);
          drawSubmergingFrogEyes(ctx, slotX(clamp(frogPad, 0, p.goal + 1)), fy + sink * 6);
        } else {
          drawUkiyoeBullfrog(ctx, fx, fy - airLift, crouchSpring.value, stretch, time);
        }

        // 12. GLOWING FIREFLY TALLY LOOPS (3-Hop Budget with Angled Bezier Wings — ZERO dots!)
        drawFireflyTallyLoops(ctx, bankX + 18, Math.max(66, pondY - 168), hopsLeft, releasedFireflies, time);

        // 13. STAGE PROGRESS DIAMONDS & BOTTOM CAPTION
        drawStageDiamonds(ctx, w - 42, 36, PONDS.length, pondIdx, PAL.jade);

        let captionText = '';
        if (phase === 'SPLASH') {
          if (splashPikeSlot >= 0) {
            captionText = 'A pike snapped beneath the water. Resetting the pond.';
          } else if (hopsLeft <= 0) {
            captionText = 'Out of firefly hops short of the lotus. Resetting the pond.';
          } else {
            captionText = 'Missed the pad. Resetting the pond.';
          }
        } else if (phase === 'DRIFT') {
          captionText = 'Gliding two spaces downstream on the cedar log.';
        } else if (aimSpan > 0) {
          captionText = `Aiming ${aimSpan} ${aimSpan === 1 ? 'space' : 'spaces'} ahead. Release both keys to leap.`;
        } else if (pondIdx === 0) {
          captionText = 'Hold two keys to aim your leap across the pads. Release both to jump in three hops.';
        } else if (pondIdx === 1) {
          captionText = 'Landing on the cedar log drifts you two spaces downstream.';
        } else {
          captionText = 'Touch the golden pad to open the rose lotus, then ride the log to finish.';
        }

        drawStageCaption(ctx, w, h, captionText, {
          color:
            phase === 'SPLASH'
              ? PAL.vermilion
              : aimSpan > 0
              ? PAL.silver
              : INK.chalkSoft,
          accent:
            phase === 'SPLASH'
              ? 'rgba(242, 95, 70, 0.45)'
              : aimSpan > 0
              ? 'rgba(200, 220, 240, 0.36)'
              : null,
          yOffset: 18,
        });
      },

      getPianoSpec(frame) {
        const sorted = frame?.sortedNotes || [];
        return {
          range: [48, 72],
          spanPair: sorted.length >= 2 ? [sorted[0], sorted[sorted.length - 1]] : null,
          leftNote: '2 KEYS = HOP DISTANCE',
        };
      },

      destroy() {},
    };
  },
};

function drawNocturnePondAtmosphere(ctx, w, h, pondY, time) {
  // Subtle moon-silver horizontal mirror reflection ribbons across dark water
  const moonCx = w * 0.48;
  drawLightPool(ctx, moonCx, pondY - 40, Math.min(260, w * 0.28), PAL.silverRgb, 0.08);

  ctx.beginPath();
  for (let i = 0; i < 6; i++) {
    const ry = pondY - 72 + i * 32;
    const halfSpan = (76 - i * 8) + Math.sin(time * 1.7 + i * 1.3) * 10;
    ctx.moveTo(moonCx - halfSpan, ry);
    ctx.lineTo(moonCx + halfSpan, ry);
  }
  strokeInk(ctx, 'rgba(200, 220, 240, 0.13)', 1.2, 0);

  // Far pond horizon bank & nocturnal sedge reeds
  const farBankY = Math.floor(h * 0.27);
  ctx.beginPath();
  ctx.moveTo(0, farBankY);
  ctx.bezierCurveTo(w * 0.28, farBankY - 8, w * 0.62, farBankY + 6, w, farBankY - 4);
  strokeInk(ctx, 'rgba(56, 189, 133, 0.18)', 1.2, 0);

  // Graceful reed clusters along upper-left & center-left margin
  const reedClusters = [w * 0.22, w * 0.36];
  ctx.beginPath();
  for (let c = 0; c < reedClusters.length; c++) {
    const rx = reedClusters[c];
    for (let b = -2; b <= 2; b++) {
      const sway = Math.sin(time * 1.4 + b + c) * 4;
      const bx = rx + b * 7;
      const hReed = 32 + Math.abs(b) * 6;
      ctx.moveTo(bx, farBankY + 4);
      ctx.quadraticCurveTo(bx + sway * 0.5, farBankY - hReed * 0.5, bx + b * 3 + sway, farBankY - hReed);
    }
  }
  strokeInk(ctx, 'rgba(56, 189, 133, 0.22)', 1.2, 0);
}

function drawYatsuhashiZigzagBridge(ctx, w, h, pondY) {
  // Traditional angled cypress plank zigzag bridge (*yatsuhashi*) framing upper-right pond
  const xA = w * 0.64;
  const yA = Math.max(54, pondY - 186);
  const xKnee = w * 0.78;
  const yKnee = yA + 36;
  const xB = w + 18;
  const yB = yKnee - 24;
  const deckW = 15;

  // Submerged cypress timber pilings & water reflections
  const posts = [
    { x: xA + 16, y: yA + 8 },
    { x: xKnee - 4, y: yKnee + 4 },
    { x: xKnee + 12, y: yKnee + 4 },
    { x: (xKnee + xB) * 0.5, y: (yKnee + yB) * 0.5 + 4 },
  ];
  for (const pt of posts) {
    ctx.beginPath();
    ctx.moveTo(pt.x, pt.y);
    ctx.lineTo(pt.x, pt.y + 24);
    strokeInk(ctx, 'rgba(201, 138, 85, 0.42)', 2.2, 0);

    ctx.beginPath();
    ctx.ellipse(pt.x, pt.y + 24, 8, 2.8, 0, 0, Math.PI * 2);
    strokeInk(ctx, 'rgba(200, 220, 240, 0.22)', 1.0, 0);
  }

  // Span 1 & Span 2 cypress plank decks
  const spans = [
    { x0: xA, y0: yA, x1: xKnee, y1: yKnee },
    { x0: xKnee - 6, y0: yKnee, x1: xB, y1: yB },
  ];

  for (const sp of spans) {
    ctx.beginPath();
    ctx.moveTo(sp.x0, sp.y0);
    ctx.lineTo(sp.x1, sp.y1);
    ctx.lineTo(sp.x1, sp.y1 + deckW);
    ctx.lineTo(sp.x0, sp.y0 + deckW);
    ctx.closePath();
    ctx.fillStyle = '#141216';
    ctx.fill();
    strokeInk(ctx, 'rgba(201, 138, 85, 0.65)', 1.45, 0);

    // Cross-plank joinery lines
    ctx.beginPath();
    for (let i = 1; i <= 6; i++) {
      const t = i / 7;
      const px = lerp(sp.x0, sp.x1, t);
      const py = lerp(sp.y0, sp.y1, t);
      ctx.moveTo(px, py + 1);
      ctx.lineTo(px, py + deckW - 1);
    }
    strokeInk(ctx, 'rgba(200, 220, 240, 0.16)', 1.0, 0);
  }
}

function drawLeftShoreAndYukimiLantern(ctx, bankX, pondY, bankDip, time) {
  // Mossy stepped granite bank & Pad 0 stepping stone
  ctx.beginPath();
  ctx.moveTo(0, pondY - 32);
  ctx.quadraticCurveTo(bankX * 0.55, pondY - 28, bankX - 18, pondY - 6);
  ctx.lineTo(bankX - 8, pondY + 34);
  ctx.lineTo(0, pondY + 46);
  ctx.closePath();
  ctx.fillStyle = '#0B1317';
  ctx.fill();
  strokeInk(ctx, 'rgba(56, 189, 133, 0.46)', 1.5, 0);

  // Pad 0 granite stepping stone at water's edge
  const sy = pondY + bankDip * 0.35;
  ctx.beginPath();
  ctx.ellipse(bankX, sy + 3, 25, 11.5, 0, 0, Math.PI * 2);
  ctx.fillStyle = '#121C22';
  ctx.fill();
  strokeInk(ctx, PAL.silver, 1.6, 3);

  ctx.beginPath();
  ctx.ellipse(bankX - 3, sy + 1, 16, 6.5, 0, 0, Math.PI * 2);
  strokeInk(ctx, 'rgba(56, 189, 133, 0.55)', 1.2, 0);

  // Carved Granite Yukimi-Doro (Snow-Viewing Lantern) on Left Bank
  const lx = Math.max(36, bankX - 42);
  const ly = pondY - 22;
  const glowPulse = 1 + Math.sin(time * 5.2) * 0.05;
  drawLightPool(ctx, lx, ly - 22, 58 * glowPulse, PAL.goldRgb, 0.22);
  drawLightPool(ctx, lx, ly - 22, 30 * glowPulse, PAL.silverRgb, 0.18);

  // Three arched granite pedestal legs
  ctx.beginPath();
  ctx.moveTo(lx - 13, ly);
  ctx.quadraticCurveTo(lx - 10, ly - 12, lx - 5, ly - 13);
  ctx.moveTo(lx + 13, ly);
  ctx.quadraticCurveTo(lx + 10, ly - 12, lx + 5, ly - 13);
  ctx.moveTo(lx, ly + 2);
  ctx.lineTo(lx, ly - 13);
  strokeInk(ctx, PAL.silver, 1.6, 0);

  // Middle stone platform (*chudai*) & carved fire-box (*hibukuro*)
  ctx.beginPath();
  ctx.moveTo(lx - 12, ly - 13);
  ctx.lineTo(lx + 12, ly - 13);
  ctx.rect(lx - 7.5, ly - 27, 15, 14);
  ctx.fillStyle = '#111822';
  ctx.fill();
  strokeInk(ctx, PAL.silver, 1.45, 0);

  // Warm paper/flame lattice window inside lantern
  ctx.beginPath();
  ctx.rect(lx - 4, ly - 24, 8, 8);
  ctx.fillStyle = PAL.gold;
  ctx.fill();

  // Wide hexagonal snow-viewing umbrella roof (*kasa*) with upturned eaves & lotus finial (*hoju*)
  ctx.beginPath();
  ctx.moveTo(lx - 22, ly - 27);
  ctx.quadraticCurveTo(lx - 12, ly - 38, lx, ly - 40);
  ctx.quadraticCurveTo(lx + 12, ly - 38, lx + 22, ly - 27);
  ctx.quadraticCurveTo(lx, ly - 29, lx - 22, ly - 27);
  ctx.closePath();
  ctx.fillStyle = '#151E29';
  ctx.fill();
  strokeInk(ctx, PAL.silver, 1.6, 4);

  ctx.beginPath();
  ctx.moveTo(lx - 3, ly - 40);
  ctx.quadraticCurveTo(lx, ly - 47, lx + 3, ly - 40);
  strokeInk(ctx, PAL.silver, 1.4, 0);
}

function drawGoldenKoiSwitchThread(ctx, x0, y0, x1, y1, swimProgress, time) {
  // Subtle golden underwater current thread linking Koi Switch Pad to Rose Lotus Goal
  ctx.save();
  ctx.setLineDash([5, 6]);
  ctx.beginPath();
  ctx.moveTo(x0, y0 + 8);
  ctx.quadraticCurveTo((x0 + x1) * 0.5, y0 + 28, x1, y1 + 8);
  strokeInk(ctx, 'rgba(245, 196, 81, 0.28)', 1.2, 0);
  ctx.restore();

  // Sinuous Golden-Vermilion Nishikigoi swimming from Pad 5 to Goal when triggered!
  const t = clamp(swimProgress, 0, 1);
  const kx = lerp(x0 - 6, x1 - 18, t) + Math.cos(time * 2.4) * (1 - t) * 8;
  const ky = lerp(y0 + 14, y1 + 14, t) + Math.sin(t * Math.PI) * 18;
  const wag = Math.sin(time * 7.5) * 4;

  drawLightPool(ctx, kx, ky, 24, PAL.goldRgb, 0.2);
  ctx.beginPath();
  ctx.moveTo(kx + 12, ky);
  ctx.bezierCurveTo(kx + 4, ky - 5, kx - 5, ky + 4 + wag * 0.5, kx - 14, ky + wag);
  ctx.bezierCurveTo(kx - 5, ky - 3 + wag * 0.5, kx + 4, ky + 5, kx + 12, ky);
  ctx.closePath();
  ctx.fillStyle = 'rgba(245, 196, 81, 0.55)';
  ctx.fill();
  strokeInk(ctx, PAL.gold, 1.35, 5);
}

function drawSubmergedPike(ctx, cx, cy, slotStep, snapAmt, time, seed) {
  const halfLen = Math.min(22, slotStep * 0.34);
  const wag = Math.sin(time * 4.2 + seed * 1.7) * 4.5;
  const liftY = cy + 11 - snapAmt * 18;

  if (snapAmt > 0.05) {
    drawLightPool(ctx, cx, liftY, 34, PAL.vermilionRgb, 0.32 * snapAmt);
  }

  // Sinuous Edo Vermilion pike silhouette lurking just beneath the dark mirror water
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(cx + halfLen * 0.85, liftY - 2 - snapAmt * 6);
  ctx.bezierCurveTo(
    cx + halfLen * 0.25,
    liftY - 6,
    cx - halfLen * 0.35,
    liftY + 4 + wag * 0.5,
    cx - halfLen,
    liftY + wag
  );
  // Forked caudal tail
  ctx.lineTo(cx - halfLen - 6, liftY - 4 + wag);
  ctx.lineTo(cx - halfLen - 2, liftY + wag);
  ctx.lineTo(cx - halfLen - 6, liftY + 4 + wag);
  ctx.bezierCurveTo(
    cx - halfLen * 0.35,
    liftY - 2 + wag * 0.5,
    cx + halfLen * 0.25,
    liftY + 5,
    cx + halfLen * 0.85,
    liftY - 2 - snapAmt * 6
  );
  ctx.closePath();

  ctx.fillStyle = snapAmt > 0.1 ? 'rgba(242, 95, 70, 0.58)' : 'rgba(242, 95, 70, 0.24)';
  ctx.fill();
  strokeInk(
    ctx,
    snapAmt > 0.1 ? PAL.vermilion : 'rgba(242, 95, 70, 0.62)',
    snapAmt > 0.1 ? 1.8 : 1.25,
    snapAmt > 0.1 ? 8 : 2
  );

  // Predatory glowing eye
  ctx.beginPath();
  ctx.arc(cx + halfLen * 0.48, liftY - 1.5 - snapAmt * 4, 1.5, 0, Math.PI * 2);
  ctx.fillStyle = PAL.gold;
  ctx.fill();
  ctx.restore();
}

function drawDriftCurrentStream(ctx, fromX, toX, pondY, slotStep, drifted, time) {
  // Flowing silver Ukiyo-e water streamlines showing +2 downstream drift from -> to!
  const flowShift = (time * 28) % 18;
  for (let row = -1; row <= 1; row++) {
    const sy = pondY + row * 7;
    ctx.beginPath();
    ctx.moveTo(fromX + 8, sy);
    ctx.bezierCurveTo(
      lerp(fromX, toX, 0.35),
      sy - 4 + row * 2,
      lerp(fromX, toX, 0.7),
      sy + 4 - row * 2,
      toX - 6,
      sy
    );
    strokeInk(
      ctx,
      drifted ? 'rgba(200, 220, 240, 0.18)' : 'rgba(200, 220, 240, 0.42)',
      row === 0 ? 1.35 : 1.0,
      0
    );
  }

  // Animated downstream chevron cue along current
  if (!drifted) {
    const chevX = lerp(fromX + slotStep * 0.45, toX - slotStep * 0.35, (flowShift / 18) * 0.6 + 0.2);
    ctx.beginPath();
    ctx.moveTo(chevX - 5, pondY - 4);
    ctx.lineTo(chevX + 2, pondY);
    ctx.lineTo(chevX - 5, pondY + 4);
    strokeInk(ctx, PAL.silver, 1.4, 4);
  }

  // Twin bamboo mooring stakes at destination slot `to`
  const stakeOffsets = [-11, 11];
  for (const dy of stakeOffsets) {
    ctx.beginPath();
    ctx.moveTo(toX + 12, pondY + dy + 4);
    ctx.lineTo(toX + 12, pondY + dy - 10);
    strokeInk(ctx, PAL.cedar, 2.0, 0);
  }
}

function drawCedarDriftLog(ctx, cx, cy, halfW) {
  const logH = 10;
  drawLightPool(ctx, cx, cy, halfW * 1.3, PAL.cedarRgb, 0.2);

  // Buoyant Hinoki/Cedar log body
  ctx.beginPath();
  ctx.ellipse(cx - halfW * 0.78, cy, 5, logH * 0.55, 0, 0, Math.PI * 2);
  ctx.rect(cx - halfW * 0.78, cy - logH * 0.55, halfW * 1.56, logH * 1.1);
  ctx.fillStyle = '#1E1410';
  ctx.fill();
  strokeInk(ctx, PAL.cedar, 1.75, 4);

  // End-grain ring & bark grain lines
  ctx.beginPath();
  ctx.ellipse(cx + halfW * 0.78, cy, 4.8, logH * 0.55, 0, 0, Math.PI * 2);
  ctx.fillStyle = '#2A1C14';
  ctx.fill();
  strokeInk(ctx, PAL.silver, 1.25, 0);

  ctx.beginPath();
  ctx.moveTo(cx - halfW * 0.55, cy - 1.5);
  ctx.lineTo(cx + halfW * 0.45, cy - 1.5);
  ctx.moveTo(cx - halfW * 0.35, cy + 2.2);
  ctx.lineTo(cx + halfW * 0.55, cy + 2.2);
  strokeInk(ctx, 'rgba(242, 226, 204, 0.35)', 1.0, 0);
}

function drawLotusPad(ctx, cx, cy, rx, isKoiSwitch, koiActivated, seed, time) {
  const ry = rx * 0.46;
  const notchAngle = (seeded(seed) > 0.5 ? 0.32 : -0.38) * Math.PI;
  const gap = 0.24;

  const strokeCol = isKoiSwitch ? PAL.gold : PAL.jade;
  const innerRgb = isKoiSwitch ? PAL.goldRgb : PAL.jadeRgb;

  drawLightPool(ctx, cx, cy, rx * 1.55, innerRgb, isKoiSwitch && !koiActivated ? 0.28 : 0.16);

  // Drop shadow on mirror water
  ctx.fillStyle = 'rgba(0, 0, 0, 0.48)';
  ctx.beginPath();
  ctx.ellipse(cx + 1, cy + 4, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();

  // Notched elliptical Ukiyo-e lotus leaf
  ctx.beginPath();
  ctx.moveTo(cx, cy);
  ctx.ellipse(cx, cy, rx, ry, 0, notchAngle + gap, notchAngle + Math.PI * 2 - gap);
  ctx.closePath();

  fillLuminousShape(ctx, {
    cx,
    cy,
    radius: rx,
    strokeColor: strokeCol,
    innerRgb,
    coreAlpha: 0.34,
    edgeAlpha: 0.09,
    lineWidth: 1.75,
    glow: isKoiSwitch && !koiActivated ? 9 : 5,
  });

  // Radiating botanical leaf veins from navel
  ctx.beginPath();
  const veins = 7;
  for (let v = 0; v < veins; v++) {
    const a = notchAngle + gap + 0.25 + (v / veins) * (Math.PI * 2 - gap * 2 - 0.4);
    ctx.moveTo(cx, cy);
    ctx.lineTo(cx + Math.cos(a) * rx * 0.78, cy + Math.sin(a) * ry * 0.78);
  }
  strokeInk(
    ctx,
    isKoiSwitch ? 'rgba(245, 196, 81, 0.52)' : 'rgba(200, 220, 240, 0.32)',
    1.05,
    0
  );

  // Golden Koi bell-ring emblem on Switch Pad
  if (isKoiSwitch) {
    const pulseR = 5 + Math.sin(time * 5) * 1.2;
    ctx.beginPath();
    ctx.ellipse(cx, cy, pulseR * 1.3, pulseR * 0.65, 0, 0, Math.PI * 2);
    strokeInk(ctx, PAL.gold, 1.5, koiActivated ? 3 : 8);
  }
}

function drawBloomingRoseLotus(ctx, cx, cy, rx, bloom, time) {
  // Base royal jade lotus leaf
  drawLotusPad(ctx, cx, cy + 2, rx, false, false, 99, time);

  const open = clamp(bloom, 0.15, 1);
  drawLightPool(ctx, cx, cy - 8, rx * (1.4 + open * 0.9), PAL.roseRgb, 0.18 + open * 0.18);

  // Multi-layered sacred lotus petals unfurling with `bloomSpring`!
  const petalCount = 7;
  const spreadX = rx * (0.28 + open * 0.58);
  const petalH = 15 + open * 9;

  for (let i = 0; i < petalCount; i++) {
    const norm = (i / (petalCount - 1)) * 2 - 1; // -1 .. +1
    const tipX = cx + norm * spreadX;
    const tipY = cy - petalH + Math.abs(norm) * (6 * open);
    const baseSpread = norm * rx * 0.26;

    ctx.beginPath();
    ctx.moveTo(cx + baseSpread * 0.5, cy);
    ctx.quadraticCurveTo(
      cx + norm * spreadX * 0.85 - 4,
      cy - petalH * 0.55,
      tipX,
      tipY
    );
    ctx.quadraticCurveTo(
      cx + norm * spreadX * 0.85 + 4,
      cy - petalH * 0.55,
      cx + baseSpread * 1.1,
      cy
    );
    ctx.closePath();

    fillLuminousShape(ctx, {
      cx: tipX,
      cy: cy - petalH * 0.4,
      radius: 18,
      strokeColor: i === 3 ? PAL.silver : PAL.rose,
      innerRgb: PAL.roseRgb,
      coreAlpha: 0.42,
      edgeAlpha: 0.14,
      lineWidth: 1.45,
      glow: open > 0.6 ? 7 : 2,
    });
  }

  // Golden stamen crown when bloomed (or golden clasp ring when closed bud!)
  if (open > 0.65) {
    ctx.beginPath();
    ctx.arc(cx, cy - 6, 4.2 + Math.sin(time * 4) * 0.5, 0, Math.PI * 2);
    ctx.fillStyle = PAL.gold;
    ctx.fill();
    strokeInk(ctx, PAL.silver, 1.2, 6);
  } else {
    ctx.beginPath();
    ctx.ellipse(cx, cy - 8, 8, 3.2, 0, 0, Math.PI * 2);
    strokeInk(ctx, PAL.gold, 1.6, 6);
  }
}

function drawSilverTrajectoryRibbon(ctx, x0, y0, x1, y1, discreteSpan, slotStep, time) {
  const arcPeak = 38 + discreteSpan * 7.5;
  const ctrlX = (x0 + x1) * 0.5;
  const ctrlY = Math.min(y0, y1) - arcPeak * 1.85;

  // Smooth translucent parabolic moon-silver ribbon
  ctx.beginPath();
  ctx.moveTo(x0, y0);
  ctx.quadraticCurveTo(ctrlX, ctrlY, x1, y1);
  strokeInk(ctx, 'rgba(200, 220, 240, 0.62)', 1.75, 7);

  // Sculpted crescent water-droplet beads at each integer Vernier notch (1..discreteSpan)
  for (let k = 1; k <= discreteSpan; k++) {
    const t = k / discreteSpan;
    const bx = (1 - t) * (1 - t) * x0 + 2 * (1 - t) * t * ctrlX + t * t * x1;
    const by = (1 - t) * (1 - t) * y0 + 2 * (1 - t) * t * ctrlY + t * t * y1;

    // Tangent angle for sleek droplet orientation
    const dx = 2 * (1 - t) * (ctrlX - x0) + 2 * t * (x1 - ctrlX);
    const dy = 2 * (1 - t) * (ctrlY - y0) + 2 * t * (y1 - ctrlY);
    const ang = Math.atan2(dy, dx);

    ctx.save();
    ctx.translate(bx, by);
    ctx.rotate(ang);
    ctx.beginPath();
    ctx.moveTo(4.5, 0);
    ctx.quadraticCurveTo(-1, -2.8, -4.5, 0);
    ctx.quadraticCurveTo(-1, 2.8, 4.5, 0);
    ctx.closePath();
    ctx.fillStyle = PAL.silver;
    ctx.fill();
    ctx.restore();
  }

  // Pulsing moon-silver target meniscus ring on water at landing coordinate
  const pulse = 1 + Math.sin(time * 7) * 0.12;
  const ringRx = Math.min(20, slotStep * 0.3) * pulse;
  drawLightPool(ctx, x1, y1, ringRx * 1.9, PAL.silverRgb, 0.22);

  ctx.beginPath();
  ctx.ellipse(x1, y1, ringRx, ringRx * 0.45, 0, 0, Math.PI * 2);
  strokeInk(ctx, PAL.silver, 1.8, 8);
}

function drawUkiyoeBullfrog(ctx, x, y, crouch, airStretch, time) {
  ctx.save();
  ctx.translate(x, y);

  // Pitch body upward on launch, downward on descent, compact when crouched
  const bodySquashY = 1 - crouch * 0.28 + airStretch * 0.18;
  const bodyStretchX = 1 + crouch * 0.16 + airStretch * 0.22;
  const tilt = -crouch * 0.14 - airStretch * 0.22;

  // Pad shadow beneath frog
  if (airStretch < 0.15) {
    ctx.fillStyle = 'rgba(0, 0, 0, 0.42)';
    ctx.beginPath();
    ctx.ellipse(0, 1.5, 11, 4.5, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.rotate(tilt);

  // Muscular folded hind legs (compress tightly with crouch, kick backward in air!)
  const kickBack = airStretch * 14;
  const kneeX = -8 - crouch * 4 - kickBack * 0.6;
  const kneeY = -7 + crouch * 2.5 + airStretch * 4;
  ctx.beginPath();
  ctx.moveTo(-4, -3);
  ctx.lineTo(kneeX, kneeY);
  ctx.lineTo(-7 - kickBack, 0 + airStretch * 5);
  strokeInk(ctx, PAL.jade, 2.5, 3);

  // Sculpted Ukiyo-e bullfrog dorsal silhouette
  const bw = 11.5 * bodyStretchX;
  const bh = 9.5 * bodySquashY;
  ctx.beginPath();
  ctx.moveTo(-bw, -1);
  ctx.bezierCurveTo(-bw * 0.8, -bh * 1.45, bw * 0.4, -bh * 1.5, bw, -bh * 0.45);
  ctx.quadraticCurveTo(bw * 0.95, 1, bw * 0.35, 0.5);
  ctx.lineTo(-bw, -1);
  ctx.closePath();

  fillLuminousShape(ctx, {
    cx: 0,
    cy: -bh * 0.6,
    radius: 15,
    strokeColor: PAL.jade,
    innerRgb: PAL.jadeRgb,
    coreAlpha: 0.52,
    edgeAlpha: 0.18,
    lineWidth: 1.8,
    glow: 6,
  });

  // Breathing moon-silver vocal throat sac & front foreleg
  const breath = Math.sin(time * 4.4) * 1.1 + crouch * 1.6;
  ctx.beginPath();
  ctx.moveTo(bw * 0.92, -bh * 0.36);
  ctx.quadraticCurveTo(bw * 0.72, 1.5 + breath, bw * 0.25, 0.5);
  strokeInk(ctx, PAL.silver, 1.4, 0);

  ctx.beginPath();
  ctx.moveTo(bw * 0.35, -2);
  ctx.lineTo(bw * 0.58, 1);
  strokeInk(ctx, PAL.jade, 1.7, 0);

  // Prominent golden-rimmed bullfrog eye
  ctx.beginPath();
  ctx.arc(bw * 0.52, -bh * 0.95, 2.7, 0, Math.PI * 2);
  ctx.fillStyle = '#091015';
  ctx.fill();
  strokeInk(ctx, PAL.gold, 1.45, 4);

  ctx.restore();
}

function drawSubmergingFrogEyes(ctx, x, y) {
  ctx.beginPath();
  ctx.arc(x - 4, y - 2, 2.4, 0, Math.PI * 2);
  ctx.arc(x + 4, y - 2, 2.4, 0, Math.PI * 2);
  ctx.fillStyle = PAL.jade;
  ctx.fill();
  strokeInk(ctx, PAL.silver, 1.2, 4);
}

function drawFireflyTallyLoops(ctx, originX, originY, hopsLeft, releasedFireflies, time) {
  // 3 figure-8 firefly tally loops (angled Bezier wings + lantern tail — strictly ZERO bare dots!)
  for (let i = 0; i < MAX_HOPS; i++) {
    const cx = originX + i * 38;
    const cy = originY + (i % 2) * 8;
    const active = i < hopsLeft;

    // Faint silver figure-8 orbit guide loop
    ctx.beginPath();
    for (let s = 0; s <= 24; s++) {
      const a = (s / 24) * Math.PI * 2;
      const ox = cx + Math.sin(a) * 11;
      const oy = cy + Math.sin(a * 2) * 4.5;
      if (s === 0) ctx.moveTo(ox, oy);
      else ctx.lineTo(ox, oy);
    }
    strokeInk(ctx, active ? 'rgba(56, 189, 133, 0.24)' : 'rgba(92, 102, 125, 0.18)', 1.0, 0);

    if (active) {
      const phaseA = time * 2.4 + i * 2.1;
      const fx = cx + Math.sin(phaseA) * 11;
      const fy = cy + Math.sin(phaseA * 2) * 4.5;
      drawSingleWingedFirefly(ctx, fx, fy, 1, time + i);
    }
  }

  // Recently spent fireflies fluttering gracefully upward
  for (const rf of releasedFireflies) {
    const p = clamp(rf.life / 0.9, 0, 1);
    const fx = originX + rf.idx * 38 + Math.sin(p * 9) * 10;
    const fy = originY - p * 44;
    drawSingleWingedFirefly(ctx, fx, fy, 1 - p, time + rf.idx);
  }
}

function drawSingleWingedFirefly(ctx, x, y, alpha, wingPhase) {
  if (alpha <= 0.02) return;
  ctx.save();
  ctx.globalAlpha = alpha;

  drawLightPool(ctx, x, y + 2, 18, PAL.goldRgb, 0.34);
  drawLightPool(ctx, x, y + 2, 10, PAL.jadeRgb, 0.28);

  const flap = Math.sin(wingPhase * 22) * 3.2;

  // Left & right angled Bezier wings
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.bezierCurveTo(x - 6, y - 7 + flap, x - 11, y - 3 + flap, x - 2, y + 1);
  ctx.moveTo(x, y);
  ctx.bezierCurveTo(x + 6, y - 7 + flap, x + 11, y - 3 + flap, x + 2, y + 1);
  ctx.fillStyle = 'rgba(200, 220, 240, 0.38)';
  ctx.fill();
  strokeInk(ctx, PAL.silver, 1.15, 3);

  // Tapered bioluminescent abdomen
  ctx.beginPath();
  ctx.ellipse(x, y + 2.5, 2.2, 4.2, 0, 0, Math.PI * 2);
  ctx.fillStyle = PAL.gold;
  ctx.fill();
  strokeInk(ctx, PAL.jade, 1.1, 6);

  ctx.restore();
}
