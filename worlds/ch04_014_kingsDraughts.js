// worlds/ch04_014_kingsDraughts.js — #014 KING'S DRAUGHTS (Chapter 04 • Familiar Classic + Twist)
// Nocturne Instrument Cinema v2: Dramatic isometric-tilted Obsidian & Gold-Inlaid Tournament Board
// under a warm overhead spotlight! Turned ivory & magenta-rimmed pieces, parabolic jump arcs,
// capture shockwaves, and luminous legal-landing halos.

import {
  INK,
  lerp,
  SmoothSpring,
  paintStageBackdrop,
  drawLightPool,
  fillLuminousShape,
  strokeInk,
  drawStageDiamonds,
  drawStageCaption,
} from '../engine/lineArt.js';

const JUMP_DIRS = {
  UL: [-1, -1],
  UR: [-1, 1],
  DL: [1, -1],
  DR: [1, 1],
};

const BOARDS = [
  {
    start: { r: 4, c: 3, king: false },
    enemies: [
      { r: 3, c: 4 },
      { r: 1, c: 4 },
    ],
    needCaptures: 2,
  },
  {
    start: { r: 6, c: 3, king: false },
    enemies: [
      { r: 5, c: 2 },
      { r: 5, c: 4 },
      { r: 3, c: 4 },
      { r: 1, c: 2 },
    ],
    needCaptures: 3,
  },
  {
    start: { r: 2, c: 1, king: false },
    enemies: [
      { r: 1, c: 2 },
      { r: 1, c: 4 },
      { r: 3, c: 4 },
    ],
    needCaptures: 3,
  },
];

export const kingsDraughtsWorld = {
  id: '014_kings_draughts',
  number: 14,
  chapter: 4,
  slotInChapter: 2,
  title: "KING'S DRAUGHTS",
  subtitle: 'Obsidian Salon Checkers',
  normalizationMode: 'LOCAL_RELATIVE',
  pacing: 'untimed',

  create() {
    let foley = null;
    let boardIdx = 0;
    let player = { r: 4, c: 3, king: false };
    const rSpring = new SmoothSpring(4, 220, 22);
    const cSpring = new SmoothSpring(3, 220, 22);
    let jumpArc = 0;
    let enemies = [];
    let shatterRings = [];
    let capturedCount = 0;
    let stuckTimer = 0;
    let advanceTimer = 0;
    let clearHold = 0;
    let time = 0;

    function loadBoard(idx) {
      boardIdx = idx;
      const b = BOARDS[idx];
      player = { ...b.start };
      rSpring.snap(player.r);
      cSpring.snap(player.c);
      jumpArc = 0;
      enemies = b.enemies.map((e) => ({ ...e, alive: true }));
      shatterRings = [];
      capturedCount = 0;
      stuckTimer = 0;
      advanceTimer = 0;
    }

    function hasEnemyAt(r, c) {
      return enemies.find((e) => e.alive && e.r === r && e.c === c);
    }

    function inBounds(r, c) {
      return r >= 0 && r < 8 && c >= 0 && c < 8;
    }

    function getLegalJumps() {
      const jumps = [];
      for (const [dir, [dr, dc]] of Object.entries(JUMP_DIRS)) {
        if (!player.king && dr > 0) continue;
        const midR = player.r + dr;
        const midC = player.c + dc;
        const landR = player.r + dr * 2;
        const landC = player.c + dc * 2;
        if (inBounds(landR, landC) && hasEnemyAt(midR, midC) && !hasEnemyAt(landR, landC)) {
          jumps.push({ dir, midR, midC, landR, landC });
        }
      }
      return jumps;
    }

    // Project board (r, c) onto a 3D foreshortened Rosewood & Obsidian Salon Table
    // (preserves UL = ↖, UR = ↗, DL = ↙, DR = ↘ 100% faithfully while giving sculptural depth!)
    function makeTableProjector(w, h) {
      const cx = w * 0.5;
      const topY = Math.max(82, h * 0.17);
      const botY = Math.min(h - 52, h * 0.85);
      const botW = Math.min(w * 0.68, (botY - topY) * 1.24);
      const topW = botW * 0.68;

      function pt(rNorm, cNorm) {
        const t = Math.pow(Math.max(0, Math.min(1, rNorm / 8)), 1.12);
        const y = lerp(topY, botY, t);
        const rowW = lerp(topW, botW, t);
        const x = cx + (cNorm / 8 - 0.5) * rowW;
        return { x, y, scale: lerp(0.72, 1.04, t), rowW };
      }

      function cellCenter(r, c) {
        return pt(r + 0.5, c + 0.5);
      }

      return { cx, topY, botY, topW, botW, pt, cellCenter };
    }

    return {
      init(env) {
        foley = env.foley;
        clearHold = 0;
        time = 0;
        loadBoard(0);
      },

      resetRoom() {
        foley.playResetSoft();
        loadBoard(boardIdx);
      },

      onInput(evt) {
        if (evt.type !== 'noteOn' || stuckTimer > 0 || advanceTimer > 0 || clearHold > 0) return;
        const dir = evt.diamondDir;
        if (!dir) return;

        const legal = getLegalJumps();
        const match = legal.find((j) => j.dir === dir);
        if (!match) {
          foley.playResetSoft();
          return;
        }

        const victim = hasEnemyAt(match.midR, match.midC);
        victim.alive = false;
        shatterRings.push({ r: match.midR, c: match.midC, rad: 8, alpha: 1, color: INK.magenta });

        player.r = match.landR;
        player.c = match.landC;
        rSpring.target = player.r;
        cSpring.target = player.c;
        jumpArc = 1;
        capturedCount++;
        foley.playWoodCheckerJump(capturedCount);

        if (player.r === 0 && !player.king) {
          player.king = true;
          shatterRings.push({ r: player.r, c: player.c, rad: 12, alpha: 1, color: INK.amber });
          foley.playCrownKing();
        }

        const b = BOARDS[boardIdx];
        if (capturedCount >= b.needCaptures) {
          if (boardIdx + 1 < BOARDS.length) {
            advanceTimer = 0.48;
          } else {
            clearHold = 0.01;
            foley.playWorldStinger('tabletop');
          }
          return;
        }

        if (getLegalJumps().length === 0) {
          stuckTimer = 0.65;
        }
      },

      update(dt) {
        time += dt;
        rSpring.update(dt);
        cSpring.update(dt);
        if (jumpArc > 0) jumpArc = Math.max(0, jumpArc - dt * 4.5);

        for (let i = shatterRings.length - 1; i >= 0; i--) {
          const sr = shatterRings[i];
          sr.rad += dt * 115;
          sr.alpha -= dt * 1.9;
          if (sr.alpha <= 0) shatterRings.splice(i, 1);
        }

        if (advanceTimer > 0) {
          advanceTimer -= dt;
          if (advanceTimer <= 0) loadBoard(boardIdx + 1);
          return null;
        }
        if (stuckTimer > 0) {
          stuckTimer -= dt;
          if (stuckTimer <= 0) {
            foley.playResetSoft();
            loadBoard(boardIdx);
          }
        }
        if (clearHold > 0) {
          clearHold += dt;
          if (clearHold >= 0.85) return { cleared: true };
        }
        return null;
      },

      render(ctx, w, h) {
        const b = BOARDS[boardIdx];
        paintStageBackdrop(ctx, w, h, {
          spotY: h * 0.42,
          spotColor: 'rgba(92, 62, 34, 0.28)',
        });

        const proj = makeTableProjector(w, h);
        const { cx, topY, botY, topW, botW, pt, cellCenter } = proj;
        const unitSq = botW / 8;

        // Overhead Brass Parlor Shade & Warm Amber Halo
        const shadeY = Math.max(22, topY - 48);
        drawLightPool(ctx, cx, shadeY + 26, topW * 0.65, '255, 176, 56', 0.24);
        ctx.beginPath();
        ctx.moveTo(cx, 0);
        ctx.lineTo(cx, shadeY - 12);
        ctx.moveTo(cx - 34, shadeY + 4);
        ctx.quadraticCurveTo(cx, shadeY - 18, cx + 34, shadeY + 4);
        ctx.closePath();
        ctx.fillStyle = '#15100B';
        ctx.fill();
        strokeInk(ctx, INK.amber, 1.5, 6);

        // 3D Foreshortened Mahogany & Brass-Inlaid Salon Table Leaf + Front Apron Thickness
        const rimTop = topW + 44;
        const rimBot = botW + 64;
        const apronH = 16;

        ctx.beginPath();
        ctx.moveTo(cx - rimBot * 0.5, botY + 14);
        ctx.lineTo(cx + rimBot * 0.5, botY + 14);
        ctx.lineTo(cx + rimBot * 0.49, botY + 14 + apronH);
        ctx.lineTo(cx - rimBot * 0.49, botY + 14 + apronH);
        ctx.closePath();
        ctx.fillStyle = '#120C0A';
        ctx.fill();
        strokeInk(ctx, 'rgba(255, 176, 56, 0.45)', 1.3, 0);

        ctx.beginPath();
        ctx.moveTo(cx - rimTop * 0.5, topY - 12);
        ctx.lineTo(cx + rimTop * 0.5, topY - 12);
        ctx.lineTo(cx + rimBot * 0.5, botY + 14);
        ctx.lineTo(cx - rimBot * 0.5, botY + 14);
        ctx.closePath();
        ctx.fillStyle = '#0A0D15';
        ctx.fill();
        strokeInk(ctx, INK.amber, 1.8, 7);

        ctx.beginPath();
        ctx.moveTo(cx - (topW + 12) * 0.5, topY - 4);
        ctx.lineTo(cx + (topW + 12) * 0.5, topY - 4);
        ctx.lineTo(cx + (botW + 16) * 0.5, botY + 5);
        ctx.lineTo(cx - (botW + 16) * 0.5, botY + 5);
        ctx.closePath();
        strokeInk(ctx, 'rgba(255, 176, 56, 0.35)', 1.1, 0);

        // 8x8 Perspective-Foreshortened Obsidian & Slate-Veined Marquetry Squares
        for (let r = 0; r < 8; r++) {
          for (let c = 0; c < 8; c++) {
            const dark = (r + c) % 2 === 1;
            const p00 = pt(r, c);
            const p10 = pt(r, c + 1);
            const p11 = pt(r + 1, c + 1);
            const p01 = pt(r + 1, c);

            ctx.beginPath();
            ctx.moveTo(p00.x, p00.y);
            ctx.lineTo(p10.x, p10.y);
            ctx.lineTo(p11.x, p11.y);
            ctx.lineTo(p01.x, p01.y);
            ctx.closePath();
            ctx.fillStyle =
              r === 0 && dark
                ? 'rgba(255, 176, 56, 0.14)'
                : dark
                ? '#0D1320'
                : '#172033';
            ctx.fill();

            if (dark) {
              strokeInk(
                ctx,
                r === 0 ? 'rgba(255, 176, 56, 0.42)' : 'rgba(92, 102, 125, 0.24)',
                1.0,
                0
              );
            }
          }
        }

        // Brass Pocket Watch Silhouette on Right Salon Flank
        const watchX = Math.min(w - 48, cx + rimBot * 0.5 + 34);
        const watchY = botY - 26;
        if (watchX < w - 24) {
          ctx.beginPath();
          ctx.arc(watchX, watchY, 15, 0, Math.PI * 2);
          ctx.fillStyle = '#0D1018';
          ctx.fill();
          strokeInk(ctx, INK.amber, 1.4, 4);
          ctx.beginPath();
          ctx.arc(watchX, watchY - 19, 4, 0, Math.PI * 2);
          ctx.moveTo(watchX, watchY);
          ctx.lineTo(watchX + Math.cos(time * 0.8) * 9, watchY + Math.sin(time * 0.8) * 9);
          ctx.moveTo(watchX, watchY);
          ctx.lineTo(watchX, watchY - 10);
          strokeInk(ctx, INK.chalkSoft, 1.1, 0);
        }

        // Luminous 3D Parabolic Trajectory Arcs & Target Halos for Legal Jumps
        const pCur = pt(rSpring.value + 0.5, cSpring.value + 0.5);
        for (const j of getLegalJumps()) {
          const land = cellCenter(j.landR, j.landC);
          const midX = (pCur.x + land.x) * 0.5;
          const midY = Math.min(pCur.y, land.y) - 26;
          ctx.save();
          ctx.setLineDash([5, 5]);
          ctx.beginPath();
          ctx.moveTo(pCur.x, pCur.y - 6);
          ctx.quadraticCurveTo(midX, midY, land.x, land.y);
          strokeInk(ctx, 'rgba(36, 230, 248, 0.52)', 1.4, 4);
          ctx.restore();

          ctx.beginPath();
          ctx.ellipse(
            land.x,
            land.y,
            unitSq * 0.22 * land.scale + Math.sin(time * 5) * 1.5,
            unitSq * 0.14 * land.scale + Math.sin(time * 5) * 1.0,
            0,
            0,
            Math.PI * 2
          );
          strokeInk(ctx, INK.cyan, 1.5, 8);
        }

        // Capture Shatter Rings (foreshortened ellipses)
        for (const sr of shatterRings) {
          const sc = cellCenter(sr.r, sr.c);
          ctx.save();
          ctx.globalAlpha = Math.max(0, sr.alpha);
          ctx.beginPath();
          ctx.ellipse(sc.x, sc.y, sr.rad, sr.rad * 0.65, 0, 0, Math.PI * 2);
          strokeInk(ctx, sr.color, 1.8, 10);
          ctx.restore();
        }

        // Back-to-Front Depth-Sorted 3D Lathe-Turned Draughtsmen!
        const pieces = [];
        for (const e of enemies) {
          if (!e.alive) continue;
          const ec = cellCenter(e.r, e.c);
          pieces.push({
            sortY: ec.y,
            x: ec.x,
            y: ec.y,
            rx: unitSq * 0.34 * ec.scale,
            color: INK.magenta,
            isPlayer: false,
            isKing: false,
          });
        }
        const lift = Math.sin(jumpArc * Math.PI) * 28;
        pieces.push({
          sortY: pCur.y + 0.1,
          x: pCur.x,
          y: pCur.y - lift,
          rx: unitSq * 0.36 * pCur.scale,
          color: player.king ? INK.amber : INK.cyan,
          isPlayer: true,
          isKing: player.king,
        });
        pieces.sort((a, b) => a.sortY - b.sortY);

        for (const pc of pieces) {
          drawTurnedPiece3D(ctx, pc.x, pc.y, pc.rx, pc.color, pc.isPlayer, pc.isKing);
        }

        // Velvet Captured-Piece Trophy Rail along Left Table Flank
        const trayX = Math.max(32, cx - rimBot * 0.5 - 30);
        for (let i = 0; i < b.needCaptures; i++) {
          const ty = topY + 24 + i * 32;
          ctx.beginPath();
          ctx.ellipse(trayX, ty, 11, 7.5, 0, 0, Math.PI * 2);
          if (i < capturedCount) {
            ctx.fillStyle = INK.magentaWash;
            ctx.fill();
          }
          strokeInk(ctx, i < capturedCount ? INK.magenta : INK.dim, 1.4, i < capturedCount ? 6 : 0);
        }

        drawStageDiamonds(ctx, w - 44, 32, BOARDS.length, boardIdx, INK.amber);

        let captionText =
          boardIdx === 0
            ? `Captured ${capturedCount} of ${b.needCaptures}. Arrowed black keys jump ↖ or ↗; reach the far row to crown a king.`
            : `Captured ${capturedCount} of ${b.needCaptures}. Black keys jump ↖ or ↗; crowned kings also jump ↙ or ↘ with white keys.`;
        let captionAccent = INK.amber;
        if (stuckTimer > 0) {
          captionText = 'No jumps left. Resetting the board.';
          captionAccent = INK.magenta;
        } else if (advanceTimer > 0) {
          captionText = 'Board cleared. Setting the next match.';
          captionAccent = INK.amber;
        } else if (clearHold > 0) {
          captionText = 'All three boards cleared.';
          captionAccent = INK.amber;
        }

        drawStageCaption(ctx, w, h, captionText, {
          color: INK.chalkSoft,
          accent: captionAccent,
          yOffset: 15,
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
        return { range: [48, 72], arrows, leftNote: 'KINGS JUMP BOTH WAYS' };
      },

      destroy() {},
    };
  },
};

function drawTurnedPiece3D(ctx, cx, cy, rx, rimColor, isPlayer, isKing) {
  const ry = rx * 0.66;
  const thick = isKing ? rx * 0.52 : rx * 0.34;
  const rgb = isKing ? '255, 176, 56' : isPlayer ? '36, 230, 248' : '255, 51, 133';

  if (isPlayer) {
    drawLightPool(ctx, cx, cy, rx * 2.3, rgb, 0.25);
  }

  ctx.fillStyle = 'rgba(0, 0, 0, 0.58)';
  ctx.beginPath();
  ctx.ellipse(cx + 2, cy + thick + 3, rx * 1.04, ry * 1.02, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.beginPath();
  ctx.moveTo(cx - rx, cy - thick * 0.25);
  ctx.lineTo(cx - rx, cy + thick * 0.65);
  ctx.ellipse(cx, cy + thick * 0.65, rx, ry, 0, Math.PI, 0, true);
  ctx.lineTo(cx + rx, cy - thick * 0.25);
  ctx.closePath();
  ctx.fillStyle = isPlayer ? '#0C1422' : '#180B18';
  ctx.fill();
  strokeInk(ctx, rimColor, 1.5, 4);

  if (isKing) {
    ctx.beginPath();
    ctx.ellipse(cx, cy + thick * 0.2, rx, ry, 0, 0, Math.PI);
    strokeInk(ctx, INK.amber, 1.2, 0);
  }

  const topY = cy - thick * 0.25;
  ctx.beginPath();
  ctx.ellipse(cx, topY, rx, ry, 0, 0, Math.PI * 2);
  fillLuminousShape(ctx, {
    cx,
    cy: topY,
    radius: rx * 1.15,
    strokeColor: rimColor,
    innerRgb: rgb,
    coreAlpha: isPlayer ? 0.34 : 0.24,
    edgeAlpha: 0.08,
    lineWidth: isPlayer ? 2.0 : 1.6,
    glow: isPlayer ? 10 : 5,
  });

  ctx.beginPath();
  ctx.ellipse(cx, topY, rx * 0.62, ry * 0.62, 0, 0, Math.PI * 2);
  strokeInk(ctx, isPlayer ? INK.chalkSoft : 'rgba(255, 51, 133, 0.55)', 1.1, 0);

  if (isKing) {
    ctx.beginPath();
    ctx.moveTo(cx - 8, topY + 3);
    ctx.lineTo(cx - 10, topY - 6);
    ctx.lineTo(cx - 4, topY - 2);
    ctx.lineTo(cx, topY - 8);
    ctx.lineTo(cx + 4, topY - 2);
    ctx.lineTo(cx + 10, topY - 6);
    ctx.lineTo(cx + 8, topY + 3);
    ctx.closePath();
    ctx.fillStyle = INK.amberWash;
    ctx.fill();
    strokeInk(ctx, INK.amber, 1.5, 8);
  }
}
