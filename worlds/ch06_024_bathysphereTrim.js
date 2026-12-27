// worlds/ch06_024_bathysphereTrim.js — #024 BATHYSPHERE TRIM (Chapter 06 • Undocumented Twist!)
// Nocturne Instrument Cinema v2: 1930s Deep-Sea Bathysphere Cockpit Viewport descending past
// abyssal basalt vents, flanked by pneumatic cyan air-lift & amber iron-ballast sight-glass columns.
// ZERO floating dust/plankton dots!
// Undocumented Twist:
//   - BLACK keys vent buoyant compressed air (+1 UPWARD lift per Black key)
//   - WHITE keys flood heavy iron ballast (-1 DOWNWARD sink per White key)
//   - Depth 3 adds a Minimum Active Valve pressure lock: balance net trim to 0 WHILE holding >= 4 keys!

import {
  INK,
  seeded,
  SmoothSpring,
  paintStageBackdrop,
  drawLightPool,
  strokeInk,
  drawTechFrame,
  drawEquilibriumArc,
  drawStageCaption,
  drawStageDiamonds,
} from '../engine/lineArt.js';

const DEPTHS = [
  { oceanDrift: -3, minValves: 0, depthMeters: 1200 }, // Sinking -3 -> hold 3 BLACK keys (+3) = 0!
  { oceanDrift: 4, minValves: 0, depthMeters: 2450 },  // Rising +4  -> hold 4 WHITE keys (-4) = 0!
  { oceanDrift: -2, minValves: 4, depthMeters: 3800 }, // Sinking -2 AND >=4 valves -> 3 Black + 1 White!
];

export const bathysphereTrimWorld = {
  id: '024_bathysphere_trim',
  number: 24,
  chapter: 6,
  slotInChapter: 4,
  title: 'BATHYSPHERE TRIM',
  subtitle: 'Abyssal Buoyancy Cockpit',
  normalizationMode: 'TOPOLOGY_AGNOSTIC',
  pacing: 'untimed',

  create() {
    let foley = null;
    let stageIdx = 0;
    const reticleSpring = new SmoothSpring(0, 150, 18);
    const airSpring = new SmoothSpring(0, 180, 20);
    const ballastSpring = new SmoothSpring(0, 180, 20);
    let canyonScroll = 0;
    let holdSteady = 0;
    let clearHold = 0;
    let time = 0;

    return {
      init(env) {
        foley = env.foley;
        stageIdx = 0;
        reticleSpring.snap(0);
        airSpring.snap(0);
        ballastSpring.snap(0);
        canyonScroll = 0;
        holdSteady = 0;
        clearHold = 0;
        time = 0;
      },

      resetRoom() {
        foley.playResetSoft();
        reticleSpring.snap(0);
        holdSteady = 0;
      },

      onInput(evt) {
        if (clearHold > 0) return;
        if (evt.type === 'noteOn') {
          foley.playWaterBallast(evt.isBlack);
        }
      },

      update(dt, frame) {
        time += dt;
        airSpring.target = frame.blackCount;
        ballastSpring.target = frame.whiteCount;
        airSpring.update(dt);
        ballastSpring.update(dt);

        if (clearHold > 0) {
          clearHold += dt;
          if (clearHold >= 0.85) return { cleared: true };
          return null;
        }

        const st = DEPTHS[stageIdx];
        const netBuoyancy = st.oceanDrift + frame.signedTrim; // + rises, - sinks
        const valvesMet = frame.heldCount >= st.minValves;

        reticleSpring.target = Math.max(-120, Math.min(120, -netBuoyancy * 26));
        reticleSpring.update(dt);
        canyonScroll += netBuoyancy * dt * 36;

        if (netBuoyancy === 0 && valvesMet) {
          holdSteady += dt;
          if (holdSteady >= 0.65) {
            holdSteady = 0;
            foley.playFossilPickup();
            if (stageIdx + 1 < DEPTHS.length) {
              stageIdx++;
            } else {
              clearHold = 0.01;
              foley.playWorldStinger('brass');
            }
          }
        } else {
          holdSteady = Math.max(0, holdSteady - dt * 2.5);
        }
        return null;
      },

      render(ctx, w, h, frame) {
        const st = DEPTHS[stageIdx];
        const netBuoyancy = st.oceanDrift + frame.signedTrim;
        const valvesMet = frame.heldCount >= st.minValves;
        const isLocked = netBuoyancy === 0 && valvesMet;

        paintStageBackdrop(ctx, w, h, {
          spotY: h * 0.5,
          spotColor: isLocked ? 'rgba(28, 76, 72, 0.28)' : 'rgba(20, 42, 68, 0.26)',
        });

        const cx = w * 0.5;
        const cy = h * 0.49;
        const portR = Math.min(w, h) * 0.31;

        // Cockpit Bulkhead Structural Ribs
        ctx.beginPath();
        ctx.moveTo(40, cy);
        ctx.lineTo(cx - portR - 26, cy);
        ctx.moveTo(cx + portR + 26, cy);
        ctx.lineTo(w - 40, cy);
        strokeInk(ctx, INK.faint, 1.4, 0);

        // --- CENTRAL ABYSSAL PORTHOLE VIEWPORT ---
        ctx.save();
        ctx.beginPath();
        ctx.arc(cx, cy, portR, 0, Math.PI * 2);
        ctx.clip();

        const trenchGrad = ctx.createRadialGradient(cx, cy, 12, cx, cy, portR);
        trenchGrad.addColorStop(0, '#0C2135');
        trenchGrad.addColorStop(1, '#040811');
        ctx.fillStyle = trenchGrad;
        ctx.fillRect(cx - portR, cy - portR, portR * 2, portR * 2);

        // Scrolling Subsea Basalt Trench Walls (Left & Right Cliff Contours — ZERO floating dots!)
        const bandH = 64;
        for (let side of [-1, 1]) {
          ctx.beginPath();
          for (let y = cy - portR - bandH; y <= cy + portR + bandH; y += 16) {
            const worldY = y - canyonScroll;
            const jag =
              Math.sin(worldY * 0.035 + side * 2) * 22 +
              Math.cos(worldY * 0.08 + side) * 11;
            const px = cx + side * (portR * 0.68 - jag);
            if (y === cy - portR - bandH) ctx.moveTo(cx + side * portR, y);
            ctx.lineTo(px, y);
          }
          ctx.lineTo(cx + side * portR, cy + portR + bandH);
          ctx.closePath();
          ctx.fillStyle = 'rgba(5, 9, 16, 0.92)';
          ctx.fill();
          strokeInk(ctx, 'rgba(36, 230, 248, 0.25)', 1.3, 0);
        }

        // Target Thermal Strata Horizon Band inside Porthole
        ctx.save();
        ctx.setLineDash([7, 6]);
        ctx.beginPath();
        ctx.moveTo(cx - portR, cy);
        ctx.lineTo(cx + portR, cy);
        strokeInk(ctx, isLocked ? INK.emerald : 'rgba(255, 176, 56, 0.45)', 1.5, isLocked ? 8 : 0);
        ctx.restore();

        // Sweeping Sonar Range Ring
        const sweepA = time * 1.4;
        ctx.beginPath();
        ctx.moveTo(cx, cy);
        ctx.lineTo(cx + Math.cos(sweepA) * portR, cy + Math.sin(sweepA) * portR);
        strokeInk(ctx, 'rgba(36, 230, 248, 0.16)', 1.2, 0);

        // Gyroscopic Bathysphere Trim Reticle moving smoothly with buoyancy!
        const ry = cy + reticleSpring.value;
        const retCol = isLocked ? INK.emerald : netBuoyancy === 0 ? INK.cyan : INK.amber;
        drawLightPool(ctx, cx, ry, 42, isLocked ? '52, 232, 158' : '255, 176, 56', 0.22);

        ctx.beginPath();
        ctx.arc(cx, ry, 22, 0, Math.PI * 2);
        ctx.moveTo(cx - 42, ry);
        ctx.lineTo(cx - 12, ry);
        ctx.moveTo(cx + 12, ry);
        ctx.lineTo(cx + 42, ry);
        ctx.moveTo(cx, ry - 30);
        ctx.lineTo(cx, ry - 14);
        ctx.moveTo(cx, ry + 14);
        ctx.lineTo(cx, ry + 30);
        strokeInk(ctx, retCol, 2.0, 10);

        ctx.restore();

        // Heavy Double-Beveled Bronze Porthole Bezel & 12 Rivets
        ctx.beginPath();
        ctx.arc(cx, cy, portR, 0, Math.PI * 2);
        strokeInk(ctx, INK.amber, 2.2, 6);

        ctx.beginPath();
        ctx.arc(cx, cy, portR + 14, 0, Math.PI * 2);
        strokeInk(ctx, INK.slate, 1.5, 0);

        for (let r = 0; r < 12; r++) {
          const a = (r / 12) * Math.PI * 2;
          const rx = cx + Math.cos(a) * (portR + 7);
          const ry2 = cy + Math.sin(a) * (portR + 7);
          ctx.beginPath();
          ctx.arc(rx, ry2, 2.6, 0, Math.PI * 2);
          strokeInk(ctx, INK.chalkSoft, 1.2, 0);
        }

        // Precision Top & Bottom Equilibrium Protractor Arcs
        drawEquilibriumArc(ctx, cx, cy, portR + 22, false);
        drawEquilibriumArc(ctx, cx, cy, portR + 22, true);

        // Radial Hold-Lock Progress Arc
        if (holdSteady > 0) {
          ctx.beginPath();
          ctx.arc(
            cx,
            cy,
            portR + 18,
            -Math.PI * 0.5,
            -Math.PI * 0.5 + (holdSteady / 0.65) * Math.PI * 2
          );
          strokeInk(ctx, INK.emerald, 3.2, 12);
        }

        // --- LEFT SIGHT-GLASS: COMPRESSED AIR LIFT (+BLACK KEYS) ---
        const gaugeH = portR * 1.25;
        const leftX = Math.max(76, cx - portR - 118);
        drawSightColumn(
          ctx,
          leftX,
          cy - gaugeH * 0.5,
          32,
          gaugeH,
          airSpring.value,
          6,
          INK.cyan,
          '36, 230, 248',
          `Air lift +${frame.blackCount}`,
          '▲ Upward'
        );

        // --- RIGHT SIGHT-GLASS: IRON BALLAST (-WHITE KEYS) ---
        const rightX = Math.min(w - 108, cx + portR + 86);
        drawSightColumn(
          ctx,
          rightX,
          cy - gaugeH * 0.5,
          32,
          gaugeH,
          ballastSpring.value,
          6,
          INK.amber,
          '255, 176, 56',
          `Ballast -${frame.whiteCount}`,
          '▼ Sink'
        );

        // Top-Left Depth & Current Telemetry Plaque
        drawTechFrame(ctx, 38, 28, 246, 58, INK.dim);
        ctx.font = '600 12px "IBM Plex Mono", monospace';
        ctx.textAlign = 'left';
        ctx.fillStyle = INK.chalkSoft;
        ctx.fillText(`Depth: -${st.depthMeters}m`, 52, 50);
        ctx.fillStyle = netBuoyancy === 0 ? INK.emerald : INK.magenta;
        ctx.fillText(
          `Drift: ${st.oceanDrift > 0 ? '+' : ''}${st.oceanDrift}  ·  Net: ${
            netBuoyancy > 0 ? '+' : ''
          }${netBuoyancy}`,
          52,
          71
        );

        // Stage 3 Diegetic 4-Valve Pressure Manifold Lamps along Bottom Console!
        if (st.minValves > 0) {
          const lampY = h - 50;
          ctx.font = '600 11.5px "IBM Plex Mono", monospace';
          ctx.textAlign = 'center';
          ctx.fillStyle = valvesMet ? INK.emerald : INK.amber;
          ctx.fillText(
            `Pressure lock: hold at least ${st.minValves} keys at zero trim`,
            cx,
            lampY - 16
          );

          for (let v = 0; v < st.minValves; v++) {
            const lx = cx - ((st.minValves - 1) * 28) * 0.5 + v * 28;
            const lit = frame.heldCount > v;
            ctx.beginPath();
            ctx.arc(lx, lampY + 2, 7, 0, Math.PI * 2);
            if (lit) {
              ctx.fillStyle = valvesMet ? INK.emeraldWash : INK.amberWash;
              ctx.fill();
            }
            strokeInk(ctx, lit ? (valvesMet ? INK.emerald : INK.amber) : INK.slate, 1.6, lit ? 8 : 0);
          }
        }

        drawStageDiamonds(ctx, w - 44, 42, DEPTHS.length, stageIdx, INK.cyan);

        let captionText = '';
        if (isLocked) {
          captionText = 'Trim balanced. Hold steady to lock depth.';
        } else if (stageIdx === 0) {
          captionText = 'Sinking! Hold raised black keys to lift upward (+1 each) and center the reticle.';
        } else if (stageIdx === 1) {
          captionText = 'Rising! Hold white keys to sink downward (-1 each) and center the reticle.';
        } else {
          captionText =
            'Combine black lift keys and white sink keys to hold zero trim with at least four valves.';
        }

        drawStageCaption(ctx, w, h, captionText, {
          color: isLocked ? INK.emerald : INK.chalkSoft,
          accent: isLocked ? 'rgba(52, 232, 158, 0.45)' : null,
          yOffset: 16,
        });
      },

      getPianoSpec() {
        const arrows = {};
        for (let n = 48; n <= 72; n++) {
          const pc = ((n % 12) + 12) % 12;
          const blk = pc === 1 || pc === 3 || pc === 6 || pc === 8 || pc === 10;
          arrows[n] = blk ? '↑' : '↓';
        }
        return {
          range: [48, 72],
          showCount: true,
          arrows,
          leftNote: 'BLACK: UP  WHITE: DN',
        };
      },

      destroy() {},
    };
  },
};

function drawSightColumn(ctx, x, y, w, h, val, maxVal, color, rgbCsv, labelTop, labelSub) {
  drawTechFrame(ctx, x, y, w, h, INK.slate, 'rgba(8, 12, 20, 0.9)', 0);

  const fillFrac = Math.min(1, Math.max(0, val / maxVal));
  const fillH = (h - 8) * fillFrac;
  if (fillH > 1) {
    const fy = y + h - 4 - fillH;
    drawLightPool(ctx, x + w * 0.5, fy, 28, rgbCsv, 0.25);
    ctx.fillStyle = `rgba(${rgbCsv}, 0.24)`;
    ctx.fillRect(x + 4, fy, w - 8, fillH);
    ctx.beginPath();
    ctx.moveTo(x + 4, fy);
    ctx.lineTo(x + w - 4, fy);
    strokeInk(ctx, color, 2.0, 8);
  }

  // Graduation ticks
  ctx.beginPath();
  for (let i = 1; i < maxVal; i++) {
    const ty = y + h - (i / maxVal) * h;
    ctx.moveTo(x, ty);
    ctx.lineTo(x + 7, ty);
    ctx.moveTo(x + w - 7, ty);
    ctx.lineTo(x + w, ty);
  }
  strokeInk(ctx, INK.dim, 1.1, 0);

  ctx.font = '600 11px "IBM Plex Mono", monospace';
  ctx.textAlign = 'center';
  ctx.fillStyle = color;
  ctx.fillText(labelTop, x + w * 0.5, y - 18);
  ctx.fillStyle = INK.slate;
  ctx.fillText(labelSub, x + w * 0.5, y - 5);
}
