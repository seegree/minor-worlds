// worlds/ch09_033_glassBlower.js - #033 GLASS BLOWER (Chapter 09 • Onboarding Velocity Touch)
// Nocturne Instrument Cinema v2: Midnight Venetian Murano Kiln & Molten Crystal Gather.
// Palette: Molten Apricot (#FF8C42) • Murano Aqua (#54E3E8) • Blowpipe Gold (#F0C468) on #05070C.
// Input Grammar (VELOCITY_TOUCH):
//   - Any key strike reads evt.dynamicTier:
//     - 'p'  (soft,   vel < 58)  -> +1 air unit
//     - 'mf' (medium, vel 58-96) -> +2 air units
//     - 'f'  (firm,   vel > 96)  -> +4 air units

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
  apricot: '#FF8C42',
  apricotRgb: '255, 140, 66',
  aqua: '#54E3E8',
  aquaRgb: '84, 227, 232',
  gold: '#F0C468',
  goldRgb: '240, 196, 104',
  ember: '#FF5733',
  emberRgb: '255, 87, 51',
  brickDark: '#161118',
  brickMid: '#261B23',
  steel: '#8A9BB8',
  wood: '#231A17',
};

const VESSELS = [
  {
    id: 'vial',
    name: 'Teardrop Vial',
    target: 4,
    fragileRemaining: 0,
    caption: 'Tap gently (p = +1), medium (mf = +2), or firmly (f = +4) to inflate the glass.',
  },
  {
    id: 'decanter',
    name: 'Fluted Decanter',
    target: 7,
    fragileRemaining: 0,
    caption: 'Combine firm, medium, and gentle puffs to reach 7 without going over.',
  },
  {
    id: 'orb',
    name: 'Chandelier Orb',
    target: 9,
    fragileRemaining: 2,
    caption: 'Thin crystal near 9: taper down to p (+1) or mf (+2) for the final 2 units.',
  },
];

const TIER_ADD = { p: 1, mf: 2, f: 4 };
const TIER_INDEX = { p: 0, mf: 1, f: 2 };

function resolveTier(evt) {
  if (evt?.dynamicTier === 'p' || evt?.dynamicTier === 'mf' || evt?.dynamicTier === 'f') {
    return evt.dynamicTier;
  }
  const vel = evt?.velocity ?? 78;
  if (vel < 58) return 'p';
  if (vel <= 96) return 'mf';
  return 'f';
}

export const glassBlowerWorld = {
  id: '033_glass_blower',
  number: 33,
  chapter: 9,
  slotInChapter: 1,
  title: 'GLASS BLOWER',
  subtitle: 'Murano Night Kiln',
  normalizationMode: 'VELOCITY_TOUCH',
  pacing: 'untimed',

  create() {
    let foley = null;
    let stageIdx = 0;
    let air = 0;

    // Phase: 'BLOW' | 'FAIL' | 'ADVANCE' | 'CLEAR'
    let phase = 'BLOW';
    let failReason = 'over'; // 'over' | 'thin'
    let failTimer = 0;
    let advanceTimer = 0;
    let clearHold = 0;
    let time = 0;
    let lastTier = 'mf';
    let puffWaveTimer = 0;

    // Critically-damped springs for organic tactile motion
    const fillSpring = new SmoothSpring(0, 150, 16);
    const puffSpring = new SmoothSpring(0, 210, 18);
    const meterSpring = new SmoothSpring(1, 240, 20);
    const shatterSpring = new SmoothSpring(0, 180, 14);
    const kilnPulseSpring = new SmoothSpring(0, 140, 15);

    function loadStage(idx) {
      stageIdx = idx;
      air = 0;
      phase = 'BLOW';
      failReason = 'over';
      failTimer = 0;
      advanceTimer = 0;
      puffWaveTimer = 0;
      fillSpring.snap(0);
      puffSpring.snap(0);
      shatterSpring.snap(0);
      kilnPulseSpring.snap(0.2);
      kilnPulseSpring.target = 0;
    }

    return {
      init(env) {
        foley = env?.foley || null;
        clearHold = 0;
        time = 0;
        lastTier = 'mf';
        meterSpring.snap(1);
        loadStage(0);
      },

      resetRoom() {
        foley?.playResetSoft();
        loadStage(stageIdx);
      },

      onInput(evt) {
        if (!evt || evt.type !== 'noteOn') return;
        if (phase !== 'BLOW' || clearHold > 0 || advanceTimer > 0) return;

        const stg = VESSELS[stageIdx];
        const tier = resolveTier(evt);
        const delta = TIER_ADD[tier];
        const remaining = stg.target - air;

        lastTier = tier;
        meterSpring.target = TIER_INDEX[tier];
        meterSpring.kick(tier === 'f' ? 4.5 : tier === 'p' ? -2.8 : 1.5);
        puffSpring.kick(tier === 'f' ? 7.5 : tier === 'mf' ? 4.8 : 2.6);
        puffWaveTimer = 0.42;
        kilnPulseSpring.kick(tier === 'f' ? 4.2 : 2.0);

        if (stg.fragileRemaining > 0 && remaining <= stg.fragileRemaining && tier === 'f') {
          phase = 'FAIL';
          failReason = 'thin';
          failTimer = 0.5;
          shatterSpring.snap(1);
          shatterSpring.target = 0;
          foley?.playResetSoft();
          return;
        }

        const nextAir = air + delta;
        if (nextAir > stg.target) {
          phase = 'FAIL';
          failReason = 'over';
          failTimer = 0.5;
          shatterSpring.snap(1);
          shatterSpring.target = 0;
          foley?.playResetSoft();
          return;
        }

        air = nextAir;
        fillSpring.target = air / stg.target;
        fillSpring.kick(tier === 'f' ? 1.8 : tier === 'mf' ? 1.1 : 0.65);
        foley?.playGlassPuff(tier);

        if (air === stg.target) {
          foley?.playFossilPickup();
          if (stageIdx + 1 < VESSELS.length) {
            phase = 'ADVANCE';
            advanceTimer = 0.72;
          } else {
            foley?.playWorldStinger('blueprint');
            phase = 'CLEAR';
            clearHold = 0.01;
          }
        }
      },

      update(dt) {
        const step = Math.min(dt, 0.05);
        time += step;

        if (puffWaveTimer > 0) {
          puffWaveTimer = Math.max(0, puffWaveTimer - step);
        }

        fillSpring.update(step);
        puffSpring.update(step);
        meterSpring.update(step);
        shatterSpring.update(step);
        kilnPulseSpring.update(step);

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

        if (phase === 'FAIL') {
          failTimer -= step;
          if (failTimer <= 0) {
            air = 0;
            phase = 'BLOW';
            fillSpring.snap(0);
          }
        }

        return null;
      },

      render(ctx, w, h, frame) {
        const stg = VESSELS[stageIdx];
        const remaining = stg.target - air;
        const isThinDanger = stg.fragileRemaining > 0 && remaining > 0 && remaining <= stg.fragileRemaining;

        paintStageBackdrop(ctx, w, h, {
          spotX: w * 0.25,
          spotY: h * 0.52,
          spotR: Math.max(w, h) * 0.65,
          spotColor: 'rgba(130, 58, 28, 0.24)',
        });

        const floorY = Math.round(h * 0.76);
        const kilnX = Math.round(w * 0.14);
        const benchX = Math.round(w * 0.36);
        const vesselX = Math.round(w * 0.66);
        const vesselY = Math.round(h * 0.48);
        const scale = clamp(Math.min(w / 1000, h / 650), 0.58, 1.25);

        // 1. Studio floor sill & Venetian stone plinth reflection
        drawStudioFloor(ctx, w, floorY, kilnX, vesselX);

        // 2. Domed Brick Murano Furnace on the left
        drawMuranoFurnace(ctx, kilnX, floorY, scale, time, kilnPulseSpring.value);

        // 3. Gaffer's Wooden Bench & Expressive Goggled Glassblower
        const pipeAnchor = drawGlassblowerAndBench(
          ctx,
          benchX,
          floorY,
          vesselX,
          vesselY,
          scale,
          time,
          puffSpring.value,
          puffWaveTimer,
          phase
        );

        // 4. Dotted Crystal Blueprint & Glowing Molten Vessel Gather
        drawCrystalBlueprintAndGather(
          ctx,
          pipeAnchor.tipX,
          pipeAnchor.tipY,
          vesselX,
          vesselY,
          scale,
          stg,
          air,
          fillSpring.value,
          shatterSpring.value,
          phase,
          failTimer,
          isThinDanger,
          time
        );

        // 5. Crisp Musical Dynamic Meter (p / mf / f)
        const meterW = Math.round(146 * clamp(w / 960, 0.8, 1.08));
        const meterH = Math.round(166 * clamp(h / 620, 0.78, 1.05));
        const meterX = w - meterW - 26;
        const meterY = Math.round(h * 0.26);
        drawDynamicMeter(
          ctx,
          meterX,
          meterY,
          meterW,
          meterH,
          lastTier,
          meterSpring.value,
          isThinDanger,
          !frame?.hasHardwareMidi
        );

        // 6. Top-left header & top-right stage diamonds
        const headerStatus =
          phase === 'ADVANCE' || phase === 'CLEAR'
            ? `${stg.name}  |  ${stg.target} / ${stg.target} annealed`
            : `${stg.name}  |  ${air} / ${stg.target} air`;
        drawStageHeader(ctx, 28, 32, `Vessel ${stageIdx + 1} of ${VESSELS.length}  |  ${headerStatus}`, PAL.gold);
        drawStageDiamonds(ctx, w - 44, 32, VESSELS.length, stageIdx, PAL.apricot);

        // 7. Bottom plain-English caption
        let captionText = stg.caption;
        let captionAccent = PAL.gold;
        if (phase === 'FAIL') {
          captionText =
            failReason === 'thin'
              ? 'Too firm for the thin crystal wall. Gathering fresh glass for a gentle finish.'
              : 'Overblown past the blueprint. Gathering fresh molten glass.';
          captionAccent = PAL.ember;
        } else if (phase === 'ADVANCE') {
          captionText = `${stg.name} annealed in Murano aqua. Preparing the next blowpipe.`;
          captionAccent = PAL.aqua;
        } else if (phase === 'CLEAR') {
          captionText = 'All three Murano vessels annealed cleanly.';
          captionAccent = PAL.aqua;
        } else if (isThinDanger) {
          captionText = `Wall is paper thin (${remaining} left). Use p (+1) or mf (+2) to finish gently.`;
          captionAccent = PAL.apricot;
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
        };
      },

      destroy() {},
    };
  },
};

function drawStudioFloor(ctx, w, floorY, kilnX, vesselX) {
  // Warm kiln floor light pool & subtle architectural horizon
  drawLightPool(ctx, kilnX + 35, floorY + 8, 160, PAL.apricotRgb, 0.16);
  drawLightPool(ctx, vesselX, floorY + 10, 120, PAL.aquaRgb, 0.08);

  ctx.beginPath();
  ctx.moveTo(24, floorY);
  ctx.quadraticCurveTo(w * 0.5, floorY - 2, w - 24, floorY);
  strokeInk(ctx, 'rgba(240, 196, 104, 0.28)', 1.5, 0);

  // Subtle flagstone curved seam lines below floor
  for (let i = 0; i < 4; i++) {
    const sy = floorY + 14 + i * 16;
    ctx.beginPath();
    ctx.moveTo(w * (0.08 + i * 0.04), sy);
    ctx.quadraticCurveTo(w * 0.5, sy + (i % 2 === 0 ? 3 : -2), w * (0.92 - i * 0.04), sy);
    strokeInk(ctx, 'rgba(92, 102, 125, 0.16)', 1.0, 0);
  }
}

function drawMuranoFurnace(ctx, cx, floorY, scale, time, pulse) {
  const fw = 128 * scale;
  const fh = 152 * scale;
  const flicker = Math.sin(time * 6.2) * 0.08 + Math.cos(time * 11.4) * 0.05 + pulse * 0.14;

  ctx.save();
  ctx.translate(cx, floorY);

  // Warm furnace aura
  drawLightPool(ctx, 22 * scale, -fh * 0.44, 155 * scale, PAL.emberRgb, 0.24 + flicker * 0.25);

  // Chimney flue ascending from dome crown
  ctx.beginPath();
  ctx.moveTo(-22 * scale, -fh * 0.88);
  ctx.lineTo(-17 * scale, -fh * 1.24);
  ctx.lineTo(17 * scale, -fh * 1.24);
  ctx.lineTo(22 * scale, -fh * 0.88);
  ctx.fillStyle = PAL.brickDark;
  ctx.fill();
  strokeInk(ctx, 'rgba(240, 196, 104, 0.35)', 1.4, 0);

  // Domed brick kiln silhouette
  ctx.beginPath();
  ctx.moveTo(-fw * 0.52, 0);
  ctx.lineTo(-fw * 0.5, -fh * 0.44);
  ctx.bezierCurveTo(-fw * 0.48, -fh * 0.92, -fw * 0.2, -fh, 0, -fh);
  ctx.bezierCurveTo(fw * 0.2, -fh, fw * 0.48, -fh * 0.92, fw * 0.5, -fh * 0.44);
  ctx.lineTo(fw * 0.52, 0);
  ctx.closePath();
  ctx.fillStyle = PAL.brickMid;
  ctx.fill();
  strokeInk(ctx, PAL.apricot, 1.8, 6);

  // Curved masonry brick courses across dome
  for (let r = 1; r <= 4; r++) {
    const ry = -fh * (0.16 * r);
    const halfSpan = fw * (0.48 - r * 0.055);
    ctx.beginPath();
    ctx.moveTo(-halfSpan, ry);
    ctx.quadraticCurveTo(0, ry - 6 * scale, halfSpan, ry);
    strokeInk(ctx, 'rgba(255, 140, 66, 0.22)', 1.0, 0);
  }

  // Arched glory-hole hearth opening facing right toward the glassblower
  const mouthX = fw * 0.12;
  const mouthW = fw * 0.44;
  const mouthH = fh * 0.42;
  ctx.beginPath();
  ctx.moveTo(mouthX - mouthW * 0.46, -12 * scale);
  ctx.lineTo(mouthX - mouthW * 0.46, -12 * scale - mouthH * 0.48);
  ctx.arc(mouthX, -12 * scale - mouthH * 0.48, mouthW * 0.46, Math.PI, 0, false);
  ctx.lineTo(mouthX + mouthW * 0.46, -12 * scale);
  ctx.closePath();

  const hearthGrad = ctx.createRadialGradient(
    mouthX,
    -12 * scale - mouthH * 0.36,
    4 * scale,
    mouthX,
    -12 * scale - mouthH * 0.36,
    mouthW * 0.72
  );
  hearthGrad.addColorStop(0, '#FFF1C9');
  hearthGrad.addColorStop(0.45, PAL.apricot);
  hearthGrad.addColorStop(1, '#3A1111');
  ctx.fillStyle = hearthGrad;
  ctx.fill();
  strokeInk(ctx, PAL.gold, 1.7, 10);

  // Smooth oscillating Bezier flame tongues inside the hearth
  for (let f = -1; f <= 1; f++) {
    const sway = Math.sin(time * (5.2 + f * 1.1) + f) * 5 * scale;
    const fx = mouthX + f * 9 * scale;
    const fy = -15 * scale;
    const tipY = fy - (24 + (1 - Math.abs(f)) * 11 + flicker * 26) * scale;
    ctx.beginPath();
    ctx.moveTo(fx - 5 * scale, fy);
    ctx.quadraticCurveTo(fx - 4 * scale + sway * 0.4, (fy + tipY) * 0.5, fx + sway, tipY);
    ctx.quadraticCurveTo(fx + 5 * scale + sway * 0.4, (fy + tipY) * 0.5, fx + 5 * scale, fy);
    ctx.closePath();
    ctx.fillStyle = f === 0 ? 'rgba(255, 244, 200, 0.78)' : 'rgba(255, 140, 66, 0.55)';
    ctx.fill();
  }

  // Iron sill shelf & brass damper wheel on furnace side
  ctx.beginPath();
  ctx.moveTo(mouthX - mouthW * 0.55, -10 * scale);
  ctx.lineTo(mouthX + mouthW * 0.65, -10 * scale);
  strokeInk(ctx, PAL.steel, 2.2, 0);

  ctx.beginPath();
  ctx.arc(-fw * 0.27, -fh * 0.48, 8 * scale, 0, Math.PI * 2);
  strokeInk(ctx, PAL.gold, 1.3, 0);

  ctx.restore();
}

function drawGlassblowerAndBench(
  ctx,
  benchX,
  floorY,
  vesselX,
  vesselY,
  scale,
  time,
  puffVal,
  puffWaveTimer,
  phase
) {
  const breathe = Math.sin(time * 2.2) * 0.03;
  const lean = clamp(puffVal * 0.09, -0.1, 0.24) + breathe;
  const cheekPuff = clamp(puffVal * 0.45, 0, 1);

  ctx.save();
  ctx.translate(benchX, floorY);

  // Gaffer's Wooden Bench with curved steel arm rails
  const bw = 96 * scale;
  const bh = 38 * scale;
  // Turned bench legs
  ctx.beginPath();
  ctx.moveTo(-bw * 0.4, 0);
  ctx.lineTo(-bw * 0.34, -bh);
  ctx.moveTo(bw * 0.4, 0);
  ctx.lineTo(bw * 0.34, -bh);
  strokeInk(ctx, PAL.gold, 1.8, 0);

  // Bench seat plank
  ctx.beginPath();
  ctx.roundRect(-bw * 0.46, -bh - 7 * scale, bw * 0.92, 8 * scale, 3);
  ctx.fillStyle = PAL.wood;
  ctx.fill();
  strokeInk(ctx, PAL.gold, 1.5, 0);

  // Long gaffer bench arm rails curving forward to cradle the blowpipe
  const cradleLocalX = bw * 0.52;
  const cradleLocalY = -bh - 22 * scale;
  ctx.beginPath();
  ctx.moveTo(-bw * 0.3, -bh - 6 * scale);
  ctx.quadraticCurveTo(0, -bh - 24 * scale, cradleLocalX, cradleLocalY);
  strokeInk(ctx, PAL.steel, 2.0, 0);

  // Character perched/leaning at the bench
  const figX = -bw * 0.16;
  const figFootY = 0;

  ctx.save();
  ctx.translate(figX, figFootY);

  // Articulated legs & work boots
  ctx.beginPath();
  ctx.moveTo(-8 * scale, -bh);
  ctx.quadraticCurveTo(-14 * scale, -bh * 0.45, -12 * scale, 0);
  ctx.moveTo(6 * scale, -bh);
  ctx.quadraticCurveTo(14 * scale, -bh * 0.45, 16 * scale, 0);
  strokeInk(ctx, INK.chalkSoft, 2.2, 0);

  // Torso pivots forward on puff lean
  ctx.save();
  ctx.translate(0, -bh);
  ctx.rotate(lean);

  // Leather apron & tunic silhouette
  ctx.beginPath();
  ctx.moveTo(-12 * scale, 2 * scale);
  ctx.bezierCurveTo(-15 * scale, -18 * scale, -12 * scale, -40 * scale, -8 * scale, -48 * scale);
  ctx.lineTo(10 * scale, -48 * scale);
  ctx.bezierCurveTo(14 * scale, -34 * scale, 15 * scale, -16 * scale, 12 * scale, 2 * scale);
  ctx.closePath();
  ctx.fillStyle = '#141923';
  ctx.fill();
  strokeInk(ctx, INK.chalkSoft, 1.7, 2);

  // Apron brass strap & waist tie
  ctx.beginPath();
  ctx.moveTo(-7 * scale, -45 * scale);
  ctx.lineTo(6 * scale, -22 * scale);
  ctx.moveTo(-12 * scale, -20 * scale);
  ctx.quadraticCurveTo(0, -17 * scale, 13 * scale, -20 * scale);
  strokeInk(ctx, PAL.apricot, 1.4, 0);

  // Head with gaffer beret & brass-rimmed protective goggles
  const headX = 4 * scale;
  const headY = -62 * scale;
  ctx.beginPath();
  ctx.ellipse(headX + cheekPuff * 2.5 * scale, headY, (11 + cheekPuff * 2.2) * scale, 12 * scale, 0, 0, Math.PI * 2);
  ctx.fillStyle = '#171C28';
  ctx.fill();
  strokeInk(ctx, INK.chalk, 1.6, 2);

  // Venetian cap / beret
  ctx.beginPath();
  ctx.moveTo(headX - 11 * scale, headY - 7 * scale);
  ctx.bezierCurveTo(headX - 13 * scale, headY - 21 * scale, headX + 10 * scale, headY - 22 * scale, headX + 13 * scale, headY - 8 * scale);
  ctx.closePath();
  ctx.fillStyle = '#251D26';
  ctx.fill();
  strokeInk(ctx, PAL.gold, 1.5, 0);

  // Brass goggle lens reflecting molten orange & cyan
  ctx.beginPath();
  ctx.arc(headX + 6 * scale, headY - 2 * scale, 4.6 * scale, 0, Math.PI * 2);
  ctx.fillStyle = phase === 'ADVANCE' || phase === 'CLEAR' ? 'rgba(84, 227, 232, 0.42)' : 'rgba(255, 140, 66, 0.45)';
  ctx.fill();
  strokeInk(ctx, PAL.gold, 1.6, 4);

  // Mouthpiece contact point (local coords relative to benchX, floorY)
  const mouthLocalX = figX + Math.cos(lean) * (headX + 12 * scale) - Math.sin(lean) * (headY + 5 * scale);
  const mouthLocalY = -bh + Math.sin(lean) * (headX + 12 * scale) + Math.cos(lean) * (headY + 5 * scale);

  // Articulated arms gripping the steel blowpipe
  const hand1X = headX + 26 * scale;
  const hand1Y = headY + 12 * scale;
  const hand2X = headX + 46 * scale;
  const hand2Y = headY + 16 * scale;

  ctx.beginPath();
  ctx.moveTo(4 * scale, -40 * scale);
  ctx.quadraticCurveTo(18 * scale, -32 * scale, hand1X, hand1Y);
  ctx.moveTo(8 * scale, -38 * scale);
  ctx.quadraticCurveTo(28 * scale, -34 * scale, hand2X, hand2Y);
  strokeInk(ctx, INK.chalkSoft, 2.0, 0);

  ctx.restore(); // torso
  ctx.restore(); // fig

  // Compute global blowpipe start & tip coordinates
  const pipeStartX = benchX + mouthLocalX;
  const pipeStartY = floorY + mouthLocalY;
  const pipeTipX = vesselX - 18 * scale;
  const pipeTipY = vesselY - 46 * scale;

  ctx.restore(); // benchX, floorY

  // Draw the long tapered steel blowpipe spanning from mouthpiece to molten gather
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(pipeStartX, pipeStartY);
  ctx.lineTo(pipeTipX, pipeTipY);
  strokeInk(ctx, PAL.steel, 4.0 * scale, 2);

  // Brass collar & rotating sheen highlight along the blowpipe
  ctx.beginPath();
  ctx.moveTo(pipeStartX + (pipeTipX - pipeStartX) * 0.14, lerp(pipeStartY, pipeTipY, 0.14));
  ctx.lineTo(pipeStartX + (pipeTipX - pipeStartX) * 0.86, lerp(pipeStartY, pipeTipY, 0.86));
  strokeInk(ctx, 'rgba(240, 196, 104, 0.55)', 1.4 * scale, 0);

  // Traveling air-puff ripple along the inside of the pipe!
  if (puffWaveTimer > 0) {
    const p = 1 - puffWaveTimer / 0.42;
    const wx = lerp(pipeStartX, pipeTipX, p);
    const wy = lerp(pipeStartY, pipeTipY, p);
    drawLightPool(ctx, wx, wy, 20 * scale, PAL.aquaRgb, (1 - p) * 0.55);
    ctx.beginPath();
    ctx.arc(wx, wy, 4.5 * scale, 0, Math.PI * 2);
    strokeInk(ctx, PAL.aqua, 1.8, 8);
  }
  ctx.restore();

  return { tipX: pipeTipX, tipY: pipeTipY };
}

function traceVesselPath(ctx, kind, cx, topY, scale, progress = 1) {
  // Traces an authentic Venetian glass silhouette anchored at topY (blowpipe tip) hanging downward
  const s = scale * clamp(progress, 0.14, 1.15);
  ctx.beginPath();
  if (kind === 'vial') {
    const h = 132 * s;
    const neckW = 11 * s;
    const bellyW = 42 * s;
    ctx.moveTo(cx - neckW, topY);
    ctx.bezierCurveTo(cx - neckW, topY + h * 0.3, cx - bellyW, topY + h * 0.52, cx - bellyW * 0.86, topY + h * 0.78);
    ctx.bezierCurveTo(cx - bellyW * 0.72, topY + h * 0.98, cx - 10 * s, topY + h, cx, topY + h);
    ctx.bezierCurveTo(cx + 10 * s, topY + h, cx + bellyW * 0.72, topY + h * 0.98, cx + bellyW * 0.86, topY + h * 0.78);
    ctx.bezierCurveTo(cx + bellyW, topY + h * 0.52, cx + neckW, topY + h * 0.3, cx + neckW, topY);
    ctx.closePath();
    return h;
  }

  if (kind === 'decanter') {
    const h = 150 * s;
    const neckW = 13 * s;
    const shoulderW = 56 * s;
    const baseW = 46 * s;
    ctx.moveTo(cx - neckW * 1.2, topY);
    ctx.quadraticCurveTo(cx - neckW * 0.85, topY + h * 0.14, cx - neckW, topY + h * 0.32);
    ctx.bezierCurveTo(cx - shoulderW, topY + h * 0.42, cx - shoulderW * 1.05, topY + h * 0.72, cx - baseW, topY + h * 0.92);
    ctx.quadraticCurveTo(cx, topY + h * 1.03, cx + baseW, topY + h * 0.92);
    ctx.bezierCurveTo(cx + shoulderW * 1.05, topY + h * 0.72, cx + shoulderW, topY + h * 0.42, cx + neckW, topY + h * 0.32);
    ctx.quadraticCurveTo(cx + neckW * 0.85, topY + h * 0.14, cx + neckW * 1.2, topY);
    ctx.closePath();
    return h;
  }

  // 'orb' - Chandelier Orb with Venetian finial silhouette
  const h = 158 * s;
  const neckW = 14 * s;
  const orbR = 60 * s;
  ctx.moveTo(cx - neckW, topY);
  ctx.quadraticCurveTo(cx - neckW * 0.9, topY + h * 0.16, cx - orbR * 0.45, topY + h * 0.24);
  ctx.bezierCurveTo(cx - orbR * 1.08, topY + h * 0.36, cx - orbR * 1.06, topY + h * 0.76, cx - 14 * s, topY + h * 0.88);
  ctx.lineTo(cx, topY + h);
  ctx.lineTo(cx + 14 * s, topY + h * 0.88);
  ctx.bezierCurveTo(cx + orbR * 1.06, topY + h * 0.76, cx + orbR * 1.08, topY + h * 0.36, cx + orbR * 0.45, topY + h * 0.24);
  ctx.quadraticCurveTo(cx + neckW * 0.9, topY + h * 0.16, cx + neckW, topY);
  ctx.closePath();
  return h;
}

function drawCrystalBlueprintAndGather(
  ctx,
  tipX,
  tipY,
  vesselX,
  vesselY,
  scale,
  stg,
  air,
  fillRatio,
  shatterVal,
  phase,
  failTimer,
  isThinDanger,
  time
) {
  const anchorX = tipX + 18 * scale;
  const anchorY = tipY + 2 * scale;
  const centerY = anchorY + 76 * scale;

  // 1. Dotted Crystal Blueprint Outline
  ctx.save();
  ctx.setLineDash([4, 5]);
  const blueprintH = traceVesselPath(ctx, stg.id, anchorX, anchorY, scale, 1);
  const blueprintColor =
    phase === 'ADVANCE' || phase === 'CLEAR'
      ? PAL.aqua
      : isThinDanger
      ? 'rgba(255, 140, 66, 0.72)'
      : 'rgba(84, 227, 232, 0.48)';
  strokeInk(ctx, blueprintColor, isThinDanger ? 1.7 : 1.35, isThinDanger ? 6 : 0);
  ctx.restore();

  // Horizontal air unit tick marks along the side of the blueprint
  const gaugeX = anchorX + 76 * scale;
  const gaugeTop = anchorY + 18 * scale;
  const gaugeBot = anchorY + blueprintH - 10 * scale;
  for (let u = 0; u <= stg.target; u++) {
    const t = u / stg.target;
    const ty = lerp(gaugeBot, gaugeTop, t);
    const isMajor = u === stg.target || u === air;
    ctx.beginPath();
    ctx.moveTo(gaugeX - (isMajor ? 7 : 4), ty);
    ctx.lineTo(gaugeX + (isMajor ? 7 : 4), ty);
    const tickCol =
      u <= air
        ? u === stg.target
          ? PAL.aqua
          : PAL.apricot
        : 'rgba(242, 244, 248, 0.25)';
    strokeInk(ctx, tickCol, isMajor ? 1.8 : 1.1, u <= air ? 4 : 0);
  }

  // Thin-wall warning pulse halo when <= 2 units remain on Chandelier Orb
  if (isThinDanger && phase === 'BLOW') {
    const pulse = 0.5 + 0.5 * Math.sin(time * 7.5);
    ctx.save();
    ctx.globalAlpha = 0.28 + pulse * 0.26;
    traceVesselPath(ctx, stg.id, anchorX, anchorY, scale * 1.03, 1);
    strokeInk(ctx, PAL.ember, 1.5, 10);
    ctx.restore();
  }

  // 2. Live Molten Glass Gather (or Shatter Fracture on FAIL)
  if (phase === 'FAIL') {
    const burst = 1 - clamp(failTimer / 0.5, 0, 1);
    const alpha = clamp(1 - burst, 0, 1);
    drawLightPool(ctx, anchorX, centerY, (85 + burst * 45) * scale, PAL.emberRgb, alpha * 0.35);

    ctx.save();
    ctx.globalAlpha = alpha;
    for (let s = 0; s < 10; s++) {
      const ang = (s / 10) * Math.PI * 2 + seeded(s + 3) * 0.4;
      const r0 = (16 + burst * 34) * scale;
      const r1 = r0 + (22 + seeded(s + 9) * 14) * scale;
      ctx.beginPath();
      ctx.moveTo(anchorX + Math.cos(ang) * r0, centerY + Math.sin(ang) * r0);
      ctx.lineTo(anchorX + Math.cos(ang + 0.14) * r1, centerY + Math.sin(ang + 0.14) * r1);
      strokeInk(ctx, s % 2 === 0 ? PAL.apricot : PAL.aqua, 2.0, 8);
    }
    ctx.restore();
    return;
  }

  const ratio = clamp(fillRatio, 0, 1.06);
  const visualScale = 0.24 + ratio * 0.76;
  const isDone = phase === 'ADVANCE' || phase === 'CLEAR';

  // Shift color smoothly from Molten Apricot -> Luminous Murano Aqua as it anneals
  const glowRgb = isDone ? PAL.aquaRgb : ratio > 0.72 ? PAL.goldRgb : PAL.apricotRgb;
  const strokeCol = isDone ? PAL.aqua : ratio > 0.78 ? PAL.gold : PAL.apricot;

  drawLightPool(ctx, anchorX, anchorY + blueprintH * 0.52 * visualScale, (72 + ratio * 65) * scale, glowRgb, isDone ? 0.34 : 0.26);

  traceVesselPath(ctx, stg.id, anchorX, anchorY, scale, visualScale);
  fillLuminousShape(ctx, {
    cx: anchorX,
    cy: anchorY + blueprintH * 0.5 * visualScale,
    radius: 75 * scale * visualScale,
    strokeColor: strokeCol,
    innerRgb: isDone ? PAL.aquaRgb : PAL.apricotRgb,
    coreAlpha: isDone ? 0.34 : 0.42,
    edgeAlpha: 0.08,
    lineWidth: 2.2,
    glow: isDone ? 14 : 10,
  });

  // Expressive internal flute / meridian ribs for Decanter & Orb
  if (stg.id === 'decanter' && visualScale > 0.35) {
    ctx.beginPath();
    for (let r = -1; r <= 1; r++) {
      const rx = anchorX + r * 14 * scale * visualScale;
      ctx.moveTo(rx * 0.3 + anchorX * 0.7, anchorY + 46 * scale * visualScale);
      ctx.quadraticCurveTo(rx, anchorY + 92 * scale * visualScale, rx * 0.85 + anchorX * 0.15, anchorY + 132 * scale * visualScale);
    }
    strokeInk(ctx, isDone ? 'rgba(84, 227, 232, 0.55)' : 'rgba(255, 224, 175, 0.35)', 1.2, 0);
  } else if (stg.id === 'orb' && visualScale > 0.35) {
    ctx.beginPath();
    ctx.ellipse(anchorX, anchorY + 86 * scale * visualScale, 36 * scale * visualScale, 11 * scale * visualScale, 0, 0, Math.PI * 2);
    strokeInk(ctx, isDone ? 'rgba(84, 227, 232, 0.55)' : 'rgba(255, 224, 175, 0.35)', 1.2, 0);
  }
}

function drawDynamicMeter(ctx, x, y, w, h, lastTier, springIdx, isThinDanger, showQwertyCue) {
  drawTechFrame(ctx, x, y, w, h, 'rgba(240, 196, 104, 0.34)', 'rgba(9, 13, 22, 0.84)', 0);

  ctx.save();
  ctx.font = '600 10.5px "IBM Plex Mono", monospace';
  ctx.fillStyle = PAL.gold;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('Air Pressure', x + w * 0.5, y + 16);

  const rows = [
    { tier: 'f', label: 'f', add: '+4', hint: showQwertyCue ? 'Shift' : 'Firm', color: PAL.ember, yFrac: 0.33 },
    { tier: 'mf', label: 'mf', add: '+2', hint: showQwertyCue ? 'Key' : 'Medium', color: PAL.apricot, yFrac: 0.57 },
    { tier: 'p', label: 'p', add: '+1', hint: showQwertyCue ? 'Space' : 'Soft', color: PAL.aqua, yFrac: 0.81 },
  ];

  // Smooth spring indicator pill behind active tier
  const activeY = lerp(y + h * 0.81, y + h * 0.33, clamp(springIdx / 2, 0, 1));
  ctx.beginPath();
  ctx.roundRect(x + 10, activeY - 14, w - 20, 28, 6);
  ctx.fillStyle = lastTier === 'p' ? 'rgba(84, 227, 232, 0.14)' : 'rgba(255, 140, 66, 0.14)';
  ctx.fill();
  strokeInk(ctx, lastTier === 'p' ? PAL.aqua : PAL.apricot, 1.3, 6);

  for (const row of rows) {
    const ry = y + h * row.yFrac;
    const isBlocked = isThinDanger && row.tier === 'f';
    const isActive = lastTier === row.tier;

    ctx.textAlign = 'left';
    ctx.font = 'italic 700 14px Georgia, serif';
    ctx.fillStyle = isBlocked ? 'rgba(255, 87, 51, 0.45)' : isActive ? row.color : INK.chalkSoft;
    ctx.fillText(row.label, x + 18, ry);

    ctx.font = '600 11.5px "IBM Plex Mono", monospace';
    ctx.fillStyle = isBlocked ? 'rgba(255, 87, 51, 0.45)' : row.color;
    ctx.fillText(isBlocked ? 'X' : row.add, x + 50, ry);

    ctx.textAlign = 'right';
    ctx.font = '500 10px "IBM Plex Mono", monospace';
    ctx.fillStyle = isBlocked ? 'rgba(255, 87, 51, 0.65)' : INK.chalkDim;
    ctx.fillText(isBlocked ? 'thin' : row.hint, x + w - 16, ry);
  }

  ctx.restore();
}
