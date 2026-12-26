// worlds/ch11_043_weathervaneKeeper.js · #043 WEATHERVANE KEEPER (Chapter 11 · Slot 3)
// Nocturne Instrument Cinema v2: Coastal Lighthouse Cliff & Paper-Boat Cove.
// Palette: Seafoam Cyan (#4CE6D8) · Warm Copper (#F09850) · Storm Violet (#8E78F5) · Sun Gold (#FFCB57) on #05070C.
// Mechanics (CHORD_SHAPE · Chord Qualities as Physical Weather):
//   - Hold any Major triad (0.38s) -> Sun Beam: melts sea ice or clears sea fog ahead.
//   - Hold any Minor triad (0.38s) -> Rain Tide: floods a dry rocky shoal ahead.
//   - Hold any Open Fifth (0.38s) -> Steady Tailwind: sails the paper boat forward 1 harbor zone.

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
  drawStageDiamonds,
  drawStageCaption,
  drawStageHeader,
} from '../engine/lineArt.js';

const PAL = {
  cyan: '#4CE6D8',
  cyanRgb: '76, 230, 216',
  copper: '#F09850',
  copperRgb: '240, 152, 80',
  violet: '#8E78F5',
  violetRgb: '142, 120, 245',
  gold: '#FFCB57',
  goldRgb: '255, 203, 87',
  cliffDark: '#0C111C',
  cliffMid: '#151E30',
  cliffRim: '#324260',
  seaDeep: '#070E1A',
  seaMid: '#0D1C30',
  seaCrest: '#2E6278',
  iceFill: 'rgba(130, 232, 245, 0.24)',
  iceEdge: '#9CF4FF',
  fogFill: 'rgba(142, 120, 245, 0.22)',
  fogEdge: '#B8ADFF',
  boatPaper: '#F2F4F8',
  warn: '#FF6B5A',
};

const WEATHER_HOLD = 0.26;
const FIFTH_COOLDOWN = 0.24;

const COVES = [
  {
    name: 'Tidal Shoal',
    zones: ['launch', 'shoal', 'dock'],
    introCaption: 'Hold the Rain dot shape to flood the dry shoal, then hold the Wind shape to sail home.',
  },
  {
    name: 'Frozen Channel',
    zones: ['launch', 'ice', 'dock'],
    introCaption: 'Hold the Sun dot shape to melt the pack ice, then sail home with the Wind shape.',
  },
  {
    name: 'Storm Harbor',
    zones: ['launch', 'shoal', 'fog', 'dock'],
    introCaption: 'Flood the shoal (Rain), clear the fog (Sun), and sail to the lighthouse (Wind).',
  },
];

function detectWeatherQuality(frame) {
  if (!frame) return null;
  const q = frame.chordInfo?.quality;
  if (q === 'major' || q === 'minor' || q === 'fifth') return q;

  // Also accept 3+ notes forming an open fifth / power chord across octaves (unique pitch classes [0, 7])
  const notes = frame.sortedNotes;
  if (notes && notes.length >= 2) {
    const lo = notes[0];
    const pcs = [...new Set(notes.map((n) => ((n - lo) % 12 + 12) % 12))].sort((a, b) => a - b);
    if (pcs.length === 2 && pcs[0] === 0 && pcs[1] === 7) {
      return 'fifth';
    }
  }
  return null;
}

function qualityStyle(q) {
  if (q === 'major') return { color: PAL.gold, rgb: PAL.goldRgb, label: 'Sun Shape' };
  if (q === 'minor') return { color: PAL.violet, rgb: PAL.violetRgb, label: 'Rain Shape' };
  if (q === 'fifth') return { color: PAL.cyan, rgb: PAL.cyanRgb, label: 'Wind Shape' };
  return { color: INK.slate, rgb: '92, 102, 125', label: 'Calm' };
}

function hazardCaption(hazard) {
  if (hazard === 'shoal') return 'Dry shoal ahead: hold the violet Rain dot shape on any start key.';
  if (hazard === 'ice') return 'Pack ice ahead: hold the gold Sun dot shape on any start key.';
  if (hazard === 'fog') return 'Thick sea fog ahead: hold the gold Sun dot shape on any start key.';
  return 'Hold the cyan Wind dot shape to sail forward.';
}

export const weathervaneKeeperWorld = {
  id: '043_weathervane_keeper',
  number: 43,
  chapter: 11,
  slotInChapter: 3,
  title: 'WEATHERVANE KEEPER',
  subtitle: 'Stormy Lighthouse Cove',
  normalizationMode: 'CHORD_SHAPE',
  pacing: 'untimed',

  create() {
    let foley = null;
    let stageIdx = 0;
    let boatZone = 0;
    let zoneStates = []; // 'clear' | 'shoal' | 'ice' | 'fog' | 'dock'
    let zoneClearSprings = []; // 0 = blocked/active hazard, 1 = cleared/flooded

    let time = 0;
    let weatherCharge = 0;
    let chargingQuality = null;
    let castCooldown = 0;
    let lastCastQuality = null;

    let activeVfx = null; // { type: 'major'|'minor'|'fifth', timer, targetZone }
    let statusHint = '';
    let statusHintTimer = 0;
    let advanceTimer = 0;
    let clearHold = 0;

    // Springs for expressive coastal motion
    const boatXSpring = new SmoothSpring(0, 120, 17);
    const boatYSpring = new SmoothSpring(0, 160, 15);
    const boatTiltSpring = new SmoothSpring(0, 150, 12);
    const vaneSpinSpring = new SmoothSpring(0.25, 110, 14);
    const windGustSpring = new SmoothSpring(0.18, 95, 12);
    const beamSweepSpring = new SmoothSpring(0.3, 85, 14);
    const dockGlowSpring = new SmoothSpring(0.35, 120, 16);

    function loadCove(idx) {
      stageIdx = idx;
      const cove = COVES[idx];
      boatZone = 0;
      zoneStates = cove.zones.map((z) => (z === 'launch' ? 'clear' : z));
      zoneClearSprings = cove.zones.map((z) => {
        const cleared = z === 'launch' || z === 'dock';
        return new SmoothSpring(cleared ? 1 : 0, 110, 15);
      });

      weatherCharge = 0;
      chargingQuality = null;
      castCooldown = 0;
      lastCastQuality = null;
      activeVfx = null;
      statusHint = '';
      statusHintTimer = 0;
      advanceTimer = 0;

      boatXSpring.snap(0);
      boatYSpring.snap(0);
      boatTiltSpring.snap(0);
      windGustSpring.target = 0.22;
      dockGlowSpring.snap(0.35);
    }

    function findFirstHazard(predicate) {
      for (let i = boatZone + 1; i < zoneStates.length; i++) {
        if (predicate(zoneStates[i])) return i;
      }
      return -1;
    }

    function triggerWeather(quality, rootNote) {
      const cove = COVES[stageIdx];
      weatherCharge = 0;

      if (quality === 'major') {
        const idx = findFirstHazard((s) => s === 'ice' || s === 'fog');
        foley?.playChordBloom('major', rootNote);
        vaneSpinSpring.kick(5.5);
        beamSweepSpring.kick(1.8);
        if (idx >= 0) {
          const prevType = zoneStates[idx];
          zoneStates[idx] = 'clear';
          zoneClearSprings[idx].target = 1;
          zoneClearSprings[idx].kick(1.8);
          activeVfx = { type: 'major', timer: 0.9, targetZone: idx };
          statusHint = prevType === 'ice' ? 'Sun Beam melted the sea ice.' : 'Sun Beam parted the sea fog.';
          statusHintTimer = 1.6;
        } else {
          activeVfx = { type: 'major', timer: 0.65, targetZone: boatZone + 1 };
          statusHint = 'Sun Beam shines, though no ice or fog blocks the channel.';
          statusHintTimer = 1.3;
        }
        castCooldown = 0.35;
        lastCastQuality = 'major';
        return;
      }

      if (quality === 'minor') {
        const idx = findFirstHazard((s) => s === 'shoal');
        foley?.playChordBloom('minor', rootNote);
        vaneSpinSpring.kick(-6.2);
        if (idx >= 0) {
          zoneStates[idx] = 'clear';
          zoneClearSprings[idx].target = 1;
          zoneClearSprings[idx].kick(1.6);
          foley?.playSluiceGate(true);
          activeVfx = { type: 'minor', timer: 0.95, targetZone: idx };
          statusHint = 'Rain Tide flooded the rocky shoal.';
          statusHintTimer = 1.6;
        } else {
          activeVfx = { type: 'minor', timer: 0.65, targetZone: boatZone + 1 };
          statusHint = 'Rain Tide falls, though no dry shoal lies ahead.';
          statusHintTimer = 1.3;
        }
        castCooldown = 0.35;
        lastCastQuality = 'minor';
        return;
      }

      if (quality === 'fifth') {
        const nextZone = boatZone + 1;
        if (nextZone >= cove.zones.length) return;

        vaneSpinSpring.kick(14.0);
        windGustSpring.snap(1.0);
        windGustSpring.target = 0.28;
        foley?.playChordBloom('fifth', rootNote);

        const nextState = zoneStates[nextZone];
        if (nextState === 'shoal' || nextState === 'ice' || nextState === 'fog') {
          // Gentle rebound against unmelted obstacle
          boatXSpring.kick(2.2);
          boatYSpring.kick(-1.5);
          boatTiltSpring.kick(-5.5);
          foley?.playResetSoft();
          activeVfx = { type: 'fifth', timer: 0.55, targetZone: nextZone };
          statusHint = hazardCaption(nextState);
          statusHintTimer = 1.8;
          castCooldown = FIFTH_COOLDOWN;
          lastCastQuality = 'fifth';
          return;
        }

        // Sail forward 1 harbor zone!
        boatZone = nextZone;
        boatXSpring.target = boatZone;
        boatYSpring.kick(-2.2);
        boatTiltSpring.kick(4.6);
        foley?.playOarSplash();
        activeVfx = { type: 'fifth', timer: 0.75, targetZone: boatZone };
        statusHint = '';
        statusHintTimer = 0;
        castCooldown = FIFTH_COOLDOWN;
        lastCastQuality = 'fifth';

        if (boatZone === cove.zones.length - 1) {
          dockGlowSpring.target = 1.0;
          dockGlowSpring.kick(2.4);
          foley?.playBellChime(72);
          if (stageIdx + 1 < COVES.length) {
            advanceTimer = 0.85;
            statusHint = 'Paper boat moored safely. Charting the next cove.';
            statusHintTimer = 1.2;
          } else {
            foley?.playWorldStinger('brass');
            clearHold = 0.01;
            statusHint = 'All harbor coves navigated.';
            statusHintTimer = 2.0;
          }
        }
      }
    }

    return {
      init(env) {
        foley = env?.foley || null;
        time = 0;
        clearHold = 0;
        loadCove(0);
      },

      resetRoom() {
        foley?.playResetSoft();
        loadCove(stageIdx);
      },

      destroy() {},

      onInput(evt) {
        if (!evt) return;
        if (evt.type === 'noteOn') {
          // Subtle tactile feedback on keeper/vane when keys are pressed
          vaneSpinSpring.kick(0.6);
        }
      },

      update(dt, frame) {
        const step = Math.min(dt, 0.05);
        time += step;

        boatXSpring.update(step);
        boatYSpring.update(step);
        boatTiltSpring.update(step);
        vaneSpinSpring.update(step);
        windGustSpring.update(step);
        beamSweepSpring.update(step);
        dockGlowSpring.update(step);
        for (let i = 0; i < zoneClearSprings.length; i++) {
          zoneClearSprings[i].update(step);
        }

        if (statusHintTimer > 0) statusHintTimer = Math.max(0, statusHintTimer - step);
        if (activeVfx) {
          activeVfx.timer -= step;
          if (activeVfx.timer <= 0) activeVfx = null;
        }

        if (clearHold > 0) {
          clearHold += step;
          if (clearHold >= 0.85) return { cleared: true };
          return null;
        }

        if (advanceTimer > 0) {
          advanceTimer -= step;
          if (advanceTimer <= 0) {
            loadCove(stageIdx + 1);
          }
          return null;
        }

        const quality = detectWeatherQuality(frame);
        if (!quality) {
          // Releasing the chord immediately clears cooldown so crisp re-strikes feel responsive
          weatherCharge = Math.max(0, weatherCharge - step * 3.5);
          chargingQuality = null;
          castCooldown = 0;
          return null;
        }

        if (quality !== lastCastQuality) {
          castCooldown = 0;
        }

        if (castCooldown > 0) {
          castCooldown = Math.max(0, castCooldown - step);
          weatherCharge = 0;
          chargingQuality = quality;
          return null;
        }

        if (chargingQuality !== quality) {
          chargingQuality = quality;
          weatherCharge = 0;
        }

        weatherCharge += step;
        if (weatherCharge >= WEATHER_HOLD) {
          const rootNote = frame?.chordInfo?.rootNote ?? frame?.sortedNotes?.[0] ?? 60;
          triggerWeather(quality, rootNote);
        }

        return null;
      },

      render(ctx, w, h, frame) {
        const cove = COVES[stageIdx];
        const totalZones = cove.zones.length;
        const chargeRatio = clamp(weatherCharge / WEATHER_HOLD, 0, 1);
        const activeQuality = detectWeatherQuality(frame);
        const activeStyle = qualityStyle(activeQuality);

        paintStageBackdrop(ctx, w, h, {
          spotX: w * 0.52,
          spotY: h * 0.42,
          spotR: Math.max(w, h) * 0.68,
          spotColor: 'rgba(42, 78, 108, 0.22)',
        });

        ctx.save();

        // Key geometric anchors scaled cleanly for 640x400 through 1280x800
        const waterY = h * 0.7;
        const leftCliffEdgeX = w * 0.22;
        const rightCliffEdgeX = w * 0.81;
        const channelSpan = rightCliffEdgeX - leftCliffEdgeX;
        const zoneW = channelSpan / totalZones;

        const zoneCenterX = (z) => leftCliffEdgeX + (z + 0.5) * zoneW;

        // 1. Distant coastal horizon & crescent moon
        const moonX = w * 0.34;
        const moonY = h * 0.18;
        const moonR = Math.min(w, h) * 0.036;
        drawLightPool(ctx, moonX, moonY, moonR * 4.5, PAL.cyanRgb, 0.12);
        ctx.save();
        ctx.beginPath();
        ctx.arc(moonX, moonY, moonR, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(225, 244, 248, 0.86)';
        ctx.fill();
        ctx.beginPath();
        ctx.arc(moonX + moonR * 0.36, moonY - moonR * 0.16, moonR * 0.85, 0, Math.PI * 2);
        ctx.fillStyle = INK.void;
        ctx.fill();
        ctx.restore();

        // Distant undulating coastal headland silhouette
        ctx.save();
        ctx.beginPath();
        ctx.moveTo(0, waterY);
        ctx.lineTo(0, waterY - h * 0.08);
        ctx.bezierCurveTo(w * 0.18, waterY - h * 0.14, w * 0.36, waterY - h * 0.06, w * 0.56, waterY - h * 0.09);
        ctx.bezierCurveTo(w * 0.74, waterY - h * 0.12, w * 0.88, waterY - h * 0.07, w, waterY - h * 0.09);
        ctx.lineTo(w, waterY);
        ctx.closePath();
        ctx.fillStyle = '#090F1A';
        ctx.fill();
        strokeInk(ctx, 'rgba(76, 230, 216, 0.14)', 1.1, 0);
        ctx.restore();

        // 2. Lighthouse on Right Rocky Headland & Sweeping Volumetric Beam
        const lhBaseX = w * 0.885;
        const lhCliffY = waterY - h * 0.12;
        const lhH = h * 0.34;
        const lhTopY = lhCliffY - lhH;
        const lhBaseHalfW = Math.min(w, h) * 0.044;
        const lhTopHalfW = lhBaseHalfW * 0.56;
        const lanternY = lhTopY - lhBaseHalfW * 0.38;

        // Sweeping lighthouse beam behind cliff foreground
        const beamSweep = Math.sin(time * 0.72 + beamSweepSpring.value) * 0.22 - 0.14;
        const beamLen = w * 0.76;
        const beamSpread = 0.14 + dockGlowSpring.value * 0.06;
        ctx.save();
        ctx.beginPath();
        ctx.moveTo(lhBaseX, lanternY);
        ctx.lineTo(
          lhBaseX - Math.cos(beamSweep - beamSpread) * beamLen,
          lanternY + Math.sin(beamSweep - beamSpread) * beamLen
        );
        ctx.lineTo(
          lhBaseX - Math.cos(beamSweep + beamSpread) * beamLen,
          lanternY + Math.sin(beamSweep + beamSpread) * beamLen
        );
        ctx.closePath();
        const beamGrad = ctx.createRadialGradient(lhBaseX, lanternY, 6, lhBaseX, lanternY, beamLen);
        beamGrad.addColorStop(0, `rgba(${PAL.goldRgb}, ${0.26 + dockGlowSpring.value * 0.14})`);
        beamGrad.addColorStop(0.55, `rgba(${PAL.goldRgb}, 0.07)`);
        beamGrad.addColorStop(1, 'rgba(255, 203, 87, 0)');
        ctx.fillStyle = beamGrad;
        ctx.fill();
        ctx.restore();

        // Right rocky headland mass
        ctx.save();
        ctx.beginPath();
        ctx.moveTo(rightCliffEdgeX - w * 0.03, h);
        ctx.lineTo(rightCliffEdgeX - w * 0.015, waterY + 12);
        ctx.bezierCurveTo(
          rightCliffEdgeX + w * 0.005,
          waterY - h * 0.06,
          rightCliffEdgeX + w * 0.04,
          lhCliffY + 8,
          lhBaseX - lhBaseHalfW * 1.6,
          lhCliffY
        );
        ctx.lineTo(w, lhCliffY - h * 0.02);
        ctx.lineTo(w, h);
        ctx.closePath();
        ctx.fillStyle = PAL.cliffDark;
        ctx.fill();
        strokeInk(ctx, PAL.cliffRim, 1.5, 0);

        // Mooring pier ledge at Dock Zone
        const dockPierX = zoneCenterX(totalZones - 1) + zoneW * 0.24;
        ctx.beginPath();
        ctx.moveTo(dockPierX, waterY + 2);
        ctx.lineTo(rightCliffEdgeX + w * 0.03, waterY + 2);
        ctx.lineTo(rightCliffEdgeX + w * 0.03, waterY - h * 0.025);
        ctx.lineTo(dockPierX + 4, waterY - h * 0.025);
        ctx.closePath();
        ctx.fillStyle = PAL.cliffMid;
        ctx.fill();
        strokeInk(ctx, PAL.copper, 1.4, 4);

        // Mooring lantern post on the dock
        const postX = dockPierX + 12;
        const postTopY = waterY - h * 0.08;
        ctx.beginPath();
        ctx.moveTo(postX, waterY - h * 0.025);
        ctx.lineTo(postX, postTopY);
        strokeInk(ctx, PAL.copper, 1.8, 0);
        drawLightPool(ctx, postX, postTopY, 26 + dockGlowSpring.value * 24, PAL.goldRgb, 0.26 + dockGlowSpring.value * 0.25);
        ctx.beginPath();
        ctx.arc(postX, postTopY, 4.5, 0, Math.PI * 2);
        ctx.fillStyle = PAL.gold;
        ctx.fill();
        ctx.restore();

        // Striped Lighthouse Tower
        ctx.save();
        ctx.beginPath();
        ctx.moveTo(lhBaseX - lhBaseHalfW, lhCliffY);
        ctx.lineTo(lhBaseX - lhTopHalfW, lhTopY);
        ctx.lineTo(lhBaseX + lhTopHalfW, lhTopY);
        ctx.lineTo(lhBaseX + lhBaseHalfW, lhCliffY);
        ctx.closePath();
        ctx.fillStyle = PAL.cliffMid;
        ctx.fill();

        // Curved horizontal stripes clipped to tower body
        ctx.save();
        ctx.clip();
        const stripeCount = 5;
        for (let s = 0; s < stripeCount; s++) {
          if (s % 2 === 0) {
            const sy0 = lerp(lhCliffY, lhTopY, s / stripeCount);
            const sy1 = lerp(lhCliffY, lhTopY, (s + 1) / stripeCount);
            ctx.beginPath();
            ctx.moveTo(lhBaseX - lhBaseHalfW * 1.2, sy0);
            ctx.quadraticCurveTo(lhBaseX, sy0 + 4, lhBaseX + lhBaseHalfW * 1.2, sy0);
            ctx.lineTo(lhBaseX + lhBaseHalfW * 1.2, sy1);
            ctx.quadraticCurveTo(lhBaseX, sy1 + 4, lhBaseX - lhBaseHalfW * 1.2, sy1);
            ctx.closePath();
            ctx.fillStyle = s === 2 ? 'rgba(240, 152, 80, 0.48)' : 'rgba(242, 244, 248, 0.24)';
            ctx.fill();
          }
        }
        ctx.restore();
        strokeInk(ctx, INK.chalkSoft, 1.6, 0);

        // Gallery deck & lantern room
        const deckW = lhTopHalfW * 1.48;
        ctx.beginPath();
        ctx.roundRect(lhBaseX - deckW, lhTopY - 6, deckW * 2, 6, 2);
        ctx.fillStyle = PAL.copper;
        ctx.fill();
        strokeInk(ctx, PAL.gold, 1.2, 0);

        const lanternR = lhTopHalfW * 0.82;
        drawLightPool(ctx, lhBaseX, lanternY, lanternR * 5.2, PAL.goldRgb, 0.34 + dockGlowSpring.value * 0.24);
        ctx.beginPath();
        ctx.roundRect(lhBaseX - lanternR, lhTopY - 6 - lanternR * 1.65, lanternR * 2, lanternR * 1.65, 3);
        ctx.fillStyle = `rgba(${PAL.goldRgb}, ${0.55 + dockGlowSpring.value * 0.35})`;
        ctx.fill();
        strokeInk(ctx, PAL.gold, 1.5, 8);

        // Conical copper cupola cap
        ctx.beginPath();
        ctx.moveTo(lhBaseX - lanternR * 1.25, lhTopY - 6 - lanternR * 1.65);
        ctx.quadraticCurveTo(lhBaseX, lhTopY - 6 - lanternR * 2.9, lhBaseX, lhTopY - 6 - lanternR * 3.1);
        ctx.quadraticCurveTo(lhBaseX, lhTopY - 6 - lanternR * 2.9, lhBaseX + lanternR * 1.25, lhTopY - 6 - lanternR * 1.65);
        ctx.closePath();
        ctx.fillStyle = PAL.copper;
        ctx.fill();
        strokeInk(ctx, PAL.gold, 1.4, 0);
        ctx.restore();

        // 3. Harbor Channel Zones (Hazards: Dry Shoals, Pack Ice, Sea Fog)
        for (let z = 0; z < totalZones; z++) {
          const zx = zoneCenterX(z);
          const zLeft = leftCliffEdgeX + z * zoneW;
          const zRight = zLeft + zoneW;
          const clearT = clamp(zoneClearSprings[z].value, 0, 1.2);
          const rawType = cove.zones[z];

          // Subtle zone divider buoy on water
          if (z > 0) {
            const bx = zLeft;
            const by = waterY + Math.sin(time * 2.2 + z) * 2.2;
            ctx.save();
            ctx.beginPath();
            ctx.moveTo(bx - 6, by + 4);
            ctx.lineTo(bx, by - 12);
            ctx.lineTo(bx + 6, by + 4);
            ctx.closePath();
            ctx.fillStyle = z <= boatZone ? 'rgba(76, 230, 216, 0.35)' : 'rgba(92, 102, 125, 0.25)';
            ctx.fill();
            strokeInk(ctx, z <= boatZone ? PAL.cyan : INK.slate, 1.2, 0);
            ctx.restore();
          }

          // Dry Rocky Shoal (low water until Minor Rain Tide floods it!)
          if (rawType === 'shoal') {
            const shoalRise = lerp(1.0, 0.0, clamp(clearT, 0, 1));
            const reefH = h * 0.078 * (0.25 + shoalRise * 0.75);
            ctx.save();
            // Exposed dark basalt spires when dry; submerged softly when flooded
            ctx.globalAlpha = 0.35 + shoalRise * 0.65;
            ctx.beginPath();
            ctx.moveTo(zLeft + zoneW * 0.14, waterY + 26);
            ctx.lineTo(zLeft + zoneW * 0.26, waterY - reefH * 0.82);
            ctx.lineTo(zLeft + zoneW * 0.42, waterY - reefH * 0.35);
            ctx.lineTo(zx + zoneW * 0.02, waterY - reefH);
            ctx.lineTo(zRight - zoneW * 0.28, waterY - reefH * 0.42);
            ctx.lineTo(zRight - zoneW * 0.16, waterY - reefH * 0.72);
            ctx.lineTo(zRight - zoneW * 0.1, waterY + 26);
            ctx.closePath();
            ctx.fillStyle = shoalRise > 0.3 ? '#181E2B' : '#0E1C2D';
            ctx.fill();
            strokeInk(ctx, shoalRise > 0.3 ? PAL.copper : PAL.cyan, 1.5, shoalRise > 0.3 ? 4 : 0);

            if (shoalRise > 0.35) {
              ctx.font = '500 10px "IBM Plex Mono", monospace';
              ctx.fillStyle = PAL.violet;
              ctx.textAlign = 'center';
              ctx.fillText('MINOR · FLOOD', zx, waterY - reefH - 14);
            }
            ctx.restore();
          }

          // Pack Ice Floe (melts when Major Sun Beam is held!)
          if (rawType === 'ice') {
            const iceScale = clamp(1 - clearT, 0, 1);
            if (iceScale > 0.03) {
              const iw = zoneW * 0.56 * iceScale;
              const ih = h * 0.11 * iceScale;
              const iy = waterY - ih * 0.45 + Math.sin(time * 1.8 + z) * 2;
              ctx.save();
              ctx.globalAlpha = iceScale;
              drawLightPool(ctx, zx, iy, iw * 0.9, '156, 244, 255', 0.16);
              ctx.beginPath();
              ctx.moveTo(zx - iw * 0.52, iy + ih * 0.45);
              ctx.lineTo(zx - iw * 0.42, iy - ih * 0.35);
              ctx.lineTo(zx - iw * 0.14, iy - ih * 0.78);
              ctx.lineTo(zx + iw * 0.12, iy - ih * 0.46);
              ctx.lineTo(zx + iw * 0.36, iy - ih * 0.84);
              ctx.lineTo(zx + iw * 0.52, iy + ih * 0.32);
              ctx.closePath();
              ctx.fillStyle = PAL.iceFill;
              ctx.fill();
              strokeInk(ctx, PAL.iceEdge, 1.6, 6);

              // Ice crystal facet lines
              ctx.beginPath();
              ctx.moveTo(zx - iw * 0.14, iy - ih * 0.78);
              ctx.lineTo(zx - iw * 0.04, iy + ih * 0.25);
              ctx.moveTo(zx + iw * 0.36, iy - ih * 0.84);
              ctx.lineTo(zx + iw * 0.18, iy + ih * 0.2);
              strokeInk(ctx, 'rgba(255, 255, 255, 0.45)', 1.0, 0);

              ctx.font = '500 10px "IBM Plex Mono", monospace';
              ctx.fillStyle = PAL.gold;
              ctx.textAlign = 'center';
              ctx.fillText('MAJOR · MELT', zx, iy - ih - 10);
              ctx.restore();
            }
          }

          // Rolling Sea Fog Bank (clears when Major Sun Beam is held!)
          if (rawType === 'fog') {
            const fogScale = clamp(1 - clearT, 0, 1);
            if (fogScale > 0.03) {
              const fy = waterY - h * 0.085;
              const fw = zoneW * 0.44;
              ctx.save();
              ctx.globalAlpha = fogScale;
              drawLightPool(ctx, zx, fy, fw * 1.4, PAL.violetRgb, 0.18);
              for (let p = -1; p <= 1; p++) {
                const px = zx + p * fw * 0.34 + Math.sin(time * 1.3 + p * 2.1) * 5;
                const py = fy + (p === 0 ? -12 : 4);
                const pr = Math.min(zoneW * 0.22, h * 0.058) * (0.7 + fogScale * 0.35);
                ctx.beginPath();
                ctx.arc(px, py, pr, 0, Math.PI * 2);
                ctx.fillStyle = PAL.fogFill;
                ctx.fill();
                strokeInk(ctx, PAL.fogEdge, 1.2, 4);
              }
              ctx.font = '500 10px "IBM Plex Mono", monospace';
              ctx.fillStyle = PAL.gold;
              ctx.textAlign = 'center';
              ctx.fillText('MAJOR · CLEAR', zx, fy - h * 0.075);
              ctx.restore();
            }
          }
        }

        // 4. Rolling Sea Water Layers (drawn around & over shoal bases)
        const seaLayers = [
          { yOff: -2, amp: 4.5, freq: 0.018, speed: 1.4, fill: 'rgba(13, 28, 48, 0.72)', stroke: PAL.seaCrest },
          { yOff: 14, amp: 5.5, freq: 0.024, speed: -1.8, fill: 'rgba(9, 20, 36, 0.85)', stroke: 'rgba(76, 230, 216, 0.32)' },
          { yOff: 34, amp: 4.0, freq: 0.031, speed: 2.1, fill: PAL.seaDeep, stroke: 'rgba(76, 230, 216, 0.16)' },
        ];
        for (let l = 0; l < seaLayers.length; l++) {
          const sl = seaLayers[l];
          ctx.save();
          ctx.beginPath();
          ctx.moveTo(0, h);
          const segs = 44;
          for (let i = 0; i <= segs; i++) {
            const sx = (i / segs) * w;
            // Flooded shoals raise water slightly to match harbor waterline
            const sy =
              waterY +
              sl.yOff +
              Math.sin(sx * sl.freq + time * sl.speed + l * 1.5) * sl.amp +
              Math.cos(sx * sl.freq * 0.55 - time * 0.9) * (sl.amp * 0.45);
            ctx.lineTo(sx, sy);
          }
          ctx.lineTo(w, h);
          ctx.closePath();
          ctx.fillStyle = sl.fill;
          ctx.fill();

          // Crest stroke along top curve
          ctx.beginPath();
          for (let i = 0; i <= segs; i++) {
            const sx = (i / segs) * w;
            const sy =
              waterY +
              sl.yOff +
              Math.sin(sx * sl.freq + time * sl.speed + l * 1.5) * sl.amp +
              Math.cos(sx * sl.freq * 0.55 - time * 0.9) * (sl.amp * 0.45);
            if (i === 0) ctx.moveTo(sx, sy);
            else ctx.lineTo(sx, sy);
          }
          strokeInk(ctx, sl.stroke, l === 1 ? 1.5 : 1.1, 0);
          ctx.restore();
        }

        // 5. Folded White Paper Boat floating smoothly via SmoothSpring X/Y/Tilt
        const boatX = zoneCenterX(boatXSpring.value);
        const bob = Math.sin(time * 2.6 + boatX * 0.015) * 3.5;
        const boatY = waterY + 5 + bob + boatYSpring.value * 8;
        const boatTilt = clamp(boatTiltSpring.value * 0.045 + Math.cos(time * 2.1) * 0.04, -0.35, 0.35);
        const boatScale = clamp(Math.min(w, h) / 620, 0.72, 1.18);

        ctx.save();
        ctx.translate(boatX, boatY);
        ctx.rotate(boatTilt);
        ctx.scale(boatScale, boatScale);

        drawLightPool(ctx, 0, -10, 52, PAL.cyanRgb, 0.16);

        // Seafoam wake ripples under hull
        ctx.beginPath();
        ctx.moveTo(-36, 9);
        ctx.quadraticCurveTo(-18, 12, 0, 9);
        ctx.quadraticCurveTo(18, 12, 34, 8);
        strokeInk(ctx, PAL.cyan, 1.4, 4);

        // Origami Paper Boat Hull & Center Sail
        ctx.beginPath();
        ctx.moveTo(-29, -4);
        ctx.lineTo(-19, 10);
        ctx.lineTo(19, 10);
        ctx.lineTo(31, -5);
        ctx.lineTo(12, -2);
        ctx.lineTo(0, -32);
        ctx.lineTo(-12, -2);
        ctx.closePath();
        ctx.fillStyle = 'rgba(242, 244, 248, 0.92)';
        ctx.fill();
        strokeInk(ctx, INK.chalk, 1.6, 4);

        // Folded origami crease lines
        ctx.beginPath();
        ctx.moveTo(-12, -2);
        ctx.lineTo(0, 10);
        ctx.lineTo(12, -2);
        ctx.moveTo(0, -32);
        ctx.lineTo(0, 10);
        strokeInk(ctx, 'rgba(76, 230, 216, 0.65)', 1.2, 0);
        ctx.restore();

        // 6. Left Rocky Headland, Keeper in Oilskin Cloak & Spinning Copper Weathervane
        const cliffTopY = waterY - h * 0.18;
        ctx.save();
        ctx.beginPath();
        ctx.moveTo(0, h);
        ctx.lineTo(0, cliffTopY - h * 0.02);
        ctx.bezierCurveTo(
          w * 0.09,
          cliffTopY - h * 0.01,
          leftCliffEdgeX * 0.85,
          cliffTopY + h * 0.03,
          leftCliffEdgeX,
          cliffTopY + h * 0.09
        );
        ctx.bezierCurveTo(
          leftCliffEdgeX + w * 0.03,
          waterY - h * 0.04,
          leftCliffEdgeX + w * 0.01,
          waterY + h * 0.06,
          leftCliffEdgeX - w * 0.02,
          h
        );
        ctx.closePath();
        ctx.fillStyle = PAL.cliffDark;
        ctx.fill();
        strokeInk(ctx, PAL.cliffRim, 1.6, 0);

        // Rock contour ridge inside headland
        ctx.beginPath();
        ctx.moveTo(w * 0.02, cliffTopY + h * 0.09);
        ctx.quadraticCurveTo(w * 0.11, cliffTopY + h * 0.05, leftCliffEdgeX - 8, cliffTopY + h * 0.14);
        strokeInk(ctx, 'rgba(92, 102, 125, 0.4)', 1.1, 0);
        ctx.restore();

        // Copper Weathervane on Cliff Crest
        const vaneX = w * 0.165;
        const vaneFootY = cliffTopY + h * 0.015;
        const vaneTopY = vaneFootY - h * 0.19;
        ctx.save();
        // Stone pedestal base
        ctx.beginPath();
        ctx.moveTo(vaneX - 14, vaneFootY + 4);
        ctx.lineTo(vaneX - 9, vaneFootY - 12);
        ctx.lineTo(vaneX + 9, vaneFootY - 12);
        ctx.lineTo(vaneX + 14, vaneFootY + 4);
        ctx.closePath();
        ctx.fillStyle = PAL.cliffMid;
        ctx.fill();
        strokeInk(ctx, PAL.copper, 1.3, 0);

        // Mast & cardinal crossbars
        ctx.beginPath();
        ctx.moveTo(vaneX, vaneFootY - 12);
        ctx.lineTo(vaneX, vaneTopY);
        ctx.moveTo(vaneX - 18, vaneTopY + 26);
        ctx.lineTo(vaneX + 18, vaneTopY + 26);
        strokeInk(ctx, PAL.copper, 1.9, 2);

        ctx.font = '500 9px "IBM Plex Mono", monospace';
        ctx.fillStyle = PAL.copper;
        ctx.textAlign = 'center';
        ctx.fillText('W', vaneX - 24, vaneTopY + 29);
        ctx.fillText('E', vaneX + 24, vaneTopY + 29);

        // Spinning weathervane arrow + crescent crest (perspective horizontal foreshortening via cos)
        const vaneAngle = time * 0.45 + vaneSpinSpring.value;
        const vaneScaleX = Math.cos(vaneAngle);
        ctx.save();
        ctx.translate(vaneX, vaneTopY + 4);
        ctx.scale(Math.abs(vaneScaleX) < 0.18 ? (vaneScaleX >= 0 ? 0.18 : -0.18) : vaneScaleX, 1);

        drawLightPool(ctx, 0, 0, 32, activeQuality ? activeStyle.rgb : PAL.copperRgb, activeQuality ? 0.25 : 0.14);
        ctx.beginPath();
        ctx.moveTo(-26, 0);
        ctx.lineTo(24, 0);
        // Arrowhead
        ctx.moveTo(16, -6);
        ctx.lineTo(27, 0);
        ctx.lineTo(16, 6);
        // Tail fin
        ctx.moveTo(-26, 0);
        ctx.lineTo(-33, -9);
        ctx.lineTo(-20, -4);
        ctx.closePath();
        ctx.fillStyle = activeQuality ? activeStyle.color : PAL.copper;
        ctx.fill();
        strokeInk(ctx, PAL.gold, 1.5, 4);
        ctx.restore();

        // Charge progress halo around weathervane pivot when player holds a chord
        if (activeQuality) {
          const ringR = 22;
          ctx.beginPath();
          ctx.arc(vaneX, vaneTopY + 4, ringR, -Math.PI * 0.5, -Math.PI * 0.5 + chargeRatio * Math.PI * 2);
          strokeInk(ctx, activeStyle.color, 2.4, 8);
        }
        ctx.restore();

        // Whimsical Oilskin-Cloaked Keeper with Fluttering Scarf
        const kpX = w * 0.105;
        const kpFootY = cliffTopY + h * 0.008;
        const kpScale = clamp(Math.min(w, h) / 620, 0.72, 1.15);
        const windAmt = clamp(windGustSpring.value, 0.15, 1.2);

        ctx.save();
        ctx.translate(kpX, kpFootY);
        ctx.scale(kpScale, kpScale);

        // Boots braced on headland
        ctx.beginPath();
        ctx.moveTo(-9, 0);
        ctx.lineTo(-7, -14);
        ctx.moveTo(7, 0);
        ctx.lineTo(5, -14);
        strokeInk(ctx, PAL.copper, 3.2, 0);

        // Bell-shaped oilskin cloak blowing gently right
        ctx.beginPath();
        ctx.moveTo(-14, -12);
        ctx.quadraticCurveTo(-12, -38, -5, -52);
        ctx.lineTo(7, -52);
        ctx.quadraticCurveTo(16, -34, 19 + windAmt * 6, -13);
        ctx.quadraticCurveTo(2, -9, -14, -12);
        ctx.closePath();
        ctx.fillStyle = 'rgba(240, 152, 80, 0.24)';
        ctx.fill();
        strokeInk(ctx, PAL.copper, 1.7, 3);

        // Articulated arm holding glowing storm-lantern out toward the cove
        const armAng = -0.35 + Math.sin(time * 2.0) * 0.06;
        const shoulderX = 5;
        const shoulderY = -46;
        const handX = shoulderX + Math.cos(armAng) * 20;
        const handY = shoulderY + Math.sin(armAng) * 20;
        ctx.beginPath();
        ctx.moveTo(shoulderX, shoulderY);
        ctx.lineTo(handX, handY);
        strokeInk(ctx, PAL.copper, 2.4, 0);

        // Brass hand lantern
        drawLightPool(ctx, handX + 2, handY + 9, 26, PAL.goldRgb, 0.28);
        ctx.beginPath();
        ctx.roundRect(handX - 3.5, handY + 3, 7, 10, 2);
        ctx.fillStyle = PAL.gold;
        ctx.fill();
        strokeInk(ctx, INK.chalk, 1.1, 4);

        // Fluttering Scarf (smooth Bezier wave driven by windGustSpring!)
        ctx.beginPath();
        ctx.moveTo(-2, -52);
        const scarfLen = 30 + windAmt * 20;
        for (let i = 1; i <= 10; i++) {
          const t = i / 10;
          const sx = -2 - t * scarfLen;
          const sy =
            -52 -
            Math.sin(t * Math.PI * 2.2 - time * (6 + windAmt * 8)) * (4 + t * 5 * windAmt) -
            t * 5 * windAmt;
          ctx.lineTo(sx, sy);
        }
        strokeInk(ctx, PAL.cyan, 2.8, 4);

        // Head & Sou'wester Oilskin Hat
        ctx.beginPath();
        ctx.arc(1, -59, 7, 0, Math.PI * 2);
        ctx.fillStyle = PAL.cliffMid;
        ctx.fill();
        strokeInk(ctx, INK.chalkSoft, 1.4, 0);

        // Hat crown & rear rain-brim
        ctx.beginPath();
        ctx.moveTo(-14, -60);
        ctx.quadraticCurveTo(-5, -63, -4, -71);
        ctx.quadraticCurveTo(2, -74, 8, -68);
        ctx.lineTo(13, -63);
        ctx.quadraticCurveTo(0, -61, -14, -60);
        ctx.closePath();
        ctx.fillStyle = PAL.copper;
        ctx.fill();
        strokeInk(ctx, PAL.gold, 1.3, 0);
        ctx.restore();

        // 7. Active Weather VFX (Sun Beam / Rain Tide / Tailwind Ribbons)
        if (activeVfx) {
          const vfxAlpha = clamp(activeVfx.timer / 0.65, 0, 1);
          const tx = zoneCenterX(clamp(activeVfx.targetZone, 0, totalZones - 1));
          ctx.save();
          ctx.globalAlpha = vfxAlpha;

          if (activeVfx.type === 'major') {
            // Diagonal Sun Beams onto target zone
            drawLightPool(ctx, tx, waterY - 24, zoneW * 0.9, PAL.goldRgb, 0.28);
            ctx.beginPath();
            ctx.moveTo(tx - zoneW * 0.55, 0);
            ctx.lineTo(tx - zoneW * 0.12, 0);
            ctx.lineTo(tx + zoneW * 0.24, waterY + 6);
            ctx.lineTo(tx - zoneW * 0.28, waterY + 6);
            ctx.closePath();
            const sg = ctx.createLinearGradient(tx - zoneW * 0.3, 0, tx, waterY);
            sg.addColorStop(0, 'rgba(255, 203, 87, 0.24)');
            sg.addColorStop(1, 'rgba(255, 203, 87, 0.02)');
            ctx.fillStyle = sg;
            ctx.fill();
          } else if (activeVfx.type === 'minor') {
            // Rain Tide streaks over target shoal
            drawLightPool(ctx, tx, waterY - 40, zoneW * 0.85, PAL.violetRgb, 0.22);
            for (let r = 0; r < 14; r++) {
              const rx = tx + (seeded(r * 13 + 7) - 0.5) * zoneW * 0.72;
              const ry = ((time * 320 + seeded(r * 29) * 260) % (waterY - h * 0.24)) + h * 0.22;
              ctx.beginPath();
              ctx.moveTo(rx, ry);
              ctx.lineTo(rx - 8, ry + 22);
              strokeInk(ctx, r % 2 === 0 ? PAL.violet : PAL.cyan, 1.4, 2);
            }
          } else if (activeVfx.type === 'fifth') {
            // Sweeping aerodynamic Tailwind ribbons across the channel
            for (let wIdx = 0; wIdx < 4; wIdx++) {
              const wy = waterY - h * (0.1 + wIdx * 0.055);
              const wx0 = leftCliffEdgeX * 0.7 + ((1 - vfxAlpha) * w * 0.32);
              ctx.beginPath();
              ctx.moveTo(wx0, wy);
              ctx.bezierCurveTo(
                wx0 + w * 0.14,
                wy - 12,
                wx0 + w * 0.26,
                wy + 12,
                wx0 + w * 0.38,
                wy - 4
              );
              strokeInk(ctx, PAL.cyan, 1.8, 6);
            }
          }
          ctx.restore();
        }

        // 8. Top-Left Header, Compact Chord Legend Strip, Top-Right Diamonds & Bottom Caption
        drawStageHeader(
          ctx,
          28,
          32,
          `Cove ${stageIdx + 1} of ${COVES.length} · ${cove.name} (Zone ${boatZone + 1}/${totalZones})`,
          PAL.cyan
        );
        drawStageDiamonds(ctx, w - 44, 32, COVES.length, stageIdx, PAL.cyan);

        // Compact diegetic weather gauge strip under top-left header
        const legendY = 58;
        const pills = [
          { q: 'major', label: 'Sun: Melt/Fog', color: PAL.gold },
          { q: 'minor', label: 'Rain: Flood', color: PAL.violet },
          { q: 'fifth', label: 'Wind: Sail +1', color: PAL.cyan },
        ];
        ctx.save();
        ctx.font = '500 10px "IBM Plex Mono", monospace';
        let lx = 28;
        for (const p of pills) {
          const active = activeQuality === p.q;
          const tw = ctx.measureText(p.label).width + 16;
          if (lx + tw < w - 120) {
            ctx.beginPath();
            ctx.roundRect(lx, legendY - 10, tw, 20, 4);
            ctx.fillStyle = active ? 'rgba(22, 32, 48, 0.92)' : 'rgba(9, 13, 22, 0.72)';
            ctx.fill();
            strokeInk(ctx, active ? p.color : 'rgba(92, 102, 125, 0.3)', active ? 1.5 : 1.0, active ? 6 : 0);
            ctx.fillStyle = active ? p.color : INK.chalkSoft;
            ctx.textAlign = 'left';
            ctx.textBaseline = 'middle';
            ctx.fillText(p.label, lx + 8, legendY + 0.5);
            lx += tw + 8;
          }
        }
        ctx.restore();

        // Bottom caption
        let captionText = cove.introCaption;
        if (statusHintTimer > 0 && statusHint) {
          captionText = statusHint;
        } else if (activeQuality) {
          captionText = `Summoning ${activeStyle.label}... ${Math.round(chargeRatio * 100)}%`;
        } else if (boatZone < totalZones - 1) {
          const nextState = zoneStates[boatZone + 1];
          if (nextState === 'shoal' || nextState === 'ice' || nextState === 'fog') {
            captionText = hazardCaption(nextState);
          } else {
            captionText = 'Channel clear ahead. Hold the cyan Wind dot shape to sail forward.';
          }
        }

        drawStageCaption(ctx, w, h, captionText, {
          color: INK.chalkSoft,
          accent: activeQuality ? activeStyle.color : 'rgba(76, 230, 216, 0.34)',
        });

        ctx.restore();
      },

      getPianoSpec(frame) {
        const nextState = zoneStates[boatZone + 1];
        const neededQ =
          nextState === 'shoal'
            ? 'minor'
            : nextState === 'ice' || nextState === 'fog'
              ? 'major'
              : 'fifth';
        const shapeOffs = neededQ === 'major' ? [0, 4, 7] : neededQ === 'minor' ? [0, 3, 7] : [0, 7];
        const style = qualityStyle(neededQ);
        const anchor = frame?.sortedNotes?.length ? clamp(frame.sortedNotes[0], 48, 60) : 60;
        const highlights = shapeOffs
          .map((off) => anchor + off)
          .filter((n) => n >= 48 && n <= 72)
          .map((n) => ({ note: n, color: style.color, dot: true }));
        return {
          range: [48, 72],
          highlights,
          holdProgress: weatherCharge > 0 ? clamp(weatherCharge / WEATHER_HOLD, 0, 1) : 0,
          holdColor: chargingQuality ? qualityStyle(chargingQuality).color : style.color,
          leftNote: `${style.label.toUpperCase()}`,
        };
      },

      destroy() {},
    };
  },
};
