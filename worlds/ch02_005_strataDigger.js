// worlds/ch02_005_strataDigger.js — #005 DEEP BORE (Chapter 02 • Onboarding Micro-Story)
// Nocturne Instrument Cinema v2: Zero hatch stripes. Smooth volumetric molten magma domes with
// concentric heat contours, headlamp light cone, spinning derrick sheave, and spring-eased rig.

import {
  INK,
  seeded,
  SmoothSpring,
  paintStageBackdrop,
  drawLightPool,
  fillLuminousShape,
  strokeInk,
  traceStrataCurve,
  strataYAt,
  drawRelicDiamond,
  drawDepthScale,
  drawStageDiamonds,
  drawStageCaption,
} from '../engine/lineArt.js';

const COLS = 9;
const MAX_DEPTH = 5;

const SITES = [
  {
    caption: 'Press any key to move the derrick along the ridge. Step left onto a neighboring key to drill down.',
    fossils: [{ col: 5, depth: 3 }],
    magmaLobes: [{ colStart: 3.6, colEnd: 6.6, depth: 5 }],
  },
  {
    caption: 'Jump to another key to move along the ridge. Stop short of the molten chambers.',
    fossils: [
      { col: 3, depth: 2 },
      { col: 7, depth: 4 },
    ],
    magmaLobes: [
      { colStart: 1.8, colEnd: 4.3, depth: 3 },
      { colStart: 4.5, colEnd: 6.1, depth: 2 },
    ],
  },
  {
    caption: 'Recover all three fossils while steering clear of the molten chambers.',
    fossils: [
      { col: 2, depth: 3 },
      { col: 5, depth: 1 },
      { col: 7, depth: 5 },
    ],
    magmaLobes: [
      { colStart: 1.2, colEnd: 3.2, depth: 4 },
      { colStart: 4.2, colEnd: 6.4, depth: 2 },
    ],
  },
];

export const strataDiggerWorld = {
  id: '005_strata_digger',
  number: 5,
  chapter: 2,
  slotInChapter: 1,
  title: 'DEEP BORE',
  subtitle: 'Night Ridge Borehole',
  normalizationMode: 'PROPORTIONAL_SPAN',
  pacing: 'untimed',

  create() {
    let foley = null;
    let siteIdx = 0;
    let rigCol = 4;
    const rigXSpring = new SmoothSpring(4, 190, 22);
    let drillDepth = 0;
    const drillYSpring = new SmoothSpring(0, 190, 22);
    let pulleyAngle = 0;
    let anchorNote = null;
    let boredShafts = new Map();
    let collected = new Set();
    let shockRings = [];
    let splinterSparks = [];
    let blowoutTimer = 0;
    let advanceTimer = 0;
    let tremor = 0;
    let clearHold = 0;
    let time = 0;

    function loadSite(idx) {
      siteIdx = idx;
      rigCol = 4;
      rigXSpring.snap(4);
      drillDepth = 0;
      drillYSpring.snap(0);
      anchorNote = null;
      boredShafts = new Map();
      collected = new Set();
      shockRings = [];
      splinterSparks = [];
      blowoutTimer = 0;
      advanceTimer = 0;
      tremor = 0;
    }

    function magmaCovers(site, col, depth) {
      return site.magmaLobes.some(
        (m) => m.depth === depth && col >= Math.ceil(m.colStart) && col <= Math.floor(m.colEnd)
      );
    }

    return {
      init(env) {
        foley = env.foley;
        clearHold = 0;
        time = 0;
        loadSite(0);
      },

      resetRoom() {
        foley.playResetSoft();
        loadSite(siteIdx);
      },

      onInput(evt, frame) {
        if (evt.type !== 'noteOn' || blowoutTimer > 0 || advanceTimer > 0 || clearHold > 0) return;
        const site = SITES[siteIdx];
        const delta = anchorNote !== null ? evt.note - anchorNote : 99;

        if (anchorNote !== null && (delta === -1 || delta === -2)) {
          anchorNote = evt.note;
          if (drillDepth < MAX_DEPTH) {
            drillDepth++;
            drillYSpring.target = drillDepth;
            pulleyAngle += 1.4;
            const prevMax = boredShafts.get(rigCol) || 0;
            if (drillDepth > prevMax) boredShafts.set(rigCol, drillDepth);
            foley.playDigCrunch(drillDepth);

            for (let i = 0; i < 7; i++) {
              splinterSparks.push({
                col: rigCol,
                depth: drillDepth,
                vx: (Math.random() - 0.5) * 90,
                vy: -40 - Math.random() * 60,
                ox: 0,
                oy: 0,
                life: 0,
              });
            }

            if (magmaCovers(site, rigCol, drillDepth)) {
              blowoutTimer = 0.65;
              tremor = 1.0;
              foley.playMagmaSizzle();
              shockRings.push({ col: rigCol, depth: drillDepth, r: 8, alpha: 1, color: INK.amber });
              return;
            }

            if (magmaCovers(site, rigCol, drillDepth + 1)) tremor = 0.45;

            site.fossils.forEach((f, idx) => {
              if (!collected.has(idx) && f.col === rigCol && f.depth === drillDepth) {
                collected.add(idx);
                foley.playFossilPickup();
                shockRings.push({ col: rigCol, depth: drillDepth, r: 10, alpha: 1, color: INK.magenta });
              }
            });

            if (collected.size >= site.fossils.length) {
              if (siteIdx + 1 < SITES.length) {
                advanceTimer = 0.38;
              } else {
                clearHold = 0.01;
                foley.playWorldStinger('earth');
              }
            }
          }
          return;
        }

        rigCol = frame.columnIndex(evt.note, COLS);
        rigXSpring.target = rigCol;
        drillDepth = 0;
        drillYSpring.target = 0;
        anchorNote = evt.note;
        pulleyAngle -= 0.9;
        foley.playSurfaceStep(rigCol / (COLS - 1));
      },

      update(dt) {
        time += dt;
        rigXSpring.update(dt);
        drillYSpring.update(dt);
        tremor = Math.max(0, tremor - dt * 1.8);

        for (let i = shockRings.length - 1; i >= 0; i--) {
          const sr = shockRings[i];
          sr.r += dt * 160;
          sr.alpha -= dt * 1.8;
          if (sr.alpha <= 0) shockRings.splice(i, 1);
        }

        for (let i = splinterSparks.length - 1; i >= 0; i--) {
          const sp = splinterSparks[i];
          sp.life += dt;
          sp.ox += sp.vx * dt;
          sp.oy += sp.vy * dt;
          sp.vy += 220 * dt;
          if (sp.life > 0.42) splinterSparks.splice(i, 1);
        }

        if (advanceTimer > 0) {
          advanceTimer -= dt;
          if (advanceTimer <= 0) loadSite(siteIdx + 1);
        }
        if (blowoutTimer > 0) {
          blowoutTimer -= dt;
          if (blowoutTimer <= 0) loadSite(siteIdx);
        }
        if (clearHold > 0) {
          clearHold += dt;
          if (clearHold >= 0.85) return { cleared: true };
        }
        return null;
      },

      render(ctx, w, h) {
        const site = SITES[siteIdx];
        paintStageBackdrop(ctx, w, h, {
          spotY: h * 0.28,
          spotColor: 'rgba(28, 48, 78, 0.28)',
        });

        const fieldW = Math.min(920, w * 0.8);
        const x0 = (w - fieldW) * 0.5 + 24;
        const x1 = x0 + fieldW;
        const colW = fieldW / COLS;
        const surfaceBaseY = h * 0.25;
        const layerH = (h - surfaceBaseY - 46) / MAX_DEPTH;

        ctx.save();
        if (tremor > 0) {
          ctx.translate(Math.sin(time * 58) * 6 * tremor, Math.cos(time * 51) * 5 * tremor);
        }

        // Subterranean Earth Darkness Gradient below ridge
        const earthGrad = ctx.createLinearGradient(0, surfaceBaseY, 0, h);
        earthGrad.addColorStop(0, 'rgba(14, 19, 30, 0.72)');
        earthGrad.addColorStop(1, 'rgba(4, 5, 9, 0.96)');
        ctx.fillStyle = earthGrad;
        ctx.fillRect(x0, surfaceBaseY, fieldW, layerH * MAX_DEPTH);

        // Undulating Geological Strata Contours
        for (let d = 0; d <= MAX_DEPTH; d++) {
          const by = surfaceBaseY + d * layerH;
          traceStrataCurve(ctx, x0, x1, by, d === 0 ? 5 : 8, d + siteIdx * 7);
          strokeInk(ctx, d === 0 ? INK.chalk : INK.dim, d === 0 ? 2.0 : 1.25, 0);
        }

        // Limestone Brick Seam at -300m
        const brickTop = surfaceBaseY + layerH * 2 + 8;
        const brickMid = brickTop + (layerH - 16) * 0.5;
        const brickBot = surfaceBaseY + layerH * 3 - 8;
        ctx.beginPath();
        ctx.moveTo(x0, brickTop);
        ctx.lineTo(x1, brickTop);
        ctx.moveTo(x0, brickMid);
        ctx.lineTo(x1, brickMid);
        ctx.moveTo(x0, brickBot);
        ctx.lineTo(x1, brickBot);
        for (let bx = x0 + 28; bx < x1; bx += 48) {
          ctx.moveTo(bx, brickTop);
          ctx.lineTo(bx, brickMid);
          ctx.moveTo(bx + 24, brickMid);
          ctx.lineTo(bx + 24, brickBot);
        }
        strokeInk(ctx, INK.faint, 1.2, 0);

        // Outlined deep boulders
        ctx.beginPath();
        for (let i = 0; i < 22; i++) {
          const bx = x0 + 22 + seeded(i * 13.7) * (fieldW - 44);
          const by = surfaceBaseY + layerH * 3 + 16 + seeded(i * 19.1) * (layerH * 2 - 32);
          const rx = 6 + seeded(i * 2.3) * 8;
          const ry = 4 + seeded(i * 4.9) * 5;
          ctx.moveTo(bx + rx, by);
          ctx.ellipse(bx, by, rx, ry, seeded(i) * 0.6, 0, Math.PI * 2);
        }
        strokeInk(ctx, INK.faint, 1.15, 0);

        // Wind-bent night grass along surface ridge
        ctx.beginPath();
        const wind = Math.sin(time * 2.1) * 4;
        for (let gx = x0 + 14; gx < x1 - 14; gx += 28) {
          const gy = strataYAt(gx, x0, x1, surfaceBaseY, 5, siteIdx * 7);
          ctx.moveTo(gx, gy);
          ctx.quadraticCurveTo(gx + wind, gy - 8, gx + 5 + wind, gy - 13);
        }
        strokeInk(ctx, INK.slate, 1.1, 0);

        // Smooth Volumetric Molten Magma Domes (ZERO diagonal hatch lines!)
        for (const m of site.magmaLobes) {
          const mx0 = x0 + m.colStart * colW;
          const mx1 = x0 + m.colEnd * colW;
          const mw = mx1 - mx0;
          const mcx = (mx0 + mx1) * 0.5;
          const mcy = surfaceBaseY + (m.depth - 0.5) * layerH;
          const mh = layerH * 0.78;
          const breathe = Math.sin(time * 3.0 + m.colStart) * 2.5;

          // Radiant subterranean magma light spill
          drawLightPool(ctx, mcx, mcy, mw * 0.75, '255, 120, 36', 0.24);

          // Outer molten chamber contour
          ctx.beginPath();
          ctx.moveTo(mx0, mcy + 4);
          ctx.bezierCurveTo(
            mx0 + mw * 0.18,
            mcy - mh * 0.62 - breathe,
            mx1 - mw * 0.18,
            mcy - mh * 0.62 - breathe,
            mx1,
            mcy + 4
          );
          ctx.bezierCurveTo(
            mx1 - mw * 0.2,
            mcy + mh * 0.58 + breathe,
            mx0 + mw * 0.2,
            mcy + mh * 0.58 + breathe,
            mx0,
            mcy + 4
          );
          ctx.closePath();
          fillLuminousShape(ctx, {
            cx: mcx,
            cy: mcy,
            radius: mw * 0.55,
            strokeColor: INK.amber,
            innerRgb: '255, 140, 42',
            coreAlpha: 0.34,
            edgeAlpha: 0.08,
            lineWidth: 1.9,
            glow: 12,
          });

          // Inner incandescent core contour ring (organic lava isotherm)
          ctx.beginPath();
          ctx.ellipse(mcx, mcy + 2, mw * 0.26, mh * 0.26, 0, 0, Math.PI * 2);
          ctx.fillStyle = 'rgba(255, 214, 120, 0.22)';
          ctx.fill();
          strokeInk(ctx, 'rgba(255, 208, 110, 0.75)', 1.2, 6);
        }

        // Carved Borehole Sleeves
        for (const [col, maxD] of boredShafts.entries()) {
          const sx = x0 + (col + 0.5) * colW;
          const syTop = strataYAt(sx, x0, x1, surfaceBaseY, 5, siteIdx * 7);
          const syBot = surfaceBaseY + (maxD - 0.35) * layerH;

          ctx.fillStyle = INK.void;
          ctx.fillRect(sx - 11, syTop + 1, 22, syBot - syTop);

          ctx.beginPath();
          ctx.moveTo(sx - 11, syTop);
          ctx.lineTo(sx - 11, syBot);
          ctx.moveTo(sx + 11, syTop);
          ctx.lineTo(sx + 11, syBot);
          strokeInk(ctx, INK.slate, 1.2, 0);
        }

        // Buried Magenta Ammonite Relics
        site.fossils.forEach((f, idx) => {
          if (collected.has(idx)) return;
          const fx = x0 + (f.col + 0.5) * colW;
          const fy = surfaceBaseY + (f.depth - 0.5) * layerH;
          const pulse = Math.sin(time * 4 + idx) * 1.8;
          drawRelicDiamond(ctx, fx, fy, Math.min(20, layerH * 0.31), pulse);
        });

        // Rolling Mine Derrick, Operator, Cable & Cyan Drill Head
        const rigX = x0 + (rigXSpring.value + 0.5) * colW;
        const rigSurfaceY = strataYAt(rigX, x0, x1, surfaceBaseY, 5, siteIdx * 7);
        const bitY =
          drillYSpring.value < 0.04
            ? rigSurfaceY + 6
            : surfaceBaseY + (drillYSpring.value - 0.5) * layerH;

        drawMineHeadframe(ctx, rigX, rigSurfaceY, pulleyAngle, time);

        ctx.save();
        ctx.setLineDash([6, 5]);
        ctx.beginPath();
        ctx.moveTo(rigX, rigSurfaceY - 52);
        ctx.lineTo(rigX, bitY - 12);
        strokeInk(ctx, INK.chalk, 1.5, 0);
        ctx.restore();

        drawLightPool(ctx, rigX, bitY, 36, '36, 230, 248', 0.22);
        const bitColor = blowoutTimer > 0 ? INK.crimson : INK.cyan;
        ctx.beginPath();
        ctx.moveTo(rigX, bitY + 14);
        ctx.lineTo(rigX - 13, bitY - 8);
        ctx.lineTo(rigX, bitY - 2);
        ctx.lineTo(rigX + 13, bitY - 8);
        ctx.closePath();
        ctx.fillStyle = INK.cyanWash;
        ctx.fill();
        strokeInk(ctx, bitColor, 2.0, 12);

        for (const sr of shockRings) {
          const rx = x0 + (sr.col + 0.5) * colW;
          const ry = surfaceBaseY + (sr.depth - 0.5) * layerH;
          ctx.save();
          ctx.globalAlpha = Math.max(0, sr.alpha);
          ctx.beginPath();
          ctx.arc(rx, ry, sr.r, 0, Math.PI * 2);
          strokeInk(ctx, sr.color, 1.6, 8);
          ctx.restore();
        }

        ctx.beginPath();
        for (const sp of splinterSparks) {
          const px = x0 + (sp.col + 0.5) * colW + sp.ox;
          const py = surfaceBaseY + (sp.depth - 0.5) * layerH + sp.oy;
          ctx.moveTo(px, py);
          ctx.lineTo(px + 3, py + 2);
        }
        strokeInk(ctx, INK.cyan, 1.4, 4);

        drawDepthScale(ctx, x0 - 18, surfaceBaseY, layerH, MAX_DEPTH, drillDepth > 0 ? bitY : null);
        ctx.restore();

        drawStageDiamonds(ctx, x1, 32, SITES.length, siteIdx, INK.magenta);

        let captionText = site.caption;
        let captionAccent = INK.amber;
        if (blowoutTimer > 0) {
          captionText = 'Hit a molten chamber. Resetting the borehole.';
          captionAccent = INK.crimson;
        } else if (advanceTimer > 0) {
          captionText = 'Fossils recovered. Moving the derrick to the next ridge.';
          captionAccent = INK.magenta;
        } else if (clearHold > 0) {
          captionText = 'All three boreholes surveyed.';
          captionAccent = INK.magenta;
        }

        drawStageCaption(ctx, w, h, captionText, {
          color: INK.chalkSoft,
          accent: captionAccent,
        });
      },

      getPianoSpec(frame) {
        const last = frame?.lastNote;
        const highlights = [];
        const arrows = {};
        if (last !== null && last !== undefined && last > 48) {
          highlights.push({ note: last, color: INK.amber, dot: false });
          highlights.push({ note: last - 1, color: INK.cyan, dot: false });
          arrows[last - 1] = '↓';
        }
        return { range: [48, 72], highlights, arrows, leftNote: 'JUMP: NEW HOLE · ←: DIG' };
      },

      destroy() {},
    };
  },
};

function drawMineHeadframe(ctx, x, groundY, wheelRot, time) {
  ctx.beginPath();
  ctx.moveTo(x - 24, groundY);
  ctx.lineTo(x - 8, groundY - 54);
  ctx.lineTo(x + 8, groundY - 54);
  ctx.lineTo(x + 24, groundY);
  ctx.moveTo(x - 18, groundY - 18);
  ctx.lineTo(x + 14, groundY - 38);
  ctx.moveTo(x + 18, groundY - 18);
  ctx.lineTo(x - 14, groundY - 38);
  ctx.moveTo(x + 8, groundY - 48);
  ctx.lineTo(x + 30, groundY - 48);
  strokeInk(ctx, INK.chalk, 1.6, 0);

  const wy = groundY - 56;
  ctx.beginPath();
  ctx.arc(x, wy, 9, 0, Math.PI * 2);
  for (let s = 0; s < 4; s++) {
    const a = wheelRot + (s * Math.PI) / 2;
    ctx.moveTo(x + Math.cos(a) * 9, wy + Math.sin(a) * 9);
    ctx.lineTo(x - Math.cos(a) * 9, wy - Math.sin(a) * 9);
  }
  strokeInk(ctx, INK.cyan, 1.4, 5);

  const sway = Math.sin(time * 2.6) * 2.5;
  const lx = x + 30 + sway;
  const ly = groundY - 36;
  drawLightPool(ctx, lx, ly, 28, '255, 176, 56', 0.25);
  ctx.beginPath();
  ctx.moveTo(x + 30, groundY - 48);
  ctx.lineTo(lx, ly - 5);
  strokeInk(ctx, INK.slate, 1.1, 0);

  ctx.beginPath();
  ctx.rect(lx - 3.5, ly - 5, 7, 9);
  ctx.fillStyle = INK.amberWash;
  ctx.fill();
  strokeInk(ctx, INK.amber, 1.4, 8);

  const ox = x - 34;
  ctx.beginPath();
  ctx.arc(ox, groundY - 19, 3.2, 0, Math.PI * 2);
  ctx.moveTo(ox, groundY - 15);
  ctx.lineTo(ox + 3, groundY - 7);
  ctx.lineTo(ox - 2, groundY);
  ctx.moveTo(ox + 3, groundY - 7);
  ctx.lineTo(ox + 7, groundY);
  ctx.moveTo(ox + 1, groundY - 13);
  ctx.lineTo(ox + 11, groundY - 10);
  strokeInk(ctx, INK.chalkSoft, 1.5, 0);
}
