// worlds/ch04_015_obsidianRink.js — #015 OBSIDIAN RINK (Chapter 04 • Familiar Classic + Twist)
// Nocturne Instrument Cinema v2: Nordic Aurora Basalt Ice-Sanctum.
// Palette: Boreal Viridian (#3CE8B5) • Glacial Quartz (#D4F2FF) • Aurora Violet (#8F6BFF).
// Familiar Classic + MIDI Twist: Isometric Ice-Path × Sokoban!
//   - Use the 4-way Isometric Diamond (Black C#/D# = ↖/↗, White C/D = ↙/↘) to step your crampon-shod
//     Keeper 1 tile at a time across volcanic black ice.
//   - Stepping into a Glacial Quartz Rune-Obelisk SHOVES it continuously across the frictionless ice
//     until it banks off a hexagonal basalt column, rink wall, or ANOTHER parked rune-obelisk backstop!

import {
  INK,
  SmoothSpring,
  paintStageBackdrop,
  drawLightPool,
  fillLuminousShape,
  strokeInk,
  drawStageDiamonds,
  drawStageCaption,
} from '../engine/lineArt.js';

const VIRIDIAN = '#3CE8B5';
const QUARTZ = '#D4F2FF';
const VIOLET = '#8F6BFF';

const GRID_N = 5;

const DIR_DELTA = {
  UL: [-1, 0],
  UR: [0, -1],
  DL: [0, 1],
  DR: [1, 0],
};

const SANCTUMS = [
  {
    // Sanctum 1 (Wall-Bank Delivery):
    // 1) UL shoves Block (2,2)->(1,2) against Pillar (0,2).
    // 2) Walk around to (1,1), shove DL -> (1,2)->(1,4) onto Altar!
    keeper: [3, 2],
    pillars: [[0, 2]],
    blocks: [[2, 2]],
    altars: [[1, 4]],
  },
  {
    // Sanctum 2 (Floating Center Altar Backstop!):
    // Altar (2,2) has zero adjacent walls!
    // 1) Keeper at (1,4) presses UR -> Block A (1,3) slides to (1,2) against Pillar (1,1).
    // 2) Walk to (4,2), press UL -> Block B (3,2) slams into Block A at (1,2) and stops dead on (2,2)!
    keeper: [1, 4],
    pillars: [[1, 1]],
    blocks: [
      [1, 3],
      [3, 2],
    ],
    altars: [[2, 2]],
  },
  {
    // Sanctum 3 (Dual-Altar Cross-Backstop!):
    // 1) Keeper at (2,4) presses UR -> Block A (2,3) slides to (2,1) [Altar 1!] against Pillar (2,0).
    // 2) Walk to (4,3), press UL -> Block B (3,3) slides to (2,3) against Pillar (1,3).
    // 3) Walk to (2,4), press UR -> Block B (2,3) slides to (2,2) [Altar 2!] against Block A (2,1)!
    keeper: [2, 4],
    pillars: [
      [2, 0],
      [1, 3],
    ],
    blocks: [
      [2, 3],
      [3, 3],
    ],
    altars: [
      [2, 1],
      [2, 2],
    ],
  },
];

export const obsidianRinkWorld = {
  id: '015_obsidian_rink',
  number: 15,
  chapter: 4,
  slotInChapter: 3,
  title: 'OBSIDIAN RINK',
  subtitle: 'Boreal Basalt Ice Sanctum',
  normalizationMode: 'LOCAL_RELATIVE',
  pacing: 'untimed',

  create() {
    let foley = null;
    let roomIdx = 0;
    let ku = 0;
    let kv = 0;
    const kuSpring = new SmoothSpring(0, 240, 24);
    const kvSpring = new SmoothSpring(0, 240, 24);

    let blocks = []; // [{ u, v, uSp, vSp }]
    let scoreTrails = []; // [{ u0, v0, u1, v1, alpha }]
    let lockRings = [];
    let advanceTimer = 0;
    let clearHold = 0;
    let time = 0;

    function loadSanctum(idx) {
      roomIdx = idx;
      const s = SANCTUMS[idx];
      [ku, kv] = s.keeper;
      kuSpring.snap(ku);
      kvSpring.snap(kv);
      blocks = s.blocks.map(([u, v]) => ({
        u,
        v,
        uSp: new SmoothSpring(u, 230, 22),
        vSp: new SmoothSpring(v, 230, 22),
      }));
      scoreTrails = [];
      lockRings = [];
      advanceTimer = 0;
    }

    function inBounds(u, v) {
      return u >= 0 && u < GRID_N && v >= 0 && v < GRID_N;
    }

    function isPillar(s, u, v) {
      return s.pillars.some(([pu, pv]) => pu === u && pv === v);
    }

    function blockAt(u, v, ignoreIdx = -1) {
      return blocks.findIndex((b, i) => i !== ignoreIdx && b.u === u && b.v === v);
    }

    function allAltarsSealed(s) {
      return s.altars.every(([au, av]) => blocks.some((b) => b.u === au && b.v === av));
    }

    return {
      init(env) {
        foley = env.foley;
        clearHold = 0;
        time = 0;
        loadSanctum(0);
      },

      resetRoom() {
        foley.playResetSoft();
        loadSanctum(roomIdx);
      },

      onInput(evt) {
        if (evt.type !== 'noteOn' || advanceTimer > 0 || clearHold > 0) return;
        const dir = evt.diamondDir;
        if (!dir) return;

        const s = SANCTUMS[roomIdx];
        const [du, dv] = DIR_DELTA[dir];
        const nu = ku + du;
        const nv = kv + dv;

        if (!inBounds(nu, nv) || isPillar(s, nu, nv)) {
          foley.playResetSoft();
          return;
        }

        const hitBlockIdx = blockAt(nu, nv);
        if (hitBlockIdx >= 0) {
          // Shove Glacial Quartz Rune-Obelisk across frictionless ice!
          const b = blocks[hitBlockIdx];
          let su = b.u;
          let sv = b.v;
          while (true) {
            const tu = su + du;
            const tv = sv + dv;
            if (!inBounds(tu, tv) || isPillar(s, tu, tv) || blockAt(tu, tv, hitBlockIdx) >= 0) {
              break;
            }
            su = tu;
            sv = tv;
          }

          if (su === b.u && sv === b.v) {
            // Obelisk is already flush against an obstacle
            foley.playGraniteClang();
            return;
          }

          scoreTrails.push({ u0: b.u, v0: b.v, u1: su, v1: sv, alpha: 0.85 });
          b.u = su;
          b.v = sv;
          b.uSp.target = su;
          b.vSp.target = sv;
          foley.playIceCrack(1);

          const landedOnAltar = s.altars.some(([au, av]) => au === su && av === sv);
          if (landedOnAltar) {
            lockRings.push({ u: su, v: sv, r: 10, alpha: 1, color: VIRIDIAN });
            foley.playFossilPickup();
          }

          if (allAltarsSealed(s)) {
            if (roomIdx + 1 < SANCTUMS.length) {
              advanceTimer = 0.48;
            } else {
              clearHold = 0.01;
              foley.playWorldStinger('blueprint');
            }
          }
          return;
        }

        // Crampon step onto open volcanic ice
        ku = nu;
        kv = nv;
        kuSpring.target = ku;
        kvSpring.target = kv;
        foley.playIbexHoof((ku + kv) % 5);
      },

      update(dt) {
        time += dt;
        kuSpring.update(dt);
        kvSpring.update(dt);
        for (const b of blocks) {
          b.uSp.update(dt);
          b.vSp.update(dt);
        }

        for (let i = scoreTrails.length - 1; i >= 0; i--) {
          scoreTrails[i].alpha -= dt * 0.45;
          if (scoreTrails[i].alpha <= 0) scoreTrails.splice(i, 1);
        }

        for (let i = lockRings.length - 1; i >= 0; i--) {
          lockRings[i].r += dt * 120;
          lockRings[i].alpha -= dt * 1.8;
          if (lockRings[i].alpha <= 0) lockRings.splice(i, 1);
        }

        if (advanceTimer > 0) {
          advanceTimer -= dt;
          if (advanceTimer <= 0) loadSanctum(roomIdx + 1);
          return null;
        }

        if (clearHold > 0) {
          clearHold += dt;
          if (clearHold >= 1.4) return { cleared: true };
        }
        return null;
      },

      render(ctx, w, h) {
        const s = SANCTUMS[roomIdx];
        paintStageBackdrop(ctx, w, h, {
          spotX: w * 0.5,
          spotY: h * 0.24,
          spotColor: 'rgba(34, 155, 130, 0.26)',
        });
        drawLightPool(ctx, w * 0.62, h * 0.72, Math.min(w, h) * 0.45, '143, 107, 255', 0.14);

        // Sweeping Boreal Aurora Curtains in Upper Fissure (Smooth Bezier Ribbons — ZERO dots!)
        for (let band = 0; band < 3; band++) {
          const baseY = 58 + band * 22;
          const sway = Math.sin(time * 1.1 + band * 1.4) * 18;
          ctx.beginPath();
          ctx.moveTo(w * 0.14, baseY + 12);
          ctx.bezierCurveTo(
            w * 0.34,
            baseY - 24 + sway,
            w * 0.66,
            baseY + 26 - sway,
            w * 0.86,
            baseY - 8
          );
          strokeInk(
            ctx,
            band === 1 ? 'rgba(143, 107, 255, 0.34)' : 'rgba(60, 232, 181, 0.32)',
            2.2,
            10
          );
        }

        const tw = Math.min(68, w * 0.062);
        const th = tw * 0.54;
        const ox = w * 0.5;
        const oy = h * 0.27;
        const rimDepth = 22;

        const proj = (u, v) => ({
          x: ox + (u - v) * tw,
          y: oy + (u + v) * th,
        });

        // Stepped Columnar Basalt Cliff Frame Surrounding the 5x5 Volcanic Ice Sheet
        const topCorner = proj(-0.5, -0.5);
        const rightCorner = proj(GRID_N - 0.5, -0.5);
        const botCorner = proj(GRID_N - 0.5, GRID_N - 0.5);
        const leftCorner = proj(-0.5, GRID_N - 0.5);

        // Front-Left & Front-Right Volcanic Ice Slab Depth Skirt
        ctx.beginPath();
        ctx.moveTo(leftCorner.x, leftCorner.y);
        ctx.lineTo(botCorner.x, botCorner.y);
        ctx.lineTo(botCorner.x, botCorner.y + rimDepth);
        ctx.lineTo(leftCorner.x, leftCorner.y + rimDepth);
        ctx.closePath();
        ctx.fillStyle = '#09121C';
        ctx.fill();
        strokeInk(ctx, 'rgba(60, 232, 181, 0.35)', 1.3, 0);

        ctx.beginPath();
        ctx.moveTo(rightCorner.x, rightCorner.y);
        ctx.lineTo(botCorner.x, botCorner.y);
        ctx.lineTo(botCorner.x, botCorner.y + rimDepth);
        ctx.lineTo(rightCorner.x, rightCorner.y + rimDepth);
        ctx.closePath();
        ctx.fillStyle = '#060C14';
        ctx.fill();
        strokeInk(ctx, 'rgba(143, 107, 255, 0.32)', 1.3, 0);

        // Polished Black Volcanic Ice Floor Surface
        ctx.beginPath();
        ctx.moveTo(topCorner.x, topCorner.y);
        ctx.lineTo(rightCorner.x, rightCorner.y);
        ctx.lineTo(botCorner.x, botCorner.y);
        ctx.lineTo(leftCorner.x, leftCorner.y);
        ctx.closePath();
        const iceGrad = ctx.createLinearGradient(topCorner.x, topCorner.y, botCorner.x, botCorner.y);
        iceGrad.addColorStop(0, 'rgba(14, 28, 38, 0.92)');
        iceGrad.addColorStop(1, 'rgba(8, 13, 24, 0.96)');
        ctx.fillStyle = iceGrad;
        ctx.fill();
        strokeInk(ctx, QUARTZ, 1.8, 6);

        // Inverted Sub-Surface Mirror Reflections of Glacial Quartz Obelisks!
        ctx.save();
        ctx.globalAlpha = 0.16;
        for (const b of blocks) {
          const bp = proj(b.uSp.value, b.vSp.value);
          ctx.beginPath();
          ctx.moveTo(bp.x - tw * 0.5, bp.y);
          ctx.lineTo(bp.x, bp.y + th * 0.5 + 34);
          ctx.lineTo(bp.x + tw * 0.5, bp.y);
          ctx.closePath();
          ctx.fillStyle = QUARTZ;
          ctx.fill();
        }
        ctx.restore();

        // Isometric Ice Grid Hairlines
        ctx.beginPath();
        for (let i = 0; i <= GRID_N; i++) {
          const a0 = proj(i - 0.5, -0.5);
          const a1 = proj(i - 0.5, GRID_N - 0.5);
          ctx.moveTo(a0.x, a0.y);
          ctx.lineTo(a1.x, a1.y);

          const b0 = proj(-0.5, i - 0.5);
          const b1 = proj(GRID_N - 0.5, i - 0.5);
          ctx.moveTo(b0.x, b0.y);
          ctx.lineTo(b1.x, b1.y);
        }
        strokeInk(ctx, 'rgba(212, 242, 255, 0.13)', 1.0, 0);

        // Skate / Slide Score Arcs Left Behind by Shoved Obelisks
        for (const tr of scoreTrails) {
          const p0 = proj(tr.u0, tr.v0);
          const p1 = proj(tr.u1, tr.v1);
          ctx.save();
          ctx.globalAlpha = Math.max(0, tr.alpha);
          ctx.beginPath();
          ctx.moveTo(p0.x - 4, p0.y);
          ctx.lineTo(p1.x - 4, p1.y);
          ctx.moveTo(p0.x + 4, p0.y);
          ctx.lineTo(p1.x + 4, p1.y);
          strokeInk(ctx, QUARTZ, 1.3, 4);
          ctx.restore();
        }

        // Recessed Viridian Floor Seal Altars
        for (const [au, av] of s.altars) {
          const ap = proj(au, av);
          const sealed = blocks.some((b) => b.u === au && b.v === av);
          drawLightPool(ctx, ap.x, ap.y, tw * 0.85, '60, 232, 181', sealed ? 0.32 : 0.18);

          ctx.beginPath();
          ctx.moveTo(ap.x, ap.y - th * 0.68);
          ctx.lineTo(ap.x + tw * 0.68, ap.y);
          ctx.lineTo(ap.x, ap.y + th * 0.68);
          ctx.lineTo(ap.x - tw * 0.68, ap.y);
          ctx.closePath();
          ctx.fillStyle = sealed ? 'rgba(60, 232, 181, 0.28)' : 'rgba(60, 232, 181, 0.10)';
          ctx.fill();
          strokeInk(ctx, VIRIDIAN, sealed ? 2.1 : 1.6, sealed ? 10 : 5);

          // Inner Nordic rune ring
          ctx.beginPath();
          ctx.ellipse(ap.x, ap.y, tw * 0.28, th * 0.28, 0, 0, Math.PI * 2);
          strokeInk(ctx, VIRIDIAN, 1.3, 0);
        }

        // Dashed ice-slide landing preview when Keeper stands beside a quartz block
        if (advanceTimer <= 0 && clearHold <= 0) {
          for (const [, [du, dv]] of Object.entries(DIR_DELTA)) {
            const bi = blockAt(ku + du, kv + dv);
            if (bi < 0) continue;
            let su = blocks[bi].u;
            let sv = blocks[bi].v;
            while (true) {
              const tu = su + du;
              const tv = sv + dv;
              if (!inBounds(tu, tv) || isPillar(s, tu, tv) || blockAt(tu, tv, bi) >= 0) break;
              su = tu;
              sv = tv;
            }
            if (su !== blocks[bi].u || sv !== blocks[bi].v) {
              const p0 = proj(blocks[bi].u, blocks[bi].v);
              const p1 = proj(su, sv);
              ctx.save();
              ctx.setLineDash([4, 4]);
              ctx.beginPath();
              ctx.moveTo(p0.x, p0.y);
              ctx.lineTo(p1.x, p1.y);
              strokeInk(ctx, 'rgba(60, 232, 181, 0.52)', 1.5, 0);
              ctx.setLineDash([]);
              ctx.beginPath();
              ctx.arc(p1.x, p1.y, 4.5, 0, Math.PI * 2);
              strokeInk(ctx, VIRIDIAN, 1.4, 4);
              ctx.restore();
            }
          }
        }

        // Sort 3D Entities (Hexagonal Basalt Pillars, Quartz Obelisks, Keeper) Back-to-Front!
        const entities = [];
        for (const [pu, pv] of s.pillars) {
          entities.push({ kind: 'pillar', u: pu, v: pv, depthKey: pu + pv });
        }
        blocks.forEach((b) => {
          const docked = s.altars.some(([au, av]) => au === b.u && av === b.v);
          entities.push({
            kind: 'obelisk',
            u: b.uSp.value,
            v: b.vSp.value,
            docked,
            depthKey: b.uSp.value + b.vSp.value,
          });
        });
        entities.push({
          kind: 'keeper',
          u: kuSpring.value,
          v: kvSpring.value,
          depthKey: kuSpring.value + kvSpring.value + 0.01,
        });

        entities.sort((a, b) => a.depthKey - b.depthKey);

        for (const ent of entities) {
          const pt = proj(ent.u, ent.v);
          if (ent.kind === 'pillar') {
            drawBasaltHexColumn(ctx, pt.x, pt.y, tw * 0.62, th * 0.62, 34);
          } else if (ent.kind === 'obelisk') {
            drawQuartzObelisk(ctx, pt.x, pt.y, tw * 0.66, th * 0.66, 38, ent.docked, time);
          } else {
            drawCramponKeeper(ctx, pt.x, pt.y, time);
          }
        }

        // Altar Lock Harmonic Ripples
        for (const lr of lockRings) {
          const pt = proj(lr.u, lr.v);
          ctx.save();
          ctx.globalAlpha = Math.max(0, lr.alpha);
          ctx.beginPath();
          ctx.ellipse(pt.x, pt.y, lr.r, lr.r * 0.54, 0, 0, Math.PI * 2);
          strokeInk(ctx, lr.color, 2.0, 10);
          ctx.restore();
        }

        drawStageDiamonds(ctx, w - 44, 36, SANCTUMS.length, roomIdx, VIRIDIAN);

        let captionText =
          roomIdx === 0
            ? 'Use the arrowed black and white keys to shove the block onto the green seal.'
            : roomIdx === 1
            ? 'Blocks slide until they hit a pillar, edge, or another block. Set a backstop for the center seal.'
            : 'Slide both blocks onto the green seals using pillars or the other block to stop them.';
        let captionAccent = VIRIDIAN;
        if (advanceTimer > 0) {
          captionText = 'Sanctum sealed. Moving across the ice.';
        } else if (clearHold > 0) {
          captionText = 'All three ice sanctums sealed.';
        }

        drawStageCaption(ctx, w, h, captionText, {
          color: INK.chalkSoft,
          accent: captionAccent,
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
        return { range: [48, 72], arrows, leftNote: 'BLACK: UP  WHITE: DN' };
      },

      destroy() {},
    };
  },
};

function drawBasaltHexColumn(ctx, x, y, rw, rh, height) {
  // Fingal's Cave hexagonal dark basalt bumper column
  ctx.beginPath();
  ctx.moveTo(x - rw, y - height);
  ctx.lineTo(x, y - rh - height);
  ctx.lineTo(x + rw, y - height);
  ctx.lineTo(x + rw, y);
  ctx.lineTo(x, y + rh);
  ctx.lineTo(x - rw, y);
  ctx.closePath();
  ctx.fillStyle = '#0B101A';
  ctx.fill();
  strokeInk(ctx, VIOLET, 1.5, 4);

  // Top face & vertical fluting
  ctx.beginPath();
  ctx.moveTo(x, y - rh - height);
  ctx.lineTo(x + rw, y - height);
  ctx.lineTo(x, y + rh - height);
  ctx.lineTo(x - rw, y - height);
  ctx.closePath();
  ctx.moveTo(x, y + rh - height);
  ctx.lineTo(x, y + rh);
  strokeInk(ctx, INK.slate, 1.2, 0);
}

function drawQuartzObelisk(ctx, x, y, rw, rh, height, docked, time) {
  const strokeCol = docked ? VIRIDIAN : QUARTZ;
  const rgb = docked ? '60, 232, 181' : '212, 242, 255';
  drawLightPool(ctx, x, y - height * 0.4, rw * 1.4, rgb, docked ? 0.3 : 0.18);

  // Chamfered Crystal Obelisk Silhouette
  ctx.beginPath();
  ctx.moveTo(x, y - rh * 0.7 - height);
  ctx.lineTo(x + rw * 0.85, y - height * 0.75);
  ctx.lineTo(x + rw, y);
  ctx.lineTo(x, y + rh);
  ctx.lineTo(x - rw, y);
  ctx.lineTo(x - rw * 0.85, y - height * 0.75);
  ctx.closePath();
  fillLuminousShape(ctx, {
    cx: x,
    cy: y - height * 0.4,
    radius: rw * 1.3,
    strokeColor: strokeCol,
    innerRgb: rgb,
    coreAlpha: docked ? 0.4 : 0.28,
    edgeAlpha: 0.08,
    lineWidth: 1.8,
    glow: docked ? 12 : 7,
  });

  // Incised Nordic Bind-Rune on Front Crystal Ridge
  const pulse = Math.sin(time * 4) * 1.5;
  ctx.beginPath();
  ctx.moveTo(x, y - height * 0.72);
  ctx.lineTo(x, y + rh * 0.4);
  ctx.moveTo(x - 7, y - height * 0.48 + pulse * 0.3);
  ctx.lineTo(x, y - height * 0.32);
  ctx.lineTo(x + 7, y - height * 0.48 + pulse * 0.3);
  strokeInk(ctx, docked ? VIRIDIAN : INK.chalk, 1.4, docked ? 8 : 0);
}

function drawCramponKeeper(ctx, x, y, time) {
  drawLightPool(ctx, x, y - 14, 26, '60, 232, 181', 0.22);

  // Parka cloak silhouette
  ctx.beginPath();
  ctx.moveTo(x, y - 30);
  ctx.lineTo(x + 10, y - 3);
  ctx.lineTo(x - 10, y - 3);
  ctx.closePath();
  ctx.fillStyle = '#0A131E';
  ctx.fill();
  strokeInk(ctx, INK.chalk, 1.8, 5);

  // Hood & glowing viridian ice-pick staff
  ctx.beginPath();
  ctx.arc(x, y - 35, 5, 0, Math.PI * 2);
  ctx.fillStyle = '#0A131E';
  ctx.fill();
  strokeInk(ctx, VIRIDIAN, 1.6, 6);

  const sway = Math.sin(time * 3.2) * 1.5;
  ctx.beginPath();
  ctx.moveTo(x + 6, y - 20);
  ctx.lineTo(x + 14 + sway, y - 2);
  strokeInk(ctx, QUARTZ, 1.4, 4);
}
