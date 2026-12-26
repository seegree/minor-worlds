// worlds/ch07_027_vernierBotanist.js — #027 VERNIER BOTANIST (Chapter 07 • Slot 3 Divergence)
// Nocturne Instrument Cinema v2: 19th-Century Nocturnal Herbarium & Entomological Caliper Lightbox.
// Palette: Specimen Chartreuse (#A2EB6A) • Blued Vernier Steel (#648CB0) • Archival Vellum Gold (#E8C67E).
// Input Grammar (LOCAL_RELATIVE):
//   - Hold 2 Keys = Slide Brass & Blued-Steel Vernier Caliper Jaws to Exact 0.5-Resolution Width!
//   - White-to-White spans give exact integers (1.0 .. 7.0); slipping one finger onto a raised Black key
//     yields exact .5 vernier half-units (e.g., C4 + F#4 = 3.5, C4 + G#4 = 4.5).
//   - Hold exact width for 0.55s to tighten the brass thumbscrew and stamp the archival plate.
//   - Fragile Wing Rule: Clamping < specimen.width - 0.1 for > 0.32s on fragile membranes shudders the
//     specimen and gently resets the lock timer (non-punitive — approach from wider spans or direct placement).

import {
  INK,
  clamp,
  lerp,
  SmoothSpring,
  paintStageBackdrop,
  drawLightPool,
  strokeInk,
  fillLuminousShape,
  drawTechFrame,
  drawStageCaption,
  drawStageDiamonds,
} from '../engine/lineArt.js';

const PAL = {
  chartreuse: '#A2EB6A',
  chartreuseRgb: '162, 235, 106',
  celadon: '#7CE4BE',
  celadonRgb: '124, 228, 190',
  steel: '#648CB0',
  steelRgb: '100, 140, 176',
  steelDark: '#101824',
  vellumGold: '#E8C67E',
  vellumRgb: '232, 198, 126',
  walnutDark: '#16100C',
  walnutTrim: '#4E3726',
  coralWarn: '#FF5E70',
  coralRgb: '255, 94, 112',
};

const LOCK_HOLD_SEC = 0.55;
const FRAGILE_PINCH_SEC = 0.32;
const MAX_RULER_UNITS = 8.0;

const PLATES = [
  {
    plateLabel: 'Plate I · Whole-unit calibration',
    specimens: [
      {
        id: 'stag_beetle',
        common: 'Scarlet Stag Beetle',
        binomial: 'LUCANUS ELAPHUS',
        catalog: 'HERB. VII-01',
        width: 3.0,
        fragile: false,
      },
      {
        id: 'nautilus',
        common: 'Chambered Nautilus',
        binomial: 'NAUTILUS POMPILIUS',
        catalog: 'HERB. VII-02',
        width: 6.0,
        fragile: false,
      },
    ],
  },
  {
    plateLabel: 'Plate II · Fragile membrane',
    specimens: [
      {
        id: 'luna_moth',
        common: 'Actias Luna Moth',
        binomial: 'ACTIAS LUNA',
        catalog: 'HERB. VII-03',
        width: 5.0,
        fragile: true,
      },
    ],
  },
  {
    plateLabel: 'Plate III · Vernier half-unit (.5)',
    specimens: [
      {
        id: 'ghost_orchid',
        common: 'Ghost Orchid',
        binomial: 'DENDROPHYLAX LINDENII',
        catalog: 'HERB. VII-04',
        width: 3.5,
        fragile: false,
      },
      {
        id: 'glasswing_cicada',
        common: 'Glasswing Cicada',
        binomial: 'GRETA CICADA VITREA',
        catalog: 'HERB. VII-05',
        width: 4.5,
        fragile: true,
      },
    ],
  },
];

export const vernierBotanistWorld = {
  id: '027_vernier_botanist',
  number: 27,
  chapter: 7,
  slotInChapter: 3,
  title: 'VERNIER BOTANIST',
  subtitle: 'Herbarium Caliper Plate',
  normalizationMode: 'LOCAL_RELATIVE',
  pacing: 'untimed',

  create() {
    let foley = null;
    let plateIdx = 0;
    let specIdx = 0;

    let lockTimer = 0;
    let pinchTimer = 0;
    let pinchCooldown = 0;
    let pinchFlash = 0;
    let advanceTimer = 0;
    let clearHold = 0;
    let stamped = false;
    let lastSnapSpan = null;
    let time = 0;

    // Tactile springs for every moving instrument component
    const jawSpring = new SmoothSpring(7.6, 210, 23);
    const screwSpring = new SmoothSpring(0, 180, 20);
    const shudderSpring = new SmoothSpring(0, 320, 14);
    const cardSlideSpring = new SmoothSpring(0, 150, 19);
    const stampSpring = new SmoothSpring(0, 240, 17);
    const loupeXSpring = new SmoothSpring(3.0, 95, 16);
    let rollerAngle = 0;

    function currentSpecimen() {
      return PLATES[plateIdx].specimens[specIdx];
    }

    function loadSpecimen(pIdx, sIdx, slideDir = 1) {
      plateIdx = pIdx;
      specIdx = sIdx;
      lockTimer = 0;
      pinchTimer = 0;
      pinchCooldown = 0;
      pinchFlash = 0;
      advanceTimer = 0;
      stamped = false;
      screwSpring.snap(0);
      stampSpring.snap(0);
      shudderSpring.snap(0);
      cardSlideSpring.snap(slideDir * 44);
      cardSlideSpring.target = 0;
      const spec = currentSpecimen();
      loupeXSpring.target = spec.width;
    }

    return {
      init(env) {
        foley = env.foley;
        clearHold = 0;
        time = 0;
        lastSnapSpan = null;
        jawSpring.snap(7.6);
        jawSpring.target = 7.6;
        loupeXSpring.snap(3.0);
        loadSpecimen(0, 0, 0);
      },

      resetRoom() {
        foley?.playResetSoft();
        loadSpecimen(plateIdx, 0, -1);
      },

      onInput(evt, frame) {
        if (clearHold > 0 || advanceTimer > 0) return;
        const span = frame.caliperSpan;
        if (evt.type === 'noteOn' && span !== null && span !== lastSnapSpan) {
          lastSnapSpan = span;
          foley?.playCaliperSnap(span);
        } else if (span === null) {
          lastSnapSpan = null;
        }
      },

      update(dt, frame) {
        time += dt;

        const prevJaw = jawSpring.value;
        jawSpring.update(dt);
        rollerAngle += (jawSpring.value - prevJaw) * 3.4;

        screwSpring.update(dt);
        shudderSpring.update(dt);
        cardSlideSpring.update(dt);
        stampSpring.update(dt);
        loupeXSpring.update(dt);

        pinchFlash = Math.max(0, pinchFlash - dt * 2.2);
        if (pinchCooldown > 0) pinchCooldown = Math.max(0, pinchCooldown - dt);

        if (clearHold > 0) {
          clearHold += dt;
          if (clearHold >= 1.38) return { cleared: true };
          return null;
        }

        if (advanceTimer > 0) {
          advanceTimer -= dt;
          if (advanceTimer <= 0) {
            const plate = PLATES[plateIdx];
            if (specIdx + 1 < plate.specimens.length) {
              loadSpecimen(plateIdx, specIdx + 1, 1);
            } else if (plateIdx + 1 < PLATES.length) {
              loadSpecimen(plateIdx + 1, 0, 1);
            } else {
              clearHold = 0.01;
              foley?.playWorldStinger('brass');
            }
          }
          return null;
        }

        const spec = currentSpecimen();
        const rawSpan = frame.caliperSpan;

        if (rawSpan === null) {
          // Spring-loaded open rest position so releasing keys never pinches fragile wings
          jawSpring.target = 7.6;
          loupeXSpring.target = spec.width;
          lockTimer = Math.max(0, lockTimer - dt * 2.8);
          pinchTimer = Math.max(0, pinchTimer - dt * 4.0);
          screwSpring.target = lockTimer / LOCK_HOLD_SEC;
          return null;
        }

        const clampedVisSpan = clamp(rawSpan, 0.5, MAX_RULER_UNITS);
        jawSpring.target = pinchCooldown > 0.22 ? Math.max(clampedVisSpan, spec.width + 0.65) : clampedVisSpan;
        loupeXSpring.target = clamp(clampedVisSpan, 1.2, 7.2);

        const isExact = Math.abs(rawSpan - spec.width) < 0.01;
        const isPinchingFragile = spec.fragile && rawSpan < spec.width - 0.1;

        if (isExact && pinchCooldown <= 0) {
          pinchTimer = Math.max(0, pinchTimer - dt * 4.0);
          lockTimer += dt;
          screwSpring.target = clamp(lockTimer / LOCK_HOLD_SEC, 0, 1);

          if (lockTimer >= LOCK_HOLD_SEC) {
            lockTimer = LOCK_HOLD_SEC;
            stamped = true;
            stampSpring.snap(1.65);
            stampSpring.target = 1.0;
            screwSpring.target = 1.0;
            foley?.playFossilPickup();
            advanceTimer = 0.54;
          }
        } else {
          lockTimer = Math.max(0, lockTimer - dt * 2.8);
          screwSpring.target = clamp(lockTimer / LOCK_HOLD_SEC, 0, 1);

          if (isPinchingFragile) {
            if (pinchCooldown <= 0) {
              pinchTimer += dt;
              if (pinchTimer > FRAGILE_PINCH_SEC) {
                pinchTimer = 0;
                pinchCooldown = 0.55;
                pinchFlash = 1.0;
                lockTimer = 0;
                shudderSpring.kick(26);
                foley?.playResetSoft();
              }
            }
          } else {
            pinchTimer = Math.max(0, pinchTimer - dt * 3.5);
          }
        }

        return null;
      },

      render(ctx, w, h, frame) {
        const plate = PLATES[plateIdx];
        const spec = currentSpecimen();
        const rawSpan = frame.caliperSpan;
        const isExact = rawSpan !== null && Math.abs(rawSpan - spec.width) < 0.01;
        const isHalfUnitTarget = Math.abs((spec.width % 1) - 0.5) < 0.01;

        paintStageBackdrop(ctx, w, h, {
          spotX: w * 0.5,
          spotY: h * 0.49,
          spotColor: 'rgba(96, 138, 72, 0.25)',
        });

        // --- CABINET & OPAL-GLASS HERBARIUM LIGHTBOX GEOMETRY ---
        const boxW = Math.min(880, w * 0.88);
        const boxH = Math.min(470, h * 0.77);
        const boxX = (w - boxW) * 0.5;
        const boxY = Math.max(54, (h - boxH) * 0.5 - 6);

        drawWalnutLightbox(ctx, boxX, boxY, boxW, boxH, spec, pinchFlash);

        // --- RULER COORDINATE SYSTEM (0.0 .. 8.0 UNITS) ---
        const padLeft = Math.max(66, boxW * 0.115);
        const padRight = Math.max(66, boxW * 0.105);
        const rulerW = boxW - padLeft - padRight;
        const unitPx = rulerW / MAX_RULER_UNITS;
        const zeroX = boxX + padLeft;
        const beamY = boxY + Math.min(96, boxH * 0.22);
        const specCenterY = boxY + boxH * 0.575;
        const jawTipY = specCenterY + Math.min(72, boxH * 0.16);

        // --- SPECIMEN VELLUM MOUNTING PLATE & LUMINOUS VECTOR SPECIMEN ---
        const slideOffset = cardSlideSpring.value;
        const shudderPx =
          shudderSpring.value +
          (pinchTimer > 0.04 ? Math.sin(time * 54) * (pinchTimer / FRAGILE_PINCH_SEC) * 3.2 : 0);

        const specLeftX = zeroX + slideOffset;
        const specRightX = zeroX + spec.width * unitPx + slideOffset;
        const specMidX = (specLeftX + specRightX) * 0.5 + shudderPx;
        const specSpanPx = spec.width * unitPx;

        // Soft backlit chartreuse light pool beneath active specimen
        drawLightPool(
          ctx,
          specMidX,
          specCenterY,
          Math.max(120, specSpanPx * 0.62),
          pinchFlash > 0.15 ? PAL.coralRgb : PAL.chartreuseRgb,
          stamped ? 0.3 : 0.21
        );

        drawArchivalVellumMount(
          ctx,
          zeroX,
          specRightX,
          beamY + 34,
          boxY + boxH - 26,
          spec,
          isExact || stamped,
          isHalfUnitTarget,
          slideOffset
        );

        // Hand-drafted botanical / entomological vector plate
        ctx.save();
        ctx.translate(specMidX, specCenterY);
        const compressScale =
          spec.fragile && rawSpan !== null && rawSpan < spec.width
            ? clamp(1 - (spec.width - rawSpan) * 0.035, 0.9, 1)
            : 1;
        ctx.scale(compressScale, 1);
        drawBotanicalSpecimen(ctx, spec, specSpanPx, Math.min(186, boxH * 0.42), pinchFlash, stamped, time);
        ctx.restore();

        // --- VERNIER CALIPER ASSEMBLY (BLUED STEEL + ARCHIVAL BRASS) ---
        const curJawUnits = jawSpring.value;
        const slideJawX = zeroX + curJawUnits * unitPx;
        const lockProgress = clamp(lockTimer / LOCK_HOLD_SEC, 0, 1);

        drawVernierCaliper(ctx, {
          zeroX,
          slideJawX,
          beamY,
          jawTipY,
          rulerW,
          unitPx,
          curJawUnits,
          rawSpan,
          targetWidth: spec.width,
          isExact: isExact || stamped,
          isHalfUnitTarget,
          lockProgress,
          screwTurn: screwSpring.value,
          rollerAngle,
          pinchFlash,
        });

        // --- ARTICULATED BRASS MAGNIFYING LOUPE (UPPER-LEFT CABINET PIVOT) ---
        const loupeTargetX = zeroX + loupeXSpring.value * unitPx;
        drawArticulatedBrassLoupe(
          ctx,
          boxX + 26,
          boxY + 22,
          loupeTargetX,
          beamY + 4,
          isExact || stamped,
          isHalfUnitTarget
        );

        // --- LOWER-RIGHT LATIN BINOMIAL PLAQUE & HERBARIUM WAX/BRASS STAMP ---
        drawBinomialPlaque(
          ctx,
          boxX + boxW - Math.min(308, boxW * 0.4) - 20,
          boxY + boxH - 82,
          Math.min(308, boxW * 0.4),
          64,
          plate,
          spec,
          specIdx,
          plate.specimens.length,
          stamped,
          stampSpring.value,
          pinchFlash
        );

        // Top-Left Diegetic Plate Header & Top-Right Stage Progress Diamonds
        ctx.font = '600 11px "IBM Plex Mono", monospace';
        ctx.textAlign = 'left';
        ctx.fillStyle = PAL.vellumGold;
        ctx.fillText(plate.plateLabel, boxX, boxY - 14);

        drawStageDiamonds(ctx, w - 38, 34, PLATES.length, plateIdx, PAL.vellumGold);

        // Bottom Stage Caption
        let captionText = '';
        if (pinchFlash > 0.12) {
          captionText = 'Pinched the fragile wing. Approach from a wider two-key span instead.';
        } else if (rawSpan === null) {
          if (isHalfUnitTarget) {
            captionText = 'Hold two keys (use one black key for .5) to match the specimen width.';
          } else if (spec.fragile) {
            captionText = 'Hold two wide keys and narrow carefully without pinching the fragile wings.';
          } else {
            captionText = 'Hold two white keys to match the specimen width on the caliper.';
          }
        } else if (isExact) {
          captionText = `Span ${rawSpan.toFixed(1)} matched. Hold steady to tighten the thumbscrew.`;
        } else if (isHalfUnitTarget) {
          captionText = `Caliper at ${rawSpan.toFixed(1)}. Use one black key and one white key for a .5 span.`;
        } else if (spec.fragile) {
          captionText = `Caliper at ${rawSpan.toFixed(1)}. Match ${spec.width.toFixed(1)} without closing narrower than the wings.`;
        } else {
          captionText = `Caliper at ${rawSpan.toFixed(1)}. Adjust your two-key span to match ${spec.width.toFixed(1)}.`;
        }

        drawStageCaption(ctx, w, h, captionText, {
          color: pinchFlash > 0.12 ? PAL.coralWarn : isExact ? PAL.chartreuse : INK.chalkSoft,
          accent:
            pinchFlash > 0.12
              ? 'rgba(255, 94, 112, 0.45)'
              : isExact
              ? 'rgba(162, 235, 106, 0.45)'
              : null,
          yOffset: 16,
        });
      },

      destroy() {},
    };
  },
};

// ============================================================================
// ARCHITECTURAL CABINETRY, VELLUM MOUNT, VERNIER INSTRUMENT & LOUPE RENDERERS
// ============================================================================

function roundedRect(ctx, x, y, w, h, r) {
  const rad = Math.min(r, w * 0.5, h * 0.5);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.lineTo(x + w - rad, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + rad);
  ctx.lineTo(x + w, y + h - rad);
  ctx.quadraticCurveTo(x + w, y + h, x + w - rad, y + h);
  ctx.lineTo(x + rad, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - rad);
  ctx.lineTo(x, y + rad);
  ctx.quadraticCurveTo(x, y, x + rad, y);
  ctx.closePath();
}

function drawWalnutLightbox(ctx, x, y, w, h, spec, pinchFlash) {
  // Cast shadow beneath walnut cabinet
  ctx.fillStyle = 'rgba(0, 0, 0, 0.52)';
  roundedRect(ctx, x + 6, y + 10, w, h, 10);
  ctx.fill();

  // Outer Dark Walnut Cabinet Frame
  roundedRect(ctx, x, y, w, h, 8);
  ctx.fillStyle = PAL.walnutDark;
  ctx.fill();
  strokeInk(ctx, PAL.walnutTrim, 2.0, 0);

  // Mitered diagonal walnut joinery seams at all 4 corners
  const bevel = 14;
  ctx.beginPath();
  ctx.moveTo(x + 2, y + 2);
  ctx.lineTo(x + bevel, y + bevel);
  ctx.moveTo(x + w - 2, y + 2);
  ctx.lineTo(x + w - bevel, y + bevel);
  ctx.moveTo(x + 2, y + h - 2);
  ctx.lineTo(x + bevel, y + h - bevel);
  ctx.moveTo(x + w - 2, y + h - 2);
  ctx.lineTo(x + w - bevel, y + h - bevel);
  strokeInk(ctx, PAL.walnutTrim, 1.2, 0);

  // Recessed Opal-Glass Illuminated Bed
  const gx = x + bevel;
  const gy = y + bevel;
  const gw = w - bevel * 2;
  const gh = h - bevel * 2;

  const opalGrad = ctx.createRadialGradient(
    gx + gw * 0.46,
    gy + gh * 0.56,
    18,
    gx + gw * 0.5,
    gy + gh * 0.52,
    Math.max(gw, gh) * 0.65
  );
  opalGrad.addColorStop(0, 'rgba(24, 40, 34, 0.92)');
  opalGrad.addColorStop(0.6, 'rgba(10, 17, 24, 0.95)');
  opalGrad.addColorStop(1, 'rgba(6, 10, 16, 0.98)');
  roundedRect(ctx, gx, gy, gw, gh, 4);
  ctx.fillStyle = opalGrad;
  ctx.fill();
  strokeInk(
    ctx,
    pinchFlash > 0.15 ? PAL.coralWarn : 'rgba(232, 198, 126, 0.38)',
    1.3,
    pinchFlash > 0.15 ? 8 : 0
  );

  // Brass corner escutcheon L-plates & slotted screws
  const corners = [
    [x + 5, y + 5, 1, 1],
    [x + w - 5, y + 5, -1, 1],
    [x + 5, y + h - 5, 1, -1],
    [x + w - 5, y + h - 5, -1, -1],
  ];
  for (const [cx, cy, sx, sy] of corners) {
    ctx.beginPath();
    ctx.moveTo(cx, cy + sy * 15);
    ctx.lineTo(cx, cy);
    ctx.lineTo(cx + sx * 15, cy);
    strokeInk(ctx, PAL.vellumGold, 1.8, 0);

    ctx.beginPath();
    ctx.arc(cx + sx * 5, cy + sy * 5, 2.1, 0, Math.PI * 2);
    strokeInk(ctx, PAL.vellumGold, 1.0, 0);
  }

  // Subtle botanical reticle crosshairs on opal glass
  if (spec.fragile) {
    ctx.font = '600 10px "IBM Plex Mono", monospace';
    ctx.textAlign = 'left';
    ctx.fillStyle = pinchFlash > 0.1 ? PAL.coralWarn : 'rgba(232, 198, 126, 0.72)';
    ctx.fillText('◆ Fragile wing specimen', gx + 18, gy + gh - 14);
  }
}

function drawArchivalVellumMount(ctx, zeroX, rightX, topY, bottomY, spec, lockedOrExact, isHalf, slideOffset) {
  const lx = zeroX + slideOffset;
  const rx = rightX + slideOffset;

  // Optical collimated datum hairlines from specimen edges up to the Vernier scale!
  ctx.save();
  ctx.setLineDash([4, 4]);
  ctx.beginPath();
  ctx.moveTo(lx, topY);
  ctx.lineTo(lx, bottomY - 12);
  ctx.moveTo(rx, topY - 10);
  ctx.lineTo(rx, bottomY - 12);
  strokeInk(
    ctx,
    lockedOrExact
      ? PAL.chartreuse
      : isHalf
      ? 'rgba(232, 198, 126, 0.52)'
      : 'rgba(162, 235, 106, 0.28)',
    1.15,
    lockedOrExact ? 6 : 0
  );
  ctx.restore();

  // Small brass archival mounting pins at left/right datum base
  for (const px of [lx, rx]) {
    ctx.beginPath();
    ctx.arc(px, bottomY - 16, 3, 0, Math.PI * 2);
    ctx.fillStyle = PAL.vellumGold;
    ctx.fill();
  }
}

function drawVernierCaliper(ctx, opts) {
  const {
    zeroX,
    slideJawX,
    beamY,
    jawTipY,
    rulerW,
    unitPx,
    curJawUnits,
    rawSpan,
    targetWidth,
    isExact,
    isHalfUnitTarget,
    lockProgress,
    screwTurn,
    rollerAngle,
    pinchFlash,
  } = opts;

  const beamH = 26;
  const beamLeft = zeroX - 24;
  const beamTotalW = rulerW + 52;

  // --- 1. FIXED LEFT JAW (Anchored at 0.0 Datum) ---
  ctx.beginPath();
  ctx.moveTo(zeroX - 18, beamY);
  ctx.lineTo(zeroX, beamY);
  ctx.lineTo(zeroX, jawTipY);
  ctx.lineTo(zeroX - 7, jawTipY - 10);
  ctx.lineTo(zeroX - 14, jawTipY - 34);
  ctx.lineTo(zeroX - 18, beamY + beamH);
  ctx.closePath();
  ctx.fillStyle = PAL.steelDark;
  ctx.fill();
  strokeInk(ctx, isExact ? PAL.chartreuse : PAL.steel, 1.8, isExact ? 8 : 2);

  // Brass wear-strip along measuring face of fixed jaw
  ctx.beginPath();
  ctx.moveTo(zeroX, beamY + beamH);
  ctx.lineTo(zeroX, jawTipY);
  strokeInk(ctx, isExact ? PAL.chartreuse : PAL.vellumGold, 2.0, isExact ? 8 : 0);

  // --- 2. MACHINED BLUED-STEEL GRADUATED MAIN BEAM ---
  roundedRect(ctx, beamLeft, beamY, beamTotalW, beamH, 3);
  const steelGrad = ctx.createLinearGradient(0, beamY, 0, beamY + beamH);
  steelGrad.addColorStop(0, '#1B2A3E');
  steelGrad.addColorStop(0.5, '#0F1824');
  steelGrad.addColorStop(1, '#182638');
  ctx.fillStyle = steelGrad;
  ctx.fill();
  strokeInk(ctx, PAL.steel, 1.7, 3);

  // Inner chamfered groove along beam top
  ctx.beginPath();
  ctx.moveTo(beamLeft + 6, beamY + 4);
  ctx.lineTo(beamLeft + beamTotalW - 6, beamY + 4);
  strokeInk(ctx, 'rgba(100, 140, 176, 0.35)', 1.0, 0);

  // --- 3. INTEGER (0..8) & RAISED .5 VERNIER GRADUATIONS ---
  ctx.textAlign = 'center';
  ctx.textBaseline = 'alphabetic';

  for (let i = 0; i <= 16; i++) {
    const val = i * 0.5;
    const tx = zeroX + val * unitPx;
    const isInt = i % 2 === 0;
    const isTargetTick = Math.abs(val - targetWidth) < 0.01;

    ctx.beginPath();
    ctx.moveTo(tx, beamY + beamH);
    ctx.lineTo(tx, beamY + beamH - (isInt ? 13 : 8.5));
    strokeInk(
      ctx,
      isTargetTick
        ? PAL.chartreuse
        : isInt
        ? INK.chalkSoft
        : PAL.vellumGold,
      isTargetTick ? 2.1 : isInt ? 1.4 : 1.25,
      isTargetTick ? 8 : 0
    );

    if (isInt) {
      ctx.font = '600 11px "IBM Plex Mono", monospace';
      ctx.fillStyle = isTargetTick ? PAL.chartreuse : INK.chalkSoft;
      ctx.fillText(String(val), tx, beamY + 12);
    } else {
      // Tiny raised ebony black-key prism bevel above .5 half-ticks!
      // Directly guides the player's finger onto a raised Black key for 3.5 / 4.5!
      const highlightEbony = isTargetTick || isHalfUnitTarget;
      const kw = highlightEbony ? 7 : 5;
      const kh = highlightEbony ? 9 : 6;
      const ky = beamY - kh - 3;

      ctx.beginPath();
      ctx.rect(tx - kw * 0.5, ky, kw, kh);
      ctx.fillStyle = '#06080E';
      ctx.fill();
      strokeInk(
        ctx,
        isTargetTick
          ? PAL.chartreuse
          : highlightEbony
          ? PAL.vellumGold
          : 'rgba(100, 140, 176, 0.55)',
        isTargetTick ? 1.6 : 1.1,
        isTargetTick ? 7 : 0
      );

      if (isTargetTick) {
        ctx.font = '600 9.5px "IBM Plex Mono", monospace';
        ctx.fillStyle = PAL.chartreuse;
        ctx.fillText('.5', tx, ky - 4);
      }
    }

    // Quarter micro-subdivisions for authentic instrument precision
    if (i < 16) {
      const qx = tx + unitPx * 0.25;
      ctx.beginPath();
      ctx.moveTo(qx, beamY + beamH);
      ctx.lineTo(qx, beamY + beamH - 4);
      strokeInk(ctx, 'rgba(100, 140, 176, 0.42)', 0.9, 0);
    }
  }

  // Luminous measurement span wash between jaws when >= 2 keys held
  if (rawSpan !== null) {
    const spanCol =
      pinchFlash > 0.15
        ? 'rgba(255, 94, 112, 0.13)'
        : isExact
        ? 'rgba(162, 235, 106, 0.14)'
        : 'rgba(100, 140, 176, 0.08)';
    ctx.fillStyle = spanCol;
    ctx.fillRect(zeroX, beamY + beamH + 2, Math.max(0, slideJawX - zeroX), jawTipY - beamY - beamH - 6);
  }

  // --- 4. SLIDING RIGHT VERNIER JAW & BRASS CARRIAGE ---
  const carW = 54;
  const jawEdgeColor =
    pinchFlash > 0.15 ? PAL.coralWarn : isExact ? PAL.chartreuse : PAL.vellumGold;

  // Sliding right jaw blade descending to specimen margin
  ctx.beginPath();
  ctx.moveTo(slideJawX, beamY);
  ctx.lineTo(slideJawX + 18, beamY);
  ctx.lineTo(slideJawX + 14, jawTipY - 34);
  ctx.lineTo(slideJawX + 7, jawTipY - 10);
  ctx.lineTo(slideJawX, jawTipY);
  ctx.closePath();
  ctx.fillStyle = PAL.steelDark;
  ctx.fill();
  strokeInk(ctx, isExact ? PAL.chartreuse : PAL.steel, 1.8, isExact ? 8 : 2);

  // Precision brass contact edge on sliding jaw
  ctx.beginPath();
  ctx.moveTo(slideJawX, beamY + beamH);
  ctx.lineTo(slideJawX, jawTipY);
  strokeInk(ctx, jawEdgeColor, 2.1, isExact || pinchFlash > 0.15 ? 9 : 0);

  // Brass Vernier Carriage Sleeve riding over the blued-steel beam
  roundedRect(ctx, slideJawX - 4, beamY - 4, carW, beamH + 8, 3);
  ctx.fillStyle = '#1C1810';
  ctx.fill();
  strokeInk(ctx, PAL.vellumGold, 1.7, isExact ? 6 : 0);

  // Beveled Vernier index window + fine vernier sub-ticks
  ctx.fillStyle = '#090E16';
  ctx.fillRect(slideJawX + 2, beamY + 4, carW - 14, beamH - 8);
  strokeInk(ctx, 'rgba(232, 198, 126, 0.6)', 1.0, 0);

  ctx.beginPath();
  for (let v = 0; v <= 5; v++) {
    const vx = slideJawX + 5 + v * 6.2;
    ctx.moveTo(vx, beamY + 5);
    ctx.lineTo(vx, beamY + 10);
  }
  strokeInk(ctx, PAL.vellumGold, 1.0, 0);

  // Digital-engraved live vernier index readout inside carriage window
  ctx.font = '600 10.5px "IBM Plex Mono", monospace';
  ctx.textAlign = 'center';
  ctx.fillStyle = isExact ? PAL.chartreuse : PAL.vellumGold;
  ctx.fillText(curJawUnits.toFixed(1), slideJawX + (carW - 10) * 0.5, beamY + beamH - 6);

  // Knurled Brass Thumb-Roller Wheel underneath carriage
  const rollerX = slideJawX + carW - 12;
  const rollerY = beamY + beamH + 8;
  ctx.beginPath();
  ctx.arc(rollerX, rollerY, 7, 0, Math.PI * 2);
  ctx.fillStyle = '#1E180F';
  ctx.fill();
  strokeInk(ctx, PAL.vellumGold, 1.5, 0);

  for (let s = 0; s < 4; s++) {
    const a = rollerAngle + (s * Math.PI) / 2;
    ctx.beginPath();
    ctx.moveTo(rollerX + Math.cos(a) * 2, rollerY + Math.sin(a) * 2);
    ctx.lineTo(rollerX + Math.cos(a) * 6.5, rollerY + Math.sin(a) * 6.5);
    strokeInk(ctx, PAL.vellumGold, 1.0, 0);
  }

  // --- 5. KNURLED BRASS LOCKING THUMBSCREW & LOCK PROGRESS HALO ---
  const screwX = slideJawX + 18;
  const screwBaseY = beamY - 4;
  const screwStemH = 8 - screwTurn * 4.5; // Screw threads downward as it tightens!

  ctx.beginPath();
  ctx.rect(screwX - 3, screwBaseY - screwStemH, 6, screwStemH);
  ctx.rect(screwX - 10, screwBaseY - screwStemH - 6, 20, 6);
  ctx.fillStyle = '#241C10';
  ctx.fill();
  strokeInk(ctx, isExact ? PAL.chartreuse : PAL.vellumGold, 1.6, isExact ? 8 : 0);

  // Knurl ridges shifting with screw rotation
  const knurlShift = (screwTurn * 8) % 4;
  ctx.beginPath();
  for (let kx = -7 + knurlShift * 0.5; kx <= 7; kx += 4) {
    ctx.moveTo(screwX + kx, screwBaseY - screwStemH - 6);
    ctx.lineTo(screwX + kx, screwBaseY - screwStemH);
  }
  strokeInk(ctx, PAL.vellumGold, 1.0, 0);

  // Radial lock arc around thumbscrew while holding exact width (0.55s)
  if (lockProgress > 0.02) {
    const arcCy = screwBaseY - screwStemH - 12;
    ctx.beginPath();
    ctx.arc(screwX, arcCy, 13, -Math.PI * 0.5, -Math.PI * 0.5 + lockProgress * Math.PI * 2);
    strokeInk(ctx, PAL.chartreuse, 2.4, 10);
  }
}

function drawArticulatedBrassLoupe(ctx, anchorX, anchorY, focusX, _focusY, locked, isHalf) {
  // Clamp loupe excursion so it gracefully frames upper-left quadrant without obscuring center specimen
  const lensX = clamp(lerp(anchorX, focusX, 0.34) + 44, anchorX + 64, anchorX + 210);
  const lensY = anchorY + 42;
  const elbowX = anchorX + (lensX - anchorX) * 0.46 - 10;
  const elbowY = anchorY + 54;
  const lensR = 25;

  // Wall pivot socket
  ctx.beginPath();
  ctx.arc(anchorX, anchorY, 7, 0, Math.PI * 2);
  ctx.fillStyle = '#1F1810';
  ctx.fill();
  strokeInk(ctx, PAL.vellumGold, 1.6, 0);

  // Double-parallel brass pantograph loupe arm
  ctx.beginPath();
  ctx.moveTo(anchorX, anchorY - 2.5);
  ctx.lineTo(elbowX, elbowY - 2.5);
  ctx.lineTo(lensX - lensR, lensY);
  ctx.moveTo(anchorX, anchorY + 2.5);
  ctx.lineTo(elbowX, elbowY + 2.5);
  ctx.lineTo(lensX - lensR, lensY + 4);
  strokeInk(ctx, PAL.vellumGold, 1.5, 0);

  // Knurled brass elbow joint
  ctx.beginPath();
  ctx.arc(elbowX, elbowY, 4.5, 0, Math.PI * 2);
  ctx.fillStyle = '#1F1810';
  ctx.fill();
  strokeInk(ctx, PAL.vellumGold, 1.4, 0);

  // Magnifying Loupe Optical Glass & Beveled Brass Rim
  drawLightPool(ctx, lensX, lensY, lensR * 1.6, locked ? PAL.chartreuseRgb : PAL.vellumRgb, 0.16);

  ctx.beginPath();
  ctx.arc(lensX, lensY, lensR, 0, Math.PI * 2);
  ctx.fillStyle = locked ? 'rgba(162, 235, 106, 0.14)' : 'rgba(100, 140, 176, 0.12)';
  ctx.fill();
  strokeInk(ctx, PAL.vellumGold, 2.2, locked ? 7 : 0);

  ctx.beginPath();
  ctx.arc(lensX, lensY, lensR - 3.5, 0, Math.PI * 2);
  strokeInk(ctx, locked ? PAL.chartreuse : PAL.steel, 1.1, 0);

  // Magnified Vernier Hairline Reticle inside Loupe + Specular Crescent
  ctx.beginPath();
  ctx.arc(lensX, lensY, lensR - 8, -Math.PI * 0.82, -Math.PI * 0.35);
  strokeInk(ctx, 'rgba(242, 244, 248, 0.55)', 1.5, 0);

  if (isHalf) {
    // Magnified .5 vernier detail inside loupe lens on Plate III!
    ctx.beginPath();
    ctx.moveTo(lensX - 11, lensY + 8);
    ctx.lineTo(lensX + 11, lensY + 8);
    ctx.moveTo(lensX - 7, lensY + 8);
    ctx.lineTo(lensX - 7, lensY - 2);
    ctx.moveTo(lensX + 7, lensY + 8);
    ctx.lineTo(lensX + 7, lensY - 2);
    ctx.moveTo(lensX, lensY + 8);
    ctx.lineTo(lensX, lensY + 1);
    strokeInk(ctx, PAL.chartreuse, 1.3, 4);
    ctx.fillStyle = '#06080E';
    ctx.fillRect(lensX - 3, lensY - 9, 6, 7);
    ctx.beginPath();
    ctx.rect(lensX - 3, lensY - 9, 6, 7);
    strokeInk(ctx, PAL.vellumGold, 1.1, 0);
  }
}

function drawBinomialPlaque(ctx, x, y, w, h, _plate, spec, sIdx, sTotal, stamped, stampScale, pinchFlash) {
  drawTechFrame(
    ctx,
    x,
    y,
    w,
    h,
    stamped ? PAL.chartreuse : pinchFlash > 0.15 ? PAL.coralWarn : PAL.vellumGold,
    'rgba(9, 13, 20, 0.88)',
    stamped ? 8 : 0
  );

  ctx.textAlign = 'left';
  ctx.font = '500 10px "IBM Plex Mono", monospace';
  ctx.fillStyle = PAL.steel;
  const subIdxStr = sTotal > 1 ? ` · Specimen ${sIdx + 1}/${sTotal}` : '';
  ctx.fillText(`${spec.catalog}${subIdxStr}`, x + 12, y + 18);

  ctx.font = '600 13px "IBM Plex Mono", monospace';
  ctx.fillStyle = stamped ? PAL.chartreuse : PAL.vellumGold;
  ctx.fillText(spec.binomial, x + 12, y + 37);

  ctx.font = '500 11px "IBM Plex Mono", monospace';
  ctx.fillStyle = INK.chalkSoft;
  ctx.fillText(spec.common, x + 12, y + 54);

  // Circular Brass Herbarium Verification Stamp when locked!
  if (stamped) {
    const sx = x + w - 34;
    const sy = y + h * 0.5;
    const sr = 20 * Math.max(0.7, stampScale);
    ctx.save();
    ctx.translate(sx, sy);
    ctx.rotate(-0.18);
    ctx.beginPath();
    ctx.arc(0, 0, sr, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(162, 235, 106, 0.18)';
    ctx.fill();
    strokeInk(ctx, PAL.chartreuse, 1.9, 10);

    ctx.beginPath();
    ctx.arc(0, 0, sr - 4, 0, Math.PI * 2);
    strokeInk(ctx, PAL.vellumGold, 1.0, 0);

    ctx.font = '700 9.5px "IBM Plex Mono", monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = PAL.chartreuse;
    ctx.fillText(`${spec.width.toFixed(1)}✓`, 0, 1);
    ctx.restore();
    ctx.textBaseline = 'alphabetic';
  }
}

// ============================================================================
// HAND-DRAFTED VECTOR BOTANICAL & ENTOMOLOGICAL SPECIMENS
// Guaranteed exact horizontal extreme span: [-halfW .. +halfW]
// ============================================================================

function drawBotanicalSpecimen(ctx, spec, spanPx, maxH, pinchFlash, stamped, time) {
  const halfW = spanPx * 0.5;
  const strokeMain =
    pinchFlash > 0.15 ? PAL.coralWarn : stamped ? '#C6FF92' : PAL.chartreuse;
  const innerRgb = pinchFlash > 0.15 ? PAL.coralRgb : PAL.chartreuseRgb;

  switch (spec.id) {
    case 'stag_beetle':
      drawStagBeetle(ctx, halfW, maxH, strokeMain, innerRgb);
      break;
    case 'nautilus':
      drawNautilusShell(ctx, halfW, maxH, strokeMain, innerRgb);
      break;
    case 'luna_moth':
      drawLunaMoth(ctx, halfW, maxH, strokeMain, innerRgb, time);
      break;
    case 'ghost_orchid':
      drawGhostOrchid(ctx, halfW, maxH, strokeMain, innerRgb);
      break;
    case 'glasswing_cicada':
      drawGlasswingCicada(ctx, halfW, maxH, strokeMain, innerRgb);
      break;
  }
}

// 1. LUCANUS ELAPHUS — Spread-Wing Scarlet Stag Beetle (Width 3.0)
function drawStagBeetle(ctx, halfW, maxH, strokeMain, innerRgb) {
  const bodyH = Math.min(maxH * 0.42, 74);

  // Unfolded membranous flight wings reaching exact [-halfW, +halfW]
  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(side * 10, -8);
    ctx.bezierCurveTo(
      side * halfW * 0.55,
      -bodyH * 0.46,
      side * halfW * 0.94,
      -bodyH * 0.24,
      side * halfW,
      0
    );
    ctx.bezierCurveTo(
      side * halfW * 0.92,
      bodyH * 0.34,
      side * halfW * 0.45,
      bodyH * 0.38,
      side * 11,
      14
    );
    ctx.closePath();
    fillLuminousShape(ctx, {
      cx: side * halfW * 0.52,
      cy: 2,
      radius: halfW * 0.65,
      strokeColor: strokeMain,
      innerRgb,
      coreAlpha: 0.28,
      edgeAlpha: 0.06,
      lineWidth: 1.7,
      glow: 9,
    });

    // Flight-wing branching cubital venation
    ctx.beginPath();
    ctx.moveTo(side * 12, -3);
    ctx.quadraticCurveTo(side * halfW * 0.56, -8, side * halfW * 0.94, 0);
    ctx.moveTo(side * halfW * 0.45, -4);
    ctx.lineTo(side * halfW * 0.76, bodyH * 0.18);
    ctx.moveTo(side * 12, 6);
    ctx.quadraticCurveTo(side * halfW * 0.42, bodyH * 0.2, side * halfW * 0.62, bodyH * 0.28);
    strokeInk(ctx, PAL.vellumGold, 1.05, 0);

    // Parted outer chitinous elytra shells
    ctx.beginPath();
    ctx.moveTo(side * 4, -12);
    ctx.quadraticCurveTo(side * halfW * 0.46, -bodyH * 0.62, side * halfW * 0.52, -bodyH * 0.36);
    ctx.quadraticCurveTo(side * halfW * 0.32, -bodyH * 0.12, side * 6, 4);
    ctx.closePath();
    ctx.fillStyle = 'rgba(232, 198, 126, 0.16)';
    ctx.fill();
    strokeInk(ctx, PAL.vellumGold, 1.5, 4);
  }

  // Sculpted Pronotum, Head & Abdomen
  ctx.beginPath();
  ctx.ellipse(0, -18, 15, 11, 0, 0, Math.PI * 2);
  ctx.ellipse(0, 20, 14, 24, 0, 0, Math.PI * 2);
  fillLuminousShape(ctx, {
    cx: 0,
    cy: 6,
    radius: 34,
    strokeColor: PAL.vellumGold,
    innerRgb: PAL.vellumRgb,
    coreAlpha: 0.25,
    edgeAlpha: 0.08,
    lineWidth: 1.6,
    glow: 5,
  });

  // Iconic Serrated Antler Mandibles
  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(side * 6, -28);
    ctx.bezierCurveTo(
      side * 24,
      -bodyH * 0.72,
      side * 22,
      -bodyH * 0.98,
      side * 5,
      -bodyH * 1.04
    );
    ctx.moveTo(side * 16, -bodyH * 0.76);
    ctx.lineTo(side * 9, -bodyH * 0.78);
    ctx.moveTo(side * 14, -bodyH * 0.9);
    ctx.lineTo(side * 7, -bodyH * 0.9);
    strokeInk(ctx, strokeMain, 1.8, 6);

    // Jointed tarsal legs
    ctx.beginPath();
    ctx.moveTo(side * 14, -18);
    ctx.lineTo(side * 28, -32);
    ctx.lineTo(side * 34, -42);
    ctx.moveTo(side * 13, 24);
    ctx.lineTo(side * 28, 38);
    ctx.lineTo(side * 32, 52);
    strokeInk(ctx, PAL.vellumGold, 1.2, 0);
  }
}

// 2. NAUTILUS POMPILIUS — Cross-Sectioned Logarithmic Shell (Width 6.0)
function drawNautilusShell(ctx, halfW, maxH, strokeMain, innerRgb) {
  // Normalize logarithmic spiral so horizontal bounds map to exact [-halfW, +halfW]
  const steps = 84;
  const maxTheta = Math.PI * 4.5;
  const b = 0.175;
  const rawPts = [];
  let minX = Infinity;
  let maxX = -Infinity;
  let minY = Infinity;
  let maxY = -Infinity;

  for (let i = 0; i <= steps; i++) {
    const th = (i / steps) * maxTheta;
    const r = Math.exp(b * th);
    const px = Math.cos(th) * r;
    const py = Math.sin(th) * r;
    rawPts.push({ th, r, px, py });
    if (px < minX) minX = px;
    if (px > maxX) maxX = px;
    if (py < minY) minY = py;
    if (py > maxY) maxY = py;
  }

  const scaleX = (halfW * 2) / (maxX - minX);
  const scaleY = Math.min(scaleX, (maxH * 0.88) / (maxY - minY));
  const midRawX = (minX + maxX) * 0.5;
  const midRawY = (minY + maxY) * 0.5;

  const mapPt = (px, py) => [(px - midRawX) * scaleX, (py - midRawY) * scaleY];

  // Outer shell silhouette + aperture hood
  ctx.beginPath();
  for (let i = 0; i <= steps; i++) {
    const [sx, sy] = mapPt(rawPts[i].px, rawPts[i].py);
    if (i === 0) ctx.moveTo(sx, sy);
    else ctx.lineTo(sx, sy);
  }
  // Close living chamber back to inner whorl
  const innerIdx = steps - 18;
  const [ix, iy] = mapPt(rawPts[innerIdx].px, rawPts[innerIdx].py);
  ctx.quadraticCurveTo(0, iy * 0.65, ix, iy);

  fillLuminousShape(ctx, {
    cx: halfW * 0.12,
    cy: 0,
    radius: halfW * 0.92,
    strokeColor: strokeMain,
    innerRgb,
    coreAlpha: 0.24,
    edgeAlpha: 0.05,
    lineWidth: 1.9,
    glow: 10,
  });

  // Curved pearlescent septa chamber walls & central siphuncle tube
  ctx.beginPath();
  for (let i = 18; i <= steps - 4; i += 3) {
    const pOuter = rawPts[i];
    const rInner = Math.exp(b * (pOuter.th - Math.PI * 2));
    const [ox, oy] = mapPt(pOuter.px, pOuter.py);
    const [wx, wy] = mapPt(Math.cos(pOuter.th) * rInner, Math.sin(pOuter.th) * rInner);
    const midAng = pOuter.th - 0.24;
    const rMid = (pOuter.r + rInner) * 0.5;
    const [cx, cy] = mapPt(Math.cos(midAng) * rMid, Math.sin(midAng) * rMid);
    ctx.moveTo(wx, wy);
    ctx.quadraticCurveTo(cx, cy, ox, oy);
  }
  strokeInk(ctx, PAL.vellumGold, 1.15, 0);

  // Siphuncle spiral thread
  ctx.beginPath();
  for (let i = 14; i <= steps - 4; i++) {
    const p = rawPts[i];
    const rMid = (p.r + Math.exp(b * (p.th - Math.PI * 2))) * 0.48;
    const [sx, sy] = mapPt(Math.cos(p.th) * rMid, Math.sin(p.th) * rMid);
    if (i === 14) ctx.moveTo(sx, sy);
    else ctx.lineTo(sx, sy);
  }
  strokeInk(ctx, PAL.celadon, 1.1, 3);
}

// 3. ACTIAS LUNA — Fragile Celadon-Chartreuse Luna Moth (Width 5.0)
function drawLunaMoth(ctx, halfW, maxH, strokeMain, innerRgb, time) {
  const wingH = Math.min(maxH * 0.46, 86);
  const breathe = Math.sin(time * 2.2) * 1.2;

  for (const side of [-1, 1]) {
    // Sweeping Forewing reaching exact [-halfW, +halfW]
    ctx.beginPath();
    ctx.moveTo(side * 6, -16);
    ctx.bezierCurveTo(
      side * halfW * 0.48,
      -wingH * 0.78 + breathe,
      side * halfW * 0.92,
      -wingH * 0.62,
      side * halfW,
      -wingH * 0.26
    );
    ctx.bezierCurveTo(
      side * halfW * 0.93,
      wingH * 0.08,
      side * halfW * 0.58,
      wingH * 0.16,
      side * 8,
      4
    );
    ctx.closePath();
    fillLuminousShape(ctx, {
      cx: side * halfW * 0.52,
      cy: -wingH * 0.24,
      radius: halfW * 0.65,
      strokeColor: strokeMain,
      innerRgb,
      coreAlpha: 0.27,
      edgeAlpha: 0.06,
      lineWidth: 1.8,
      glow: 10,
    });

    // Lyre-Tailed Hindwing
    ctx.beginPath();
    ctx.moveTo(side * 7, 2);
    ctx.bezierCurveTo(
      side * halfW * 0.66,
      wingH * 0.08,
      side * halfW * 0.72,
      wingH * 0.46,
      side * halfW * 0.4,
      wingH * 0.64
    );
    // Delicate trailing swallowtail ribbon
    ctx.bezierCurveTo(
      side * halfW * 0.34,
      wingH * 0.94,
      side * halfW * 0.46,
      wingH * 1.08,
      side * halfW * 0.36,
      wingH * 1.14
    );
    ctx.bezierCurveTo(
      side * halfW * 0.24,
      wingH * 0.98,
      side * halfW * 0.22,
      wingH * 0.62,
      side * 6,
      22
    );
    ctx.closePath();
    fillLuminousShape(ctx, {
      cx: side * halfW * 0.34,
      cy: wingH * 0.38,
      radius: halfW * 0.52,
      strokeColor: PAL.celadon,
      innerRgb: PAL.celadonRgb,
      coreAlpha: 0.22,
      edgeAlpha: 0.05,
      lineWidth: 1.5,
      glow: 7,
    });

    // Costal plum-gold leading margin & gossamer wing veins
    ctx.beginPath();
    ctx.moveTo(side * 6, -16);
    ctx.bezierCurveTo(
      side * halfW * 0.48,
      -wingH * 0.78 + breathe,
      side * halfW * 0.92,
      -wingH * 0.62,
      side * halfW,
      -wingH * 0.26
    );
    strokeInk(ctx, PAL.vellumGold, 2.2, 4);

    ctx.beginPath();
    ctx.moveTo(side * 10, -10);
    ctx.quadraticCurveTo(side * halfW * 0.52, -wingH * 0.35, side * halfW * 0.92, -wingH * 0.24);
    ctx.moveTo(side * halfW * 0.44, -wingH * 0.32);
    ctx.lineTo(side * halfW * 0.76, -wingH * 0.04);
    ctx.moveTo(side * 10, 8);
    ctx.quadraticCurveTo(side * halfW * 0.34, wingH * 0.36, side * halfW * 0.37, wingH * 1.04);
    strokeInk(ctx, 'rgba(232, 198, 126, 0.58)', 1.0, 0);

    // Signature ringed lunar eyespot ocelli
    for (const [ox, oy, or] of [
      [side * halfW * 0.48, -wingH * 0.28, 7.5],
      [side * halfW * 0.34, wingH * 0.28, 6.5],
    ]) {
      ctx.beginPath();
      ctx.arc(ox, oy, or, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(9, 13, 22, 0.72)';
      ctx.fill();
      strokeInk(ctx, PAL.vellumGold, 1.4, 4);
      ctx.beginPath();
      ctx.arc(ox - side * 1.5, oy, or * 0.48, -Math.PI * 0.6, Math.PI * 0.6);
      strokeInk(ctx, strokeMain, 1.3, 0);
    }

    // Feathery plumose antennae
    ctx.beginPath();
    ctx.moveTo(side * 3, -24);
    ctx.quadraticCurveTo(side * 18, -46, side * 28, -42);
    strokeInk(ctx, PAL.vellumGold, 1.4, 0);
  }

  // Velvety white-gold thorax & abdomen
  ctx.beginPath();
  ctx.ellipse(0, 2, 7, 24, 0, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(242, 244, 248, 0.25)';
  ctx.fill();
  strokeInk(ctx, INK.chalkSoft, 1.5, 4);
}

// 4. DENDROPHYLAX LINDENII — Rare Ghost Orchid (Width 3.5 — Raised Black-Key Half-Unit!)
function drawGhostOrchid(ctx, halfW, maxH, strokeMain, innerRgb) {
  const hScale = Math.min(maxH * 0.46, 84);

  // Tangled photosynthetic epiphytic roots behind blossom
  ctx.beginPath();
  ctx.moveTo(-halfW * 0.42, -hScale * 0.82);
  ctx.bezierCurveTo(-12, -hScale * 0.4, -18, hScale * 0.2, -halfW * 0.34, hScale * 0.78);
  ctx.moveTo(halfW * 0.36, -hScale * 0.76);
  ctx.bezierCurveTo(14, -hScale * 0.3, 10, hScale * 0.35, halfW * 0.28, hScale * 0.82);
  ctx.moveTo(0, -hScale * 0.88);
  ctx.lineTo(0, -14);
  strokeInk(ctx, 'rgba(124, 228, 190, 0.42)', 2.1, 0);

  // Dorsal & lateral celadon tepals (upper star triad)
  ctx.beginPath();
  ctx.moveTo(0, -12);
  ctx.quadraticCurveTo(-9, -hScale * 0.56, 0, -hScale * 0.92);
  ctx.quadraticCurveTo(9, -hScale * 0.56, 0, -12);
  for (const side of [-1, 1]) {
    ctx.moveTo(side * 4, -10);
    ctx.quadraticCurveTo(
      side * halfW * 0.48,
      -hScale * 0.46,
      side * halfW * 0.74,
      -hScale * 0.52
    );
    ctx.quadraticCurveTo(side * halfW * 0.42, -hScale * 0.2, side * 6, -4);
  }
  fillLuminousShape(ctx, {
    cx: 0,
    cy: -hScale * 0.38,
    radius: halfW * 0.7,
    strokeColor: PAL.celadon,
    innerRgb: PAL.celadonRgb,
    coreAlpha: 0.22,
    edgeAlpha: 0.05,
    lineWidth: 1.5,
    glow: 7,
  });

  // Iconic Twin Sweeping Labellum Lateral Tendrils reaching exact [-halfW, +halfW]!
  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(side * 5, -2);
    ctx.bezierCurveTo(
      side * halfW * 0.42,
      hScale * 0.04,
      side * halfW * 0.88,
      hScale * 0.24,
      side * halfW,
      hScale * 0.46
    );
    ctx.bezierCurveTo(
      side * halfW * 0.82,
      hScale * 0.42,
      side * halfW * 0.38,
      hScale * 0.24,
      side * 4,
      14
    );
    ctx.closePath();
    fillLuminousShape(ctx, {
      cx: side * halfW * 0.5,
      cy: hScale * 0.22,
      radius: halfW * 0.6,
      strokeColor: strokeMain,
      innerRgb,
      coreAlpha: 0.32,
      edgeAlpha: 0.08,
      lineWidth: 1.8,
      glow: 10,
    });
  }

  // Inflated central labellum pouch & long trailing nectar spur
  ctx.beginPath();
  ctx.ellipse(0, 4, 13, 16, 0, 0, Math.PI * 2);
  fillLuminousShape(ctx, {
    cx: 0,
    cy: 4,
    radius: 20,
    strokeColor: PAL.vellumGold,
    innerRgb: '242, 244, 248',
    coreAlpha: 0.34,
    edgeAlpha: 0.1,
    lineWidth: 1.6,
    glow: 8,
  });

  ctx.beginPath();
  ctx.moveTo(0, 20);
  ctx.bezierCurveTo(-6, hScale * 0.56, 8, hScale * 0.78, -4, hScale * 0.96);
  strokeInk(ctx, PAL.vellumGold, 1.4, 4);
}

// 5. GRETA CICADA VITREA — Fragile Stained-Glass Hyaline Cicada (Width 4.5 — Half-Unit!)
function drawGlasswingCicada(ctx, halfW, maxH, strokeMain, innerRgb) {
  const wingH = Math.min(maxH * 0.44, 80);

  for (const side of [-1, 1]) {
    // Crystal-clear hyaline forewing reaching exact [-halfW, +halfW]
    ctx.beginPath();
    ctx.moveTo(side * 11, -14);
    ctx.bezierCurveTo(
      side * halfW * 0.5,
      -wingH * 0.46,
      side * halfW * 0.94,
      -wingH * 0.22,
      side * halfW,
      0
    );
    ctx.bezierCurveTo(
      side * halfW * 0.9,
      wingH * 0.32,
      side * halfW * 0.46,
      wingH * 0.36,
      side * 10,
      10
    );
    ctx.closePath();
    fillLuminousShape(ctx, {
      cx: side * halfW * 0.54,
      cy: 0,
      radius: halfW * 0.64,
      strokeColor: strokeMain,
      innerRgb,
      coreAlpha: 0.22,
      edgeAlpha: 0.04,
      lineWidth: 1.8,
      glow: 10,
    });

    // Smaller translucent hindwing
    ctx.beginPath();
    ctx.moveTo(side * 10, 8);
    ctx.quadraticCurveTo(side * halfW * 0.56, wingH * 0.34, side * halfW * 0.52, wingH * 0.54);
    ctx.quadraticCurveTo(side * halfW * 0.26, wingH * 0.58, side * 9, 24);
    ctx.closePath();
    ctx.fillStyle = 'rgba(124, 228, 190, 0.12)';
    ctx.fill();
    strokeInk(ctx, PAL.celadon, 1.35, 4);

    // Intricate polygonal cicada stained-glass ulnar & apical cells
    ctx.beginPath();
    const c1 = side * halfW * 0.38;
    const c2 = side * halfW * 0.68;
    const c3 = side * halfW * 0.9;
    ctx.moveTo(side * 12, -10);
    ctx.lineTo(c1, -wingH * 0.16);
    ctx.lineTo(c2, -wingH * 0.14);
    ctx.lineTo(c3, -wingH * 0.02);
    ctx.moveTo(c1, -wingH * 0.16);
    ctx.lineTo(side * halfW * 0.44, wingH * 0.1);
    ctx.lineTo(side * 11, 6);
    ctx.moveTo(side * halfW * 0.44, wingH * 0.1);
    ctx.lineTo(c2, wingH * 0.14);
    ctx.lineTo(c2, -wingH * 0.14);
    ctx.moveTo(c2, wingH * 0.14);
    ctx.lineTo(side * halfW * 0.86, wingH * 0.12);
    strokeInk(ctx, PAL.vellumGold, 1.1, 0);
  }

  // Broad geometric head with wide compound eyes + ringed abdomen
  ctx.beginPath();
  ctx.ellipse(0, -22, 16, 6, 0, 0, Math.PI * 2);
  ctx.ellipse(0, -6, 13, 14, 0, 0, Math.PI * 2);
  ctx.ellipse(0, 22, 12, 22, 0, 0, Math.PI * 2);
  fillLuminousShape(ctx, {
    cx: 0,
    cy: 4,
    radius: 34,
    strokeColor: PAL.vellumGold,
    innerRgb: PAL.vellumRgb,
    coreAlpha: 0.26,
    edgeAlpha: 0.08,
    lineWidth: 1.6,
    glow: 5,
  });

  // Abdominal tergite rings & 3 crown ocelli gems
  ctx.beginPath();
  for (let ay = 10; ay <= 34; ay += 7) {
    ctx.moveTo(-10, ay);
    ctx.quadraticCurveTo(0, ay + 3, 10, ay);
  }
  strokeInk(ctx, PAL.vellumGold, 1.0, 0);

  for (const [ox, oy] of [
    [-3.5, -22],
    [3.5, -22],
    [0, -19],
  ]) {
    ctx.beginPath();
    ctx.arc(ox, oy, 1.6, 0, Math.PI * 2);
    ctx.fillStyle = strokeMain;
    ctx.fill();
  }
}
