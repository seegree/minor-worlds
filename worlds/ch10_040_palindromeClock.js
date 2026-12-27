// worlds/ch10_040_palindromeClock.js · #040 PALINDROME CLOCK (Chapter 10 · Slot 4 TWIST)
// Nocturne Instrument Cinema v2: Prague Astronomical Clocktower Interior.
// Palette: Astral Brass (#E8B858) · Cobalt Enamel (#4E86F5) · Ruby Pendulum (#F24C6B) on #05070C.
// Mechanics (LOCAL_RELATIVE · Melodic Retrograde Inversion):
//   - First note anchors on ANY key; subsequent notes read delta = evt.note - prevNote:
//       delta > 0 -> 'U' (higher), delta < 0 -> 'D' (lower).
//   - Clock 0 (Forward Echo): Ruby Reversing Gear is disengaged; match the chime contour forward.
//   - Clocks 1 & 2 (Ruby Retrograde Gear Engaged): mirror the contour in retrograde inversion
//       (reverse order + flip U<->D).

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
  brass: '#E8B858',
  brassHi: '#FFE199',
  brassRgb: '232, 184, 88',
  cobalt: '#4E86F5',
  cobaltDeep: '#1A2D59',
  cobaltRgb: '78, 134, 245',
  ruby: '#F24C6B',
  rubyHi: '#FF859B',
  rubyRgb: '242, 76, 107',
  stoneDark: '#0C101B',
  stoneMid: '#161D2E',
  stoneRim: '#323E5C',
  emerald: '#34E89E',
  emeraldRgb: '52, 232, 158',
  ivory: '#F5EFE2',
};

function computeRetrogradeInversion(pattern) {
  return pattern
    .slice()
    .reverse()
    .map((d) => (d === 'U' ? 'D' : 'U'));
}

const CLOCKS = [
  {
    name: 'Clock I: Brass Bell Echo',
    chimePattern: ['U', 'U', 'D'],
    demoNotes: [60, 64, 67, 62],
    demoBells: [1, 3, 5, 2],
    retrograde: false,
    forgiving: true,
    caption: 'Listen to the tower bells, then play any key and match the arrow contour forward.',
  },
  {
    name: 'Clock II: Ruby Reversing Gear',
    chimePattern: ['U', 'U', 'D'],
    demoNotes: [60, 64, 67, 62],
    demoBells: [1, 3, 5, 2],
    retrograde: true,
    forgiving: false,
    caption: 'The ruby gear flips the dial: read the chime backward and invert each arrow.',
  },
  {
    name: 'Clock III: Grand Astronomical Mirror',
    chimePattern: ['U', 'D', 'U', 'U'],
    demoNotes: [60, 65, 62, 67, 71],
    demoBells: [1, 4, 2, 5, 6],
    retrograde: true,
    forgiving: false,
    caption: 'Grand mirror dial: reverse and invert all four bell arrows in one unbroken run.',
  },
];

function getTargetSteps(clock) {
  return clock.retrograde
    ? computeRetrogradeInversion(clock.chimePattern)
    : clock.chimePattern.slice();
}

function drawGearOutline(ctx, cx, cy, outerR, innerR, teeth, rot, strokeCol, fillCol, glow = 0) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(rot);

  ctx.beginPath();
  const stepA = (Math.PI * 2) / teeth;
  for (let i = 0; i < teeth; i++) {
    const a0 = i * stepA;
    const a1 = a0 + stepA * 0.22;
    const a2 = a0 + stepA * 0.45;
    const a3 = a0 + stepA * 0.67;
    if (i === 0) ctx.moveTo(Math.cos(a0) * innerR, Math.sin(a0) * innerR);
    else ctx.lineTo(Math.cos(a0) * innerR, Math.sin(a0) * innerR);
    ctx.lineTo(Math.cos(a1) * outerR, Math.sin(a1) * outerR);
    ctx.lineTo(Math.cos(a2) * outerR, Math.sin(a2) * outerR);
    ctx.lineTo(Math.cos(a3) * innerR, Math.sin(a3) * innerR);
  }
  ctx.closePath();
  if (fillCol) {
    ctx.fillStyle = fillCol;
    ctx.fill();
  }
  strokeInk(ctx, strokeCol, 1.5, glow);

  // Inner hub & spokes
  ctx.beginPath();
  ctx.arc(0, 0, innerR * 0.42, 0, Math.PI * 2);
  strokeInk(ctx, strokeCol, 1.2, 0);
  for (let s = 0; s < 4; s++) {
    const sa = (s * Math.PI) / 2;
    ctx.beginPath();
    ctx.moveTo(Math.cos(sa) * innerR * 0.42, Math.sin(sa) * innerR * 0.42);
    ctx.lineTo(Math.cos(sa) * innerR * 0.88, Math.sin(sa) * innerR * 0.88);
    strokeInk(ctx, strokeCol, 1.1, 0);
  }
  ctx.restore();
}

function drawContourLantern(ctx, cx, cy, r, dir, state, pulse = 0) {
  // state: 'idle' | 'demo' | 'matched' | 'next' | 'retro'
  const isUp = dir === 'U';
  let strokeCol = 'rgba(232, 184, 88, 0.44)';
  let innerRgb = PAL.brassRgb;
  let coreAlpha = 0.08;
  let glow = 0;

  if (state === 'matched') {
    strokeCol = PAL.emerald;
    innerRgb = PAL.emeraldRgb;
    coreAlpha = 0.28;
    glow = 10;
  } else if (state === 'demo') {
    strokeCol = PAL.brassHi;
    innerRgb = PAL.brassRgb;
    coreAlpha = 0.34;
    glow = 12;
  } else if (state === 'next') {
    strokeCol = PAL.cobalt;
    innerRgb = PAL.cobaltRgb;
    coreAlpha = 0.24;
    glow = 10;
  } else if (state === 'retro') {
    strokeCol = PAL.ruby;
    innerRgb = PAL.rubyRgb;
    coreAlpha = 0.16;
    glow = 6;
  }

  if (state === 'matched' || state === 'demo' || state === 'next') {
    drawLightPool(ctx, cx, cy, r * 2.1, innerRgb, 0.2);
  }

  // Hexagonal astrolabe lantern casing
  const rad = r + pulse;
  ctx.beginPath();
  for (let i = 0; i < 6; i++) {
    const a = (i * Math.PI) / 3 - Math.PI / 6;
    const vx = cx + Math.cos(a) * rad;
    const vy = cy + Math.sin(a) * rad;
    if (i === 0) ctx.moveTo(vx, vy);
    else ctx.lineTo(vx, vy);
  }
  ctx.closePath();
  fillLuminousShape(ctx, {
    cx,
    cy,
    radius: rad,
    strokeColor: strokeCol,
    innerRgb,
    coreAlpha,
    edgeAlpha: 0.04,
    lineWidth: state === 'idle' ? 1.3 : 1.9,
    glow,
  });

  // Crisp directional arrow inside lantern (isUp = true points UP to -Y)
  const s = rad * 0.44;
  const sign = isUp ? 1 : -1;
  ctx.beginPath();
  ctx.moveTo(cx, cy + sign * s * 0.9);
  ctx.lineTo(cx, cy - sign * s * 0.75);
  ctx.moveTo(cx - s * 0.65, cy - sign * s * 0.15);
  ctx.lineTo(cx, cy - sign * s * 0.85);
  ctx.lineTo(cx + s * 0.65, cy - sign * s * 0.15);
  strokeInk(ctx, state === 'idle' ? PAL.ivory : strokeCol, 2.0, glow * 0.5);
}

export const palindromeClockWorld = {
  id: '040_palindrome_clock',
  number: 40,
  chapter: 10,
  slotInChapter: 4,
  title: 'PALINDROME CLOCK',
  subtitle: 'Astronomical Belltower',
  normalizationMode: 'LOCAL_RELATIVE',
  pacing: 'untimed',

  create() {
    let foley = null;
    let stageIdx = 0;
    let stepIdx = -1; // -1 = awaiting first anchor note
    let prevNote = null;
    let matchedFlags = [];

    let advanceTimer = 0;
    let clearHold = 0;
    let missReplayTimer = 0;
    let hintTimer = 0;
    let hintText = '';
    let time = 0;

    // Deterministic demo chime queue (zero setTimeout)
    let demoQueue = [];
    let demoElapsed = 0;
    let demoActiveLantern = -1;
    let demoLanternTimer = 0;

    // 7 suspended gallery bells
    const BELL_COUNT = 7;
    const bellSways = Array.from({ length: BELL_COUNT }, () => new SmoothSpring(0, 140, 9));
    const bellGlows = Array(BELL_COUNT).fill(0);

    // Astronomical gears & ruby escapement springs
    const gearAngleSpring = new SmoothSpring(0, 120, 16);
    const gearEngageSpring = new SmoothSpring(0, 140, 18);
    const pendulumKickSpring = new SmoothSpring(0, 120, 10);

    function ringBell(bellIdx, note) {
      const bi = clamp(bellIdx, 0, BELL_COUNT - 1);
      bellSways[bi].kick((bi % 2 === 0 ? 1 : -1) * 4.5);
      bellGlows[bi] = 0.65;
      foley?.playBellChime(note);
    }

    function startDemoChime() {
      const clk = CLOCKS[stageIdx];
      demoQueue = clk.demoNotes.map((note, idx) => ({
        at: 0.06 + idx * 0.26,
        note,
        bellIdx: clk.demoBells[idx] ?? idx % BELL_COUNT,
        lanternIdx: idx > 0 ? idx - 1 : -1,
      }));
      demoElapsed = 0;
      demoActiveLantern = -1;
      demoLanternTimer = 0;
    }

    function loadClock(idx, withChime = true) {
      stageIdx = idx;
      const clk = CLOCKS[idx];
      const targets = getTargetSteps(clk);
      stepIdx = -1;
      prevNote = null;
      matchedFlags = targets.map(() => false);
      advanceTimer = 0;
      missReplayTimer = 0;
      hintTimer = 0;
      hintText = '';
      gearEngageSpring.target = clk.retrograde ? 1 : 0;
      if (idx === 0) gearEngageSpring.snap(0);

      for (let i = 0; i < BELL_COUNT; i++) {
        bellSways[i].snap(0);
        bellGlows[i] = 0;
      }

      if (withChime) startDemoChime();
    }

    function resetAttemptOnly() {
      const clk = CLOCKS[stageIdx];
      const targets = getTargetSteps(clk);
      stepIdx = -1;
      prevNote = null;
      matchedFlags = targets.map(() => false);
    }

    return {
      init(env) {
        foley = env?.foley || null;
        clearHold = 0;
        time = 0;
        gearAngleSpring.snap(0);
        pendulumKickSpring.snap(0);
        loadClock(0, true);
      },

      resetRoom() {
        foley?.playResetSoft();
        loadClock(stageIdx, true);
      },

      onInput(evt) {
        if (!evt || evt.type !== 'noteOn') return;
        if (clearHold > 0 || advanceTimer > 0) return;

        const clk = CLOCKS[stageIdx];
        const targets = getTargetSteps(clk);
        const note = evt.note;

        // First note anchors cleanly on any key; if lowest anchor key (<=48) is pressed, also re-rings visual chime
        if (stepIdx < 0) {
          stepIdx = 0;
          prevNote = note;
          missReplayTimer = 0;
          if (note <= 48) {
            startDemoChime();
          } else {
            demoQueue = [];
            ringBell(3, note);
          }
          gearAngleSpring.target += 0.35;
          pendulumKickSpring.kick(2.0);
          return;
        }

        // Player is actively stepping through the dial: silence remaining demo chimes
        demoQueue = [];
        demoActiveLantern = -1;

        if (stepIdx >= targets.length) return;

        const delta = note - prevNote;
        if (delta === 0) {
          gearAngleSpring.kick(0.9);
          return;
        }

        const dir = delta > 0 ? 'U' : 'D';
        const expected = targets[stepIdx];

        if (dir === expected) {
          matchedFlags[stepIdx] = true;
          stepIdx += 1;
          prevNote = note;
          hintTimer = 0;
          hintText = '';

          const mappedBell = clamp(Math.round(((note - 48) / 24) * (BELL_COUNT - 1)), 0, BELL_COUNT - 1);
          ringBell(mappedBell, note);
          gearAngleSpring.target += (dir === 'U' ? 1 : -1) * 0.62;
          pendulumKickSpring.kick((dir === 'U' ? 1 : -1) * 2.8);

          if (stepIdx === targets.length) {
            foley?.playChordBloom(stageIdx === 2 ? 'major' : 'fifth', note);
            if (stageIdx + 1 < CLOCKS.length) {
              advanceTimer = 0.55;
            } else {
              foley?.playWorldStinger('blueprint');
              clearHold = 0.01;
            }
          }
          return;
        }

        // Gentle wrong direction feedback
        foley?.playResetSoft();
        gearAngleSpring.kick(-2.2);
        pendulumKickSpring.kick(3.8);
        hintTimer = 0.75;
        hintText =
          expected === 'U'
            ? 'Step higher (↑) from your previous note'
            : 'Step lower (↓) from your previous note';

        if (clk.forgiving) {
          // Keep existing progress on Clock 0; re-anchor if stuck at step 0 going wrong way
          if (stepIdx === 0 && dir === 'D') {
            prevNote = note;
          }
        } else {
          resetAttemptOnly();
          missReplayTimer = 0.36;
        }
      },

      update(dt) {
        const step = Math.min(dt, 0.05);
        time += step;

        gearAngleSpring.update(step);
        gearEngageSpring.update(step);
        pendulumKickSpring.update(step);

        for (let i = 0; i < BELL_COUNT; i++) {
          bellSways[i].update(step);
          if (bellGlows[i] > 0) bellGlows[i] = Math.max(0, bellGlows[i] - step);
        }

        if (hintTimer > 0) hintTimer = Math.max(0, hintTimer - step);
        if (demoLanternTimer > 0) {
          demoLanternTimer = Math.max(0, demoLanternTimer - step);
          if (demoLanternTimer <= 0) demoActiveLantern = -1;
        }

        // Deterministic demo chime playback
        if (demoQueue.length > 0) {
          demoElapsed += step;
          while (demoQueue.length > 0 && demoQueue[0].at <= demoElapsed) {
            const item = demoQueue.shift();
            ringBell(item.bellIdx, item.note);
            if (item.lanternIdx >= 0) {
              demoActiveLantern = item.lanternIdx;
              demoLanternTimer = 0.34;
            }
          }
        }

        if (missReplayTimer > 0) {
          missReplayTimer -= step;
          if (missReplayTimer <= 0) {
            missReplayTimer = 0;
            startDemoChime();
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
            loadClock(stageIdx + 1, true);
          }
        }

        return null;
      },

      render(ctx, w, h) {
        const clk = CLOCKS[stageIdx];
        const targets = getTargetSteps(clk);
        const eng = gearEngageSpring.value;

        paintStageBackdrop(ctx, w, h, {
          spotX: w * 0.5,
          spotY: h * 0.44,
          spotR: Math.max(w, h) * 0.66,
          spotColor: eng > 0.3 ? 'rgba(242, 76, 107, 0.14)' : 'rgba(78, 134, 245, 0.16)',
        });

        ctx.save();

        // 1. Prague Belltower Gothic Archway & Cornice
        const archL = w * 0.08;
        const archR = w * 0.92;
        const archTopY = h * 0.09;
        const galleryY = h * 0.25;

        ctx.beginPath();
        ctx.moveTo(archL, h * 0.88);
        ctx.lineTo(archL, galleryY + 12);
        ctx.quadraticCurveTo(w * 0.24, archTopY, w * 0.5, archTopY - 6);
        ctx.quadraticCurveTo(w * 0.76, archTopY, archR, galleryY + 12);
        ctx.lineTo(archR, h * 0.88);
        strokeInk(ctx, PAL.stoneRim, 1.8, 0);

        // Bell gallery timber/brass beam
        ctx.beginPath();
        ctx.moveTo(w * 0.16, h * 0.13);
        ctx.quadraticCurveTo(w * 0.5, h * 0.11, w * 0.84, h * 0.13);
        strokeInk(ctx, PAL.brass, 2.0, 4);

        // 2. Seven Suspended Bronze Tower Bells across the Gallery Arch
        const bellSpanL = w * 0.22;
        const bellSpanR = w * 0.78;
        const bellScale = clamp(Math.min(w, h) / 600, 0.68, 1.15);

        for (let i = 0; i < BELL_COUNT; i++) {
          const bt = i / (BELL_COUNT - 1);
          const bx = lerp(bellSpanL, bellSpanR, bt);
          const by = h * 0.125 + Math.sin(bt * Math.PI) * -4;
          const bSize = lerp(19, 12.5, bt) * bellScale;
          const sway = bellSways[i].value * 0.085;
          const glowAmt = bellGlows[i];

          if (glowAmt > 0.02) {
            drawLightPool(ctx, bx, by + bSize, bSize * 2.6, PAL.brassRgb, glowAmt * 0.36);
          }

          ctx.save();
          ctx.translate(bx, by);
          ctx.rotate(sway);

          // Bell hanger yoke
          ctx.beginPath();
          ctx.moveTo(-4, 0);
          ctx.lineTo(4, 0);
          ctx.lineTo(2, 6);
          ctx.lineTo(-2, 6);
          ctx.closePath();
          ctx.fillStyle = PAL.stoneMid;
          ctx.fill();
          strokeInk(ctx, PAL.brass, 1.2, 0);

          // Flared bronze bell profile
          const bellH = bSize * 1.45;
          ctx.beginPath();
          ctx.moveTo(-bSize * 0.38, 6);
          ctx.bezierCurveTo(-bSize * 0.45, bellH * 0.55, -bSize * 0.8, bellH * 0.85, -bSize * 0.88, bellH);
          ctx.quadraticCurveTo(0, bellH + 4, bSize * 0.88, bellH);
          ctx.bezierCurveTo(bSize * 0.8, bellH * 0.85, bSize * 0.45, bellH * 0.55, bSize * 0.38, 6);
          ctx.closePath();

          ctx.fillStyle = glowAmt > 0.1 ? 'rgba(232, 184, 88, 0.32)' : 'rgba(22, 29, 46, 0.88)';
          ctx.fill();
          strokeInk(ctx, glowAmt > 0.1 ? PAL.brassHi : PAL.brass, 1.5, glowAmt * 12);

          // Clapper bead
          ctx.beginPath();
          ctx.arc(Math.sin(sway * 2) * 3, bellH + 3, 2.5 * bellScale, 0, Math.PI * 2);
          ctx.fillStyle = glowAmt > 0.1 ? PAL.rubyHi : PAL.brass;
          ctx.fill();

          ctx.restore();
        }

        // 3. Monumental Background Zodiac Astronomical Dial & Meshing Gears
        const centerX = w * 0.5;
        const centerY = h * 0.51;
        const astroR = clamp(Math.min(w, h) * 0.25, 86, 158);
        const gearAngle = gearAngleSpring.value + time * 0.14;

        drawLightPool(
          ctx,
          centerX,
          centerY,
          astroR * 1.65,
          eng > 0.4 ? PAL.rubyRgb : PAL.cobaltRgb,
          0.16
        );

        // Outer Zodiac Ring
        ctx.beginPath();
        ctx.arc(centerX, centerY, astroR, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(12, 16, 27, 0.78)';
        ctx.fill();
        strokeInk(ctx, PAL.brass, 2.0, 6);

        ctx.beginPath();
        ctx.arc(centerX, centerY, astroR * 0.84, 0, Math.PI * 2);
        strokeInk(ctx, 'rgba(78, 134, 245, 0.45)', 1.3, 0);

        // 12 Astronomical Hour / Zodiac Ticks
        for (let hTick = 0; hTick < 12; hTick++) {
          const ta = (hTick * Math.PI) / 6 + time * 0.03;
          ctx.beginPath();
          ctx.moveTo(centerX + Math.cos(ta) * astroR * 0.85, centerY + Math.sin(ta) * astroR * 0.85);
          ctx.lineTo(centerX + Math.cos(ta) * astroR * 0.97, centerY + Math.sin(ta) * astroR * 0.97);
          strokeInk(ctx, PAL.brass, 1.3, 0);
        }

        // Upper & Lower Meshing Brass / Cobalt Clockwork Gears
        drawGearOutline(
          ctx,
          centerX - astroR * 0.34,
          centerY - astroR * 0.28,
          astroR * 0.32,
          astroR * 0.25,
          12,
          gearAngle,
          'rgba(232, 184, 88, 0.55)',
          'rgba(26, 45, 89, 0.55)',
          0
        );
        drawGearOutline(
          ctx,
          centerX + astroR * 0.34,
          centerY - astroR * 0.28,
          astroR * 0.28,
          astroR * 0.22,
          10,
          -gearAngle * 1.2 + 0.2,
          'rgba(78, 134, 245, 0.6)',
          'rgba(22, 29, 46, 0.65)',
          0
        );

        // 4. Swinging Ruby Escapement Pendulum below Center Dial
        const pivotY = centerY + astroR * 0.32;
        const pendLen = clamp(h * 0.27, 82, 145);
        const pendAngle = Math.sin(time * 2.15) * 0.24 + pendulumKickSpring.value * 0.045;
        const bobX = centerX + Math.sin(pendAngle) * pendLen;
        const bobY = pivotY + Math.cos(pendAngle) * pendLen;

        ctx.beginPath();
        ctx.moveTo(centerX, pivotY);
        ctx.lineTo(bobX, bobY);
        strokeInk(ctx, PAL.brass, 1.8, 0);

        drawLightPool(ctx, bobX, bobY, 34, PAL.rubyRgb, 0.28);
        // Faceted Ruby Pendulum Bob
        ctx.beginPath();
        ctx.moveTo(bobX, bobY - 14);
        ctx.lineTo(bobX + 11, bobY);
        ctx.lineTo(bobX, bobY + 14);
        ctx.lineTo(bobX - 11, bobY);
        ctx.closePath();
        fillLuminousShape(ctx, {
          cx: bobX,
          cy: bobY,
          radius: 14,
          strokeColor: PAL.rubyHi,
          innerRgb: PAL.rubyRgb,
          coreAlpha: 0.45,
          edgeAlpha: 0.1,
          lineWidth: 1.8,
          glow: 10,
        });

        // 5. Left Chime Dial & Right Player Mirror Dial + Center Ruby Reversing Gear
        const panelW = clamp(w * 0.33, 185, 310);
        const panelH = clamp(h * 0.28, 108, 152);
        const leftPanelX = w * 0.5 - panelW - clamp(w * 0.055, 28, 62);
        const rightPanelX = w * 0.5 + clamp(w * 0.055, 28, 62);
        const panelY = centerY - panelH * 0.52;

        // Left Dial Frame (Tower Bell Chime Contour)
        drawTechFrame(ctx, leftPanelX, panelY, panelW, panelH, PAL.brass, 'rgba(9, 13, 22, 0.86)', 4);
        ctx.save();
        ctx.font = '600 10px "IBM Plex Mono", monospace';
        ctx.fillStyle = PAL.brass;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('TOWER BELL CHIME', leftPanelX + panelW * 0.5, panelY + 16);
        ctx.restore();

        // Right Dial Frame (Player Answer / Retrograde Mirror Dial)
        const rightBorder = eng > 0.5 ? PAL.ruby : PAL.cobalt;
        drawTechFrame(ctx, rightPanelX, panelY, panelW, panelH, rightBorder, 'rgba(9, 13, 22, 0.86)', 6);
        ctx.save();
        ctx.font = '600 10px "IBM Plex Mono", monospace';
        ctx.fillStyle = eng > 0.5 ? PAL.rubyHi : PAL.cobalt;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(
          clk.retrograde ? 'RUBY MIRROR (REVERSE + FLIP)' : 'ECHO DIAL (PLAY FORWARD)',
          rightPanelX + panelW * 0.5,
          panelY + 16
        );
        ctx.restore();

        // Draw Step-Contour Lanterns on Left Chime Dial
        const chimeCount = clk.chimePattern.length;
        const lanternR = clamp(panelW / (chimeCount * 3.1), 13, 22);
        for (let i = 0; i < chimeCount; i++) {
          const lt = chimeCount > 1 ? i / (chimeCount - 1) : 0.5;
          const lx = lerp(leftPanelX + 34, leftPanelX + panelW - 34, lt);
          const dir = clk.chimePattern[i];
          const ly = panelY + panelH * 0.56 + (dir === 'U' ? -10 : 10);
          const isDemoLit = demoActiveLantern === i;
          drawContourLantern(ctx, lx, ly, lanternR, dir, isDemoLit ? 'demo' : 'idle', isDemoLit ? 2 : 0);
        }

        // Draw Reflection / Inversion Beam across Bridge + Ruby Retrograde Gear
        const bridgeX0 = leftPanelX + panelW;
        const bridgeX1 = rightPanelX;
        const bridgeY = panelY + panelH * 0.52;

        if (eng > 0.15) {
          // Crossed X reflection lines showing reverse order + up/down flip
          ctx.beginPath();
          ctx.moveTo(bridgeX0, bridgeY - 22);
          ctx.lineTo(bridgeX1, bridgeY + 22);
          ctx.moveTo(bridgeX0, bridgeY + 22);
          ctx.lineTo(bridgeX1, bridgeY - 22);
          strokeInk(ctx, `rgba(242, 76, 107, ${0.42 * eng})`, 1.4, 6);

          ctx.save();
          const bW = 196;
          const bH = 20;
          const bY = panelY - 28;
          ctx.beginPath();
          ctx.roundRect(centerX - bW * 0.5, bY, bW, bH, 4);
          ctx.fillStyle = 'rgba(12, 16, 27, 0.9)';
          ctx.fill();
          strokeInk(ctx, PAL.ruby, 1.1, 4);
          ctx.font = '600 9px "IBM Plex Mono", monospace';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillStyle = PAL.rubyHi;
          ctx.fillText('RUBY GEAR: REVERSE + FLIP ↑⇄↓', centerX, bY + bH * 0.5 + 0.5);
          ctx.restore();
        } else {
          // Straight forward transfer rail
          ctx.beginPath();
          ctx.moveTo(bridgeX0, bridgeY);
          ctx.lineTo(bridgeX1, bridgeY);
          strokeInk(ctx, 'rgba(232, 184, 88, 0.52)', 1.6, 4);
        }

        // Ruby Retrograde Reversing Gear (lifts into bridge center when engaged)
        const rubyGearR = clamp(w * 0.028, 17, 26);
        const rubyGearY = lerp(bridgeY + 56, bridgeY, eng);
        if (eng > 0.2) {
          drawLightPool(ctx, centerX, rubyGearY, rubyGearR * 2.2, PAL.rubyRgb, 0.32 * eng);
        }
        drawGearOutline(
          ctx,
          centerX,
          rubyGearY,
          rubyGearR,
          rubyGearR * 0.74,
          9,
          -gearAngle * (1 + eng * 0.8),
          eng > 0.35 ? PAL.rubyHi : 'rgba(242, 76, 107, 0.42)',
          eng > 0.35 ? 'rgba(242, 76, 107, 0.25)' : 'rgba(22, 29, 46, 0.75)',
          eng > 0.35 ? 10 : 0
        );

        // Draw Step-Contour Lanterns on Right Player Dial
        const targetCount = targets.length;
        for (let i = 0; i < targetCount; i++) {
          const rt = targetCount > 1 ? i / (targetCount - 1) : 0.5;
          const rx = lerp(rightPanelX + 34, rightPanelX + panelW - 34, rt);
          const dir = targets[i];
          const ry = panelY + panelH * 0.56 + (dir === 'U' ? -10 : 10);

          let state = clk.retrograde ? 'retro' : 'idle';
          if (matchedFlags[i]) state = 'matched';
          else if (stepIdx === i) state = 'next';

          const pulse = stepIdx === i ? Math.sin(time * 5.0) * 1.8 : 0;
          drawContourLantern(ctx, rx, ry, lanternR, dir, state, pulse);

          // Step index pip below lantern
          ctx.save();
          ctx.font = '600 9.5px "IBM Plex Mono", monospace';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillStyle = matchedFlags[i] ? PAL.emerald : stepIdx === i ? PAL.ivory : INK.slate;
          ctx.fillText(`${i + 1}`, rx, panelY + panelH - 14);
          ctx.restore();
        }

        // 6. Anchor Status Badge / Gentle Miss Hint
        if (hintTimer > 0 && hintText) {
          const hw = Math.min(340, w - 48);
          const hx = w * 0.5 - hw * 0.5;
          const hy = h * 0.16;
          drawTechFrame(ctx, hx, hy, hw, 28, PAL.ruby, 'rgba(12, 16, 27, 0.9)', 8);
          ctx.save();
          ctx.font = '500 11px "IBM Plex Mono", monospace';
          ctx.fillStyle = PAL.ivory;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(hintText, w * 0.5, hy + 14.5);
          ctx.restore();
        }

        // 7. Top-Left Header, Top-Right Diamonds & Bottom Plain-English Caption
        drawStageHeader(ctx, 30, 32, clk.name.toUpperCase(), PAL.brass);
        drawStageDiamonds(ctx, w - 44, 32, CLOCKS.length, stageIdx, clk.retrograde ? PAL.ruby : PAL.brass);

        const captionText =
          clearHold > 0
            ? 'All three astronomical dials aligned in harmony.'
            : stepIdx < 0
              ? clk.caption
              : stepIdx < targets.length
                ? `Anchor set. Step ${stepIdx + 1} of ${targets.length}: play ${targets[stepIdx] === 'U' ? 'a higher key (↑)' : 'a lower key (↓)'}.`
                : 'Dial locked!';
        drawStageCaption(ctx, w, h, captionText, {
          color: clearHold > 0 ? PAL.brassHi : INK.chalkSoft,
          accent: clearHold > 0 ? PAL.brass : clk.retrograde ? PAL.ruby : PAL.cobalt,
        });

        ctx.restore();
      },

      getPianoSpec() {
        const clk = CLOCKS[stageIdx];
        const targets = getTargetSteps(clk);
        const highlights = [];
        const arrows = {};
        if (prevNote !== null && stepIdx >= 0 && stepIdx < targets.length) {
          const wantUp = targets[stepIdx] === 'U';
          highlights.push({ note: prevNote, color: PAL.brass, dot: true });
          const lo = 48;
          const hi = 72;
          for (let n = lo; n <= hi; n++) {
            if (wantUp && n > prevNote) {
              arrows[n] = '↑';
              highlights.push({ note: n, color: PAL.emerald, dot: false });
            } else if (!wantUp && n < prevNote) {
              arrows[n] = '↓';
              highlights.push({ note: n, color: PAL.cobalt, dot: false });
            }
          }
        }
        return {
          range: [48, 72],
          highlights,
          arrows,
          leftNote:
            prevNote !== null && stepIdx < targets.length
              ? `NEXT: ${targets[stepIdx] === 'U' ? 'HIGHER ↑' : 'LOWER ↓'}`
              : 'TAP ANY KEY',
        };
      },

      destroy() {},
    };
  },
};
