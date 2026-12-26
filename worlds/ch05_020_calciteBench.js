// worlds/ch05_020_calciteBench.js — #020 CALCITE BENCH (Chapter 05 • Slot 4 Twist!)
// Nocturne Instrument Cinema v2: Bell Labs Matte-Anodized Optical Breadboard & HeNe Laser Table.
// Palette: HeNe Laser Ruby (#FF2A58) • Iceland Spar Cyan (#70F2FF) • Phosphor Mint (#5AF2A5).
// Slot-4 Undocumented Twist Grammar (ANCHORED_OCTAVES across 8 Optical Columns 0..7):
//   - Monophonic Tap on Column `c`: Rotates precision brass mirror stage `c` through
//     0 ('—' pass-through) -> 1 ('/' 45° North) -> -1 ('\\' 135° South) -> 0.
//   - THE TWIST (Sustained 2+ Column Chord, heldCols.size >= 2):
//     Overhead rhombohedral Iceland Spar Calcite Prisms lower via SmoothSpring into every held
//     column for as long as held — turning each held mount into a 50/50 Birefringent Beam-Splitter
//     that BOTH transmits 50% horizontally (+X) AND reflects 50% vertically (North '/' by default,
//     or South '\\' if pre-angled to -1)!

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
  drawTechFrame,
  drawStageDiamonds,
  drawStageCaption,
  drawStageHeader,
} from '../engine/lineArt.js';

const RUBY = '#FF2A58';
const RUBY_RGB = '255, 42, 88';
const RUBY_CORE = '#FFD6E2';
const SPAR_CYAN = '#70F2FF';
const SPAR_RGB = '112, 242, 255';
const MINT = '#5AF2A5';
const MINT_RGB = '90, 242, 165';
const BRASS = '#D8A85A';
const BRASS_RGB = '216, 168, 90';

const NUM_COLS = 8;

const BENCHES = [
  {
    // Bench 0 (Single-Sensor Warmup — Teaches Monophonic Mirror Rotation):
    // Tap Col 05 (col = 4) once to set '/' North reflector -> 100% Ruby beam charges N4 in 0.55s!
    label: 'Bench I: First Alignment',
    sensors: [{ col: 4, wall: 'N' }],
    fuses: [],
    chargeSec: 0.55,
  },
  {
    // Bench 1 (Twin North Collectors — Reveals the 2-Key Calcite Beam-Splitter Twist!):
    // Single solid mirrors starve downstream columns; holding Col 03 + Col 06 (col 2 + col 5)
    // lowers 50/50 Iceland Spar prisms into both columns, charging N2 & N5 together in 0.65s!
    label: 'Bench II: Twin Collectors',
    sensors: [
      { col: 2, wall: 'N' },
      { col: 5, wall: 'N' },
    ],
    fuses: [],
    chargeSec: 0.65,
  },
  {
    // Bench 2 (3-Sensor North + South Birefringent Finale + Red Selenium Fuse at N7!):
    // 1) Tap Col 08 (col = 7) twice to angle solid mirror '\\' South (-1) away from North Fuse N7.
    // 2) Hold Col 02 + Col 05 (col 1 + col 4) simultaneously so Calcite prisms feed N1 & N4 while
    //    transmitting horizontal ruby light onward into solid '\\' mirror 7 -> S7!
    label: 'Bench III: Three Collectors',
    sensors: [
      { col: 1, wall: 'N' },
      { col: 4, wall: 'N' },
      { col: 7, wall: 'S' },
    ],
    fuses: [{ col: 7, wall: 'N' }],
    chargeSec: 0.68,
  },
];

function mirrorStateToRadians(state) {
  if (state === 1) return -Math.PI * 0.25; // '/' deflects +X -> North (-Y)
  if (state === -1) return Math.PI * 0.25; // '\' deflects +X -> South (+Y)
  return 0; // '—' open horizontal pass-through
}

export const calciteBenchWorld = {
  id: '020_calcite_bench',
  number: 20,
  chapter: 5,
  slotInChapter: 4,
  title: 'CALCITE BENCH',
  subtitle: 'Birefringent Ruby Laser Table',
  normalizationMode: 'ANCHORED_OCTAVES',
  pacing: 'untimed',

  create() {
    let foley = null;
    let benchIdx = 0;
    let mirrors = Array(NUM_COLS).fill(0); // 0 = pass-through, 1 = '/' North, -1 = '\' South
    const mirrorAngleSprings = Array.from({ length: NUM_COLS }, () => new SmoothSpring(0, 230, 22));
    const calciteDropSprings = Array.from({ length: NUM_COLS }, () => new SmoothSpring(0, 210, 20));

    // Active held MIDI notes -> column 0..7
    let noteToCol = new Map();
    let pendingSoloRotate = null; // { col, prevMirror, at } while 1st key of potential chord is still held

    let sensorStates = []; // [{ col, wall, charge, lit, litPower, chargeSpring }]
    let fuseStates = []; // [{ col, wall, heat, lit }]
    let fuseTripFlash = 0;
    let shockRings = [];
    let fuseSparks = [];

    // Cached optical ray graph computed deterministically each update/render
    let rayGraph = {
      horizSegments: [],
      vertSegments: [],
      nodes: [],
      dumpPower: 1,
      isBirefringent: false,
      heldCols: new Set(),
    };

    let advanceTimer = 0;
    let clearHold = 0;
    let time = 0;

    function getHeldCols() {
      return new Set(noteToCol.values());
    }

    function computeRayGraph() {
      const heldCols = getHeldCols();
      const isBirefringent = heldCols.size >= 2;
      const horizSegments = [];
      const vertSegments = [];
      const nodes = [];

      let power = 1.0;
      let segStartCol = -1; // -1 represents Left HeNe Laser Aperture

      for (let c = 0; c < NUM_COLS; c++) {
        if (power < 0.02) break;

        const hasCalcite = isBirefringent && heldCols.has(c);
        if (hasCalcite) {
          horizSegments.push({ fromCol: segStartCol, toCol: c, power });
          const reflDir = mirrors[c] === -1 ? 1 : -1; // -1 = North, +1 = South
          const wall = reflDir === -1 ? 'N' : 'S';
          const splitPower = power * 0.5;

          vertSegments.push({ col: c, wall, power: splitPower, fromCalcite: true });
          nodes.push({ col: c, kind: 'calcite', power, reflDir });

          power = splitPower;
          segStartCol = c;
        } else if (mirrors[c] !== 0) {
          horizSegments.push({ fromCol: segStartCol, toCol: c, power });
          const reflDir = mirrors[c] === 1 ? -1 : 1;
          const wall = reflDir === -1 ? 'N' : 'S';

          vertSegments.push({ col: c, wall, power, fromCalcite: false });
          nodes.push({ col: c, kind: 'mirror', power, reflDir });

          power = 0;
          break;
        }
      }

      let dumpPower = 0;
      if (power >= 0.02) {
        // 8 represents Right Graphite Beam Dump
        horizSegments.push({ fromCol: segStartCol, toCol: NUM_COLS, power });
        dumpPower = power;
      }

      rayGraph = {
        horizSegments,
        vertSegments,
        nodes,
        dumpPower,
        isBirefringent,
        heldCols,
      };
    }

    function loadBench(idx) {
      benchIdx = idx;
      const b = BENCHES[idx];
      mirrors = Array(NUM_COLS).fill(0);
      noteToCol.clear();
      pendingSoloRotate = null;

      for (let c = 0; c < NUM_COLS; c++) {
        mirrorAngleSprings[c].snap(0);
        calciteDropSprings[c].snap(0);
      }

      sensorStates = b.sensors.map((s) => ({
        col: s.col,
        wall: s.wall,
        charge: 0,
        lit: false,
        litPower: 0,
        chargeSpring: new SmoothSpring(0, 190, 21),
      }));

      fuseStates = b.fuses.map((f) => ({
        col: f.col,
        wall: f.wall,
        heat: 0,
        lit: false,
      }));

      fuseTripFlash = 0;
      shockRings = [];
      fuseSparks = [];
      advanceTimer = 0;
      computeRayGraph();
    }

    function triggerFuseBreaker(fz) {
      fuseTripFlash = 0.52;
      fz.heat = 0;
      foley?.playGraniteClang?.();
      shockRings.push({ col: fz.col, wall: fz.wall, r: 10, alpha: 1, color: INK.crimson });

      for (let i = 0; i < 9; i++) {
        const ang = Math.PI * 0.15 + seeded(i * 9.7 + time) * Math.PI * 0.7;
        const spd = 45 + seeded(i * 4.1) * 85;
        fuseSparks.push({
          col: fz.col,
          wall: fz.wall,
          ox: 0,
          oy: 0,
          vx: Math.cos(ang) * (i % 2 === 0 ? spd : -spd),
          vy: Math.sin(ang) * (fz.wall === 'N' ? spd : -spd),
          life: 0,
        });
      }

      for (const s of sensorStates) {
        s.charge = 0;
      }

      // Gently recoil offending mirror back to pass-through (non-lethal breaker!)
      const offendingState = fz.wall === 'N' ? 1 : -1;
      if (mirrors[fz.col] === offendingState) {
        mirrors[fz.col] = 0;
        mirrorAngleSprings[fz.col].target = 0;
      }
    }

    return {
      init(env) {
        foley = env?.foley || null;
        clearHold = 0;
        time = 0;
        loadBench(0);
      },

      resetRoom() {
        foley?.playResetSoft?.();
        loadBench(benchIdx);
      },

      onInput(evt, frame) {
        if (advanceTimer > 0 || clearHold > 0) return;

        if (evt.type === 'noteOff') {
          if (evt.note !== undefined && noteToCol.has(evt.note)) {
            noteToCol.delete(evt.note);
          } else if (evt.whiteSlot8 !== undefined && evt.whiteSlot8 !== null) {
            for (const [k, v] of noteToCol.entries()) {
              if (v === evt.whiteSlot8) {
                noteToCol.delete(k);
                break;
              }
            }
          }
          pendingSoloRotate = null;
          computeRayGraph();
          return;
        }

        if (evt.type !== 'noteOn') return;

        const col =
          evt.whiteSlot8 !== undefined
            ? evt.whiteSlot8
            : evt.isBlack
            ? null
            : frame?.whiteSlot8?.(evt.note) ?? null;

        if (col === null || col < 0 || col >= NUM_COLS) return;

        const wasBirefringent = getHeldCols().size >= 2;
        const noteKey = evt.note !== undefined ? evt.note : 1000 + col;
        noteToCol.set(noteKey, col);

        const heldCols = getHeldCols();

        if (heldCols.size === 1) {
          // Monophonic press: rotate mirror stage 0 -> 1 ('/') -> -1 ('\') -> 0
          const prevMirror = mirrors[col];
          pendingSoloRotate = { col, prevMirror, at: time };
          mirrors[col] = prevMirror === 0 ? 1 : prevMirror === 1 ? -1 : 0;
          mirrorAngleSprings[col].target = mirrorStateToRadians(mirrors[col]);
          foley?.playLaserToggle?.(false);
        } else {
          // 2+ Columns Held Together: Lower Iceland Spar Calcite Beam-Splitters!
          if (!wasBirefringent) {
            // If 2nd chord finger arrived right after 1st finger, restore 1st mount's pre-chord angle
            if (pendingSoloRotate !== null && time - pendingSoloRotate.at <= 0.28) {
              const { col: firstCol, prevMirror } = pendingSoloRotate;
              mirrors[firstCol] = prevMirror;
              mirrorAngleSprings[firstCol].target = mirrorStateToRadians(prevMirror);
              pendingSoloRotate = null;
            }
          }
          foley?.playLaserToggle?.(true);
        }

        computeRayGraph();
      },

      update(dt) {
        time += dt;
        const step = Math.min(dt, 0.05);
        const bench = BENCHES[benchIdx];

        computeRayGraph();

        // Update mirror stage rotation springs & overhead Calcite crystal carriage springs
        for (let c = 0; c < NUM_COLS; c++) {
          mirrorAngleSprings[c].target = mirrorStateToRadians(mirrors[c]);
          mirrorAngleSprings[c].update(step);

          const lowerCrystal = rayGraph.isBirefringent && rayGraph.heldCols.has(c);
          calciteDropSprings[c].target = lowerCrystal ? 1 : 0;
          calciteDropSprings[c].update(step);
        }

        if (fuseTripFlash > 0) {
          fuseTripFlash = Math.max(0, fuseTripFlash - step);
        }

        // Evaluate Volatile Red Selenium Fuses
        let anyFuseHit = false;
        for (const fz of fuseStates) {
          const hitRay = rayGraph.vertSegments.find(
            (seg) => seg.col === fz.col && seg.wall === fz.wall && seg.power >= 0.05
          );
          fz.lit = Boolean(hitRay);
          if (fz.lit && advanceTimer <= 0 && clearHold <= 0) {
            anyFuseHit = true;
            fz.heat = Math.min(1, fz.heat + step / 0.46);
            if (fz.heat >= 1) {
              triggerFuseBreaker(fz);
              computeRayGraph();
            }
          } else {
            fz.heat = Math.max(0, fz.heat - step * 2.4);
          }
        }

        // Evaluate Parabolic Phosphor Collector Horns
        let allCharged = sensorStates.length > 0;
        for (const s of sensorStates) {
          const hitRay = rayGraph.vertSegments.find(
            (seg) => seg.col === s.col && seg.wall === s.wall && seg.power >= 0.08
          );
          s.lit = Boolean(hitRay);
          s.litPower = hitRay ? hitRay.power : 0;

          if (advanceTimer > 0 || clearHold > 0) {
            s.charge = 1;
          } else if (s.lit && !anyFuseHit) {
            s.charge = Math.min(1, s.charge + step / bench.chargeSec);
          } else {
            s.charge = Math.max(0, s.charge - step * 2.1);
          }

          s.chargeSpring.target = s.charge;
          s.chargeSpring.update(step);

          if (s.charge < 0.999) {
            allCharged = false;
          }
        }

        if (allCharged && !anyFuseHit && advanceTimer <= 0 && clearHold <= 0) {
          foley?.playFossilPickup?.();
          for (const s of sensorStates) {
            shockRings.push({ col: s.col, wall: s.wall, r: 12, alpha: 1, color: MINT });
          }
          if (benchIdx + 1 < BENCHES.length) {
            advanceTimer = 0.56;
          } else {
            clearHold = 0.01;
            foley?.playWorldStinger?.('blueprint');
          }
        }

        for (let i = shockRings.length - 1; i >= 0; i--) {
          shockRings[i].r += step * 130;
          shockRings[i].alpha -= step * 1.75;
          if (shockRings[i].alpha <= 0) shockRings.splice(i, 1);
        }

        for (let i = fuseSparks.length - 1; i >= 0; i--) {
          const sp = fuseSparks[i];
          sp.life += step;
          sp.ox += sp.vx * step;
          sp.oy += sp.vy * step;
          if (sp.life > 0.36) fuseSparks.splice(i, 1);
        }

        if (advanceTimer > 0) {
          advanceTimer -= step;
          if (advanceTimer <= 0) {
            loadBench(benchIdx + 1);
          }
          return null;
        }

        if (clearHold > 0) {
          clearHold += step;
          if (clearHold >= 1.38) {
            return { cleared: true };
          }
        }

        return null;
      },

      render(ctx, w, h) {
        const bench = BENCHES[benchIdx];

        paintStageBackdrop(ctx, w, h, {
          spotX: w * 0.48,
          spotY: h * 0.5,
          spotColor: fuseTripFlash > 0 ? 'rgba(195, 28, 52, 0.32)' : 'rgba(165, 24, 58, 0.24)',
        });

        // Optical Breadboard Geometry
        const boardW = Math.min(960, w * 0.86);
        const boardH = Math.min(440, Math.max(300, h * 0.66));
        const boardX = (w - boardW) * 0.5;
        const boardY = Math.floor((h - boardH) * 0.52);
        const boardRight = boardX + boardW;
        const boardBot = boardY + boardH;

        const laserHousingW = Math.min(132, boardW * 0.15);
        const dumpW = 34;
        const trackLeft = boardX + laserHousingW + 18;
        const trackRight = boardRight - dumpW - 14;
        const colSpanW = trackRight - trackLeft;
        const colStep = colSpanW / NUM_COLS;
        const midY = Math.floor(boardY + boardH * 0.52);
        const northWallY = boardY + 38;
        const southWallY = boardBot - 38;

        const colCenterX = (c) => trackLeft + (c + 0.5) * colStep;

        // Header Label & Stage Progress Diamonds
        const modeTag = rayGraph.isBirefringent ? 'Calcite splitter active' : 'Mirror mode';
        drawStageHeader(
          ctx,
          boardX,
          Math.max(28, boardY - 24),
          `${bench.label} · ${modeTag}`,
          rayGraph.isBirefringent ? SPAR_CYAN : RUBY
        );

        drawStageDiamonds(ctx, boardRight, Math.max(28, boardY - 24), BENCHES.length, benchIdx, MINT);

        // --- PNEUMATIC ISOLATION LEGS UNDER OPTICAL BENCH ---
        drawPneumaticBenchLegs(ctx, boardX, boardRight, boardBot, h);

        // --- MATTE-ANODIZED BELL LABS OPTICAL BREADBOARD SLAB ---
        drawOpticalBreadboard(ctx, {
          boardX,
          boardY,
          boardW,
          boardH,
          trackLeft,
          trackRight,
          colStep,
          midY,
          northWallY,
          southWallY,
        });

        // --- CYLINDRICAL GLASS HeNe RUBY LASER TUBE (LEFT BEZEL) ---
        const apertureX = boardX + laserHousingW + 4;
        drawHeNeLaserTube(ctx, {
          x0: boardX + 14,
          apertureX,
          midY,
          time,
        });

        // --- FINNED GRAPHITE BEAM DUMP (RIGHT BEZEL) ---
        const dumpX = boardRight - dumpW;
        drawGraphiteBeamDump(ctx, {
          dumpX,
          midY,
          dumpPower: rayGraph.dumpPower,
        });

        // --- PARABOLIC PHOSPHOR COLLECTOR HORNS (NORTH & SOUTH RAILS) ---
        for (const s of sensorStates) {
          const sx = colCenterX(s.col);
          const sy = s.wall === 'N' ? northWallY : southWallY;
          drawPhosphorCollectorHorn(ctx, {
            cx: sx,
            cy: sy,
            wall: s.wall,
            charge: s.chargeSpring.value,
            lit: s.lit,
            litPower: s.litPower,
            time,
          });
        }

        // --- VOLATILE RED SELENIUM FUSES ---
        for (const fz of fuseStates) {
          const fx = colCenterX(fz.col);
          const fy = fz.wall === 'N' ? northWallY : southWallY;
          drawSeleniumFuse(ctx, {
            cx: fx,
            cy: fy,
            wall: fz.wall,
            heat: fz.heat,
            lit: fz.lit,
            time,
          });
        }

        // --- PRECISION BRASS MICROMETER ROTATION STAGES (COLS 01..08) ---
        for (let c = 0; c < NUM_COLS; c++) {
          const cx = colCenterX(c);
          const dropVal = calciteDropSprings[c].value;
          drawMicrometerStageBase(ctx, {
            col: c,
            cx,
            cy: midY,
            state: mirrors[c],
            calciteBlend: dropVal,
            southWallY,
          });
        }

        // --- COHERENT RUBY HeNe LASER RAYS & BIREFRINGENT SPLITS ---
        drawLaserRayNetwork(ctx, {
          rayGraph,
          apertureX,
          dumpX,
          colCenterX,
          midY,
          northWallY,
          southWallY,
          time,
        });

        // --- FIRST-SURFACE MIRROR OPTICS ON MICROMETER TURRETS ---
        for (let c = 0; c < NUM_COLS; c++) {
          const cx = colCenterX(c);
          drawMirrorOptic(ctx, {
            cx,
            cy: midY,
            angleRad: mirrorAngleSprings[c].value,
            state: mirrors[c],
            calciteBlend: calciteDropSprings[c].value,
          });
        }

        // --- OVERHEAD ACTUATOR RAIL & RHOMBOHEDRAL ICELAND SPAR CALCITE PRISMS ---
        drawCalciteActuatorBridge(ctx, {
          trackLeft,
          trackRight,
          colCenterX,
          northWallY,
          midY,
          calciteDropSprings,
          mirrors,
          isBirefringent: rayGraph.isBirefringent,
        });

        // Harmonic Lock Rings & Fuse Breaker Sparks
        for (const sr of shockRings) {
          const rx = colCenterX(sr.col);
          const ry = sr.wall === 'N' ? northWallY : southWallY;
          ctx.save();
          ctx.globalAlpha = Math.max(0, sr.alpha);
          ctx.beginPath();
          ctx.arc(rx, ry, sr.r, 0, Math.PI * 2);
          strokeInk(ctx, sr.color, 1.9, 10);
          ctx.restore();
        }

        if (fuseSparks.length > 0) {
          ctx.beginPath();
          for (const sp of fuseSparks) {
            const sx = colCenterX(sp.col) + sp.ox;
            const sy = (sp.wall === 'N' ? northWallY : southWallY) + sp.oy;
            ctx.moveTo(sx, sy);
            ctx.lineTo(sx - sp.vx * 0.04, sy - sp.vy * 0.04);
          }
          strokeInk(ctx, INK.crimson, 1.7, 8);
        }

        // Bottom Optical Bench Caption
        let captionText =
          benchIdx === 0
            ? 'Tap a numbered key to cycle its mirror angle and shine the beam into the collector.'
            : benchIdx === 1
            ? rayGraph.isBirefringent
              ? 'Splitters lowered: half the beam reflects up and half continues right.'
              : 'HOLD TWO KEYS TOGETHER (or use Latch [L]) to drop glass splitters into both mounts.'
            : 'Tap Mount 8 twice to angle south away from the red fuse, then hold Mounts 2 and 5 together.';
        let captionAccent = rayGraph.isBirefringent ? SPAR_CYAN : RUBY;
        if (fuseTripFlash > 0) {
          captionText = 'Laser hit the red fuse. Breaker tripped.';
          captionAccent = INK.crimson;
        } else if (advanceTimer > 0) {
          captionText = 'Collectors charged. Aligning the next optical bench.';
          captionAccent = MINT;
        } else if (clearHold > 0) {
          captionText = 'All three optical benches aligned.';
          captionAccent = MINT;
        }

        drawStageCaption(ctx, w, h, captionText, {
          color: INK.chalkSoft,
          accent: captionAccent,
          yOffset: 16,
        });
      },

      getPianoSpec(frame) {
        const anchor = frame?.octaveAnchorC ?? 60;
        const whiteOffs = [0, 2, 4, 5, 7, 9, 11, 12];
        const keyLabels = {};
        const highlights = [];
        whiteOffs.forEach((off, i) => {
          keyLabels[anchor + off] = String(i + 1);
        });
        const bench = BENCHES[benchIdx];
        for (const s of bench.sensors) {
          const isSplit = benchIdx >= 1 && s.wall === 'N';
          highlights.push({
            note: anchor + whiteOffs[s.col],
            color: isSplit ? SPAR_CYAN : MINT,
            dot: false,
          });
        }
        const maxCharge = sensorStates.reduce((acc, s) => Math.max(acc, s.charge), 0);
        return {
          range: [48, 72],
          keyLabels,
          highlights,
          holdProgress: maxCharge > 0.02 && maxCharge < 1 ? maxCharge : 0,
          holdColor: rayGraph.isBirefringent ? SPAR_CYAN : MINT,
          leftNote: benchIdx >= 1 ? 'HOLD 2+ KEYS: SPLIT' : 'TAP: ANGLE MIRROR',
        };
      },

      destroy() {},
    };
  },
};

function drawPneumaticBenchLegs(ctx, boardX, boardRight, boardBot, h) {
  const legH = Math.min(48, Math.max(16, h - boardBot - 36));
  if (legH < 14) return;

  const leftLeg = boardX + 46;
  const rightLeg = boardRight - 46;
  for (const lx of [leftLeg, rightLeg]) {
    ctx.beginPath();
    ctx.rect(lx - 16, boardBot, 32, 10);
    ctx.rect(lx - 11, boardBot + 10, 22, legH - 10);
    ctx.fillStyle = 'rgba(10, 14, 22, 0.94)';
    ctx.fill();
    strokeInk(ctx, INK.dim, 1.3, 0);

    // Brass pneumatic damping collar
    ctx.beginPath();
    ctx.moveTo(lx - 14, boardBot + 10);
    ctx.lineTo(lx + 14, boardBot + 10);
    strokeInk(ctx, 'rgba(216, 168, 90, 0.5)', 1.3, 0);
  }
}

function drawOpticalBreadboard(ctx, opts) {
  const {
    boardX,
    boardY,
    boardW,
    boardH,
    trackLeft,
    trackRight,
    colStep,
    midY,
    northWallY,
    southWallY,
  } = opts;

  // Matte-anodized dark optical table chassis + double-bevel rim
  drawTechFrame(
    ctx,
    boardX,
    boardY,
    boardW,
    boardH,
    'rgba(92, 102, 125, 0.72)',
    'rgba(8, 11, 18, 0.95)',
    0
  );

  ctx.beginPath();
  ctx.rect(boardX + 6, boardY + 6, boardW - 12, boardH - 12);
  strokeInk(ctx, 'rgba(38, 45, 61, 0.75)', 1.1, 0);

  // Recessed Precision T-Slot Optical Channels (Clean lines — ZERO dot grids!)
  ctx.beginPath();
  ctx.moveTo(boardX + 16, northWallY);
  ctx.lineTo(boardX + boardW - 16, northWallY);
  ctx.moveTo(boardX + 16, southWallY);
  ctx.lineTo(boardX + boardW - 16, southWallY);
  ctx.moveTo(trackLeft - 12, midY);
  ctx.lineTo(trackRight + 10, midY);

  for (let c = 0; c < NUM_COLS; c++) {
    const cx = trackLeft + (c + 0.5) * colStep;
    ctx.moveTo(cx, northWallY + 18);
    ctx.lineTo(cx, southWallY - 18);
  }
  strokeInk(ctx, 'rgba(92, 102, 125, 0.18)', 1.0, 0);

  // Subtle E|F Octave Vernier Divider between Col 03 (E) and Col 04 (F)
  const efX = trackLeft + 3 * colStep;
  ctx.save();
  ctx.setLineDash([3, 6]);
  ctx.beginPath();
  ctx.moveTo(efX, northWallY + 12);
  ctx.lineTo(efX, southWallY - 12);
  strokeInk(ctx, 'rgba(216, 168, 90, 0.22)', 1.0, 0);
  ctx.restore();
}

function drawHeNeLaserTube(ctx, opts) {
  const { x0, apertureX, midY, time } = opts;
  const tubeW = apertureX - x0 - 8;
  const tubeH = 30;
  const topY = midY - tubeH * 0.5;

  drawLightPool(ctx, x0 + tubeW * 0.55, midY, tubeW * 0.65, RUBY_RGB, 0.22);
  drawLightPool(ctx, apertureX + 4, midY, 34, RUBY_RGB, 0.3);

  // Twin Machined-Brass V-Block Pedestal Mounts
  const m1 = x0 + tubeW * 0.24;
  const m2 = x0 + tubeW * 0.76;
  ctx.beginPath();
  for (const mx of [m1, m2]) {
    ctx.rect(mx - 6, midY + tubeH * 0.5, 12, 20);
    ctx.rect(mx - 10, midY + tubeH * 0.5 + 18, 20, 5);
  }
  ctx.fillStyle = 'rgba(22, 17, 10, 0.95)';
  ctx.fill();
  strokeInk(ctx, BRASS, 1.3, 0);

  // Cylindrical Borosilicate Glass Discharge Envelope
  ctx.beginPath();
  ctx.roundRect(x0, topY, tubeW, tubeH, 6);
  ctx.fillStyle = 'rgba(18, 10, 18, 0.88)';
  ctx.fill();
  strokeInk(ctx, 'rgba(242, 244, 248, 0.62)', 1.5, 0);

  // Internal Aluminum Cold-Cathode Canister & Glowing Plasma Capillary Bore
  ctx.beginPath();
  ctx.rect(x0 + 6, topY + 6, tubeW * 0.34, tubeH - 12);
  ctx.fillStyle = 'rgba(42, 24, 34, 0.9)';
  ctx.fill();
  strokeInk(ctx, 'rgba(255, 42, 88, 0.55)', 1.1, 0);

  const pulse = 0.86 + Math.sin(time * 9.5) * 0.14;
  ctx.beginPath();
  ctx.moveTo(x0 + 8, midY);
  ctx.lineTo(x0 + tubeW - 2, midY);
  strokeInk(ctx, RUBY, 3.4 * pulse, 12);

  ctx.beginPath();
  ctx.moveTo(x0 + 10, midY);
  ctx.lineTo(x0 + tubeW - 2, midY);
  strokeInk(ctx, RUBY_CORE, 1.3, 4);

  // Brass Output Collimator Bezel Nose
  ctx.beginPath();
  ctx.rect(x0 + tubeW, midY - 9, 8, 18);
  ctx.fillStyle = 'rgba(28, 20, 12, 0.96)';
  ctx.fill();
  strokeInk(ctx, BRASS, 1.5, 4);

  ctx.font = '600 9px "IBM Plex Mono", monospace';
  ctx.textAlign = 'center';
  ctx.fillStyle = BRASS;
  ctx.fillText('632.8nm HeNe', x0 + tubeW * 0.5, topY - 10);
}

function drawGraphiteBeamDump(ctx, opts) {
  const { dumpX, midY, dumpPower } = opts;

  if (dumpPower > 0.04) {
    drawLightPool(ctx, dumpX + 4, midY, 30, RUBY_RGB, 0.24 * dumpPower);
  }

  // Conical Black-Anodized Absorber Cavity + Cooling Fins
  ctx.beginPath();
  ctx.moveTo(dumpX, midY - 16);
  ctx.lineTo(dumpX + 20, midY - 12);
  ctx.lineTo(dumpX + 20, midY + 12);
  ctx.lineTo(dumpX, midY + 16);
  ctx.lineTo(dumpX + 9, midY);
  ctx.closePath();
  ctx.fillStyle = 'rgba(12, 14, 22, 0.96)';
  ctx.fill();
  strokeInk(ctx, dumpPower > 0.04 ? RUBY : INK.slate, 1.4, dumpPower > 0.04 ? 6 : 0);

  // Heat-sink fins
  ctx.beginPath();
  for (let fy = -9; fy <= 9; fy += 6) {
    ctx.moveTo(dumpX + 20, midY + fy);
    ctx.lineTo(dumpX + 26, midY + fy);
  }
  strokeInk(ctx, INK.dim, 1.2, 0);
}

function drawPhosphorCollectorHorn(ctx, opts) {
  const { cx, cy, wall, charge, lit, litPower, time } = opts;
  const dir = wall === 'N' ? 1 : -1; // +1 opens downward from North wall; -1 opens upward from South wall
  const locked = charge >= 0.98;

  if (lit || charge > 0.05) {
    const glowR = 32 + charge * 22;
    drawLightPool(ctx, cx, cy + dir * 8, glowR, MINT_RGB, 0.16 + charge * 0.22);
  }

  // Precision Radial Charge Progress Arc around Collector Socket
  const arcR = 22;
  ctx.beginPath();
  ctx.arc(cx, cy, arcR, 0, Math.PI * 2);
  strokeInk(ctx, 'rgba(90, 242, 165, 0.16)', 1.2, 0);

  if (charge > 0.01) {
    const startAng = dir === 1 ? -Math.PI * 0.5 : Math.PI * 0.5;
    ctx.beginPath();
    ctx.arc(cx, cy, arcR, startAng, startAng + charge * Math.PI * 2);
    strokeInk(ctx, MINT, 2.4, 10);
  }

  // Parabolic Brass/Mint Collector Horn Silhouette
  ctx.beginPath();
  ctx.moveTo(cx - 16, cy + dir * 15);
  ctx.quadraticCurveTo(cx - 9, cy + dir * 2, cx - 7, cy - dir * 8);
  ctx.lineTo(cx + 7, cy - dir * 8);
  ctx.quadraticCurveTo(cx + 9, cy + dir * 2, cx + 16, cy + dir * 15);
  ctx.closePath();
  fillLuminousShape(ctx, {
    cx,
    cy: cy + dir * 4,
    radius: 22,
    strokeColor: lit || locked ? MINT : BRASS,
    innerRgb: lit || charge > 0.05 ? MINT_RGB : BRASS_RGB,
    coreAlpha: lit ? 0.34 + litPower * 0.18 : 0.14,
    edgeAlpha: 0.04,
    lineWidth: lit || locked ? 1.9 : 1.4,
    glow: lit || locked ? 10 : 0,
  });

  // Scintillating Phosphor Aperture Meniscus Line
  const shimmer = lit ? Math.sin(time * 14) * 1.2 : 0;
  ctx.beginPath();
  ctx.moveTo(cx - 12, cy + dir * (11 + shimmer * 0.4));
  ctx.lineTo(cx + 12, cy + dir * (11 - shimmer * 0.4));
  strokeInk(ctx, lit ? INK.chalk : MINT, 1.5, lit ? 8 : 0);
}

function drawSeleniumFuse(ctx, opts) {
  const { cx, cy, wall, heat, lit, time } = opts;
  const dir = wall === 'N' ? 1 : -1;

  drawLightPool(
    ctx,
    cx,
    cy + dir * 6,
    28 + heat * 20,
    '255, 74, 74',
    0.16 + heat * 0.3
  );

  // Thermal Overload Arc Warning Ring
  if (heat > 0.02) {
    ctx.beginPath();
    ctx.arc(cx, cy, 21, -Math.PI * 0.5, -Math.PI * 0.5 + heat * Math.PI * 2);
    strokeInk(ctx, INK.crimson, 2.2, 10);
  }

  // Vacuum Glass Fuse Cartridge
  ctx.beginPath();
  ctx.roundRect(cx - 12, cy - 12, 24, 24, 5);
  ctx.fillStyle = 'rgba(28, 8, 12, 0.92)';
  ctx.fill();
  strokeInk(ctx, INK.crimson, lit ? 2.1 : 1.5, lit ? 10 : 4);

  // Zig-zag Volatile Selenium Filament inside Cartridge
  const jitter = lit ? Math.sin(time * 32) * 1.6 : 0;
  ctx.beginPath();
  ctx.moveTo(cx - 8, cy);
  ctx.lineTo(cx - 3, cy - 5 + jitter);
  ctx.lineTo(cx + 3, cy + 5 - jitter);
  ctx.lineTo(cx + 8, cy);
  strokeInk(ctx, lit ? INK.amber : INK.crimson, 1.5, lit ? 8 : 0);

  ctx.font = '600 8.5px "IBM Plex Mono", monospace';
  ctx.textAlign = 'center';
  ctx.fillStyle = INK.crimson;
  ctx.fillText('Fuse', cx, cy - dir * 19);
}

function drawMicrometerStageBase(ctx, opts) {
  const { col, cx, cy, state, calciteBlend, southWallY } = opts;
  const r = 21;
  const active = state !== 0 || calciteBlend > 0.1;

  // Circular Vernier Rotation Turret Ring
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(11, 15, 25, 0.92)';
  ctx.fill();
  const ringColor =
    calciteBlend > 0.25
      ? SPAR_CYAN
      : state !== 0
      ? BRASS
      : 'rgba(92, 102, 125, 0.5)';
  strokeInk(ctx, ringColor, active ? 1.6 : 1.2, calciteBlend > 0.25 ? 6 : 0);

  // 45° Optical Detent Degree Ticks around Turret
  ctx.beginPath();
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4;
    ctx.moveTo(cx + Math.cos(a) * (r - 3), cy + Math.sin(a) * (r - 3));
    ctx.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r);
  }
  strokeInk(ctx, 'rgba(216, 168, 90, 0.35)', 1.0, 0);

  // Column Index & Angle Badge near South Rail Margin
  const labelY = Math.min(southWallY - 26, cy + r + 18);
  ctx.font = '600 10px "IBM Plex Mono", monospace';
  ctx.textAlign = 'center';
  ctx.fillStyle = calciteBlend > 0.25 ? SPAR_CYAN : state !== 0 ? BRASS : INK.slate;
  const glyph = calciteBlend > 0.4 ? (state === -1 ? '❖\\' : '❖/') : state === 1 ? '/' : state === -1 ? '\\' : '—';
  ctx.fillText(`0${col + 1} ${glyph}`, cx, labelY);
}

function drawMirrorOptic(ctx, opts) {
  const { cx, cy, angleRad, state, calciteBlend } = opts;

  // Smoothly dim solid mirror visual when Calcite prism lowers into this mount
  const alpha = clamp(1 - calciteBlend * 0.78, 0.22, 1);

  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(angleRad);
  ctx.globalAlpha = alpha;

  if (state === 0 && Math.abs(angleRad) < 0.08) {
    // Open Pass-Through Reticle Guide Bars above and below optical axis
    ctx.beginPath();
    ctx.moveTo(-11, -10);
    ctx.lineTo(11, -10);
    ctx.moveTo(-11, 10);
    ctx.lineTo(11, 10);
    strokeInk(ctx, 'rgba(92, 102, 125, 0.55)', 1.3, 0);
  } else {
    // Machined Brass Backing Shoe + High-Reflectance Silvered Front Mirror Face
    ctx.beginPath();
    ctx.rect(-15, 1.5, 30, 4);
    ctx.fillStyle = 'rgba(34, 24, 12, 0.95)';
    ctx.fill();
    strokeInk(ctx, BRASS, 1.2, 0);

    ctx.beginPath();
    ctx.moveTo(-16, 0);
    ctx.lineTo(16, 0);
    strokeInk(ctx, INK.chalk, 2.2, 6);
  }

  ctx.restore();
}

function drawLaserRayNetwork(ctx, opts) {
  const { rayGraph, apertureX, dumpX, colCenterX, midY, northWallY, southWallY } = opts;

  const resolveX = (colIdx) => {
    if (colIdx < 0) return apertureX;
    if (colIdx >= NUM_COLS) return dumpX + 8;
    return colCenterX(colIdx);
  };

  // 1) Horizontal Ruby Segments along Optical Axis
  for (const seg of rayGraph.horizSegments) {
    const x0 = resolveX(seg.fromCol);
    const x1 = resolveX(seg.toCol);
    const p = clamp(seg.power, 0.15, 1);

    ctx.beginPath();
    ctx.moveTo(x0, midY);
    ctx.lineTo(x1, midY);
    strokeInk(ctx, RUBY, 1.8 + p * 2.4, 8 + p * 8);

    ctx.beginPath();
    ctx.moveTo(x0, midY);
    ctx.lineTo(x1, midY);
    strokeInk(ctx, RUBY_CORE, 0.8 + p * 0.9, 0);
  }

  // 2) Vertical Reflected / Birefringent Split Rays to North & South Walls
  for (const seg of rayGraph.vertSegments) {
    const x = colCenterX(seg.col);
    const y1 = seg.wall === 'N' ? northWallY + 11 : southWallY - 11;
    const p = clamp(seg.power, 0.18, 1);

    // Subtle double-ray birefringent cyan halo alongside split beams!
    if (seg.fromCalcite) {
      ctx.beginPath();
      ctx.moveTo(x + 2.5, midY);
      ctx.lineTo(x + 2.5, y1);
      strokeInk(ctx, 'rgba(112, 242, 255, 0.48)', 1.2, 6);
    }

    ctx.beginPath();
    ctx.moveTo(x, midY);
    ctx.lineTo(x, y1);
    strokeInk(ctx, RUBY, 1.7 + p * 2.3, 8 + p * 8);

    ctx.beginPath();
    ctx.moveTo(x, midY);
    ctx.lineTo(x, y1);
    strokeInk(ctx, RUBY_CORE, 0.8 + p * 0.85, 0);
  }

  // 3) Luminous Vertex Blooms at Active Mirror & Calcite Intersections
  for (const nd of rayGraph.nodes) {
    const nx = colCenterX(nd.col);
    if (nd.kind === 'calcite') {
      drawLightPool(ctx, nx, midY, 34, SPAR_RGB, 0.3);
      drawLightPool(ctx, nx, midY, 20, RUBY_RGB, 0.28);
    } else {
      drawLightPool(ctx, nx, midY, 22, RUBY_RGB, 0.25);
    }
  }
}

function drawCalciteActuatorBridge(ctx, opts) {
  const {
    trackLeft,
    trackRight,
    colCenterX,
    northWallY,
    midY,
    calciteDropSprings,
    mirrors,
    isBirefringent,
  } = opts;

  const railY = Math.floor(lerp(northWallY + 26, midY - 56, 0.55));
  const parkedCrystalY = railY + 18;

  // Overhead Brass/Cyan Optical Prism Carriage Bar
  ctx.beginPath();
  ctx.moveTo(trackLeft - 8, railY);
  ctx.lineTo(trackRight + 8, railY);
  strokeInk(
    ctx,
    isBirefringent ? SPAR_CYAN : 'rgba(112, 242, 255, 0.24)',
    isBirefringent ? 1.6 : 1.1,
    isBirefringent ? 6 : 0
  );

  for (let c = 0; c < NUM_COLS; c++) {
    const cx = colCenterX(c);
    const drop = calciteDropSprings[c].value;
    const cy = lerp(parkedCrystalY, midY, drop);
    const engaged = drop > 0.15;
    const southTilt = mirrors[c] === -1;

    // Telescoping Brass Fork Rod from Overhead Rail to Rhombohedral Crystal
    ctx.beginPath();
    ctx.moveTo(cx, railY);
    ctx.lineTo(cx, cy - 13);
    strokeInk(ctx, engaged ? SPAR_CYAN : 'rgba(216, 168, 90, 0.38)', 1.25, 0);

    // Rhombohedral Smoky-Cyan Iceland Spar Calcite Crystal (Oblique 3D Parallelogram Facets)
    const hw = engaged ? 13 : 9.5;
    const hh = engaged ? 12 : 8.5;
    const skew = (southTilt ? -1 : 1) * (engaged ? 5.5 : 4.0);

    ctx.save();
    ctx.globalAlpha = engaged ? 0.96 : 0.42;

    // Front rhombohedral cleavage face
    ctx.beginPath();
    ctx.moveTo(cx - hw + skew, cy - hh);
    ctx.lineTo(cx + hw + skew, cy - hh);
    ctx.lineTo(cx + hw - skew, cy + hh);
    ctx.lineTo(cx - hw - skew, cy + hh);
    ctx.closePath();

    fillLuminousShape(ctx, {
      cx,
      cy,
      radius: hw * 1.5,
      strokeColor: SPAR_CYAN,
      innerRgb: SPAR_RGB,
      coreAlpha: engaged ? 0.34 : 0.14,
      edgeAlpha: 0.05,
      lineWidth: engaged ? 1.8 : 1.2,
      glow: engaged ? 10 : 0,
    });

    // Internal Birefringent Optic-Axis Diagonal Cleavage Plane ('/' or '\')
    ctx.beginPath();
    if (southTilt) {
      ctx.moveTo(cx - hw * 0.75, cy - hh * 0.75);
      ctx.lineTo(cx + hw * 0.75, cy + hh * 0.75);
    } else {
      ctx.moveTo(cx - hw * 0.75, cy + hh * 0.75);
      ctx.lineTo(cx + hw * 0.75, cy - hh * 0.75);
    }
    // 3D beveled side facet edge
    ctx.moveTo(cx + hw + skew, cy - hh);
    ctx.lineTo(cx + hw + skew + 4, cy - hh - 3);
    ctx.lineTo(cx + hw - skew + 4, cy + hh - 3);
    ctx.lineTo(cx + hw - skew, cy + hh);
    strokeInk(ctx, engaged ? INK.chalk : SPAR_CYAN, 1.15, engaged ? 4 : 0);

    ctx.restore();
  }
}
