// worlds/ch04_016_relativityStairwell.js — #016 RELATIVITY STAIRWELL (Chapter 04 • Twist World!)
// Nocturne Instrument Cinema v2: Suspended obsidian-and-chalk Escher monoliths inside a celestial
// armillary observatory dome.
// Undocumented Twist: Stepping onto a Gyroscopic Gravity Arch flips your lantern-bearer upside-down
// beneath the stone slab — vertically inverting your diamond keys (Black keys step downward; White keys step upward)!

import {
  INK,
  SmoothSpring,
  paintStageBackdrop,
  drawLightPool,
  fillLuminousShape,
  strokeInk,
  drawStageDiamonds,
  drawStageCaption,
} from '../engine/lineArt.js';

const NORMAL_DELTA = {
  UL: [-1, 0],
  UR: [0, -1],
  DL: [0, 1],
  DR: [1, 0],
};

// Vertical inversion when hanging upside-down beneath the slabs!
const INVERTED_DIR = {
  UL: 'DL',
  UR: 'DR',
  DL: 'UL',
  DR: 'UR',
};

const CHAMBERS = [
  {
    start: [2, 2],
    goal: [0, 0],
    arches: ['0,2'],
    tiles: [
      [2, 2],
      [1, 2],
      [0, 2], // Arch flips gravity! Then press White DR twice to glide UR to [0,1] -> [0,0]!
      [0, 1],
      [0, 0],
    ],
  },
  {
    start: [3, 1],
    goal: [1, 0],
    arches: ['1,1', '1,3'],
    tiles: [
      [3, 1],
      [2, 1],
      [1, 1], // Arch 1: flips upside-down!
      [1, 2],
      [1, 3], // Arch 2: flips back upright!
      [0, 3],
      [0, 2],
      [0, 1],
      [1, 0],
      [0, 0],
    ],
  },
];

export const relativityStairwellWorld = {
  id: '016_relativity_stairwell',
  number: 16,
  chapter: 4,
  slotInChapter: 4,
  title: 'RELATIVITY STAIRWELL',
  subtitle: 'Inverted Celestial Monoliths',
  normalizationMode: 'LOCAL_RELATIVE',
  pacing: 'untimed',

  create() {
    let foley = null;
    let chIdx = 0;
    let pu = 0;
    let pv = 0;
    const uSpring = new SmoothSpring(0, 210, 22);
    const vSpring = new SmoothSpring(0, 210, 22);
    const orientSpring = new SmoothSpring(1, 180, 18); // +1 upright, -1 inverted!
    const domeAngle = new SmoothSpring(0, 90, 16);

    let inverted = false;
    let stepCount = 0;
    let voidTimer = 0;
    let recoilDir = [0, 0];
    let pulseRings = [];
    let advanceTimer = 0;
    let clearHold = 0;
    let time = 0;

    function loadChamber(idx) {
      chIdx = idx;
      const c = CHAMBERS[idx];
      [pu, pv] = c.start;
      uSpring.snap(pu);
      vSpring.snap(pv);
      inverted = false;
      orientSpring.snap(1);
      domeAngle.snap(0);
      stepCount = 0;
      voidTimer = 0;
      recoilDir = [0, 0];
      pulseRings = [];
      advanceTimer = 0;
    }

    function hasTile(c, u, v) {
      return c.tiles.some(([tu, tv]) => tu === u && tv === v);
    }

    return {
      init(env) {
        foley = env.foley;
        clearHold = 0;
        time = 0;
        loadChamber(0);
      },

      resetRoom() {
        foley.playResetSoft();
        loadChamber(chIdx);
      },

      onInput(evt) {
        if (evt.type !== 'noteOn' || voidTimer > 0 || advanceTimer > 0 || clearHold > 0) return;
        const rawDir = evt.diamondDir;
        if (!rawDir) return;

        // THE UNDOCUMENTED TWIST: Gravity inversion flips Up <-> Down keys!
        const effectiveDir = inverted ? INVERTED_DIR[rawDir] : rawDir;
        const [du, dv] = NORMAL_DELTA[effectiveDir];
        const nextU = pu + du;
        const nextV = pv + dv;

        const ch = CHAMBERS[chIdx];
        if (!hasTile(ch, nextU, nextV)) {
          // Gentle ledge recoil without wiping room progress so exploring upside-down feels fair & tactile!
          voidTimer = 0.2;
          recoilDir = [du, dv];
          foley.playResetSoft();
          return;
        }

        pu = nextU;
        pv = nextV;
        uSpring.target = pu;
        vSpring.target = pv;
        stepCount++;

        const key = `${pu},${pv}`;
        if (ch.arches.includes(key)) {
          inverted = !inverted;
          orientSpring.target = inverted ? -1 : 1;
          domeAngle.target += Math.PI * 0.5;
          pulseRings.push({ u: pu, v: pv, r: 10, alpha: 1, color: INK.magenta });
          foley.playGravityFlip();
        } else {
          foley.playStairStep(inverted, stepCount);
        }

        if (pu === ch.goal[0] && pv === ch.goal[1]) {
          pulseRings.push({ u: pu, v: pv, r: 12, alpha: 1, color: INK.amber });
          if (chIdx + 1 < CHAMBERS.length) {
            advanceTimer = 0.48;
          } else {
            clearHold = 0.01;
            foley.playWorldStinger('tabletop');
          }
        }
      },

      update(dt) {
        time += dt;
        uSpring.update(dt);
        vSpring.update(dt);
        orientSpring.update(dt);
        domeAngle.update(dt);

        if (voidTimer > 0) voidTimer = Math.max(0, voidTimer - dt);

        for (let i = pulseRings.length - 1; i >= 0; i--) {
          const pr = pulseRings[i];
          pr.r += dt * 130;
          pr.alpha -= dt * 1.8;
          if (pr.alpha <= 0) pulseRings.splice(i, 1);
        }

        if (advanceTimer > 0) {
          advanceTimer -= dt;
          if (advanceTimer <= 0) loadChamber(chIdx + 1);
        }

        if (clearHold > 0) {
          clearHold += dt;
          if (clearHold >= 0.85) return { cleared: true };
        }
        return null;
      },

      render(ctx, w, h) {
        const ch = CHAMBERS[chIdx];

        // Nocturne Celestial Observatory Backdrop (shifts lighting temperature on gravity inversion!)
        paintStageBackdrop(ctx, w, h, {
          spotY: inverted ? h * 0.62 : h * 0.38,
          spotColor: inverted ? 'rgba(92, 38, 76, 0.30)' : 'rgba(30, 58, 92, 0.28)',
        });

        const cx = w * 0.5;
        const cy = h * 0.48;
        const ringR = Math.min(w, h) * 0.42;

        // Rotating Astronomical Armillary Rings in Deep Background
        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate(domeAngle.value + time * 0.03);
        ctx.beginPath();
        ctx.arc(0, 0, ringR, 0, Math.PI * 2);
        ctx.ellipse(0, 0, ringR * 0.96, ringR * 0.36, 0.35, 0, Math.PI * 2);
        ctx.ellipse(0, 0, ringR * 0.96, ringR * 0.36, -0.35, 0, Math.PI * 2);
        for (let t = 0; t < 24; t++) {
          const a = (t / 24) * Math.PI * 2;
          ctx.moveTo(Math.cos(a) * (ringR - 6), Math.sin(a) * (ringR - 6));
          ctx.lineTo(Math.cos(a) * (ringR + 6), Math.sin(a) * (ringR + 6));
        }
        strokeInk(ctx, inverted ? 'rgba(255, 51, 133, 0.16)' : INK.faint, 1.15, 0);
        ctx.restore();

        // Double Engraved Observatory Frame
        ctx.beginPath();
        ctx.rect(28, 24, w - 56, h - 48);
        strokeInk(ctx, inverted ? 'rgba(255, 176, 56, 0.28)' : INK.dim, 1.2, 0);

        const tw = Math.min(72, w * 0.066);
        const th = tw * 0.52;
        const slabThick = 24;
        const ox = w * 0.5;
        const oy = h * 0.34;

        const project = (u, v) => ({
          x: ox + (u - v) * tw,
          y: oy + (u + v) * th,
        });

        const sorted = [...ch.tiles].sort((a, b) => a[0] + a[1] - (b[0] + b[1]));

        // If hanging upside-down beneath the architecture, draw figure's underside silhouette & lantern glow!
        // Wait: draw slabs back-to-front, and draw the pilgrim in proper depth order with their slab!
        for (const [u, v] of sorted) {
          const { x: sx, y: sy } = project(u, v);
          const isArch = ch.arches.includes(`${u},${v}`);
          const isGoal = u === ch.goal[0] && v === ch.goal[1];
          const isCurrent = u === pu && v === pv;

          // Underside Gravity Glow when inverted
          if (inverted && isCurrent) {
            drawLightPool(ctx, sx, sy + slabThick + 18, tw * 1.2, '255, 176, 56', 0.28);
          }

          // Left & Right Chiselled Monolith Depth Faces
          ctx.beginPath();
          ctx.moveTo(sx - tw, sy);
          ctx.lineTo(sx, sy + th);
          ctx.lineTo(sx, sy + th + slabThick);
          ctx.lineTo(sx - tw, sy + slabThick);
          ctx.closePath();
          ctx.fillStyle = inverted ? '#181422' : '#0D1320';
          ctx.fill();
          strokeInk(ctx, inverted ? INK.amber : INK.slate, 1.3, 0);

          ctx.beginPath();
          ctx.moveTo(sx + tw, sy);
          ctx.lineTo(sx, sy + th);
          ctx.lineTo(sx, sy + th + slabThick);
          ctx.lineTo(sx + tw, sy + slabThick);
          ctx.closePath();
          ctx.fillStyle = inverted ? '#120E1A' : '#080C15';
          ctx.fill();
          strokeInk(ctx, inverted ? 'rgba(255, 176, 56, 0.65)' : INK.dim, 1.3, 0);

          // Top Isometric Obsidian Slab Face + Inset Architectural Hairline
          ctx.beginPath();
          ctx.moveTo(sx, sy - th);
          ctx.lineTo(sx + tw, sy);
          ctx.lineTo(sx, sy + th);
          ctx.lineTo(sx - tw, sy);
          ctx.closePath();
          ctx.fillStyle = isCurrent && !inverted ? 'rgba(36, 230, 248, 0.14)' : '#101726';
          ctx.fill();
          strokeInk(
            ctx,
            isGoal ? INK.amber : !inverted ? INK.chalkSoft : INK.slate,
            isCurrent ? 1.9 : 1.4,
            isCurrent && !inverted ? 6 : 0
          );

          // Inset slab bevel
          const ins = 0.76;
          ctx.beginPath();
          ctx.moveTo(sx, sy - th * ins);
          ctx.lineTo(sx + tw * ins, sy);
          ctx.lineTo(sx, sy + th * ins);
          ctx.lineTo(sx - tw * ins, sy);
          ctx.closePath();
          strokeInk(ctx, INK.faint, 1.0, 0);

          // Twin-Ring Gyroscopic Gravity Arch (extends above AND below the slab!)
          if (isArch) {
            drawLightPool(ctx, sx, sy + slabThick * 0.4, tw * 0.9, '255, 51, 133', 0.22);
            ctx.beginPath();
            ctx.ellipse(sx, sy - 6, tw * 0.34, th * 0.95, 0, Math.PI, Math.PI * 2);
            ctx.ellipse(sx, sy + slabThick + 6, tw * 0.34, th * 0.95, 0, 0, Math.PI);
            strokeInk(ctx, INK.magenta, 2.0, 10);

            // Equatorial Möbius ring
            ctx.beginPath();
            ctx.ellipse(sx, sy, tw * 0.42, th * 0.42, 0, 0, Math.PI * 2);
            strokeInk(ctx, INK.amber, 1.3, 5);
          }

          // Celestial Astrolabe Beacon at Goal
          if (isGoal) {
            const lift = Math.sin(time * 3.4) * 3;
            const gy = inverted ? sy + slabThick + 22 - lift : sy - 20 + lift;
            drawLightPool(ctx, sx, gy, 34, '255, 176, 56', 0.28);
            ctx.beginPath();
            ctx.moveTo(sx, gy - 12);
            ctx.lineTo(sx + 9, gy);
            ctx.lineTo(sx, gy + 12);
            ctx.lineTo(sx - 9, gy);
            ctx.closePath();
            fillLuminousShape(ctx, {
              cx: sx,
              cy: gy,
              radius: 16,
              strokeColor: INK.amber,
              innerRgb: '255, 176, 56',
              coreAlpha: 0.42,
              edgeAlpha: 0.1,
              lineWidth: 1.8,
              glow: 12,
            });
          }
        }

        // Pulse Shockwaves on Flip / Goal
        for (const pr of pulseRings) {
          const pt = project(pr.u, pr.v);
          ctx.save();
          ctx.globalAlpha = Math.max(0, pr.alpha);
          ctx.beginPath();
          ctx.ellipse(pt.x, pt.y, pr.r, pr.r * 0.55, 0, 0, Math.PI * 2);
          strokeInk(ctx, pr.color, 1.8, 10);
          ctx.restore();
        }

        // Smooth Spring-Animated Cloaked Lantern-Bearer (Upright on Top OR Hanging Beneath!)
        const recoilAmt = voidTimer > 0 ? Math.sin((voidTimer / 0.2) * Math.PI) * 0.22 : 0;
        const animU = uSpring.value + recoilDir[0] * recoilAmt;
        const animV = vSpring.value + recoilDir[1] * recoilAmt;
        const figPt = project(animU, animV);
        const orient = orientSpring.value; // +1 upright, -1 inverted
        const anchorOffsetY = orient >= 0 ? -3 * orient : slabThick + 6 * -orient;

        drawLanternPilgrim(ctx, figPt.x, figPt.y + anchorOffsetY, orient, time);

        drawStageDiamonds(ctx, w - 44, 42, CHAMBERS.length, chIdx, INK.magenta);

        let captionText =
          chIdx === 0
            ? 'Use the arrowed keys below to guide the bearer to the amber beacon. Watch for gravity flips.'
            : 'Follow the ridge and arches to reach the beacon on the far side.';
        let captionAccent = INK.cyan;
        if (voidTimer > 0) {
          captionText = 'Stone ledge. Step back onto the monoliths.';
          captionAccent = INK.magenta;
        } else if (advanceTimer > 0) {
          captionText = 'Beacon reached. Entering the next stairwell.';
          captionAccent = INK.amber;
        } else if (clearHold > 0) {
          captionText = 'Both celestial beacons lit.';
          captionAccent = INK.amber;
        } else if (inverted) {
          captionText = 'Walking upside down. Your upward and downward keys are swapped.';
          captionAccent = INK.amber;
        }

        drawStageCaption(ctx, w, h, captionText, {
          color: INK.chalkSoft,
          accent: captionAccent,
        });
      },

      getPianoSpec() {
        const arrows = {};
        const inv = typeof inverted === 'boolean' && inverted;
        for (const base of [48, 60]) {
          arrows[base + 1] = inv ? '↘' : '↖';
          arrows[base + 3] = inv ? '↙' : '↗';
          arrows[base + 0] = inv ? '↗' : '↙';
          arrows[base + 2] = inv ? '↖' : '↘';
        }
        return {
          range: [48, 72],
          arrows,
          leftNote: inv ? 'FLIPPED ARROWS' : 'NORMAL ARROWS',
        };
      },

      destroy() {},
    };
  },
};

function drawLanternPilgrim(ctx, x, y, orientScale, time) {
  const isInverted = orientScale < 0;
  const col = isInverted ? INK.amber : INK.cyan;
  const rgb = isInverted ? '255, 176, 56' : '36, 230, 248';

  ctx.save();
  ctx.translate(x, y);
  ctx.scale(1, orientScale);

  // Warm/Cool Lantern Halo held out in front
  const lx = 13 + Math.sin(time * 3.5) * 1.5;
  const ly = -18;
  drawLightPool(ctx, lx, ly, 32, rgb, 0.28);

  // Cloaked silhouette mantle
  ctx.beginPath();
  ctx.moveTo(0, -30);
  ctx.quadraticCurveTo(10, -14, 11, 0);
  ctx.lineTo(-11, 0);
  ctx.quadraticCurveTo(-10, -14, 0, -30);
  ctx.closePath();
  ctx.fillStyle = isInverted ? 'rgba(28, 18, 10, 0.94)' : 'rgba(10, 20, 30, 0.94)';
  ctx.fill();
  strokeInk(ctx, col, 1.8, 8);

  // Hooded head & outstretched lantern staff
  ctx.beginPath();
  ctx.arc(0, -35, 5.2, 0, Math.PI * 2);
  ctx.fillStyle = '#090D16';
  ctx.fill();
  strokeInk(ctx, INK.chalk, 1.6, 4);

  ctx.beginPath();
  ctx.moveTo(5, -21);
  ctx.lineTo(lx, ly - 4);
  strokeInk(ctx, INK.chalkSoft, 1.3, 0);

  ctx.beginPath();
  ctx.arc(lx, ly, 3.2, 0, Math.PI * 2);
  ctx.fillStyle = col;
  ctx.fill();

  ctx.restore();
}
