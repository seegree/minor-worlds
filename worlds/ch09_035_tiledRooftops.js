// worlds/ch09_035_tiledRooftops.js — #035 TILED ROOFTOPS (Chapter 09 • Velocity Gait & Stealth)
// Nocturne Instrument Cinema v2: Moonlit Parisian Mansard Rooftops, Shuttered Attic Watchmen & Rose-Scarved Cat.
// Palette: Moonlight Periwinkle (#7C9BFF) • Lantern Amber (#FFB84D) • Chimney Rose (#F26488) on #05070C.
// Input Grammar (VELOCITY_TOUCH):
//   - Soft (p):    +1 tile silent tiptoe (noise radius 0 — safe past sleeping watchmen)
//   - Medium (mf): +2 tile poised leap (noise radius 1.0)
//   - Hard (f):    +3 tile alley vault (noise radius 1.5 — clears 2-tile dark alley chasms!)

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
  periwinkle: '#7C9BFF',
  periwinkleRgb: '124, 155, 255',
  amber: '#FFB84D',
  amberRgb: '255, 184, 77',
  rose: '#F26488',
  roseRgb: '242, 100, 136',
  slate: '#5C667D',
  chalk: '#F2F4F8',
};

const GAIT_SPECS = {
  p: { step: 1, noiseRadius: 0, label: 'p · +1 tiptoe' },
  mf: { step: 2, noiseRadius: 1.0, label: 'mf · +2 leap' },
  f: { step: 3, noiseRadius: 1.5, label: 'f · +3 vault' },
};

const ROOFTOPS = [
  {
    name: 'Mansard I',
    goal: 5,
    gaps: [3],
    watchmen: [],
    caption: 'Tap softly to tiptoe (+1), medium to leap (+2), or hard to vault (+3) over the alley gap',
  },
  {
    name: 'Mansard II',
    goal: 7,
    gaps: [4],
    watchmen: [
      { anchor: 1.5, guardTiles: [1, 2], label: 'Dormer Watch' },
    ],
    caption: 'Tiptoe softly past the sleeping watchman window, then leap cleanly across the gap',
  },
  {
    name: 'Mansard III',
    goal: 9,
    gaps: [4, 5],
    watchmen: [
      { anchor: 1.5, guardTiles: [1, 2], label: 'West Attic' },
      { anchor: 8.0, guardTiles: [8], label: 'East Attic' },
    ],
    caption: 'Quiet paws near both glowing shutters, and one bold vault across the double alley chasm',
  },
];

export const tiledRooftopsWorld = {
  id: '035_tiled_rooftops',
  number: 35,
  chapter: 9,
  slotInChapter: 3,
  title: 'TILED ROOFTOPS',
  subtitle: 'Moonlit Paris Mansards',
  normalizationMode: 'VELOCITY_TOUCH',
  pacing: 'untimed',

  create() {
    let foley = null;
    let roofIdx = 0;

    // Phase: 'IDLE' | 'LEAP' | 'FALL' | 'WAKE' | 'ADVANCE' | 'CLEAR'
    let phase = 'IDLE';
    let catTile = 0;
    let leapFrom = 0;
    let leapTo = 0;
    let leapTier = 'p';
    let leapT = 0;
    let leapDur = 0.28;

    let lastGaitText = 'Ready on the eaves';
    let resetTimer = 0;
    let wakeWatchIdx = -1;
    let fallTile = 0;
    let advanceTimer = 0;
    let clearHold = 0;
    let time = 0;

    const catXSpring = new SmoothSpring(0, 210, 22);
    const catYSpring = new SmoothSpring(0, 220, 18);
    const scarfWaveSpring = new SmoothSpring(0, 140, 14);
    const crouchSpring = new SmoothSpring(0, 250, 20);
    const lanternSweepSpring = new SmoothSpring(0, 190, 16);

    let noiseRings = [];
    let roofTileDip = [];

    function spawnNoiseRing(tile, maxR, color, rgbCsv, rings = 2) {
      for (let i = 0; i < rings; i++) {
        noiseRings.push({
          tile,
          r: 6 + i * 7,
          maxR: maxR + i * 14,
          alpha: 0.85 - i * 0.22,
          color,
          rgbCsv,
        });
      }
    }

    function loadRooftop(idx) {
      roofIdx = idx;
      const roof = ROOFTOPS[idx];
      phase = 'IDLE';
      catTile = 0;
      leapFrom = 0;
      leapTo = 0;
      leapT = 0;
      resetTimer = 0;
      wakeWatchIdx = -1;
      fallTile = 0;
      advanceTimer = 0;
      lastGaitText = `${roof.name} · tile 0 of ${roof.goal}`;

      catXSpring.snap(0);
      catYSpring.snap(0);
      scarfWaveSpring.snap(0);
      crouchSpring.snap(0);
      lanternSweepSpring.snap(0);

      noiseRings = [];
      roofTileDip = Array.from({ length: roof.goal + 2 }, () => new SmoothSpring(0, 220, 15));
    }

    function checkWakeWatchman(roof, tile, noiseRadius) {
      if (noiseRadius <= 0) return -1;
      for (let i = 0; i < roof.watchmen.length; i++) {
        const w = roof.watchmen[i];
        for (const gt of w.guardTiles) {
          if (Math.abs(tile - gt) <= noiseRadius + 1e-6) {
            return i;
          }
        }
      }
      return -1;
    }

    function resolveLanding() {
      const roof = ROOFTOPS[roofIdx];
      const spec = GAIT_SPECS[leapTier] || GAIT_SPECS.mf;
      catTile = leapTo;
      catXSpring.target = catTile;
      catYSpring.target = 0;
      crouchSpring.kick(1.2);

      // 1. Alley chasm or overshooting the far gutter
      if (roof.gaps.includes(catTile) || catTile > roof.goal) {
        phase = 'FALL';
        fallTile = clamp(catTile, 0, roof.goal + 0.65);
        resetTimer = 0.48;
        lastGaitText = catTile > roof.goal ? 'Slipped past the far eave' : 'Dropped into the alley chasm';
        foley?.playWaterBallast(false);
        foley?.playResetSoft();
        return;
      }

      if (roofTileDip[catTile]) {
        roofTileDip[catTile].kick(leapTier === 'f' ? 16 : leapTier === 'mf' ? 10 : 4);
      }

      // 2. Noise ring emission & watchman check (checked even on goal chimney so loud landings near watchmen wake!)
      if (spec.noiseRadius > 0) {
        const ringPx = spec.noiseRadius * 52;
        spawnNoiseRing(
          catTile,
          ringPx,
          leapTier === 'f' ? PAL.rose : PAL.amber,
          leapTier === 'f' ? PAL.roseRgb : PAL.amberRgb,
          leapTier === 'f' ? 3 : 2
        );
      } else {
        spawnNoiseRing(catTile, 16, PAL.periwinkle, PAL.periwinkleRgb, 1);
      }

      const wokenIdx = checkWakeWatchman(roof, catTile, spec.noiseRadius);
      if (wokenIdx >= 0) {
        phase = 'WAKE';
        wakeWatchIdx = wokenIdx;
        resetTimer = 0.48;
        lanternSweepSpring.snap(0);
        lanternSweepSpring.target = 1;
        lastGaitText = 'Loud landing woke the attic watchman';
        foley?.playGraniteClang();
        foley?.playResetSoft();
        return;
      }

      // 3. Safe landing on goal chimney!
      if (catTile === roof.goal) {
        foley?.playBellChime(74);
        spawnNoiseRing(catTile, 48, PAL.rose, PAL.roseRgb, 3);
        lastGaitText = `Perched on ${roof.name} chimney`;
        if (roofIdx + 1 < ROOFTOPS.length) {
          phase = 'ADVANCE';
          advanceTimer = 0.56;
        } else {
          foley?.playWorldStinger('tabletop');
          phase = 'CLEAR';
          clearHold = 0.01;
        }
        return;
      }

      // 4. Safe intermediate roof tile
      if (leapTier === 'p') {
        foley?.playGlassPuff('p');
      } else if (leapTier === 'mf') {
        foley?.playSurfaceStep(catTile / Math.max(1, roof.goal));
      } else {
        foley?.playWoodCheckerJump(1);
      }

      lastGaitText = `${spec.label} · tile ${catTile} of ${roof.goal}`;
      phase = 'IDLE';
    }

    function triggerLeap(tier) {
      const roof = ROOFTOPS[roofIdx];
      const spec = GAIT_SPECS[tier] || GAIT_SPECS.mf;
      leapTier = tier;
      leapFrom = catTile;
      leapTo = catTile + spec.step;
      leapT = 0;
      leapDur = tier === 'p' ? 0.22 : tier === 'mf' ? 0.30 : 0.38;
      phase = 'LEAP';

      crouchSpring.kick(-1.4);
      scarfWaveSpring.kick(tier === 'f' ? 28 : tier === 'mf' ? 18 : 9);

      if (tier === 'p') {
        foley?.playGlassPuff('p');
      } else if (tier === 'mf') {
        foley?.playWoodCheckerJump(0);
      } else {
        foley?.playBilliardClack(0.75);
      }
      lastGaitText = `${spec.label}...`;
    }

    return {
      init(env) {
        foley = env?.foley || null;
        clearHold = 0;
        time = 0;
        loadRooftop(0);
      },

      resetRoom() {
        foley?.playResetSoft();
        loadRooftop(roofIdx);
      },

      onInput(evt) {
        if (!evt || evt.type !== 'noteOn') return;
        if (phase !== 'IDLE' || clearHold > 0 || advanceTimer > 0) return;

        const vel = evt.velocity ?? 78;
        const tier = evt.dynamicTier || (vel < 58 ? 'p' : vel <= 96 ? 'mf' : 'f');
        triggerLeap(tier);
      },

      update(dt) {
        const step = Math.min(dt, 0.05);
        time += step;

        catXSpring.update(step);
        catYSpring.update(step);
        scarfWaveSpring.update(step);
        crouchSpring.update(step);
        lanternSweepSpring.update(step);
        for (const sp of roofTileDip) sp.update(step);

        for (let i = noiseRings.length - 1; i >= 0; i--) {
          const ring = noiseRings[i];
          ring.r = lerp(ring.r, ring.maxR, Math.min(1, step * 6.5));
          ring.alpha -= step * 1.65;
          if (ring.alpha <= 0) noiseRings.splice(i, 1);
        }

        if (clearHold > 0) {
          clearHold += step;
          if (clearHold >= 0.85) return { cleared: true };
          return null;
        }

        if (advanceTimer > 0) {
          advanceTimer -= step;
          if (advanceTimer <= 0) {
            loadRooftop(roofIdx + 1);
          }
          return null;
        }

        if (phase === 'LEAP') {
          leapT = Math.min(1, leapT + step / leapDur);
          const ease = 1 - Math.pow(1 - leapT, 2.2);
          catXSpring.snap(lerp(leapFrom, leapTo, ease));
          const arcHeight = leapTier === 'f' ? 1.55 : leapTier === 'mf' ? 0.95 : 0.42;
          catYSpring.snap(-Math.sin(leapT * Math.PI) * arcHeight);
          if (leapT >= 1) {
            resolveLanding();
          }
        } else if (phase === 'FALL' || phase === 'WAKE') {
          resetTimer -= step;
          if (phase === 'FALL') {
            catYSpring.target = 2.4;
          }
          if (resetTimer <= 0) {
            loadRooftop(roofIdx);
          }
        }

        return null;
      },

      render(ctx, w, h) {
        const roof = ROOFTOPS[roofIdx];
        paintStageBackdrop(ctx, w, h, {
          spotX: w * 0.36,
          spotY: h * 0.28,
          spotR: Math.max(w, h) * 0.68,
          spotColor: 'rgba(64, 88, 156, 0.26)',
        });

        drawStageHeader(ctx, 26, 32, `${roof.name} · ${lastGaitText}`, PAL.periwinkle);
        drawStageDiamonds(ctx, w - 44, 32, ROOFTOPS.length, roofIdx, PAL.rose);

        // Crescent moon & Paris skyline backdrop
        const moonX = w * 0.11;
        const moonY = Math.max(82, h * 0.21);
        drawCrescentMoon(ctx, moonX, moonY, Math.min(w, h) * 0.055, time);
        drawParisSkyline(ctx, w, h);

        // Mansard geometry layout across screen
        const marginX = Math.max(62, w * 0.105);
        const usableW = Math.max(240, w - marginX * 2);
        const tileStep = usableW / Math.max(1, roof.goal);
        const roofLineY = clamp(h * 0.63, 210, h - 108);

        const tileToX = (t) => marginX + t * tileStep;

        // Draw mansard roof spans & alley chasms
        drawMansardArchitecture(ctx, roof, roofLineY, tileStep, tileToX, h, roofTileDip, time);

        // Draw sleeping / waking attic watchman dormer windows
        for (let i = 0; i < roof.watchmen.length; i++) {
          const wm = roof.watchmen[i];
          const isWoken = phase === 'WAKE' && wakeWatchIdx === i;
          const catPxX = tileToX(catXSpring.value);
          drawWatchmanDormer(
            ctx,
            tileToX(wm.anchor),
            roofLineY + 52,
            tileStep,
            wm,
            isWoken,
            lanternSweepSpring.value,
            catPxX,
            roofLineY - 12,
            time
          );
        }

        // Draw goal brick chimney & rose lantern beacon
        const goalX = tileToX(roof.goal);
        drawGoalChimney(ctx, goalX, roofLineY, tileStep, catTile === roof.goal && phase !== 'LEAP', time);

        // Draw velocity noise rings on the tiles
        for (const ring of noiseRings) {
          const rx = tileToX(ring.tile);
          const ry = roofLineY - 2;
          ctx.save();
          ctx.globalAlpha = clamp(ring.alpha, 0, 1);
          drawLightPool(ctx, rx, ry, ring.r * 0.85, ring.rgbCsv, 0.14);
          ctx.beginPath();
          ctx.ellipse(rx, ry, ring.r, ring.r * 0.28, 0, 0, Math.PI * 2);
          strokeInk(ctx, ring.color, 1.5, 6);
          ctx.restore();
        }

        // Draw subtle gait markers ahead of idle cat
        if (phase === 'IDLE') {
          drawGaitHints(ctx, roof, catTile, roofLineY, tileToX, tileStep, time);
        }

        // Draw the black-ink prowling rooftop cat wearing a trailing Chimney Rose scarf
        const catPxX = tileToX(catXSpring.value);
        const dipOffset =
          phase === 'IDLE' && roofTileDip[catTile] ? roofTileDip[catTile].value * 0.45 : 0;
        const catPxY = roofLineY + catYSpring.value * Math.min(54, tileStep * 0.62) + dipOffset;
        const fallFade = phase === 'FALL' ? clamp(1 - (catYSpring.value / 2.2), 0.15, 1) : 1;

        drawRooftopCat(
          ctx,
          catPxX,
          catPxY,
          {
            isLeaping: phase === 'LEAP',
            leapProgress: leapT,
            crouch: crouchSpring.value,
            scarfWave: scarfWaveSpring.value,
            tier: leapTier,
            alpha: fallFade,
            alert: phase === 'WAKE',
            time,
          }
        );

        // Diegetic gait key legend centered cleanly in the upper sky band
        drawGaitLegend(ctx, w, 68, phase === 'LEAP' ? leapTier : null);

        // Required bottom caption
        drawStageCaption(ctx, w, h, roof.caption, {
          color: phase === 'WAKE' || phase === 'FALL' ? PAL.rose : INK.chalkSoft,
          accent: phase === 'WAKE' || phase === 'FALL' ? PAL.rose : PAL.periwinkle,
        });
      },

      getPianoSpec() {
        return {
          range: [48, 72],
          showVelocity: true,
        };
      },

      destroy() {},
    };
  },
};

// ---------------------------------------------------------------------------
// Nocturne Instrument Cinema v2 Artwork Helpers
// ---------------------------------------------------------------------------

function drawCrescentMoon(ctx, cx, cy, r, time) {
  drawLightPool(ctx, cx, cy, r * 3.8, PAL.periwinkleRgb, 0.20);
  drawLightPool(ctx, cx, cy, r * 2.0, '242, 244, 248', 0.16);

  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, r, -Math.PI * 0.38, Math.PI * 0.68, false);
  ctx.arc(cx + r * 0.44, cy - r * 0.16, r * 0.82, Math.PI * 0.62, -Math.PI * 0.46, true);
  ctx.closePath();

  const grad = ctx.createRadialGradient(cx - r * 0.3, cy - r * 0.2, 2, cx, cy, r * 1.2);
  grad.addColorStop(0, 'rgba(242, 244, 248, 0.92)');
  grad.addColorStop(1, 'rgba(124, 155, 255, 0.36)');
  ctx.fillStyle = grad;
  ctx.fill();
  strokeInk(ctx, PAL.periwinkle, 1.5, 8);

  // Subtle moonlight halo ring
  const pulse = Math.sin(time * 1.4) * 2.5;
  ctx.beginPath();
  ctx.arc(cx, cy, r * 1.65 + pulse, 0, Math.PI * 2);
  strokeInk(ctx, 'rgba(124, 155, 255, 0.18)', 1.0, 0);
  ctx.restore();
}

function drawParisSkyline(ctx, w, h) {
  const horizonY = h * 0.56;
  ctx.save();

  // Distant layered mansard silhouettes & spires
  ctx.beginPath();
  ctx.moveTo(0, h);
  ctx.lineTo(0, horizonY + 12);

  const bumps = 14;
  for (let i = 0; i <= bumps; i++) {
    const t = i / bumps;
    const x = t * w;
    const ridgeH = 18 + seeded(i * 11.3) * 34;
    const y = horizonY - ridgeH;
    if (i === 5) {
      // Distant spire / iron lattice tower silhouette
      ctx.lineTo(x - 16, horizonY - 12);
      ctx.quadraticCurveTo(x - 4, horizonY - 56, x, horizonY - 82);
      ctx.quadraticCurveTo(x + 4, horizonY - 56, x + 16, horizonY - 12);
    } else if (i === 10) {
      // Distant Pantheon/Sacré dome arc
      ctx.lineTo(x - 24, horizonY - 10);
      ctx.quadraticCurveTo(x, horizonY - 54, x + 24, horizonY - 10);
    } else {
      ctx.lineTo(x, y);
    }
  }
  ctx.lineTo(w, h);
  ctx.closePath();

  const grad = ctx.createLinearGradient(0, horizonY - 80, 0, h);
  grad.addColorStop(0, 'rgba(21, 26, 38, 0.72)');
  grad.addColorStop(1, 'rgba(5, 7, 12, 0.96)');
  ctx.fillStyle = grad;
  ctx.fill();
  strokeInk(ctx, 'rgba(92, 102, 125, 0.28)', 1.1, 0);
  ctx.restore();
}

function drawMansardArchitecture(ctx, roof, roofLineY, tileStep, tileToX, h, roofTileDip, time) {
  // Build continuous roof segments separated by alley gaps
  const segments = [];
  let segStart = 0;
  for (let t = 0; t <= roof.goal; t++) {
    if (roof.gaps.includes(t)) {
      if (t - 1 >= segStart) segments.push([segStart, t - 1]);
      segStart = t + 1;
    }
  }
  if (roof.goal >= segStart) segments.push([segStart, roof.goal]);

  for (const [s0, s1] of segments) {
    const xLeft = tileToX(s0) - tileStep * 0.44;
    const xRight = tileToX(s1) + tileStep * 0.44;
    const bodyBottom = h - 38;
    const eaveY = roofLineY + 18;

    // Mansard zinc roof slope + lower limestone facade
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(xLeft + 10, roofLineY);
    ctx.lineTo(xRight - 10, roofLineY);
    ctx.quadraticCurveTo(xRight + 2, roofLineY + 8, xRight, eaveY);
    ctx.lineTo(xRight - 4, bodyBottom);
    ctx.lineTo(xLeft + 4, bodyBottom);
    ctx.lineTo(xLeft, eaveY);
    ctx.quadraticCurveTo(xLeft - 2, roofLineY + 8, xLeft + 10, roofLineY);
    ctx.closePath();

    const roofGrad = ctx.createLinearGradient(0, roofLineY, 0, bodyBottom);
    roofGrad.addColorStop(0, 'rgba(38, 45, 61, 0.85)');
    roofGrad.addColorStop(0.26, 'rgba(21, 26, 38, 0.92)');
    roofGrad.addColorStop(1, 'rgba(9, 13, 22, 0.98)');
    ctx.fillStyle = roofGrad;
    ctx.fill();
    strokeInk(ctx, PAL.periwinkle, 1.5, 4);

    // Zinc cornice seam
    ctx.beginPath();
    ctx.moveTo(xLeft + 2, eaveY + 14);
    ctx.lineTo(xRight - 2, eaveY + 14);
    strokeInk(ctx, 'rgba(124, 155, 255, 0.34)', 1.2, 0);

    // Scalloped slate tile ridge arches along the top roofline
    for (let t = s0; t <= s1; t++) {
      const tx = tileToX(t);
      const dip = roofTileDip[t] ? roofTileDip[t].value * 0.45 : 0;
      const ty = roofLineY + dip;

      // Curved scalloped slate tile
      ctx.beginPath();
      ctx.moveTo(tx - tileStep * 0.34, ty + 6);
      ctx.quadraticCurveTo(tx, ty - 5, tx + tileStep * 0.34, ty + 6);
      strokeInk(ctx, 'rgba(124, 155, 255, 0.56)', 1.35, 2);

      // Subtle step notch & tile number for effortless reading
      ctx.beginPath();
      ctx.moveTo(tx - 5, ty + 1);
      ctx.lineTo(tx + 5, ty + 1);
      strokeInk(ctx, PAL.slate, 1.2, 0);
    }
    ctx.restore();
  }

  // Draw alley chasm depth rails & moonlight fog at each gap
  for (const g of roof.gaps) {
    const gx = tileToX(g);
    drawLightPool(ctx, gx, roofLineY + 64, tileStep * 0.9, PAL.periwinkleRgb, 0.08);
    ctx.save();
    // Vertical chasm rim lines
    ctx.beginPath();
    ctx.moveTo(gx - tileStep * 0.42, roofLineY + 14);
    ctx.lineTo(gx - tileStep * 0.42, h - 42);
    ctx.moveTo(gx + tileStep * 0.42, roofLineY + 14);
    ctx.lineTo(gx + tileStep * 0.42, h - 42);
    strokeInk(ctx, 'rgba(92, 102, 125, 0.32)', 1.1, 0);

    // Delicate iron gutter bracket curling into the chasm
    const sway = Math.sin(time * 1.8 + g) * 1.2;
    ctx.beginPath();
    ctx.moveTo(gx - tileStep * 0.42, roofLineY + 14);
    ctx.quadraticCurveTo(gx - tileStep * 0.25, roofLineY + 26 + sway, gx - tileStep * 0.30, roofLineY + 18);
    strokeInk(ctx, PAL.periwinkle, 1.2, 0);
    ctx.restore();
  }
}

function drawWatchmanDormer(ctx, cx, cy, tileStep, wm, isWoken, sweepVal, catX, catY, time) {
  const winW = clamp(tileStep * 0.62, 34, 58);
  const winH = winW * 1.12;

  ctx.save();
  // Warm amber backlight from the shuttered dormer
  drawLightPool(
    ctx,
    cx,
    cy,
    winW * (isWoken ? 2.4 : 1.45),
    isWoken ? PAL.roseRgb : PAL.amberRgb,
    isWoken ? 0.32 : 0.16
  );

  // Arched dormer hood
  ctx.beginPath();
  ctx.moveTo(cx - winW * 0.62, cy - winH * 0.32);
  ctx.quadraticCurveTo(cx, cy - winH * 0.92, cx + winW * 0.62, cy - winH * 0.32);
  ctx.lineTo(cx + winW * 0.52, cy + winH * 0.52);
  ctx.lineTo(cx - winW * 0.52, cy + winH * 0.52);
  ctx.closePath();
  ctx.fillStyle = 'rgba(18, 22, 34, 0.94)';
  ctx.fill();
  strokeInk(ctx, isWoken ? PAL.rose : PAL.amber, 1.5, isWoken ? 10 : 4);

  // Inner warm amber glass arch
  ctx.beginPath();
  ctx.moveTo(cx - winW * 0.32, cy - winH * 0.22);
  ctx.quadraticCurveTo(cx, cy - winH * 0.58, cx + winW * 0.32, cy - winH * 0.22);
  ctx.lineTo(cx + winW * 0.32, cy + winH * 0.36);
  ctx.lineTo(cx - winW * 0.32, cy + winH * 0.36);
  ctx.closePath();
  const paneGrad = ctx.createRadialGradient(cx, cy, 4, cx, cy, winW * 0.6);
  paneGrad.addColorStop(0, isWoken ? 'rgba(242, 100, 136, 0.55)' : 'rgba(255, 184, 77, 0.42)');
  paneGrad.addColorStop(1, 'rgba(255, 184, 77, 0.08)');
  ctx.fillStyle = paneGrad;
  ctx.fill();
  strokeInk(ctx, PAL.amber, 1.2, 4);

  // Half-drawn wooden louver shutters flanking the window
  for (const dir of [-1, 1]) {
    const sx = cx + dir * (winW * 0.46);
    ctx.beginPath();
    ctx.moveTo(sx - dir * 5, cy - winH * 0.24);
    ctx.lineTo(sx + dir * 7, cy - winH * 0.20);
    ctx.lineTo(sx + dir * 7, cy + winH * 0.38);
    ctx.lineTo(sx - dir * 5, cy + winH * 0.38);
    ctx.closePath();
    ctx.fillStyle = 'rgba(28, 34, 48, 0.9)';
    ctx.fill();
    strokeInk(ctx, PAL.slate, 1.1, 0);
  }

  // Sleeping 'Z' curve arcs OR Waking Lantern Beam!
  if (!isWoken) {
    for (let z = 0; z < 2; z++) {
      const cycle = ((time * 0.65 + z * 0.5) % 1);
      const zx = cx + 8 + cycle * 12 + Math.sin(time * 2 + z) * 2;
      const zy = cy - winH * 0.52 - cycle * 22;
      const sz = 4.5 + cycle * 2.5;
      ctx.save();
      ctx.globalAlpha = Math.sin(cycle * Math.PI) * 0.78;
      ctx.beginPath();
      ctx.moveTo(zx - sz, zy - sz);
      ctx.lineTo(zx + sz, zy - sz);
      ctx.lineTo(zx - sz, zy + sz);
      ctx.lineTo(zx + sz, zy + sz);
      strokeInk(ctx, PAL.amber, 1.3, 4);
      ctx.restore();
    }
  } else {
    // Sweeping golden-rose watchman lantern beam toward the cat!
    const beamX = lerp(cx, catX, clamp(sweepVal, 0, 1));
    const beamY = lerp(cy - 10, catY, clamp(sweepVal, 0, 1));
    ctx.beginPath();
    ctx.moveTo(cx, cy - 4);
    ctx.lineTo(beamX - 28, beamY - 12);
    ctx.lineTo(beamX + 28, beamY + 12);
    ctx.closePath();
    const beamGrad = ctx.createLinearGradient(cx, cy, beamX, beamY);
    beamGrad.addColorStop(0, 'rgba(255, 184, 77, 0.45)');
    beamGrad.addColorStop(1, 'rgba(242, 100, 136, 0.14)');
    ctx.fillStyle = beamGrad;
    ctx.fill();
    strokeInk(ctx, PAL.amber, 1.4, 8);

    // Startled exclamation arc above window
    ctx.beginPath();
    ctx.moveTo(cx, cy - winH * 0.76);
    ctx.lineTo(cx, cy - winH * 0.96);
    strokeInk(ctx, PAL.rose, 2.0, 8);
  }

  // Subtle dashed guard zone bracket under the eaves
  const gLeft = cx - (wm.guardTiles.length * tileStep * 0.42);
  const gRight = cx + (wm.guardTiles.length * tileStep * 0.42);
  ctx.beginPath();
  ctx.moveTo(gLeft, cy - winH * 0.65);
  ctx.quadraticCurveTo(cx, cy - winH * 0.78, gRight, cy - winH * 0.65);
  strokeInk(ctx, isWoken ? PAL.rose : 'rgba(255, 184, 77, 0.34)', 1.15, 0);

  ctx.restore();
}

function drawGoalChimney(ctx, x, roofLineY, tileStep, reached, time) {
  const chW = clamp(tileStep * 0.56, 28, 46);
  const chH = 38;
  const topY = roofLineY - chH;

  drawLightPool(ctx, x, topY - 8, reached ? 64 : 44, PAL.roseRgb, reached ? 0.34 : 0.2);

  ctx.save();
  // Tapered brick chimney stack
  ctx.beginPath();
  ctx.moveTo(x - chW * 0.52, roofLineY + 2);
  ctx.lineTo(x - chW * 0.42, topY + 8);
  ctx.lineTo(x + chW * 0.42, topY + 8);
  ctx.lineTo(x + chW * 0.52, roofLineY + 2);
  ctx.closePath();

  fillLuminousShape(ctx, {
    cx: x,
    cy: topY + chH * 0.55,
    radius: chH,
    strokeColor: reached ? PAL.rose : PAL.amber,
    innerRgb: reached ? PAL.roseRgb : PAL.amberRgb,
    coreAlpha: 0.24,
    edgeAlpha: 0.05,
    lineWidth: 1.6,
    glow: reached ? 12 : 6,
  });

  // Ornate Parisian clay chimney pot cap
  ctx.beginPath();
  ctx.moveTo(x - chW * 0.3, topY + 8);
  ctx.quadraticCurveTo(x - chW * 0.26, topY - 4, x - chW * 0.16, topY - 12);
  ctx.lineTo(x + chW * 0.16, topY - 12);
  ctx.quadraticCurveTo(x + chW * 0.26, topY - 4, x + chW * 0.3, topY + 8);
  ctx.closePath();
  ctx.fillStyle = 'rgba(242, 100, 136, 0.2)';
  ctx.fill();
  strokeInk(ctx, PAL.rose, 1.5, 8);

  // Curling ribbon smoke wisps rising into night sky
  for (let w = 0; w < 2; w++) {
    ctx.beginPath();
    for (let s = 0; s <= 12; s++) {
      const t = s / 12;
      const sx = x + Math.sin(t * 4.5 + time * 1.9 + w * 2.1) * (5 + t * 9);
      const sy = topY - 14 - t * 38;
      if (s === 0) ctx.moveTo(sx, sy);
      else ctx.lineTo(sx, sy);
    }
    strokeInk(ctx, w === 0 ? 'rgba(242, 100, 136, 0.45)' : 'rgba(124, 155, 255, 0.32)', 1.2, 4);
  }
  ctx.restore();
}

function drawGaitHints(ctx, roof, catTile, roofLineY, tileToX, tileStep, time) {
  const pulse = 0.45 + Math.sin(time * 3.1) * 0.15;
  const arcs = [
    { step: 1, color: PAL.periwinkle, h: 14 },
    { step: 2, color: PAL.amber, h: 24 },
    { step: 3, color: PAL.rose, h: 36 },
  ];

  ctx.save();
  ctx.setLineDash([3, 4]);
  for (const arc of arcs) {
    const dest = catTile + arc.step;
    if (dest > roof.goal) continue;
    const x0 = tileToX(catTile);
    const x1 = tileToX(dest);
    const xm = (x0 + x1) * 0.5;
    ctx.globalAlpha = pulse * 0.58;
    ctx.beginPath();
    ctx.moveTo(x0, roofLineY - 4);
    ctx.quadraticCurveTo(xm, roofLineY - arc.h, x1, roofLineY - 4);
    strokeInk(ctx, arc.color, 1.05, 0);
  }
  ctx.restore();
}

function drawRooftopCat(ctx, x, y, opts) {
  const { isLeaping, leapProgress, crouch, scarfWave, tier, alpha, alert, time } = opts;

  ctx.save();
  ctx.globalAlpha = alpha;

  const breath = Math.sin(time * 2.8) * 1.1;
  const bodyStretch = isLeaping ? Math.sin(leapProgress * Math.PI) * 5.5 : -clamp(crouch, -1, 1.5) * 2.5;
  const tilt = isLeaping
    ? (0.5 - leapProgress) * (tier === 'f' ? -0.45 : -0.28)
    : crouch * 0.08;

  drawLightPool(ctx, x, y - 14, 34, PAL.roseRgb, 0.16);
  ctx.translate(x, y - 11);
  ctx.rotate(tilt);

  // Flowing S-curve black tail
  const tailSway = Math.sin(time * 3.6 + scarfWave * 0.25) * 5.5;
  ctx.beginPath();
  ctx.moveTo(-11 - bodyStretch * 0.4, -1);
  ctx.bezierCurveTo(
    -24,
    -12 + tailSway,
    -28,
    -24 - tailSway * 0.5,
    -19,
    -27 + tailSway * 0.4
  );
  strokeInk(ctx, PAL.periwinkle, 2.3, 4);

  // Articulated hind & fore legs (tucked neatly on leaps, poised on slate)
  const legSpread = isLeaping ? Math.sin(leapProgress * Math.PI) * 7 : 0;
  ctx.beginPath();
  // Hind leg
  ctx.moveTo(-8, 2);
  ctx.quadraticCurveTo(-11 - legSpread, 7, -7 - legSpread, 11 - (isLeaping ? 3 : 0));
  // Fore leg
  ctx.moveTo(8, 2);
  ctx.quadraticCurveTo(11 + legSpread, 6, 9 + legSpread, 11 - (isLeaping ? 3 : 0));
  strokeInk(ctx, PAL.chalk, 1.8, 3);

  // Sleek arched black-ink feline body silhouette
  ctx.beginPath();
  ctx.moveTo(-12 - bodyStretch * 0.4, 2);
  ctx.bezierCurveTo(
    -10,
    -9 + breath,
    5,
    -10 + breath,
    11 + bodyStretch * 0.4,
    -2
  );
  ctx.quadraticCurveTo(8, 5, -12 - bodyStretch * 0.4, 2);
  ctx.closePath();
  ctx.fillStyle = '#090D16';
  ctx.fill();
  strokeInk(ctx, PAL.periwinkle, 1.7, 5);

  // Cat head + twin pointed ears
  const headX = 12 + bodyStretch * 0.45;
  const headY = -6 + breath * 0.6;
  ctx.beginPath();
  ctx.arc(headX, headY, 6.2, 0, Math.PI * 2);
  ctx.fillStyle = '#090D16';
  ctx.fill();
  strokeInk(ctx, PAL.periwinkle, 1.55, 5);

  // Pointed ears
  ctx.beginPath();
  ctx.moveTo(headX - 4.2, headY - 4);
  ctx.lineTo(headX - 5.2, headY - 11.5);
  ctx.lineTo(headX - 0.5, headY - 5.8);
  ctx.moveTo(headX + 1.2, headY - 5.8);
  ctx.lineTo(headX + 4.4, headY - 11.5);
  ctx.lineTo(headX + 5.2, headY - 3.6);
  ctx.fillStyle = '#090D16';
  ctx.fill();
  strokeInk(ctx, PAL.periwinkle, 1.4, 4);

  // Luminous golden-amber feline eye slit
  ctx.beginPath();
  ctx.ellipse(headX + 2.4, headY - 0.6, 1.7, alert ? 2.2 : 1.2, 0, 0, Math.PI * 2);
  ctx.fillStyle = alert ? PAL.rose : PAL.amber;
  ctx.fill();

  // Signature Chimney Rose trailing scarf!
  const wave = Math.sin(time * 5.2) * 3.5 + clamp(scarfWave * 0.35, -8, 12);
  ctx.beginPath();
  ctx.moveTo(headX - 4, headY + 4);
  ctx.quadraticCurveTo(headX - 6, headY + 7, headX - 2, headY + 7);
  ctx.strokeStyle = PAL.rose;
  ctx.lineWidth = 3.0;
  ctx.lineCap = 'round';
  ctx.stroke();

  // Flowing two-ribbon scarf tail behind neck
  ctx.beginPath();
  ctx.moveTo(headX - 4, headY + 5);
  ctx.bezierCurveTo(
    headX - 16,
    headY + 3 + wave * 0.5,
    headX - 25,
    headY + 10 - wave * 0.6,
    headX - 33,
    headY + 6 + wave * 0.4
  );
  strokeInk(ctx, PAL.rose, 2.4, 7);

  ctx.beginPath();
  ctx.moveTo(headX - 4, headY + 6);
  ctx.bezierCurveTo(
    headX - 14,
    headY + 9 + wave * 0.3,
    headX - 22,
    headY + 14 - wave * 0.4,
    headX - 28,
    headY + 13 + wave * 0.5
  );
  strokeInk(ctx, 'rgba(242, 100, 136, 0.72)', 1.7, 4);

  ctx.restore();
}

function drawGaitLegend(ctx, w, y, activeTier) {
  const items = [
    { tier: 'p', text: 'Soft · +1 tiptoe', color: PAL.periwinkle },
    { tier: 'mf', text: 'Medium · +2 leap', color: PAL.amber },
    { tier: 'f', text: 'Hard · +3 vault', color: PAL.rose },
  ];

  ctx.save();
  const compact = w < 720;
  const gap = compact ? 154 : 196;
  const startX = w * 0.57 - gap;
  ctx.font = `500 ${compact ? 10 : 11}px "IBM Plex Mono", monospace`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  for (let i = 0; i < items.length; i++) {
    const it = items[i];
    const ix = startX + i * gap;
    const active = activeTier === it.tier;
    ctx.fillStyle = active ? it.color : 'rgba(242, 244, 248, 0.62)';
    ctx.fillText(it.text, ix, y);
  }
  ctx.restore();
}
