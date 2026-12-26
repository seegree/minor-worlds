// worlds/ch05_018_alabasterRook.js — #018 ALABASTER ROOK (Chapter 05 • Familiar Classic + Twist)
// Nocturne Instrument Cinema v2: Moonlit Gothic Cathedral Cloister Checkmate.
// Palette: Carrara Alabaster (#EEF2F7) • Veronese Malachite (#2AC992) • Lancet Slate (#728EB0).
// Zero-Menu 1-Tap Chess Rook Grammar (ANCHORED_OCTAVES):
//   - Eight neighbor White keys (C to C') map 1:1 to Cloister Files I–VIII (evt.whiteSlot8 = 0..7).
//   - Tap a DIFFERENT file (col !== rook.c): slides White Alabaster Rook horizontally along its rank.
//   - Tap the Rook's OWN file (col === rook.c): charges Rook vertically straight up to Rank 8 (r = 0)!
//   - Deliver forced FIDE-orthodox Checkmate in 2 moves across 3 tactical compositions.

import {
  INK,
  seeded,
  clamp,
  lerp,
  SmoothSpring,
  paintStageBackdrop,
  drawLightPool,
  strokeInk,
  fillLuminousShape,
  drawStageDiamonds,
  drawStageCaption,
} from '../engine/lineArt.js';

const ALABASTER = '#EEF2F7';
const ALABASTER_RGB = '238, 242, 247';
const MALACHITE = '#2AC992';
const MALACHITE_RGB = '42, 201, 146';
const SLATE_LANCET = '#728EB0';
const SLATE_RGB = '114, 142, 176';
const GOLD_SEAM = '#D9B25F';
const CRIMSON_CHECK = '#FF4D6A';

const ROMAN_FILES = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII'];
const MOVE_BUDGET = 2;

const PUZZLES = [
  {
    // Puzzle 0: Back-Rank File Clearance
    // Black King at (0,6) is boxed behind Black Pawns (1,5),(1,6) locked by Cloister Pillars (2,5),(2,6),
    // with White Pawn (1,4) guarding (0,5) and Pillars at (0,7),(1,7). Black's ONLY move is waiting pawn (2,1)->(3,1).
    // Move 1: Tap col = 0 (File I) -> Rook slides (7,5) -> (7,0); Black pawn steps (2,1) -> (3,1).
    // Move 2: Tap col = 0 again -> Rook charges vertically (7,0) -> (0,0) for pure Back-Rank Checkmate!
    rook: [7, 5],
    whiteKing: [7, 7],
    whitePawns: [[1, 4]],
    blackKing: [0, 6],
    blackPawns: [
      [1, 5],
      [1, 6],
      [2, 1],
    ],
    pillars: [
      [0, 7],
      [1, 7],
      [2, 5],
      [2, 6],
      [3, 2],
      [4, 3],
    ],
  },
  {
    // Puzzle 1: King Opposition Distance Mate
    // Black King at (0,0) and White King at (2,1) guarding (1,0), (1,1), (1,2).
    // Sliding Rook too close (col = 0 or col = 2) gets captured by Black King after Ka8->b8!
    // Move 1: Tap col = 6 (File VII) -> Rook slides (7,1) -> (7,6); Black King forced (0,0) -> (0,1) into direct opposition!
    // Move 2: Tap col = 6 again -> Rook charges (7,6) -> (0,6) delivering King-Opposition Checkmate!
    rook: [7, 1],
    whiteKing: [2, 1],
    whitePawns: [],
    blackKing: [0, 0],
    blackPawns: [],
    pillars: [
      [3, 3],
      [4, 4],
      [2, 5],
      [3, 7],
    ],
  },
  {
    // Puzzle 2: Morphy's Quiet Zugzwang
    // Black King trapped at (0,7) behind locked h-pawns (1,7)/(2,7), with White King (2,5) guarding (1,5)&(1,6).
    // Immediate vertical charge on col = 6 blunders Rook to Kxg8 ((0,6) is unguarded!).
    // Move 1: Tap col = 2 (File III) -> Quiet slide (7,6) -> (7,2) releases stalemate & puts Black in Zugzwang (Kh8->g8)!
    // Move 2: Tap col = 2 again -> Rook rockets (7,2) -> (0,2), sweeping Rank 8 through (0,6)&(0,7) for Checkmate!
    rook: [7, 6],
    whiteKing: [2, 5],
    whitePawns: [[2, 7]],
    blackKing: [0, 7],
    blackPawns: [[1, 7]],
    pillars: [
      [3, 0],
      [4, 1],
      [3, 3],
      [5, 4],
    ],
  },
];

function inBounds(r, c) {
  return r >= 0 && r < 8 && c >= 0 && c < 8;
}

export const alabasterRookWorld = {
  id: '018_alabaster_rook',
  number: 18,
  chapter: 5,
  slotInChapter: 2,
  title: 'ALABASTER ROOK',
  subtitle: 'Gothic Cloister Checkmate',
  normalizationMode: 'ANCHORED_OCTAVES',
  pacing: 'untimed',

  create() {
    let foley = null;
    let puzzleIdx = 0;

    let rook = { r: 7, c: 5, alive: true };
    const rookRSp = new SmoothSpring(7, 210, 22);
    const rookCSp = new SmoothSpring(5, 210, 22);
    const recoilRSp = new SmoothSpring(0, 310, 18);
    const recoilCSp = new SmoothSpring(0, 310, 18);

    let whiteKing = { r: 7, c: 7 };
    let whitePawns = []; // [{ r, c, alive }]

    let blackKing = { r: 0, c: 6 };
    const bkRSp = new SmoothSpring(0, 195, 21);
    const bkCSp = new SmoothSpring(6, 195, 21);

    let blackPawns = []; // [{ r, c, alive, rSp, cSp }]
    let pillars = []; // [[r, c]]

    let movesUsed = 0;
    let mated = false;
    let statusBanner = '';
    let slideWake = null; // { r0, c0, r1, c1, alpha, color }
    let shockRings = []; // [{ r, c, rad, alpha, color }]

    let blackEchoTimer = 0;
    let failTimer = 0;
    let advanceTimer = 0;
    let clearHold = 0;
    let time = 0;

    function loadPuzzle(idx) {
      puzzleIdx = idx;
      const p = PUZZLES[idx];

      rook = { r: p.rook[0], c: p.rook[1], alive: true };
      rookRSp.snap(rook.r);
      rookCSp.snap(rook.c);
      recoilRSp.snap(0);
      recoilCSp.snap(0);

      whiteKing = { r: p.whiteKing[0], c: p.whiteKing[1] };
      whitePawns = p.whitePawns.map(([r, c]) => ({ r, c, alive: true }));

      blackKing = { r: p.blackKing[0], c: p.blackKing[1] };
      bkRSp.snap(blackKing.r);
      bkCSp.snap(blackKing.c);

      blackPawns = p.blackPawns.map(([r, c]) => ({
        r,
        c,
        alive: true,
        rSp: new SmoothSpring(r, 195, 21),
        cSp: new SmoothSpring(c, 195, 21),
      }));

      pillars = p.pillars.map(([r, c]) => [r, c]);

      movesUsed = 0;
      mated = false;
      statusBanner = '';
      slideWake = null;
      shockRings = [];
      blackEchoTimer = 0;
      failTimer = 0;
      advanceTimer = 0;
    }

    function hasPillarAt(r, c) {
      return pillars.some(([pr, pc]) => pr === r && pc === c);
    }

    function makeSimState() {
      return {
        rook: rook.alive ? [rook.r, rook.c] : null,
        wk: [whiteKing.r, whiteKing.c],
        wp: whitePawns.filter((p) => p.alive).map((p) => [p.r, p.c]),
        bk: [blackKing.r, blackKing.c],
        bp: blackPawns
          .map((p, idx) => (p.alive ? [p.r, p.c, idx] : null))
          .filter(Boolean),
      };
    }

    function simOccupied(sim, r, c) {
      if (hasPillarAt(r, c)) return true;
      if (sim.rook && sim.rook[0] === r && sim.rook[1] === c) return true;
      if (sim.wk[0] === r && sim.wk[1] === c) return true;
      if (sim.wp.some(([pr, pc]) => pr === r && pc === c)) return true;
      if (sim.bk[0] === r && sim.bk[1] === c) return true;
      if (sim.bp.some(([pr, pc]) => pr === r && pc === c)) return true;
      return false;
    }

    function simAttackedByWhite(sim, tr, tc) {
      // White King adjacency
      if (
        Math.abs(sim.wk[0] - tr) <= 1 &&
        Math.abs(sim.wk[1] - tc) <= 1 &&
        !(sim.wk[0] === tr && sim.wk[1] === tc)
      ) {
        return true;
      }
      // White Pawns attack diagonally upward (r - 1, c ± 1)
      for (const [pr, pc] of sim.wp) {
        if (pr - 1 === tr && Math.abs(pc - tc) === 1) return true;
      }
      // White Rook orthogonal rays (stopped by pillars or any piece)
      if (sim.rook) {
        const [rr, rc] = sim.rook;
        if (rr === tr && rc !== tc) {
          const step = tc > rc ? 1 : -1;
          let clear = true;
          for (let c = rc + step; c !== tc; c += step) {
            if (simOccupied(sim, rr, c)) {
              clear = false;
              break;
            }
          }
          if (clear) return true;
        }
        if (rc === tc && rr !== tr) {
          const step = tr > rr ? 1 : -1;
          let clear = true;
          for (let r = rr + step; r !== tr; r += step) {
            if (simOccupied(sim, r, rc)) {
              clear = false;
              break;
            }
          }
          if (clear) return true;
        }
      }
      return false;
    }

    function simAttackedByBlack(sim, tr, tc) {
      if (
        Math.abs(sim.bk[0] - tr) <= 1 &&
        Math.abs(sim.bk[1] - tc) <= 1 &&
        !(sim.bk[0] === tr && sim.bk[1] === tc)
      ) {
        return true;
      }
      for (const [pr, pc] of sim.bp) {
        if (pr + 1 === tr && Math.abs(pc - tc) === 1) return true;
      }
      return false;
    }

    function getLegalRookDestination(col) {
      if (!rook.alive) return null;
      const sim = makeSimState();
      const rr = rook.r;
      const rc = rook.c;
      let nr = rr;
      let nc = col;

      if (col !== rc) {
        // Horizontal slide along current rank
        const step = col > rc ? 1 : -1;
        for (let c = rc + step; c !== col; c += step) {
          if (simOccupied(sim, rr, c)) return null;
        }
        if (
          hasPillarAt(rr, col) ||
          (sim.wk[0] === rr && sim.wk[1] === col) ||
          sim.wp.some(([pr, pc]) => pr === rr && pc === col) ||
          (sim.bk[0] === rr && sim.bk[1] === col)
        ) {
          return null;
        }
      } else {
        // Vertical charge straight up to Rank 8 (r = 0)
        if (rr === 0) return null;
        for (let r = rr - 1; r >= 1; r--) {
          if (simOccupied(sim, r, rc)) return null;
        }
        if (
          hasPillarAt(0, rc) ||
          (sim.wk[0] === 0 && sim.wk[1] === rc) ||
          sim.wp.some(([pr, pc]) => pr === 0 && pc === rc) ||
          (sim.bk[0] === 0 && sim.bk[1] === rc)
        ) {
          return null;
        }
        nr = 0;
        nc = rc;
      }

      // Verify move does not leave White King in check
      const nextSim = {
        rook: [nr, nc],
        wk: sim.wk,
        wp: sim.wp,
        bk: sim.bk,
        bp: sim.bp.filter(([pr, pc]) => !(pr === nr && pc === nc)),
      };
      if (simAttackedByBlack(nextSim, nextSim.wk[0], nextSim.wk[1])) return null;
      return { r: nr, c: nc };
    }

    function getLegalBlackMoves() {
      const sim = makeSimState();
      const legal = [];

      // 1. Black King moves
      for (let dr = -1; dr <= 1; dr++) {
        for (let dc = -1; dc <= 1; dc++) {
          if (dr === 0 && dc === 0) continue;
          const nr = sim.bk[0] + dr;
          const nc = sim.bk[1] + dc;
          if (!inBounds(nr, nc) || hasPillarAt(nr, nc)) continue;
          if (sim.bp.some(([pr, pc]) => pr === nr && pc === nc)) continue;
          if (sim.wk[0] === nr && sim.wk[1] === nc) continue;

          const capturesRook = Boolean(sim.rook && sim.rook[0] === nr && sim.rook[1] === nc);
          const nextSim = {
            rook: capturesRook ? null : sim.rook,
            wk: sim.wk,
            wp: sim.wp.filter(([pr, pc]) => !(pr === nr && pc === nc)),
            bk: [nr, nc],
            bp: sim.bp,
          };
          if (!simAttackedByWhite(nextSim, nr, nc)) {
            legal.push({
              piece: 'king',
              toR: nr,
              toC: nc,
              capturesRook,
            });
          }
        }
      }

      // 2. Black Pawn steps & diagonal captures
      for (const [pr, pc, pawnIdx] of sim.bp) {
        const fr = pr + 1;
        if (inBounds(fr, pc) && !simOccupied(sim, fr, pc)) {
          const nextBp = sim.bp.map((entry) =>
            entry[2] === pawnIdx ? [fr, pc, pawnIdx] : entry
          );
          const nextSim = {
            rook: sim.rook,
            wk: sim.wk,
            wp: sim.wp,
            bk: sim.bk,
            bp: nextBp,
          };
          if (!simAttackedByWhite(nextSim, nextSim.bk[0], nextSim.bk[1])) {
            legal.push({
              piece: 'pawn',
              pawnIdx,
              toR: fr,
              toC: pc,
              capturesRook: false,
            });
          }
        }

        for (const dc of [-1, 1]) {
          const cr = pr + 1;
          const cc = pc + dc;
          if (!inBounds(cr, cc)) continue;
          const capturesRook = Boolean(sim.rook && sim.rook[0] === cr && sim.rook[1] === cc);
          const capturesWP = sim.wp.some(([wr, wc]) => wr === cr && wc === cc);
          if (!capturesRook && !capturesWP) continue;

          const nextBp = sim.bp.map((entry) =>
            entry[2] === pawnIdx ? [cr, cc, pawnIdx] : entry
          );
          const nextSim = {
            rook: capturesRook ? null : sim.rook,
            wk: sim.wk,
            wp: sim.wp.filter(([wr, wc]) => !(wr === cr && wc === cc)),
            bk: sim.bk,
            bp: nextBp,
          };
          if (!simAttackedByWhite(nextSim, nextSim.bk[0], nextSim.bk[1])) {
            legal.push({
              piece: 'pawn',
              pawnIdx,
              toR: cr,
              toC: cc,
              capturesRook,
            });
          }
        }
      }

      return legal;
    }

    function applyBlackMove(mv) {
      if (mv.capturesRook) {
        rook.alive = false;
        shockRings.push({ r: mv.toR, c: mv.toC, rad: 10, alpha: 1, color: CRIMSON_CHECK });
      }
      for (const wp of whitePawns) {
        if (wp.alive && wp.r === mv.toR && wp.c === mv.toC) wp.alive = false;
      }
      if (mv.piece === 'king') {
        blackKing.r = mv.toR;
        blackKing.c = mv.toC;
        bkRSp.target = mv.toR;
        bkCSp.target = mv.toC;
      } else {
        const bp = blackPawns[mv.pawnIdx];
        bp.r = mv.toR;
        bp.c = mv.toC;
        bp.rSp.target = mv.toR;
        bp.cSp.target = mv.toC;
      }
      blackEchoTimer = 0.16;
    }

    return {
      init(env) {
        foley = env.foley;
        clearHold = 0;
        time = 0;
        loadPuzzle(0);
      },

      resetRoom() {
        foley.playResetSoft();
        loadPuzzle(puzzleIdx);
      },

      onInput(evt) {
        if (evt.type !== 'noteOn') return;
        if (failTimer > 0 || advanceTimer > 0 || clearHold > 0) return;

        const col = evt.whiteSlot8;
        if (col === null || col === undefined || col < 0 || col >= 8) return;

        const dest = getLegalRookDestination(col);
        if (!dest) {
          // Blocked path or obstructed vertical file: crisp tactile recoil without spending a move!
          if (col === rook.c) {
            recoilRSp.kick(-5.2);
          } else {
            recoilCSp.kick(col > rook.c ? 5.2 : -5.2);
          }
          foley.playGraniteClang();
          return;
        }

        // Execute White Alabaster Rook glide or vertical mating charge!
        const prevR = rook.r;
        const prevC = rook.c;
        const dist = Math.abs(dest.r - prevR) + Math.abs(dest.c - prevC);

        for (const bp of blackPawns) {
          if (bp.alive && bp.r === dest.r && bp.c === dest.c) {
            bp.alive = false;
          }
        }

        rook.r = dest.r;
        rook.c = dest.c;
        rookRSp.target = dest.r;
        rookCSp.target = dest.c;
        movesUsed++;

        slideWake = {
          r0: prevR,
          c0: prevC,
          r1: dest.r,
          c1: dest.c,
          alpha: 0.9,
          color: prevR !== dest.r ? MALACHITE : ALABASTER,
        };
        shockRings.push({
          r: dest.r,
          c: dest.c,
          rad: 8,
          alpha: 0.85,
          color: prevR !== dest.r ? MALACHITE : ALABASTER,
        });
        foley.playChessSlide(dist);

        // Evaluate resulting position for Black
        const simNow = makeSimState();
        const bkInCheck = simAttackedByWhite(simNow, blackKing.r, blackKing.c);
        const blackMoves = getLegalBlackMoves();

        if (blackMoves.length === 0) {
          if (bkInCheck) {
            // CHECKMATE!
            mated = true;
            shockRings.push({
              r: blackKing.r,
              c: blackKing.c,
              rad: 12,
              alpha: 1,
              color: MALACHITE,
            });
            foley.playFossilPickup();
            if (puzzleIdx + 1 < PUZZLES.length) {
              advanceTimer = 0.65;
            } else {
              clearHold = 0.01;
              foley.playWorldStinger('tabletop');
            }
          } else {
            // Stalemate — soft reset so player discovers the Zugzwang release!
            statusBanner = 'Stalemate: the king has no legal move and is not in check. Resetting the board.';
            failTimer = 0.65;
          }
          return;
        }

        // Deterministic Black response:
        // 1. Capture blundered Rook immediately if legal (e.g. Kxg8 / Kxb8 / Kxc8!)
        const captureRookMove = blackMoves.find((m) => m.capturesRook);
        if (captureRookMove) {
          applyBlackMove(captureRookMove);
          statusBanner = 'The rook was captured. Resetting the board.';
          failTimer = 0.64;
          return;
        }

        // 2. Otherwise play deterministic reply (first legal move)
        const reply = blackMoves[0];
        applyBlackMove(reply);

        // 3. If White spent both moves without delivering Checkmate, soft reset
        if (movesUsed >= MOVE_BUDGET) {
          statusBanner = 'Two moves spent without checkmate. Resetting the board.';
          failTimer = 0.64;
        }
      },

      update(dt) {
        time += dt;
        rookRSp.update(dt);
        rookCSp.update(dt);
        recoilRSp.update(dt);
        recoilCSp.update(dt);
        bkRSp.update(dt);
        bkCSp.update(dt);
        for (const bp of blackPawns) {
          bp.rSp.update(dt);
          bp.cSp.update(dt);
        }

        if (blackEchoTimer > 0) {
          blackEchoTimer -= dt;
          if (blackEchoTimer <= 0) {
            foley.playChessSlide(1);
          }
        }

        if (slideWake) {
          slideWake.alpha -= dt * 1.15;
          if (slideWake.alpha <= 0) slideWake = null;
        }

        for (let i = shockRings.length - 1; i >= 0; i--) {
          shockRings[i].rad += dt * 95;
          shockRings[i].alpha -= dt * 1.65;
          if (shockRings[i].alpha <= 0) shockRings.splice(i, 1);
        }

        if (advanceTimer > 0) {
          advanceTimer -= dt;
          if (advanceTimer <= 0) loadPuzzle(puzzleIdx + 1);
          return null;
        }

        if (failTimer > 0) {
          failTimer -= dt;
          if (failTimer <= 0) {
            foley.playResetSoft();
            loadPuzzle(puzzleIdx);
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
        paintStageBackdrop(ctx, w, h, {
          spotX: w * 0.5,
          spotY: h * 0.33,
          spotColor: 'rgba(64, 118, 108, 0.28)',
        });

        // 1-Point Perspective Gothic Cloister Nave Geometry
        const naveFrontW = Math.min(w * 0.78, 730);
        const perspRatio = 0.56; // Far Rank-8 gallery is 56% width of foreground Rank-1 nave
        const topY = Math.floor(h * 0.29);
        const botY = Math.floor(h * 0.82);

        const proj = (u, v) => {
          const zScale = perspRatio / lerp(1.0, perspRatio, u / 8);
          const tY = (zScale - perspRatio) / (1.0 - perspRatio);
          const halfW = naveFrontW * 0.5 * zScale;
          return {
            x: w * 0.5 + ((v / 8) * 2 - 1) * halfW,
            y: lerp(topY, botY, tY),
            scale: zScale,
          };
        };

        // --- GOTHIC POINTED LANCET ARCADE OVER RANK-8 MATING GALLERY ---
        const archBaseLeft = proj(0, 0);
        const archBaseRight = proj(0, 8);
        const archTopY = Math.max(34, topY - 106);

        // Ambient moonlit glow behind the Gothic lancet windows
        drawLightPool(ctx, w * 0.5, (archTopY + topY) * 0.5, naveFrontW * 0.42, SLATE_RGB, 0.2);

        for (let c = 0; c < 8; c++) {
          const pL = proj(0, c);
          const pR = proj(0, c + 1);
          const midX = (pL.x + pR.x) * 0.5;
          const archW = pR.x - pL.x;
          const apexY = archTopY + 18;
          const springY = topY - 46;

          // Lancet aperture night glazing wash
          ctx.beginPath();
          ctx.moveTo(pL.x + 3, topY);
          ctx.lineTo(pL.x + 3, springY);
          ctx.quadraticCurveTo(pL.x + archW * 0.14, apexY + 8, midX, apexY);
          ctx.quadraticCurveTo(pR.x - archW * 0.14, apexY + 8, pR.x - 3, springY);
          ctx.lineTo(pR.x - 3, topY);
          ctx.closePath();
          ctx.fillStyle =
            c % 2 === 0 ? 'rgba(114, 142, 176, 0.11)' : 'rgba(42, 201, 146, 0.08)';
          ctx.fill();
          strokeInk(ctx, 'rgba(114, 142, 176, 0.46)', 1.35, 0);

          // Inner Gothic trefoil cusp & rose oculus tracery
          ctx.beginPath();
          ctx.arc(midX, apexY + 18, archW * 0.15, 0, Math.PI * 2);
          strokeInk(ctx, 'rgba(238, 242, 247, 0.24)', 1.0, 0);

          // Clustered stone pier colonnette
          ctx.beginPath();
          ctx.moveTo(pL.x, topY);
          ctx.lineTo(pL.x, springY - 4);
          strokeInk(ctx, SLATE_LANCET, 1.5, 0);
        }

        // Rightmost arcade pier & horizontal cornice entablature
        ctx.beginPath();
        ctx.moveTo(archBaseRight.x, topY);
        ctx.lineTo(archBaseRight.x, topY - 50);
        ctx.moveTo(archBaseLeft.x - 10, archTopY + 8);
        ctx.lineTo(archBaseRight.x + 10, archTopY + 8);
        strokeInk(ctx, SLATE_LANCET, 1.6, 4);

        // --- FORESHORTENED CLOISTER NAVE PAVEMENT (Veined Alabaster & Veronese Malachite) ---
        const cTL = proj(0, 0);
        const cTR = proj(0, 8);
        const cBR = proj(8, 8);
        const cBL = proj(8, 0);

        // Floor drop shadow on obsidian void
        ctx.beginPath();
        ctx.moveTo(cTL.x - 8, cTL.y + 6);
        ctx.lineTo(cTR.x + 8, cTR.y + 6);
        ctx.lineTo(cBR.x + 18, cBR.y + 28);
        ctx.lineTo(cBL.x - 18, cBL.y + 28);
        ctx.closePath();
        ctx.fillStyle = 'rgba(0, 0, 0, 0.62)';
        ctx.fill();

        for (let r = 0; r < 8; r++) {
          for (let c = 0; c < 8; c++) {
            const q0 = proj(r, c);
            const q1 = proj(r, c + 1);
            const q2 = proj(r + 1, c + 1);
            const q3 = proj(r + 1, c);
            const isLight = (r + c) % 2 === 0;

            ctx.beginPath();
            ctx.moveTo(q0.x, q0.y);
            ctx.lineTo(q1.x, q1.y);
            ctx.lineTo(q2.x, q2.y);
            ctx.lineTo(q3.x, q3.y);
            ctx.closePath();

            if (isLight) {
              ctx.fillStyle = r === 0 ? 'rgba(238, 242, 247, 0.22)' : 'rgba(182, 198, 218, 0.14)';
              ctx.fill();
              // Delicate Carrara marble diagonal mineral vein
              const vSeed = seeded(r * 19 + c * 31);
              ctx.beginPath();
              ctx.moveTo(lerp(q0.x, q3.x, 0.25 + vSeed * 0.4), lerp(q0.y, q3.y, 0.25 + vSeed * 0.4));
              ctx.lineTo(lerp(q0.x, q1.x, 0.45 + vSeed * 0.4), lerp(q0.y, q2.y, 0.65));
              strokeInk(ctx, 'rgba(238, 242, 247, 0.13)', 0.9, 0);
            } else {
              ctx.fillStyle = r === 0 ? 'rgba(26, 92, 74, 0.44)' : 'rgba(14, 44, 38, 0.62)';
              ctx.fill();
              // Subtle Veronese Malachite serpentine inset contour
              const inset = 0.12;
              ctx.beginPath();
              ctx.moveTo(lerp(q0.x, q2.x, inset), lerp(q0.y, q2.y, inset));
              ctx.lineTo(lerp(q1.x, q3.x, inset), lerp(q1.y, q3.y, inset));
              ctx.lineTo(lerp(q2.x, q0.x, inset), lerp(q2.y, q0.y, inset));
              ctx.lineTo(lerp(q3.x, q1.x, inset), lerp(q3.y, q1.y, inset));
              ctx.closePath();
              strokeInk(ctx, 'rgba(42, 201, 146, 0.18)', 0.9, 0);
            }
          }
        }

        // Diagonal Volumetric Moonbeams Streaming Across the Cloister Pavement (ZERO dust motes!)
        for (const [colStart, widthCols] of [
          [0.6, 1.3],
          [3.2, 1.4],
          [5.8, 1.3],
        ]) {
          const m0 = proj(0, colStart);
          const m1 = proj(0, colStart + widthCols);
          const m2 = proj(7.2, Math.min(8, colStart + widthCols + 1.3));
          const m3 = proj(7.2, Math.min(8, colStart + 1.3));
          ctx.beginPath();
          ctx.moveTo(m0.x, topY - 40);
          ctx.lineTo(m1.x, topY - 40);
          ctx.lineTo(m2.x, m2.y);
          ctx.lineTo(m3.x, m3.y);
          ctx.closePath();
          const beamGrad = ctx.createLinearGradient(m0.x, topY - 40, m2.x, m2.y);
          beamGrad.addColorStop(0, 'rgba(114, 142, 176, 0.11)');
          beamGrad.addColorStop(0.55, 'rgba(42, 201, 146, 0.05)');
          beamGrad.addColorStop(1, 'rgba(5, 7, 12, 0)');
          ctx.fillStyle = beamGrad;
          ctx.fill();
        }

        // Rank-8 Mating Gallery Luminous Sanctum Frame (r = 0)
        const g0 = proj(0, 0);
        const g1 = proj(0, 8);
        const g2 = proj(1, 8);
        const g3 = proj(1, 0);
        ctx.beginPath();
        ctx.moveTo(g0.x, g0.y);
        ctx.lineTo(g1.x, g1.y);
        ctx.lineTo(g2.x, g2.y);
        ctx.lineTo(g3.x, g3.y);
        ctx.closePath();
        strokeInk(ctx, 'rgba(42, 201, 146, 0.44)', 1.5, 5);

        // Outer Cloister Pavement Bevel Border
        ctx.beginPath();
        ctx.moveTo(cTL.x, cTL.y);
        ctx.lineTo(cTR.x, cTR.y);
        ctx.lineTo(cBR.x, cBR.y);
        ctx.lineTo(cBL.x, cBL.y);
        ctx.closePath();
        strokeInk(ctx, SLATE_LANCET, 1.8, 5);

        // --- FOREGROUND CARVED CARRARA & SLATE NAVE THRESHOLD STEP (Files I–VIII) ---
        const stepH = 22;
        ctx.beginPath();
        ctx.moveTo(cBL.x, cBL.y);
        ctx.lineTo(cBR.x, cBR.y);
        ctx.lineTo(cBR.x + 6, cBR.y + stepH);
        ctx.lineTo(cBL.x - 6, cBL.y + stepH);
        ctx.closePath();
        ctx.fillStyle = '#0B111B';
        ctx.fill();
        strokeInk(ctx, SLATE_LANCET, 1.5, 0);

        // Subtle Gold Seams at III|IV (c = 3, E|F) and VII|VIII (c = 7, B|C)
        for (const seamC of [3, 7]) {
          const sTop = proj(0, seamC);
          const sBot = proj(8, seamC);
          ctx.beginPath();
          ctx.moveTo(sTop.x, sTop.y);
          ctx.lineTo(sBot.x, sBot.y + stepH);
          strokeInk(ctx, GOLD_SEAM, 1.75, 5);

          // Inlaid diamond gold boss on threshold
          ctx.beginPath();
          ctx.moveTo(sBot.x, sBot.y - 4);
          ctx.lineTo(sBot.x + 4, sBot.y);
          ctx.lineTo(sBot.x, sBot.y + 4);
          ctx.lineTo(sBot.x - 4, sBot.y);
          ctx.closePath();
          ctx.fillStyle = GOLD_SEAM;
          ctx.fill();
        }

        // Carved Roman File Numerals I – VIII on Threshold Step
        ctx.font = '600 11px "IBM Plex Mono", monospace';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        for (let c = 0; c < 8; c++) {
          const fL = proj(8, c);
          const fR = proj(8, c + 1);
          const fx = (fL.x + fR.x) * 0.5;
          const isRookFile = rook.alive && rook.c === c;
          ctx.fillStyle = isRookFile ? MALACHITE : ALABASTER;
          ctx.fillText(ROMAN_FILES[c], fx, cBL.y + stepH * 0.52);
        }

        // --- ZERO-MENU LEGAL ROOK TRAJECTORY & MATING CHARGE FILAMENT ---
        if (rook.alive && failTimer <= 0 && advanceTimer <= 0 && clearHold <= 0) {
          const rCenter = proj(rookRSp.value + 0.5, rookCSp.value + 0.5);
          for (let c = 0; c < 8; c++) {
            const leg = getLegalRookDestination(c);
            if (!leg) continue;
            const dPt = proj(leg.r + 0.5, leg.c + 0.5);
            if (c === rook.c) {
              // Unobstructed Vertical Charge Spire up to Rank-8 Mating Gallery!
              ctx.save();
              ctx.setLineDash([5, 5]);
              ctx.beginPath();
              ctx.moveTo(rCenter.x, rCenter.y - 6);
              ctx.lineTo(dPt.x, dPt.y);
              strokeInk(ctx, MALACHITE, 1.8, 8);
              ctx.restore();

              const pulse = Math.sin(time * 5.2) * 2;
              ctx.beginPath();
              ctx.ellipse(
                dPt.x,
                dPt.y,
                (14 + pulse) * dPt.scale,
                (8 + pulse * 0.5) * dPt.scale,
                0,
                0,
                Math.PI * 2
              );
              strokeInk(ctx, MALACHITE, 1.6, 8);
            } else {
              // Reachable horizontal slide square pip
              ctx.beginPath();
              ctx.ellipse(dPt.x, dPt.y, 4.5 * dPt.scale, 2.7 * dPt.scale, 0, 0, Math.PI * 2);
              ctx.fillStyle = 'rgba(238, 242, 247, 0.42)';
              ctx.fill();
            }
          }
        }

        // Slide Wake Ribbon & Check/Mate Laser Ray
        if (slideWake) {
          const p0 = proj(slideWake.r0 + 0.5, slideWake.c0 + 0.5);
          const p1 = proj(slideWake.r1 + 0.5, slideWake.c1 + 0.5);
          ctx.save();
          ctx.globalAlpha = clamp(slideWake.alpha, 0, 1);
          ctx.beginPath();
          ctx.moveTo(p0.x, p0.y);
          ctx.lineTo(p1.x, p1.y);
          strokeInk(ctx, slideWake.color, 2.4, 10);
          ctx.restore();
        }

        const simRender = makeSimState();
        const bkCheckedNow = simAttackedByWhite(simRender, blackKing.r, blackKing.c);
        if (bkCheckedNow && rook.alive) {
          const rPt = proj(rookRSp.value + 0.5, rookCSp.value + 0.5);
          const kPt = proj(bkRSp.value + 0.5, bkCSp.value + 0.5);
          if (rook.r === blackKing.r || rook.c === blackKing.c) {
            ctx.beginPath();
            ctx.moveTo(rPt.x, rPt.y - 14 * rPt.scale);
            ctx.lineTo(kPt.x, kPt.y - 14 * kPt.scale);
            strokeInk(ctx, mated ? MALACHITE : CRIMSON_CHECK, 2.4, 12);
          }
        }

        for (const sr of shockRings) {
          const pt = proj(sr.r + 0.5, sr.c + 0.5);
          ctx.save();
          ctx.globalAlpha = clamp(sr.alpha, 0, 1);
          ctx.beginPath();
          ctx.ellipse(pt.x, pt.y, sr.rad * pt.scale, sr.rad * 0.55 * pt.scale, 0, 0, Math.PI * 2);
          strokeInk(ctx, sr.color, 2.0, 10);
          ctx.restore();
        }

        // --- BACK-TO-FRONT 3D ARCHITECTURAL ENTITIES (Pillars, Pawns, Kings, Crenellated Rook) ---
        const entities = [];

        for (const [pr, pc] of pillars) {
          entities.push({ kind: 'pillar', r: pr, c: pc, sortR: pr });
        }
        for (const wp of whitePawns) {
          if (wp.alive) entities.push({ kind: 'wpawn', r: wp.r, c: wp.c, sortR: wp.r + 0.01 });
        }
        for (const bp of blackPawns) {
          if (bp.alive) {
            entities.push({
              kind: 'bpawn',
              r: bp.rSp.value,
              c: bp.cSp.value,
              sortR: bp.rSp.value + 0.01,
            });
          }
        }
        entities.push({
          kind: 'wking',
          r: whiteKing.r,
          c: whiteKing.c,
          sortR: whiteKing.r + 0.02,
        });
        entities.push({
          kind: 'bking',
          r: bkRSp.value,
          c: bkCSp.value,
          inCheck: bkCheckedNow,
          sortR: bkRSp.value + 0.02,
        });
        if (rook.alive) {
          entities.push({
            kind: 'rook',
            r: rookRSp.value + recoilRSp.value * 0.05,
            c: rookCSp.value + recoilCSp.value * 0.05,
            sortR: rookRSp.value + 0.03,
          });
        }

        entities.sort((a, b) => a.sortR - b.sortR);

        const unitScale = naveFrontW / 620;
        for (const ent of entities) {
          const pt = proj(ent.r + 0.5, ent.c + 0.5);
          const sc = pt.scale * unitScale;
          if (ent.kind === 'pillar') {
            drawCloisterPillar(ctx, pt.x, pt.y, sc);
          } else if (ent.kind === 'wpawn') {
            drawSculptedPawn(ctx, pt.x, pt.y, sc, true);
          } else if (ent.kind === 'bpawn') {
            drawSculptedPawn(ctx, pt.x, pt.y, sc, false);
          } else if (ent.kind === 'wking') {
            drawCrownedKing(ctx, pt.x, pt.y, sc, true, false, false);
          } else if (ent.kind === 'bking') {
            drawCrownedKing(ctx, pt.x, pt.y, sc, false, ent.inCheck, mated);
          } else if (ent.kind === 'rook') {
            drawAlabasterRook(ctx, pt.x, pt.y, sc);
          }
        }

        // --- DIEGETIC 2-MOVE BUDGET CRESTS (Top-Left) & STAGE DIAMONDS (Top-Right) ---
        const movesLeft = Math.max(0, MOVE_BUDGET - movesUsed);
        for (let i = 0; i < MOVE_BUDGET; i++) {
          const mx = 42 + i * 26;
          const my = 34;
          const active = i < movesLeft;
          drawMiniRookSeal(ctx, mx, my, active);
        }

        drawStageDiamonds(ctx, w - 40, 34, PUZZLES.length, puzzleIdx, MALACHITE);

        let captionText =
          puzzleIdx === 0
            ? 'Tap a numbered key 1 to 8 to slide sideways, or tap your current column to charge forward.'
            : puzzleIdx === 1
            ? 'Checkmate in two moves. Keep the rook out of reach of the opposing king.'
            : 'Checkmate in two moves. Leave the opposing king a legal reply so you avoid stalemate.';
        let captionAccent = SLATE_LANCET;
        if (mated) {
          captionText =
            puzzleIdx + 1 < PUZZLES.length
              ? 'Checkmate. Opening the next cloister board.'
              : 'All three checkmates solved.';
          captionAccent = MALACHITE;
        } else if (statusBanner) {
          captionText = statusBanner;
          captionAccent = CRIMSON_CHECK;
        }

        drawStageCaption(ctx, w, h, captionText, {
          color: INK.chalkSoft,
          accent: captionAccent,
        });
      },

      getPianoSpec(frame) {
        const anchor = frame?.octaveAnchorC ?? 60;
        const keyLabels = {};
        [0, 2, 4, 5, 7, 9, 11, 12].forEach((off, i) => {
          keyLabels[anchor + off] = String(i + 1);
        });
        return { range: [48, 72], keyLabels, leftNote: 'ROOK: STRAIGHT LINES' };
      },

      destroy() {},
    };
  },
};

function drawRakingShadow(ctx, x, y, rx, ry) {
  ctx.beginPath();
  ctx.ellipse(x + rx * 0.55, y + ry * 0.35, rx * 1.25, ry * 0.85, 0.18, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(0, 0, 0, 0.56)';
  ctx.fill();
}

function drawCloisterPillar(ctx, x, y, sc) {
  const w = 18 * sc;
  const h = 42 * sc;
  drawRakingShadow(ctx, x, y, w * 0.95, 7 * sc);

  // Octagonal Gothic pier plinth & fluted dark basalt/slate shaft
  ctx.beginPath();
  ctx.moveTo(x - w, y);
  ctx.lineTo(x - w * 0.82, y - h);
  ctx.lineTo(x, y - h - 6 * sc);
  ctx.lineTo(x + w * 0.82, y - h);
  ctx.lineTo(x + w, y);
  ctx.lineTo(x, y + 6 * sc);
  ctx.closePath();
  ctx.fillStyle = '#090F18';
  ctx.fill();
  strokeInk(ctx, SLATE_LANCET, 1.5, 3);

  // Fluted vertical lancet ribs + capital collar
  ctx.beginPath();
  ctx.moveTo(x, y + 6 * sc);
  ctx.lineTo(x, y - h - 6 * sc);
  ctx.moveTo(x - w * 0.44, y + 3 * sc);
  ctx.lineTo(x - w * 0.4, y - h);
  ctx.moveTo(x + w * 0.44, y + 3 * sc);
  ctx.lineTo(x + w * 0.4, y - h);
  ctx.moveTo(x - w * 0.92, y - h + 4 * sc);
  ctx.lineTo(x, y - h + 9 * sc);
  ctx.lineTo(x + w * 0.92, y - h + 4 * sc);
  strokeInk(ctx, 'rgba(114, 142, 176, 0.45)', 1.05, 0);
}

function drawAlabasterRook(ctx, x, y, sc) {
  const baseW = 19 * sc;
  const towerH = 44 * sc;

  drawLightPool(ctx, x, y - towerH * 0.35, 36 * sc, ALABASTER_RGB, 0.28);
  drawRakingShadow(ctx, x, y, baseW, 8 * sc);

  // Molded Carrara plinth ellipse
  ctx.beginPath();
  ctx.ellipse(x, y, baseW, 7.5 * sc, 0, 0, Math.PI * 2);
  ctx.fillStyle = '#182230';
  ctx.fill();
  strokeInk(ctx, ALABASTER, 1.7, 6);

  // Tapered crenellated tower silhouette (3 battlements / merlons & 2 crenels!)
  const topY = y - towerH;
  const topW = 15.5 * sc;
  const neckW = 12 * sc;
  const merlonH = 6.5 * sc;

  ctx.beginPath();
  ctx.moveTo(x - baseW * 0.86, y - 2 * sc);
  ctx.quadraticCurveTo(x - neckW, y - towerH * 0.5, x - neckW, topY + merlonH + 4 * sc);
  // Cantilevered parapet cornice
  ctx.lineTo(x - topW, topY + merlonH);
  ctx.lineTo(x - topW, topY);
  // Left merlon -> left crenel -> center merlon -> right crenel -> right merlon
  ctx.lineTo(x - topW * 0.42, topY);
  ctx.lineTo(x - topW * 0.42, topY + merlonH * 0.62);
  ctx.lineTo(x - topW * 0.18, topY + merlonH * 0.62);
  ctx.lineTo(x - topW * 0.18, topY);
  ctx.lineTo(x + topW * 0.18, topY);
  ctx.lineTo(x + topW * 0.18, topY + merlonH * 0.62);
  ctx.lineTo(x + topW * 0.42, topY + merlonH * 0.62);
  ctx.lineTo(x + topW * 0.42, topY);
  ctx.lineTo(x + topW, topY);
  ctx.lineTo(x + topW, topY + merlonH);
  ctx.lineTo(x + neckW, topY + merlonH + 4 * sc);
  ctx.quadraticCurveTo(x + neckW, y - towerH * 0.5, x + baseW * 0.86, y - 2 * sc);
  ctx.closePath();

  fillLuminousShape(ctx, {
    cx: x - 3 * sc,
    cy: y - towerH * 0.55,
    radius: towerH * 0.85,
    strokeColor: ALABASTER,
    innerRgb: ALABASTER_RGB,
    coreAlpha: 0.48,
    edgeAlpha: 0.14,
    lineWidth: 1.9,
    glow: 10,
  });

  // Parapet collar line & Gothic arrow-loop slit on tower breast
  ctx.beginPath();
  ctx.moveTo(x - neckW, topY + merlonH + 4 * sc);
  ctx.lineTo(x + neckW, topY + merlonH + 4 * sc);
  ctx.moveTo(x, y - towerH * 0.62);
  ctx.lineTo(x, y - towerH * 0.34);
  strokeInk(ctx, MALACHITE, 1.25, 4);
}

function drawCrownedKing(ctx, x, y, sc, isWhite, inCheck, isMated) {
  const baseW = 18.5 * sc;
  const h = 52 * sc;
  const strokeCol = isWhite ? ALABASTER : inCheck ? (isMated ? MALACHITE : CRIMSON_CHECK) : MALACHITE;
  const rgb = isWhite ? ALABASTER_RGB : inCheck && !isMated ? '255, 77, 106' : MALACHITE_RGB;

  drawLightPool(ctx, x, y - h * 0.4, 34 * sc, rgb, inCheck ? 0.34 : 0.2);
  drawRakingShadow(ctx, x, y, baseW, 8 * sc);

  if (inCheck) {
    ctx.beginPath();
    ctx.ellipse(x, y, baseW * 1.32, 10 * sc, 0, 0, Math.PI * 2);
    strokeInk(ctx, isMated ? MALACHITE : CRIMSON_CHECK, 1.9, 10);
  }

  // Elliptical plinth
  ctx.beginPath();
  ctx.ellipse(x, y, baseW, 7 * sc, 0, 0, Math.PI * 2);
  ctx.fillStyle = isWhite ? '#16202E' : '#081814';
  ctx.fill();
  strokeInk(ctx, strokeCol, 1.6, 5);

  // Royal robe & flared lily-crown silhouette
  const crownY = y - h + 12 * sc;
  ctx.beginPath();
  ctx.moveTo(x - baseW * 0.82, y - 2 * sc);
  ctx.quadraticCurveTo(x - 10 * sc, y - h * 0.45, x - 11 * sc, crownY + 8 * sc);
  ctx.lineTo(x - 14.5 * sc, crownY);
  ctx.lineTo(x - 5.5 * sc, crownY + 4 * sc);
  ctx.lineTo(x, crownY - 3 * sc);
  ctx.lineTo(x + 5.5 * sc, crownY + 4 * sc);
  ctx.lineTo(x + 14.5 * sc, crownY);
  ctx.lineTo(x + 11 * sc, crownY + 8 * sc);
  ctx.quadraticCurveTo(x + 10 * sc, y - h * 0.45, x + baseW * 0.82, y - 2 * sc);
  ctx.closePath();

  fillLuminousShape(ctx, {
    cx: x,
    cy: y - h * 0.48,
    radius: h * 0.72,
    strokeColor: strokeCol,
    innerRgb: rgb,
    coreAlpha: isWhite ? 0.38 : 0.34,
    edgeAlpha: 0.09,
    lineWidth: 1.75,
    glow: 8,
  });

  // Sovereign cross finial atop crown
  const crossTop = y - h - 2 * sc;
  ctx.beginPath();
  ctx.moveTo(x, crownY - 3 * sc);
  ctx.lineTo(x, crossTop);
  ctx.moveTo(x - 4.5 * sc, crossTop + 4.5 * sc);
  ctx.lineTo(x + 4.5 * sc, crossTop + 4.5 * sc);
  strokeInk(ctx, isWhite ? GOLD_SEAM : strokeCol, 1.65, 6);
}

function drawSculptedPawn(ctx, x, y, sc, isWhite) {
  const baseW = 13.5 * sc;
  const h = 30 * sc;
  const strokeCol = isWhite ? ALABASTER : MALACHITE;
  const rgb = isWhite ? ALABASTER_RGB : MALACHITE_RGB;

  drawRakingShadow(ctx, x, y, baseW, 5.5 * sc);

  // Turned Staunton plinth + tapered stem
  ctx.beginPath();
  ctx.moveTo(x - baseW, y);
  ctx.quadraticCurveTo(x - 6 * sc, y - h * 0.45, x - 7.5 * sc, y - h * 0.68);
  ctx.lineTo(x + 7.5 * sc, y - h * 0.68);
  ctx.quadraticCurveTo(x + 6 * sc, y - h * 0.45, x + baseW, y);
  ctx.quadraticCurveTo(x, y + 5 * sc, x - baseW, y);
  ctx.closePath();

  fillLuminousShape(ctx, {
    cx: x,
    cy: y - h * 0.35,
    radius: h * 0.65,
    strokeColor: strokeCol,
    innerRgb: rgb,
    coreAlpha: isWhite ? 0.34 : 0.28,
    edgeAlpha: 0.08,
    lineWidth: 1.5,
    glow: 5,
  });

  // Turned spherical finial head
  ctx.beginPath();
  ctx.arc(x, y - h * 0.84, 5.5 * sc, 0, Math.PI * 2);
  ctx.fillStyle = isWhite ? '#1D2838' : '#0A201A';
  ctx.fill();
  strokeInk(ctx, strokeCol, 1.5, 5);
}

function drawMiniRookSeal(ctx, cx, cy, active) {
  ctx.beginPath();
  ctx.moveTo(cx - 6, cy + 7);
  ctx.lineTo(cx - 5, cy - 4);
  ctx.lineTo(cx - 7, cy - 4);
  ctx.lineTo(cx - 7, cy - 8);
  ctx.lineTo(cx - 3, cy - 8);
  ctx.lineTo(cx - 3, cy - 5);
  ctx.lineTo(cx + 3, cy - 5);
  ctx.lineTo(cx + 3, cy - 8);
  ctx.lineTo(cx + 7, cy - 8);
  ctx.lineTo(cx + 7, cy - 4);
  ctx.lineTo(cx + 5, cy - 4);
  ctx.lineTo(cx + 6, cy + 7);
  ctx.closePath();
  if (active) {
    ctx.fillStyle = 'rgba(238, 242, 247, 0.22)';
    ctx.fill();
  }
  strokeInk(ctx, active ? ALABASTER : INK.slate, 1.35, active ? 6 : 0);
}
