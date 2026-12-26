// worlds/ch05_017_celluloidFour.js — #017 CELLULOID FOUR (Chapter 05 • Familiar Classic + Twist)
// Nocturne Instrument Cinema v2: Parisian Bistro Bakelite & Tortoiseshell Drop-Rack.
// Palette: Carmine Celluloid (#EB4B5A) • Pearl Ivory (#F5EFE2) • Tortoiseshell Amber (#C87D3B).
// Input Grammar (ANCHORED_OCTAVES):
//   - Eight consecutive White keys (C to C') map 1:1 to Columns 1–8 (evt.whiteSlot8 = 0..7).
//   - Twin brass spacer pins mark the piano's tactile E|F (3|4) and B|C (7|8) seams on the rack.
//   - Outwit the deterministic Clockwork Automaton across 3 mid-game tactical forks!

import {
  INK,
  clamp,
  SmoothSpring,
  paintStageBackdrop,
  drawLightPool,
  strokeInk,
  fillLuminousShape,
  drawTechFrame,
  drawStageDiamonds,
  drawStageCaption,
} from '../engine/lineArt.js';

const CARMINE = '#EB4B5A';
const CARMINE_RGB = '235, 75, 90';
const IVORY = '#F5EFE2';
const IVORY_RGB = '245, 239, 226';
const AMBER_SHELL = '#C87D3B';
const AMBER_RGB = '200, 125, 59';
const BRASS_HI = '#E8B468';

const ROWS = 6;
const COLS = 8;
const AI_CENTER_ORDER = [3, 4, 2, 5, 1, 6, 0, 7];

// 0 = empty, 1 = Player (Pearl Ivory), 2 = Automaton (Carmine Celluloid)
const BOARDS = [
  {
    // Board 0: 1-Drop Warmup Calibration (1 Ivory disc in tray).
    // Col 1 (c=0) is blocked by Carmine (5,0); ONLY Col 5 (c=4) connects four immediately!
    budget: 1,
    grid: [
      [0, 0, 0, 0, 0, 0, 0, 0],
      [0, 0, 0, 0, 0, 0, 0, 0],
      [0, 0, 0, 0, 0, 0, 0, 0],
      [0, 0, 0, 0, 0, 0, 0, 0],
      [0, 2, 2, 0, 0, 0, 0, 0],
      [2, 1, 1, 1, 0, 0, 0, 2],
    ],
  },
  {
    // Board 1: Open-Ended Horizontal Double-Threat Fork (2 Ivory discs in tray).
    // Dropping in col = 3 (Col 4, right on the E|F canyon!) creates _ I I I _ across cols 2..4
    // with BOTH col 1 and col 5 open. Automaton blocks col 1; Player finishes at col 5!
    budget: 2,
    grid: [
      [0, 0, 0, 0, 0, 0, 0, 0],
      [0, 0, 0, 0, 0, 0, 0, 0],
      [0, 0, 0, 0, 0, 0, 0, 0],
      [0, 0, 0, 0, 0, 0, 0, 0],
      [1, 0, 0, 0, 0, 0, 0, 2],
      [2, 0, 1, 0, 1, 0, 0, 2],
    ],
  },
  {
    // Board 2: Horizontal + Rising Diagonal Fork (2 Ivory discs in tray).
    // Dropping in col = 4 (Col 5) lands at (5,4), simultaneously threatening a horizontal 4 at (5,1)
    // AND a rising diagonal 4 through (5,4)-(4,5)-(3,6)-(2,7) at col = 7!
    // Automaton blocks leftmost threat (col = 1); Player drops col = 7 (high C) to seal the diagonal!
    budget: 2,
    grid: [
      [0, 0, 0, 0, 0, 0, 0, 0],
      [0, 0, 0, 0, 0, 0, 0, 0],
      [0, 0, 0, 0, 0, 0, 0, 0],
      [0, 0, 0, 0, 0, 0, 1, 2],
      [0, 0, 0, 0, 0, 1, 2, 1],
      [2, 0, 1, 1, 0, 2, 1, 2],
    ],
  },
];

function findDropRow(g, col) {
  for (let r = ROWS - 1; r >= 0; r--) {
    if (g[r][col] === 0) return r;
  }
  return -1;
}

function findFourInRow(g, who) {
  const dirs = [
    [0, 1],
    [1, 0],
    [1, 1],
    [-1, 1],
  ];
  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS; c++) {
      if (g[r][c] !== who) continue;
      for (const [dr, dc] of dirs) {
        const line = [[r, c]];
        for (let k = 1; k < 4; k++) {
          const nr = r + dr * k;
          const nc = c + dc * k;
          if (nr < 0 || nr >= ROWS || nc < 0 || nc >= COLS || g[nr][nc] !== who) break;
          line.push([nr, nc]);
        }
        if (line.length === 4) return line;
      }
    }
  }
  return null;
}

function chooseAutomatonCol(g) {
  // (a) Immediate 4-in-a-row win for Automaton
  for (let c = 0; c < COLS; c++) {
    const r = findDropRow(g, c);
    if (r < 0) continue;
    g[r][c] = 2;
    const win = findFourInRow(g, 2);
    g[r][c] = 0;
    if (win) return c;
  }
  // (b) Block leftmost immediate 4-in-a-row threat by Player
  for (let c = 0; c < COLS; c++) {
    const r = findDropRow(g, c);
    if (r < 0) continue;
    g[r][c] = 1;
    const threat = findFourInRow(g, 1);
    g[r][c] = 0;
    if (threat) return c;
  }
  // (c) Deterministic center-out fallback
  for (const c of AI_CENTER_ORDER) {
    if (findDropRow(g, c) >= 0) return c;
  }
  return -1;
}

export const celluloidFourWorld = {
  id: '017_celluloid_four',
  number: 17,
  chapter: 5,
  slotInChapter: 1,
  title: 'CELLULOID FOUR',
  subtitle: 'Parisian Bakelite Drop-Rack',
  normalizationMode: 'ANCHORED_OCTAVES',
  pacing: 'untimed',

  create() {
    let foley = null;
    let boardIdx = 0;
    let grid = [];
    let discs = []; // [{ r, c, who, ySp: SmoothSpring }]
    let discsLeft = 1;
    let lastCol = -1;
    let winLine = null; // [[r,c], ...]
    let winWho = 0;
    let statusBanner = '';

    const rackShake = new SmoothSpring(0, 260, 18);
    const automatonArm = new SmoothSpring(0, 180, 16);
    const colPulse = Array.from({ length: COLS }, () => new SmoothSpring(0, 220, 20));

    let ripples = []; // [{ r, c, rad, alpha, color }]
    let aiEchoCol = -1;
    let aiEchoTimer = 0;
    let loseTimer = 0;
    let advanceTimer = 0;
    let clearHold = 0;
    let time = 0;

    function loadBoard(idx) {
      boardIdx = idx;
      const b = BOARDS[idx];
      grid = b.grid.map((row) => [...row]);
      discs = [];
      for (let r = 0; r < ROWS; r++) {
        for (let c = 0; c < COLS; c++) {
          if (grid[r][c] !== 0) {
            const sp = new SmoothSpring(r - 0.35, 210, 21);
            sp.target = r;
            discs.push({ r, c, who: grid[r][c], ySp: sp });
          }
        }
      }
      discsLeft = b.budget;
      lastCol = -1;
      winLine = null;
      winWho = 0;
      statusBanner = '';
      rackShake.snap(0);
      automatonArm.snap(0);
      colPulse.forEach((p) => p.snap(0));
      ripples = [];
      aiEchoCol = -1;
      aiEchoTimer = 0;
      loseTimer = 0;
      advanceTimer = 0;
    }

    function spawnDisc(r, c, who, startRow) {
      grid[r][c] = who;
      const sp = new SmoothSpring(startRow, 215, 19);
      sp.target = r;
      discs.push({ r, c, who, ySp: sp });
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
        if (evt.type !== 'noteOn') return;
        if (loseTimer > 0 || advanceTimer > 0 || clearHold > 0) return;

        const col = evt.whiteSlot8;
        if (col === null || col === undefined || col < 0 || col >= COLS) return;

        const targetR = findDropRow(grid, col);
        if (targetR < 0) {
          // Non-lethal recoil on full column without spending a disc
          rackShake.kick(col < 4 ? -34 : 34);
          colPulse[col].kick(1.2);
          foley.playGraniteClang();
          return;
        }

        lastCol = col;
        colPulse[col].snap(1);
        colPulse[col].target = 0;
        rackShake.kick(14);
        discsLeft = Math.max(0, discsLeft - 1);

        spawnDisc(targetR, col, 1, -1.25);
        ripples.push({ r: targetR, c: col, rad: 8, alpha: 0.85, color: IVORY });
        foley.playTokenDrop(col);

        // 1. Did Player connect four?
        const pWin = findFourInRow(grid, 1);
        if (pWin) {
          winLine = pWin;
          winWho = 1;
          for (const [wr, wc] of pWin) {
            ripples.push({ r: wr, c: wc, rad: 10, alpha: 1, color: BRASS_HI });
          }
          foley.playFossilPickup();
          if (boardIdx + 1 < BOARDS.length) {
            advanceTimer = 0.56;
          } else {
            clearHold = 0.01;
            foley.playWorldStinger('tabletop');
          }
          return;
        }

        // 2. If Player spent their final Ivory medallion without connecting four:
        if (discsLeft <= 0) {
          // Check if Automaton also has an immediate winning refutation to show why
          const aiWinCol = chooseAutomatonCol(grid);
          const aiWinRow = aiWinCol >= 0 ? findDropRow(grid, aiWinCol) : -1;
          if (aiWinRow >= 0) {
            grid[aiWinRow][aiWinCol] = 2;
            const immediateAiWin = findFourInRow(grid, 2);
            grid[aiWinRow][aiWinCol] = 0;
            if (immediateAiWin) {
              spawnDisc(aiWinRow, aiWinCol, 2, -3.1);
              automatonArm.kick(10);
              aiEchoCol = aiWinCol;
              aiEchoTimer = 0.14;
              winLine = immediateAiWin;
              winWho = 2;
              statusBanner = 'The automaton connected four. Resetting the rack.';
              loseTimer = 0.55;
              return;
            }
          }
          statusBanner = 'No discs left in the tray. Resetting the rack.';
          loseTimer = 0.45;
          return;
        }

        // 3. Deterministic Clockwork Automaton counter-drop
        const aiCol = chooseAutomatonCol(grid);
        if (aiCol >= 0) {
          const aiR = findDropRow(grid, aiCol);
          if (aiR >= 0) {
            spawnDisc(aiR, aiCol, 2, -3.35);
            automatonArm.kick(9);
            aiEchoCol = aiCol;
            aiEchoTimer = 0.14;

            const aWin = findFourInRow(grid, 2);
            if (aWin) {
              winLine = aWin;
              winWho = 2;
              for (const [wr, wc] of aWin) {
                ripples.push({ r: wr, c: wc, rad: 10, alpha: 1, color: CARMINE });
              }
              statusBanner = 'The automaton connected four. Resetting the rack.';
              loseTimer = 0.55;
            }
          }
        }
      },

      update(dt) {
        time += dt;
        rackShake.update(dt);
        automatonArm.update(dt);
        for (let c = 0; c < COLS; c++) colPulse[c].update(dt);
        for (const d of discs) d.ySp.update(dt);

        if (aiEchoTimer > 0) {
          aiEchoTimer -= dt;
          if (aiEchoTimer <= 0 && aiEchoCol >= 0) {
            foley.playTokenDrop(aiEchoCol);
            aiEchoCol = -1;
          }
        }

        for (let i = ripples.length - 1; i >= 0; i--) {
          ripples[i].rad += dt * 92;
          ripples[i].alpha -= dt * 1.75;
          if (ripples[i].alpha <= 0) ripples.splice(i, 1);
        }

        if (advanceTimer > 0) {
          advanceTimer -= dt;
          if (advanceTimer <= 0) loadBoard(boardIdx + 1);
          return null;
        }

        if (loseTimer > 0) {
          loseTimer -= dt;
          if (loseTimer <= 0) {
            foley.playResetSoft();
            loadBoard(boardIdx);
          }
          return null;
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
          spotX: w * 0.5,
          spotY: h * 0.42,
          spotColor: 'rgba(148, 56, 48, 0.26)',
        });

        // Layout metrics responsive to viewport
        const maxRackW = Math.min(w * 0.62, 540);
        const maxRackH = Math.min(h * 0.54, 380);
        const cell = Math.floor(Math.min(maxRackW / COLS, maxRackH / ROWS));
        const rackW = cell * COLS;
        const rackH = cell * ROWS;
        const shakeX = rackShake.value * 0.16;
        const rx = Math.floor((w - rackW) * 0.5 + shakeX);
        const ry = Math.floor(h * 0.23);
        const counterY = ry + rackH + 34;

        // --- OVERHEAD PARISIAN BISTRO OPAL GLOBE LAMP ---
        const lampX = w * 0.5;
        const lampY = Math.max(26, ry - 58);
        drawLightPool(ctx, lampX, lampY + 14, Math.max(w, h) * 0.34, AMBER_RGB, 0.18);
        drawLightPool(ctx, lampX, lampY + 4, 58, IVORY_RGB, 0.28);

        // Brass stem & scalloped lamp gallery
        ctx.beginPath();
        ctx.moveTo(lampX, 0);
        ctx.lineTo(lampX, lampY - 18);
        ctx.moveTo(lampX - 16, lampY - 14);
        ctx.quadraticCurveTo(lampX, lampY - 22, lampX + 16, lampY - 14);
        strokeInk(ctx, BRASS_HI, 1.8, 4);

        // Opal milk-glass globe
        ctx.beginPath();
        ctx.ellipse(lampX, lampY, 22, 14, 0, 0, Math.PI * 2);
        fillLuminousShape(ctx, {
          cx: lampX,
          cy: lampY - 2,
          radius: 24,
          strokeColor: IVORY,
          innerRgb: IVORY_RGB,
          coreAlpha: 0.44,
          edgeAlpha: 0.1,
          lineWidth: 1.6,
          glow: 12,
        });

        // Subtle Art-Nouveau Wainscot Boiserie Molding Panels in Deep Bistro Background
        const panelY0 = Math.max(68, lampY + 26);
        const panelY1 = counterY - 12;
        for (const side of [-1, 1]) {
          const px0 = side < 0 ? Math.max(28, rx - 150) : rx + rackW + 46;
          const pw = 104;
          if (px0 > 18 && px0 + pw < w - 18 && panelY1 - panelY0 > 90) {
            ctx.beginPath();
            ctx.moveTo(px0, panelY1);
            ctx.lineTo(px0, panelY0 + 18);
            ctx.quadraticCurveTo(px0 + pw * 0.5, panelY0 - 6, px0 + pw, panelY0 + 18);
            ctx.lineTo(px0 + pw, panelY1);
            strokeInk(ctx, 'rgba(200, 125, 59, 0.14)', 1.1, 0);
          }
        }

        // --- PARISIAN ROLLED-ZINC BAR COUNTER (COMPTOIR EN ZINC) ---
        const barLeft = Math.max(24, rx - 175);
        const barRight = Math.min(w - 24, rx + rackW + 175);
        const bullnoseR = 11;

        // Deep under-counter shadow skirt
        ctx.beginPath();
        ctx.moveTo(barLeft + 8, counterY + bullnoseR * 2);
        ctx.lineTo(barRight - 8, counterY + bullnoseR * 2);
        ctx.lineTo(barRight - 22, Math.min(h - 4, counterY + 78));
        ctx.lineTo(barLeft + 22, Math.min(h - 4, counterY + 78));
        ctx.closePath();
        const skirtGrad = ctx.createLinearGradient(0, counterY + 20, 0, counterY + 78);
        skirtGrad.addColorStop(0, 'rgba(14, 11, 16, 0.92)');
        skirtGrad.addColorStop(1, 'rgba(5, 7, 12, 0)');
        ctx.fillStyle = skirtGrad;
        ctx.fill();

        // Zinc counter top plane (receding trapezoid)
        ctx.beginPath();
        ctx.moveTo(barLeft + 26, counterY - 22);
        ctx.lineTo(barRight - 26, counterY - 22);
        ctx.lineTo(barRight, counterY);
        ctx.lineTo(barLeft, counterY);
        ctx.closePath();
        const zincTop = ctx.createLinearGradient(0, counterY - 22, 0, counterY);
        zincTop.addColorStop(0, '#0C101A');
        zincTop.addColorStop(1, '#182030');
        ctx.fillStyle = zincTop;
        ctx.fill();
        strokeInk(ctx, 'rgba(200, 125, 59, 0.32)', 1.2, 0);

        // Rolled pewter/zinc bullnose molding lip
        ctx.beginPath();
        ctx.moveTo(barLeft, counterY);
        ctx.lineTo(barRight, counterY);
        ctx.quadraticCurveTo(barRight + 8, counterY + bullnoseR, barRight, counterY + bullnoseR * 2);
        ctx.lineTo(barLeft, counterY + bullnoseR * 2);
        ctx.quadraticCurveTo(barLeft - 8, counterY + bullnoseR, barLeft, counterY);
        ctx.closePath();
        const lipGrad = ctx.createLinearGradient(0, counterY, 0, counterY + bullnoseR * 2);
        lipGrad.addColorStop(0, '#232C3F');
        lipGrad.addColorStop(0.45, '#121826');
        lipGrad.addColorStop(1, '#090C14');
        ctx.fillStyle = lipGrad;
        ctx.fill();
        strokeInk(ctx, AMBER_SHELL, 1.5, 4);

        // Specular zinc bar highlight line
        ctx.beginPath();
        ctx.moveTo(barLeft + 10, counterY + 5);
        ctx.lineTo(barRight - 10, counterY + 5);
        strokeInk(ctx, 'rgba(245, 239, 226, 0.24)', 1.0, 0);

        // --- LEFT COUNTER PROP: BRASS MEDALLION RESERVE TRAY (Remaining Disc Budget) ---
        const trayCx = rx - 76;
        const trayCy = counterY - 9;
        if (trayCx - 44 > barLeft) {
          drawBrassReserveTray(ctx, trayCx, trayCy, b.budget, discsLeft, cell * 0.34);
        }

        // --- RIGHT COUNTER PROP: PORCELAIN ESPRESSO DEMITASSE SILHOUETTE ---
        const cupCx = rx + rackW + 78;
        const cupCy = counterY - 8;
        if (cupCx + 42 < barRight) {
          drawEspressoCup(ctx, cupCx, cupCy, time);
        }

        // --- CLOCKWORK AUTOMATON ESCAPEMENT CREST AT RACK SHOULDER ---
        drawAutomatonEscapement(ctx, rx + rackW - 28, ry - 22, automatonArm.value, time);

        // --- CAST SHADOW UNDER RACK ON ZINC BAR ---
        ctx.beginPath();
        ctx.ellipse(rx + rackW * 0.5, counterY - 7, rackW * 0.52, 9, 0, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(0, 0, 0, 0.62)';
        ctx.fill();

        // --- ART-NOUVEAU CABRIOLE BRASS FEET ---
        drawCabrioleFoot(ctx, rx - 4, ry + rackH, counterY - 4, -1);
        drawCabrioleFoot(ctx, rx + rackW + 4, ry + rackH, counterY - 4, 1);

        // --- ORNATE SCALLOPED TORTOISESHELL & BRASS VERTICAL RACK ---
        const framePad = 12;
        ctx.beginPath();
        // Left side up to whiplash shoulder
        ctx.moveTo(rx - framePad, ry + rackH + 8);
        ctx.lineTo(rx - framePad, ry - 4);
        ctx.quadraticCurveTo(rx - framePad - 8, ry - 20, rx + 4, ry - 20);
        // Scalloped Art-Nouveau entry funnels across all 8 columns!
        for (let c = 0; c < COLS; c++) {
          const sx0 = rx + c * cell;
          const sxMid = sx0 + cell * 0.5;
          const sx1 = sx0 + cell;
          ctx.quadraticCurveTo(sxMid, ry - 9, sx1, ry - 20);
        }
        ctx.quadraticCurveTo(rx + rackW + framePad + 8, ry - 20, rx + rackW + framePad, ry - 4);
        ctx.lineTo(rx + rackW + framePad, ry + rackH + 8);
        ctx.closePath();

        const shellGrad = ctx.createLinearGradient(rx, ry - 20, rx + rackW, ry + rackH);
        shellGrad.addColorStop(0, '#1B100B');
        shellGrad.addColorStop(0.5, '#120A08');
        shellGrad.addColorStop(1, '#1D110B');
        ctx.fillStyle = shellGrad;
        ctx.fill();
        strokeInk(ctx, AMBER_SHELL, 2.0, 7);

        // Inner beveled brass contour around the 8x6 playfield
        ctx.beginPath();
        ctx.moveTo(rx - 3, ry - 3);
        ctx.lineTo(rx + rackW + 3, ry - 3);
        ctx.lineTo(rx + rackW + 3, ry + rackH + 3);
        ctx.lineTo(rx - 3, ry + rackH + 3);
        ctx.closePath();
        strokeInk(ctx, 'rgba(232, 180, 104, 0.42)', 1.2, 0);

        // Art-Nouveau Whiplash Scroll Flourishes on Left & Right Shoulders
        for (const side of [-1, 1]) {
          const sx = side < 0 ? rx - framePad : rx + rackW + framePad;
          ctx.beginPath();
          ctx.moveTo(sx, ry + 34);
          ctx.bezierCurveTo(
            sx + side * 22,
            ry + 18,
            sx + side * 20,
            ry - 10,
            sx + side * 6,
            ry - 14
          );
          ctx.bezierCurveTo(
            sx + side * 14,
            ry + 44,
            sx + side * 16,
            ry + 72,
            sx,
            ry + 86
          );
          strokeInk(ctx, AMBER_SHELL, 1.4, 3);
        }

        // --- FALLING & SETTLED TRANSLUCENT CELLULOID MEDALLIONS (Clipped to Rack Funnel + Grid) ---
        ctx.save();
        ctx.beginPath();
        ctx.moveTo(rx, ry - cell * 1.4);
        ctx.lineTo(rx + rackW, ry - cell * 1.4);
        ctx.lineTo(rx + rackW, ry + rackH);
        ctx.lineTo(rx, ry + rackH);
        ctx.closePath();
        ctx.clip();

        // Subtle column drop-chute highlight when key is pressed
        for (let c = 0; c < COLS; c++) {
          const pulse = colPulse[c].value;
          if (pulse > 0.02 || c === lastCol) {
            const alpha = clamp(pulse * 0.16 + (c === lastCol ? 0.04 : 0), 0, 0.22);
            const cx0 = rx + c * cell;
            ctx.beginPath();
            ctx.moveTo(cx0 + 2, ry);
            ctx.lineTo(cx0 + cell - 2, ry);
            ctx.lineTo(cx0 + cell - 2, ry + rackH);
            ctx.lineTo(cx0 + 2, ry + rackH);
            ctx.closePath();
            ctx.fillStyle = `rgba(${IVORY_RGB}, ${alpha})`;
            ctx.fill();
          }
        }

        // Draw circular recessed aperture rims FIRST, then discs, then brass cage dividers
        const apertureR = cell * 0.37;
        for (let r = 0; r < ROWS; r++) {
          for (let c = 0; c < COLS; c++) {
            const cx = rx + (c + 0.5) * cell;
            const cy = ry + (r + 0.5) * cell;
            ctx.beginPath();
            ctx.arc(cx, cy, apertureR + 2, 0, Math.PI * 2);
            ctx.fillStyle = '#070910';
            ctx.fill();
            strokeInk(ctx, 'rgba(200, 125, 59, 0.26)', 1.1, 0);
          }
        }

        // Render every Turned Translucent Celluloid Medallion!
        const discR = cell * 0.355;
        for (const d of discs) {
          const cx = rx + (d.c + 0.5) * cell;
          const cy = ry + (d.ySp.value + 0.5) * cell;
          const inWin =
            winLine !== null && winLine.some(([wr, wc]) => wr === d.r && wc === d.c);
          drawCelluloidMedallion(ctx, cx, cy, discR, d.who, inWin, time);
        }

        ctx.restore();

        // --- VERTICAL BRASS CHUTE RAILS & TACTILE E|F (3|4) + B|C (7|8) SPACER PINS ---
        for (let c = 1; c < COLS; c++) {
          const dx = rx + c * cell;
          const isTactileSeam = c === 3 || c === 7; // Between E|F (cols 2|3) and B|C (cols 6|7)!
          ctx.beginPath();
          ctx.moveTo(dx, ry - 18);
          ctx.lineTo(dx, ry + rackH + 4);
          strokeInk(
            ctx,
            isTactileSeam ? BRASS_HI : 'rgba(200, 125, 59, 0.28)',
            isTactileSeam ? 2.1 : 1.0,
            isTactileSeam ? 6 : 0
          );

          if (isTactileSeam) {
            // Twin turned brass spacer pins at top crown and bottom plinth!
            drawBrassSpacerPin(ctx, dx, ry - 20);
            drawBrassSpacerPin(ctx, dx, ry + rackH + 6);
          }
        }

        // --- DIEGETIC COLUMN NUMERALS 1–8 ON BOTTOM BRASS PLINTH ---
        const plinthY = ry + rackH + 8;
        drawTechFrame(
          ctx,
          rx - framePad - 4,
          plinthY,
          rackW + (framePad + 4) * 2,
          22,
          AMBER_SHELL,
          'rgba(15, 11, 10, 0.94)',
          0
        );

        ctx.font = '600 11px "IBM Plex Mono", monospace';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        for (let c = 0; c < COLS; c++) {
          const cx = rx + (c + 0.5) * cell;
          const active = c === lastCol;
          ctx.fillStyle = active ? IVORY : BRASS_HI;
          ctx.fillText(String(c + 1), cx, plinthY + 11.5);
        }

        // --- HARMONIC RIPPLES & 4-IN-A-ROW LUMINOUS FILAMENT ---
        for (const rp of ripples) {
          const cx = rx + (rp.c + 0.5) * cell;
          const cy = ry + (rp.r + 0.5) * cell;
          ctx.save();
          ctx.globalAlpha = Math.max(0, rp.alpha);
          ctx.beginPath();
          ctx.arc(cx, cy, rp.rad, 0, Math.PI * 2);
          strokeInk(ctx, rp.color, 1.8, 8);
          ctx.restore();
        }

        if (winLine && winLine.length === 4) {
          const [r0, c0] = winLine[0];
          const [r3, c3] = winLine[3];
          const x0 = rx + (c0 + 0.5) * cell;
          const y0 = ry + (r0 + 0.5) * cell;
          const x3 = rx + (c3 + 0.5) * cell;
          const y3 = ry + (r3 + 0.5) * cell;
          const lineCol = winWho === 1 ? IVORY : CARMINE;
          ctx.beginPath();
          ctx.moveTo(x0, y0);
          ctx.lineTo(x3, y3);
          strokeInk(ctx, lineCol, 3.0, 14);
        }

        // --- TOP-RIGHT STAGE DIAMONDS ---
        drawStageDiamonds(ctx, w - 40, 34, BOARDS.length, boardIdx, AMBER_SHELL);

        let captionText =
          boardIdx === 0
            ? 'Eight numbered white keys drop discs into Columns 1 to 8. Connect four to win.'
            : boardIdx === 1
            ? `Build a double threat with ${discsLeft} ${discsLeft === 1 ? 'disc' : 'discs'} left so the automaton cannot block both.`
            : `Watch horizontal and diagonal lines with ${discsLeft} ${discsLeft === 1 ? 'disc' : 'discs'} left.`;
        let captionAccent = AMBER_SHELL;
        if (statusBanner) {
          captionText = statusBanner;
          captionAccent = CARMINE;
        } else if (advanceTimer > 0) {
          captionText = 'Four in a row. Setting up the next board.';
          captionAccent = BRASS_HI;
        } else if (clearHold > 0) {
          captionText = 'All three boards won.';
          captionAccent = BRASS_HI;
        }

        drawStageCaption(ctx, w, h, captionText, {
          color: INK.chalkSoft,
          accent: captionAccent,
          yOffset: 16,
        });
      },

      getPianoSpec(frame) {
        const anchor = frame?.octaveAnchorC ?? 60;
        const keyLabels = {};
        [0, 2, 4, 5, 7, 9, 11, 12].forEach((off, i) => {
          keyLabels[anchor + off] = String(i + 1);
        });
        return { range: [48, 72], keyLabels, leftNote: 'COLS 1 TO 8' };
      },

      destroy() {},
    };
  },
};

function drawCelluloidMedallion(ctx, cx, cy, r, who, highlighted, time) {
  const isIvory = who === 1;
  const strokeCol = isIvory ? IVORY : CARMINE;
  const rgb = isIvory ? IVORY_RGB : CARMINE_RGB;
  const pulse = highlighted ? Math.sin(time * 8) * 1.6 : 0;

  if (highlighted) {
    drawLightPool(ctx, cx, cy, r * 2.2, rgb, 0.34);
  }

  // Subtle recessed rim shadow
  ctx.beginPath();
  ctx.arc(cx + 1.2, cy + 2.2, r, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(0, 0, 0, 0.55)';
  ctx.fill();

  // Translucent Bakelite/Celluloid body via fillLuminousShape (ZERO flat circles!)
  ctx.beginPath();
  ctx.arc(cx, cy, r + pulse * 0.4, 0, Math.PI * 2);
  fillLuminousShape(ctx, {
    cx: cx - r * 0.2,
    cy: cy - r * 0.22,
    radius: r * 1.18,
    strokeColor: strokeCol,
    innerRgb: rgb,
    coreAlpha: isIvory ? 0.52 : 0.48,
    edgeAlpha: isIvory ? 0.16 : 0.14,
    lineWidth: highlighted ? 2.4 : 1.75,
    glow: highlighted ? 14 : 6,
  });

  // Concentric lathe-turned inner groove ring
  ctx.beginPath();
  ctx.arc(cx, cy, r * 0.62, 0, Math.PI * 2);
  strokeInk(
    ctx,
    isIvory ? 'rgba(200, 125, 59, 0.58)' : 'rgba(245, 239, 226, 0.42)',
    1.15,
    0
  );

  // Inner lathe center boss ring + specular top-left crescent
  ctx.beginPath();
  ctx.arc(cx, cy, r * 0.22, 0, Math.PI * 2);
  strokeInk(ctx, strokeCol, 1.0, 0);

  ctx.beginPath();
  ctx.arc(cx, cy, r * 0.8, -Math.PI * 0.82, -Math.PI * 0.34);
  strokeInk(ctx, 'rgba(255, 255, 255, 0.38)', 1.1, 0);
}

function drawBrassSpacerPin(ctx, x, y) {
  drawLightPool(ctx, x, y, 14, AMBER_RGB, 0.25);
  ctx.beginPath();
  ctx.moveTo(x, y - 6);
  ctx.lineTo(x + 4.5, y);
  ctx.lineTo(x, y + 6);
  ctx.lineTo(x - 4.5, y);
  ctx.closePath();
  ctx.fillStyle = BRASS_HI;
  ctx.fill();
  strokeInk(ctx, IVORY, 1.1, 4);
}

function drawCabrioleFoot(ctx, x, topY, floorY, dir) {
  ctx.beginPath();
  ctx.moveTo(x, topY - 8);
  ctx.bezierCurveTo(
    x + dir * 18,
    topY + 4,
    x + dir * 24,
    floorY - 12,
    x + dir * 28,
    floorY
  );
  ctx.lineTo(x + dir * 12, floorY);
  ctx.bezierCurveTo(
    x + dir * 10,
    floorY - 10,
    x + dir * 4,
    topY + 8,
    x - dir * 4,
    topY + 4
  );
  ctx.closePath();
  ctx.fillStyle = '#18100A';
  ctx.fill();
  strokeInk(ctx, AMBER_SHELL, 1.6, 3);
}

function drawBrassReserveTray(ctx, cx, cy, total, remaining, r) {
  // Oval bistro medallion saucer on left counter
  ctx.beginPath();
  ctx.ellipse(cx, cy + 4, 44, 10, 0, 0, Math.PI * 2);
  ctx.fillStyle = '#0E0B0A';
  ctx.fill();
  strokeInk(ctx, AMBER_SHELL, 1.5, 4);

  const rr = Math.min(13, r);
  for (let i = 0; i < total; i++) {
    const dx = cx + (i - (total - 1) * 0.5) * (rr * 2.1);
    const dy = cy - 4;
    if (i < remaining) {
      drawCelluloidMedallion(ctx, dx, dy, rr, 1, false, 0);
    } else {
      ctx.beginPath();
      ctx.arc(dx, dy, rr * 0.85, 0, Math.PI * 2);
      strokeInk(ctx, 'rgba(200, 125, 59, 0.28)', 1.1, 0);
    }
  }
}

function drawEspressoCup(ctx, cx, cy, time) {
  // Shadow on zinc counter
  ctx.beginPath();
  ctx.ellipse(cx + 2, cy + 5, 28, 6, 0, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(0, 0, 0, 0.5)';
  ctx.fill();

  // Porcelain saucer
  ctx.beginPath();
  ctx.moveTo(cx - 26, cy + 1);
  ctx.quadraticCurveTo(cx, cy + 8, cx + 26, cy + 1);
  ctx.quadraticCurveTo(cx, cy + 4, cx - 26, cy + 1);
  ctx.closePath();
  ctx.fillStyle = '#181C26';
  ctx.fill();
  strokeInk(ctx, IVORY, 1.4, 3);

  // Tapered demitasse cup body
  ctx.beginPath();
  ctx.moveTo(cx - 14, cy - 20);
  ctx.lineTo(cx + 14, cy - 20);
  ctx.quadraticCurveTo(cx + 12, cy + 2, cx + 8, cy + 2);
  ctx.lineTo(cx - 8, cy + 2);
  ctx.quadraticCurveTo(cx - 12, cy + 2, cx - 14, cy - 20);
  ctx.closePath();
  fillLuminousShape(ctx, {
    cx: cx - 3,
    cy: cy - 10,
    radius: 20,
    strokeColor: IVORY,
    innerRgb: IVORY_RGB,
    coreAlpha: 0.24,
    edgeAlpha: 0.06,
    lineWidth: 1.5,
    glow: 4,
  });

  // Brass rim band & porcelain loop handle
  ctx.beginPath();
  ctx.moveTo(cx - 13, cy - 16);
  ctx.lineTo(cx + 13, cy - 16);
  strokeInk(ctx, BRASS_HI, 1.1, 0);

  ctx.beginPath();
  ctx.arc(cx + 15, cy - 11, 5.5, -Math.PI * 0.45, Math.PI * 0.48);
  strokeInk(ctx, IVORY, 1.4, 0);

  // Delicate rising steam wisp (smooth Bezier ribbon — ZERO dots!)
  const sway = Math.sin(time * 1.9) * 5;
  ctx.beginPath();
  ctx.moveTo(cx - 2, cy - 25);
  ctx.bezierCurveTo(
    cx - 9 + sway,
    cy - 38,
    cx + 8 - sway,
    cy - 50,
    cx + sway * 0.4,
    cy - 64
  );
  strokeInk(ctx, 'rgba(245, 239, 226, 0.24)', 1.2, 0);
}

function drawAutomatonEscapement(ctx, cx, cy, kickVal, time) {
  const rot = time * 0.55 + kickVal * 0.35;
  const r = 12;
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.fillStyle = '#140C0A';
  ctx.fill();
  strokeInk(ctx, AMBER_SHELL, 1.4, 3);

  // 6 clockwork spokes
  ctx.beginPath();
  for (let i = 0; i < 6; i++) {
    const a = rot + (i * Math.PI) / 3;
    ctx.moveTo(cx, cy);
    ctx.lineTo(cx + Math.cos(a) * (r - 2), cy + Math.sin(a) * (r - 2));
  }
  strokeInk(ctx, BRASS_HI, 1.0, 0);

  // Carmine automaton jewel eye at hub
  ctx.beginPath();
  ctx.arc(cx, cy, 3.2, 0, Math.PI * 2);
  ctx.fillStyle = CARMINE;
  ctx.fill();
}
