// worlds/ch08_032_shadowPuppetry.js — #032 SHADOW PUPPETRY (Chapter 08 • Slot 4 Twist)
// Nocturne Instrument Cinema v2: Javanese Wayang Backlit Parchment Shadow Screen.
// Palette: Lamp Saffron (#FFBE42) • Shadow Indigo (#4B66B8) • Ember Crimson (#EB4B68) on #05070C.
// Input Grammar (MIRROR_SYMMETRY + Skewed Prism Twist):
//   - Hold 2 keys simultaneously (leftNote < axisD, rightNote > axisD) for 0.42s to lock
//     both articulated shadow puppet arms into the glowing golden stencil.
//   - Scene 0 (Classic Mirror, skew = 0): targets [2, 2], [5, 5].
//   - Scene 1 (Cracked Prism Lens, skew = +1): right shadow shifts +1 higher -> [2, 3], [5, 6].
//   - Scene 2 (Grand Wayang Finale, skew = -1): right shadow shifts -1 closer -> [3, 2], [6, 5].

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
  saffron: '#FFBE42',
  saffronRgb: '255, 190, 66',
  indigo: '#4B66B8',
  indigoRgb: '75, 102, 184',
  crimson: '#EB4B68',
  crimsonRgb: '235, 75, 104',
  teakDark: '#16110D',
  teakMid: '#4A3322',
  parchmentGlow: 'rgba(255, 190, 66, 0.16)',
};

const HOLD_LOCK_SEC = 0.42;

const SCENES = [
  {
    id: 'classic_mirror',
    label: 'Scene 1: Twin Lamp Mirror',
    skew: 0,
    poses: [
      { leftD: 2, rightD: 2, name: 'Lotus Spread' },
      { leftD: 5, rightD: 5, name: 'Garuda Span' },
    ],
  },
  {
    id: 'cracked_prism',
    label: 'Scene 2: Cracked Prism Lens',
    skew: 1,
    poses: [
      { leftD: 2, rightD: 3, name: 'Refracted Lotus' },
      { leftD: 5, rightD: 6, name: 'Prism Garuda' },
    ],
  },
  {
    id: 'wayang_finale',
    label: 'Scene 3: Inverted Prism Finale',
    skew: -1,
    poses: [
      { leftD: 3, rightD: 2, name: 'Inward Crescent' },
      { leftD: 6, rightD: 5, name: 'Eclipse Wings' },
    ],
  },
];

function noteNameForOffset(axisD, offset) {
  const names = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
  const note = axisD + offset;
  const pc = ((note % 12) + 12) % 12;
  return names[pc];
}

function isBlackOffset(dist) {
  const pc = ((2 + dist) % 12 + 12) % 12;
  return pc === 1 || pc === 3 || pc === 6 || pc === 8 || pc === 10;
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

// Compute articulated arm joint positions (shoulder -> elbow -> wrist -> fingertips)
// for a given side (-1 = left, +1 = right) and semitone distance (0.5 .. 7.5).
function computeArmKinematics(side, distVal, shoulderX, shoulderY, armScale) {
  const d = clamp(distVal, 0.4, 7.6);
  const t = clamp((d - 1) / 6, -0.1, 1.12);

  // Sweep wrist outward and gently upward with distance from D
  const reachX = armScale * lerp(0.32, 1.06, t);
  const liftY = armScale * (lerp(0.28, -0.34, t) - Math.sin(t * Math.PI) * 0.14);

  const wristX = shoulderX + side * reachX;
  const wristY = shoulderY + liftY;

  // Expressive Wayang elbow drop behind/below the wrist-shoulder chord
  const elbowX = lerp(shoulderX, wristX, 0.46) - side * armScale * 0.04;
  const elbowY = lerp(shoulderY, wristY, 0.52) + armScale * lerp(0.22, 0.14, t);

  const handAngle = Math.atan2(wristY - elbowY, wristX - elbowX) - side * 0.24;
  const tipX = wristX + Math.cos(handAngle) * (armScale * 0.2);
  const tipY = wristY + Math.sin(handAngle) * (armScale * 0.2);

  return {
    shoulderX,
    shoulderY,
    elbowX,
    elbowY,
    wristX,
    wristY,
    tipX,
    tipY,
    handAngle,
  };
}

export const shadowPuppetryWorld = {
  id: '032_shadow_puppetry',
  number: 32,
  chapter: 8,
  slotInChapter: 4,
  title: 'SHADOW PUPPETRY',
  subtitle: 'Backlit Wayang Screen',
  normalizationMode: 'MIRROR_SYMMETRY',
  pacing: 'untimed',

  create() {
    let foley = null;
    let sceneIdx = 0;
    let poseIdx = 0;
    let holdTimer = 0;
    let poseLocked = false;
    let advanceTimer = 0;
    let clearHold = 0;
    let time = 0;
    let lockFlash = 0;

    const leftArmSpring = new SmoothSpring(0.8, 175, 19);
    const rightArmSpring = new SmoothSpring(0.8, 175, 19);
    const lockHaloSpring = new SmoothSpring(0, 190, 20);
    const prismSwingSpring = new SmoothSpring(0, 120, 14);
    const puppetBreathSpring = new SmoothSpring(0, 140, 17);

    function currentScene() {
      return SCENES[sceneIdx];
    }

    function currentPose() {
      return SCENES[sceneIdx].poses[poseIdx];
    }

    function loadScenePose(sIdx, pIdx, resetSprings = false) {
      sceneIdx = sIdx;
      poseIdx = pIdx;
      holdTimer = 0;
      poseLocked = false;
      advanceTimer = 0;
      lockFlash = 0;
      lockHaloSpring.snap(0);
      prismSwingSpring.target = SCENES[sIdx].skew;
      if (resetSprings) {
        leftArmSpring.snap(0.8);
        rightArmSpring.snap(0.8);
        prismSwingSpring.snap(SCENES[sIdx].skew);
      }
      puppetBreathSpring.kick(2.2);
    }

    function analyzeHeldArms(frame, axisD) {
      const notes = frame?.sortedNotes || [];
      const leftNotes = [];
      const rightNotes = [];
      for (const n of notes) {
        if (n < axisD) leftNotes.push(n);
        else if (n > axisD) rightNotes.push(n);
      }

      const hasCenter = frame?.heldNotes?.has(axisD) || false;
      const curLeftD = leftNotes.length > 0 ? axisD - leftNotes[leftNotes.length - 1] : null;
      const curRightD = rightNotes.length > 0 ? rightNotes[0] - axisD : null;

      const pose = currentPose();
      const exactPair =
        leftNotes.length === 1 &&
        rightNotes.length === 1 &&
        !hasCenter &&
        curLeftD === pose.leftD &&
        curRightD === pose.rightD;

      return {
        leftNotes,
        rightNotes,
        curLeftD,
        curRightD,
        exactPair,
      };
    }

    return {
      init(env) {
        foley = env?.foley || null;
        clearHold = 0;
        time = 0;
        loadScenePose(0, 0, true);
      },

      resetRoom() {
        foley?.playResetSoft();
        loadScenePose(sceneIdx, 0, false);
      },

      onInput(evt, frame) {
        if (clearHold > 0 || poseLocked || advanceTimer > 0) return;
        if (evt.type !== 'noteOn') return;
        const axisD = frame?.mirrorAxisD ?? 62;
        const dist = Math.abs(evt.note - axisD);
        foley?.playWoodCheckerJump(Math.min(6, dist));
        puppetBreathSpring.kick(evt.note < axisD ? -1.4 : 1.4);
      },

      update(dt, frame) {
        const step = Math.min(dt, 0.05);
        time += step;

        leftArmSpring.update(step);
        rightArmSpring.update(step);
        lockHaloSpring.update(step);
        prismSwingSpring.update(step);
        puppetBreathSpring.update(step);

        if (lockFlash > 0) lockFlash = Math.max(0, lockFlash - step * 1.8);

        if (clearHold > 0) {
          clearHold += step;
          if (clearHold >= 1.38) return { cleared: true };
          return null;
        }

        if (advanceTimer > 0) {
          advanceTimer -= step;
          if (advanceTimer <= 0) {
            const scene = currentScene();
            if (poseIdx + 1 < scene.poses.length) {
              loadScenePose(sceneIdx, poseIdx + 1, false);
            } else if (sceneIdx + 1 < SCENES.length) {
              loadScenePose(sceneIdx + 1, 0, false);
              foley?.playCrownKing();
            } else {
              clearHold = 0.01;
              foley?.playWorldStinger('tabletop');
            }
          }
          return null;
        }

        const axisD = frame?.mirrorAxisD ?? 62;
        const pose = currentPose();
        const held = analyzeHeldArms(frame, axisD);

        leftArmSpring.target = held.curLeftD !== null ? clamp(held.curLeftD, 0.6, 7.5) : 0.8;
        rightArmSpring.target = held.curRightD !== null ? clamp(held.curRightD, 0.6, 7.5) : 0.8;

        if (held.exactPair) {
          holdTimer += step;
          lockHaloSpring.target = clamp(holdTimer / HOLD_LOCK_SEC, 0, 1);
          if (holdTimer >= HOLD_LOCK_SEC) {
            holdTimer = HOLD_LOCK_SEC;
            poseLocked = true;
            lockFlash = 1.0;
            lockHaloSpring.snap(1.0);
            puppetBreathSpring.kick(5.0);
            foley?.playFossilPickup();
            advanceTimer = 0.62;
          }
        } else {
          holdTimer = Math.max(0, holdTimer - step * 3.0);
          lockHaloSpring.target = clamp(holdTimer / HOLD_LOCK_SEC, 0, 1);
        }

        return null;
      },

      render(ctx, w, h, frame) {
        const axisD = frame?.mirrorAxisD ?? 62;
        const scene = currentScene();
        const pose = currentPose();
        const held = analyzeHeldArms(frame, axisD);
        const holdProgress = clamp(holdTimer / HOLD_LOCK_SEC, 0, 1);

        paintStageBackdrop(ctx, w, h, {
          spotX: w * 0.5,
          spotY: h * 0.45,
          spotR: Math.max(w, h) * 0.6,
          spotColor: 'rgba(110, 74, 24, 0.28)',
        });

        // --- WAYANG KELIR SCREEN DIMENSIONS ---
        const screenW = clamp(w * 0.82, 460, 860);
        const screenH = clamp(h * 0.66, 230, 460);
        const screenX = (w - screenW) * 0.5;
        const screenY = clamp((h - screenH) * 0.46, 54, 128);
        const cx = screenX + screenW * 0.5;
        const lampY = screenY + screenH * 0.22;

        // Carved teak frame & backlit saffron parchment
        drawWayangScreen(ctx, screenX, screenY, screenW, screenH, cx, lampY, scene.skew, prismSwingSpring.value, lockFlash, time);

        // --- STENCIL TARGETS & ARTICULATED SHADOW PUPPET ---
        const puppetBaseY = screenY + screenH - 18;
        const shoulderY = screenY + screenH * 0.54;
        const shoulderSpan = clamp(screenW * 0.042, 18, 30);
        const armScale = clamp(Math.min(screenW * 0.25, screenH * 0.44), 92, 188);

        const leftTargetKin = computeArmKinematics(-1, pose.leftD, cx - shoulderSpan, shoulderY, armScale);
        const rightTargetKin = computeArmKinematics(1, pose.rightD, cx + shoulderSpan, shoulderY, armScale);

        const leftActiveKin = computeArmKinematics(-1, leftArmSpring.value, cx - shoulderSpan, shoulderY, armScale);
        const rightActiveKin = computeArmKinematics(1, rightArmSpring.value, cx + shoulderSpan, shoulderY, armScale);

        // Refracted prism rays guiding the eye when skew !== 0
        if (scene.skew !== 0) {
          drawPrismRefractionGuide(ctx, cx, lampY, rightTargetKin, scene.skew, time);
        }

        // Golden target stencils on the parchment
        drawArmStencil(ctx, -1, leftTargetKin, held.curLeftD === pose.leftD || poseLocked, time);
        drawArmStencil(ctx, 1, rightTargetKin, held.curRightD === pose.rightD || poseLocked, time);

        // Wayang Shadow Puppet Silhouette + Bamboo Control Rods
        drawWayangPuppet(ctx, {
          cx,
          puppetBaseY,
          shoulderSpan,
          shoulderY,
          screenBottomY: screenY + screenH - 8,
          leftKin: leftActiveKin,
          rightKin: rightActiveKin,
          leftMatched: held.curLeftD === pose.leftD || poseLocked,
          rightMatched: held.curRightD === pose.rightD || poseLocked,
          holdProgress,
          poseLocked,
          lockFlash,
          breath: puppetBreathSpring.value,
          time,
        });

        // --- TOP HEADER & STAGE DIAMONDS ---
        drawStageHeader(
          ctx,
          28,
          32,
          `${scene.label}  |  Pose ${poseIdx + 1}/${scene.poses.length}: ${pose.name}`,
          PAL.saffron
        );
        drawStageDiamonds(ctx, w - 44, 32, SCENES.length, sceneIdx, PAL.saffron);

        // --- WAYANG BAMBOO KEY RAIL ABOVE CAPTION ---
        const railY = Math.min(h - 56, screenY + screenH + 22);
        drawWayangKeyRail(ctx, cx, railY, clamp(screenW * 0.72, 320, 560), axisD, pose, scene.skew, frame, held);

        // --- BOTTOM PLAIN-ENGLISH CAPTION ---
        let caption = '';
        if (poseLocked) {
          caption = 'Silhouette locked. Watch the next shadow stencil.';
        } else if (held.exactPair) {
          caption = 'Hold steady as the lamp locks the silhouette.';
        } else if (scene.skew === 0) {
          caption = 'Hold matching mirror keys around D to align the shadow silhouette.';
        } else if (scene.skew > 0) {
          caption = 'The cracked lens shifts the right shadow one step. Adjust your right hand.';
        } else {
          caption = 'The prism flips inward. Shift your right hand one step closer to D.';
        }

        drawStageCaption(ctx, w, h, caption, {
          color: held.exactPair || poseLocked ? PAL.saffron : INK.chalkSoft,
          accent: scene.skew !== 0 ? 'rgba(235, 75, 104, 0.45)' : 'rgba(255, 190, 66, 0.42)',
        });
      },

      destroy() {},
    };
  },
};

// ============================================================================
// WAYANG KELIR SCREEN, OIL LAMP & CRACKED PRISM LENS
// ============================================================================

function drawWayangScreen(ctx, x, y, w, h, cx, lampY, skew, prismVal, lockFlash, time) {
  ctx.save();

  // Soft outer wood frame shadow
  traceRoundedPath(ctx, x - 14, y - 12, w + 28, h + 24, 14);
  ctx.fillStyle = PAL.teakDark;
  ctx.fill();
  strokeInk(ctx, PAL.teakMid, 2.2, 0);

  // Carved inner brass & teak molding
  traceRoundedPath(ctx, x - 6, y - 5, w + 12, h + 10, 9);
  ctx.fillStyle = '#0D0B09';
  ctx.fill();
  strokeInk(ctx, 'rgba(255, 190, 66, 0.45)', 1.4, 0);

  // Backlit saffron parchment screen surface
  traceRoundedPath(ctx, x, y, w, h, 6);
  const grad = ctx.createRadialGradient(cx, lampY + 26, 14, cx, lampY + 40, Math.max(w, h) * 0.62);
  grad.addColorStop(0, `rgba(255, 190, 66, ${0.26 + lockFlash * 0.14})`);
  grad.addColorStop(0.5, 'rgba(255, 160, 48, 0.11)');
  grad.addColorStop(1, 'rgba(26, 20, 32, 0.72)');
  ctx.fillStyle = grad;
  ctx.fill();
  strokeInk(ctx, PAL.saffron, 1.8, lockFlash > 0.2 ? 12 : 5);

  // Carved corner scroll filigree
  const corners = [
    [x, y, 1, 1],
    [x + w, y, -1, 1],
    [x, y + h, 1, -1],
    [x + w, y + h, -1, -1],
  ];
  for (const [kx, ky, sx, sy] of corners) {
    ctx.beginPath();
    ctx.moveTo(kx + sx * 4, ky + sy * 22);
    ctx.quadraticCurveTo(kx + sx * 6, ky + sy * 6, kx + sx * 22, ky + sy * 4);
    ctx.moveTo(kx + sx * 10, ky + sy * 16);
    ctx.arc(kx + sx * 12, ky + sy * 12, 4, 0, Math.PI * 1.4);
    strokeInk(ctx, 'rgba(255, 190, 66, 0.55)', 1.3, 0);
  }

  // Faint D-axis mirror cord down the center of the parchment
  ctx.beginPath();
  ctx.moveTo(cx, y + 12);
  ctx.lineTo(cx, y + h - 12);
  strokeInk(ctx, 'rgba(255, 190, 66, 0.24)', 1.1, 0);

  // Blencong hanging oil lamp & flickering flame
  drawLightPool(ctx, cx, lampY, Math.min(w, h) * 0.42, PAL.saffronRgb, 0.24 + lockFlash * 0.14);

  ctx.beginPath();
  ctx.moveTo(cx, y);
  ctx.lineTo(cx, lampY - 14);
  strokeInk(ctx, PAL.saffron, 1.5, 0);

  // Winged brass lamp cradle
  ctx.beginPath();
  ctx.moveTo(cx - 24, lampY - 4);
  ctx.quadraticCurveTo(cx, lampY + 12, cx + 24, lampY - 4);
  ctx.quadraticCurveTo(cx + 12, lampY - 12, cx, lampY - 14);
  ctx.quadraticCurveTo(cx - 12, lampY - 12, cx - 24, lampY - 4);
  ctx.closePath();
  ctx.fillStyle = '#1C140A';
  ctx.fill();
  strokeInk(ctx, PAL.saffron, 1.6, 6);

  // Flickering oil flame
  const flicker = Math.sin(time * 9.5) * 1.6;
  ctx.beginPath();
  ctx.moveTo(cx, lampY - 14);
  ctx.bezierCurveTo(cx - 6, lampY - 22, cx - 3 + flicker, lampY - 30, cx + flicker * 0.5, lampY - 35);
  ctx.bezierCurveTo(cx + 4 + flicker, lampY - 30, cx + 6, lampY - 22, cx, lampY - 14);
  ctx.fillStyle = 'rgba(255, 190, 66, 0.72)';
  ctx.fill();
  strokeInk(ctx, INK.chalk, 1.1, 8);

  // Cracked Prism Lens on right beam when skewed (Scenes 1 & 2)
  if (skew !== 0 || Math.abs(prismVal) > 0.05) {
    const px = cx + 46;
    const py = lampY + 28;
    const tilt = prismVal * 0.28;

    drawLightPool(ctx, px, py, 64, PAL.crimsonRgb, 0.18);

    ctx.save();
    ctx.translate(px, py);
    ctx.rotate(tilt);

    // Suspension cord
    ctx.beginPath();
    ctx.moveTo(0, -18);
    ctx.lineTo(0, -48);
    strokeInk(ctx, 'rgba(235, 75, 104, 0.6)', 1.1, 0);

    // Faceted prism crystal
    ctx.beginPath();
    ctx.moveTo(-14, -14);
    ctx.lineTo(14, -18);
    ctx.lineTo(18, 12);
    ctx.lineTo(-10, 18);
    ctx.closePath();
    fillLuminousShape(ctx, {
      cx: 0,
      cy: 0,
      radius: 24,
      strokeColor: PAL.crimson,
      innerRgb: PAL.indigoRgb,
      coreAlpha: 0.34,
      edgeAlpha: 0.1,
      lineWidth: 1.7,
      glow: 8,
    });

    // Visible crystal fracture line across the prism
    ctx.beginPath();
    ctx.moveTo(-11, -5);
    ctx.lineTo(-1, 1);
    ctx.lineTo(5, -4);
    ctx.lineTo(14, 6);
    strokeInk(ctx, PAL.saffron, 1.3, 4);

    // Skew badge (+1 / -1) tucked cleanly beside prism
    ctx.font = '600 10px "IBM Plex Mono", monospace';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = PAL.crimson;
    ctx.fillText(skew > 0 ? '+1 right' : '-1 right', 24, 0);
    ctx.restore();
  }

  // Banana-trunk (debog) lower stage rail
  ctx.beginPath();
  ctx.moveTo(x + 8, y + h - 10);
  ctx.lineTo(x + w - 8, y + h - 10);
  strokeInk(ctx, 'rgba(255, 190, 66, 0.42)', 2.4, 0);

  ctx.restore();
}

function drawPrismRefractionGuide(ctx, cx, lampY, rightTargetKin, skew, time) {
  const px = cx + 52;
  const py = lampY + 32;
  const pulse = 0.24 + 0.08 * Math.sin(time * 4.0);

  ctx.save();
  ctx.setLineDash([5, 5]);
  ctx.beginPath();
  ctx.moveTo(cx + 12, lampY + 4);
  ctx.lineTo(px, py);
  ctx.lineTo(rightTargetKin.wristX, rightTargetKin.wristY);
  strokeInk(ctx, skew > 0 ? `rgba(235, 75, 104, ${pulse + 0.16})` : `rgba(75, 102, 184, ${pulse + 0.22})`, 1.4, 4);
  ctx.setLineDash([]);
  ctx.restore();
}

// ============================================================================
// STENCIL TARGETS & ARTICULATED WAYANG PUPPET SILHOUETTE
// ============================================================================

function drawArmStencil(ctx, side, kin, isMatched, time) {
  const pulse = 0.65 + 0.2 * Math.sin(time * 3.8);
  const strokeCol = isMatched ? PAL.saffron : `rgba(255, 190, 66, ${pulse})`;

  ctx.save();
  ctx.setLineDash(isMatched ? [] : [4, 4]);

  // Ghosted forearm & hand stencil line
  ctx.beginPath();
  ctx.moveTo(kin.shoulderX, kin.shoulderY);
  ctx.lineTo(kin.elbowX, kin.elbowY);
  ctx.lineTo(kin.wristX, kin.wristY);
  ctx.lineTo(kin.tipX, kin.tipY);
  strokeInk(ctx, strokeCol, isMatched ? 2.2 : 1.5, isMatched ? 8 : 3);
  ctx.setLineDash([]);

  // Golden target ring at wrist socket
  drawLightPool(ctx, kin.wristX, kin.wristY, isMatched ? 28 : 20, PAL.saffronRgb, isMatched ? 0.34 : 0.18);
  ctx.beginPath();
  ctx.arc(kin.wristX, kin.wristY, isMatched ? 11 : 9, 0, Math.PI * 2);
  ctx.fillStyle = isMatched ? 'rgba(255, 190, 66, 0.28)' : 'rgba(255, 190, 66, 0.08)';
  ctx.fill();
  strokeInk(ctx, PAL.saffron, isMatched ? 2.0 : 1.5, isMatched ? 10 : 4);

  // Delicate Wayang fan-finger target silhouette
  for (const spread of [-0.28, 0, 0.28]) {
    const a = kin.handAngle + spread;
    ctx.beginPath();
    ctx.moveTo(kin.wristX, kin.wristY);
    ctx.lineTo(kin.wristX + Math.cos(a) * 16, kin.wristY + Math.sin(a) * 16);
    strokeInk(ctx, strokeCol, 1.2, 0);
  }
  ctx.restore();
}

function drawWayangPuppet(ctx, opts) {
  const {
    cx,
    puppetBaseY,
    shoulderSpan,
    shoulderY,
    screenBottomY,
    leftKin,
    rightKin,
    leftMatched,
    rightMatched,
    holdProgress,
    poseLocked,
    lockFlash,
    breath,
    time,
  } = opts;

  ctx.save();
  const sway = breath * 0.45 + Math.sin(time * 1.4) * 1.2;

  // Central bamboo support spine (cempurit) anchored in the bottom stage rail
  ctx.beginPath();
  ctx.moveTo(cx, screenBottomY);
  ctx.lineTo(cx, shoulderY - 38);
  strokeInk(ctx, 'rgba(255, 190, 66, 0.5)', 2.0, 0);

  // Ornate Wayang Gunungan / Torso & Sarong Silhouette
  ctx.save();
  ctx.translate(cx + sway * 0.4, 0);

  // Lower flared sarong (kain) & waist sash
  ctx.beginPath();
  ctx.moveTo(-11, shoulderY + 34);
  ctx.bezierCurveTo(-24, shoulderY + 62, -32, puppetBaseY - 22, -26, puppetBaseY - 4);
  ctx.quadraticCurveTo(0, puppetBaseY + 4, 26, puppetBaseY - 4);
  ctx.bezierCurveTo(32, puppetBaseY - 22, 24, shoulderY + 62, 11, shoulderY + 34);
  ctx.closePath();
  ctx.fillStyle = 'rgba(13, 17, 30, 0.94)';
  ctx.fill();
  strokeInk(ctx, poseLocked ? PAL.saffron : PAL.indigo, 1.9, poseLocked ? 10 : 4);

  // Inner filigree folds on sarong
  for (const s of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(s * 5, shoulderY + 40);
    ctx.quadraticCurveTo(s * 14, shoulderY + 72, s * 16, puppetBaseY - 10);
    strokeInk(ctx, 'rgba(255, 190, 66, 0.32)', 1.1, 0);
  }

  // Torso & flared Wayang shoulder cape (badong)
  ctx.beginPath();
  ctx.moveTo(-shoulderSpan - 6, shoulderY - 6);
  ctx.quadraticCurveTo(0, shoulderY - 18, shoulderSpan + 6, shoulderY - 6);
  ctx.bezierCurveTo(shoulderSpan + 10, shoulderY + 14, 14, shoulderY + 26, 11, shoulderY + 36);
  ctx.lineTo(-11, shoulderY + 36);
  ctx.bezierCurveTo(-14, shoulderY + 26, -shoulderSpan - 10, shoulderY + 14, -shoulderSpan - 6, shoulderY - 6);
  ctx.closePath();
  ctx.fillStyle = '#0B0F1D';
  ctx.fill();
  strokeInk(ctx, poseLocked ? PAL.saffron : PAL.indigo, 2.0, poseLocked ? 12 : 5);

  // Tiered Javanese crown (makota) & head profile
  ctx.beginPath();
  ctx.arc(0, shoulderY - 24, 11, 0, Math.PI * 2);
  ctx.fillStyle = '#0B0F1D';
  ctx.fill();
  strokeInk(ctx, PAL.saffron, 1.6, 4);

  ctx.beginPath();
  ctx.moveTo(-12, shoulderY - 28);
  ctx.bezierCurveTo(-16, shoulderY - 42, -6, shoulderY - 56, 0, shoulderY - 62);
  ctx.bezierCurveTo(6, shoulderY - 56, 16, shoulderY - 42, 12, shoulderY - 28);
  ctx.closePath();
  ctx.fillStyle = '#111629';
  ctx.fill();
  strokeInk(ctx, PAL.saffron, 1.6, 6);

  // Lock progress arc around puppet heart / solar plexus
  if (holdProgress > 0.02 || poseLocked) {
    const prog = poseLocked ? 1 : holdProgress;
    ctx.beginPath();
    ctx.arc(0, shoulderY + 12, 16, -Math.PI * 0.5, -Math.PI * 0.5 + prog * Math.PI * 2);
    strokeInk(ctx, PAL.saffron, 2.6, 10);
  }
  ctx.restore();

  // Articulated Left & Right Puppet Arms + Bamboo Control Rods (tuding)
  const arms = [
    { kin: leftKin, matched: leftMatched, side: -1 },
    { kin: rightKin, matched: rightMatched, side: 1 },
  ];

  for (const { kin, matched, side } of arms) {
    const rim = poseLocked || matched ? PAL.saffron : PAL.indigo;

    // Bamboo control rod (tuding) extending down from wrist to below stage rail
    ctx.beginPath();
    ctx.moveTo(kin.wristX, kin.wristY);
    ctx.lineTo(kin.wristX + side * 10, screenBottomY + 8);
    strokeInk(ctx, matched ? 'rgba(255, 190, 66, 0.72)' : 'rgba(92, 102, 125, 0.52)', 1.5, 0);

    // Upper arm + forearm sculpted shadow silhouette
    ctx.beginPath();
    ctx.moveTo(kin.shoulderX, kin.shoulderY - 4);
    ctx.lineTo(kin.elbowX, kin.elbowY - 4);
    ctx.lineTo(kin.wristX, kin.wristY - 2.5);
    ctx.lineTo(kin.wristX, kin.wristY + 2.5);
    ctx.lineTo(kin.elbowX, kin.elbowY + 5);
    ctx.lineTo(kin.shoulderX, kin.shoulderY + 5);
    ctx.closePath();
    ctx.fillStyle = 'rgba(11, 15, 29, 0.94)';
    ctx.fill();
    strokeInk(ctx, rim, 1.8, matched ? 9 : 4);

    // Articulated brass elbow & wrist pin joints
    for (const [jx, jy, jr] of [
      [kin.shoulderX, kin.shoulderY, 4.2],
      [kin.elbowX, kin.elbowY, 4.0],
      [kin.wristX, kin.wristY, 3.6],
    ]) {
      ctx.beginPath();
      ctx.arc(jx, jy, jr, 0, Math.PI * 2);
      ctx.fillStyle = '#181410';
      ctx.fill();
      strokeInk(ctx, PAL.saffron, 1.3, 0);
    }

    // Stylized Wayang elongated hand & curved fingers
    ctx.beginPath();
    ctx.moveTo(kin.wristX, kin.wristY);
    ctx.quadraticCurveTo(
      lerp(kin.wristX, kin.tipX, 0.5) - side * 5,
      lerp(kin.wristY, kin.tipY, 0.5) - 6,
      kin.tipX,
      kin.tipY
    );
    ctx.quadraticCurveTo(
      lerp(kin.wristX, kin.tipX, 0.5) + side * 4,
      lerp(kin.wristY, kin.tipY, 0.5) + 4,
      kin.wristX,
      kin.wristY
    );
    ctx.fillStyle = '#0B0F1D';
    ctx.fill();
    strokeInk(ctx, rim, 1.6, matched ? 8 : 2);
  }

  if (lockFlash > 0.1) {
    drawLightPool(ctx, cx, shoulderY, 150 * lockFlash, PAL.saffronRgb, 0.25 * lockFlash);
  }

  ctx.restore();
}

// ============================================================================
// DIEGETIC WAYANG KEY RAIL
// ============================================================================

function drawWayangKeyRail(ctx, cx, y, width, axisD, pose, skew, frame, held) {
  const maxDist = 7;
  const stepW = width / (maxDist * 2 + 1);

  ctx.save();
  for (let offset = -maxDist; offset <= maxDist; offset++) {
    const absD = Math.abs(offset);
    const isAxis = offset === 0;
    const isLeftTarget = offset === -pose.leftD;
    const isRightTarget = offset === pose.rightD;
    const isTarget = isLeftTarget || isRightTarget;
    const isBlack = !isAxis && isBlackOffset(absD);
    const note = axisD + offset;
    const isHeld = frame?.heldNotes?.has(note) || false;
    const isMatched =
      (isLeftTarget && held.curLeftD === pose.leftD) ||
      (isRightTarget && held.curRightD === pose.rightD);

    const kx = cx + offset * stepW;
    const ky = isBlack ? y - 8 : y + 2;
    const kw = isBlack ? stepW * 0.62 : stepW * 0.78;
    const kh = isBlack ? 12 : 15;

    traceRoundedPath(ctx, kx - kw * 0.5, ky - kh * 0.5, kw, kh, 3.5);
    if (isAxis) {
      ctx.fillStyle = 'rgba(255, 190, 66, 0.18)';
    } else if (isMatched) {
      ctx.fillStyle = 'rgba(255, 190, 66, 0.34)';
    } else if (isTarget) {
      ctx.fillStyle = isRightTarget && skew !== 0 ? 'rgba(235, 75, 104, 0.24)' : 'rgba(255, 190, 66, 0.18)';
    } else if (isHeld) {
      ctx.fillStyle = 'rgba(75, 102, 184, 0.36)';
    } else {
      ctx.fillStyle = isBlack ? 'rgba(10, 12, 20, 0.94)' : 'rgba(18, 20, 30, 0.78)';
    }
    ctx.fill();

    let border = 'rgba(92, 102, 125, 0.4)';
    if (isAxis) border = PAL.saffron;
    else if (isMatched) border = PAL.saffron;
    else if (isRightTarget && skew !== 0) border = PAL.crimson;
    else if (isTarget) border = PAL.saffron;
    else if (isHeld) border = PAL.indigo;

    strokeInk(ctx, border, isTarget || isHeld || isAxis ? 1.5 : 1.0, isMatched ? 6 : 0);

    if (isAxis || isTarget || isHeld) {
      ctx.font = '600 8.5px "IBM Plex Mono", monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = isMatched || isAxis ? INK.chalk : INK.chalkSoft;
      ctx.fillText(noteNameForOffset(axisD, offset), kx, ky + 0.5);
    }
  }
  ctx.restore();
}
