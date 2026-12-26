// worlds/ch10_037_lamplightersWalk.js · #037 LAMPLIGHTER'S WALK (Chapter 10 · Slot 1)
// Nocturne Instrument Cinema v2: Foggy Victorian Cobblestone Promenade & Cast-Iron Gaslamps.
// Palette: Gaslamp Gold (#FFCA52) · Cobble Slate (#7C92B2) · Fog Teal (#48D6C8) on #05070C.
// Mechanics (LOCAL_RELATIVE · Sneaky Scale Steps):
//   - First note anchors the lamplighter at Lamp 0 with no wrong-note penalty.
//   - Subsequent notes read delta = evt.note - prevNote:
//       UP step (+1 or +2 semitones) climbs & ignites the next rising lamp.
//       DOWN step (-1 or -2 semitones) descends & ignites the next falling lamp.
//   - Stage 0 is per-lamp forgiving; Stages 1 & 2 require an unbroken contour run.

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
  gold: '#FFCA52',
  goldRgb: '255, 202, 82',
  flameCore: '#FFF4CE',
  slate: '#7C92B2',
  slateRgb: '124, 146, 178',
  teal: '#48D6C8',
  tealRgb: '72, 214, 200',
  ironDark: '#131A27',
  ironMid: '#243045',
  stoneDeep: '#0B101A',
  stoneMid: '#151E2E',
  stoneRim: '#32415C',
  sputter: '#FF6B5A',
  sputterRgb: '255, 107, 90',
};

const TERRACES = [
  {
    name: 'Rising Promenade',
    elevations: [0, 1, 2, 3, 4],
    steps: ['UP', 'UP', 'UP', 'UP'],
    forgiving: true,
    caption: 'Tap any key to light lamp 1, then press the next lit neighbor key to climb.',
  },
  {
    name: 'Bridge Crest',
    elevations: [0, 1, 2, 3, 2, 1, 0],
    steps: ['UP', 'UP', 'UP', 'DOWN', 'DOWN', 'DOWN'],
    forgiving: false,
    caption: 'Climb 3 neighbor steps up the crest, then step 3 back down in one run.',
  },
  {
    name: 'Harbor Bridge Dip',
    elevations: [0, 1, 2, 1, 2, 3, 2, 1, 0],
    steps: ['UP', 'UP', 'DOWN', 'UP', 'UP', 'DOWN', 'DOWN', 'DOWN'],
    forgiving: false,
    caption: 'Follow the dipping bridge silhouette: step right to climb, left to descend.',
  },
];

function traceRoundedArchPath(ctx, cx, bottomY, archW, archH) {
  const hw = archW * 0.5;
  const r = hw;
  const springY = bottomY - Math.max(8, archH - r);
  ctx.beginPath();
  ctx.moveTo(cx - hw, bottomY);
  ctx.lineTo(cx - hw, springY);
  ctx.arc(cx, springY, r, Math.PI, 0, false);
  ctx.lineTo(cx + hw, bottomY);
  ctx.closePath();
}

export const lamplightersWalkWorld = {
  id: '037_lamplighters_walk',
  number: 37,
  chapter: 10,
  slotInChapter: 1,
  title: "LAMPLIGHTER'S WALK",
  subtitle: 'Foggy Cobblestone Terrace',
  normalizationMode: 'LOCAL_RELATIVE',
  pacing: 'untimed',

  create() {
    let foley = null;
    let stageIdx = 0;
    let lampIdx = -1; // -1 = waiting for first anchor note
    let prevNote = null;
    let litFlags = [];
    let lampSprings = [];

    let advanceTimer = 0;
    let clearHold = 0;
    let sputterTimer = 0;
    let sputterText = '';
    let sparkTimer = 0;
    let facing = 1;
    let time = 0;

    // Springs for expressive walker & wand animation
    const walkerIdxSpring = new SmoothSpring(0, 165, 19);
    const walkerElevSpring = new SmoothSpring(0, 175, 19);
    const hopSpring = new SmoothSpring(0, 260, 16);
    const armLiftSpring = new SmoothSpring(0.15, 220, 18);
    const coatSwingSpring = new SmoothSpring(0, 140, 14);
    const lanternSwaySpring = new SmoothSpring(0, 130, 10);

    function resetTerraceRun(keepAnchor = false) {
      const t = TERRACES[stageIdx];
      if (!keepAnchor) {
        lampIdx = -1;
        prevNote = null;
        litFlags = t.elevations.map(() => false);
        lampSprings = t.elevations.map(() => new SmoothSpring(0, 140, 16));
        walkerIdxSpring.target = 0;
        walkerElevSpring.target = t.elevations[0];
        armLiftSpring.target = 0.15;
      }
    }

    function loadStage(idx) {
      stageIdx = idx;
      const t = TERRACES[idx];
      lampIdx = -1;
      prevNote = null;
      litFlags = t.elevations.map(() => false);
      lampSprings = t.elevations.map(() => new SmoothSpring(0, 140, 16));
      advanceTimer = 0;
      sputterTimer = 0;
      sputterText = '';
      sparkTimer = 0;
      facing = 1;
      walkerIdxSpring.snap(0);
      walkerElevSpring.snap(t.elevations[0]);
      hopSpring.snap(0);
      armLiftSpring.snap(0.15);
      coatSwingSpring.snap(0);
      lanternSwaySpring.snap(0);
    }

    function igniteLamp(idx, note) {
      const t = TERRACES[stageIdx];
      lampIdx = idx;
      prevNote = note;
      litFlags[idx] = true;
      lampSprings[idx].target = 1;
      lampSprings[idx].kick(2.6);

      walkerIdxSpring.target = idx;
      walkerElevSpring.target = t.elevations[idx];
      hopSpring.kick(-7.5);
      armLiftSpring.snap(1.0);
      armLiftSpring.target = 0.25;
      coatSwingSpring.kick(4.2);
      lanternSwaySpring.kick(3.4);
      sparkTimer = 0.36;
      sputterTimer = 0;
      sputterText = '';

      foley?.playBellChime(note);

      if (lampIdx === t.elevations.length - 1) {
        foley?.playFossilPickup();
        if (stageIdx + 1 < TERRACES.length) {
          advanceTimer = 0.65;
        } else {
          foley?.playWorldStinger('tabletop');
          clearHold = 0.01;
        }
      }
    }

    function triggerSputter(msg, wipeRun) {
      sputterTimer = 0.55;
      sputterText = msg;
      sparkTimer = 0;
      armLiftSpring.kick(-3.2);
      coatSwingSpring.kick(-3.6);
      foley?.playResetSoft();
      if (wipeRun) {
        resetTerraceRun(false);
      }
    }

    return {
      init(env) {
        foley = env?.foley || null;
        clearHold = 0;
        time = 0;
        loadStage(0);
      },

      resetRoom() {
        foley?.playResetSoft();
        loadStage(stageIdx);
      },

      onInput(evt) {
        if (!evt || evt.type !== 'noteOn') return;
        if (clearHold > 0 || advanceTimer > 0) return;

        const t = TERRACES[stageIdx];
        const note = evt.note;

        // First note anchors at Lamp 0 with zero penalty
        if (lampIdx < 0) {
          igniteLamp(0, note);
          return;
        }

        if (lampIdx >= t.elevations.length - 1) return;

        const delta = note - prevNote;
        // Ignore accidental bounce of identical key gently
        if (delta === 0) {
          armLiftSpring.kick(1.2);
          return;
        }

        const expectedDir = t.steps[lampIdx]; // 'UP' or 'DOWN'
        const isValidUp = expectedDir === 'UP' && (delta === 1 || delta === 2);
        const isValidDown = expectedDir === 'DOWN' && (delta === -1 || delta === -2);

        if (isValidUp || isValidDown) {
          igniteLamp(lampIdx + 1, note);
          return;
        }

        // Wrong step or leap > 2
        const tooFar = Math.abs(delta) > 2;
        const hint = expectedDir === 'UP'
          ? (tooFar ? 'Step only +1 or +2 up' : 'Step up (+1 or +2), not down')
          : (tooFar ? 'Step only -1 or -2 down' : 'Step down (-1 or -2), not up');

        if (t.forgiving) {
          // On Terrace 0, never wipe lit lamps; if still on lamp 0 and too high on keyboard, re-anchor note cleanly
          if (lampIdx === 0 && delta < 0) {
            prevNote = note;
          }
          triggerSputter(hint, false);
        } else {
          triggerSputter(hint, true);
        }
      },

      update(dt) {
        const step = Math.min(dt, 0.05);
        time += step;

        walkerIdxSpring.update(step);
        walkerElevSpring.update(step);
        hopSpring.update(step);
        armLiftSpring.update(step);
        coatSwingSpring.update(step);
        lanternSwaySpring.update(step);
        for (let i = 0; i < lampSprings.length; i++) {
          lampSprings[i].update(step);
        }

        if (sputterTimer > 0) sputterTimer = Math.max(0, sputterTimer - step);
        if (sparkTimer > 0) sparkTimer = Math.max(0, sparkTimer - step);

        if (clearHold > 0) {
          clearHold += step;
          if (clearHold >= 1.38) return { cleared: true };
          return null;
        }

        if (advanceTimer > 0) {
          advanceTimer -= step;
          if (advanceTimer <= 0) {
            loadStage(stageIdx + 1);
          }
        }

        return null;
      },

      render(ctx, w, h) {
        const t = TERRACES[stageIdx];
        const count = t.elevations.length;
        const litCount = litFlags.filter(Boolean).length;

        paintStageBackdrop(ctx, w, h, {
          spotX: w * 0.5,
          spotY: h * 0.36,
          spotR: Math.max(w, h) * 0.65,
          spotColor: 'rgba(72, 214, 200, 0.14)',
        });

        ctx.save();

        // 1. Distant Crescent Moon & Foggy Victorian Skyline
        const moonX = w * 0.16;
        const moonY = h * 0.19;
        const moonR = Math.min(w, h) * 0.042;
        drawLightPool(ctx, moonX, moonY, moonR * 4.4, PAL.tealRgb, 0.16);
        ctx.save();
        ctx.beginPath();
        ctx.arc(moonX, moonY, moonR, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(218, 245, 242, 0.85)';
        ctx.fill();
        ctx.beginPath();
        ctx.arc(moonX + moonR * 0.38, moonY - moonR * 0.18, moonR * 0.86, 0, Math.PI * 2);
        ctx.fillStyle = INK.void;
        ctx.fill();
        ctx.restore();

        // Distant foggy spires & gabled roofs
        const horizonY = h * 0.66;
        ctx.save();
        ctx.beginPath();
        ctx.moveTo(0, horizonY);
        const spireCount = 11;
        for (let i = 0; i <= spireCount; i++) {
          const sx = (i / spireCount) * w;
          const roofH = 26 + seeded(stageIdx * 40 + i * 7) * 64;
          const midX = sx + w / (spireCount * 2);
          ctx.lineTo(sx, horizonY - roofH * 0.72);
          if (i % 3 === 1) {
            ctx.lineTo(midX - 6, horizonY - roofH);
            ctx.lineTo(midX, horizonY - roofH - 22);
            ctx.lineTo(midX + 6, horizonY - roofH);
          } else {
            ctx.lineTo(midX, horizonY - roofH * 0.88);
          }
        }
        ctx.lineTo(w, horizonY);
        ctx.closePath();
        ctx.fillStyle = 'rgba(13, 19, 31, 0.82)';
        ctx.fill();
        strokeInk(ctx, 'rgba(124, 146, 178, 0.18)', 1.0, 0);
        ctx.restore();

        // Rolling teal fog ribbons behind the bridge
        for (let r = 0; r < 3; r++) {
          const fy = h * (0.46 + r * 0.11);
          const drift = Math.sin(time * (0.35 + r * 0.12) + r * 1.9) * 28;
          ctx.save();
          ctx.beginPath();
          ctx.moveTo(-40, fy);
          for (let s = 0; s <= 6; s++) {
            const px = (s / 6) * (w + 80) - 40;
            const py = fy + Math.sin(s * 1.15 + time * 0.55 + r) * (12 + r * 4);
            ctx.quadraticCurveTo(px - 30 + drift * 0.3, py - 10, px, py);
          }
          ctx.lineTo(w + 40, h);
          ctx.lineTo(-40, h);
          ctx.closePath();
          const fg = ctx.createLinearGradient(0, fy - 18, 0, fy + 90);
          fg.addColorStop(0, `rgba(${PAL.tealRgb}, ${0.045 - r * 0.01})`);
          fg.addColorStop(1, 'rgba(5, 7, 12, 0)');
          ctx.fillStyle = fg;
          ctx.fill();
          ctx.restore();
        }

        // 2. Terrace Layout Coordinates
        const marginX = Math.max(66, w * 0.105);
        const spanW = Math.max(260, w - marginX * 2);
        const stepSpacing = spanW / Math.max(1, count - 1);
        const baseStepY = h * 0.72;
        const elevStepPx = Math.min(34, h * 0.068);
        const postH = Math.min(112, Math.max(72, h * 0.185));

        const lampX = (idx) => marginX + idx * stepSpacing;
        const terraceTopY = (elev) => baseStepY - elev * elevStepPx;

        // 3. Arched Stone Bridge & Terraced Cobblestone Promenade
        ctx.save();
        ctx.beginPath();
        const leftEdge = lampX(0) - stepSpacing * 0.56;
        const rightEdge = lampX(count - 1) + stepSpacing * 0.56;
        ctx.moveTo(leftEdge, h);
        ctx.lineTo(leftEdge, terraceTopY(t.elevations[0]));
        for (let i = 0; i < count; i++) {
          const xL = i === 0 ? leftEdge : (lampX(i - 1) + lampX(i)) * 0.5;
          const xR = i === count - 1 ? rightEdge : (lampX(i) + lampX(i + 1)) * 0.5;
          const yTop = terraceTopY(t.elevations[i]);
          ctx.lineTo(xL, yTop);
          ctx.lineTo(xR, yTop);
        }
        ctx.lineTo(rightEdge, h);
        ctx.closePath();
        const stoneGrad = ctx.createLinearGradient(0, terraceTopY(4), 0, h);
        stoneGrad.addColorStop(0, PAL.stoneMid);
        stoneGrad.addColorStop(0.55, PAL.stoneDeep);
        stoneGrad.addColorStop(1, INK.void);
        ctx.fillStyle = stoneGrad;
        ctx.fill();
        strokeInk(ctx, PAL.slate, 1.5, 0);
        ctx.restore();

        // Bridge stone arches carved into the substructure
        const archCount = Math.max(2, Math.floor((count - 1) / 2));
        for (let a = 0; a < archCount; a++) {
          const frac = (a + 0.5) / archCount;
          const ax = lerp(leftEdge + 36, rightEdge - 36, frac);
          const archW = Math.min(110, (rightEdge - leftEdge) / (archCount * 1.45));
          const archH = Math.min(92, h * 0.16);
          const archBottom = h - 38;
          traceRoundedArchPath(ctx, ax, archBottom, archW, archH);
          ctx.fillStyle = 'rgba(5, 7, 12, 0.85)';
          ctx.fill();
          strokeInk(ctx, 'rgba(124, 146, 178, 0.32)', 1.3, 0);

          // Inner recessed voussoir rim
          traceRoundedArchPath(ctx, ax, archBottom, archW * 0.82, archH * 0.85);
          strokeInk(ctx, 'rgba(72, 214, 200, 0.14)', 1.0, 0);
        }

        // Cobblestone courses & parapet coping per terrace step
        for (let i = 0; i < count; i++) {
          const xL = i === 0 ? leftEdge : (lampX(i - 1) + lampX(i)) * 0.5;
          const xR = i === count - 1 ? rightEdge : (lampX(i) + lampX(i + 1)) * 0.5;
          const yTop = terraceTopY(t.elevations[i]);
          const segW = xR - xL;
          const isLit = litFlags[i];

          // Coping lip
          ctx.beginPath();
          ctx.roundRect(xL + 2, yTop, segW - 4, 8, 4);
          ctx.fillStyle = isLit ? 'rgba(255, 202, 82, 0.18)' : 'rgba(50, 65, 92, 0.48)';
          ctx.fill();
          strokeInk(ctx, isLit ? PAL.gold : PAL.slate, isLit ? 1.5 : 1.1, isLit ? 6 : 0);

          // Organic rounded cobblestones under the coping
          const cobbles = Math.max(3, Math.floor(segW / 24));
          for (let c = 0; c < cobbles; c++) {
            const cx = lerp(xL + 12, xR - 12, (c + 0.5) / cobbles);
            const cy = yTop + 16 + (c % 2) * 7;
            ctx.beginPath();
            ctx.ellipse(cx, cy, 8 + seeded(i * 17 + c) * 3, 4.2, 0, 0, Math.PI * 2);
            ctx.fillStyle = 'rgba(28, 38, 56, 0.7)';
            ctx.fill();
            strokeInk(ctx, 'rgba(124, 146, 178, 0.25)', 0.9, 0);
          }
        }

        // 4. Musical Contour Chevrons between consecutive lamps (UP / DOWN visual cue)
        for (let i = 0; i < t.steps.length; i++) {
          const dir = t.steps[i];
          const x0 = lampX(i);
          const x1 = lampX(i + 1);
          const y0 = terraceTopY(t.elevations[i]) - postH * 0.65;
          const y1 = terraceTopY(t.elevations[i + 1]) - postH * 0.65;
          const mx = (x0 + x1) * 0.5;
          const my = (y0 + y1) * 0.5 - 10;

          const isCurrentCue = lampIdx === i && advanceTimer <= 0 && clearHold <= 0;
          const isDone = litFlags[i + 1];
          const arcColor = isDone
            ? `rgba(${PAL.goldRgb}, 0.52)`
            : isCurrentCue
            ? PAL.teal
            : 'rgba(124, 146, 178, 0.28)';

          ctx.save();
          ctx.beginPath();
          ctx.moveTo(lerp(x0, x1, 0.24), lerp(y0, y1, 0.24) - 6);
          ctx.quadraticCurveTo(mx, my - 10, lerp(x0, x1, 0.76), lerp(y0, y1, 0.76) - 6);
          if (isCurrentCue) ctx.setLineDash([4, 4]);
          strokeInk(ctx, arcColor, isCurrentCue ? 1.8 : 1.1, isCurrentCue ? 8 : 0);
          ctx.restore();

          // Small directional arrowhead + '+1/+2' or '-1/-2' label on active step
          if (isCurrentCue) {
            const ax = lerp(x0, x1, 0.74);
            const ay = lerp(y0, y1, 0.74) - 6;
            const ang = Math.atan2(y1 - y0, x1 - x0);
            ctx.save();
            ctx.translate(ax, ay);
            ctx.rotate(ang);
            ctx.beginPath();
            ctx.moveTo(4, 0);
            ctx.lineTo(-4, -3.8);
            ctx.lineTo(-4, 3.8);
            ctx.closePath();
            ctx.fillStyle = PAL.teal;
            ctx.fill();
            ctx.restore();

            ctx.save();
            ctx.font = '600 10px "IBM Plex Mono", monospace';
            ctx.fillStyle = PAL.teal;
            ctx.textAlign = 'center';
            ctx.textBaseline = 'bottom';
            ctx.fillText(dir === 'UP' ? '+1 / +2' : '-1 / -2', mx, my - 10);
            ctx.restore();
          }
        }

        // 5. Cast-Iron Gaslamps with Filigree Brackets & Warm Halos
        for (let i = 0; i < count; i++) {
          const lx = lampX(i);
          const groundY = terraceTopY(t.elevations[i]);
          const topY = groundY - postH;
          const glowAmt = clamp(lampSprings[i]?.value ?? (litFlags[i] ? 1 : 0), 0, 1.3);
          const isNextTarget =
            (lampIdx < 0 && i === 0) ||
            (lampIdx >= 0 && i === lampIdx + 1 && advanceTimer <= 0 && clearHold <= 0);

          // Warm radial gaslight pool behind lantern
          if (glowAmt > 0.02) {
            const flicker = 1 + Math.sin(time * 9.5 + i * 2.1) * 0.035;
            drawLightPool(ctx, lx, topY - 12, postH * 1.18 * glowAmt * flicker, PAL.goldRgb, 0.34 * Math.min(1, glowAmt));
            drawLightPool(ctx, lx, groundY - 2, 46 * glowAmt, PAL.goldRgb, 0.14 * Math.min(1, glowAmt));
          } else if (isNextTarget) {
            const pulse = 0.78 + Math.sin(time * 4.2) * 0.22;
            drawLightPool(ctx, lx, topY - 12, 42 * pulse, PAL.tealRgb, 0.20 * pulse);
          }

          // Stepped cast-iron plinth
          ctx.beginPath();
          ctx.moveTo(lx - 11, groundY);
          ctx.lineTo(lx - 8, groundY - 10);
          ctx.quadraticCurveTo(lx - 5, groundY - 22, lx - 3.5, groundY - 26);
          ctx.lineTo(lx + 3.5, groundY - 26);
          ctx.quadraticCurveTo(lx + 5, groundY - 22, lx + 8, groundY - 10);
          ctx.lineTo(lx + 11, groundY);
          ctx.closePath();
          ctx.fillStyle = PAL.ironMid;
          ctx.fill();
          strokeInk(ctx, glowAmt > 0.2 ? PAL.gold : PAL.slate, 1.2, 0);

          // Tapered fluted column
          ctx.beginPath();
          ctx.moveTo(lx - 2.6, groundY - 26);
          ctx.lineTo(lx - 1.8, topY + 6);
          ctx.lineTo(lx + 1.8, topY + 6);
          ctx.lineTo(lx + 2.6, groundY - 26);
          ctx.closePath();
          ctx.fillStyle = PAL.ironDark;
          ctx.fill();
          strokeInk(ctx, glowAmt > 0.2 ? 'rgba(255, 202, 82, 0.68)' : PAL.slate, 1.25, 0);

          // Filigree S-scroll crossarm brackets beneath lantern
          for (const side of [-1, 1]) {
            ctx.beginPath();
            ctx.moveTo(lx, topY + 14);
            ctx.bezierCurveTo(
              lx + side * 12,
              topY + 14,
              lx + side * 14,
              topY + 2,
              lx + side * 8,
              topY + 3
            );
            strokeInk(ctx, glowAmt > 0.2 ? PAL.gold : PAL.slate, 1.15, 0);
          }

          // Hexagonal glass lantern cage
          const lanW = 11;
          const lanH = 21;
          const lanBottom = topY + 2;
          const lanTop = lanBottom - lanH;
          ctx.beginPath();
          ctx.moveTo(lx - lanW * 0.52, lanBottom);
          ctx.lineTo(lx - lanW * 0.85, lanTop + 5);
          ctx.lineTo(lx, lanTop - 6);
          ctx.lineTo(lx + lanW * 0.85, lanTop + 5);
          ctx.lineTo(lx + lanW * 0.52, lanBottom);
          ctx.closePath();

          if (glowAmt > 0.05) {
            fillLuminousShape(ctx, {
              cx: lx,
              cy: (lanTop + lanBottom) * 0.5,
              radius: 22,
              strokeColor: PAL.gold,
              innerRgb: PAL.goldRgb,
              coreAlpha: 0.52 * Math.min(1, glowAmt),
              edgeAlpha: 0.14 * Math.min(1, glowAmt),
              lineWidth: 1.6,
              glow: 10 * Math.min(1, glowAmt),
            });

            // Inner flickering gas flame teardrop
            const flH = (7.5 + Math.sin(time * 13 + i) * 1.1) * Math.min(1, glowAmt);
            ctx.beginPath();
            ctx.moveTo(lx, lanBottom - 4);
            ctx.quadraticCurveTo(lx - 4.5, lanBottom - 4 - flH * 0.5, lx, lanBottom - 4 - flH);
            ctx.quadraticCurveTo(lx + 4.5, lanBottom - 4 - flH * 0.5, lx, lanBottom - 4);
            ctx.fillStyle = PAL.flameCore;
            ctx.fill();
          } else {
            ctx.fillStyle = 'rgba(19, 26, 39, 0.72)';
            ctx.fill();
            strokeInk(
              ctx,
              isNextTarget ? PAL.teal : 'rgba(124, 146, 178, 0.55)',
              isNextTarget ? 1.7 : 1.2,
              isNextTarget ? 8 : 0
            );
          }

          // Lantern cap finial
          ctx.beginPath();
          ctx.moveTo(lx, lanTop - 6);
          ctx.lineTo(lx, lanTop - 12);
          strokeInk(ctx, glowAmt > 0.2 ? PAL.gold : PAL.slate, 1.3, 0);
        }

        // 6. Expressive Lamplighter Character with Top Hat, Flared Coat & Brass Wand
        const wx = lampX(walkerIdxSpring.value) - 18;
        const wy = terraceTopY(walkerElevSpring.value) + Math.min(0, hopSpring.value);
        const charScale = clamp(Math.min(w, h) / 680, 0.72, 1.08);

        ctx.save();
        ctx.translate(wx, wy);
        ctx.scale(charScale * facing, charScale);

        const swing = clamp(coatSwingSpring.value * 0.04, -0.32, 0.32);
        const armLift = clamp(armLiftSpring.value, 0, 1.2);
        const stride = Math.sin(walkerIdxSpring.value * Math.PI) * 6;

        // Articulated boots & trousers
        ctx.beginPath();
        ctx.moveTo(-4, -18);
        ctx.quadraticCurveTo(-7 - stride * 0.5, -9, -8 - stride, 0);
        ctx.lineTo(-2 - stride, 0);
        ctx.moveTo(4, -18);
        ctx.quadraticCurveTo(6 + stride * 0.5, -9, 7 + stride, 0);
        ctx.lineTo(13 + stride, 0);
        strokeInk(ctx, PAL.slate, 2.2, 0);

        // Flared Victorian frock coat
        ctx.beginPath();
        ctx.moveTo(-6, -42);
        ctx.quadraticCurveTo(-11 - swing * 12, -26, -13 - swing * 18, -14);
        ctx.quadraticCurveTo(0, -11, 11 - swing * 6, -15);
        ctx.quadraticCurveTo(9, -28, 6, -42);
        ctx.closePath();
        ctx.fillStyle = PAL.ironMid;
        ctx.fill();
        strokeInk(ctx, INK.chalkSoft, 1.45, 0);

        // Flowing teal neck scarf tail
        ctx.beginPath();
        ctx.moveTo(-3, -43);
        ctx.quadraticCurveTo(-14 - swing * 14, -40, -19 - swing * 20, -33 + Math.sin(time * 4.5) * 2.5);
        strokeInk(ctx, PAL.teal, 2.4, 5);

        // Head
        ctx.beginPath();
        ctx.arc(0, -49, 6.2, 0, Math.PI * 2);
        ctx.fillStyle = '#EBD9C1';
        ctx.fill();
        strokeInk(ctx, INK.chalkSoft, 1.2, 0);

        // Top hat (brim + subtly flared crown + gold ribbon)
        ctx.beginPath();
        ctx.moveTo(-10, -54);
        ctx.quadraticCurveTo(0, -52.5, 10, -54);
        strokeInk(ctx, INK.chalk, 2.0, 0);

        ctx.beginPath();
        ctx.moveTo(-6.5, -54);
        ctx.lineTo(-7.6, -68);
        ctx.quadraticCurveTo(0, -69.5, 7.6, -68);
        ctx.lineTo(6.5, -54);
        ctx.closePath();
        ctx.fillStyle = PAL.ironDark;
        ctx.fill();
        strokeInk(ctx, INK.chalkSoft, 1.3, 0);

        ctx.beginPath();
        ctx.moveTo(-6.6, -56.5);
        ctx.lineTo(6.6, -56.5);
        strokeInk(ctx, PAL.gold, 1.6, 4);

        // Articulated arm & long brass igniter wand reaching toward lantern
        const shoulderX = 5;
        const shoulderY = -38;
        const armAngle = lerp(-0.25, -1.05, armLift);
        const handX = shoulderX + Math.cos(armAngle) * 16;
        const handY = shoulderY + Math.sin(armAngle) * 16;

        ctx.beginPath();
        ctx.moveTo(shoulderX, shoulderY);
        ctx.lineTo(handX, handY);
        strokeInk(ctx, INK.chalkSoft, 2.1, 0);

        // Long brass igniter pole + glowing tip
        const wandAngle = armAngle - 0.34;
        const tipX = handX + Math.cos(wandAngle) * 44;
        const tipY = handY + Math.sin(wandAngle) * 44;
        ctx.beginPath();
        ctx.moveTo(handX - Math.cos(wandAngle) * 8, handY - Math.sin(wandAngle) * 8);
        ctx.lineTo(tipX, tipY);
        strokeInk(ctx, PAL.gold, 1.9, 4);

        // Igniter tip spark or sputter
        if (sputterTimer > 0) {
          const spR = 14 * (sputterTimer / 0.55);
          drawLightPool(ctx, tipX, tipY, spR * 2, PAL.sputterRgb, 0.45);
          for (let k = 0; k < 5; k++) {
            const a = (k / 5) * Math.PI * 2 + time * 8;
            ctx.beginPath();
            ctx.moveTo(tipX + Math.cos(a) * 3, tipY + Math.sin(a) * 3);
            ctx.lineTo(tipX + Math.cos(a) * spR, tipY + Math.sin(a) * spR);
            strokeInk(ctx, PAL.sputter, 1.4, 6);
          }
        } else {
          const tipGlow = sparkTimer > 0 ? 28 : 14;
          drawLightPool(ctx, tipX, tipY, tipGlow, PAL.goldRgb, sparkTimer > 0 ? 0.55 : 0.32);
          ctx.beginPath();
          ctx.arc(tipX, tipY, sparkTimer > 0 ? 3.5 : 2.3, 0, Math.PI * 2);
          ctx.fillStyle = PAL.flameCore;
          ctx.fill();
        }

        ctx.restore();

        // 7. Gentle sputter notice near top center if mis-stepped
        if (sputterTimer > 0 && sputterText) {
          ctx.save();
          ctx.font = '500 11px "IBM Plex Mono", monospace';
          ctx.fillStyle = PAL.sputter;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(sputterText, w * 0.5, 58);
          ctx.restore();
        }

        // 8. Standard Top-Left Stage Header, Top-Right Progress Diamonds, Bottom Caption
        drawStageHeader(
          ctx,
          28,
          32,
          `Terrace ${stageIdx + 1} of ${TERRACES.length} · ${t.name} (${litCount}/${count})`,
          PAL.gold
        );
        drawStageDiamonds(ctx, w - 44, 32, TERRACES.length, stageIdx, PAL.gold);

        const captionText =
          lampIdx < 0
            ? t.caption
            : lampIdx < t.elevations.length - 1
            ? `Lamp ${lampIdx + 1} lit. ${
                t.steps[lampIdx] === 'UP'
                  ? 'Press a glowing neighbor key just to the right to climb.'
                  : 'Press a glowing neighbor key just to the left to descend.'
              }`
            : stageIdx + 1 < TERRACES.length
            ? 'Terrace illuminated. Moving to the next promenade.'
            : 'All harbor gaslamps lit.';

        drawStageCaption(ctx, w, h, captionText, {
          color: INK.chalkSoft,
          accent: 'rgba(255, 202, 82, 0.34)',
        });

        ctx.restore();
      },

      getPianoSpec() {
        const t = TERRACES[stageIdx];
        const highlights = [];
        const arrows = {};
        if (prevNote !== null && lampIdx >= 0 && lampIdx < t.steps.length) {
          highlights.push({ note: prevNote, color: PAL.gold, dot: true });
          const wantUp = t.steps[lampIdx] === 'UP';
          for (const d of [1, 2]) {
            const n = wantUp ? prevNote + d : prevNote - d;
            if (n >= 48 && n <= 72) {
              highlights.push({ note: n, color: PAL.teal, dot: false });
              arrows[n] = wantUp ? '↗' : '↙';
            }
          }
        }
        return {
          range: [48, 72],
          highlights,
          arrows,
          leftNote:
            prevNote !== null && lampIdx < t.steps.length
              ? `STEP ${t.steps[lampIdx] === 'UP' ? 'RIGHT ↗' : 'LEFT ↙'}`
              : 'TAP ANY KEY',
        };
      },

      destroy() {},
    };
  },
};
