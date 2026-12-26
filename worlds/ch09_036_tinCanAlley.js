// worlds/ch09_036_tinCanAlley.js — #036 TIN CAN ALLEY (Chapter 09 • Cabinet Nudge & Plumb-Bob Tilt)
// Nocturne Instrument Cinema v2: 1954 Flipperless Wood-Rail Bagatelle Pinball Cabinet.
// Palette: Bakelite Cream (#F4E9D2) • Neon Tangerine (#FF7B3B) • Bumper Mint (#4CE8A8) on #05070C.
// Input Grammar (VELOCITY_TOUCH):
//   - Ready in Shooter Lane: Strike Medium (mf) or Hard (f) to fire the spring plunger.
//   - Rolling: Soft (p) Left/Right nudges marble -1/+1 lane gently; Medium (mf) nudges firmer.
//   - Hard (f) Twist: Upward front-apron slam pops marble over a brass bumper lip!
//                     Double-slamming within 1.2s rattles the brass plumb-bob into its ring (TILT!).

import {
  INK,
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
  cream: '#F4E9D2',
  creamRgb: '244, 233, 210',
  tangerine: '#FF7B3B',
  tangerineRgb: '255, 123, 59',
  mint: '#4CE8A8',
  mintRgb: '76, 232, 168',
  brass: '#F5C451',
  brassRgb: '245, 196, 81',
  crimson: '#FF4A4A',
  crimsonRgb: '255, 74, 74',
  wood: '#8A5A36',
};

const ROLL_SPEED = 1.95;
const SLAM_WINDOW = 1.2;

const TABLES = [
  {
    name: 'Table I · Straight Chute',
    startLane: 3,
    posts: [
      { lane: 0, y: 2.4, deflectDir: 1 },
      { lane: 4, y: 2.4, deflectDir: -1 },
    ],
    cradle: null,
    target: { lane: 2, y: 4.3, label: 'TARGET' },
    caption: 'Strike medium to launch, then tap softly left or right to steer into the mint hole',
  },
  {
    name: 'Table II · Brass Pin Slalom',
    startLane: 2,
    posts: [
      { lane: 2, y: 2.0, deflectDir: 1 },
      { lane: 1, y: 3.3, deflectDir: -1 },
      { lane: 3, y: 3.3, deflectDir: 1 },
    ],
    cradle: null,
    target: { lane: 2, y: 4.7, label: 'POCKET' },
    caption: 'Tap softly left or right to weave cleanly past the brass rebound pins',
  },
  {
    name: 'Table III · Crescent Lip',
    startLane: 2,
    posts: [
      { lane: 0, y: 1.5, deflectDir: 1 },
      { lane: 4, y: 1.5, deflectDir: -1 },
    ],
    cradle: { lanes: [1, 2, 3], y: 2.35, exitLane: 1, exitY: 2.78 },
    target: { lane: 2, y: 4.7, label: 'JACKPOT' },
    captionPre: 'Strike medium to drop the steel marble down the center alley',
    captionCradle: 'Caught on the brass bar! Strike hard once to pop over, without double-slamming TILT',
  },
];

export const tinCanAlleyWorld = {
  id: '036_tin_can_alley',
  number: 36,
  chapter: 9,
  slotInChapter: 4,
  title: 'TIN CAN ALLEY',
  subtitle: '1954 Wood-Rail Pinball',
  normalizationMode: 'VELOCITY_TOUCH',
  pacing: 'untimed',

  create() {
    let foley = null;
    let tableIdx = 0;

    // Phase: 'READY' | 'LAUNCH' | 'ROLLING' | 'CRADLE' | 'POP' | 'TILT' | 'DRAIN' | 'ADVANCE' | 'CLEAR'
    let phase = 'READY';
    let ballLane = 2;
    let ballY = 4.6;
    let launchT = 0;
    let popT = 0;
    let popFromLane = 2;
    let popFromY = 2.2;
    let cradleCleared = false;
    let hasSeenCradle = false;
    let lastPostHitIdx = -1;

    let slamCooldown = 0;
    let resetTimer = 0;
    let advanceTimer = 0;
    let clearHold = 0;
    let time = 0;
    let statusHint = 'Ball in shooter lane';

    const ballLaneSpring = new SmoothSpring(2, 220, 22);
    const ballYSpring = new SmoothSpring(4.6, 220, 22);
    const plungerSpring = new SmoothSpring(0, 280, 18);
    const bobSpring = new SmoothSpring(0, 160, 7.5);
    const cabinetKickX = new SmoothSpring(0, 240, 16);
    const cabinetKickY = new SmoothSpring(0, 240, 16);

    let postFlash = [];
    let bumpRipples = [];

    function spawnBumpRipple(lane, y, color, rgbCsv) {
      bumpRipples.push({ lane, y, r: 8, maxR: 38, alpha: 0.9, color, rgbCsv });
    }

    function loadTable(idx) {
      tableIdx = idx;
      const t = TABLES[idx];
      phase = 'READY';
      ballLane = t.startLane;
      ballY = 4.65;
      launchT = 0;
      popT = 0;
      cradleCleared = false;
      hasSeenCradle = false;
      lastPostHitIdx = -1;
      slamCooldown = 0;
      resetTimer = 0;
      advanceTimer = 0;
      statusHint = `${t.name} · ready at plunger`;

      ballLaneSpring.snap(5.25);
      ballYSpring.snap(4.75);
      plungerSpring.snap(0);
      bobSpring.snap(0);
      cabinetKickX.snap(0);
      cabinetKickY.snap(0);

      postFlash = t.posts.map(() => 0);
      bumpRipples = [];
    }

    function triggerTilt() {
      phase = 'TILT';
      resetTimer = 0.72;
      slamCooldown = 0;
      bobSpring.kick(42);
      cabinetKickY.kick(18);
      cabinetKickX.kick(-14);
      statusHint = 'TILT! Plumb-bob struck the brass ring';
      foley?.playGraniteClang();
      foley?.playResetSoft();
    }

    function nudgeSide(dir, tier) {
      const t = TABLES[tableIdx];
      const nextLane = clamp(ballLane + dir, 0, 4);

      if (phase === 'CRADLE' && t.cradle) {
        ballLane = clamp(nextLane, t.cradle.lanes[0], t.cradle.lanes[t.cradle.lanes.length - 1]);
        ballLaneSpring.target = ballLane;
        cabinetKickX.kick(dir * (tier === 'mf' ? 11 : 6));
        bobSpring.kick(-dir * (tier === 'mf' ? 6.5 : 2.6));
        foley?.playPinTumbler(false);
        statusHint = 'Resting against the curved brass bar';
        return;
      }

      // Prevent sliding laterally straight into an inline brass post
      const blockedByPost = t.posts.some(
        (p) => p.lane === nextLane && Math.abs(ballY - p.y) < 0.34
      );
      if (!blockedByPost && nextLane !== ballLane) {
        ballLane = nextLane;
        ballLaneSpring.target = ballLane;
        lastPostHitIdx = -1;
      }

      const isMed = tier === 'mf';
      cabinetKickX.kick(dir * (isMed ? 12 : 6.5));
      bobSpring.kick(-dir * (isMed ? 7.2 : 2.5));
      foley?.playPinTumbler(false);
      statusHint = dir < 0 ? 'Nudged left' : 'Nudged right';
    }

    function triggerHardSlam() {
      const t = TABLES[tableIdx];

      if (slamCooldown > 0) {
        triggerTilt();
        return;
      }

      slamCooldown = SLAM_WINDOW;
      cabinetKickY.kick(-17);
      bobSpring.kick(19.5);
      foley?.playBilliardClack(0.95);

      if (phase === 'CRADLE' && t.cradle) {
        phase = 'POP';
        popT = 0;
        popFromLane = ballLane;
        popFromY = ballY;
        statusHint = 'Popped cleanly over the brass lip';
        spawnBumpRipple(ballLane, t.cradle.y, PAL.tangerine, PAL.tangerineRgb);
        return;
      }

      if (phase === 'ROLLING') {
        ballY = Math.max(0.45, ballY - 0.85);
        ballYSpring.snap(ballY);
        lastPostHitIdx = -1;
        statusHint = 'Front cabinet slam kicked the marble upward';
        spawnBumpRipple(ballLane, ballY, PAL.tangerine, PAL.tangerineRgb);
      }
    }

    function resolveRollingStep(step) {
      const t = TABLES[tableIdx];
      ballY += step * ROLL_SPEED;
      ballYSpring.target = ballY;
      ballLaneSpring.target = ballLane;

      // 1. Target Mint Gobble-Hole
      if (ballLane === t.target.lane && Math.abs(ballY - t.target.y) < 0.34) {
        ballY = t.target.y;
        ballYSpring.snap(ballY);
        spawnBumpRipple(t.target.lane, t.target.y, PAL.mint, PAL.mintRgb);
        foley?.playPocketDrop();
        foley?.playPinTumbler(true);
        statusHint = `${t.target.label} scored`;

        if (tableIdx + 1 < TABLES.length) {
          phase = 'ADVANCE';
          advanceTimer = 0.58;
        } else {
          foley?.playWorldStinger('tabletop');
          phase = 'CLEAR';
          clearHold = 0.01;
        }
        return;
      }

      // 2. Brass Rebound Posts
      for (let i = 0; i < t.posts.length; i++) {
        const post = t.posts[i];
        if (i !== lastPostHitIdx && ballLane === post.lane && Math.abs(ballY - post.y) < 0.28) {
          lastPostHitIdx = i;
          postFlash[i] = 1;
          ballLane = clamp(ballLane + post.deflectDir, 0, 4);
          ballLaneSpring.target = ballLane;
          ballY = Math.max(0.4, ballY - 0.14);
          spawnBumpRipple(post.lane, post.y, PAL.tangerine, PAL.tangerineRgb);
          foley?.playBilliardClack(0.75);
          statusHint = 'Ricocheted off brass post';
          break;
        }
      }

      // 3. Horizontal Brass Bumper Cradle (Table 2)
      if (
        !cradleCleared &&
        t.cradle &&
        t.cradle.lanes.includes(ballLane) &&
        ballY >= t.cradle.y - 0.16 &&
        ballY <= t.cradle.y + 0.18
      ) {
        phase = 'CRADLE';
        hasSeenCradle = true;
        ballY = t.cradle.y - 0.13;
        ballYSpring.snap(ballY);
        spawnBumpRipple(ballLane, t.cradle.y, PAL.brass, PAL.brassRgb);
        foley?.playBilliardClack(0.5);
        statusHint = 'Marble trapped behind the crescent brass lip';
        return;
      }

      // 4. Apron Drain
      if (ballY >= 5.52) {
        phase = 'DRAIN';
        resetTimer = 0.48;
        foley?.playPocketDrop();
        foley?.playResetSoft();
        statusHint = 'Drained to the lower apron';
      }
    }

    return {
      init(env) {
        foley = env?.foley || null;
        clearHold = 0;
        time = 0;
        loadTable(0);
      },

      resetRoom() {
        foley?.playResetSoft();
        loadTable(tableIdx);
      },

      onInput(evt) {
        if (!evt || evt.type !== 'noteOn') return;
        if (clearHold > 0 || advanceTimer > 0) return;

        const vel = evt.velocity ?? 78;
        const tier = evt.dynamicTier || (vel < 58 ? 'p' : vel <= 96 ? 'mf' : 'f');
        const dir = (evt.handZone || ((evt.normX ?? 0.5) < 0.48 ? 'L' : 'R')) === 'L' ? -1 : 1;

        if (phase === 'READY') {
          if (tier === 'p') {
            plungerSpring.kick(-7);
            foley?.playPinTumbler(false);
            statusHint = 'Tap medium or hard to fire the spring plunger';
            return;
          }
          plungerSpring.kick(-20);
          phase = 'LAUNCH';
          launchT = 0;
          foley?.playBilliardClack(0.85);
          statusHint = 'Riding the wood-rail arch';
          return;
        }

        if (phase === 'ROLLING' || phase === 'CRADLE') {
          if (tier === 'f') {
            triggerHardSlam();
          } else {
            nudgeSide(dir, tier);
          }
        }
      },

      update(dt) {
        const step = Math.min(dt, 0.05);
        time += step;

        if (slamCooldown > 0) {
          slamCooldown = Math.max(0, slamCooldown - step);
        }

        for (let i = 0; i < postFlash.length; i++) {
          if (postFlash[i] > 0) postFlash[i] = Math.max(0, postFlash[i] - step * 3.2);
        }

        for (let i = bumpRipples.length - 1; i >= 0; i--) {
          const rp = bumpRipples[i];
          rp.r = lerp(rp.r, rp.maxR, Math.min(1, step * 7.5));
          rp.alpha -= step * 2.1;
          if (rp.alpha <= 0) bumpRipples.splice(i, 1);
        }

        ballLaneSpring.update(step);
        ballYSpring.update(step);
        plungerSpring.update(step);
        bobSpring.update(step);
        cabinetKickX.update(step);
        cabinetKickY.update(step);

        if (clearHold > 0) {
          clearHold += step;
          if (clearHold >= 0.85) return { cleared: true };
          return null;
        }

        if (advanceTimer > 0) {
          advanceTimer -= step;
          if (advanceTimer <= 0) {
            loadTable(tableIdx + 1);
          }
          return null;
        }

        if (phase === 'LAUNCH') {
          const t = TABLES[tableIdx];
          launchT = Math.min(1, launchT + step / 0.36);
          // Smooth quadratic curve from right shooter lane (5.25, 4.75) through top arch (3.2, -0.1) to startLane
          const u = launchT;
          const inv = 1 - u;
          const px = inv * inv * 5.25 + 2 * inv * u * 3.5 + u * u * t.startLane;
          const py = inv * inv * 4.75 + 2 * inv * u * -0.15 + u * u * 0.62;
          ballLaneSpring.snap(px);
          ballYSpring.snap(py);

          if (launchT >= 1) {
            ballLane = t.startLane;
            ballY = 0.62;
            ballLaneSpring.snap(ballLane);
            ballYSpring.snap(ballY);
            phase = 'ROLLING';
            statusHint = 'Ball live on playfield';
          }
        } else if (phase === 'ROLLING') {
          resolveRollingStep(step);
        } else if (phase === 'POP') {
          const t = TABLES[tableIdx];
          popT = Math.min(1, popT + step / 0.32);
          const ease = 1 - Math.pow(1 - popT, 2);
          const lx = lerp(popFromLane, t.cradle.exitLane, ease);
          const ly = lerp(popFromY, t.cradle.exitY, popT) - Math.sin(popT * Math.PI) * 0.55;
          ballLaneSpring.snap(lx);
          ballYSpring.snap(ly);
          if (popT >= 1) {
            cradleCleared = true;
            ballLane = t.cradle.exitLane;
            ballY = t.cradle.exitY;
            ballLaneSpring.snap(ballLane);
            ballYSpring.snap(ballY);
            phase = 'ROLLING';
            statusHint = 'Nudge right into the mint jackpot';
          }
        } else if (phase === 'TILT' || phase === 'DRAIN') {
          if (phase === 'TILT') {
            ballY = Math.min(5.65, ballY + step * 3.8);
            ballYSpring.snap(ballY);
          }
          resetTimer -= step;
          if (resetTimer <= 0) {
            loadTable(tableIdx);
          }
        }

        return null;
      },

      render(ctx, w, h) {
        const t = TABLES[tableIdx];
        paintStageBackdrop(ctx, w, h, {
          spotX: w * 0.5,
          spotY: h * 0.46,
          spotR: Math.max(w, h) * 0.64,
          spotColor: 'rgba(138, 90, 54, 0.22)',
        });

        drawStageHeader(ctx, 26, 32, `${t.name} · ${statusHint}`, PAL.cream);
        drawStageDiamonds(ctx, w - 44, 32, TABLES.length, tableIdx, PAL.tangerine);

        // Cabinet geometry centered cleanly for both 640x400 and 1280x800
        const cabH = clamp(h - 110, 260, 560);
        const cabW = clamp(cabH * 0.72, 230, 410);
        const cabX = w * 0.5 - cabW * 0.5 + cabinetKickX.value;
        const cabY = h * 0.5 - cabH * 0.5 + 8 + cabinetKickY.value;

        // Playfield inner lane coordinates (lanes 0..4 plus shooter lane 5.25)
        const pfLeft = cabX + cabW * 0.13;
        const pfRight = cabX + cabW * 0.78;
        const laneW = (pfRight - pfLeft) / 4;
        const pfTop = cabY + cabH * 0.23;
        const pfBot = cabY + cabH * 0.90;
        const rowH = (pfBot - pfTop) / 5.6;

        const toPxX = (lane) => pfLeft + lane * laneW;
        const toPxY = (row) => pfTop + row * rowH;

        // Draw curved 1954 wood-rail cabinet & art-deco backglass arch
        drawWoodRailCabinet(ctx, cabX, cabY, cabW, cabH, tableIdx, phase === 'TILT', time);

        // Draw subtle lane guide grooves
        drawPlayfieldGrooves(ctx, pfLeft, pfTop, pfBot, laneW, cabX + cabW * 0.89);

        // Draw curved top arch wire & right-side shooter plunger
        drawShooterAndArch(ctx, pfLeft, pfTop, pfBot, cabX + cabW * 0.89, plungerSpring.value, phase === 'READY', time);

        // Draw glowing Mint Gobble-Hole target
        drawGobbleHole(
          ctx,
          toPxX(t.target.lane),
          toPxY(t.target.y),
          clamp(laneW * 0.42, 13, 21),
          t.target.label,
          phase === 'ADVANCE' || phase === 'CLEAR',
          time
        );

        // Draw horizontal crescent brass lip (Table 2)
        if (t.cradle) {
          drawBrassCradleLip(
            ctx,
            toPxX(t.cradle.lanes[0]) - laneW * 0.28,
            toPxX(t.cradle.lanes[t.cradle.lanes.length - 1]) + laneW * 0.28,
            toPxY(t.cradle.y),
            phase === 'CRADLE',
            cradleCleared,
            time
          );
        }

        // Draw brass rebound posts
        for (let i = 0; i < t.posts.length; i++) {
          const post = t.posts[i];
          drawBrassPost(
            ctx,
            toPxX(post.lane),
            toPxY(post.y),
            clamp(laneW * 0.30, 9, 15),
            postFlash[i] || 0
          );
        }

        // Draw impact ripples
        for (const rp of bumpRipples) {
          ctx.save();
          ctx.globalAlpha = clamp(rp.alpha, 0, 1);
          drawLightPool(ctx, toPxX(rp.lane), toPxY(rp.y), rp.r * 1.1, rp.rgbCsv, 0.22);
          ctx.beginPath();
          ctx.arc(toPxX(rp.lane), toPxY(rp.y), rp.r, 0, Math.PI * 2);
          strokeInk(ctx, rp.color, 1.5, 6);
          ctx.restore();
        }

        // Draw gleaming steel marble
        const bx = toPxX(ballLaneSpring.value);
        const by = toPxY(ballYSpring.value);
        drawSteelMarble(ctx, bx, by, clamp(laneW * 0.24, 7.5, 11.5), phase === 'TILT');

        // Draw prominent suspended Brass Plumb-Bob TILT Pendulum on the side bezel!
        const bobBoxX = Math.max(24, cabX - clamp(cabW * 0.34, 74, 128));
        const bobBoxY = cabY + cabH * 0.26;
        const bobBoxW = clamp(cabW * 0.27, 62, 106);
        const bobBoxH = cabH * 0.56;
        drawPlumbBobTiltAssembly(
          ctx,
          bobBoxX,
          bobBoxY,
          bobBoxW,
          bobBoxH,
          bobSpring.value,
          slamCooldown > 0,
          phase === 'TILT',
          time
        );

        // Select bottom caption without spoiling the f slam / TILT twist early!
        let activeCaption = t.caption;
        if (phase === 'TILT') {
          activeCaption = 'TILT! Double-slamming rattled the brass plumb-bob into its ring; try one crisp hard pop';
        } else if (tableIdx === 2) {
          activeCaption = hasSeenCradle || cradleCleared ? t.captionCradle : t.captionPre;
        }

        drawStageCaption(ctx, w, h, activeCaption, {
          color: phase === 'TILT' ? PAL.crimson : INK.chalkSoft,
          accent: phase === 'TILT' ? PAL.crimson : PAL.tangerine,
        });
      },

      getPianoSpec() {
        return {
          range: [48, 72],
          showVelocity: true,
          zones: [
            { fromNote: 48, toNote: 59, label: 'NUDGE LEFT', color: INK.cyan },
            { fromNote: 60, toNote: 72, label: 'NUDGE RIGHT', color: INK.amber },
          ],
        };
      },

      destroy() {},
    };
  },
};

// ---------------------------------------------------------------------------
// Nocturne Instrument Cinema v2 Cabinet & Mechanism Helpers
// ---------------------------------------------------------------------------

function drawWoodRailCabinet(ctx, x, y, w, h, tableIdx, isTilt, time) {
  const archR = w * 0.5;
  const bodyTop = y + h * 0.14;

  ctx.save();
  // Outer cabinet drop glow
  drawLightPool(
    ctx,
    x + w * 0.5,
    y + h * 0.5,
    w * 0.78,
    isTilt ? PAL.crimsonRgb : PAL.tangerineRgb,
    isTilt ? 0.24 : 0.12
  );

  // Curved 1954 wood-rail outer cabinet shell (continuous Bezier + rounded silhouette)
  ctx.beginPath();
  ctx.moveTo(x, y + h - 22);
  ctx.lineTo(x, bodyTop + 18);
  ctx.quadraticCurveTo(x, y, x + archR, y);
  ctx.quadraticCurveTo(x + w, y, x + w, bodyTop + 18);
  ctx.lineTo(x + w, y + h - 22);
  ctx.quadraticCurveTo(x + w, y + h, x + w - 22, y + h);
  ctx.lineTo(x + 22, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - 22);
  ctx.closePath();

  const cabGrad = ctx.createLinearGradient(x, y, x + w, y + h);
  cabGrad.addColorStop(0, 'rgba(26, 20, 18, 0.96)');
  cabGrad.addColorStop(0.5, 'rgba(13, 15, 22, 0.98)');
  cabGrad.addColorStop(1, 'rgba(22, 16, 14, 0.96)');
  ctx.fillStyle = cabGrad;
  ctx.fill();
  strokeInk(ctx, isTilt ? PAL.crimson : PAL.cream, 2.0, isTilt ? 12 : 6);

  // Inset walnut wood-rail double contour
  const inset = 10;
  ctx.beginPath();
  ctx.moveTo(x + inset, y + h - 22);
  ctx.lineTo(x + inset, bodyTop + 18);
  ctx.quadraticCurveTo(x + inset, y + inset, x + archR, y + inset);
  ctx.quadraticCurveTo(x + w - inset, y + inset, x + w - inset, bodyTop + 18);
  ctx.lineTo(x + w - inset, y + h - 22);
  ctx.quadraticCurveTo(x + w - inset, y + h - inset, x + w - 22, y + h - inset);
  ctx.lineTo(x + 22, y + h - inset);
  ctx.quadraticCurveTo(x + inset, y + h - inset, x + inset, y + h - 22);
  ctx.closePath();
  strokeInk(ctx, PAL.tangerine, 1.35, 4);

  // Art-deco backglass arch sunburst rays
  const archCx = x + w * 0.5;
  const archCy = y + h * 0.17;
  for (let r = -3; r <= 3; r++) {
    const ang = -Math.PI * 0.5 + r * 0.24;
    ctx.beginPath();
    ctx.moveTo(archCx + Math.cos(ang) * 14, archCy + Math.sin(ang) * 10);
    ctx.lineTo(archCx + Math.cos(ang) * (w * 0.38), archCy + Math.sin(ang) * (h * 0.13));
    strokeInk(ctx, 'rgba(244, 233, 210, 0.16)', 1.1, 0);
  }

  // Backglass glowing table score lamps (1, 2, 3) & TILT bulb
  for (let i = 0; i < 3; i++) {
    const lx = archCx + (i - 1) * 34;
    const ly = y + h * 0.105;
    const lit = i <= tableIdx;
    if (lit) drawLightPool(ctx, lx, ly, 18, PAL.tangerineRgb, 0.26);
    ctx.beginPath();
    ctx.arc(lx, ly, 8.5, 0, Math.PI * 2);
    ctx.fillStyle = lit ? 'rgba(255, 123, 59, 0.34)' : 'rgba(21, 26, 38, 0.8)';
    ctx.fill();
    strokeInk(ctx, lit ? PAL.cream : INK.slate, 1.3, lit ? 6 : 0);

    ctx.font = '600 9.5px "IBM Plex Mono", monospace';
    ctx.fillStyle = lit ? PAL.cream : INK.slate;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(String(i + 1), lx, ly + 0.5);
  }

  if (isTilt) {
    const blink = Math.sin(time * 22) > 0 ? 1 : 0.45;
    ctx.globalAlpha = blink;
    drawLightPool(ctx, archCx, archCy + 8, 44, PAL.crimsonRgb, 0.4);
    ctx.font = '700 13px "IBM Plex Mono", monospace';
    ctx.fillStyle = PAL.crimson;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('TILT', archCx, archCy + 8);
  }

  // Lower curved apron funnel at bottom of playfield
  const drainTopY = y + h * 0.86;
  ctx.beginPath();
  ctx.moveTo(x + 16, drainTopY - 22);
  ctx.quadraticCurveTo(x + w * 0.28, drainTopY + 14, x + w * 0.42, y + h - 22);
  ctx.moveTo(x + w * 0.79, drainTopY - 22);
  ctx.quadraticCurveTo(x + w * 0.62, drainTopY + 14, x + w * 0.52, y + h - 22);
  strokeInk(ctx, PAL.cream, 1.6, 3);

  ctx.restore();
}

function drawPlayfieldGrooves(ctx, pfLeft, pfTop, pfBot, laneW, shooterX) {
  ctx.save();
  for (let i = 0; i <= 4; i++) {
    const lx = pfLeft + i * laneW;
    ctx.beginPath();
    ctx.moveTo(lx, pfTop + 14);
    ctx.lineTo(lx, pfBot - 16);
    strokeInk(ctx, 'rgba(244, 233, 210, 0.10)', 1.0, 0);
  }
  // Right shooter-lane separator wall
  const wallX = shooterX - laneW * 0.45;
  ctx.beginPath();
  ctx.moveTo(wallX, pfTop + 26);
  ctx.lineTo(wallX, pfBot);
  strokeInk(ctx, 'rgba(244, 233, 210, 0.42)', 1.5, 2);
  ctx.restore();
}

function drawShooterAndArch(ctx, pfLeft, pfTop, pfBot, shooterX, plungerVal, isReady, time) {
  ctx.save();
  // Curved chrome guide wire across top arch
  ctx.beginPath();
  ctx.moveTo(shooterX, pfTop + 28);
  ctx.quadraticCurveTo(shooterX, pfTop - 16, pfLeft + (shooterX - pfLeft) * 0.45, pfTop - 16);
  ctx.quadraticCurveTo(pfLeft - 8, pfTop - 16, pfLeft - 8, pfTop + 22);
  strokeInk(ctx, 'rgba(244, 233, 210, 0.36)', 1.4, 2);

  // Coiled spring plunger inside right shooter lane
  const comp = clamp(plungerVal, -14, 10);
  const springTopY = pfBot - 44 - comp * 0.7;
  const springBotY = pfBot - 8;
  const coils = 7;

  ctx.beginPath();
  for (let c = 0; c <= coils; c++) {
    const t = c / coils;
    const sy = lerp(springTopY, springBotY, t);
    const sx = shooterX + (c % 2 === 0 ? -5.5 : 5.5);
    if (c === 0) ctx.moveTo(shooterX, sy);
    else ctx.lineTo(sx, sy);
  }
  strokeInk(ctx, isReady ? PAL.brass : PAL.cream, 1.5, isReady ? 6 : 0);

  // Plunger brass tip collar & bottom pull knob
  ctx.beginPath();
  ctx.arc(shooterX, springTopY - 2, 5.5, 0, Math.PI * 2);
  ctx.fillStyle = PAL.brass;
  ctx.fill();
  strokeInk(ctx, PAL.cream, 1.2, 4);

  if (isReady) {
    const pulse = Math.sin(time * 4) * 2;
    drawLightPool(ctx, shooterX, springTopY - 12, 20 + pulse, PAL.tangerineRgb, 0.25);
  }
  ctx.restore();
}

function drawGobbleHole(ctx, cx, cy, r, label, lit, time) {
  const pulse = Math.sin(time * 3.4) * 1.8;
  drawLightPool(ctx, cx, cy, r * (lit ? 3.4 : 2.3) + pulse, PAL.mintRgb, lit ? 0.42 : 0.24);

  ctx.save();
  // Outer brass bezel ring
  ctx.beginPath();
  ctx.arc(cx, cy, r + 4, 0, Math.PI * 2);
  fillLuminousShape(ctx, {
    cx,
    cy,
    radius: r + 4,
    strokeColor: PAL.mint,
    innerRgb: PAL.mintRgb,
    coreAlpha: 0.26,
    edgeAlpha: 0.04,
    lineWidth: 1.9,
    glow: 10,
  });

  // Recessed dark gobble pocket core
  ctx.beginPath();
  ctx.arc(cx, cy, r * 0.62, 0, Math.PI * 2);
  ctx.fillStyle = '#05070C';
  ctx.fill();
  strokeInk(ctx, PAL.cream, 1.3, 4);

  // Subtle target label tucked below the pocket
  ctx.font = '600 9px "IBM Plex Mono", monospace';
  ctx.fillStyle = PAL.mint;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';
  ctx.fillText(label, cx, cy + r + 8);
  ctx.restore();
}

function drawBrassCradleLip(ctx, x0, x1, y, caught, cleared, time) {
  const xm = (x0 + x1) * 0.5;
  const sag = caught ? 8 + Math.sin(time * 8) * 1.1 : 6;
  const color = caught ? PAL.tangerine : cleared ? PAL.mint : PAL.brass;
  const rgb = caught ? PAL.tangerineRgb : cleared ? PAL.mintRgb : PAL.brassRgb;

  drawLightPool(ctx, xm, y, 48, rgb, caught ? 0.28 : 0.14);

  ctx.save();
  // Curved U-shaped brass cradle bar
  ctx.beginPath();
  ctx.moveTo(x0, y - 10);
  ctx.quadraticCurveTo(x0 + 6, y + sag, xm, y + sag);
  ctx.quadraticCurveTo(x1 - 6, y + sag, x1, y - 10);
  strokeInk(ctx, color, 4.2, caught ? 10 : 5);

  // Inner cream highlight wire
  ctx.beginPath();
  ctx.moveTo(x0 + 3, y - 8);
  ctx.quadraticCurveTo(xm, y + sag - 1.5, x1 - 3, y - 8);
  strokeInk(ctx, PAL.cream, 1.2, 0);

  // Brass end-post caps
  for (const px of [x0, x1]) {
    ctx.beginPath();
    ctx.arc(px, y - 10, 4.5, 0, Math.PI * 2);
    ctx.fillStyle = PAL.brass;
    ctx.fill();
    strokeInk(ctx, PAL.cream, 1.2, 4);
  }
  ctx.restore();
}

function drawBrassPost(ctx, x, y, r, flash) {
  drawLightPool(
    ctx,
    x,
    y,
    r * (2.1 + flash * 1.2),
    flash > 0.1 ? PAL.tangerineRgb : PAL.brassRgb,
    0.16 + flash * 0.28
  );

  ctx.save();
  // Outer tangerine rubber bumper ring
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  fillLuminousShape(ctx, {
    cx: x,
    cy: y,
    radius: r,
    strokeColor: flash > 0.1 ? PAL.cream : PAL.tangerine,
    innerRgb: PAL.tangerineRgb,
    coreAlpha: 0.34 + flash * 0.35,
    edgeAlpha: 0.08,
    lineWidth: 1.8,
    glow: 6 + flash * 8,
  });

  // Inner brass cap screw
  ctx.beginPath();
  ctx.arc(x, y, r * 0.42, 0, Math.PI * 2);
  ctx.fillStyle = PAL.brass;
  ctx.fill();
  strokeInk(ctx, PAL.cream, 1.1, 0);
  ctx.restore();
}

function drawSteelMarble(ctx, x, y, r, isTilt) {
  drawLightPool(
    ctx,
    x,
    y,
    r * 2.5,
    isTilt ? PAL.crimsonRgb : PAL.creamRgb,
    isTilt ? 0.32 : 0.22
  );

  ctx.save();
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  const grad = ctx.createRadialGradient(x - r * 0.35, y - r * 0.35, 1, x, y, r);
  grad.addColorStop(0, '#FFFFFF');
  grad.addColorStop(0.45, PAL.cream);
  grad.addColorStop(1, '#3B4254');
  ctx.fillStyle = grad;
  ctx.fill();
  strokeInk(ctx, isTilt ? PAL.crimson : PAL.cream, 1.4, 6);
  ctx.restore();
}

function drawPlumbBobTiltAssembly(ctx, x, y, w, h, bobVal, armed, isTilt, time) {
  const cx = x + w * 0.5;
  const pivotY = y + 26;
  const wireLen = Math.max(66, h * 0.62);
  const ringY = pivotY + wireLen;
  const ringR = clamp(w * 0.24, 12, 20);

  ctx.save();
  // Cutout curved housing frame on the cabinet bezel
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 14);
  ctx.fillStyle = 'rgba(9, 13, 22, 0.88)';
  ctx.fill();
  strokeInk(ctx, isTilt ? PAL.crimson : armed ? PAL.tangerine : INK.dim, 1.5, isTilt ? 10 : 4);

  // Brass top suspension bracket
  ctx.beginPath();
  ctx.moveTo(cx - 14, pivotY - 4);
  ctx.lineTo(cx + 14, pivotY - 4);
  ctx.lineTo(cx + 6, pivotY + 3);
  ctx.lineTo(cx - 6, pivotY + 3);
  ctx.closePath();
  ctx.fillStyle = PAL.brass;
  ctx.fill();
  strokeInk(ctx, PAL.cream, 1.1, 2);

  // Circular brass TILT contact ring around the lower tip
  drawLightPool(
    ctx,
    cx,
    ringY,
    ringR * 1.9,
    isTilt ? PAL.crimsonRgb : armed ? PAL.tangerineRgb : PAL.brassRgb,
    isTilt ? 0.36 : armed ? 0.22 : 0.09
  );
  ctx.beginPath();
  ctx.ellipse(cx, ringY, ringR, ringR * 0.42, 0, 0, Math.PI * 2);
  strokeInk(ctx, isTilt ? PAL.crimson : armed ? PAL.tangerine : PAL.brass, 2.0, armed || isTilt ? 8 : 2);

  // Swinging plumb-bob pendulum angle driven by SmoothSpring
  const maxSwingRad = 0.48;
  const angle = clamp(bobVal * 0.045, -maxSwingRad, maxSwingRad);
  const tipX = cx + Math.sin(angle) * wireLen;
  const tipY = pivotY + Math.cos(angle) * wireLen;

  // Fine steel suspension wire
  ctx.beginPath();
  ctx.moveTo(cx, pivotY + 2);
  ctx.lineTo(tipX, tipY - 12);
  strokeInk(ctx, PAL.cream, 1.2, 0);

  // Faceted heavy brass plumb-bob cone
  ctx.save();
  ctx.translate(tipX, tipY - 4);
  ctx.rotate(-angle);
  ctx.beginPath();
  ctx.moveTo(0, -14);
  ctx.lineTo(8.5, -2);
  ctx.lineTo(0, 14);
  ctx.lineTo(-8.5, -2);
  ctx.closePath();

  const bobGrad = ctx.createLinearGradient(-8, -10, 8, 10);
  bobGrad.addColorStop(0, PAL.cream);
  bobGrad.addColorStop(0.5, PAL.brass);
  bobGrad.addColorStop(1, '#9E6E1F');
  ctx.fillStyle = bobGrad;
  ctx.fill();
  strokeInk(ctx, isTilt ? PAL.crimson : PAL.cream, 1.4, 5);
  ctx.restore();

  // Diegetic engraved TILT label
  ctx.font = '600 10px "IBM Plex Mono", monospace';
  ctx.fillStyle = isTilt ? PAL.crimson : armed ? PAL.tangerine : PAL.cream;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const labelText = isTilt ? 'TILT!' : armed ? 'ARMED' : 'TILT';
  ctx.fillText(labelText, cx, y + h - 16);

  if (armed && !isTilt) {
    const warnAlpha = 0.4 + Math.sin(time * 14) * 0.3;
    ctx.globalAlpha = warnAlpha;
    ctx.beginPath();
    ctx.arc(cx, ringY, ringR + 5, 0, Math.PI * 2);
    strokeInk(ctx, PAL.tangerine, 1.1, 4);
  }

  ctx.restore();
}
