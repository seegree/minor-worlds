// worlds/ch02_006_expressLift.js — #006 GRAND HOTEL LIFT (Chapter 02 • Divergent Micro-Story)
// Nocturne Instrument Cinema v2: Moody rainy Art-Deco Midnight Hotel cross-section!
// Warm amber-lit guest lobbies, arched crown spire, sliding brass cage doors, counterweight pulleys,
// and spring-gliding elevator cars across Shafts I, II, and III.

import {
  INK,
  seeded,
  SmoothSpring,
  paintStageBackdrop,
  drawLightPool,
  strokeInk,
  drawStageDiamonds,
  drawStageCaption,
} from '../engine/lineArt.js';

const SHAFTS = 3;
const FLOORS = 6;

const STAGES = [
  {
    goal: 3,
    redZones: [],
    passengers: [
      { shaft: 0, from: 2, to: 5 },
      { shaft: 1, from: 5, to: 1 },
      { shaft: 2, from: 3, to: 6 },
    ],
  },
  {
    goal: 4,
    redZones: [
      { shaft: 0, floor: 3 },
      { shaft: 2, floor: 4 },
    ],
    passengers: [
      { shaft: 0, from: 1, to: 5 },
      { shaft: 1, from: 6, to: 2 },
      { shaft: 2, from: 2, to: 6 },
      { shaft: 1, from: 2, to: 5 },
    ],
  },
];

export const expressLiftWorld = {
  id: '006_express_lift',
  number: 6,
  chapter: 2,
  slotInChapter: 2,
  title: 'EXPRESS LIFT',
  subtitle: 'Midnight Grand Hotel',
  normalizationMode: 'PROPORTIONAL_SPAN',
  pacing: 'realtime',

  create() {
    let foley = null;
    let stageIdx = 0;
    let activeShaft = 0;
    let anchorNote = null;
    let carFloors = [1, 3, 1];
    let carSprings = [
      new SmoothSpring(1, 210, 22),
      new SmoothSpring(3, 210, 22),
      new SmoothSpring(1, 210, 22),
    ];
    let carrying = [null, null, null];
    let waiting = [];
    let delivered = 0;
    let bellRings = [];
    let redDwell = 0;
    let advanceTimer = 0;
    let clearHold = 0;
    let time = 0;

    function loadStage(idx) {
      stageIdx = idx;
      const st = STAGES[idx];
      activeShaft = 0;
      anchorNote = null;
      carFloors = [1, 3, 1];
      carFloors.forEach((f, i) => carSprings[i].snap(f));
      carrying = [null, null, null];
      waiting = st.passengers.map((p) => ({ ...p, boarded: false }));
      delivered = 0;
      bellRings = [];
      redDwell = 0;
      advanceTimer = 0;
    }

    function checkStops(shaft) {
      const fl = carFloors[shaft];
      const st = STAGES[stageIdx];

      if (carrying[shaft] !== null && carrying[shaft] === fl) {
        carrying[shaft] = null;
        delivered++;
        bellRings.push({ shaft, floor: fl, r: 8, alpha: 1, color: INK.emerald });
        foley.playElevatorBell(true);
        if (delivered >= st.goal) {
          if (stageIdx + 1 < STAGES.length) {
            advanceTimer = 0.42;
          } else {
            clearHold = 0.01;
            foley.playWorldStinger('blueprint');
          }
          return;
        }
      }

      if (carrying[shaft] === null) {
        const nextP = waiting.find((p) => !p.boarded && p.shaft === shaft && p.from === fl);
        if (nextP) {
          nextP.boarded = true;
          carrying[shaft] = nextP.to;
          bellRings.push({ shaft, floor: fl, r: 6, alpha: 0.9, color: INK.amber });
          foley.playElevatorBell(false);
        }
      }
    }

    return {
      init(env) {
        foley = env.foley;
        clearHold = 0;
        time = 0;
        loadStage(0);
      },

      resetRoom() {
        foley.playResetSoft();
        loadStage(stageIdx);
      },

      onInput(evt, frame) {
        if (evt.type !== 'noteOn' || advanceTimer > 0 || clearHold > 0) return;

        const delta = anchorNote !== null ? evt.note - anchorNote : 99;
        if (anchorNote !== null && Math.abs(delta) >= 1 && Math.abs(delta) <= 2) {
          anchorNote = evt.note;
          const dir = delta > 0 ? 1 : -1;
          const nextFl = Math.max(1, Math.min(FLOORS, carFloors[activeShaft] + dir));
          if (nextFl !== carFloors[activeShaft]) {
            carFloors[activeShaft] = nextFl;
            carSprings[activeShaft].target = nextFl;
            redDwell = 0;
            foley.playElevatorStep(nextFl);
            checkStops(activeShaft);
          }
          return;
        }

        activeShaft = frame.columnIndex(evt.note, SHAFTS);
        anchorNote = evt.note;
        foley.playElevatorStep(carFloors[activeShaft]);
        checkStops(activeShaft);
      },

      update(dt) {
        time += dt;
        carSprings.forEach((s) => s.update(dt));

        for (let i = bellRings.length - 1; i >= 0; i--) {
          const br = bellRings[i];
          br.r += dt * 110;
          br.alpha -= dt * 1.8;
          if (br.alpha <= 0) bellRings.splice(i, 1);
        }

        const st = STAGES[stageIdx];
        const onRed = st.redZones.some(
          (rz) => rz.shaft === activeShaft && rz.floor === carFloors[activeShaft]
        );
        if (onRed) {
          redDwell += dt;
          if (redDwell >= 0.7) {
            foley.playMagmaSizzle();
            loadStage(stageIdx);
          }
        } else {
          redDwell = 0;
        }

        if (advanceTimer > 0) {
          advanceTimer -= dt;
          if (advanceTimer <= 0) loadStage(stageIdx + 1);
          return null;
        }
        if (clearHold > 0) {
          clearHold += dt;
          if (clearHold >= 0.85) return { cleared: true };
        }
        return null;
      },

      render(ctx, w, h) {
        const st = STAGES[stageIdx];
        paintStageBackdrop(ctx, w, h, {
          spotY: h * 0.4,
          spotColor: 'rgba(54, 42, 74, 0.28)',
        });

        // Subtle night rain outside the hotel facade
        ctx.beginPath();
        for (let i = 0; i < 36; i++) {
          const rx = (seeded(i * 9.7) * w + time * 40) % w;
          const ry = (seeded(i * 17.1) * h + time * 310) % h;
          ctx.moveTo(rx, ry);
          ctx.lineTo(rx - 4, ry + 18);
        }
        strokeInk(ctx, INK.faint, 1.0, 0);

        const bldgW = Math.min(760, w * 0.78);
        const bldgH = h - 148;
        const bldgX = (w - bldgW) * 0.5;
        const bldgTop = 88;
        const floorH = bldgH / FLOORS;
        const shaftW = bldgW / SHAFTS;

        // Art-Deco Stepped Hotel Silhouette & Crown Spire
        ctx.beginPath();
        ctx.rect(bldgX - 24, bldgTop, bldgW + 48, bldgH + 12);
        ctx.fillStyle = 'rgba(8, 11, 18, 0.92)';
        ctx.fill();
        strokeInk(ctx, INK.slate, 1.6, 0);

        // Centered Art-Deco Penthouse Ziggurat & Brass Finial Spire (leaves outer wing headers clean!)
        const crownHalf1 = shaftW * 0.58;
        const crownHalf2 = shaftW * 0.34;
        ctx.beginPath();
        ctx.moveTo(w * 0.5 - crownHalf1, bldgTop);
        ctx.lineTo(w * 0.5 - crownHalf1 + 14, bldgTop - 18);
        ctx.lineTo(w * 0.5 + crownHalf1 - 14, bldgTop - 18);
        ctx.lineTo(w * 0.5 + crownHalf1, bldgTop);
        ctx.moveTo(w * 0.5 - crownHalf2, bldgTop - 18);
        ctx.lineTo(w * 0.5 - crownHalf2 + 10, bldgTop - 28);
        ctx.lineTo(w * 0.5 + crownHalf2 - 10, bldgTop - 28);
        ctx.lineTo(w * 0.5 + crownHalf2, bldgTop - 18);
        ctx.moveTo(w * 0.5, bldgTop - 28);
        ctx.lineTo(w * 0.5, bldgTop - 31);
        strokeInk(ctx, INK.amber, 1.5, 6);
        drawLightPool(ctx, w * 0.5, bldgTop - 24, 90, '255, 176, 56', 0.18);

        // Floor Mezzanine Lines, Warm Suite Window Silhouettes & Art-Deco Plaques
        ctx.font = '500 11px "IBM Plex Mono", monospace';
        for (let fl = 1; fl <= FLOORS; fl++) {
          const fy = bldgTop + (FLOORS - fl) * floorH;
          ctx.beginPath();
          ctx.moveTo(bldgX - 20, fy + floorH);
          ctx.lineTo(bldgX + bldgW + 20, fy + floorH);
          strokeInk(ctx, INK.dim, 1.1, 0);

          // Decorative arched hallway sconces in outer corridors
          for (let s = 0; s < SHAFTS; s++) {
            const sx = bldgX + s * shaftW;
            for (const wx of [sx + 14, sx + shaftW - 14]) {
              const wy = fy + floorH * 0.42;
              ctx.beginPath();
              ctx.moveTo(wx - 5, wy + 8);
              ctx.lineTo(wx - 5, wy);
              ctx.arc(wx, wy, 5, Math.PI, 0);
              ctx.lineTo(wx + 5, wy + 8);
              ctx.closePath();
              strokeInk(ctx, 'rgba(255, 176, 56, 0.24)', 1.0, 0);
            }
          }

          ctx.fillStyle = INK.slate;
          ctx.textAlign = 'right';
          ctx.textBaseline = 'middle';
          ctx.fillText(`0${fl}F`, bldgX - 30, fy + floorH * 0.5);
        }

        // Ground-Floor Grand Lobby Concierge Desk & Potted Palms (01F)
        const lobbyY = bldgTop + FLOORS * floorH;
        for (const px of [bldgX - 10, bldgX + bldgW + 10]) {
          ctx.beginPath();
          ctx.moveTo(px - 5, lobbyY);
          ctx.lineTo(px - 3, lobbyY - 11);
          ctx.lineTo(px + 3, lobbyY - 11);
          ctx.lineTo(px + 5, lobbyY);
          ctx.closePath();
          ctx.moveTo(px, lobbyY - 11);
          ctx.quadraticCurveTo(px - 10, lobbyY - 22, px - 13, lobbyY - 16);
          ctx.moveTo(px, lobbyY - 11);
          ctx.quadraticCurveTo(px + 10, lobbyY - 22, px + 13, lobbyY - 16);
          ctx.moveTo(px, lobbyY - 11);
          ctx.quadraticCurveTo(px, lobbyY - 26, px + 4, lobbyY - 24);
          strokeInk(ctx, INK.emerald, 1.2, 3);
        }

        const shaftTitles = ['I. West Wing', 'II. Concourse', 'III. East Wing'];
        for (let s = 0; s < SHAFTS; s++) {
          const sx = bldgX + s * shaftW;
          const selected = s === activeShaft;
          const centerS = sx + shaftW * 0.5;

          // Shaft Iron Guide-Rails
          ctx.beginPath();
          ctx.rect(sx + 32, bldgTop + 4, shaftW - 64, bldgH - 4);
          strokeInk(ctx, selected ? INK.cyan : INK.dim, selected ? 1.6 : 1.1, selected ? 6 : 0);

          // Overhead Sheave Wheel in Penthouse Machine Room
          ctx.beginPath();
          ctx.arc(centerS, bldgTop - 10, 7, 0, Math.PI * 2);
          strokeInk(ctx, selected ? INK.cyan : INK.slate, 1.4, 0);

          ctx.font = '500 10.5px "IBM Plex Mono", monospace';
          ctx.fillStyle = selected ? INK.cyan : INK.slate;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'bottom';
          ctx.fillText(shaftTitles[s], centerS, bldgTop - 42);

          // Red Express Fuse-Overload Floors
          for (const rz of st.redZones) {
            if (rz.shaft !== s) continue;
            const ry = bldgTop + (FLOORS - rz.floor) * floorH;
            ctx.fillStyle = INK.magentaWash;
            ctx.fillRect(sx + 34, ry + 3, shaftW - 68, floorH - 6);
            ctx.beginPath();
            ctx.rect(sx + 34, ry + 3, shaftW - 68, floorH - 6);
            strokeInk(ctx, INK.magenta, 1.2, 6);
          }

          // Waiting Silhouette Hotel Guests in Warm Lit Hallway Alcoves
          for (const p of waiting) {
            if (p.boarded || p.shaft !== s) continue;
            const py = bldgTop + (FLOORS - p.from) * floorH + floorH * 0.5;
            const px = sx + shaftW - 18;
            drawLightPool(ctx, px, py, 22, '255, 176, 56', 0.22);

            ctx.beginPath();
            ctx.arc(px, py - 8, 3.5, 0, Math.PI * 2);
            ctx.moveTo(px, py - 4);
            ctx.lineTo(px, py + 9);
            ctx.moveTo(px - 4, py + 1);
            ctx.lineTo(px + 4, py - 2);
            strokeInk(ctx, INK.amber, 1.5, 4);

            ctx.font = '600 11px "IBM Plex Mono", monospace';
            ctx.fillStyle = INK.amber;
            ctx.textAlign = 'left';
            ctx.fillText(`→0${p.to}`, px + 7, py + 1);
          }

          // Smooth Spring-Gliding Brass & Cyan Elevator Cage
          const animFl = carSprings[s].value;
          const carY = bldgTop + (FLOORS - animFl) * floorH + 7;
          const carX = sx + 40;
          const carW = shaftW - 80;
          const carH = floorH - 14;
          const hasGuest = carrying[s] !== null;
          const cageColor = hasGuest ? INK.emerald : selected ? INK.cyan : INK.chalkSoft;

          // Hoist Cable
          ctx.beginPath();
          ctx.moveTo(centerS, bldgTop - 3);
          ctx.lineTo(centerS, carY);
          strokeInk(ctx, INK.slate, 1.2, 0);

          if (hasGuest || selected) {
            drawLightPool(
              ctx,
              centerS,
              carY + carH * 0.5,
              carW * 0.65,
              hasGuest ? '52, 232, 158' : '36, 230, 248',
              0.2
            );
          }

          // Art-Deco Arched Brass Elevator Cab
          ctx.beginPath();
          ctx.roundRect(carX, carY, carW, carH, 4);
          ctx.fillStyle = hasGuest ? INK.emeraldWash : selected ? INK.cyanWash : 'rgba(15,20,30,0.85)';
          ctx.fill();
          // Sliding center door seam
          ctx.moveTo(centerS, carY + 3);
          ctx.lineTo(centerS, carY + carH - 3);
          strokeInk(ctx, cageColor, selected || hasGuest ? 1.8 : 1.3, selected || hasGuest ? 8 : 0);

          if (hasGuest) {
            ctx.font = '600 12px "IBM Plex Mono", monospace';
            ctx.fillStyle = INK.emerald;
            ctx.textAlign = 'center';
            ctx.fillText(`→ 0${carrying[s]}F`, centerS, carY + carH * 0.5 + 1);
          }
        }

        // Bell Arrival Ripples
        for (const br of bellRings) {
          const rx = bldgX + (br.shaft + 0.5) * shaftW;
          const ry = bldgTop + (FLOORS - br.floor + 0.5) * floorH;
          ctx.save();
          ctx.globalAlpha = Math.max(0, br.alpha);
          ctx.beginPath();
          ctx.arc(rx, ry, br.r, 0, Math.PI * 2);
          strokeInk(ctx, br.color, 1.5, 8);
          ctx.restore();
        }

        drawStageDiamonds(ctx, bldgX + bldgW + 18, 34, STAGES.length, stageIdx, INK.amber);

        let captionText =
          stageIdx === 0
            ? `Guests delivered: ${delivered} of ${st.goal}. Jump zones to pick a wing; step a neighbor key right or left to ride up or down.`
            : `Guests delivered: ${delivered} of ${st.goal}. Keep cars clear of the red overload floors.`;
        let captionAccent = INK.amber;
        if (redDwell > 0.05) {
          captionText = 'Overload floor. Step off right away.';
          captionAccent = INK.magenta;
        } else if (advanceTimer > 0) {
          captionText = `All ${st.goal} guests delivered. Opening the next shift.`;
          captionAccent = INK.emerald;
        } else if (clearHold > 0) {
          captionText = 'All hotel guests delivered.';
          captionAccent = INK.emerald;
        }

        drawStageCaption(ctx, w, h, captionText, {
          color: INK.chalkSoft,
          accent: captionAccent,
        });
      },

      getPianoSpec() {
        return {
          range: [48, 72],
          zones: [
            { fromNote: 48, toNote: 55, label: 'WEST', color: INK.cyan },
            { fromNote: 56, toNote: 63, label: 'CENTER', color: INK.amber },
            { fromNote: 64, toNote: 72, label: 'EAST', color: INK.emerald },
          ],
          leftNote: '← / → STEP: FLOOR ±1',
        };
      },

      destroy() {},
    };
  },
};
