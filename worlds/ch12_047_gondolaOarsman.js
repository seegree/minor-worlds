// worlds/ch12_047_gondolaOarsman.js — #047 GONDOLA OARSMAN (Chapter 12 · Slot 3)
// Nocturne Instrument Cinema v2: Venetian Midnight Lagoon, Arched Stone Bridges & Striped Gondolier.
// Palette: Lagoon Teal (#38D6BE) · Venetian Rose (#F26880) · Moon Gold (#F7D47A) on #05070C.
// Mechanics (TWO_HAND_SPLIT — Lane Steering + Alternating Oar Strokes):
//   - Left Hand (frame.leftHeldNotes): Steers the gondola's canal lane continuously:
//       Release Left Hand -> Bottom Lane (lane 0)
//       Hold Left White   -> Top Lane (lane 1 on 2-lane lagoons, lane 2 on 3-lane Lagoon 2)
//       Hold Left Black   -> Middle Lane (lane 1 on 3-lane Lagoon 2)
//   - Right Hand (evt.type === 'noteOn' && evt.handZone === 'R'):
//       Alternating Oar Stroke! Playing a different Right-Hand key from the previous stroke
//       surges the gondola +1 span forward through the next stone bridge arch.
//       Repeating the exact same Right-Hand key makes a gentle stationary ripple.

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
import { isBlackKey } from '../engine/midiBus.js';

const PAL = {
  teal: '#38D6BE',
  tealRgb: '56, 214, 190',
  rose: '#F26880',
  roseRgb: '242, 104, 128',
  gold: '#F7D47A',
  goldRgb: '247, 212, 122',
  waterDeep: '#07131C',
  waterMid: '#0B1E2B',
  stoneDark: '#121926',
  stoneMid: '#1C2638',
  stoneRim: '#4A5D7A',
  hullDark: '#0B0F18',
};

// Note: lane 0 = Bottom (Release), in 2-lane lane 1 = Top (Left held);
// in 3-lane lane 0 = Bottom (Release), lane 1 = Middle (Left Black), lane 2 = Top (Left White).
const LAGOONS = [
  {
    name: 'Grand Canal',
    lanes: 2,
    spans: 5,
    // Each arch k (0..spans-1) sits between span k and span k+1.
    // openLane is clear with a hanging festival lantern; all other lanes have stone bridge piers.
    arches: [
      { openLane: 0 },
      { openLane: 1 },
      { openLane: 1 },
      { openLane: 0 },
      { openLane: 0 },
    ],
    caption: 'Hold any left-hand key for the top lane or release for bottom. Alternate right-hand keys to row.',
  },
  {
    name: 'Rialto Arches',
    lanes: 2,
    spans: 6,
    arches: [
      { openLane: 0 },
      { openLane: 1 },
      { openLane: 1 },
      { openLane: 0 },
      { openLane: 1 },
      { openLane: 0 },
    ],
    caption: 'Steer between twin stone bridge piers with your left hand, and alternate right-hand strokes.',
  },
  {
    name: 'Carnival Basin',
    lanes: 3,
    spans: 7,
    arches: [
      { openLane: 0 },
      { openLane: 1 },
      { openLane: 2 },
      { openLane: 1 },
      { openLane: 0 },
      { openLane: 2 },
      { openLane: 1 },
    ],
    caption: 'Release left for bottom, hold a left black key for middle, or a left white key for top.',
  },
];

function traceGothicWindow(ctx, cx, bottomY, winW, winH) {
  const hw = winW * 0.5;
  const springY = bottomY - winH * 0.58;
  ctx.beginPath();
  ctx.moveTo(cx - hw, bottomY);
  ctx.lineTo(cx - hw, springY);
  ctx.quadraticCurveTo(cx - hw * 0.85, bottomY - winH * 0.88, cx, bottomY - winH);
  ctx.quadraticCurveTo(cx + hw * 0.85, bottomY - winH * 0.88, cx + hw, springY);
  ctx.lineTo(cx + hw, bottomY);
  ctx.closePath();
}

export const gondolaOarsmanWorld = {
  id: '047_gondola_oarsman',
  number: 47,
  chapter: 12,
  slotInChapter: 3,
  title: 'GONDOLA OARSMAN',
  subtitle: 'Venetian Midnight Lagoon',
  normalizationMode: 'TWO_HAND_SPLIT',
  pacing: 'untimed',

  create() {
    let foley = null;
    let stageIdx = 0;
    let span = 0;
    let currentLane = 0;
    let lastLeftNote = null;
    let lastRightNote = null;
    let collected = [];

    let bumpTimer = 0;
    let bumpMsg = '';
    let rippleHintTimer = 0;
    let advanceTimer = 0;
    let clearHold = 0;
    let time = 0;

    let wakeRings = [];
    let splashArcs = [];

    const hullXSpring = new SmoothSpring(0, 145, 18);
    const hullYSpring = new SmoothSpring(0, 170, 20);
    const oarAngleSpring = new SmoothSpring(-0.35, 220, 16);
    const oarDipSpring = new SmoothSpring(0, 240, 18);
    const leanSpring = new SmoothSpring(0.06, 150, 15);
    const bumpRecoilSpring = new SmoothSpring(0, 260, 15);

    function resolveDesiredLane(frame) {
      const lag = LAGOONS[stageIdx];
      const leftNotes = frame && Array.isArray(frame.leftHeldNotes) ? frame.leftHeldNotes : [];
      if (leftNotes.length === 0) return 0;

      if (lag.lanes === 2) {
        return 1;
      }

      // 3-lane Lagoon 2: Release = 0 (Bottom), Left Black = 1 (Middle), Left White = 2 (Top)
      if (lastLeftNote !== null && leftNotes.includes(lastLeftNote)) {
        return isBlackKey(lastLeftNote) ? 1 : 2;
      }
      const hasBlack = leftNotes.some((n) => isBlackKey(n));
      return hasBlack ? 1 : 2;
    }

    function loadStage(idx) {
      stageIdx = idx;
      const lag = LAGOONS[idx];
      span = 0;
      currentLane = 0;
      lastRightNote = null;
      collected = lag.arches.map(() => false);
      bumpTimer = 0;
      bumpMsg = '';
      rippleHintTimer = 0;
      advanceTimer = 0;
      wakeRings = [];
      splashArcs = [];

      hullXSpring.snap(0);
      hullYSpring.snap(0);
      oarAngleSpring.snap(-0.35);
      oarDipSpring.snap(0);
      leanSpring.snap(0.06);
      bumpRecoilSpring.snap(0);
    }

    function spawnWake(spanPos, lanePos, strength = 1) {
      wakeRings.push({
        span: spanPos - 0.12,
        lane: lanePos,
        r: 4,
        alpha: 0.72 * strength,
        gold: strength > 1.1,
      });
      if (wakeRings.length > 26) wakeRings.shift();
    }

    function triggerSplash(spanPos, lanePos, big = true) {
      splashArcs.push({
        span: spanPos,
        lane: lanePos,
        age: 0,
        dur: big ? 0.42 : 0.28,
        big,
      });
      if (splashArcs.length > 10) splashArcs.shift();
    }

    return {
      init(env) {
        foley = env?.foley || null;
        clearHold = 0;
        lastLeftNote = null;
        time = 0;
        loadStage(0);
      },

      resetRoom() {
        foley?.playResetSoft();
        loadStage(stageIdx);
      },

      onInput(evt, frame) {
        if (!evt) return;
        if (clearHold > 0 || advanceTimer > 0) return;

        if (evt.type === 'noteOn' && evt.handZone === 'L') {
          lastLeftNote = evt.note;
          const nextLane = resolveDesiredLane(frame);
          if (nextLane !== currentLane) {
            currentLane = nextLane;
            hullYSpring.target = currentLane;
            leanSpring.kick(nextLane > currentLane ? -1.4 : 1.4);
            foley?.playWaterBallast?.(true);
          }
          return;
        }

        if (evt.type === 'noteOff' && lastLeftNote === evt.note) {
          const leftNotes = frame && Array.isArray(frame.leftHeldNotes) ? frame.leftHeldNotes : [];
          lastLeftNote = leftNotes.length > 0 ? leftNotes[leftNotes.length - 1] : null;
        }

        if (evt.type !== 'noteOn' || evt.handZone !== 'R') return;
        if (bumpTimer > 0) return;

        const lag = LAGOONS[stageIdx];
        if (span >= lag.spans) return;

        // Sync lane from live held left hand before stroking
        currentLane = resolveDesiredLane(frame);
        hullYSpring.target = currentLane;

        // Same key repeat -> stationary ripple teaching alternation
        if (lastRightNote !== null && evt.note === lastRightNote) {
          rippleHintTimer = 1.4;
          oarAngleSpring.kick(3.2);
          oarDipSpring.kick(4.0);
          spawnWake(span, currentLane, 0.75);
          triggerSplash(span, currentLane, false);
          foley?.playWaterBallast?.(false);
          return;
        }

        lastRightNote = evt.note;
        rippleHintTimer = 0;

        // Sweep oar cleanly
        oarAngleSpring.snap(-0.95);
        oarAngleSpring.target = 0.75;
        oarDipSpring.snap(1.0);
        oarDipSpring.target = 0;
        leanSpring.kick(4.8);

        const arch = lag.arches[span];
        if (!arch || arch.openLane !== currentLane) {
          // Bumped into stone bridge pier!
          bumpTimer = 0.56;
          bumpMsg = `Bridge pier in that lane. Aim for the lantern archway!`;
          bumpRecoilSpring.kick(-7.5);
          triggerSplash(span + 0.35, currentLane, false);
          foley?.playResetSoft();
          return;
        }

        // Clean passage through the archway
        collected[span] = true;
        span += 1;
        hullXSpring.target = span;
        hullXSpring.kick(1.8);
        spawnWake(span - 0.35, currentLane, 1.35);
        triggerSplash(span - 0.15, currentLane, true);
        foley?.playOarSplash();
        foley?.playBellChime(evt.note);

        if (span >= lag.spans) {
          if (stageIdx + 1 < LAGOONS.length) {
            foley?.playFossilPickup();
            advanceTimer = 0.68;
          } else {
            foley?.playFossilPickup();
            foley?.playWorldStinger('tabletop');
            clearHold = 0.01;
          }
        }
      },

      update(dt, frame) {
        const step = Math.min(dt, 0.05);
        time += step;

        if (clearHold > 0) {
          clearHold += step;
          hullXSpring.update(step);
          hullYSpring.update(step);
          oarAngleSpring.update(step);
          oarDipSpring.update(step);
          leanSpring.update(step);
          if (clearHold >= 0.85) return { cleared: true };
          return null;
        }

        if (advanceTimer > 0) {
          advanceTimer -= step;
          hullXSpring.update(step);
          hullYSpring.update(step);
          oarAngleSpring.update(step);
          oarDipSpring.update(step);
          leanSpring.update(step);
          if (advanceTimer <= 0) {
            loadStage(stageIdx + 1);
          }
          return null;
        }

        if (bumpTimer > 0) {
          bumpTimer -= step;
          if (bumpTimer <= 0) {
            span = 0;
            lastRightNote = null;
            collected = LAGOONS[stageIdx].arches.map(() => false);
            hullXSpring.target = 0;
          }
        }

        if (rippleHintTimer > 0) {
          rippleHintTimer = Math.max(0, rippleHintTimer - step);
        }

        // Continuously follow Left-Hand held keys for smooth lane steering
        const desiredLane = resolveDesiredLane(frame);
        if (desiredLane !== currentLane) {
          currentLane = desiredLane;
          hullYSpring.target = currentLane;
          leanSpring.kick(desiredLane > hullYSpring.value ? -1.1 : 1.1);
        }

        // Relax oar back toward ready pose
        oarAngleSpring.target = lerp(oarAngleSpring.target, -0.35, step * 3.5);
        leanSpring.target = 0.06;

        hullXSpring.update(step);
        hullYSpring.update(step);
        oarAngleSpring.update(step);
        oarDipSpring.update(step);
        leanSpring.update(step);
        bumpRecoilSpring.update(step);

        for (let i = wakeRings.length - 1; i >= 0; i--) {
          wakeRings[i].r += step * 28;
          wakeRings[i].alpha -= step * 0.72;
          if (wakeRings[i].alpha <= 0) wakeRings.splice(i, 1);
        }

        for (let i = splashArcs.length - 1; i >= 0; i--) {
          splashArcs[i].age += step;
          if (splashArcs[i].age >= splashArcs[i].dur) splashArcs.splice(i, 1);
        }

        return null;
      },

      render(ctx, w, h, frame) {
        const lag = LAGOONS[stageIdx];
        const safeFrame = frame || { leftHeldNotes: [], rightHeldNotes: [], heldNotes: new Map() };

        paintStageBackdrop(ctx, w, h, {
          spotX: w * 0.52,
          spotY: h * 0.45,
          spotColor: bumpTimer > 0 ? 'rgba(130, 34, 52, 0.30)' : 'rgba(26, 78, 86, 0.25)',
        });

        const farQuayY = Math.round(h * 0.29);
        const canalTopY = farQuayY + Math.round(h * 0.055);
        const canalBotY = Math.round(h * 0.82);
        const canalH = canalBotY - canalTopY;

        const leftMargin = Math.max(76, w * 0.11);
        const rightMargin = Math.max(76, w * 0.10);
        const spanW = (w - leftMargin - rightMargin) / lag.spans;

        const laneY = (laneIdx) => {
          // lane 0 = Bottom (largest Y), lane (lanes-1) = Top (smallest Y)
          const pad = canalH * 0.19;
          const usable = canalH - pad * 2;
          const t = lag.lanes === 1 ? 0.5 : laneIdx / (lag.lanes - 1);
          return canalBotY - pad - t * usable;
        };
        const spanX = (spanVal) => leftMargin + spanVal * spanW;

        // --- 1. MOON & DISTANT VENETIAN PALAZZO SKYLINE ---
        const moonX = w * 0.80;
        const moonY = Math.max(58, farQuayY * 0.38);
        drawLightPool(ctx, moonX, moonY, 88, PAL.goldRgb, 0.16);
        ctx.save();
        ctx.beginPath();
        ctx.arc(moonX, moonY, 16, 0, Math.PI * 2);
        ctx.fillStyle = PAL.gold;
        ctx.fill();
        ctx.globalCompositeOperation = 'destination-out';
        ctx.beginPath();
        ctx.arc(moonX - 7, moonY - 4, 14, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
        // Repaint moon outline softly
        ctx.beginPath();
        ctx.arc(moonX, moonY, 16, -0.9, 2.0);
        strokeInk(ctx, 'rgba(247, 212, 122, 0.45)', 1.1, 0);

        // Basilica dome & campanile silhouette
        const domeX = w * 0.27;
        ctx.beginPath();
        ctx.moveTo(domeX - 54, farQuayY);
        ctx.lineTo(domeX - 54, farQuayY - 38);
        ctx.quadraticCurveTo(domeX - 48, farQuayY - 82, domeX, farQuayY - 94);
        ctx.quadraticCurveTo(domeX + 48, farQuayY - 82, domeX + 54, farQuayY - 38);
        ctx.lineTo(domeX + 54, farQuayY);
        ctx.closePath();
        ctx.fillStyle = '#0A101B';
        ctx.fill();
        strokeInk(ctx, '#27354D', 1.2, 0);
        // Dome spire
        ctx.beginPath();
        ctx.moveTo(domeX, farQuayY - 94);
        ctx.lineTo(domeX, farQuayY - 108);
        strokeInk(ctx, PAL.gold, 1.3, 4);

        // Palazzo facades with warm arched windows
        const palazzoCount = Math.max(6, Math.floor((w - 100) / 86));
        const palazzoW = (w - 80) / palazzoCount;
        for (let i = 0; i < palazzoCount; i++) {
          const px = 40 + i * palazzoW;
          const ph = 44 + seeded(i * 17 + stageIdx * 5) * 42;
          const py = farQuayY - ph;
          ctx.beginPath();
          ctx.moveTo(px + 2, farQuayY);
          ctx.lineTo(px + 2, py + 8);
          ctx.lineTo(px + palazzoW * 0.5, py);
          ctx.lineTo(px + palazzoW - 2, py + 8);
          ctx.lineTo(px + palazzoW - 2, farQuayY);
          ctx.closePath();
          ctx.fillStyle = i % 2 === 0 ? '#0B111C' : '#090E18';
          ctx.fill();
          strokeInk(ctx, '#1F2B40', 1.1, 0);

          // Glowing Gothic palace windows
          const cols = 2;
          for (let c = 0; c < cols; c++) {
            const wx = px + palazzoW * (c === 0 ? 0.34 : 0.66);
            const wy = farQuayY - 14;
            const lit = seeded(i * 31 + c * 11 + stageIdx) > 0.32;
            if (lit) {
              drawLightPool(ctx, wx, wy - 8, 22, PAL.goldRgb, 0.14);
            }
            traceGothicWindow(ctx, wx, wy, 10, 18);
            ctx.fillStyle = lit ? 'rgba(247, 212, 122, 0.28)' : 'rgba(18, 25, 38, 0.65)';
            ctx.fill();
            strokeInk(ctx, lit ? 'rgba(247, 212, 122, 0.72)' : '#2A3852', 1.0, 0);
          }
        }

        // --- 2. FAR QUAY & CANAL WATER SURFACE ---
        const waterGrad = ctx.createLinearGradient(0, canalTopY, 0, canalBotY);
        waterGrad.addColorStop(0, PAL.waterDeep);
        waterGrad.addColorStop(0.5, PAL.waterMid);
        waterGrad.addColorStop(1, '#061018');
        ctx.fillStyle = waterGrad;
        ctx.beginPath();
        ctx.rect(0, canalTopY, w, canalH);
        ctx.fill();

        // Far stone embankment quay ledge
        ctx.beginPath();
        ctx.moveTo(0, farQuayY);
        ctx.lineTo(w, farQuayY);
        ctx.lineTo(w, canalTopY);
        ctx.lineTo(0, canalTopY);
        ctx.closePath();
        ctx.fillStyle = PAL.stoneDark;
        ctx.fill();
        strokeInk(ctx, PAL.stoneRim, 1.4, 0);

        // Near stone embankment edge
        ctx.beginPath();
        ctx.moveTo(0, canalBotY);
        ctx.lineTo(w, canalBotY);
        strokeInk(ctx, PAL.stoneRim, 1.6, 0);

        // Soft Moon reflection shimmer bands across water
        for (let r = 0; r < 5; r++) {
          const ry = lerp(canalTopY + 14, canalBotY - 14, r / 4);
          const rx = moonX + Math.sin(time * 1.4 + r * 1.7) * 14;
          const rw = 26 + r * 6;
          ctx.beginPath();
          ctx.moveTo(rx - rw, ry);
          ctx.quadraticCurveTo(rx, ry + Math.sin(time * 2 + r) * 2.5, rx + rw, ry);
          strokeInk(ctx, 'rgba(247, 212, 122, 0.16)', 1.4, 0);
        }

        // Subtle lane guide water currents
        for (let l = 0; l < lag.lanes; l++) {
          const ly = laneY(l);
          const isActiveLane = l === currentLane;
          ctx.save();
          ctx.setLineDash([10, 14]);
          ctx.beginPath();
          ctx.moveTo(leftMargin - 30, ly);
          ctx.lineTo(w - rightMargin + 30, ly);
          strokeInk(
            ctx,
            isActiveLane ? 'rgba(56, 214, 190, 0.34)' : 'rgba(92, 118, 148, 0.16)',
            isActiveLane ? 1.5 : 1.0,
            isActiveLane ? 4 : 0
          );
          ctx.restore();
        }

        // Left mooring paline (striped barber-pole timber posts) & lane labels
        for (let l = 0; l < lag.lanes; l++) {
          const ly = laneY(l);
          const px = leftMargin - 42;
          const isTarget = l === currentLane;
          // Timber post with Venetian Rose & Chalk diagonal stripe rings
          ctx.beginPath();
          ctx.moveTo(px - 4, ly + 8);
          ctx.lineTo(px - 3, ly - 24);
          ctx.arc(px, ly - 24, 3, Math.PI, 0, false);
          ctx.lineTo(px + 4, ly + 8);
          ctx.closePath();
          ctx.fillStyle = PAL.stoneMid;
          ctx.fill();
          strokeInk(ctx, isTarget ? PAL.teal : PAL.rose, 1.3, isTarget ? 6 : 0);

          // Crimson/gold ring bands on post
          for (let b = 0; b < 3; b++) {
            const by = ly - 4 - b * 7;
            ctx.beginPath();
            ctx.moveTo(px - 3.5, by);
            ctx.lineTo(px + 3.5, by - 3);
            strokeInk(ctx, b % 2 === 0 ? PAL.rose : PAL.gold, 2.0, 0);
          }

          // Subtle diegetic lane steering cue tag on left bank
          const cueLabel =
            lag.lanes === 2
              ? (l === 0 ? 'REL' : 'L-KEY')
              : (l === 0 ? 'REL' : l === 1 ? 'BLK' : 'WHT');
          ctx.save();
          ctx.font = '600 9px "IBM Plex Mono", monospace';
          ctx.fillStyle = isTarget ? PAL.teal : INK.chalkDim;
          ctx.textAlign = 'right';
          ctx.textBaseline = 'middle';
          ctx.fillText(cueLabel, Math.max(38, px - 22), ly - 11);
          ctx.restore();
        }

        // Wake rings on water
        for (const wk of wakeRings) {
          const wx = spanX(wk.span);
          const wy = laneY(wk.lane);
          ctx.beginPath();
          ctx.ellipse(wx, wy + 5, wk.r * 1.4, wk.r * 0.42, 0, 0, Math.PI * 2);
          strokeInk(
            ctx,
            wk.gold
              ? `rgba(${PAL.goldRgb}, ${wk.alpha.toFixed(2)})`
              : `rgba(${PAL.tealRgb}, ${wk.alpha.toFixed(2)})`,
            1.3,
            0
          );
        }

        // --- 3. ARCHED STONE BRIDGES, PIERS & FESTIVAL LANTERNS ---
        for (let a = 0; a < lag.spans; a++) {
          const arch = lag.arches[a];
          const ax = spanX(a + 0.5);
          const isCollected = collected[a];
          const isNextArch = a === span;

          // Subtle vertical stone bridge span beam across canal
          ctx.beginPath();
          ctx.moveTo(ax - 7, canalTopY - 8);
          ctx.lineTo(ax + 7, canalTopY - 8);
          ctx.lineTo(ax + 8, canalBotY + 6);
          ctx.lineTo(ax - 8, canalBotY + 6);
          ctx.closePath();
          ctx.fillStyle = 'rgba(18, 25, 38, 0.55)';
          ctx.fill();
          strokeInk(ctx, '#2C3B55', 1.1, 0);

          for (let l = 0; l < lag.lanes; l++) {
            const ly = laneY(l);
            if (l === arch.openLane) {
              // Open archway + glowing floating/hanging festival lantern
              const archSpanH = Math.min(44, canalH / (lag.lanes * 1.25));
              ctx.beginPath();
              ctx.arc(ax, ly - archSpanH * 0.15, 16, Math.PI, 0, false);
              strokeInk(ctx, isCollected ? PAL.teal : PAL.gold, 1.8, isCollected ? 8 : 5);

              if (!isCollected) {
                const sway = Math.sin(time * 2.4 + a * 1.3) * 2.5;
                const lx = ax + sway * 0.4;
                const lyLantern = ly - 4 + Math.cos(time * 2.1 + a) * 1.8;
                drawLightPool(ctx, lx, lyLantern, isNextArch ? 36 : 24, PAL.goldRgb, isNextArch ? 0.34 : 0.20);
                // Ornate octagonal lantern silhouette
                ctx.beginPath();
                ctx.moveTo(lx, lyLantern - 10);
                ctx.lineTo(lx + 7, lyLantern - 4);
                ctx.lineTo(lx + 6, lyLantern + 6);
                ctx.lineTo(lx, lyLantern + 10);
                ctx.lineTo(lx - 6, lyLantern + 6);
                ctx.lineTo(lx - 7, lyLantern - 4);
                ctx.closePath();
                fillLuminousShape(ctx, {
                  cx: lx,
                  cy: lyLantern,
                  radius: 14,
                  strokeColor: PAL.gold,
                  innerRgb: PAL.goldRgb,
                  coreAlpha: 0.65,
                  edgeAlpha: 0.15,
                  lineWidth: 1.5,
                  glow: isNextArch ? 10 : 5,
                });
              } else {
                // Lit teal beacon diamond on cleared archway
                ctx.beginPath();
                ctx.moveTo(ax, ly - 6);
                ctx.lineTo(ax + 5, ly);
                ctx.lineTo(ax, ly + 6);
                ctx.lineTo(ax - 5, ly);
                ctx.closePath();
                ctx.fillStyle = `rgba(${PAL.tealRgb}, 0.55)`;
                ctx.fill();
                strokeInk(ctx, PAL.teal, 1.3, 6);
              }
            } else {
              // Blocked lane: heavy masonry bridge pier with cutwater prow
              const pw = 22;
              const ph = 24;
              drawLightPool(ctx, ax, ly, 26, PAL.roseRgb, 0.12);
              ctx.beginPath();
              ctx.moveTo(ax - pw * 0.65, ly);
              ctx.lineTo(ax - pw * 0.35, ly - ph * 0.5);
              ctx.lineTo(ax + pw * 0.35, ly - ph * 0.5);
              ctx.lineTo(ax + pw * 0.5, ly);
              ctx.lineTo(ax + pw * 0.35, ly + ph * 0.5);
              ctx.lineTo(ax - pw * 0.35, ly + ph * 0.5);
              ctx.closePath();
              ctx.fillStyle = PAL.stoneMid;
              ctx.fill();
              strokeInk(ctx, PAL.rose, 1.6, 5);

              // Inner pier chevron warning mark
              ctx.beginPath();
              ctx.moveTo(ax - 5, ly - 5);
              ctx.lineTo(ax + 5, ly + 5);
              ctx.moveTo(ax + 5, ly - 5);
              ctx.lineTo(ax - 5, ly + 5);
              strokeInk(ctx, 'rgba(242, 104, 128, 0.72)', 1.3, 0);
            }
          }
        }

        // Arrival Grand Quay Mooring Arch at span === lag.spans
        const goalX = spanX(lag.spans);
        const goalLane = lag.arches[lag.spans - 1].openLane;
        const goalY = laneY(goalLane);
        drawLightPool(ctx, goalX + 10, goalY, 44, PAL.tealRgb, 0.18);
        ctx.beginPath();
        ctx.moveTo(goalX + 8, canalTopY + 8);
        ctx.lineTo(goalX + 8, canalBotY - 8);
        strokeInk(ctx, PAL.teal, 2.0, 6);

        // --- 4. GONDOLA & ARTICULATED GONDOLIER ---
        const gx = spanX(hullXSpring.value) + bumpRecoilSpring.value * 8;
        const gy = laneY(hullYSpring.value) + Math.sin(time * 2.8) * 2.0;
        const scale = clamp(w / 1000, 0.68, 1.15);

        ctx.save();
        ctx.translate(gx, gy);
        ctx.scale(scale, scale);

        const hullRoll = clamp((hullYSpring.target - hullYSpring.value) * 0.14, -0.18, 0.18);
        ctx.rotate(hullRoll);

        // Soft gondola glow on water
        drawLightPool(ctx, 4, 6, 56, PAL.tealRgb, 0.16);

        // Gondola shadow reflection under hull
        ctx.beginPath();
        ctx.ellipse(0, 12, 52, 9, 0, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(2, 5, 10, 0.55)';
        ctx.fill();

        // Sleek Venetian Gondola Hull
        ctx.beginPath();
        ctx.moveTo(-54, -12); // upturned stern
        ctx.quadraticCurveTo(-40, 10, -8, 11);
        ctx.lineTo(18, 11);
        ctx.quadraticCurveTo(46, 9, 58, -14); // upturned bow
        ctx.quadraticCurveTo(48, -2, 34, 2);
        ctx.lineTo(-34, 2);
        ctx.quadraticCurveTo(-46, -1, -54, -12);
        ctx.closePath();
        ctx.fillStyle = PAL.hullDark;
        ctx.fill();
        strokeInk(ctx, PAL.teal, 1.7, 6);

        // Gold waterline trim stripe
        ctx.beginPath();
        ctx.moveTo(-36, 5);
        ctx.quadraticCurveTo(0, 8, 38, 4);
        strokeInk(ctx, PAL.gold, 1.2, 0);

        // Iconic Venetian Ferro bow ornament (curved steel blade + 6 prongs)
        ctx.beginPath();
        ctx.moveTo(54, -8);
        ctx.quadraticCurveTo(64, -22, 56, -28);
        ctx.quadraticCurveTo(60, -20, 56, -12);
        strokeInk(ctx, INK.chalk, 1.8, 4);
        for (let p = 0; p < 5; p++) {
          const py = -12 - p * 3.1;
          ctx.beginPath();
          ctx.moveTo(58, py);
          ctx.lineTo(65, py - 1);
          strokeInk(ctx, INK.chalkSoft, 1.2, 0);
        }

        // Venetian Rose velvet seat cushion mid-ship
        ctx.beginPath();
        ctx.moveTo(-10, 2);
        ctx.quadraticCurveTo(-8, -7, 4, -7);
        ctx.lineTo(16, -7);
        ctx.quadraticCurveTo(22, -7, 22, 2);
        ctx.closePath();
        ctx.fillStyle = `rgba(${PAL.roseRgb}, 0.45)`;
        ctx.fill();
        strokeInk(ctx, PAL.rose, 1.3, 0);

        // Bow lantern
        drawLightPool(ctx, 41, -7, 20, PAL.goldRgb, 0.35);
        ctx.beginPath();
        ctx.arc(41, -7, 3.2, 0, Math.PI * 2);
        ctx.fillStyle = PAL.gold;
        ctx.fill();

        // Articulated Gondolier on Stern Poppa Deck
        ctx.save();
        ctx.translate(-35, -3);

        // Legs braced on stern deck
        ctx.beginPath();
        ctx.moveTo(-4, 0);
        ctx.lineTo(-7, -9);
        ctx.lineTo(-2, -17);
        ctx.moveTo(5, 0);
        ctx.lineTo(7, -9);
        ctx.lineTo(3, -17);
        strokeInk(ctx, '#D8E2F0', 2.4, 0);

        // Leaning torso + striped shirt
        ctx.save();
        ctx.translate(0, -17);
        ctx.rotate(leanSpring.value);

        // Torso capsule path
        ctx.beginPath();
        ctx.moveTo(-6, 0);
        ctx.lineTo(-7, -15);
        ctx.quadraticCurveTo(0, -19, 7, -15);
        ctx.lineTo(6, 0);
        ctx.closePath();

        ctx.save();
        ctx.clip();
        ctx.fillStyle = INK.chalk;
        ctx.fill();
        for (let sy = -18; sy <= 2; sy += 4.5) {
          ctx.beginPath();
          ctx.moveTo(-10, sy);
          ctx.lineTo(10, sy);
          strokeInk(ctx, PAL.rose, 2.0, 0);
        }
        ctx.restore();
        strokeInk(ctx, INK.chalk, 1.3, 0);

        // Head + Straw Boater Hat with Rose Ribbon
        ctx.beginPath();
        ctx.arc(1, -23, 5.2, 0, Math.PI * 2);
        ctx.fillStyle = '#E8D5C4';
        ctx.fill();
        strokeInk(ctx, INK.chalkSoft, 1.2, 0);

        // Boater hat crown & brim
        ctx.beginPath();
        ctx.moveTo(-9, -26.5);
        ctx.lineTo(11, -26.5);
        strokeInk(ctx, PAL.gold, 2.2, 0);
        ctx.beginPath();
        ctx.moveTo(-5, -27);
        ctx.lineTo(-4.5, -31.5);
        ctx.lineTo(6.5, -31.5);
        ctx.lineTo(7, -27);
        ctx.closePath();
        ctx.fillStyle = PAL.gold;
        ctx.fill();
        // Rose hat ribbon + trailing streamer
        ctx.beginPath();
        ctx.moveTo(-5, -27.8);
        ctx.lineTo(7, -27.8);
        strokeInk(ctx, PAL.rose, 1.8, 0);
        ctx.beginPath();
        ctx.moveTo(-5, -27.8);
        ctx.quadraticCurveTo(-11, -26 + Math.sin(time * 6) * 2.2, -16, -24 + Math.cos(time * 5) * 2);
        strokeInk(ctx, PAL.rose, 1.5, 0);

        // Oarlock post (forcola) + Sweeping Brass-Tipped Oar + Articulated Arms
        const oarPivotX = 7;
        const oarPivotY = -6;
        const oarAng = oarAngleSpring.value;
        const dipOffset = oarDipSpring.value * 5;
        const handTopX = oarPivotX - Math.sin(oarAng) * 16;
        const handTopY = oarPivotY - Math.cos(oarAng) * 16;
        const bladeX = oarPivotX + Math.sin(oarAng) * 34;
        const bladeY = oarPivotY + Math.cos(oarAng) * 34 + dipOffset;

        // Arms reaching to oar handle
        ctx.beginPath();
        ctx.moveTo(4, -14);
        ctx.lineTo(9, -10);
        ctx.lineTo(handTopX, handTopY);
        ctx.moveTo(-4, -13);
        ctx.lineTo(1, -8);
        ctx.lineTo(oarPivotX - Math.sin(oarAng) * 8, oarPivotY - Math.cos(oarAng) * 8);
        strokeInk(ctx, INK.chalk, 2.0, 0);

        // Oar shaft
        ctx.beginPath();
        ctx.moveTo(handTopX - Math.sin(oarAng) * 5, handTopY - Math.cos(oarAng) * 5);
        ctx.lineTo(bladeX, bladeY);
        strokeInk(ctx, PAL.gold, 2.2, 4);

        // Brass-tipped oar blade
        const bx1 = bladeX + Math.sin(oarAng) * 10;
        const by1 = bladeY + Math.cos(oarAng) * 10;
        ctx.beginPath();
        ctx.moveTo(bladeX, bladeY);
        ctx.lineTo(bx1, by1);
        strokeInk(ctx, PAL.teal, 4.4, 8);

        ctx.restore(); // end torso lean
        ctx.restore(); // end gondolier
        ctx.restore(); // end gondola

        // Splash arcs from oar strokes
        for (const sp of splashArcs) {
          const sx = spanX(sp.span);
          const sy = laneY(sp.lane) + 6;
          const p = sp.age / sp.dur;
          const rad = (sp.big ? 24 : 15) * p + 6;
          ctx.beginPath();
          ctx.arc(sx - 12, sy, rad, Math.PI * 0.15, Math.PI * 0.85);
          strokeInk(
            ctx,
            sp.big
              ? `rgba(${PAL.tealRgb}, ${(1 - p).toFixed(2)})`
              : `rgba(${PAL.goldRgb}, ${(1 - p).toFixed(2)})`,
            2.0,
            4
          );
        }

        // --- 5. DIEGETIC HEADER, DIAMONDS & PLAIN-ENGLISH CAPTION ---
        drawStageHeader(ctx, 24, 30, `Lagoon ${stageIdx + 1}/${LAGOONS.length}: ${lag.name}`, PAL.teal);
        drawStageDiamonds(ctx, w - 44, 32, LAGOONS.length, stageIdx, PAL.gold);

        let caption = lag.caption;
        let captionColor = INK.chalkSoft;
        let captionAccent = null;

        if (clearHold > 0) {
          caption = 'All lagoons crossed cleanly. Gondola moored for the night.';
          captionColor = PAL.teal;
          captionAccent = PAL.teal;
        } else if (bumpTimer > 0 && bumpMsg) {
          caption = bumpMsg;
          captionColor = PAL.rose;
          captionAccent = PAL.rose;
        } else if (rippleHintTimer > 0) {
          caption = 'Alternate two different right-hand keys to stroke the oar forward.';
          captionColor = PAL.gold;
          captionAccent = PAL.gold;
        } else if (safeFrame.leftHeldNotes && safeFrame.leftHeldNotes.length > 0 && lag.lanes === 3) {
          const laneName = currentLane === 1 ? 'middle lane (black key)' : 'top lane (white key)';
          caption = `Steering ${laneName}. Alternate right-hand keys to glide through span ${span + 1}.`;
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
          rightNote: 'L: LANE · R: ROW ALT',
        };
      },

      destroy() {},
    };
  },
};
