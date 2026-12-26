// worlds/ch06_023_ferryWaterline.js — #023 FERRY WATERLINE (Chapter 06 • Divergent World B)
// Nocturne Instrument Cinema v2: Lantern-lit Midnight Canal Lock & Low Stone Arch Bridge.
// Mechanic: As canal current carries the cargo barge toward a low masonry arch bridge, hold down the
// exact iron ballast count needed so total load aligns the hull's Plimsoll mark flush with the waterline!

import {
  INK,
  seeded,
  SmoothSpring,
  paintStageBackdrop,
  drawLightPool,
  strokeInk,
  drawTechFrame,
  drawStageCaption,
  drawStageDiamonds,
} from '../engine/lineArt.js';

const CROSSINGS = [
  { cargo: 2, targetLoad: 5 }, // hold 3 keys
  { cargo: 3, targetLoad: 7 }, // hold 4 keys
  { cargo: 1, targetLoad: 7 }, // hold 6 keys
];

export const ferryWaterlineWorld = {
  id: '023_ferry_waterline',
  number: 23,
  chapter: 6,
  slotInChapter: 3,
  title: 'FERRY WATERLINE',
  subtitle: 'Midnight Canal Plimsoll Lock',
  normalizationMode: 'TOPOLOGY_AGNOSTIC',
  pacing: 'realtime',

  create() {
    let foley = null;
    let waveIdx = 0;
    let boatX = 0.14;
    const draftSpring = new SmoothSpring(0, 140, 16);
    let lockTimer = 0;
    let lockedThisWave = false;
    let crashTimer = 0;
    let wakeRipples = [];
    let clearHold = 0;
    let prevHeld = 0;
    let time = 0;

    function startWave(idx) {
      waveIdx = idx;
      boatX = 0.14;
      const cr = CROSSINGS[idx];
      draftSpring.snap((cr.cargo - cr.targetLoad) * 12);
      lockTimer = 0;
      lockedThisWave = false;
      crashTimer = 0;
      wakeRipples = [];
    }

    return {
      init(env) {
        foley = env.foley;
        clearHold = 0;
        prevHeld = 0;
        time = 0;
        startWave(0);
      },

      resetRoom() {
        foley.playResetSoft();
        startWave(waveIdx);
      },

      onInput(evt, frame) {
        if (clearHold > 0) return;
        if (evt.type === 'noteOn' && frame.heldCount !== prevHeld) {
          draftSpring.kick(28);
          foley.playWaterBallast(false);
        }
        prevHeld = frame.heldCount;
      },

      update(dt, frame) {
        time += dt;
        if (clearHold > 0) {
          clearHold += dt;
          if (clearHold >= 1.35) return { cleared: true };
          return null;
        }

        const cr = CROSSINGS[waveIdx];
        const totalLoad = cr.cargo + frame.heldCount;
        const loadError = lockedThisWave ? 0 : totalLoad - cr.targetLoad;
        draftSpring.target = loadError * 12;
        draftSpring.update(dt);

        if (crashTimer > 0) {
          crashTimer -= dt;
          if (crashTimer <= 0) startWave(waveIdx);
          return null;
        }

        const flush = totalLoad === cr.targetLoad;
        boatX += dt * (lockedThisWave ? 0.44 : 0.082);

        if (Math.random() < dt * 9) {
          wakeRipples.push({ x: boatX - 0.08, r: 6, alpha: 0.7 });
        }
        for (let i = wakeRipples.length - 1; i >= 0; i--) {
          wakeRipples[i].r += dt * 42;
          wakeRipples[i].alpha -= dt * 0.9;
          if (wakeRipples[i].alpha <= 0) wakeRipples.splice(i, 1);
        }

        if (!lockedThisWave && flush) {
          lockTimer += dt;
          if (lockTimer >= 0.55) {
            lockedThisWave = true;
            foley.playElevatorBell(true);
          }
        } else if (!lockedThisWave) {
          lockTimer = Math.max(0, lockTimer - dt * 2);
        }

        // Passing underneath the low canal arch bridge at x = 0.77!
        if (boatX >= 0.77) {
          if (lockedThisWave || flush) {
            if (waveIdx + 1 < CROSSINGS.length) {
              startWave(waveIdx + 1);
            } else {
              clearHold = 0.01;
              foley.playWorldStinger('earth');
            }
          } else {
            crashTimer = 0.55;
            foley.playMagmaSizzle();
          }
        }
        return null;
      },

      render(ctx, w, h, frame) {
        const cr = CROSSINGS[waveIdx];
        const totalLoad = cr.cargo + frame.heldCount;
        const loadError = lockedThisWave ? 0 : totalLoad - cr.targetLoad;
        const isAligned = lockedThisWave || loadError === 0;

        paintStageBackdrop(ctx, w, h, {
          spotX: w * 0.62,
          spotY: h * 0.46,
          spotColor: crashTimer > 0 ? 'rgba(120, 28, 42, 0.34)' : 'rgba(26, 56, 78, 0.28)',
        });

        const waterY = Math.floor(h * 0.63);
        const bridgeX = Math.floor(w * 0.79);
        const clearanceY = waterY - 46; // Exact top clearance of the masonry arch!

        // Distant Nocturne Canal-House Gabled Silhouettes along Embankment
        ctx.beginPath();
        const houseW = 68;
        for (let hx = 40; hx < bridgeX - 90; hx += houseW) {
          const hh = 76 + Math.floor(seeded(hx) * 58);
          const topY = waterY - 22 - hh;
          ctx.moveTo(hx, waterY - 22);
          ctx.lineTo(hx, topY + 18);
          ctx.lineTo(hx + houseW * 0.5, topY);
          ctx.lineTo(hx + houseW, topY + 18);
          ctx.lineTo(hx + houseW, waterY - 22);
        }
        ctx.fillStyle = 'rgba(8, 12, 20, 0.85)';
        ctx.fill();
        strokeInk(ctx, INK.faint, 1.2, 0);

        // Warm Lit Canal Attic Windows
        for (let hx = 40; hx < bridgeX - 90; hx += houseW) {
          if (seeded(hx * 3.1) > 0.45) {
            const wy = waterY - 68 - Math.floor(seeded(hx * 7.2) * 28);
            ctx.fillStyle = 'rgba(255, 176, 56, 0.24)';
            ctx.fillRect(hx + 26, wy, 14, 18);
            ctx.strokeStyle = 'rgba(255, 176, 56, 0.55)';
            ctx.lineWidth = 1;
            ctx.strokeRect(hx + 26, wy, 14, 18);
          }
        }

        // Far Canal Embankment Quay Wall + Left Harbor-Master Bollard & Lantern Post
        ctx.beginPath();
        ctx.moveTo(0, waterY - 22);
        ctx.lineTo(w, waterY - 22);
        strokeInk(ctx, INK.slate, 1.3, 0);

        const postX = Math.max(54, w * 0.09);
        drawLightPool(ctx, postX + 10, waterY - 82, 54, '255, 176, 56', 0.22);
        ctx.beginPath();
        ctx.moveTo(postX, waterY - 22);
        ctx.lineTo(postX, waterY - 88);
        ctx.quadraticCurveTo(postX, waterY - 98, postX + 12, waterY - 94);
        ctx.moveTo(postX + 24, waterY - 22);
        ctx.lineTo(postX + 26, waterY - 34);
        ctx.lineTo(postX + 34, waterY - 34);
        ctx.lineTo(postX + 36, waterY - 22);
        strokeInk(ctx, INK.chalkSoft, 1.4, 0);
        ctx.beginPath();
        ctx.arc(postX + 12, waterY - 90, 4, 0, Math.PI * 2);
        ctx.fillStyle = INK.amber;
        ctx.fill();

        // Laser-Sight Clearance Horizon Line from Bridge Crown
        ctx.save();
        ctx.setLineDash([6, 6]);
        ctx.beginPath();
        ctx.moveTo(60, clearanceY);
        ctx.lineTo(bridgeX - 56, clearanceY);
        strokeInk(
          ctx,
          isAligned ? 'rgba(52, 232, 158, 0.45)' : 'rgba(255, 51, 133, 0.35)',
          1.2,
          0
        );
        ctx.restore();

        // Drafted Canal Cargo Barge (Buoyant Spring Hull + Wheelhouse + Swinging Bow Lantern!)
        const bx = w * boatX;
        const bob = Math.sin(time * 3.2) * 2.2;
        const hullWaterlineY = waterY + draftSpring.value + bob;
        // When loadError === 0, hullWaterlineY === waterY, and wheelhouse roof sits at waterY - 42 (4px below clearanceY!)
        const deckY = hullWaterlineY - 20;
        const keelY = hullWaterlineY + 18;

        // Bow Lantern Glow
        const bowLanternX = bx + 84;
        const bowLanternY = deckY - 10;
        drawLightPool(ctx, bowLanternX, bowLanternY, 46, '255, 176, 56', 0.26);

        // Stern Wheelhouse Cabin (bonks bridge if riding too high: loadError < 0!)
        const roofY = deckY - 22;
        ctx.beginPath();
        ctx.moveTo(bx - 64, deckY);
        ctx.lineTo(bx - 60, roofY);
        ctx.lineTo(bx - 20, roofY);
        ctx.lineTo(bx - 14, deckY);
        ctx.closePath();
        ctx.fillStyle = '#0E1524';
        ctx.fill();
        strokeInk(ctx, loadError < 0 ? INK.magenta : INK.chalkSoft, 1.6, loadError < 0 ? 6 : 0);

        // Warm lit helm window
        ctx.fillStyle = INK.amberWash;
        ctx.fillRect(bx - 36, roofY + 5, 14, 9);
        ctx.beginPath();
        ctx.rect(bx - 36, roofY + 5, 14, 9);
        strokeInk(ctx, INK.amber, 1.1, 4);

        // Drafted Wooden Cargo Crates (Amber) + Held Iron Ballast Ingots (Cyan) on Deck
        for (let i = 0; i < cr.cargo; i++) {
          const cx = bx - 6 + i * 20;
          const cy = deckY - 15;
          ctx.beginPath();
          ctx.rect(cx, cy, 16, 15);
          ctx.fillStyle = INK.amberWash;
          ctx.fill();
          ctx.moveTo(cx, cy);
          ctx.lineTo(cx + 16, cy + 15);
          strokeInk(ctx, INK.amber, 1.4, 4);
        }

        for (let i = 0; i < frame.heldCount; i++) {
          const col = i % 4;
          const row = Math.floor(i / 4);
          const ix = bx - 6 + col * 20;
          const iy = deckY - 15 - (row + (col < cr.cargo ? 1 : 0)) * 15;
          ctx.beginPath();
          ctx.moveTo(ix + 2, iy);
          ctx.lineTo(ix + 14, iy);
          ctx.lineTo(ix + 16, iy + 13);
          ctx.lineTo(ix, iy + 13);
          ctx.closePath();
          ctx.fillStyle = INK.cyanWash;
          ctx.fill();
          strokeInk(ctx, INK.cyan, 1.5, 6);
        }

        // Riveted Canal Barge Hull Profile
        ctx.beginPath();
        ctx.moveTo(bx - 80, deckY);
        ctx.lineTo(bx + 78, deckY);
        ctx.lineTo(bx + 62, keelY);
        ctx.lineTo(bx - 68, keelY);
        ctx.closePath();
        ctx.fillStyle = '#0A101C';
        ctx.fill();
        strokeInk(ctx, crashTimer > 0 ? INK.crimson : INK.chalk, 1.8, 0);

        // Painted Plimsoll Load-Line Emblem (⊕) & Stripe along Hull Side!
        const plimColor = isAligned ? INK.emerald : loadError > 0 ? INK.crimson : INK.amber;
        ctx.beginPath();
        ctx.moveTo(bx - 73, hullWaterlineY);
        ctx.lineTo(bx + 70, hullWaterlineY);
        strokeInk(ctx, plimColor, 2.2, isAligned ? 10 : 4);

        ctx.beginPath();
        ctx.arc(bx + 6, hullWaterlineY, 6, 0, Math.PI * 2);
        strokeInk(ctx, plimColor, 1.6, isAligned ? 8 : 0);

        // Bow Sprit & Hanging Amber Lantern
        ctx.beginPath();
        ctx.moveTo(bx + 78, deckY);
        ctx.lineTo(bowLanternX, bowLanternY - 6);
        strokeInk(ctx, INK.slate, 1.3, 0);
        ctx.beginPath();
        ctx.arc(bowLanternX, bowLanternY, 3.5, 0, Math.PI * 2);
        ctx.fillStyle = INK.amber;
        ctx.fill();

        // Low Masonry Canal Arch Bridge on Right (Clearance Crown at clearanceY!)
        const brLeft = bridgeX - 58;
        const brRight = bridgeX + 86;
        const brTop = waterY - 128;

        ctx.beginPath();
        ctx.moveTo(brLeft, waterY + 18);
        ctx.lineTo(brLeft, brTop);
        ctx.lineTo(brRight, brTop);
        ctx.lineTo(brRight, waterY + 18);
        ctx.lineTo(bridgeX + 54, waterY + 18);
        // Low flat-vaulted masonry arch opening
        ctx.quadraticCurveTo(bridgeX + 52, clearanceY, bridgeX + 8, clearanceY);
        ctx.quadraticCurveTo(bridgeX - 34, clearanceY, bridgeX - 36, waterY + 18);
        ctx.closePath();
        ctx.fillStyle = '#0C111D';
        ctx.fill();
        strokeInk(ctx, INK.chalkSoft, 1.7, 0);

        // Bridge Iron Balustrade & Streetlamp
        ctx.beginPath();
        ctx.moveTo(brLeft, brTop - 14);
        ctx.lineTo(brRight, brTop - 14);
        for (let rx = brLeft + 8; rx <= brRight - 8; rx += 16) {
          ctx.moveTo(rx, brTop);
          ctx.lineTo(rx, brTop - 14);
        }
        strokeInk(ctx, INK.slate, 1.2, 0);

        drawLightPool(ctx, bridgeX + 12, clearanceY + 8, 52, isAligned ? '52, 232, 158' : '255, 176, 56', 0.22);

        // Translucent Nocturne Canal Water Plane & Shimmering Lantern Reflections
        const waterGrad = ctx.createLinearGradient(0, waterY, 0, h);
        waterGrad.addColorStop(0, 'rgba(8, 22, 36, 0.84)');
        waterGrad.addColorStop(1, 'rgba(4, 7, 13, 0.98)');
        ctx.fillStyle = waterGrad;
        ctx.fillRect(0, waterY, w, h - waterY);

        // Undulating Water Surface Meniscus
        ctx.beginPath();
        for (let x = 0; x <= w; x += 16) {
          const wy = waterY + Math.sin(x * 0.025 + time * 3.2) * 2.2;
          if (x === 0) ctx.moveTo(x, wy);
          else ctx.lineTo(x, wy);
        }
        strokeInk(ctx, isAligned ? INK.emerald : INK.cyan, 1.8, isAligned ? 8 : 4);

        // Shimmering Water Ripples under Bow Lantern & Wake
        ctx.beginPath();
        for (let r = 1; r <= 5; r++) {
          const ry = waterY + r * 12;
          const span = Math.max(6, 26 - r * 3.5) + Math.sin(time * 6 + r) * 4;
          ctx.moveTo(bowLanternX - span, ry);
          ctx.lineTo(bowLanternX + span, ry);
        }
        strokeInk(ctx, 'rgba(255, 176, 56, 0.45)', 1.3, 4);

        ctx.beginPath();
        for (const wk of wakeRipples) {
          const wx = w * wk.x;
          ctx.moveTo(wx - wk.r, waterY + 10);
          ctx.lineTo(wx + wk.r * 0.5, waterY + 10);
        }
        strokeInk(ctx, 'rgba(36, 230, 248, 0.28)', 1.1, 0);

        // Architectural Harbor Telemetry Plaque (Top-Left)
        drawTechFrame(ctx, 38, 28, 256, 62, isAligned ? INK.emerald : INK.dim);
        ctx.font = '600 12.5px "IBM Plex Mono", monospace';
        ctx.textAlign = 'left';
        ctx.fillStyle = INK.chalk;
        ctx.fillText(`Plimsoll target: ${cr.targetLoad} tons`, 54, 51);
        ctx.fillStyle = isAligned ? INK.emerald : loadError > 0 ? INK.crimson : INK.amber;
        ctx.fillText(
          `Cargo ${cr.cargo} + ballast ${frame.heldCount} = ${totalLoad}`,
          54,
          73
        );

        drawStageDiamonds(ctx, w - 44, 42, CROSSINGS.length, waveIdx, INK.emerald);

        let captionText = '';
        if (crashTimer > 0) {
          captionText = 'The hull scraped the bridge arch. Resetting the barge.';
        } else if (lockedThisWave) {
          captionText = 'Draft locked. Gliding under the canal arch.';
        } else if (loadError === 0) {
          captionText = 'Plimsoll mark flush with the water. Hold steady to lock draft.';
        } else if (waveIdx === 0 && frame.heldCount === 0) {
          captionText = 'Hold keys to load iron ballast until the Plimsoll mark meets the waterline.';
        } else if (loadError < 0) {
          captionText = 'Riding too high for the arch. Hold more keys to sink the hull.';
        } else {
          captionText = 'Riding too low in the lock. Release keys to lighten the load.';
        }

        drawStageCaption(ctx, w, h, captionText, {
          color:
            crashTimer > 0
              ? INK.crimson
              : isAligned
              ? INK.emerald
              : INK.chalkSoft,
          accent:
            crashTimer > 0
              ? 'rgba(255, 64, 96, 0.45)'
              : isAligned
              ? 'rgba(52, 232, 158, 0.45)'
              : null,
          yOffset: 18,
        });
      },

      destroy() {},
    };
  },
};
