// worlds/ch07_028_scissorJackPit.js — #028 SCISSOR-JACK PIT (Chapter 07 • Slot 4 Undocumented Twist)
// Nocturne Instrument Cinema v2: Sunken Roundhouse Masonry Locomotive Service Pit.
// Palette: Locomotive Oxblood (#D44B40) • Machined Tungsten (#98B0C8) • Work-Lamp Warmth (#FFE094).
// Slot-4 Undocumented Twist (LOCAL_RELATIVE):
//   - Throughout #025–#027, wider finger span = wider object.
//   - Here, a heavy steam locomotive driving-wheel axle sits over a collapsed Diamond Pantograph
//     Scissor-Jack (<>), its outer threaded knuckles splayed wide at Span 6.0 with stamped ► ◄ chevrons!
//   - Grab wide (>= 5.5, e.g. 6.0) to CLANK both brass lead-screw collars onto the outer knuckles,
//     then WALK HELD FINGERS INWARD step-by-step (6 -> 5 -> 4 -> 3 -> 2 -> 1) to crank height UPWARD!
//   - Forgiving ratchet handoff keeps the screw latched while >= 1 pivot finger stays down (plus 0.35s
//     zero-key regrip grace), while giant leaps (> 2.5 in a single jump) stall against iron torque.

import {
  INK,
  clamp,
  SmoothSpring,
  paintStageBackdrop,
  drawLightPool,
  strokeInk,
  fillLuminousShape,
  drawTechFrame,
  drawStageCaption,
  drawStageDiamonds,
} from '../engine/lineArt.js';

const PAL = {
  oxblood: '#D44B40',
  oxbloodRgb: '212, 75, 64',
  tungsten: '#98B0C8',
  tungstenRgb: '152, 176, 200',
  tungstenDark: '#121822',
  lampWarm: '#FFE094',
  lampRgb: '255, 224, 148',
  copper: '#D8824C',
  copperRgb: '216, 130, 76',
  emeraldLock: '#46E8A0',
  emeraldRgb: '70, 232, 160',
  masonry: '#1B2230',
};

const LATCH_MIN_SPAN = 5.5;
const OPEN_KNUCKLE_SPAN = 6.0;
const MAX_TORQUE_STEP = 2.5;
const ZERO_KEY_GRACE_SEC = 0.35;
const PIT1_COUPLING_HOLD_SEC = 0.65;

const PITS = [
  {
    id: 'pit_0_top_pawl',
    label: 'Pit I · 4.5 ft safety pawl lift',
    targetMin: 4.5,
    targetMax: 9.0,
    holdRequired: 0,
    hasSteamPipe: false,
    twoStage: false,
    maxScale: 6.0,
  },
  {
    id: 'pit_1_steam_clearance',
    label: 'Pit II · Mid-height steam manifold',
    targetMin: 3.0,
    targetMax: 4.0,
    holdRequired: PIT1_COUPLING_HOLD_SEC,
    hasSteamPipe: true,
    pipeHazardHeight: 5.0,
    pipeDrawHeight: 5.5,
    twoStage: false,
    maxScale: 6.0,
  },
  {
    id: 'pit_2_two_stage_regrip',
    label: 'Pit III · Two-stage turntable ratchet (8.0 ft)',
    targetMin: 8.0,
    targetMax: 10.0,
    holdRequired: 0,
    hasSteamPipe: false,
    twoStage: true,
    midPawlHeight: 4.5,
    maxScale: 8.5,
  },
];

export const scissorJackPitWorld = {
  id: '028_scissor_jack_pit',
  number: 28,
  chapter: 7,
  slotInChapter: 4,
  title: 'SCISSOR-JACK PIT',
  subtitle: 'Roundhouse Pantograph Lift',
  normalizationMode: 'LOCAL_RELATIVE',
  pacing: 'untimed',

  create() {
    let foley = null;
    let pitIdx = 0;

    let latched = false;
    let lastSpan = OPEN_KNUCKLE_SPAN;
    let strokeLift = 0;
    let perchedBaseHeight = 0;
    let jackHeight = 0;

    let zeroHeldTimer = 0;
    let holdTargetTimer = 0;
    let stalledAtSpan = null;
    let stallFlash = 0;
    let pipeBumpFlash = 0;
    let midPawlLocked = false;
    let topLocked = false;
    let lastUnlatchedSnap = null;

    let advanceTimer = 0;
    let clearHold = 0;
    let screwSpin = 0;
    let time = 0;

    // Smooth springs for heavy iron machinery & collars
    const liftSpring = new SmoothSpring(0, 175, 21);
    const pedestalSpring = new SmoothSpring(0, 145, 20);
    const knuckleSpanSpring = new SmoothSpring(OPEN_KNUCKLE_SPAN, 195, 22);
    const looseCollarSpring = new SmoothSpring(7.0, 210, 22);
    const shakeSpring = new SmoothSpring(0, 340, 15);
    const pipeSpring = new SmoothSpring(0, 260, 14);
    const boltSpring = new SmoothSpring(0, 190, 20);
    const midPawlSpring = new SmoothSpring(0, 220, 17);
    const topPawlSpring = new SmoothSpring(0, 220, 17);
    const wheelRotSpring = new SmoothSpring(0, 120, 18);

    function loadPit(idx) {
      pitIdx = idx;
      latched = false;
      lastSpan = OPEN_KNUCKLE_SPAN;
      strokeLift = 0;
      perchedBaseHeight = 0;
      jackHeight = 0;
      zeroHeldTimer = 0;
      holdTargetTimer = 0;
      stalledAtSpan = null;
      stallFlash = 0;
      pipeBumpFlash = 0;
      midPawlLocked = false;
      topLocked = false;
      lastUnlatchedSnap = null;
      advanceTimer = 0;

      liftSpring.snap(0);
      pedestalSpring.snap(0);
      knuckleSpanSpring.snap(OPEN_KNUCKLE_SPAN);
      looseCollarSpring.snap(7.0);
      shakeSpring.snap(0);
      pipeSpring.snap(0);
      boltSpring.snap(0);
      midPawlSpring.snap(0);
      topPawlSpring.snap(0);
      wheelRotSpring.snap(0);
    }

    return {
      init(env) {
        foley = env.foley;
        clearHold = 0;
        screwSpin = 0;
        time = 0;
        loadPit(0);
      },

      resetRoom() {
        foley?.playResetSoft();
        loadPit(pitIdx);
      },

      onInput(evt, frame) {
        if (clearHold > 0 || advanceTimer > 0) return;
        if (evt.type === 'noteOn' && !latched && frame.caliperSpan !== null) {
          const span = clamp(frame.caliperSpan, 0.5, 8.0);
          if (span < LATCH_MIN_SPAN && span !== lastUnlatchedSnap) {
            lastUnlatchedSnap = span;
            foley?.playCaliperSnap(span);
          }
        }
      },

      update(dt, frame) {
        time += dt;

        liftSpring.update(dt);
        pedestalSpring.update(dt);
        knuckleSpanSpring.update(dt);
        looseCollarSpring.update(dt);
        shakeSpring.update(dt);
        pipeSpring.update(dt);
        boltSpring.update(dt);
        midPawlSpring.update(dt);
        topPawlSpring.update(dt);
        wheelRotSpring.update(dt);

        stallFlash = Math.max(0, stallFlash - dt * 2.2);
        pipeBumpFlash = Math.max(0, pipeBumpFlash - dt * 1.9);

        if (clearHold > 0) {
          clearHold += dt;
          if (clearHold >= 0.85) return { cleared: true };
          return null;
        }

        if (advanceTimer > 0) {
          advanceTimer -= dt;
          if (advanceTimer <= 0) {
            if (pitIdx + 1 < PITS.length) {
              loadPit(pitIdx + 1);
            } else {
              clearHold = 0.01;
              foley?.playWorldStinger('brass');
            }
          }
          return null;
        }

        const pit = PITS[pitIdx];
        const rawSpan = frame.caliperSpan;
        const span = rawSpan !== null ? clamp(rawSpan, 0.5, 8.0) : null;

        // --- 1. UNLATCHED STATE: REACH WIDE (>= 5.5) TO CLAMP OUTER KNUCKLES ---
        if (!latched) {
          knuckleSpanSpring.target = OPEN_KNUCKLE_SPAN;
          if (frame.heldCount >= 2 && span !== null) {
            if (span >= LATCH_MIN_SPAN) {
              latched = true;
              lastSpan = span;
              zeroHeldTimer = 0;
              stalledAtSpan = null;
              lastUnlatchedSnap = null;
              knuckleSpanSpring.target = Math.min(OPEN_KNUCKLE_SPAN, span);
              looseCollarSpring.snap(Math.min(OPEN_KNUCKLE_SPAN, span));
              shakeSpring.kick(9);
              foley?.playPinTumbler(true);
            } else {
              // Loose collars visibly slide inside the wider 6.0 knuckles without engaging!
              looseCollarSpring.target = span;
            }
          } else {
            looseCollarSpring.target = 7.1;
          }
        } else {
          // --- 2. LATCHED STATE: FORGIVING RATCHET HANDOFF & INWARD CRANKING ---
          if (frame.heldCount === 0) {
            zeroHeldTimer += dt;
            if (zeroHeldTimer > ZERO_KEY_GRACE_SEC) {
              const droppedLoad = jackHeight > perchedBaseHeight + 0.08;
              latched = false;
              strokeLift = 0;
              jackHeight = perchedBaseHeight;
              lastSpan = OPEN_KNUCKLE_SPAN;
              holdTargetTimer = 0;
              stalledAtSpan = null;
              knuckleSpanSpring.target = OPEN_KNUCKLE_SPAN;
              looseCollarSpring.target = 7.1;
              if (droppedLoad) {
                foley?.playResetSoft();
              } else {
                foley?.playPinTumbler(false);
              }
            }
          } else {
            zeroHeldTimer = 0;

            if (frame.heldCount >= 2 && span !== null) {
              const stepIn = lastSpan - span;

              if (stepIn > 0.01) {
                if (stepIn <= MAX_TORQUE_STEP) {
                  // Smooth inward finger-walk cranks height UPWARD!
                  strokeLift += stepIn;
                  jackHeight = perchedBaseHeight + strokeLift;
                  lastSpan = span;
                  stalledAtSpan = null;
                  screwSpin += stepIn * 4.4;
                  wheelRotSpring.target = jackHeight * 0.22;
                  foley?.playCogClick(Math.round(jackHeight));
                } else if (stalledAtSpan !== span) {
                  // Giant single leap (> 2.5) stalls against heavy locomotive torque!
                  stalledAtSpan = span;
                  stallFlash = 1.0;
                  shakeSpring.kick(20);
                  foley?.playGraniteClang();
                }
              } else if (span > lastSpan + 0.01) {
                // Widening slightly lowers jackHeight smoothly (or ratchets wide above mid-pawl!)
                const stepOut = span - lastSpan;
                const prevH = jackHeight;
                strokeLift = Math.max(0, strokeLift - stepOut);
                jackHeight = perchedBaseHeight + strokeLift;
                lastSpan = span;
                stalledAtSpan = null;
                screwSpin -= stepOut * 4.4;
                wheelRotSpring.target = jackHeight * 0.22;
                if (Math.abs(jackHeight - prevH) > 0.05) {
                  foley?.playCogClick(Math.max(0, Math.round(jackHeight)));
                }
              }
            } else {
              stalledAtSpan = null;
            }

            knuckleSpanSpring.target = clamp(lastSpan, 0.8, OPEN_KNUCKLE_SPAN + 0.6);
            looseCollarSpring.target = knuckleSpanSpring.target;
          }
        }

        // --- 3. PIT-SPECIFIC MECHANICS, MID-PAWLS, HAZARDS & LOCKS ---

        // Pit 2 Stage A: Automatic Mid-Shaft Spring Pawls at Height 4.5!
        if (pit.twoStage && !midPawlLocked && jackHeight >= pit.midPawlHeight - 0.01) {
          midPawlLocked = true;
          perchedBaseHeight = pit.midPawlHeight;
          strokeLift = Math.max(0, jackHeight - perchedBaseHeight);
          midPawlSpring.snap(1.55);
          midPawlSpring.target = 1.0;
          pedestalSpring.target = perchedBaseHeight;
          foley?.playPinTumbler(true);
        }

        // Pit 1 Overhead Pressurized Copper Steam Manifold Hazard (>= 5.0 bumps pipe!)
        if (pit.hasSteamPipe && jackHeight >= pit.pipeHazardHeight - 0.01) {
          pipeBumpFlash = 1.0;
          pipeSpring.kick(-18);
          shakeSpring.kick(16);
          holdTargetTimer = 0;
          boltSpring.target = 0;
          strokeLift = 4.25;
          jackHeight = perchedBaseHeight + strokeLift;
          foley?.playGraniteClang();
        }

        // Check Target Elevation Completion
        if (pit.holdRequired > 0) {
          // Pit 1: Hold steady inside [3.0 .. 4.0] coupling window for 0.65s
          const inWindow =
            latched &&
            jackHeight >= pit.targetMin - 0.01 &&
            jackHeight <= pit.targetMax + 0.01;
          if (inWindow) {
            holdTargetTimer += dt;
            boltSpring.target = clamp(holdTargetTimer / pit.holdRequired, 0, 1);
            if (holdTargetTimer >= pit.holdRequired) {
              topLocked = true;
              boltSpring.target = 1.0;
              topPawlSpring.snap(1.5);
              topPawlSpring.target = 1.0;
              foley?.playFossilPickup();
              advanceTimer = 0.62;
            }
          } else {
            holdTargetTimer = Math.max(0, holdTargetTimer - dt * 2.4);
            boltSpring.target = clamp(holdTargetTimer / pit.holdRequired, 0, 1);
          }
        } else if (jackHeight >= pit.targetMin - 0.01) {
          // Pit 0 (4.5 ft safety pawls) & Pit 2 (8.0 ft turntable rail): Automatic mechanical lock!
          topLocked = true;
          jackHeight = Math.max(jackHeight, pit.targetMin);
          topPawlSpring.snap(1.6);
          topPawlSpring.target = 1.0;
          foley?.playFossilPickup();
          if (pitIdx + 1 < PITS.length) {
            advanceTimer = 0.62;
          } else {
            clearHold = 0.01;
            foley?.playWorldStinger('brass');
          }
        }

        liftSpring.target = jackHeight;
        pedestalSpring.target = perchedBaseHeight;

        return null;
      },

      render(ctx, w, h, frame) {
        const pit = PITS[pitIdx];
        const rawSpan = frame.caliperSpan;
        const curHeight = liftSpring.value;
        const curBase = pedestalSpring.value;

        paintStageBackdrop(ctx, w, h, {
          spotX: w * 0.5,
          spotY: h * 0.52,
          spotColor: 'rgba(168, 68, 52, 0.26)',
        });

        const cx = w * 0.5 + shakeSpring.value;
        const pitHalfW = Math.min(390, w * 0.41);
        const pitLeftX = w * 0.5 - pitHalfW;
        const pitRightX = w * 0.5 + pitHalfW;

        const pitFloorY = Math.floor(h * 0.85);
        const pitTopY = Math.max(66, Math.floor(h * 0.14));
        const datumZeroAxleY = pitFloorY - 98;
        const usableLiftPx = datumZeroAxleY - (pitTopY + 52);
        const pxPerFt = usableLiftPx / pit.maxScale;

        const axleY = datumZeroAxleY - curHeight * pxPerFt;
        const jackBaseY = pitFloorY - 14 - curBase * pxPerFt;

        // --- 1. SUNKEN MASONRY ROUNDHOUSE PIT WALLS & CAGED WARM FLOODLAMPS ---
        drawRoundhousePitArchitecture(
          ctx,
          w,
          h,
          pitLeftX,
          pitRightX,
          pitTopY,
          pitFloorY,
          datumZeroAxleY,
          pxPerFt,
          pit,
          curHeight
        );

        // --- 2. PIT-SPECIFIC TARGET HARDWARE (PAWLS / STEAM PIPE / TURNTABLE) ---
        if (pit.hasSteamPipe) {
          const pipeY = datumZeroAxleY - pit.pipeDrawHeight * pxPerFt + pipeSpring.value;
          drawOverheadSteamManifold(ctx, pitLeftX, pitRightX, pipeY, pipeBumpFlash, time);

          const coupMidY = datumZeroAxleY - ((pit.targetMin + pit.targetMax) * 0.5) * pxPerFt;
          const coupBandH = (pit.targetMax - pit.targetMin) * pxPerFt;
          drawGreenAlignmentCoupling(
            ctx,
            pitLeftX,
            pitRightX,
            coupMidY,
            coupBandH,
            boltSpring.value,
            holdTargetTimer / pit.holdRequired,
            topLocked
          );
        } else {
          const targetY = datumZeroAxleY - pit.targetMin * pxPerFt;
          drawOverheadSafetyPawls(
            ctx,
            pitLeftX,
            pitRightX,
            targetY,
            topLocked,
            topPawlSpring.value,
            pit.twoStage ? '8.0 ft turntable lock' : '4.5 ft safety pawls'
          );
        }

        // Pit 2 Mid-Shaft Spring Ratchet Pawls at 4.5 FT
        if (pit.twoStage) {
          const midY = datumZeroAxleY - pit.midPawlHeight * pxPerFt;
          drawMidShaftRatchetPawls(
            ctx,
            pitLeftX,
            pitRightX,
            midY,
            midPawlLocked,
            midPawlSpring.value,
            !latched && midPawlLocked
          );
        }

        // --- 3. SPOKED OXBLOOD LOCOMOTIVE DRIVING WHEELS, CONNECTING ROD & LEAF SPRINGS ---
        drawLocomotiveDrivingAssembly(
          ctx,
          cx,
          axleY,
          pitHalfW,
          wheelRotSpring.value,
          topLocked,
          stallFlash
        );

        // --- 4. TELESCOPING SUB-PEDESTAL + KINEMATIC DIAMOND PANTOGRAPH SCISSOR-JACK ---
        drawDiamondPantographJack(ctx, {
          cx,
          pitFloorY,
          jackBaseY,
          jackTopY: axleY + 16,
          pitHalfW,
          knuckleSpan: knuckleSpanSpring.value,
          looseCollarSpan: looseCollarSpring.value,
          latched,
          hasTwoKeys: frame.heldCount >= 2 && rawSpan !== null,
          screwSpin,
          stallFlash,
          midPawlLocked,
          topLocked,
          time,
        });

        // Top-Left Pit Identifier & Top-Right Stage Diamonds
        ctx.font = '600 11px "IBM Plex Mono", monospace';
        ctx.textAlign = 'left';
        ctx.fillStyle = PAL.lampWarm;
        ctx.fillText(pit.label, Math.max(36, pitLeftX - 44), 38);

        drawStageDiamonds(ctx, w - 38, 34, PITS.length, pitIdx, PAL.oxblood);

        // Bottom Stage Caption
        let captionText = '';
        let captionColor = INK.chalkSoft;
        let captionAccent = null;

        if (stallFlash > 0.12) {
          captionText = 'Torque stall. Walk your fingers inward one or two keys at a time.';
          captionColor = PAL.oxblood;
          captionAccent = 'rgba(212, 75, 64, 0.45)';
        } else if (pipeBumpFlash > 0.12) {
          captionText = 'Hit the steam pipe. Widen slightly and hold inside the 3.0 to 4.0 ft band.';
          captionColor = PAL.copper;
          captionAccent = 'rgba(216, 130, 76, 0.45)';
        } else if (!latched && midPawlLocked) {
          captionText = 'Resting on the 4.5 ft pawls. Reach wide (6+) and walk inward to finish.';
          captionColor = PAL.emeraldLock;
          captionAccent = 'rgba(70, 232, 160, 0.42)';
        } else if (midPawlLocked && latched && jackHeight < pit.targetMin - 0.1) {
          captionColor = PAL.lampWarm;
          captionText =
            lastSpan <= 2.5 && strokeLift < 1.2
              ? 'Pawls locked at 4.5 ft. Release, then reach wide (6+) to crank higher.'
              : `Lift ${jackHeight.toFixed(1)} of 8.0 ft. Walk your fingers inward to reach the top.`;
        } else if (latched) {
          captionColor = PAL.lampWarm;
          captionText = `Lift ${jackHeight.toFixed(1)} ft. Walk your fingers inward to crank the axle up.`;
        } else if (rawSpan !== null && rawSpan < LATCH_MIN_SPAN) {
          captionText = `Span ${rawSpan.toFixed(1)} is inside the knuckles. Reach wider (6+) to clamp the outer ends.`;
        } else {
          captionText = `Lift ${jackHeight.toFixed(1)} ft. Hold two wide keys (6+) to clamp the outer jack knuckles.`;
        }

        drawStageCaption(ctx, w, h, captionText, {
          color: captionColor,
          accent: captionAccent,
          yOffset: 16,
        });
      },

      getPianoSpec(frame) {
        const sorted = frame?.sortedNotes || [];
        return {
          range: [48, 72],
          spanPair: sorted.length >= 2 ? [sorted[0], sorted[sorted.length - 1]] : null,
          leftNote: 'PINCH INWARD TO LIFT',
        };
      },

      destroy() {},
    };
  },
};

// ============================================================================
// SUNKEN MASONRY PIT, CAGED FLOODLAMPS, LOCOMOTIVE WHEELS & PANTOGRAPH JACK
// ============================================================================

function drawRoundhousePitArchitecture(
  ctx,
  w,
  _h,
  pitLeftX,
  pitRightX,
  pitTopY,
  pitFloorY,
  datumZeroAxleY,
  pxPerFt,
  pit,
  curHeight
) {
  // Sunken Masonry Ashlar Pit Side Walls
  for (const side of [-1, 1]) {
    const wallEdgeX = side < 0 ? pitLeftX : pitRightX;
    const outerX = side < 0 ? Math.max(18, pitLeftX - 68) : Math.min(w - 18, pitRightX + 68);
    const rx = Math.min(wallEdgeX, outerX);
    const rw = Math.abs(outerX - wallEdgeX);

    ctx.beginPath();
    ctx.rect(rx, pitTopY, rw, pitFloorY - pitTopY + 16);
    ctx.fillStyle = '#0B1018';
    ctx.fill();
    strokeInk(ctx, PAL.masonry, 1.5, 0);

    // Ashlar dressed stone course seams
    ctx.beginPath();
    for (let sy = pitTopY + 34; sy < pitFloorY; sy += 36) {
      ctx.moveTo(rx + 4, sy);
      ctx.lineTo(rx + rw - 4, sy);
    }
    strokeInk(ctx, 'rgba(92, 102, 125, 0.22)', 1.0, 0);

    // Vertical machined steel I-beam guide rail lining inner pit wall
    ctx.beginPath();
    ctx.moveTo(wallEdgeX, pitTopY);
    ctx.lineTo(wallEdgeX, pitFloorY);
    ctx.moveTo(wallEdgeX - side * 8, pitTopY);
    ctx.lineTo(wallEdgeX - side * 8, pitFloorY);
    strokeInk(ctx, PAL.tungsten, 1.6, 0);

    // Caged Roundhouse Pit Work-Floodlamp near lower pit wall looking upward!
    const lampX = wallEdgeX - side * 22;
    const lampY = pitFloorY - 48;
    drawLightPool(ctx, lampX - side * 42, lampY - 38, 165, PAL.lampRgb, 0.2);

    ctx.beginPath();
    ctx.arc(lampX, lampY, 11, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(255, 224, 148, 0.28)';
    ctx.fill();
    strokeInk(ctx, PAL.lampWarm, 1.6, 8);

    // Wire protective cage ribs over floodlamp
    ctx.beginPath();
    ctx.moveTo(lampX - 11, lampY);
    ctx.lineTo(lampX + 11, lampY);
    ctx.moveTo(lampX, lampY - 11);
    ctx.lineTo(lampX, lampY + 11);
    strokeInk(ctx, PAL.tungsten, 1.1, 0);
  }

  // Heavy Timber & Riveted Steel Pit Floor Apron
  ctx.beginPath();
  ctx.rect(pitLeftX - 68, pitFloorY, pitRightX - pitLeftX + 136, 18);
  ctx.fillStyle = '#0D121B';
  ctx.fill();
  strokeInk(ctx, PAL.tungsten, 1.8, 0);

  // Left-Margin Elevation Scale (0 .. maxScale FT)
  const scaleX = pitLeftX + 26;
  const maxInt = Math.floor(pit.maxScale);
  ctx.font = '500 10.5px "IBM Plex Mono", monospace';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';

  for (let ft = 0; ft <= maxInt; ft++) {
    const fy = datumZeroAxleY - ft * pxPerFt;
    if (fy < pitTopY + 8) continue;
    ctx.beginPath();
    ctx.moveTo(pitLeftX + 4, fy);
    ctx.lineTo(pitLeftX + 16, fy);
    strokeInk(ctx, INK.chalkSoft, 1.2, 0);
    ctx.fillStyle = INK.slate;
    ctx.fillText(`${ft}'`, scaleX - 4, fy);

    if (ft < maxInt) {
      const halfY = fy - pxPerFt * 0.5;
      if (halfY >= pitTopY + 8) {
        ctx.beginPath();
        ctx.moveTo(pitLeftX + 4, halfY);
        ctx.lineTo(pitLeftX + 10, halfY);
        strokeInk(ctx, 'rgba(152, 176, 200, 0.4)', 1.0, 0);
      }
    }
  }
  ctx.textBaseline = 'alphabetic';

  // Live Axle Elevation Pointer Chevron on Left Guide Rail
  const curY = clamp(datumZeroAxleY - curHeight * pxPerFt, pitTopY + 10, datumZeroAxleY + 6);
  ctx.beginPath();
  ctx.moveTo(pitLeftX + 2, curY);
  ctx.lineTo(pitLeftX - 7, curY - 5);
  ctx.lineTo(pitLeftX - 7, curY + 5);
  ctx.closePath();
  ctx.fillStyle = PAL.lampWarm;
  ctx.fill();
}

function drawOverheadSafetyPawls(ctx, pitLeftX, pitRightX, targetY, locked, snapScale, label) {
  // Dashed target elevation horizon across pit
  ctx.save();
  ctx.setLineDash([6, 6]);
  ctx.beginPath();
  ctx.moveTo(pitLeftX + 36, targetY);
  ctx.lineTo(pitRightX - 36, targetY);
  strokeInk(ctx, locked ? PAL.emeraldLock : 'rgba(255, 224, 148, 0.45)', 1.3, locked ? 8 : 0);
  ctx.restore();

  // Left & Right Automatic Spring-Loaded Brass Safety Pawls
  const pawlReach = locked ? 48 * Math.max(0.85, Math.min(1.18, snapScale || 1)) : 30;
  for (const side of [-1, 1]) {
    const wallX = side < 0 ? pitLeftX : pitRightX;
    const dir = -side; // points inward into pit

    ctx.beginPath();
    ctx.moveTo(wallX, targetY - 14);
    ctx.lineTo(wallX + dir * pawlReach, targetY + 2);
    ctx.lineTo(wallX + dir * pawlReach, targetY + 11);
    ctx.lineTo(wallX, targetY + 18);
    ctx.closePath();
    ctx.fillStyle = locked ? 'rgba(70, 232, 160, 0.22)' : 'rgba(255, 224, 148, 0.14)';
    ctx.fill();
    strokeInk(ctx, locked ? PAL.emeraldLock : PAL.lampWarm, 1.9, locked ? 10 : 3);
  }

  drawTechFrame(
    ctx,
    (pitLeftX + pitRightX) * 0.5 - 98,
    targetY - 34,
    196,
    22,
    locked ? PAL.emeraldLock : PAL.lampWarm,
    'rgba(9, 13, 22, 0.88)',
    locked ? 8 : 0
  );
  ctx.font = '600 10px "IBM Plex Mono", monospace';
  ctx.textAlign = 'center';
  ctx.fillStyle = locked ? PAL.emeraldLock : PAL.lampWarm;
  ctx.fillText(locked ? `${label} · Locked` : label, (pitLeftX + pitRightX) * 0.5, targetY - 19);
}

function drawMidShaftRatchetPawls(ctx, pitLeftX, pitRightX, midY, locked, snapScale, showRegripCue) {
  ctx.save();
  ctx.setLineDash([4, 5]);
  ctx.beginPath();
  ctx.moveTo(pitLeftX + 34, midY);
  ctx.lineTo(pitRightX - 34, midY);
  strokeInk(ctx, locked ? PAL.emeraldLock : 'rgba(152, 176, 200, 0.35)', 1.2, locked ? 6 : 0);
  ctx.restore();

  const reach = locked ? 46 * Math.max(0.85, Math.min(1.15, snapScale || 1)) : 24;
  for (const side of [-1, 1]) {
    const wallX = side < 0 ? pitLeftX : pitRightX;
    const dir = -side;

    ctx.beginPath();
    ctx.moveTo(wallX, midY - 8);
    ctx.lineTo(wallX + dir * reach, midY + 2);
    ctx.lineTo(wallX + dir * (reach - 6), midY + 14);
    ctx.lineTo(wallX, midY + 20);
    ctx.closePath();
    ctx.fillStyle = locked ? 'rgba(70, 232, 160, 0.24)' : 'rgba(152, 176, 200, 0.12)';
    ctx.fill();
    strokeInk(ctx, locked ? PAL.emeraldLock : PAL.tungsten, 1.8, locked ? 9 : 0);
  }

  ctx.font = '600 10px "IBM Plex Mono", monospace';
  ctx.textAlign = 'right';
  ctx.fillStyle = locked ? PAL.emeraldLock : PAL.tungsten;
  ctx.fillText(
    showRegripCue ? '4.5 ft pawl locked · Reach wide' : '4.5 ft mid-pawl',
    pitRightX - 16,
    midY - 8
  );
}

function drawOverheadSteamManifold(ctx, pitLeftX, pitRightX, pipeY, bumpFlash, time) {
  const midX = (pitLeftX + pitRightX) * 0.5;
  const pipeR = 13;

  drawLightPool(ctx, midX, pipeY, 150, PAL.copperRgb, bumpFlash > 0.1 ? 0.32 : 0.15);

  // Heavy Horizontal Riveted Copper Steam Pipe spanning the pit
  ctx.beginPath();
  ctx.rect(pitLeftX, pipeY - pipeR, pitRightX - pitLeftX, pipeR * 2);
  const copGrad = ctx.createLinearGradient(0, pipeY - pipeR, 0, pipeY + pipeR);
  copGrad.addColorStop(0, '#3C2014');
  copGrad.addColorStop(0.45, '#683822');
  copGrad.addColorStop(1, '#26140C');
  ctx.fillStyle = copGrad;
  ctx.fill();
  strokeInk(ctx, bumpFlash > 0.1 ? PAL.oxblood : PAL.copper, 2.0, bumpFlash > 0.1 ? 10 : 3);

  // Bolted vertical pipe flanges
  for (const fx of [midX - 140, midX, midX + 140]) {
    ctx.beginPath();
    ctx.rect(fx - 5, pipeY - pipeR - 5, 10, pipeR * 2 + 10);
    ctx.fillStyle = '#24140E';
    ctx.fill();
    strokeInk(ctx, PAL.copper, 1.5, 0);
  }

  // Bourdon Steam Pressure Dial Gauge on center flange
  const dialY = pipeY - pipeR - 20;
  ctx.beginPath();
  ctx.arc(midX, dialY, 13, 0, Math.PI * 2);
  ctx.fillStyle = '#0A0F18';
  ctx.fill();
  strokeInk(ctx, PAL.lampWarm, 1.5, 0);

  const needleAng = -Math.PI * 0.25 + (bumpFlash > 0.1 ? Math.sin(time * 38) * 0.4 + 0.5 : 0);
  ctx.beginPath();
  ctx.moveTo(midX, dialY);
  ctx.lineTo(midX + Math.cos(needleAng) * 9, dialY + Math.sin(needleAng) * 9);
  strokeInk(ctx, PAL.oxblood, 1.6, 4);

  // Smooth S-curve steam escape ribbons when bumped (ZERO dots!)
  if (bumpFlash > 0.05) {
    for (const side of [-1, 1]) {
      const sx = midX + side * 68;
      const sway = Math.sin(time * 18 + side) * 10;
      ctx.beginPath();
      ctx.moveTo(sx, pipeY + pipeR);
      ctx.bezierCurveTo(sx + side * 18, pipeY + 32, sx + sway, pipeY + 52, sx + side * 28, pipeY + 70);
      strokeInk(ctx, `rgba(255, 224, 148, ${bumpFlash * 0.65})`, 1.8, 6);
    }
  }
}

function drawGreenAlignmentCoupling(
  ctx,
  pitLeftX,
  pitRightX,
  coupMidY,
  coupBandH,
  boltSlide,
  holdFrac,
  locked
) {
  const topY = coupMidY - coupBandH * 0.5;

  // Translucent emerald alignment window across pit
  ctx.fillStyle = locked ? 'rgba(70, 232, 160, 0.16)' : 'rgba(70, 232, 160, 0.08)';
  ctx.fillRect(pitLeftX + 18, topY, pitRightX - pitLeftX - 36, coupBandH);

  ctx.save();
  ctx.setLineDash([5, 4]);
  ctx.beginPath();
  ctx.moveTo(pitLeftX + 18, topY);
  ctx.lineTo(pitRightX - 18, topY);
  ctx.moveTo(pitLeftX + 18, topY + coupBandH);
  ctx.lineTo(pitRightX - 18, topY + coupBandH);
  strokeInk(ctx, PAL.emeraldLock, 1.4, holdFrac > 0.05 || locked ? 8 : 0);
  ctx.restore();

  // Sliding Brass Alignment Bolts on Left & Right Pit Columns
  const ext = 18 + boltSlide * 28;
  for (const side of [-1, 1]) {
    const wallX = side < 0 ? pitLeftX : pitRightX;
    const dir = -side;
    ctx.beginPath();
    ctx.rect(
      dir > 0 ? wallX : wallX - ext,
      coupMidY - 6,
      ext,
      12
    );
    ctx.fillStyle = 'rgba(70, 232, 160, 0.25)';
    ctx.fill();
    strokeInk(ctx, PAL.emeraldLock, 1.8, 6);
  }

  // Radial Hold Progress Ring at Coupling Center-Right
  if (holdFrac > 0.02 && !locked) {
    const rx = pitRightX - 42;
    ctx.beginPath();
    ctx.arc(rx, coupMidY, 13, -Math.PI * 0.5, -Math.PI * 0.5 + holdFrac * Math.PI * 2);
    strokeInk(ctx, PAL.emeraldLock, 2.4, 10);
  }

  const alignLabel = locked ? 'Coupling bolted' : 'Target: 3.0 to 4.0 ft';
  ctx.font = '600 10px "IBM Plex Mono", monospace';
  const tw = ctx.measureText(alignLabel).width + 12;
  const tx = pitRightX - 18 - tw;
  const ty = topY - 22;
  ctx.beginPath();
  ctx.roundRect(tx, ty, tw, 17, 4);
  ctx.fillStyle = 'rgba(7, 10, 16, 0.9)';
  ctx.fill();
  strokeInk(ctx, 'rgba(52, 232, 158, 0.5)', 1.0, 0);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = PAL.emeraldLock;
  ctx.fillText(alignLabel, tx + tw * 0.5, ty + 9);
}

function drawLocomotiveDrivingAssembly(ctx, cx, axleY, pitHalfW, wheelRot, locked, stallFlash) {
  const wheelOffset = Math.min(238, pitHalfW * 0.66);
  const wheelR = Math.min(92, pitHalfW * 0.27);
  const beamHalfW = pitHalfW - 34;

  // --- 1. TWIN MASSIVE SPOKED CAST-IRON LOCOMOTIVE DRIVING WHEELS ---
  for (const side of [-1, 1]) {
    const wx = cx + side * wheelOffset;
    const wy = axleY;

    drawLightPool(ctx, wx, wy, wheelR * 1.35, PAL.oxbloodRgb, 0.18);

    ctx.save();
    ctx.translate(wx, wy);
    ctx.rotate(side * wheelRot);

    // Machined Tungsten Outer Flanged Steel Tire
    ctx.beginPath();
    ctx.arc(0, 0, wheelR, 0, Math.PI * 2);
    ctx.fillStyle = '#090D15';
    ctx.fill();
    strokeInk(ctx, PAL.tungsten, 3.0, 4);

    // Oxblood Cast-Iron Rim Felloe
    ctx.beginPath();
    ctx.arc(0, 0, wheelR - 7, 0, Math.PI * 2);
    strokeInk(ctx, PAL.oxblood, 2.6, 5);

    // Crescent Cast-Iron Balance Counterweight
    ctx.beginPath();
    ctx.arc(0, 0, wheelR - 9, Math.PI * 0.18, Math.PI * 0.82);
    ctx.arc(0, 0, wheelR * 0.54, Math.PI * 0.82, Math.PI * 0.18, true);
    ctx.closePath();
    fillLuminousShape(ctx, {
      cx: 0,
      cy: wheelR * 0.65,
      radius: wheelR * 0.45,
      strokeColor: PAL.oxblood,
      innerRgb: PAL.oxbloodRgb,
      coreAlpha: 0.38,
      edgeAlpha: 0.14,
      lineWidth: 1.6,
      glow: 6,
    });

    // 12 Radial Tapered Oxblood Spokes
    const numSpokes = 12;
    ctx.beginPath();
    for (let s = 0; s < numSpokes; s++) {
      const a = (s / numSpokes) * Math.PI * 2;
      ctx.moveTo(Math.cos(a) * 18, Math.sin(a) * 18);
      ctx.lineTo(Math.cos(a) * (wheelR - 9), Math.sin(a) * (wheelR - 9));
    }
    strokeInk(ctx, PAL.oxblood, 2.0, 0);

    // Central Axle Boss & Eccentric Crankpin Boss
    ctx.beginPath();
    ctx.arc(0, 0, 18, 0, Math.PI * 2);
    ctx.fillStyle = PAL.tungstenDark;
    ctx.fill();
    strokeInk(ctx, PAL.tungsten, 2.0, 0);

    ctx.beginPath();
    ctx.arc(0, -wheelR * 0.42, 8, 0, Math.PI * 2);
    ctx.fillStyle = '#1D1812';
    ctx.fill();
    strokeInk(ctx, PAL.lampWarm, 1.6, 0);

    ctx.restore();

    // Multi-Leaf Elliptical Suspension Spring Stack above Journal Box
    const spBaseY = wy - 26;
    for (let lf = 0; lf < 4; lf++) {
      const lw = 46 - lf * 8;
      const ly = spBaseY - lf * 4.5;
      ctx.beginPath();
      ctx.moveTo(wx - lw, ly);
      ctx.quadraticCurveTo(wx, ly - 5, wx + lw, ly);
      strokeInk(ctx, lf === 0 ? PAL.tungsten : PAL.oxblood, 1.8, 0);
    }
  }

  // --- 2. FLUTED MACHINED TUNGSTEN SIDE CONNECTING ROD & MAIN AXLE GIRDER ---
  const crankShiftY = -Math.cos(wheelRot) * (wheelR * 0.32);
  ctx.beginPath();
  ctx.rect(cx - wheelOffset, axleY - 22 + crankShiftY * 0.25, wheelOffset * 2, 11);
  ctx.fillStyle = '#141C28';
  ctx.fill();
  strokeInk(ctx, PAL.tungsten, 1.8, 3);

  // Heavy Main Axle Girder Beam extending out to Pit Pawl Catch Lugs
  ctx.beginPath();
  ctx.rect(cx - beamHalfW, axleY - 8, beamHalfW * 2, 18);
  ctx.fillStyle = '#111722';
  ctx.fill();
  strokeInk(
    ctx,
    locked ? PAL.emeraldLock : stallFlash > 0.15 ? PAL.oxblood : PAL.tungsten,
    2.1,
    locked ? 9 : 2
  );

  // Brass Journal Bearing Boxes at Left/Right Axle Ends
  for (const side of [-1, 1]) {
    const jx = cx + side * (beamHalfW - 14);
    ctx.beginPath();
    ctx.rect(jx - 14, axleY - 12, 28, 26);
    ctx.fillStyle = '#1F1910';
    ctx.fill();
    strokeInk(ctx, locked ? PAL.emeraldLock : PAL.lampWarm, 1.7, locked ? 6 : 0);
  }
}

function drawDiamondPantographJack(ctx, opts) {
  const {
    cx,
    pitFloorY,
    jackBaseY,
    jackTopY,
    pitHalfW,
    knuckleSpan,
    looseCollarSpan,
    latched,
    hasTwoKeys,
    screwSpin,
    stallFlash,
    midPawlLocked,
    topLocked,
  } = opts;

  const spanUnitPx = Math.min(34, (pitHalfW - 64) / 7.5);
  const knuckleHalfW = Math.max(26, knuckleSpan * spanUnitPx);
  const midY = (jackBaseY + jackTopY) * 0.5;

  // --- 1. TELESCOPING SUB-STAGE RATCHET COLUMN (Extends to 4.5 FT in Pit 2 Stage B!) ---
  if (pitFloorY - jackBaseY > 22) {
    const pedTop = jackBaseY;
    const pedH = pitFloorY - pedTop;

    ctx.beginPath();
    ctx.rect(cx - 26, pedTop, 52, pedH);
    ctx.fillStyle = '#101722';
    ctx.fill();
    strokeInk(ctx, midPawlLocked ? PAL.emeraldLock : PAL.tungsten, 1.9, midPawlLocked ? 6 : 0);

    // Machined ratchet teeth notches along telescoping column
    ctx.beginPath();
    for (let ry = pedTop + 10; ry < pitFloorY - 6; ry += 10) {
      ctx.moveTo(cx - 26, ry);
      ctx.lineTo(cx - 18, ry + 4);
      ctx.moveTo(cx + 26, ry);
      ctx.lineTo(cx + 18, ry + 4);
    }
    strokeInk(ctx, PAL.lampWarm, 1.2, 0);
  }

  // Base Anchor Plinth & Top Axle Saddle
  ctx.beginPath();
  ctx.rect(cx - 42, jackBaseY - 4, 84, 10);
  ctx.rect(cx - 38, jackTopY - 8, 76, 10);
  ctx.fillStyle = '#161E2C';
  ctx.fill();
  strokeInk(ctx, PAL.tungsten, 1.8, 0);

  // --- 2. HORIZONTAL ACME THREADED LEAD-SCREW ---
  const screwHalfW = Math.max(knuckleHalfW + 46, 7.3 * spanUnitPx);
  ctx.beginPath();
  ctx.rect(cx - screwHalfW, midY - 4.5, screwHalfW * 2, 9);
  ctx.fillStyle = '#111824';
  ctx.fill();
  strokeInk(ctx, PAL.tungsten, 1.5, 0);

  // Animated diagonal Acme screw threads
  const threadPhase = ((screwSpin % 8) + 8) % 8;
  ctx.beginPath();
  for (let tx = cx - screwHalfW + 6 + threadPhase; tx < cx + screwHalfW - 6; tx += 8) {
    ctx.moveTo(tx - 2, midY - 4.5);
    ctx.lineTo(tx + 2, midY + 4.5);
  }
  strokeInk(ctx, 'rgba(255, 224, 148, 0.45)', 1.0, 0);

  // --- 3. KINEMATIC DIAMOND PANTOGRAPH LINKAGE ARMS (<>) ---
  const armStroke =
    stallFlash > 0.15 ? PAL.oxblood : topLocked ? PAL.emeraldLock : PAL.tungsten;

  // Inner secondary scissor X-braces for industrial rigidity
  ctx.beginPath();
  ctx.moveTo(cx - 16, jackTopY);
  ctx.lineTo(cx + knuckleHalfW * 0.52, midY);
  ctx.lineTo(cx - 16, jackBaseY - 4);
  ctx.moveTo(cx + 16, jackTopY);
  ctx.lineTo(cx - knuckleHalfW * 0.52, midY);
  ctx.lineTo(cx + 16, jackBaseY - 4);
  strokeInk(ctx, 'rgba(152, 176, 200, 0.42)', 2.2, 0);

  // Primary Outer Diamond Pantograph Struts (Double-contoured I-beams!)
  const knuckles = [
    [cx - knuckleHalfW, midY],
    [cx + knuckleHalfW, midY],
  ];

  for (const [kx, ky] of knuckles) {
    drawPantographStrut(ctx, cx, jackTopY - 2, kx, ky, armStroke);
    drawPantographStrut(ctx, cx, jackBaseY - 4, kx, ky, armStroke);
  }

  // --- 4. OUTER THREADED KNUCKLE BLOCKS WITH STAMPED INWARD CHEVRONS (►  ◄) ---
  // Pure diegetic visual clue teaching the Slot-4 Twist without text!
  for (const side of [-1, 1]) {
    const kx = cx + side * knuckleHalfW;
    drawLightPool(
      ctx,
      kx,
      midY,
      46,
      latched ? PAL.lampRgb : PAL.oxbloodRgb,
      latched ? 0.26 : 0.16
    );

    ctx.beginPath();
    ctx.rect(kx - 16, midY - 14, 32, 28);
    ctx.fillStyle = '#181312';
    ctx.fill();
    strokeInk(ctx, latched ? PAL.lampWarm : PAL.oxblood, 1.9, latched ? 8 : 4);

    // Bold Stamped Inward-Pointing Chevron (Left = ►, Right = ◄)
    const dir = -side; // +1 on left (points right), -1 on right (points left)
    ctx.beginPath();
    ctx.moveTo(kx - dir * 5, midY - 6);
    ctx.lineTo(kx + dir * 6, midY);
    ctx.lineTo(kx - dir * 5, midY + 6);
    ctx.closePath();
    ctx.fillStyle = latched ? PAL.lampWarm : PAL.oxblood;
    ctx.fill();
  }

  // --- 5. TWIN BRASS LEAD-SCREW DRIVE COLLARS (Player's 2-Key Span!) ---
  if (latched) {
    // Clamped snugly onto outer faces of both pantograph knuckles!
    for (const side of [-1, 1]) {
      const collarX = cx + side * (knuckleHalfW + 20);
      ctx.beginPath();
      ctx.rect(collarX - 8, midY - 17, 16, 34);
      ctx.fillStyle = 'rgba(255, 224, 148, 0.24)';
      ctx.fill();
      strokeInk(ctx, PAL.lampWarm, 2.1, 10);
    }
  } else {
    // Unlatched: loose collars slide along screw; if narrow (< 5.5), they visibly sit INSIDE the knuckles!
    const collarHalfW = Math.max(18, looseCollarSpan * spanUnitPx);
    const tooNarrow = hasTwoKeys && looseCollarSpan < LATCH_MIN_SPAN;

    for (const side of [-1, 1]) {
      const collarX = cx + side * collarHalfW;
      ctx.beginPath();
      ctx.rect(collarX - 7, midY - 15, 14, 30);
      ctx.fillStyle = tooNarrow ? 'rgba(212, 75, 64, 0.22)' : 'rgba(152, 176, 200, 0.12)';
      ctx.fill();
      strokeInk(
        ctx,
        tooNarrow ? PAL.oxblood : 'rgba(255, 224, 148, 0.58)',
        tooNarrow ? 1.9 : 1.3,
        tooNarrow ? 7 : 0
      );

      // Outward guide dashes when narrow, showing "reach wider to hook behind outer knuckles!"
      if (tooNarrow && collarHalfW < knuckleHalfW - 14) {
        ctx.save();
        ctx.setLineDash([3, 3]);
        ctx.beginPath();
        ctx.moveTo(collarX + side * 9, midY);
        ctx.lineTo(cx + side * (knuckleHalfW - 18), midY);
        strokeInk(ctx, PAL.lampWarm, 1.3, 4);
        ctx.restore();
      }
    }
  }

  // Center brass pivot pins at top & bottom saddles
  for (const py of [jackTopY - 2, jackBaseY - 4]) {
    ctx.beginPath();
    ctx.arc(cx, py, 5.5, 0, Math.PI * 2);
    ctx.fillStyle = '#1E1810';
    ctx.fill();
    strokeInk(ctx, PAL.lampWarm, 1.6, 0);
  }
}

function drawPantographStrut(ctx, x0, y0, x1, y1, strokeCol) {
  const dx = x1 - x0;
  const dy = y1 - y0;
  const len = Math.max(1, Math.hypot(dx, dy));
  const nx = (-dy / len) * 5.5;
  const ny = (dx / len) * 5.5;

  ctx.beginPath();
  ctx.moveTo(x0 + nx, y0 + ny);
  ctx.lineTo(x1 + nx, y1 + ny);
  ctx.lineTo(x1 - nx, y1 - ny);
  ctx.lineTo(x0 - nx, y0 - ny);
  ctx.closePath();
  ctx.fillStyle = '#121A26';
  ctx.fill();
  strokeInk(ctx, strokeCol, 1.8, 2);

  // Center web rib line
  ctx.beginPath();
  ctx.moveTo(x0, y0);
  ctx.lineTo(x1, y1);
  strokeInk(ctx, 'rgba(255, 224, 148, 0.25)', 1.0, 0);
}
