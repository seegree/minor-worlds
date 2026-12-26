// worlds/ch02_007_indigoDipWorks.js — #007 INDIGO DIP-WORKS (Chapter 02 • Quirky Artisan Logic)
// Nocturne Instrument Cinema v2: Kyoto Midnight Silk Dye-House (Kon'ya).
// Palette: Ai-Zome Indigo (#2E6BE6) • Raw Habutai Silk (#F2ECE1) • Hinoki Cypress (#C8925A).
// Mechanic (Ch. 02 Surface X + Neighbor Steps Left/Right for Depth):
//   - Jump keys (|Δ| >= 3) to slide the hanging 5-band raw silk banner over ceramic vats (X).
//   - Step neighbor keys LEFT (-1/-2) 1..5 times to submerge ONLY the bottom 1..5 bands into the vat!
//   - Step neighbor keys RIGHT (+1/+2) (or jump to next vat) to hoist out, layering opaque dyes,
//     bleach strips, translucent amber glazes (Indigo + Amber = Celadon Jade!), and hot-wax resist!

import {
  INK,
  SmoothSpring,
  paintStageBackdrop,
  drawLightPool,
  strokeInk,
  drawTechFrame,
  drawStageDiamonds,
  drawStageCaption,
} from '../engine/lineArt.js';

const COLORS = {
  WHITE: { hex: '#F2ECE1', label: 'Silk', rgb: '242, 236, 225' },
  INDIGO: { hex: '#2E6BE6', label: 'Indigo', rgb: '46, 107, 230' },
  VERMILION: { hex: '#EB4B5A', label: 'Crimson', rgb: '235, 75, 90' },
  AMBER: { hex: '#E8A838', label: 'Amber', rgb: '232, 168, 56' },
  JADE: { hex: '#34D89E', label: 'Jade', rgb: '52, 216, 158' },
};

const BAND_COUNT = 5; // index 0 = bottom hem (submerges first!), index 4 = top bamboo rod

const ORDERS = [
  {
    // Room 1 (Deepest Stripe First — Factory Balls Classic!):
    // Dip 4 in Indigo (bands 0..3 = Indigo) -> Dip 2 in Vermilion (bands 0..1 = Vermilion, 2..3 = Indigo, 4 = White)!
    vats: [
      { id: 'INDIGO', label: 'Indigo', swatch: COLORS.INDIGO.hex, rgb: '46, 107, 230' },
      { id: 'VERMILION', label: 'Crimson', swatch: COLORS.VERMILION.hex, rgb: '235, 75, 90' },
      { id: 'RINSE', label: 'Pure rinse', swatch: '#9BA8C0', rgb: '155, 168, 192' },
    ],
    target: ['VERMILION', 'VERMILION', 'INDIGO', 'INDIGO', 'WHITE'],
  },
  {
    // Room 2 (Bleach Strip + Translucent Amber Glaze Mixing Indigo + Amber = Jade!):
    // Dip 4 Indigo -> Dip 2 Bleach -> Dip 3 Amber Glaze (0..1 White->Amber, 2 Indigo->Jade, 3 stays Indigo) -> Dip 1 Vermilion!
    vats: [
      { id: 'INDIGO', label: 'Indigo', swatch: COLORS.INDIGO.hex, rgb: '46, 107, 230' },
      { id: 'BLEACH', label: 'Ash bleach', swatch: COLORS.WHITE.hex, rgb: '242, 236, 225' },
      { id: 'GLAZE_AMBER', label: 'Saffron glaze', swatch: COLORS.AMBER.hex, rgb: '232, 168, 56' },
      { id: 'VERMILION', label: 'Crimson', swatch: COLORS.VERMILION.hex, rgb: '235, 75, 90' },
    ],
    target: ['VERMILION', 'AMBER', 'JADE', 'INDIGO', 'WHITE'],
  },
  {
    // Room 3 (Hot-Wax Shibori Resist!):
    // Dip 1 Wax (seals band 0 as White!) -> Dip 3 Indigo (1..2 become Indigo) -> Dip 2 Wax (seals band 1 as Indigo!)
    // -> Dip 5 Saffron Glaze (band 2 Indigo->Jade, bands 3..4 White->Amber, while 0..1 resist!) -> Dip 2 Boiling Dewax!
    vats: [
      { id: 'WAX', label: 'Hot wax', swatch: '#D8C39E', rgb: '216, 195, 158' },
      { id: 'INDIGO', label: 'Indigo', swatch: COLORS.INDIGO.hex, rgb: '46, 107, 230' },
      { id: 'GLAZE_AMBER', label: 'Saffron glaze', swatch: COLORS.AMBER.hex, rgb: '232, 168, 56' },
      { id: 'DEWAX', label: 'Hot dewax', swatch: '#70F2FF', rgb: '112, 242, 255' },
      { id: 'RINSE', label: 'Pure rinse', swatch: '#9BA8C0', rgb: '155, 168, 192' },
    ],
    target: ['WHITE', 'INDIGO', 'JADE', 'AMBER', 'AMBER'],
  },
];

export const indigoDipWorksWorld = {
  id: '007_indigo_dip_works',
  number: 7,
  chapter: 2,
  slotInChapter: 3,
  title: 'INDIGO DIP-WORKS',
  subtitle: 'Kyoto Midnight Silk Vats',
  normalizationMode: 'PROPORTIONAL_SPAN',
  pacing: 'untimed',

  create() {
    let foley = null;
    let orderIdx = 0;
    let vatIdx = 0;
    let dipDepth = 0; // 0 = hoisted in air, 1..5 = bottom 1..5 bands submerged!
    const vatXSpring = new SmoothSpring(0, 200, 22);
    const dipSpring = new SmoothSpring(0, 190, 20);
    const swaySpring = new SmoothSpring(0, 95, 12);

    let anchorNote = null;
    let bands = []; // length 5: 'WHITE' | 'INDIGO' | 'VERMILION' | 'AMBER' | 'JADE'
    let waxed = []; // length 5: boolean
    let vatRipples = [];
    let advanceTimer = 0;
    let clearHold = 0;
    let time = 0;

    function loadOrder(idx) {
      orderIdx = idx;
      vatIdx = 0;
      dipDepth = 0;
      vatXSpring.snap(0);
      dipSpring.snap(0);
      swaySpring.snap(0);
      anchorNote = null;
      bands = Array(BAND_COUNT).fill('WHITE');
      waxed = Array(BAND_COUNT).fill(false);
      vatRipples = [];
      advanceTimer = 0;
    }

    function applyVatToBottomBands(vatId, count) {
      for (let b = 0; b < count; b++) {
        if (vatId === 'RINSE') {
          bands[b] = 'WHITE';
          waxed[b] = false;
        } else if (vatId === 'WAX') {
          waxed[b] = true;
        } else if (vatId === 'DEWAX') {
          waxed[b] = false;
        } else if (!waxed[b]) {
          if (vatId === 'INDIGO') {
            bands[b] = 'INDIGO';
          } else if (vatId === 'VERMILION') {
            bands[b] = 'VERMILION';
          } else if (vatId === 'BLEACH') {
            bands[b] = 'WHITE';
          } else if (vatId === 'GLAZE_AMBER') {
            if (bands[b] === 'INDIGO') bands[b] = 'JADE';
            else if (bands[b] === 'WHITE') bands[b] = 'AMBER';
          }
        }
      }
    }

    function isOrderMatched(ord) {
      for (let b = 0; b < BAND_COUNT; b++) {
        if (bands[b] !== ord.target[b] || waxed[b]) return false;
      }
      return true;
    }

    function checkSolved() {
      const ord = ORDERS[orderIdx];
      // Match counts once silk is clean, dewaxed, and hoisted (or right upon final dip/dewax!)
      if (isOrderMatched(ord)) {
        foley.playFossilPickup();
        if (orderIdx + 1 < ORDERS.length) {
          advanceTimer = 0.48;
        } else {
          clearHold = 0.01;
          foley.playWorldStinger('tabletop');
        }
      }
    }

    return {
      init(env) {
        foley = env.foley;
        clearHold = 0;
        time = 0;
        loadOrder(0);
      },

      resetRoom() {
        foley.playResetSoft();
        loadOrder(orderIdx);
      },

      onInput(evt, frame) {
        if (evt.type !== 'noteOn' || advanceTimer > 0 || clearHold > 0) return;
        const ord = ORDERS[orderIdx];
        const delta = anchorNote !== null ? evt.note - anchorNote : 99;

        // Neighbor step LEFT (-1/-2, or repeat leftmost minNote): lower silk banner +1 band deeper (1..5)!
        const leftmostRepeat = anchorNote !== null && evt.note === anchorNote && anchorNote === frame.minNote;

        if (anchorNote !== null && (delta === -1 || delta === -2 || leftmostRepeat)) {
          anchorNote = evt.note;
          if (dipDepth < BAND_COUNT) {
            dipDepth++;
            dipSpring.target = dipDepth;
            const vat = ord.vats[vatIdx];
            applyVatToBottomBands(vat.id, dipDepth);
            vatRipples.push({ vatIdx, r: 10, alpha: 0.9, color: vat.swatch });
            foley.playWaterBallast(vat.id === 'DEWAX' || vat.id === 'WAX');
            checkSolved();
          }
          return;
        }

        // Neighbor step RIGHT (+1/+2): hoist silk banner upward out of the vat!
        if (anchorNote !== null && (delta === 1 || delta === 2)) {
          anchorNote = evt.note;
          if (dipDepth > 0) {
            dipDepth--;
            dipSpring.target = dipDepth;
            foley.playSurfaceStep(dipDepth / BAND_COUNT);
          }
          return;
        }

        // Jump keys: auto-hoists banner to 0 and slides bamboo pulley along beam to selected Vat X!
        const nextVat = frame.columnIndex(evt.note, ord.vats.length);
        if (nextVat !== vatIdx) {
          swaySpring.kick((nextVat - vatIdx) * 8);
        }
        vatIdx = nextVat;
        dipDepth = 0;
        vatXSpring.target = vatIdx;
        dipSpring.target = 0;
        anchorNote = evt.note;
        foley.playOrigamiCrease(vatIdx);
      },

      update(dt) {
        time += dt;
        vatXSpring.update(dt);
        dipSpring.update(dt);
        swaySpring.update(dt);

        for (let i = vatRipples.length - 1; i >= 0; i--) {
          vatRipples[i].r += dt * 78;
          vatRipples[i].alpha -= dt * 1.4;
          if (vatRipples[i].alpha <= 0) vatRipples.splice(i, 1);
        }

        if (advanceTimer > 0) {
          advanceTimer -= dt;
          if (advanceTimer <= 0) loadOrder(orderIdx + 1);
          return null;
        }

        if (clearHold > 0) {
          clearHold += dt;
          if (clearHold >= 0.85) return { cleared: true };
        }
        return null;
      },

      render(ctx, w, h) {
        const ord = ORDERS[orderIdx];
        paintStageBackdrop(ctx, w, h, {
          spotX: w * 0.44,
          spotY: h * 0.62,
          spotColor: 'rgba(26, 62, 138, 0.28)',
        });
        drawLightPool(ctx, w * 0.16, h * 0.26, 150, '200, 146, 90', 0.16);

        // Background Kyoto Shoji Lattice & Hinoki Timber Beam
        const stageLeft = Math.max(46, w * 0.08);
        const stageW = Math.min(820, w * 0.66);
        const targetPanelX = stageLeft + stageW + 32;
        const beamY = 82;
        const vatRimY = Math.floor(h * 0.68);
        const vatCount = ord.vats.length;
        const vatSlotW = stageW / vatCount;

        // Subtle Shoji Wall Grid in Deep Background
        ctx.beginPath();
        for (let sx = stageLeft; sx <= stageLeft + stageW; sx += 72) {
          ctx.moveTo(sx, beamY);
          ctx.lineTo(sx, vatRimY - 24);
        }
        for (let sy = beamY + 56; sy < vatRimY - 24; sy += 56) {
          ctx.moveTo(stageLeft, sy);
          ctx.lineTo(stageLeft + stageW, sy);
        }
        strokeInk(ctx, 'rgba(92, 102, 125, 0.14)', 1.0, 0);

        // Overhead Hinoki Cypress Pulley Timber Beam
        ctx.beginPath();
        ctx.rect(stageLeft - 14, beamY - 10, stageW + 28, 12);
        ctx.fillStyle = '#15110E';
        ctx.fill();
        strokeInk(ctx, '#C8925A', 1.6, 4);

        // Slatted Cypress Floor Platform
        ctx.beginPath();
        ctx.moveTo(stageLeft - 20, vatRimY + 54);
        ctx.lineTo(stageLeft + stageW + 20, vatRimY + 54);
        strokeInk(ctx, '#C8925A', 1.5, 0);

        // Rising S-Curve Steam Ribbons above Heated Vats (Smooth Bezier — ZERO dots!)
        ord.vats.forEach((v, idx) => {
          const vcx = stageLeft + (idx + 0.5) * vatSlotW;
          if (v.id === 'WAX' || v.id === 'DEWAX' || v.id === 'GLAZE_AMBER') {
            const drift = Math.sin(time * 2.2 + idx) * 8;
            ctx.beginPath();
            ctx.moveTo(vcx - 10, vatRimY - 8);
            ctx.bezierCurveTo(
              vcx - 20 + drift,
              vatRimY - 34,
              vcx + 12 - drift,
              vatRimY - 56,
              vcx - 4 + drift * 0.5,
              vatRimY - 78
            );
            strokeInk(ctx, 'rgba(242, 236, 225, 0.22)', 1.3, 0);
          }
        });

        // --- HANGING 5-BAND HABUTAI SILK BANNER (Drawn behind front vat lip when submerged!) ---
        const bannerW = Math.min(88, vatSlotW * 0.58);
        const bandH = Math.min(28, (vatRimY - beamY - 86) / BAND_COUNT);
        const bannerTotalH = bandH * BAND_COUNT;
        const restBottomY = vatRimY - 18;
        // Each +1 dipDepth lowers banner by bandH so exact bottom `dipDepth` bands drop below vatRimY!
        const curBottomY = restBottomY + dipSpring.value * bandH + 18 * Math.min(1, dipSpring.value);
        const curTopY = curBottomY - bannerTotalH;
        const curX = stageLeft + (vatXSpring.value + 0.5) * vatSlotW;
        const sway = swaySpring.value;

        // Pulley wheel (*kassha*) & twin hemp cords
        ctx.beginPath();
        ctx.arc(curX, beamY + 8, 7, 0, Math.PI * 2);
        strokeInk(ctx, '#C8925A', 1.5, 0);

        ctx.beginPath();
        ctx.moveTo(curX - bannerW * 0.36, beamY + 8);
        ctx.lineTo(curX - bannerW * 0.36 + sway * 0.4, curTopY);
        ctx.moveTo(curX + bannerW * 0.36, beamY + 8);
        ctx.lineTo(curX + bannerW * 0.36 + sway * 0.4, curTopY);
        strokeInk(ctx, INK.chalkSoft, 1.2, 0);

        // Bamboo Hanger Rod at Top of Silk
        ctx.beginPath();
        ctx.moveTo(curX - bannerW * 0.58 + sway * 0.4, curTopY);
        ctx.lineTo(curX + bannerW * 0.58 + sway * 0.4, curTopY);
        strokeInk(ctx, '#C8925A', 2.4, 4);

        // Clip silk banner at vatRimY + 6 so submerged bands disappear cleanly into the dye liquid!
        ctx.save();
        ctx.beginPath();
        ctx.rect(0, 0, w, vatRimY + 4);
        ctx.clip();

        drawSilkBannerBands(
          ctx,
          curX + sway * 0.5,
          curTopY,
          bannerW,
          bandH,
          bands,
          waxed
        );
        ctx.restore();

        // --- SUNKEN CERAMIC FERMENTATION VATS (*AI-GAME*) ---
        ord.vats.forEach((v, idx) => {
          const vcx = stageLeft + (idx + 0.5) * vatSlotW;
          const vw = Math.min(122, vatSlotW * 0.82);
          const selected = idx === vatIdx;

          drawLightPool(ctx, vcx, vatRimY, vw * 0.72, v.rgb, selected ? 0.3 : 0.14);

          // Earthenware Collar Body
          ctx.beginPath();
          ctx.moveTo(vcx - vw * 0.5, vatRimY);
          ctx.lineTo(vcx - vw * 0.42, vatRimY + 52);
          ctx.lineTo(vcx + vw * 0.42, vatRimY + 52);
          ctx.lineTo(vcx + vw * 0.5, vatRimY);
          ctx.closePath();
          ctx.fillStyle = '#0D121E';
          ctx.fill();
          strokeInk(ctx, selected ? v.swatch : INK.slate, selected ? 2.0 : 1.3, selected ? 8 : 0);

          // Glowing Elliptical Dye Surface Meniscus
          ctx.beginPath();
          ctx.ellipse(vcx, vatRimY, vw * 0.5, 10, 0, 0, Math.PI * 2);
          ctx.fillStyle = `rgba(${v.rgb}, 0.36)`;
          ctx.fill();
          strokeInk(ctx, v.swatch, selected ? 1.9 : 1.3, selected ? 8 : 0);

          // Concentric Dip Ripples on Surface
          for (const rp of vatRipples) {
            if (rp.vatIdx !== idx) continue;
            ctx.save();
            ctx.globalAlpha = Math.max(0, rp.alpha);
            ctx.beginPath();
            ctx.ellipse(vcx, vatRimY, Math.min(vw * 0.46, rp.r), Math.min(8, rp.r * 0.22), 0, 0, Math.PI * 2);
            strokeInk(ctx, rp.color, 1.4, 6);
            ctx.restore();
          }

          // Vat Label Plaque
          ctx.font = '600 10.5px "IBM Plex Mono", monospace';
          ctx.textAlign = 'center';
          ctx.fillStyle = selected ? v.swatch : INK.slate;
          ctx.fillText(v.label, vcx, vatRimY + 72);
        });

        // --- RIGHT SIDE: FRAMED "TARGET WEAVE" REFERENCE BANNER ---
        const panelW = Math.min(176, w - targetPanelX - 28);
        if (panelW >= 110) {
          const panelTop = beamY + 12;
          const panelH = bannerTotalH + 92;
          drawTechFrame(ctx, targetPanelX, panelTop, panelW, panelH, '#C8925A', 'rgba(9, 13, 22, 0.9)', 0);

          ctx.font = '600 11px "IBM Plex Mono", monospace';
          ctx.textAlign = 'center';
          ctx.fillStyle = '#C8925A';
          ctx.fillText('Target weave', targetPanelX + panelW * 0.5, panelTop + 24);

          const refW = Math.min(78, panelW - 40);
          const refTop = panelTop + 44;
          ctx.beginPath();
          ctx.moveTo(targetPanelX + panelW * 0.5 - refW * 0.6, refTop);
          ctx.lineTo(targetPanelX + panelW * 0.5 + refW * 0.6, refTop);
          strokeInk(ctx, '#C8925A', 2.0, 0);

          drawSilkBannerBands(
            ctx,
            targetPanelX + panelW * 0.5,
            refTop,
            refW,
            bandH,
            ord.target,
            [false, false, false, false, false]
          );

          // Band checkmarks along right margin of reference weave
          for (let b = 0; b < BAND_COUNT; b++) {
            const by = refTop + (BAND_COUNT - 1 - b + 0.5) * bandH;
            const ok = bands[b] === ord.target[b] && !waxed[b];
            ctx.font = '600 11px "IBM Plex Mono", monospace';
            ctx.fillStyle = ok ? COLORS.JADE.hex : INK.slate;
            ctx.fillText(ok ? '◆' : '·', targetPanelX + panelW - 14, by + 4);
          }
        }

        drawStageDiamonds(ctx, w - 38, 34, ORDERS.length, orderIdx, COLORS.INDIGO.hex);

        let captionText =
          orderIdx === 0
            ? `Dip depth: ${dipDepth} of ${BAND_COUNT} bands. Jump keys to choose a vat; step left to dip or right to hoist.`
            : orderIdx === 1
            ? `Dip depth: ${dipDepth} of ${BAND_COUNT} bands. Saffron glaze turns indigo into jade.`
            : `Dip depth: ${dipDepth} of ${BAND_COUNT} bands. Hot wax seals bands from dye until you dewax them.`;
        let captionAccent = COLORS.INDIGO.hex;
        if (advanceTimer > 0) {
          captionText = 'Pattern matched. Hanging the next silk banner.';
          captionAccent = COLORS.JADE.hex;
        } else if (clearHold > 0) {
          captionText = 'All three silk banners dyed cleanly.';
          captionAccent = COLORS.JADE.hex;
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
            { fromNote: 48, toNote: 55, label: 'INDIGO', color: '#4E86F5' },
            { fromNote: 56, toNote: 63, label: 'CRIMSON', color: '#E85D75' },
            { fromNote: 64, toNote: 72, label: 'RINSE', color: INK.chalkSoft },
          ],
          leftNote: '← DIP  → HOIST',
        };
      },

      destroy() {},
    };
  },
};

function drawSilkBannerBands(ctx, cx, topY, width, bandH, bandColors, waxFlags) {
  const x = cx - width * 0.5;
  // Render top-to-bottom: b = 4 (top) down to b = 0 (bottom hem)
  for (let b = BAND_COUNT - 1; b >= 0; b--) {
    const row = BAND_COUNT - 1 - b;
    const y = topY + row * bandH;
    const cInfo = COLORS[bandColors[b]] || COLORS.WHITE;

    ctx.beginPath();
    ctx.rect(x, y, width, bandH);
    ctx.fillStyle = `rgba(${cInfo.rgb}, ${bandColors[b] === 'WHITE' ? 0.86 : 0.72})`;
    ctx.fill();
    strokeInk(ctx, cInfo.hex, 1.3, bandColors[b] === 'WHITE' ? 0 : 4);

    // Shibori stitched border seam
    if (b > 0) {
      ctx.save();
      ctx.setLineDash([3, 3]);
      ctx.beginPath();
      ctx.moveTo(x + 4, y + bandH);
      ctx.lineTo(x + width - 4, y + bandH);
      strokeInk(ctx, 'rgba(9, 13, 22, 0.55)', 1.0, 0);
      ctx.restore();
    }

    // Golden beeswax resist seal overlay when waxed!
    if (waxFlags && waxFlags[b]) {
      ctx.beginPath();
      ctx.rect(x + 3, y + 3, width - 6, bandH - 6);
      strokeInk(ctx, '#F5D58E', 1.8, 6);
      ctx.font = '600 9.5px "IBM Plex Mono", monospace';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#F5D58E';
      ctx.fillText('Wax seal', cx, y + bandH * 0.5 + 3);
    }
  }
}
