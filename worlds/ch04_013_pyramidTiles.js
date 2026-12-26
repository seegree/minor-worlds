// worlds/ch04_013_pyramidTiles.js — #013 SUNKEN SANCTUARY (Chapter 04 • Onboarding Micro-Story)
// Nocturne Instrument Cinema v2: Zero hatch stripes. Smooth translucent crystal-amber pillar illumination,
// inner sacred geometry facets, lantern glow pools, and rippling midnight monsoon tidewater.

import {
  INK,
  seeded,
  SmoothSpring,
  paintStageBackdrop,
  drawLightPool,
  fillLuminousShape,
  strokeInk,
  traceStrataCurve,
  drawStageDiamonds,
  drawStageCaption,
} from '../engine/lineArt.js';

const DIR_DELTA = {
  UL: [-1, 0],
  UR: [0, -1],
  DL: [0, 1],
  DR: [1, 0],
};

const SANCTUARIES = [
  {
    caption: 'Use the arrowed black keys to hop up and white keys to hop down. Light every pillar.',
    start: [1, 1],
    tiles: [
      { u: 0, v: 0, coats: 1 },
      { u: 1, v: 0, coats: 1 },
      { u: 0, v: 1, coats: 1 },
      { u: 1, v: 1, coats: 1 },
    ],
  },
  {
    caption: 'Plan a path across all six pillars without stepping off into the water.',
    start: [0, 0],
    tiles: [
      { u: 0, v: 0, coats: 1 },
      { u: 1, v: 0, coats: 1 },
      { u: 0, v: 1, coats: 1 },
      { u: 2, v: 0, coats: 1 },
      { u: 1, v: 1, coats: 1 },
      { u: 0, v: 2, coats: 1 },
    ],
  },
  {
    caption: 'Magenta-ringed pillars need two landings to light.',
    start: [1, 2],
    tiles: [
      { u: 0, v: 0, coats: 2 },
      { u: 1, v: 0, coats: 1 },
      { u: 2, v: 0, coats: 1 },
      { u: 0, v: 1, coats: 1 },
      { u: 2, v: 1, coats: 1 },
      { u: 0, v: 2, coats: 1 },
      { u: 1, v: 2, coats: 1 },
      { u: 2, v: 2, coats: 1 },
    ],
  },
];

export const pyramidTilesWorld = {
  id: '013_pyramid_tiles',
  number: 13,
  chapter: 4,
  slotInChapter: 1,
  title: 'SUNKEN SANCTUARY',
  subtitle: 'Flooded Wireframe Pillars',
  normalizationMode: 'LOCAL_RELATIVE',
  pacing: 'untimed',

  create() {
    let foley = null;
    let stageIdx = 0;
    let pu = 0;
    let pv = 0;
    const uSpring = new SmoothSpring(0, 210, 22);
    const vSpring = new SmoothSpring(0, 210, 22);
    let tileMap = new Map();
    let ripples = [];
    let fallTimer = 0;
    let advanceTimer = 0;
    let clearHold = 0;
    let hopArc = 0;
    let lastDir = null;
    let lastDirFade = 0;
    let time = 0;

    function loadSanctuary(idx) {
      stageIdx = idx;
      const s = SANCTUARIES[idx];
      [pu, pv] = s.start;
      uSpring.snap(pu);
      vSpring.snap(pv);
      tileMap = new Map();
      for (const t of s.tiles) tileMap.set(`${t.u},${t.v}`, t.coats);
      const startKey = `${pu},${pv}`;
      if (tileMap.has(startKey)) {
        tileMap.set(startKey, Math.max(0, tileMap.get(startKey) - 1));
      }
      ripples = [{ u: pu, v: pv, r: 14, alpha: 0.9, color: INK.amber }];
      fallTimer = 0;
      advanceTimer = 0;
      hopArc = 1;
    }

    return {
      init(env) {
        foley = env.foley;
        clearHold = 0;
        time = 0;
        loadSanctuary(0);
      },

      resetRoom() {
        foley.playResetSoft();
        loadSanctuary(stageIdx);
      },

      onInput(evt) {
        if (evt.type !== 'noteOn' || fallTimer > 0 || advanceTimer > 0 || clearHold > 0) return;
        const dir = evt.diamondDir;
        if (!dir) return;

        lastDir = dir;
        lastDirFade = 0.7;
        const [du, dv] = DIR_DELTA[dir];
        pu += du;
        pv += dv;
        uSpring.target = pu;
        vSpring.target = pv;
        hopArc = 1;

        const key = `${pu},${pv}`;
        if (!tileMap.has(key)) {
          fallTimer = 0.52;
          ripples.push({ u: pu, v: pv, r: 10, alpha: 1, color: INK.cyan });
          foley.playWaterBallast(false);
          return;
        }

        const rem = tileMap.get(key);
        const alreadyLit = rem === 0;
        if (rem > 0) tileMap.set(key, rem - 1);
        const newRem = tileMap.get(key);

        ripples.push({
          u: pu,
          v: pv,
          r: 16,
          alpha: 0.95,
          color: newRem === 0 ? INK.amber : INK.magenta,
        });

        let litCount = 0;
        let allLit = true;
        for (const v of tileMap.values()) {
          if (v === 0) litCount++;
          else allLit = false;
        }
        foley.playPyramidHop(litCount, alreadyLit);

        if (allLit) {
          if (stageIdx + 1 < SANCTUARIES.length) {
            advanceTimer = 0.44;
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
        if (hopArc > 0) hopArc = Math.max(0, hopArc - dt * 5.2);
        if (lastDirFade > 0) lastDirFade = Math.max(0, lastDirFade - dt * 2);

        for (let i = ripples.length - 1; i >= 0; i--) {
          const rp = ripples[i];
          rp.r += dt * 78;
          rp.alpha -= dt * 1.1;
          if (rp.alpha <= 0) ripples.splice(i, 1);
        }

        if (advanceTimer > 0) {
          advanceTimer -= dt;
          if (advanceTimer <= 0) loadSanctuary(stageIdx + 1);
        }
        if (fallTimer > 0) {
          fallTimer -= dt;
          if (fallTimer <= 0) loadSanctuary(stageIdx);
        }
        if (clearHold > 0) {
          clearHold += dt;
          if (clearHold >= 0.85) return { cleared: true };
        }
        return null;
      },

      render(ctx, w, h) {
        const sanc = SANCTUARIES[stageIdx];
        paintStageBackdrop(ctx, w, h, {
          spotY: h * 0.42,
          spotColor: 'rgba(24, 62, 88, 0.28)',
        });

        // Diagonal Slate Monsoon Rain Streaks
        ctx.beginPath();
        for (let i = 0; i < 40; i++) {
          const rx = ((seeded(i * 7.1) * w + time * 95) % (w + 120)) - 60;
          const ry = (seeded(i * 13.3) * h + time * 340) % h;
          ctx.moveTo(rx, ry);
          ctx.lineTo(rx - 7, ry + 22);
        }
        strokeInk(ctx, INK.faint, 1.1, 0);

        const tw = Math.min(68, w * 0.062);
        const th = tw * 0.56;
        const ox = w * 0.5;
        const oy = h * 0.35;
        const waterBaseY = oy + th * 4.4;

        // Distant Sunken Temple Colonnade Arches & Twin Lotus Braziers in Monsoon Mist
        const archSpan = Math.min(540, w * 0.68);
        const archLeft = w * 0.5 - archSpan * 0.5;
        const archBaseY = waterBaseY;
        ctx.beginPath();
        for (let a = 0; a < 5; a++) {
          const aw = archSpan / 5;
          const ax0 = archLeft + a * aw + 6;
          const ax1 = archLeft + (a + 1) * aw - 6;
          const acx = (ax0 + ax1) * 0.5;
          const archTop = oy - 64 + Math.abs(a - 2) * 14;
          ctx.moveTo(ax0, archBaseY);
          ctx.lineTo(ax0, archTop + 26);
          ctx.quadraticCurveTo(acx, archTop, ax1, archTop + 26);
          ctx.lineTo(ax1, archBaseY);
        }
        strokeInk(ctx, 'rgba(92, 102, 125, 0.26)', 1.2, 0);

        for (const side of [-1, 1]) {
          const bx = w * 0.5 + side * (archSpan * 0.48);
          const by = waterBaseY - 18;
          const flk = Math.sin(time * 5.2 + side) * 2;
          drawLightPool(ctx, bx, by - 14, 38, '255, 176, 56', 0.2);
          ctx.beginPath();
          ctx.moveTo(bx - 10, waterBaseY + 8);
          ctx.lineTo(bx - 6, by);
          ctx.lineTo(bx + 6, by);
          ctx.lineTo(bx + 10, waterBaseY + 8);
          ctx.moveTo(bx - 13, by);
          ctx.quadraticCurveTo(bx, by + 8, bx + 13, by);
          strokeInk(ctx, INK.slate, 1.3, 0);
          ctx.beginPath();
          ctx.moveTo(bx - 5, by - 2);
          ctx.quadraticCurveTo(bx + flk, by - 16, bx + 5, by - 2);
          ctx.closePath();
          ctx.fillStyle = INK.amberWash;
          ctx.fill();
          strokeInk(ctx, INK.amber, 1.3, 6);
        }

        for (let line = 0; line < 4; line++) {
          const wy = waterBaseY + line * 28 + Math.sin(time * 1.6 + line) * 3;
          traceStrataCurve(ctx, w * 0.08, w * 0.92, wy, 5, line + 11, 32);
          strokeInk(ctx, line === 0 ? INK.slate : INK.dim, line === 0 ? 1.4 : 1.0, 0);
        }

        for (const rp of ripples) {
          const rx = ox + (rp.u - rp.v) * tw;
          const ry = oy + (rp.u + rp.v) * th + 54;
          ctx.save();
          ctx.globalAlpha = Math.max(0, rp.alpha * 0.65);
          ctx.beginPath();
          ctx.ellipse(rx, ry, rp.r, rp.r * 0.42, 0, 0, Math.PI * 2);
          strokeInk(ctx, rp.color, 1.4, 6);
          ctx.restore();
        }

        const sorted = [...sanc.tiles].sort((a, b) => a.u + a.v - (b.u + b.v));
        for (const t of sorted) {
          const sx = ox + (t.u - t.v) * tw;
          const sy = oy + (t.u + t.v) * th;
          const rem = tileMap.get(`${t.u},${t.v}`) ?? 0;
          const colHeight = 68 + (3 - Math.min(3, t.u + t.v)) * 18;
          drawLuminousPillar(ctx, sx, sy, tw * 0.92, th * 0.92, colHeight, rem, time);
        }

        const ax = ox + (uSpring.value - vSpring.value) * tw;
        const jumpLift = Math.sin(hopArc * Math.PI) * 32;
        const sinkDrop = fallTimer > 0 ? (0.52 - fallTimer) * 220 : 0;
        const ay = oy + (uSpring.value + vSpring.value) * th - jumpLift + sinkDrop;

        if (fallTimer === 0 || fallTimer > 0.12) {
          drawLanternBearer(ctx, ax, ay, time);
        }

        drawWireframeCompass(ctx, w - 74, h - 64, lastDir, lastDirFade);
        drawStageDiamonds(ctx, w - 58, 34, SANCTUARIES.length, stageIdx, INK.amber);

        let captionText = sanc.caption;
        let captionAccent = INK.amber;
        if (fallTimer > 0) {
          captionText = 'Stepped off the pillars. Resetting the sanctuary.';
          captionAccent = INK.cyan;
        } else if (advanceTimer > 0) {
          captionText = 'All pillars lit. Moving to the next sanctuary.';
          captionAccent = INK.amber;
        } else if (clearHold > 0) {
          captionText = 'Every sanctuary pillar is lit.';
          captionAccent = INK.amber;
        }

        drawStageCaption(ctx, w, h, captionText, {
          color: INK.chalkSoft,
          accent: captionAccent,
        });
      },

      getPianoSpec() {
        const arrows = {};
        for (const base of [48, 60]) {
          arrows[base + 1] = '↖';
          arrows[base + 3] = '↗';
          arrows[base + 0] = '↙';
          arrows[base + 2] = '↘';
        }
        return { range: [48, 72], arrows, leftNote: 'BLACK: UP  WHITE: DN' };
      },

      destroy() {},
    };
  },
};

function drawLuminousPillar(ctx, x, y, tw, th, dh, rem, time) {
  const isLit = rem === 0;
  const isSealed = rem === 2;
  const primary = isLit ? INK.amber : isSealed ? INK.magenta : INK.cyan;
  const innerColor = isLit ? 'rgba(255, 176, 56, 0.28)' : 'rgba(36, 230, 248, 0.20)';

  if (isLit) {
    drawLightPool(ctx, x, y, tw * 1.4, '255, 176, 56', 0.22);
  }

  // Dark crystal silhouette body
  ctx.beginPath();
  ctx.moveTo(x, y - th);
  ctx.lineTo(x + tw, y);
  ctx.lineTo(x + tw, y + dh);
  ctx.lineTo(x, y + th + dh);
  ctx.lineTo(x - tw, y + dh);
  ctx.lineTo(x - tw, y);
  ctx.closePath();
  ctx.fillStyle = 'rgba(6, 9, 16, 0.88)';
  ctx.fill();

  if (isLit) {
    // Smooth graded translucent top face & warm side-face shading (ZERO orange stripes!)
    ctx.beginPath();
    ctx.moveTo(x, y - th);
    ctx.lineTo(x + tw, y);
    ctx.lineTo(x, y + th);
    ctx.lineTo(x - tw, y);
    ctx.closePath();
    fillLuminousShape(ctx, {
      cx: x,
      cy: y,
      radius: tw,
      strokeColor: INK.amber,
      innerRgb: '255, 176, 56',
      coreAlpha: 0.35,
      edgeAlpha: 0.12,
      lineWidth: 1.8,
      glow: 10,
    });

    ctx.beginPath();
    ctx.moveTo(x - tw, y);
    ctx.lineTo(x, y + th);
    ctx.lineTo(x, y + th + dh);
    ctx.lineTo(x - tw, y + dh);
    ctx.closePath();
    ctx.fillStyle = 'rgba(255, 176, 56, 0.12)';
    ctx.fill();

    ctx.beginPath();
    ctx.moveTo(x + tw, y);
    ctx.lineTo(x, y + th);
    ctx.lineTo(x, y + th + dh);
    ctx.lineTo(x + tw, y + dh);
    ctx.closePath();
    ctx.fillStyle = 'rgba(255, 140, 42, 0.06)';
    ctx.fill();
  }

  // Internal X-Ray Back-Edges
  ctx.beginPath();
  ctx.moveTo(x, y - th + dh * 0.45);
  ctx.lineTo(x - tw, y + dh * 0.45);
  ctx.moveTo(x, y - th + dh * 0.45);
  ctx.lineTo(x + tw, y + dh * 0.45);
  ctx.moveTo(x, y - th);
  ctx.lineTo(x, y - th + dh * 0.45);
  strokeInk(ctx, innerColor, 1.0, 0);

  // Crisp Outer Wireframe Edges
  ctx.beginPath();
  ctx.moveTo(x, y - th);
  ctx.lineTo(x + tw, y);
  ctx.lineTo(x, y + th);
  ctx.lineTo(x - tw, y);
  ctx.closePath();
  ctx.moveTo(x - tw, y);
  ctx.lineTo(x - tw, y + dh);
  ctx.moveTo(x, y + th);
  ctx.lineTo(x, y + th + dh);
  ctx.moveTo(x + tw, y);
  ctx.lineTo(x + tw, y + dh);
  ctx.moveTo(x - tw, y + dh);
  ctx.lineTo(x, y + th + dh);
  ctx.lineTo(x + tw, y + dh);
  strokeInk(ctx, primary, isLit ? 1.8 : 1.5, isLit ? 10 : 6);

  if (isSealed) {
    ctx.beginPath();
    ctx.moveTo(x, y - th * 0.55);
    ctx.lineTo(x + tw * 0.55, y);
    ctx.lineTo(x, y + th * 0.55);
    ctx.lineTo(x - tw * 0.55, y);
    ctx.closePath();
    strokeInk(ctx, INK.magenta, 1.6, 8);
  }

  if (isLit) {
    const sway = Math.sin(time * 6 + x) * 2.2;
    ctx.beginPath();
    ctx.moveTo(x - 4, y - 2);
    ctx.quadraticCurveTo(x - 5 + sway, y - 13, x + sway, y - 19);
    ctx.quadraticCurveTo(x + 5 + sway, y - 13, x + 4, y - 2);
    strokeInk(ctx, INK.amber, 1.4, 8);
  }
}

function drawLanternBearer(ctx, x, y, time) {
  ctx.beginPath();
  ctx.moveTo(x, y - 28);
  ctx.lineTo(x + 9, y - 4);
  ctx.lineTo(x - 9, y - 4);
  ctx.closePath();
  ctx.fillStyle = INK.void;
  ctx.fill();
  strokeInk(ctx, INK.chalk, 1.8, 4);

  const swing = Math.sin(time * 4.5) * 1.8;
  const lx = x + 15 + swing;
  drawLightPool(ctx, lx, y - 10, 22, '255, 51, 133', 0.28);

  ctx.beginPath();
  ctx.moveTo(x + 4, y - 18);
  ctx.lineTo(x + 15, y - 20);
  ctx.lineTo(lx, y - 12);
  strokeInk(ctx, INK.chalk, 1.3, 0);

  ctx.beginPath();
  ctx.arc(lx, y - 10, 3, 0, Math.PI * 2);
  ctx.fillStyle = INK.magenta;
  ctx.fill();
  strokeInk(ctx, INK.magenta, 1.4, 10);
}

function drawWireframeCompass(ctx, cx, cy, activeDir, fade) {
  const nodes = [
    { d: 'UL', dx: -16, dy: -10 },
    { d: 'UR', dx: 16, dy: -10 },
    { d: 'DL', dx: -16, dy: 10 },
    { d: 'DR', dx: 16, dy: 10 },
  ];
  for (const n of nodes) {
    const hot = activeDir === n.d && fade > 0;
    ctx.beginPath();
    ctx.moveTo(cx + n.dx, cy + n.dy - 5);
    ctx.lineTo(cx + n.dx + 8, cy + n.dy);
    ctx.lineTo(cx + n.dx, cy + n.dy + 5);
    ctx.lineTo(cx + n.dx - 8, cy + n.dy);
    ctx.closePath();
    strokeInk(ctx, hot ? INK.amber : INK.slate, hot ? 1.9 : 1.2, hot ? 8 : 0);
  }
}
