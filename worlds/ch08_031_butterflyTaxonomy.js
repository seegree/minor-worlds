// worlds/ch08_031_butterflyTaxonomy.js — #031 BUTTERFLY TAXONOMY (Chapter 08 • Slot 3)
// Nocturne Instrument Cinema v2: Moonlit Victorian Glass Conservatory.
// Palette: Morpho Sapphire (#3E9BFF) • Pollen Gold (#F2C94C) • Fern Emerald (#48D69B) on #05070C.
// Input Grammar (MIRROR_SYMMETRY):
//   - Center D (frame.mirrorAxisD = 62 on 25-key) is the butterfly's spine.
//   - Left wing displays glowing spots at semitone distances > 0 to the left of D.
//   - Black-key distances (1, 4, 6) appear as circular eyespots; white-key distances (2, 3, 5, 7)
//     appear as scalloped teardrop wing-cells.
//   - Strike the matching mirror keys to the right of D (or play the symmetric mirror pair)
//     to paint the right wing and release each butterfly into the conservatory dome.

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
  sapphire: '#3E9BFF',
  sapphireRgb: '62, 155, 255',
  gold: '#F2C94C',
  goldRgb: '242, 201, 76',
  emerald: '#48D69B',
  emeraldRgb: '72, 214, 155',
  moonSilver: '#DCE7FA',
  ironDark: '#1A2334',
  ironMid: '#374761',
  coralSoft: '#FF6E7A',
  coralRgb: '255, 110, 122',
};

const SPECIMENS = [
  {
    id: 'azure_swallowtail',
    name: 'Azure Swallowtail',
    binomial: 'PAPILIO GLAUCUS NOCTIS',
    targetDists: [2, 4, 5], // E4 (white), F#4 (black eyespot), G4 (white)
    wingTone: 'sapphire',
  },
  {
    id: 'glasswing_twin',
    name: 'Glasswing Twin',
    binomial: 'GRETA SPECULUM',
    targetDists: [1, 3, 6], // D#4 (black), F4 (white), G#4 (black)
    wingTone: 'emerald',
  },
  {
    id: 'conservatory_emperor',
    name: 'Conservatory Emperor',
    binomial: 'APATURA REGIA',
    targetDists: [1, 2, 4, 7], // D#4 (black), E4 (white), F#4 (black), A4 (white)
    wingTone: 'gold',
  },
];

// Anchor coordinates on the wing silhouette (normalized to wingSpan, wingHeight)
// Distances 1..7 are distributed cleanly from inner wing root toward outer forewing/hindwing tips.
const DIST_LAYOUT = {
  1: { nx: 0.28, ny: -0.22, rot: -0.35, scale: 0.88 }, // black: inner upper eyespot
  2: { nx: 0.42, ny: 0.28, rot: 0.42, scale: 0.96 },  // white: lower hindwing cell
  3: { nx: 0.52, ny: -0.34, rot: -0.25, scale: 1.02 }, // white: mid forewing cell
  4: { nx: 0.68, ny: -0.14, rot: -0.12, scale: 1.05 }, // black: outer forewing eyespot
  5: { nx: 0.64, ny: 0.34, rot: 0.55, scale: 0.98 },  // white: outer hindwing cell
  6: { nx: 0.80, ny: -0.44, rot: -0.22, scale: 0.92 }, // black: apex eyespot
  7: { nx: 0.86, ny: 0.08, rot: 0.14, scale: 1.04 },  // white: distal wingtip cell
};

function isBlackOffset(dist) {
  const pc = ((2 + dist) % 12 + 12) % 12;
  return pc === 1 || pc === 3 || pc === 6 || pc === 8 || pc === 10;
}

function noteNameForOffset(axisD, offset) {
  const names = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
  const note = axisD + offset;
  const pc = ((note % 12) + 12) % 12;
  return names[pc];
}

function traceRoundedPath(ctx, x, y, w, h, r) {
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

export const butterflyTaxonomyWorld = {
  id: '031_butterfly_taxonomy',
  number: 31,
  chapter: 8,
  slotInChapter: 3,
  title: 'BUTTERFLY TAXONOMY',
  subtitle: 'Moonlit Glass Conservatory',
  normalizationMode: 'MIRROR_SYMMETRY',
  pacing: 'untimed',

  create() {
    let foley = null;
    let stageIdx = 0;
    let paintedDists = new Set();
    let spotBloom = {};
    let flying = false;
    let flapPhase = 0;
    let advanceTimer = 0;
    let clearHold = 0;
    let time = 0;
    let tremorFlash = 0;
    let lastWrongDist = null;
    let captionOverride = null;
    let captionTimer = 0;
    const releasedSpecs = [];

    const flightYSpring = new SmoothSpring(0, 95, 16);
    const wingOpenSpring = new SmoothSpring(1, 140, 18);
    const tremorSpring = new SmoothSpring(0, 340, 15);
    const netTiltSpring = new SmoothSpring(0, 130, 16);
    const pedestalGlowSpring = new SmoothSpring(0.2, 110, 18);

    function currentSpec() {
      return SPECIMENS[stageIdx];
    }

    function loadStage(idx) {
      stageIdx = idx;
      paintedDists = new Set();
      spotBloom = {};
      for (const d of SPECIMENS[idx].targetDists) {
        spotBloom[d] = new SmoothSpring(0, 175, 16);
      }
      flying = false;
      flapPhase = 0;
      advanceTimer = 0;
      tremorFlash = 0;
      lastWrongDist = null;
      captionOverride = null;
      captionTimer = 0;
      flightYSpring.snap(0);
      wingOpenSpring.snap(0.25);
      wingOpenSpring.target = 1.0;
      tremorSpring.snap(0);
      netTiltSpring.target = 0;
      pedestalGlowSpring.target = 0.25;
    }

    function paintDist(dist) {
      if (paintedDists.has(dist)) {
        spotBloom[dist]?.kick(4.2);
        wingOpenSpring.kick(-1.5);
        foley?.playOrigamiCrease(0);
        return;
      }

      paintedDists.add(dist);
      if (spotBloom[dist]) {
        spotBloom[dist].target = 1.0;
        spotBloom[dist].kick(6.5);
      }
      wingOpenSpring.kick(-2.2);
      pedestalGlowSpring.target = 0.25 + (paintedDists.size / currentSpec().targetDists.length) * 0.65;
      foley?.playOrigamiCrease(paintedDists.size - 1);

      const spec = currentSpec();
      if (paintedDists.size >= spec.targetDists.length) {
        flying = true;
        flightYSpring.target = 1.0;
        netTiltSpring.target = -0.32;
        netTiltSpring.kick(-1.6);
        advanceTimer = 0.85;
        foley?.playFossilPickup();
        releasedSpecs.push({
          tone: spec.wingTone,
          seed: stageIdx + 1,
        });
      }
    }

    return {
      init(env) {
        foley = env?.foley || null;
        clearHold = 0;
        time = 0;
        releasedSpecs.length = 0;
        loadStage(0);
      },

      resetRoom() {
        foley?.playResetSoft();
        loadStage(stageIdx);
      },

      onInput(evt, frame) {
        if (clearHold > 0 || flying || advanceTimer > 0) return;
        if (evt.type !== 'noteOn') return;

        const axisD = frame?.mirrorAxisD ?? 62;
        const spec = currentSpec();
        let pairedNew = false;

        if (frame?.mirrorPairs && frame.mirrorPairs.length > 0) {
          for (const pair of frame.mirrorPairs) {
            if (spec.targetDists.includes(pair.dist) && !paintedDists.has(pair.dist)) {
              paintDist(pair.dist);
              pairedNew = true;
            }
          }
        }

        if (evt.note > axisD) {
          const dist = evt.note - axisD;
          if (spec.targetDists.includes(dist)) {
            if (!pairedNew) paintDist(dist);
          } else {
            tremorSpring.kick(14);
            tremorFlash = 0.9;
            lastWrongDist = dist;
            captionOverride = 'No spot at that distance from D. Your painted marks stay safe.';
            captionTimer = 1.8;
            foley?.playResetSoft();
          }
        } else if (evt.note < axisD) {
          const leftDist = axisD - evt.note;
          if (spec.targetDists.includes(leftDist) && !pairedNew) {
            wingOpenSpring.kick(-0.9);
            captionOverride = `Left spot ${noteNameForOffset(axisD, -leftDist)} mirrors to ${noteNameForOffset(axisD, leftDist)} on the right of D.`;
            captionTimer = 1.8;
          }
        } else {
          // Axis D pressed directly: gentle pin shimmer
          pedestalGlowSpring.kick(1.2);
        }
      },

      update(dt, frame) {
        const step = Math.min(dt, 0.05);
        time += step;

        flightYSpring.update(step);
        wingOpenSpring.update(step);
        tremorSpring.update(step);
        netTiltSpring.update(step);
        pedestalGlowSpring.update(step);

        for (const key of Object.keys(spotBloom)) {
          spotBloom[key].update(step);
        }

        if (tremorFlash > 0) tremorFlash = Math.max(0, tremorFlash - step * 1.9);
        if (captionTimer > 0) {
          captionTimer = Math.max(0, captionTimer - step);
          if (captionTimer <= 0) captionOverride = null;
        }

        if (flying) {
          flapPhase += step * 15.5;
        }

        if (clearHold > 0) {
          clearHold += step;
          if (clearHold >= 1.38) return { cleared: true };
          return null;
        }

        if (advanceTimer > 0) {
          advanceTimer -= step;
          if (advanceTimer <= 0) {
            if (stageIdx + 1 < SPECIMENS.length) {
              loadStage(stageIdx + 1);
            } else {
              clearHold = 0.01;
              foley?.playWorldStinger('blueprint');
            }
          }
          return null;
        }

        // Fallback check if symmetric mirrorPairs are held cleanly
        if (frame?.mirrorPairs) {
          const spec = currentSpec();
          for (const pair of frame.mirrorPairs) {
            if (spec.targetDists.includes(pair.dist) && !paintedDists.has(pair.dist)) {
              paintDist(pair.dist);
              if (flying) break;
            }
          }
        }

        return null;
      },

      render(ctx, w, h, frame) {
        const axisD = frame?.mirrorAxisD ?? 62;
        const spec = currentSpec();

        paintStageBackdrop(ctx, w, h, {
          spotX: w * 0.52,
          spotY: h * 0.44,
          spotR: Math.max(w, h) * 0.64,
          spotColor: 'rgba(42, 86, 128, 0.28)',
        });

        // --- MOONLIT CONSERVATORY GLASS DOME & WROUGHT-IRON RIBS ---
        drawConservatoryDome(ctx, w, h, time, releasedSpecs);

        // --- ARCHING BOTANICAL FERNS ---
        drawFernCluster(ctx, w * 0.08, h - 54, Math.min(w, h) * 0.24, 1, time);
        drawFernCluster(ctx, w * 0.92, h - 54, Math.min(w, h) * 0.24, -1, time + 1.3);

        // --- KEEPER SILHOUETTE WITH BRASS-RINGED NET ---
        const keeperX = clamp(w * 0.16, 76, 210);
        const keeperY = h - 78;
        const keeperScale = clamp(Math.min(w / 1080, h / 680), 0.58, 1.02);
        drawButterflyKeeper(ctx, keeperX, keeperY, keeperScale, netTiltSpring.value, time);

        // --- SPECIMEN PEDESTAL & DISPLAY ---
        const centerX = w * 0.54;
        const pedBaseY = h - 94;
        const pedTopY = clamp(h * 0.62, 235, 490);
        drawSpecimenPedestal(ctx, centerX, pedTopY, pedBaseY, w, h, pedestalGlowSpring.value);

        // --- MIRROR BUTTERFLY ---
        const flightLift = flightYSpring.value * (h * 0.36);
        const butterflyY = pedTopY - 46 - flightLift;
        const wingScale = clamp(Math.min(w * 0.26, h * 0.34), 108, 224);
        const flapFactor = flying
          ? 0.42 + 0.58 * Math.abs(Math.cos(flapPhase))
          : wingOpenSpring.value;
        const rightTremor = tremorSpring.value * 0.7;

        drawLightPool(
          ctx,
          centerX,
          butterflyY,
          wingScale * 1.15,
          flying ? PAL.goldRgb : PAL.sapphireRgb,
          flying ? 0.32 : 0.2
        );

        drawButterflySpecimen(ctx, {
          cx: centerX,
          cy: butterflyY,
          wingSpan: wingScale,
          spec,
          paintedDists,
          spotBloom,
          flapFactor,
          rightTremor,
          tremorFlash,
          flying,
          time,
        });

        // --- TOP HEADER & STAGE DIAMONDS ---
        drawStageHeader(
          ctx,
          28,
          32,
          `Specimen ${stageIdx + 1} of ${SPECIMENS.length}  |  ${spec.name}`,
          PAL.gold
        );
        drawStageDiamonds(ctx, w - 44, 32, SPECIMENS.length, stageIdx, PAL.gold);

        // --- SPECIMEN PLAQUE (UPPER-RIGHT BELOW DIAMONDS) ---
        if (w >= 580) {
          const plaqueW = clamp(w * 0.22, 168, 240);
          const plaqueH = 54;
          const plaqueX = w - plaqueW - 26;
          const plaqueY = 54;
          drawTechFrame(
            ctx,
            plaqueX,
            plaqueY,
            plaqueW,
            plaqueH,
            flying ? PAL.gold : 'rgba(62, 155, 255, 0.42)',
            'rgba(8, 13, 24, 0.78)',
            flying ? 8 : 0
          );
          ctx.save();
          ctx.textAlign = 'left';
          ctx.fillStyle = PAL.sapphire;
          ctx.font = '600 10px "IBM Plex Mono", monospace';
          ctx.fillText(spec.binomial, plaqueX + 12, plaqueY + 20);
          ctx.fillStyle = INK.chalkSoft;
          ctx.font = '500 10.5px "IBM Plex Mono", monospace';
          ctx.fillText(
            `${paintedDists.size} / ${spec.targetDists.length} spots mirrored`,
            plaqueX + 12,
            plaqueY + 39
          );
          ctx.restore();
        }

        // --- MIRROR KEY GUIDE RAIL ABOVE CAPTION ---
        const guideY = h - 62;
        drawMirrorKeyGuide(ctx, centerX, guideY, clamp(w * 0.56, 300, 560), axisD, spec, paintedDists, frame, lastWrongDist, tremorFlash);

        // --- BOTTOM PLAIN-ENGLISH CAPTION ---
        let caption = captionOverride;
        if (!caption) {
          if (flying) {
            caption = 'Wings matched. The butterfly lifts into the moonlit dome.';
          } else if (stageIdx === 0 && paintedDists.size === 0) {
            caption = 'Match the glowing spots on the right of D. Round eyespots sit on black keys.';
          } else {
            caption = 'Press the matching mirror keys to the right of D to complete the wing.';
          }
        }
        drawStageCaption(ctx, w, h, caption, {
          color: tremorFlash > 0.2 ? PAL.coralSoft : INK.chalkSoft,
          accent: tremorFlash > 0.2 ? 'rgba(255, 110, 122, 0.45)' : 'rgba(62, 155, 255, 0.4)',
        });
      },

      destroy() {},
    };
  },
};

// ============================================================================
// CONSERVATORY ARCHITECTURE, BOTANICALS & KEEPER
// ============================================================================

function drawConservatoryDome(ctx, w, h, time, releasedSpecs) {
  const apexX = w * 0.54;
  const apexY = 16;
  const domeBaseY = h * 0.64;

  // Crescent moon in upper-left glass pane
  const moonX = w * 0.24;
  const moonY = clamp(h * 0.19, 64, 150);
  drawLightPool(ctx, moonX, moonY, clamp(w * 0.18, 90, 210), PAL.sapphireRgb, 0.18);

  ctx.save();
  ctx.beginPath();
  ctx.arc(moonX, moonY, 20, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(220, 231, 250, 0.18)';
  ctx.fill();
  ctx.beginPath();
  ctx.arc(moonX, moonY, 20, -Math.PI * 0.42, Math.PI * 0.62);
  ctx.arc(moonX + 8, moonY - 3, 17, Math.PI * 0.6, -Math.PI * 0.44, true);
  ctx.closePath();
  ctx.fillStyle = 'rgba(220, 231, 250, 0.72)';
  ctx.fill();
  strokeInk(ctx, PAL.moonSilver, 1.2, 6);

  // Curved conservatory glasshouse ribs
  const ribOffsets = [-0.46, -0.31, -0.16, 0, 0.16, 0.31, 0.46];
  for (let i = 0; i < ribOffsets.length; i++) {
    const f = ribOffsets[i];
    const footX = apexX + f * w * 0.96;
    const ctrlX = apexX + f * w * 0.62;
    const ctrlY = h * 0.18;
    ctx.beginPath();
    ctx.moveTo(apexX, apexY);
    ctx.quadraticCurveTo(ctrlX, ctrlY, footX, domeBaseY);
    strokeInk(ctx, i === 3 ? 'rgba(62, 155, 255, 0.28)' : 'rgba(55, 71, 97, 0.48)', i === 3 ? 1.8 : 1.3, 0);
  }

  // Horizontal arched purlins across the glasshouse dome
  for (const frac of [0.24, 0.44, 0.68]) {
    const span = w * (0.24 + frac * 0.32);
    const yEdge = apexY + frac * (domeBaseY - apexY);
    const yDip = yEdge - 28 * (1 - frac * 0.4);
    ctx.beginPath();
    ctx.moveTo(apexX - span, yEdge);
    ctx.quadraticCurveTo(apexX, yDip, apexX + span, yEdge);
    strokeInk(ctx, 'rgba(55, 71, 97, 0.38)', 1.1, 0);
  }

  // Previously released butterflies gliding softly in the upper dome
  for (let i = 0; i < releasedSpecs.length; i++) {
    const rel = releasedSpecs[i];
    const driftX = apexX + Math.sin(time * 0.65 + rel.seed * 2.1) * (w * 0.14) + (i - 0.5) * 76;
    const driftY = clamp(h * 0.16, 56, 130) + Math.cos(time * 0.9 + rel.seed) * 14 + i * 16;
    const flap = 0.45 + 0.55 * Math.abs(Math.sin(time * 7.5 + rel.seed * 1.9));
    const col = rel.tone === 'emerald' ? PAL.emerald : rel.tone === 'gold' ? PAL.gold : PAL.sapphire;

    ctx.save();
    ctx.translate(driftX, driftY);
    ctx.scale(flap, 1);
    for (const s of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.bezierCurveTo(s * 12, -13, s * 22, -6, s * 16, 5);
      ctx.bezierCurveTo(s * 10, 12, s * 3, 6, 0, 2);
      ctx.fillStyle = 'rgba(62, 155, 255, 0.16)';
      ctx.fill();
      strokeInk(ctx, col, 1.2, 6);
    }
    ctx.restore();
  }
  ctx.restore();
}

function drawFernCluster(ctx, rootX, rootY, size, dir, time) {
  ctx.save();
  const fronds = [
    { angle: -0.95 * dir, len: size * 1.05, curve: 0.48 * dir },
    { angle: -0.55 * dir, len: size * 0.88, curve: 0.35 * dir },
    { angle: -1.32 * dir, len: size * 0.72, curve: 0.58 * dir },
  ];

  for (let f = 0; f < fronds.length; f++) {
    const fr = fronds[f];
    const sway = Math.sin(time * 1.3 + f * 1.1) * 0.04;
    const tipX = rootX + Math.cos(fr.angle - Math.PI * 0.5 + sway) * fr.len;
    const tipY = rootY + Math.sin(fr.angle - Math.PI * 0.5 + sway) * fr.len;
    const cpx = lerp(rootX, tipX, 0.45) + fr.curve * fr.len * 0.35;
    const cpy = lerp(rootY, tipY, 0.32) - fr.len * 0.15;

    ctx.beginPath();
    ctx.moveTo(rootX, rootY);
    ctx.quadraticCurveTo(cpx, cpy, tipX, tipY);
    strokeInk(ctx, 'rgba(72, 214, 155, 0.46)', 1.5, 0);

    // Pinnate fern leaflets along the curved stem
    const count = 9;
    for (let k = 2; k <= count; k++) {
      const t = k / (count + 1);
      const omt = 1 - t;
      const px = omt * omt * rootX + 2 * omt * t * cpx + t * t * tipX;
      const py = omt * omt * rootY + 2 * omt * t * cpy + t * t * tipY;
      const leafLen = size * 0.16 * (1 - t * 0.65);

      for (const side of [-1, 1]) {
        const lx = px + side * leafLen * 0.9;
        const ly = py - leafLen * 0.42;
        ctx.beginPath();
        ctx.moveTo(px, py);
        ctx.quadraticCurveTo(px + side * leafLen * 0.45, py - leafLen * 0.55, lx, ly);
        ctx.quadraticCurveTo(px + side * leafLen * 0.4, py + leafLen * 0.1, px, py);
        ctx.fillStyle = 'rgba(72, 214, 155, 0.11)';
        ctx.fill();
        strokeInk(ctx, 'rgba(72, 214, 155, 0.44)', 1.0, 0);
      }
    }
  }
  ctx.restore();
}

function drawButterflyKeeper(ctx, x, y, scale, netTilt, time) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);

  // Subtle ground shadow ellipse
  ctx.beginPath();
  ctx.ellipse(0, 12, 34, 7, 0, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(62, 155, 255, 0.1)';
  ctx.fill();

  // Legs & boots
  ctx.beginPath();
  ctx.moveTo(-10, -34);
  ctx.lineTo(-14, 10);
  ctx.lineTo(-4, 10);
  ctx.moveTo(8, -34);
  ctx.lineTo(13, 10);
  ctx.lineTo(24, 10);
  strokeInk(ctx, INK.chalkSoft, 2.0, 0);

  // Tailored Victorian naturalist coat silhouette
  ctx.beginPath();
  ctx.moveTo(-16, -32);
  ctx.bezierCurveTo(-24, -56, -18, -82, -6, -92);
  ctx.lineTo(10, -92);
  ctx.bezierCurveTo(22, -80, 24, -52, 18, -28);
  ctx.bezierCurveTo(10, -24, -8, -26, -16, -32);
  ctx.closePath();
  ctx.fillStyle = 'rgba(18, 28, 46, 0.92)';
  ctx.fill();
  strokeInk(ctx, PAL.sapphire, 1.7, 4);

  // Coat lapels & brass buttons
  ctx.beginPath();
  ctx.moveTo(2, -90);
  ctx.lineTo(4, -52);
  ctx.moveTo(10, -86);
  ctx.lineTo(4, -64);
  strokeInk(ctx, PAL.gold, 1.2, 0);

  // Head & Victorian pith/brim cap
  ctx.beginPath();
  ctx.arc(3, -106, 12, 0, Math.PI * 2);
  ctx.fillStyle = '#0D1320';
  ctx.fill();
  strokeInk(ctx, INK.chalkSoft, 1.6, 0);

  // Brass spectacles
  ctx.beginPath();
  ctx.arc(9, -106, 3.8, 0, Math.PI * 2);
  strokeInk(ctx, PAL.gold, 1.2, 4);

  // Naturalist brimmed hat
  ctx.beginPath();
  ctx.moveTo(-14, -113);
  ctx.quadraticCurveTo(4, -118, 22, -112);
  ctx.quadraticCurveTo(12, -128, 2, -128);
  ctx.quadraticCurveTo(-8, -128, -14, -113);
  ctx.closePath();
  ctx.fillStyle = '#151E30';
  ctx.fill();
  strokeInk(ctx, PAL.gold, 1.4, 0);

  // Articulated arm holding the brass-ringed butterfly net
  const armSway = Math.sin(time * 1.6) * 0.04 + netTilt;
  ctx.save();
  ctx.translate(14, -80);
  ctx.rotate(armSway);

  // Shoulder -> elbow -> wrist
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(18, 12);
  ctx.lineTo(36, -6);
  strokeInk(ctx, INK.chalkSoft, 2.0, 0);

  // Long slender bamboo net handle
  ctx.beginPath();
  ctx.moveTo(24, 10);
  ctx.lineTo(74, -56);
  strokeInk(ctx, PAL.gold, 2.0, 4);

  // Brass net hoop
  ctx.save();
  ctx.translate(86, -72);
  ctx.rotate(-0.62);
  ctx.beginPath();
  ctx.ellipse(0, 0, 22, 12, 0, 0, Math.PI * 2);
  strokeInk(ctx, PAL.gold, 2.0, 6);

  // Translucent gauze mesh bag trailing from hoop
  ctx.beginPath();
  ctx.moveTo(-21, 2);
  ctx.bezierCurveTo(-18, 34, -4, 46, 8, 38);
  ctx.bezierCurveTo(18, 30, 20, 14, 21, 2);
  ctx.fillStyle = 'rgba(220, 231, 250, 0.08)';
  ctx.fill();
  strokeInk(ctx, 'rgba(220, 231, 250, 0.42)', 1.1, 0);
  ctx.restore();

  ctx.restore();
  ctx.restore();
}

function drawSpecimenPedestal(ctx, cx, topY, baseY, w, h, glowLevel) {
  const halfTop = clamp(w * 0.11, 68, 118);
  const colW = 14;

  ctx.save();
  // Pedestal base scroll foot
  ctx.beginPath();
  ctx.moveTo(cx - halfTop * 0.72, baseY);
  ctx.quadraticCurveTo(cx, baseY - 18, cx + halfTop * 0.72, baseY);
  ctx.closePath();
  ctx.fillStyle = '#0E1522';
  ctx.fill();
  strokeInk(ctx, PAL.ironMid, 1.5, 0);

  // Fluted wrought-iron pedestal pillar
  ctx.beginPath();
  ctx.moveTo(cx - colW, baseY - 8);
  ctx.quadraticCurveTo(cx - colW * 0.65, (topY + baseY) * 0.5, cx - colW * 0.75, topY + 14);
  ctx.lineTo(cx + colW * 0.75, topY + 14);
  ctx.quadraticCurveTo(cx + colW * 0.65, (topY + baseY) * 0.5, cx + colW, baseY - 8);
  ctx.closePath();
  ctx.fillStyle = '#111929';
  ctx.fill();
  strokeInk(ctx, PAL.ironMid, 1.5, 0);

  // Ornate brackets under pedestal tray
  for (const s of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(cx + s * 8, topY + 28);
    ctx.bezierCurveTo(cx + s * 28, topY + 30, cx + s * (halfTop * 0.72), topY + 18, cx + s * (halfTop * 0.84), topY + 8);
    strokeInk(ctx, PAL.gold, 1.3, 0);
  }

  // Luminous glass display tray
  ctx.beginPath();
  ctx.ellipse(cx, topY + 4, halfTop, 11, 0, 0, Math.PI * 2);
  fillLuminousShape(ctx, {
    cx,
    cy: topY + 4,
    radius: halfTop,
    strokeColor: PAL.gold,
    innerRgb: PAL.sapphireRgb,
    coreAlpha: clamp(glowLevel * 0.34, 0.1, 0.36),
    edgeAlpha: 0.05,
    lineWidth: 1.7,
    glow: 8,
  });

  // Central D-axis brass mounting pin rising from tray
  ctx.beginPath();
  ctx.moveTo(cx, topY + 4);
  ctx.lineTo(cx, topY - Math.min(180, h * 0.28));
  strokeInk(ctx, 'rgba(242, 201, 76, 0.45)', 1.2, 4);
  ctx.restore();
}

// ============================================================================
// MIRROR BUTTERFLY ILLUSTRATION
// ============================================================================

function drawButterflySpecimen(ctx, opts) {
  const {
    cx,
    cy,
    wingSpan,
    spec,
    paintedDists,
    spotBloom,
    flapFactor,
    rightTremor,
    tremorFlash,
    flying,
    time,
  } = opts;

  const wingH = wingSpan * 0.74;
  const toneColor =
    spec.wingTone === 'emerald'
      ? PAL.emerald
      : spec.wingTone === 'gold'
      ? PAL.gold
      : PAL.sapphire;
  const toneRgb =
    spec.wingTone === 'emerald'
      ? PAL.emeraldRgb
      : spec.wingTone === 'gold'
      ? PAL.goldRgb
      : PAL.sapphireRgb;

  // Draw Left Wing (always lit as specimen template) and Right Wing (blooms as painted)
  for (const side of [-1, 1]) {
    const isRight = side === 1;
    const progress = isRight ? paintedDists.size / spec.targetDists.length : 1;
    const tremorOffset = isRight ? rightTremor : 0;
    const scaleX = side * clamp(flapFactor, 0.22, 1.05);

    ctx.save();
    ctx.translate(cx + tremorOffset, cy);
    ctx.scale(scaleX, 1);

    // Forewing silhouette
    ctx.beginPath();
    ctx.moveTo(4, -wingH * 0.16);
    ctx.bezierCurveTo(
      wingSpan * 0.28,
      -wingH * 0.78,
      wingSpan * 0.88,
      -wingH * 0.88,
      wingSpan * 0.98,
      -wingH * 0.34
    );
    ctx.bezierCurveTo(
      wingSpan * 1.02,
      -wingH * 0.04,
      wingSpan * 0.72,
      wingH * 0.16,
      wingSpan * 0.36,
      wingH * 0.12
    );
    ctx.lineTo(5, wingH * 0.04);
    ctx.closePath();

    fillLuminousShape(ctx, {
      cx: wingSpan * 0.48,
      cy: -wingH * 0.25,
      radius: wingSpan * 0.72,
      strokeColor:
        isRight && tremorFlash > 0.2
          ? PAL.coralSoft
          : isRight && progress < 1
          ? 'rgba(220, 231, 250, 0.56)'
          : toneColor,
      innerRgb: isRight ? toneRgb : toneRgb,
      coreAlpha: isRight ? 0.05 + progress * 0.28 : 0.3,
      edgeAlpha: isRight ? 0.02 + progress * 0.06 : 0.07,
      lineWidth: isRight && progress < 1 ? 1.5 : 2.0,
      glow: flying || !isRight || progress >= 1 ? 10 : 3,
    });

    // Hindwing silhouette with swallowtail curve
    ctx.beginPath();
    ctx.moveTo(5, wingH * 0.04);
    ctx.bezierCurveTo(
      wingSpan * 0.52,
      wingH * 0.06,
      wingSpan * 0.84,
      wingH * 0.28,
      wingSpan * 0.72,
      wingH * 0.58
    );
    ctx.bezierCurveTo(
      wingSpan * 0.64,
      wingH * 0.76,
      wingSpan * 0.46,
      wingH * 0.88,
      wingSpan * 0.38,
      wingH * 0.72
    );
    ctx.bezierCurveTo(
      wingSpan * 0.24,
      wingH * 0.68,
      wingSpan * 0.12,
      wingH * 0.44,
      4,
      wingH * 0.22
    );
    ctx.closePath();

    fillLuminousShape(ctx, {
      cx: wingSpan * 0.4,
      cy: wingH * 0.42,
      radius: wingSpan * 0.55,
      strokeColor:
        isRight && progress < 1 ? 'rgba(220, 231, 250, 0.48)' : toneColor,
      innerRgb: toneRgb,
      coreAlpha: isRight ? 0.04 + progress * 0.24 : 0.25,
      edgeAlpha: 0.04,
      lineWidth: 1.6,
      glow: !isRight || progress >= 1 ? 8 : 2,
    });

    // Intricate wing venation
    const veinAlpha = isRight ? 0.18 + progress * 0.36 : 0.46;
    const veins = [
      [8, -wingH * 0.1, wingSpan * 0.52, -wingH * 0.52, wingSpan * 0.84, -wingH * 0.46],
      [8, -wingH * 0.05, wingSpan * 0.48, -wingH * 0.28, wingSpan * 0.88, -wingH * 0.16],
      [7, wingH * 0.02, wingSpan * 0.44, -wingH * 0.04, wingSpan * 0.72, wingH * 0.06],
      [7, wingH * 0.1, wingSpan * 0.36, wingH * 0.28, wingSpan * 0.62, wingH * 0.48],
      [6, wingH * 0.16, wingSpan * 0.22, wingH * 0.38, wingSpan * 0.38, wingH * 0.66],
    ];
    ctx.beginPath();
    for (const [x0, y0, cpx, cpy, x1, y1] of veins) {
      ctx.moveTo(x0, y0);
      ctx.quadraticCurveTo(cpx, cpy, x1, y1);
    }
    strokeInk(ctx, `rgba(220, 231, 250, ${veinAlpha})`, 1.0, 0);

    // Wing spots: Black-key -> Circle Eyespots, White-key -> Scalloped Teardrop Cells
    for (const dist of spec.targetDists) {
      const layout = DIST_LAYOUT[dist] || { nx: 0.5, ny: 0, rot: 0, scale: 1 };
      const sx = wingSpan * layout.nx;
      const sy = wingH * layout.ny;
      const isBlack = isBlackOffset(dist);
      const isLit = !isRight || paintedDists.has(dist);
      const bloom = isRight ? clamp(spotBloom[dist]?.value ?? (isLit ? 1 : 0), 0, 1.4) : 1;
      const spotR = clamp(wingSpan * 0.088 * layout.scale, 8, 17);

      drawWingSpot(ctx, {
        x: sx,
        y: sy,
        r: spotR,
        rot: layout.rot,
        isBlack,
        isLit,
        bloom,
        toneColor,
        time,
      });
    }

    ctx.restore();
  }

  // Central Butterfly Thorax, Abdomen & Antennae (the D mirror spine)
  ctx.save();
  ctx.translate(cx, cy);

  // Subtle mirror axis sheen above & below thorax
  ctx.beginPath();
  ctx.moveTo(0, -wingH * 0.56);
  ctx.lineTo(0, wingH * 0.58);
  strokeInk(ctx, 'rgba(242, 201, 76, 0.35)', 1.1, 4);

  // Abdomen
  ctx.beginPath();
  ctx.ellipse(0, wingH * 0.12, 4.5, wingH * 0.22, 0, 0, Math.PI * 2);
  ctx.fillStyle = '#0D1422';
  ctx.fill();
  strokeInk(ctx, PAL.gold, 1.5, 4);

  // Thorax & Head
  ctx.beginPath();
  ctx.ellipse(0, -wingH * 0.1, 5.5, wingH * 0.1, 0, 0, Math.PI * 2);
  ctx.fillStyle = '#121B2D';
  ctx.fill();
  strokeInk(ctx, PAL.gold, 1.6, 5);

  ctx.beginPath();
  ctx.arc(0, -wingH * 0.22, 4.5, 0, Math.PI * 2);
  ctx.fillStyle = '#141F34';
  ctx.fill();
  strokeInk(ctx, PAL.gold, 1.5, 4);

  // Curled clubbed antennae
  for (const s of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(s * 2, -wingH * 0.25);
    ctx.bezierCurveTo(s * 10, -wingH * 0.44, s * 22, -wingH * 0.5, s * 28, -wingH * 0.44);
    strokeInk(ctx, PAL.gold, 1.3, 3);
    ctx.beginPath();
    ctx.arc(s * 28, -wingH * 0.44, 2.2, 0, Math.PI * 2);
    ctx.fillStyle = PAL.gold;
    ctx.fill();
  }
  ctx.restore();
}

function drawWingSpot(ctx, { x, y, r, rot, isBlack, isLit, bloom, toneColor, time }) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);

  const pulse = isLit ? 1 + Math.sin(time * 3.2 + x * 0.05) * 0.04 : 1;
  const rad = r * (isLit ? lerp(0.88, 1.06, clamp(bloom, 0, 1.2)) : 0.94) * pulse;

  if (isBlack) {
    // BLACK-KEY OFFSET: Luminous circular eyespot
    if (isLit) {
      drawLightPool(ctx, 0, 0, rad * 1.9, PAL.goldRgb, 0.24 * clamp(bloom, 0.4, 1.2));
      ctx.beginPath();
      ctx.arc(0, 0, rad, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(242, 201, 76, 0.28)';
      ctx.fill();
      strokeInk(ctx, PAL.gold, 1.8, 8);

      ctx.beginPath();
      ctx.arc(0, 0, rad * 0.56, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(10, 16, 30, 0.9)';
      ctx.fill();
      strokeInk(ctx, toneColor, 1.4, 4);

      ctx.beginPath();
      ctx.arc(-rad * 0.22, -rad * 0.22, rad * 0.2, 0, Math.PI * 2);
      ctx.fillStyle = INK.chalk;
      ctx.fill();
    } else {
      ctx.setLineDash([3, 3]);
      ctx.beginPath();
      ctx.arc(0, 0, rad, 0, Math.PI * 2);
      strokeInk(ctx, 'rgba(242, 201, 76, 0.66)', 1.4, 2);
      ctx.setLineDash([]);

      ctx.beginPath();
      ctx.arc(0, 0, rad * 0.28, 0, Math.PI * 2);
      strokeInk(ctx, 'rgba(242, 201, 76, 0.48)', 1.1, 0);
    }
  } else {
    // WHITE-KEY OFFSET: Scalloped teardrop wing-cell
    const len = rad * 1.35;
    const wid = rad * 0.85;
    ctx.beginPath();
    ctx.moveTo(-len * 0.85, 0);
    ctx.bezierCurveTo(-len * 0.25, -wid, len * 0.65, -wid * 0.72, len * 0.95, 0);
    ctx.bezierCurveTo(len * 0.65, wid * 0.72, -len * 0.25, wid, -len * 0.85, 0);
    ctx.closePath();

    if (isLit) {
      drawLightPool(ctx, 0, 0, rad * 1.8, PAL.sapphireRgb, 0.22 * clamp(bloom, 0.4, 1.2));
      ctx.fillStyle = 'rgba(62, 155, 255, 0.28)';
      ctx.fill();
      strokeInk(ctx, PAL.sapphire, 1.7, 7);

      ctx.beginPath();
      ctx.moveTo(-len * 0.45, 0);
      ctx.quadraticCurveTo(len * 0.1, -wid * 0.26, len * 0.56, 0);
      strokeInk(ctx, INK.chalkSoft, 1.1, 0);
    } else {
      ctx.setLineDash([4, 3]);
      strokeInk(ctx, 'rgba(62, 155, 255, 0.62)', 1.35, 2);
      ctx.setLineDash([]);
    }
  }

  ctx.restore();
}

// ============================================================================
// DIEGETIC MIRROR KEY GUIDE RAIL
// ============================================================================

function drawMirrorKeyGuide(ctx, cx, y, width, axisD, spec, paintedDists, frame, lastWrongDist, tremorFlash) {
  const maxDist = 7;
  const slotStep = width / (maxDist * 2 + 1);

  ctx.save();
  // Subtle rail line
  ctx.beginPath();
  ctx.moveTo(cx - width * 0.5, y + 6);
  ctx.lineTo(cx + width * 0.5, y + 6);
  strokeInk(ctx, 'rgba(92, 102, 125, 0.35)', 1.1, 0);

  for (let offset = -maxDist; offset <= maxDist; offset++) {
    const absD = Math.abs(offset);
    const isAxis = offset === 0;
    const isRight = offset > 0;
    const isBlack = !isAxis && isBlackOffset(absD);
    const note = axisD + offset;
    const isHeld = frame?.heldNotes?.has(note) || false;
    const isTarget = !isAxis && spec.targetDists.includes(absD);
    const isPainted = isRight && isTarget && paintedDists.has(absD);
    const isWrong = isRight && tremorFlash > 0.15 && lastWrongDist === absD;

    const kx = cx + offset * slotStep;
    const ky = isBlack ? y - 9 : y + 1;
    const kw = isBlack ? slotStep * 0.62 : slotStep * 0.78;
    const kh = isBlack ? 13 : 16;

    traceRoundedPath(ctx, kx - kw * 0.5, ky - kh * 0.5, kw, kh, 3.5);
    if (isAxis) {
      ctx.fillStyle = 'rgba(242, 201, 76, 0.22)';
    } else if (isWrong) {
      ctx.fillStyle = 'rgba(255, 110, 122, 0.32)';
    } else if (isPainted || (offset < 0 && isTarget)) {
      ctx.fillStyle = isBlack ? 'rgba(242, 201, 76, 0.28)' : 'rgba(62, 155, 255, 0.24)';
    } else if (isHeld) {
      ctx.fillStyle = 'rgba(220, 231, 250, 0.24)';
    } else {
      ctx.fillStyle = isBlack ? 'rgba(10, 14, 24, 0.94)' : 'rgba(16, 22, 36, 0.76)';
    }
    ctx.fill();

    let border = 'rgba(92, 102, 125, 0.45)';
    if (isAxis) border = PAL.gold;
    else if (isWrong) border = PAL.coralSoft;
    else if (isPainted) border = isBlack ? PAL.gold : PAL.sapphire;
    else if (isTarget && isRight) border = isBlack ? 'rgba(242, 201, 76, 0.75)' : 'rgba(62, 155, 255, 0.75)';
    else if (offset < 0 && isTarget) border = isBlack ? PAL.gold : PAL.sapphire;
    else if (isHeld) border = INK.chalk;

    strokeInk(ctx, border, isTarget || isAxis || isHeld ? 1.45 : 1.0, isPainted || isAxis ? 4 : 0);

    // Label key letter cleanly on D and target keys
    if (isAxis || isTarget) {
      ctx.font = '600 8.5px "IBM Plex Mono", monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = isAxis ? PAL.gold : isPainted || offset < 0 ? INK.chalk : INK.chalkSoft;
      ctx.fillText(noteNameForOffset(axisD, offset), kx, ky + 0.5);
    }
  }
  ctx.restore();
}
