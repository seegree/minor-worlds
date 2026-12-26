// worlds/ch06_021_apothecaryBalance.js — #021 VOLATILE SCALE (Chapter 06 • Onboarding Micro-Story)
// Nocturne Instrument Cinema v2: Zero hatch stripes. Smooth meniscus-curved glowing amber fluid
// inside blown laboratory glass, radial spotlight cellar vault, and precision equilibrium chevrons.

import {
  INK,
  paintStageBackdrop,
  drawLightPool,
  fillLuminousShape,
  strokeInk,
  drawEquilibriumArc,
  drawStageCaption,
  drawStageDiamonds,
} from '../engine/lineArt.js';

const DOSES = [
  {
    caption: 'Hold keys to add 10g weights to the right pan until the beam levels.',
    leftGrams: 30,
    rightTare: 0,
  },
  {
    caption: 'Count the brass weight already sitting on the pan, then match the flask.',
    leftGrams: 70,
    rightTare: 20,
  },
  {
    caption: '',
    leftGrams: 90,
    rightTare: 30,
  },
];

export const apothecaryBalanceWorld = {
  id: '021_apothecary_balance',
  number: 21,
  chapter: 6,
  slotInChapter: 1,
  title: 'VOLATILE SCALE',
  subtitle: 'Cellar Torsion Assay',
  normalizationMode: 'TOPOLOGY_AGNOSTIC',
  pacing: 'untimed',

  create() {
    let foley = null;
    let doseIdx = 0;
    let beamAngle = -0.28;
    let beamVel = 0;
    let sloshPhase = 0;
    let sloshAmp = 0.25;
    let lockTimer = 0;
    let clearHold = 0;
    let prevHeld = 0;
    let time = 0;

    function loadDose(idx) {
      doseIdx = idx;
      lockTimer = 0;
      beamVel = 0;
      sloshAmp = 0.3;
    }

    return {
      init(env) {
        foley = env.foley;
        clearHold = 0;
        prevHeld = 0;
        time = 0;
        loadDose(0);
      },

      resetRoom() {
        foley.playResetSoft();
        loadDose(doseIdx);
      },

      onInput(evt, frame) {
        if (clearHold > 0) return;
        if (evt.type === 'noteOn' && frame.heldCount !== prevHeld) {
          foley.playWeightClink(frame.heldCount);
          sloshAmp = Math.min(1, sloshAmp + 0.28);
        }
        prevHeld = frame.heldCount;
      },

      update(dt, frame) {
        time += dt;
        sloshPhase += dt * 7.5;
        sloshAmp = Math.max(0.05, sloshAmp * Math.exp(-2.2 * dt));

        if (clearHold > 0) {
          clearHold += dt;
          if (clearHold >= 0.85) return { cleared: true };
          return null;
        }

        const d = DOSES[doseIdx];
        const rightGrams = d.rightTare + frame.heldCount * 10;
        const diffSteps = (rightGrams - d.leftGrams) / 10;

        const targetAngle = Math.max(-0.38, Math.min(0.38, diffSteps * 0.095));
        const torque = (targetAngle - beamAngle) * 46;
        beamVel = (beamVel + torque * dt) * Math.exp(-6.2 * dt);
        beamAngle += beamVel * dt;

        if (diffSteps === 0) {
          lockTimer += dt;
          if (lockTimer >= 0.6) {
            lockTimer = 0;
            foley.playFossilPickup();
            if (doseIdx + 1 < DOSES.length) loadDose(doseIdx + 1);
            else {
              clearHold = 0.01;
              foley.playWorldStinger('brass');
            }
          }
        } else {
          lockTimer = Math.max(0, lockTimer - dt * 2.4);
        }
        return null;
      },

      render(ctx, w, h, frame) {
        const d = DOSES[doseIdx];
        const rightGrams = d.rightTare + frame.heldCount * 10;
        const balanced = rightGrams === d.leftGrams;
        const dangerTilt = Math.abs(rightGrams - d.leftGrams) >= 40;

        paintStageBackdrop(ctx, w, h, {
          spotY: h * 0.46,
          spotColor: balanced ? 'rgba(36, 230, 248, 0.16)' : 'rgba(62, 34, 68, 0.24)',
        });

        const cx = w * 0.5;
        const cy = h * 0.5;

        // Subterranean Vaulted Cellar Arch
        ctx.beginPath();
        ctx.arc(cx, h * 0.64, Math.min(w, h) * 0.56, Math.PI, 0);
        strokeInk(ctx, INK.dim, 1.4, 0);

        const arcR = Math.min(205, h * 0.34);
        drawEquilibriumArc(ctx, cx, cy, arcR, false);
        drawEquilibriumArc(ctx, cx, cy, arcR, true);

        if (lockTimer > 0) {
          ctx.beginPath();
          ctx.arc(
            cx,
            cy,
            arcR - 8,
            -Math.PI * 0.5,
            -Math.PI * 0.5 + (lockTimer / 0.6) * Math.PI * 2
          );
          strokeInk(ctx, INK.cyan, 2.4, 12);
        }

        const baseY = cy + arcR - 36;
        const pivotY = cy - 42;

        ctx.beginPath();
        ctx.rect(cx - 4, pivotY + 10, 8, baseY - pivotY - 24);
        ctx.moveTo(cx - 26, baseY);
        ctx.lineTo(cx - 14, baseY - 14);
        ctx.lineTo(cx + 14, baseY - 14);
        ctx.lineTo(cx + 26, baseY);
        ctx.moveTo(cx - 44, baseY);
        ctx.lineTo(cx + 44, baseY);
        strokeInk(ctx, INK.chalk, 1.7, 0);

        const armLen = Math.min(200, w * 0.23);
        ctx.save();
        ctx.translate(cx, pivotY);
        ctx.rotate(beamAngle);

        ctx.beginPath();
        ctx.roundRect(-armLen - 4, -4, armLen * 2 + 8, 8, 4);
        ctx.fillStyle = INK.void;
        ctx.fill();
        strokeInk(ctx, balanced ? INK.cyan : INK.chalk, 1.9, balanced ? 8 : 0);

        ctx.beginPath();
        ctx.moveTo(0, -12);
        ctx.lineTo(0, -(pivotY - (cy - arcR) - 18));
        strokeInk(ctx, balanced ? INK.magenta : INK.chalk, 1.8, balanced ? 12 : 0);

        ctx.beginPath();
        ctx.arc(0, 0, 12, 0, Math.PI * 2);
        ctx.fillStyle = INK.void;
        ctx.fill();
        strokeInk(ctx, INK.chalk, 1.9, 0);
        ctx.beginPath();
        ctx.arc(0, 0, 3.5, 0, Math.PI * 2);
        ctx.fillStyle = balanced ? INK.magenta : INK.chalk;
        ctx.fill();
        ctx.restore();

        const lx = cx - Math.cos(beamAngle) * armLen;
        const ly = pivotY - Math.sin(beamAngle) * armLen;
        const rx = cx + Math.cos(beamAngle) * armLen;
        const ry = pivotY + Math.sin(beamAngle) * armLen;

        drawSmoothAmpoulePan(
          ctx,
          lx,
          ly,
          d.leftGrams,
          beamAngle + Math.sin(sloshPhase) * sloshAmp * 0.25,
          dangerTilt,
          time
        );
        drawCounterweightPan(ctx, rx, ry, d.rightTare, frame.heldCount);

        // Apothecary Cellar Stone Bench & Stoppered Glass Reagent Bottles on Flanks
        const benchY = Math.min(h - 38, cy + arcR + 18);
        ctx.beginPath();
        ctx.moveTo(w * 0.08, benchY);
        ctx.lineTo(w * 0.92, benchY);
        for (const side of [-1, 1]) {
          const bx = cx + side * Math.min(w * 0.36, arcR * 1.36);
          ctx.rect(bx - 10, benchY - 26, 20, 26);
          ctx.rect(bx - 4, benchY - 34, 8, 8);
          ctx.moveTo(bx - 7, benchY - 34);
          ctx.lineTo(bx + 7, benchY - 34);
        }
        strokeInk(ctx, 'rgba(92, 102, 125, 0.32)', 1.2, 0);

        drawStageDiamonds(ctx, w - 58, 34, DOSES.length, doseIdx, INK.magenta);

        const captionText = balanced ? 'Beam level. Hold steady to lock the scale.' : d.caption;
        drawStageCaption(ctx, w, h, captionText, {
          color: balanced ? INK.cyan : INK.chalkSoft,
          accent: balanced ? 'rgba(36, 230, 248, 0.45)' : null,
          yOffset: 16,
        });
      },

      getPianoSpec() {
        return {
          range: [48, 72],
          showCount: true,
          leftNote: '1 KEY = 1g (OR LATCH)',
        };
      },

      destroy() {},
    };
  },
};

function drawSmoothAmpoulePan(ctx, ax, ay, grams, fluidTilt, danger, time) {
  const panY = ay + 108;

  ctx.beginPath();
  ctx.moveTo(ax, ay + 4);
  ctx.lineTo(ax - 54, panY);
  ctx.moveTo(ax, ay + 4);
  ctx.lineTo(ax + 54, panY);
  ctx.moveTo(ax - 58, panY);
  ctx.lineTo(ax + 58, panY);
  ctx.quadraticCurveTo(ax, panY + 20, ax - 58, panY);
  strokeInk(ctx, INK.chalk, 1.6, 0);

  // Round-Bottom Blown Laboratory Flask + Smooth Glowing Fluid Meniscus (ZERO hatch stripes!)
  const fw = 52;
  const fh = 54;
  const fy = panY - fh;
  const tiltDy = Math.sin(fluidTilt) * 11;

  drawLightPool(ctx, ax, panY - 22, 46, danger ? '255, 51, 133' : '255, 176, 56', 0.24);

  // Smooth glowing liquid volume inside flask
  ctx.beginPath();
  ctx.moveTo(ax - fw * 0.44, panY - 26 - tiltDy);
  ctx.quadraticCurveTo(ax, panY - 22, ax + fw * 0.44, panY - 26 + tiltDy);
  ctx.lineTo(ax + fw * 0.48, panY - 2);
  ctx.lineTo(ax - fw * 0.48, panY - 2);
  ctx.closePath();
  fillLuminousShape(ctx, {
    cx: ax,
    cy: panY - 14,
    radius: 32,
    strokeColor: danger ? INK.magenta : INK.amber,
    innerRgb: danger ? '255, 51, 133' : '255, 176, 56',
    coreAlpha: 0.36,
    edgeAlpha: 0.12,
    lineWidth: 1.4,
    glow: danger ? 12 : 7,
  });

  // Outer Laboratory Flask Glass Contour + Specular Rim Highlight
  ctx.beginPath();
  ctx.moveTo(ax - fw * 0.5, panY);
  ctx.lineTo(ax - fw * 0.38, fy + 12);
  ctx.lineTo(ax - 8, fy + 12);
  ctx.lineTo(ax - 8, fy + 2);
  ctx.lineTo(ax + 8, fy + 2);
  ctx.lineTo(ax + 8, fy + 12);
  ctx.lineTo(ax + fw * 0.38, fy + 12);
  ctx.lineTo(ax + fw * 0.5, panY);
  ctx.closePath();
  strokeInk(ctx, INK.chalk, 1.7, 0);

  ctx.font = '600 15px "Space Grotesk", sans-serif';
  ctx.fillStyle = INK.chalk;
  ctx.textAlign = 'center';
  ctx.fillText(`${grams}g`, ax, panY - 9);

  if (danger && Math.sin(time * 24) > 0) {
    ctx.beginPath();
    ctx.moveTo(ax - 18, panY + 18);
    ctx.lineTo(ax - 6, panY + 26);
    ctx.lineTo(ax + 4, panY + 19);
    ctx.lineTo(ax + 16, panY + 28);
    strokeInk(ctx, INK.magenta, 1.5, 8);
  }
}

function drawCounterweightPan(ctx, ax, ay, tareGrams, heldKeys) {
  const panY = ay + 108;

  ctx.beginPath();
  ctx.moveTo(ax, ay + 4);
  ctx.lineTo(ax - 54, panY);
  ctx.moveTo(ax, ay + 4);
  ctx.lineTo(ax + 54, panY);
  ctx.moveTo(ax - 58, panY);
  ctx.lineTo(ax + 58, panY);
  ctx.quadraticCurveTo(ax, panY + 20, ax - 58, panY);
  strokeInk(ctx, INK.chalk, 1.6, 0);

  const offset = tareGrams > 0 && heldKeys > 0 ? -24 : 0;
  if (tareGrams > 0) {
    const wx = ax + offset;
    const wh = 34;
    ctx.beginPath();
    ctx.moveTo(wx - 20, panY);
    ctx.lineTo(wx - 17, panY - wh);
    ctx.lineTo(wx + 17, panY - wh);
    ctx.lineTo(wx + 20, panY);
    ctx.rect(wx - 7, panY - wh - 6, 14, 6);
    strokeInk(ctx, INK.chalk, 1.6, 0);

    ctx.font = '600 13px "Space Grotesk", sans-serif';
    ctx.fillStyle = INK.chalk;
    ctx.textAlign = 'center';
    ctx.fillText(`${tareGrams}g`, wx, panY - 12);
  }

  if (heldKeys > 0) {
    const cx = ax + (tareGrams > 0 ? 22 : 0);
    drawLightPool(ctx, cx, panY - heldKeys * 6, 36, '36, 230, 248', 0.2);
    for (let i = 0; i < heldKeys; i++) {
      const sy = panY - 10 - i * 11;
      ctx.beginPath();
      ctx.roundRect(cx - 20, sy, 40, 9, 2);
      ctx.fillStyle = INK.cyanWash;
      ctx.fill();
      strokeInk(ctx, INK.cyan, 1.5, 7);
    }

    ctx.font = '600 14px "IBM Plex Mono", monospace';
    ctx.fillStyle = INK.cyan;
    ctx.textAlign = 'center';
    ctx.fillText(`+${heldKeys * 10}g`, cx, panY + 34);
  }
}
