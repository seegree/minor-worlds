// worlds/ch02_008_graniteVault.js — #008 GRANITE VAULT HEIST (Chapter 02 • Undocumented Twist!)
// Nocturne Instrument Cinema v2: Rain-slicked Noir Bank Facade above street level + subterranean
// riveted titanium-granite vault cutaway below.
// Undocumented Twist: Impenetrable armor roofs block vertical drilling over the vault.
// Once underground (depth >= 1), reversing direction (neighbor step RIGHT, +1/+2) rotates the
// articulated rotary mole 90° to tunnel HORIZONTALLY underneath the vault roof!

import {
  INK,
  seeded,
  SmoothSpring,
  paintStageBackdrop,
  drawLightPool,
  fillLuminousShape,
  strokeInk,
  traceStrataCurve,
  drawTechFrame,
  drawStageDiamonds,
  drawStageCaption,
} from '../engine/lineArt.js';

const COLS = 9;
const MAX_DEPTH = 5;

const VAULTS = [
  {
    diamonds: [{ col: 5, depth: 3 }],
    granite: [
      { col: 5, depth: 1 },
      { col: 5, depth: 2 },
      { col: 6, depth: 1 },
      { col: 6, depth: 2 },
    ],
    lasers: [],
  },
  {
    diamonds: [{ col: 6, depth: 3 }],
    granite: [
      { col: 4, depth: 1 },
      { col: 5, depth: 1 },
      { col: 6, depth: 1 },
      { col: 6, depth: 2 },
    ],
    lasers: [{ col: 3, depth: 4 }],
  },
  {
    // S-Bend Heist: Dig Col 3 to Depth 2 -> Tunnel Right to Col 5 -> Dig Down to Depth 4 -> Tunnel Right to Col 6!
    diamonds: [{ col: 6, depth: 4 }],
    granite: [
      { col: 4, depth: 1 },
      { col: 5, depth: 1 },
      { col: 6, depth: 1 },
      { col: 6, depth: 2 },
      { col: 6, depth: 3 },
      { col: 3, depth: 3 },
      { col: 4, depth: 3 },
    ],
    lasers: [{ col: 5, depth: 5 }],
  },
];

export const graniteVaultWorld = {
  id: '008_granite_vault',
  number: 8,
  chapter: 2,
  slotInChapter: 4,
  title: 'GRANITE VAULT HEIST',
  subtitle: 'Subterranean Bank Cutaway',
  normalizationMode: 'PROPORTIONAL_SPAN',
  pacing: 'untimed',

  create() {
    let foley = null;
    let vaultIdx = 0;
    let borerCol = 3;
    let borerDepth = 0;
    const colSpring = new SmoothSpring(3, 210, 22);
    const depthSpring = new SmoothSpring(0, 210, 22);
    const headingSpring = new SmoothSpring(Math.PI * 0.5, 220, 20); // PI/2 = down, 0 = horizontal right!

    let anchorNote = null;
    let tunnelSegments = []; // [{ c0, d0, c1, d1 }]
    let stolen = new Set();
    let clangSparks = [];
    let shockRings = [];
    let sparkFlash = 0;
    let hitArmorKey = '';
    let alarmTimer = 0;
    let advanceTimer = 0;
    let clearHold = 0;
    let time = 0;

    function loadVault(idx) {
      vaultIdx = idx;
      borerCol = 3;
      borerDepth = 0;
      colSpring.snap(3);
      depthSpring.snap(0);
      headingSpring.snap(Math.PI * 0.5);
      anchorNote = null;
      tunnelSegments = [];
      stolen = new Set();
      clangSparks = [];
      shockRings = [];
      sparkFlash = 0;
      hitArmorKey = '';
      alarmTimer = 0;
      advanceTimer = 0;
    }

    function isGranite(v, c, d) {
      return v.granite.some((g) => g.col === c && g.depth === d);
    }

    function spawnClang(c, d) {
      sparkFlash = 0.34;
      hitArmorKey = `${c},${d}`;
      foley.playGraniteClang();
      for (let i = 0; i < 9; i++) {
        const a = Math.PI + (Math.random() - 0.5) * 2.4;
        const spd = 55 + Math.random() * 95;
        clangSparks.push({
          col: c,
          depth: d,
          ox: 0,
          oy: 0,
          vx: Math.cos(a) * spd,
          vy: Math.sin(a) * spd,
          life: 0,
        });
      }
    }

    function checkVaultCell(v) {
      if (v.lasers.some((l) => l.col === borerCol && l.depth === borerDepth)) {
        alarmTimer = 0.58;
        foley.playMagmaSizzle();
        shockRings.push({ col: borerCol, depth: borerDepth, r: 8, alpha: 1, color: INK.crimson });
        return;
      }

      v.diamonds.forEach((dm, idx) => {
        if (!stolen.has(idx) && dm.col === borerCol && dm.depth === borerDepth) {
          stolen.add(idx);
          foley.playFossilPickup();
          shockRings.push({ col: borerCol, depth: borerDepth, r: 10, alpha: 1, color: INK.cyan });
        }
      });

      if (stolen.size >= v.diamonds.length) {
        if (vaultIdx + 1 < VAULTS.length) {
          advanceTimer = 0.44;
        } else {
          clearHold = 0.01;
          foley.playWorldStinger('earth');
        }
      }
    }

    return {
      init(env) {
        foley = env.foley;
        clearHold = 0;
        time = 0;
        loadVault(0);
      },

      resetRoom() {
        foley.playResetSoft();
        loadVault(vaultIdx);
      },

      onInput(evt, frame) {
        if (evt.type !== 'noteOn' || alarmTimer > 0 || advanceTimer > 0 || clearHold > 0) return;
        const v = VAULTS[vaultIdx];
        const delta = anchorNote !== null ? evt.note - anchorNote : 99;

        // Neighbor step LEFT (-1/-2): drill DOWN +100m (unless blocked by solid vault armor!)
        if (anchorNote !== null && (delta === -1 || delta === -2)) {
          anchorNote = evt.note;
          headingSpring.target = Math.PI * 0.5;
          if (borerDepth < MAX_DEPTH) {
            if (isGranite(v, borerCol, borerDepth + 1)) {
              spawnClang(borerCol, borerDepth + 1);
              return;
            }
            const prevD = borerDepth;
            borerDepth++;
            depthSpring.target = borerDepth;
            tunnelSegments.push({ c0: borerCol, d0: prevD, c1: borerCol, d1: borerDepth });
            foley.playDigCrunch(borerDepth);
            checkVaultCell(v);
          }
          return;
        }

        // THE UNDOCUMENTED TWIST:
        // Once underground (borerDepth >= 1), neighbor step RIGHT (+1/+2) rotates the mole 90°
        // and bores HORIZONTALLY RIGHT underneath the armored vault roof!
        if (anchorNote !== null && borerDepth >= 1 && (delta === 1 || delta === 2)) {
          anchorNote = evt.note;
          headingSpring.target = 0;
          if (borerCol < COLS - 1) {
            if (isGranite(v, borerCol + 1, borerDepth)) {
              spawnClang(borerCol + 1, borerDepth);
              return;
            }
            const prevC = borerCol;
            borerCol++;
            colSpring.target = borerCol;
            tunnelSegments.push({ c0: prevC, d0: borerDepth, c1: borerCol, d1: borerDepth });
            foley.playDigCrunch(borerDepth);
            checkVaultCell(v);
          }
          return;
        }

        // Large key jump repositions stealth van / entry rig on Midnight Street surface
        borerCol = frame.columnIndex(evt.note, COLS);
        borerDepth = 0;
        colSpring.target = borerCol;
        depthSpring.snap(0);
        headingSpring.target = Math.PI * 0.5;
        anchorNote = evt.note;
        foley.playSurfaceStep(borerCol / (COLS - 1));
      },

      update(dt) {
        time += dt;
        colSpring.update(dt);
        depthSpring.update(dt);
        headingSpring.update(dt);

        if (sparkFlash > 0) {
          sparkFlash = Math.max(0, sparkFlash - dt);
          if (sparkFlash === 0) hitArmorKey = '';
        }

        for (let i = clangSparks.length - 1; i >= 0; i--) {
          const sp = clangSparks[i];
          sp.life += dt;
          sp.ox += sp.vx * dt;
          sp.oy += sp.vy * dt;
          sp.vy += 210 * dt;
          if (sp.life > 0.36) clangSparks.splice(i, 1);
        }

        for (let i = shockRings.length - 1; i >= 0; i--) {
          const sr = shockRings[i];
          sr.r += dt * 145;
          sr.alpha -= dt * 1.9;
          if (sr.alpha <= 0) shockRings.splice(i, 1);
        }

        if (advanceTimer > 0) {
          advanceTimer -= dt;
          if (advanceTimer <= 0) loadVault(vaultIdx + 1);
        }

        if (alarmTimer > 0) {
          alarmTimer -= dt;
          if (alarmTimer <= 0) loadVault(vaultIdx);
        }

        if (clearHold > 0) {
          clearHold += dt;
          if (clearHold >= 0.85) return { cleared: true };
        }
        return null;
      },

      render(ctx, w, h) {
        const v = VAULTS[vaultIdx];
        paintStageBackdrop(ctx, w, h, {
          spotX: w * 0.58,
          spotY: h * 0.36,
          spotColor: alarmTimer > 0 ? 'rgba(120, 24, 42, 0.34)' : 'rgba(38, 48, 76, 0.26)',
        });

        const streetY = Math.floor(h * 0.25);
        const gridW = Math.min(880, w * 0.84);
        const gridX = (w - gridW) * 0.5;
        const x1 = gridX + gridW;
        const cellW = gridW / COLS;
        const cellH = (h - streetY - 40) / MAX_DEPTH;

        // Slanted midnight rain above street pavement
        ctx.beginPath();
        for (let i = 0; i < 28; i++) {
          const rx = gridX + ((seeded(i * 11.3) * gridW + time * 35) % gridW);
          const ry = (seeded(i * 7.9) * streetY + time * 260) % streetY;
          ctx.moveTo(rx, ry);
          ctx.lineTo(rx - 3, Math.min(streetY - 2, ry + 14));
        }
        strokeInk(ctx, INK.faint, 1.0, 0);

        // Neo-Classical Bank Portico Silhouette over Vault Columns (Cols 4..7)
        const bankLeft = gridX + 3.8 * cellW;
        const bankW = 3.5 * cellW;
        const bankTop = Math.max(26, streetY - 96);
        ctx.beginPath();
        ctx.rect(bankLeft, bankTop + 22, bankW, streetY - bankTop - 22);
        ctx.fillStyle = 'rgba(9, 13, 22, 0.9)';
        ctx.fill();
        strokeInk(ctx, INK.slate, 1.4, 0);

        // Pediment Triangle, Entablature Frieze & Fluted Ionic Columns
        ctx.beginPath();
        ctx.moveTo(bankLeft - 12, bankTop + 22);
        ctx.lineTo(bankLeft + bankW * 0.5, bankTop - 2);
        ctx.lineTo(bankLeft + bankW + 12, bankTop + 22);
        ctx.closePath();
        ctx.fillStyle = 'rgba(13, 18, 30, 0.95)';
        ctx.fill();
        strokeInk(ctx, INK.amber, 1.5, 5);

        // Tympanum emblem + arched security windows
        ctx.beginPath();
        ctx.arc(bankLeft + bankW * 0.5, bankTop + 13, 5, 0, Math.PI * 2);
        strokeInk(ctx, INK.amber, 1.2, 3);

        ctx.beginPath();
        for (let colI = 0; colI < 4; colI++) {
          const pcx = bankLeft + 24 + (colI * (bankW - 48)) / 3;
          ctx.moveTo(pcx - 5, bankTop + 24);
          ctx.lineTo(pcx - 5, streetY);
          ctx.moveTo(pcx + 5, bankTop + 24);
          ctx.lineTo(pcx + 5, streetY);
          if (colI < 3) {
            const wcx = pcx + (bankW - 48) / 6;
            const wy = streetY - 22;
            ctx.moveTo(wcx - 9, streetY - 8);
            ctx.lineTo(wcx - 9, wy);
            ctx.arc(wcx, wy, 9, Math.PI, 0);
            ctx.lineTo(wcx + 9, streetY - 8);
            ctx.closePath();
          }
        }
        strokeInk(ctx, INK.slate, 1.2, 0);

        // Warm Noir Streetlamp & Parked 1930s Getaway Coupe on Left Curb
        const lampX = gridX + 1.05 * cellW;
        drawLightPool(ctx, lampX + 14, streetY - 40, 62, '255, 176, 56', 0.24);
        ctx.beginPath();
        ctx.moveTo(lampX, streetY);
        ctx.lineTo(lampX, streetY - 58);
        ctx.quadraticCurveTo(lampX, streetY - 68, lampX + 14, streetY - 64);
        strokeInk(ctx, INK.slate, 1.4, 0);
        ctx.beginPath();
        ctx.arc(lampX + 14, streetY - 60, 3.8, 0, Math.PI * 2);
        ctx.fillStyle = INK.amber;
        ctx.fill();

        const carX = lampX + 46;
        ctx.beginPath();
        ctx.moveTo(carX - 26, streetY - 5);
        ctx.lineTo(carX - 24, streetY - 13);
        ctx.lineTo(carX - 12, streetY - 14);
        ctx.lineTo(carX - 5, streetY - 23);
        ctx.lineTo(carX + 11, streetY - 23);
        ctx.lineTo(carX + 19, streetY - 13);
        ctx.lineTo(carX + 28, streetY - 11);
        ctx.lineTo(carX + 28, streetY - 5);
        ctx.closePath();
        ctx.fillStyle = '#0B101B';
        ctx.fill();
        strokeInk(ctx, INK.chalkSoft, 1.3, 0);
        ctx.beginPath();
        ctx.arc(carX - 15, streetY - 5, 5, 0, Math.PI * 2);
        ctx.arc(carX + 16, streetY - 5, 5, 0, Math.PI * 2);
        strokeInk(ctx, INK.amber, 1.3, 3);

        // Subterranean Bedrock Darkness & Geological Contours
        const subGrad = ctx.createLinearGradient(0, streetY, 0, h);
        subGrad.addColorStop(0, 'rgba(11, 15, 25, 0.85)');
        subGrad.addColorStop(1, 'rgba(4, 6, 10, 0.98)');
        ctx.fillStyle = subGrad;
        ctx.fillRect(gridX, streetY, gridW, cellH * MAX_DEPTH);

        // Crisp Wet Asphalt Curb Double-Line
        ctx.beginPath();
        ctx.moveTo(gridX - 14, streetY);
        ctx.lineTo(x1 + 14, streetY);
        strokeInk(ctx, INK.chalk, 2.0, 4);
        ctx.beginPath();
        ctx.moveTo(gridX - 14, streetY + 4);
        ctx.lineTo(x1 + 14, streetY + 4);
        strokeInk(ctx, INK.slate, 1.1, 0);

        for (let d = 1; d <= MAX_DEPTH; d++) {
          const ly = streetY + d * cellH;
          traceStrataCurve(ctx, gridX, x1, ly, 4.5, d * 5 + vaultIdx * 3);
          strokeInk(ctx, INK.faint, 1.15, 0);
        }

        // Subtle Column Survey Hairlines
        ctx.beginPath();
        for (let c = 0; c <= COLS; c++) {
          const cx = gridX + c * cellW;
          ctx.moveTo(cx, streetY + 4);
          ctx.lineTo(cx, streetY + cellH * MAX_DEPTH);
        }
        strokeInk(ctx, 'rgba(38, 45, 61, 0.42)', 1.0, 0);

        // Carved L-Shaped & S-Bend Subterranean Tunnel Sleeves
        for (const seg of tunnelSegments) {
          const xA = gridX + (seg.c0 + 0.5) * cellW;
          const yA = seg.d0 === 0 ? streetY + 4 : streetY + (seg.d0 - 0.5) * cellH;
          const xB = gridX + (seg.c1 + 0.5) * cellW;
          const yB = streetY + (seg.d1 - 0.5) * cellH;

          ctx.save();
          ctx.strokeStyle = INK.void;
          ctx.lineWidth = 24;
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(xA, yA);
          ctx.lineTo(xB, yB);
          ctx.stroke();

          ctx.strokeStyle = INK.slate;
          ctx.lineWidth = 1.3;
          ctx.stroke();
          ctx.restore();
        }

        // Impenetrable Riveted Steel-Granite Vault Armor Plates
        for (const g of v.granite) {
          const rx = gridX + g.col * cellW + 4;
          const ry = streetY + (g.depth - 1) * cellH + 4;
          const rw = cellW - 8;
          const rh = cellH - 8;
          const isStruck = hitArmorKey === `${g.col},${g.depth}` && sparkFlash > 0;

          drawTechFrame(
            ctx,
            rx,
            ry,
            rw,
            rh,
            isStruck ? INK.amber : INK.slate,
            isStruck ? 'rgba(255, 176, 56, 0.16)' : 'rgba(20, 26, 40, 0.94)',
            isStruck ? 10 : 0
          );

          // Beveled Titanium Vault Cross-Ribs & Corner Rivets
          ctx.beginPath();
          ctx.rect(rx + 6, ry + 6, rw - 12, rh - 12);
          ctx.moveTo(rx + 6, ry + 6);
          ctx.lineTo(rx + rw - 6, ry + rh - 6);
          ctx.moveTo(rx + rw - 6, ry + 6);
          ctx.lineTo(rx + 6, ry + rh - 6);
          strokeInk(ctx, isStruck ? INK.amber : INK.dim, 1.15, 0);
        }

        // Security Laser Tripwires with Wall Diodes
        for (const l of v.lasers) {
          const lx0 = gridX + l.col * cellW + 5;
          const lx1 = gridX + (l.col + 1) * cellW - 5;
          const ly = streetY + (l.depth - 0.5) * cellH;
          const flicker = 0.78 + Math.sin(time * 18) * 0.22;

          drawLightPool(ctx, (lx0 + lx1) * 0.5, ly, cellW * 0.55, '255, 51, 133', 0.2 * flicker);
          ctx.beginPath();
          ctx.moveTo(lx0, ly);
          ctx.lineTo(lx1, ly);
          strokeInk(ctx, INK.magenta, 2.2, 12);

          // Emitter nodes
          ctx.beginPath();
          ctx.rect(lx0 - 2, ly - 4, 5, 8);
          ctx.rect(lx1 - 3, ly - 4, 5, 8);
          ctx.fillStyle = INK.magenta;
          ctx.fill();
        }

        // Illuminated Vault Crown Diamonds on Pedestals
        v.diamonds.forEach((dm, idx) => {
          if (stolen.has(idx)) return;
          const dx = gridX + (dm.col + 0.5) * cellW;
          const dy = streetY + (dm.depth - 0.5) * cellH;
          const bob = Math.sin(time * 3.8 + idx) * 2.2;
          const r = Math.min(18, cellH * 0.28);

          drawLightPool(ctx, dx, dy, r * 2.8, '36, 230, 248', 0.26);

          // Velvet security plinth
          ctx.beginPath();
          ctx.moveTo(dx - r * 0.9, dy + r + 6);
          ctx.lineTo(dx + r * 0.9, dy + r + 6);
          strokeInk(ctx, INK.amber, 1.6, 4);

          // Cut Brilliant Diamond Gem
          const gy = dy + bob;
          ctx.beginPath();
          ctx.moveTo(dx - r * 0.65, gy - r * 0.55);
          ctx.lineTo(dx + r * 0.65, gy - r * 0.55);
          ctx.lineTo(dx + r, gy - r * 0.1);
          ctx.lineTo(dx, gy + r * 0.95);
          ctx.lineTo(dx - r, gy - r * 0.1);
          ctx.closePath();
          fillLuminousShape(ctx, {
            cx: dx,
            cy: gy,
            radius: r * 1.2,
            strokeColor: INK.cyan,
            innerRgb: '36, 230, 248',
            coreAlpha: 0.36,
            edgeAlpha: 0.08,
            lineWidth: 1.8,
            glow: 12,
          });

          // Inner crown facets
          ctx.beginPath();
          ctx.moveTo(dx - r, gy - r * 0.1);
          ctx.lineTo(dx + r, gy - r * 0.1);
          ctx.moveTo(dx - r * 0.65, gy - r * 0.55);
          ctx.lineTo(dx - r * 0.32, gy - r * 0.1);
          ctx.lineTo(dx, gy + r * 0.95);
          ctx.lineTo(dx + r * 0.32, gy - r * 0.1);
          ctx.lineTo(dx + r * 0.65, gy - r * 0.55);
          strokeInk(ctx, INK.chalkSoft, 1.0, 0);
        });

        // Articulated Brass & Cyan Rotary Tunnel-Borer Capsule
        const bx = gridX + (colSpring.value + 0.5) * cellW;
        const by =
          depthSpring.value < 0.05
            ? streetY - 16
            : streetY + (depthSpring.value - 0.5) * cellH;

        drawLightPool(
          ctx,
          bx,
          by,
          38,
          sparkFlash > 0 ? '255, 176, 56' : '245, 196, 81',
          0.24
        );

        ctx.save();
        ctx.translate(bx, by);
        ctx.rotate(headingSpring.value);

        // Capsule chassis (pointing along +X in local space; +PI/2 points down, 0 points right!)
        const moleColor = sparkFlash > 0 || alarmTimer > 0 ? INK.crimson : INK.amber;
        ctx.beginPath();
        ctx.roundRect(-16, -10, 22, 20, 6);
        ctx.fillStyle = 'rgba(20, 16, 10, 0.94)';
        ctx.fill();
        strokeInk(ctx, moleColor, 1.8, 8);

        // Conical spinning rotary cutter nose
        ctx.beginPath();
        ctx.moveTo(6, -9);
        ctx.lineTo(19, 0);
        ctx.lineTo(6, 9);
        ctx.closePath();
        ctx.fillStyle = INK.cyanWash;
        ctx.fill();
        strokeInk(ctx, INK.cyan, 1.8, 10);

        // Auger spiral threads on nose
        const spin = (time * 9) % 1;
        ctx.beginPath();
        ctx.moveTo(9 + spin * 4, -5);
        ctx.lineTo(13 + spin * 3, 5);
        strokeInk(ctx, INK.chalk, 1.2, 0);

        // Rear umbilical lug
        ctx.beginPath();
        ctx.arc(-8, 0, 3.5, 0, Math.PI * 2);
        ctx.fillStyle = INK.cyan;
        ctx.fill();
        ctx.restore();

        // Armor Clang Sparks & Pickup Shockwaves
        ctx.beginPath();
        for (const sp of clangSparks) {
          const sx = gridX + (sp.col + 0.5) * cellW + sp.ox;
          const sy = streetY + (sp.depth - 0.5) * cellH + sp.oy;
          ctx.moveTo(sx, sy);
          ctx.lineTo(sx - sp.vx * 0.035, sy - sp.vy * 0.035);
        }
        strokeInk(ctx, INK.amber, 1.6, 8);

        for (const sr of shockRings) {
          const rx = gridX + (sr.col + 0.5) * cellW;
          const ry = streetY + (sr.depth - 0.5) * cellH;
          ctx.save();
          ctx.globalAlpha = Math.max(0, sr.alpha);
          ctx.beginPath();
          ctx.arc(rx, ry, sr.r, 0, Math.PI * 2);
          strokeInk(ctx, sr.color, 1.8, 10);
          ctx.restore();
        }

        drawStageDiamonds(ctx, x1, 32, VAULTS.length, vaultIdx, INK.amber);

        let captionText =
          vaultIdx === 0
            ? 'Jump keys to move along the street. Step left onto a neighboring key to bore down.'
            : vaultIdx === 1
            ? 'Stay clear of the red security lasers and reach the vault diamond.'
            : 'Guide the borer around the deeper armor plates and lasers to reach the diamond.';
        let captionAccent = INK.amber;
        if (alarmTimer > 0) {
          captionText = 'Laser tripwire triggered. Resetting the rig.';
          captionAccent = INK.crimson;
        } else if (advanceTimer > 0) {
          captionText = 'Diamond recovered. Moving to the next bank vault.';
          captionAccent = INK.cyan;
        } else if (clearHold > 0) {
          captionText = 'All three vault diamonds recovered.';
          captionAccent = INK.cyan;
        } else if (sparkFlash > 0 && vaultIdx === 0) {
          captionText = 'Solid vault armor blocks the drill from above.';
          captionAccent = INK.amber;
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
        if (last !== null && last !== undefined) {
          highlights.push({ note: last, color: INK.amber, dot: false });
          if (last > 48) {
            highlights.push({ note: last - 1, color: INK.cyan, dot: false });
            arrows[last - 1] = '↓';
          }
          if (last < 72) {
            highlights.push({ note: last + 1, color: INK.emerald, dot: false });
            arrows[last + 1] = '→';
          }
        }
        return { range: [48, 72], highlights, arrows, leftNote: '← DOWN  → RIGHT' };
      },

      destroy() {},
    };
  },
};
