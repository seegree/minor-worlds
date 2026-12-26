// worlds/ch11_042_solitaireHarmony.js · #042 SOLITAIRE HARMONY (Chapter 11 · Slot 2)
// Nocturne Instrument Cinema v2: Art-Nouveau Midnight Tarot & Parlor Solitaire Table.
// Palette: Velvet Plum (#9B6BFF) · Gilded Cream (#F5E8C8) · Emerald Suit (#45D99B) · Sun Gold (#F7C956) on #05070C.
// Mechanics (CHORD_SHAPE · Exposed Tableau Cards):
//   - Hold the chord quality printed on any exposed top tableau card for 0.34s to sweep it onto its brass foundation tray.
//   - Clearing a top card uncovers buried cards beneath it.
//   - 3 Deals:
//       Deal 0 (Single Row):                 [['major'], ['minor'], ['fifth']]
//       Deal 1 (Twin Stacks):                [['major', 'minor'], ['octave', 'fifth']]
//       Deal 2 (Three-Column Tarot Spread):  [['minor', 'fifth'], ['octave', 'minor', 'major'], ['fifth', 'major']]

import {
  INK,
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
  plum: '#9B6BFF',
  plumRgb: '155, 107, 255',
  cream: '#F5E8C8',
  creamRgb: '245, 232, 200',
  emerald: '#45D99B',
  emeraldRgb: '69, 217, 155',
  gold: '#F7C956',
  goldRgb: '247, 201, 86',
  baizeDeep: '#091517',
  baizePlum: '#120E21',
  baizeRim: '#3A3252',
  brass: '#CFA45A',
  cardBg: '#0E0B18',
  cardBuried: '#0A0812',
};

const SUIT_ORDER = ['major', 'minor', 'fifth', 'octave'];

const SUIT_META = {
  major: {
    name: 'Sun',
    chordLabel: 'Major',
    intervalsText: '0·4·7',
    color: PAL.gold,
    rgb: PAL.goldRgb,
    trayIdx: 0,
  },
  minor: {
    name: 'Moon',
    chordLabel: 'Minor',
    intervalsText: '0·3·7',
    color: PAL.plum,
    rgb: PAL.plumRgb,
    trayIdx: 1,
  },
  fifth: {
    name: 'Pillars',
    chordLabel: 'Fifth',
    intervalsText: '0·7',
    color: PAL.emerald,
    rgb: PAL.emeraldRgb,
    trayIdx: 2,
  },
  octave: {
    name: 'Crown',
    chordLabel: 'Octave',
    intervalsText: '0·12',
    color: PAL.cream,
    rgb: PAL.creamRgb,
    trayIdx: 3,
  },
};

// Columns listed bottom-to-top (last element = exposed top card)
const DEALS = [
  {
    name: 'Single Row',
    columns: [['major'], ['minor'], ['fifth']],
    caption: 'Hold any exposed card chord (Major, Minor, or Fifth) to sweep it to its brass tray.',
  },
  {
    name: 'Twin Stacks',
    columns: [
      ['major', 'minor'],
      ['octave', 'fifth'],
    ],
    caption: 'Clear the top Minor and Fifth cards first to uncover Major and Octave beneath.',
  },
  {
    name: 'Three-Column Tarot Spread',
    columns: [
      ['minor', 'fifth'],
      ['octave', 'minor', 'major'],
      ['fifth', 'major'],
    ],
    caption: 'Uncover all three tarot columns by matching exposed top chords in sequence.',
  },
];

const HOLD_DURATION = 0.34;
const TRAY_NY = 0.21;

function trayNx(suitIdx) {
  return 0.26 + suitIdx * 0.16;
}

function columnNx(colIdx, colCount) {
  if (colCount === 2) return colIdx === 0 ? 0.36 : 0.64;
  if (colCount === 3) return 0.26 + colIdx * 0.24;
  return 0.5;
}

function cardTableauNy(depth, maxDepth) {
  const base = maxDepth >= 3 ? 0.50 : 0.56;
  return base + depth * 0.105;
}

function matchesChordTarget(frame, targetQuality) {
  const notes = frame?.sortedNotes;
  if (!notes || notes.length < 2) {
    return { matched: false, rootNote: 60, heldQuality: null };
  }

  const lo = notes[0];
  const rawIntervals = notes.map((n) => n - lo);
  const uniqPc = [...new Set(rawIntervals.map((iv) => ((iv % 12) + 12) % 12))].sort((a, b) => a - b);
  const sig = uniqPc.join(',');
  const ciQuality = frame?.chordInfo?.quality || null;

  let effectiveQuality = ciQuality;
  if (notes.length === 2) {
    const span = notes[1] - lo;
    if (span === 12) effectiveQuality = 'octave';
    else if (((span % 12) + 12) % 12 === 7) effectiveQuality = 'fifth';
  } else if (sig === '0,7') {
    effectiveQuality = 'fifth';
  } else if (sig === '0' && notes[notes.length - 1] - lo === 12) {
    effectiveQuality = 'octave';
  }

  let matched = false;
  if (targetQuality === 'major') {
    matched = ciQuality === 'major';
  } else if (targetQuality === 'minor') {
    matched = ciQuality === 'minor';
  } else if (targetQuality === 'fifth') {
    matched =
      ciQuality === 'fifth' ||
      (notes.length === 2 && ((notes[1] - lo) % 12 === 7)) ||
      sig === '0,7';
  } else if (targetQuality === 'octave') {
    matched =
      ciQuality === 'octave' ||
      (notes.length === 2 && notes[1] - lo === 12) ||
      (notes.length >= 2 && notes[notes.length - 1] - lo === 12 && sig === '0');
  }

  return {
    matched,
    rootNote: frame?.chordInfo?.rootNote ?? lo,
    heldQuality: effectiveQuality,
  };
}

function drawSuitEmblem(ctx, quality, cx, cy, r, color, rgb, alpha = 1) {
  if (r < 2 || alpha <= 0.02) return;
  ctx.save();
  ctx.globalAlpha = alpha;

  if (quality === 'major') {
    // Sun Emblem: radiant core + alternating long and short rays
    drawLightPool(ctx, cx, cy, r * 1.9, rgb, 0.25);
    ctx.beginPath();
    ctx.arc(cx, cy, r * 0.44, 0, Math.PI * 2);
    ctx.fillStyle = color;
    ctx.fill();
    ctx.beginPath();
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      const r0 = r * 0.56;
      const r1 = i % 2 === 0 ? r * 1.05 : r * 0.82;
      ctx.moveTo(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0);
      ctx.lineTo(cx + Math.cos(a) * r1, cy + Math.sin(a) * r1);
    }
    strokeInk(ctx, color, Math.max(1.1, r * 0.1), 4);
  } else if (quality === 'minor') {
    // Crescent Moon Emblem + evening star
    drawLightPool(ctx, cx, cy, r * 1.8, rgb, 0.22);
    ctx.beginPath();
    ctx.arc(cx - r * 0.05, cy, r * 0.78, 0.72, Math.PI * 2 - 0.72, false);
    ctx.arc(cx + r * 0.28, cy - r * 0.06, r * 0.62, Math.PI * 2 - 0.88, 0.88, true);
    ctx.closePath();
    ctx.fillStyle = color;
    ctx.fill();

    // Small 4-point star tucked into crescent hollow
    const sx = cx + r * 0.44;
    const sy = cy - r * 0.14;
    const sr = r * 0.26;
    ctx.beginPath();
    ctx.moveTo(sx, sy - sr);
    ctx.lineTo(sx + sr * 0.3, sy - sr * 0.3);
    ctx.lineTo(sx + sr, sy);
    ctx.lineTo(sx + sr * 0.3, sy + sr * 0.3);
    ctx.lineTo(sx, sy + sr);
    ctx.lineTo(sx - sr * 0.3, sy + sr * 0.3);
    ctx.lineTo(sx - sr, sy);
    ctx.lineTo(sx - sr * 0.3, sy - sr * 0.3);
    ctx.closePath();
    ctx.fillStyle = PAL.cream;
    ctx.fill();
  } else if (quality === 'fifth') {
    // Twin Pillar Emblem linked by harmonic arch
    drawLightPool(ctx, cx, cy, r * 1.8, rgb, 0.2);
    const pw = r * 0.26;
    const ph = r * 1.25;
    const gap = r * 0.44;
    for (const dir of [-1, 1]) {
      const px = cx + dir * gap;
      ctx.beginPath();
      ctx.roundRect(px - pw * 0.5, cy - ph * 0.34, pw, ph * 0.84, 2);
      ctx.fillStyle = `rgba(${rgb}, 0.28)`;
      ctx.fill();
      strokeInk(ctx, color, Math.max(1.2, r * 0.09), 3);
    }
    ctx.beginPath();
    ctx.arc(cx, cy - ph * 0.34, gap, Math.PI, 0, false);
    strokeInk(ctx, color, Math.max(1.3, r * 0.1), 4);
  } else {
    // Royal Crown Emblem (Octave)
    drawLightPool(ctx, cx, cy, r * 1.8, rgb, 0.22);
    const hw = r * 0.82;
    const topY = cy - r * 0.68;
    const botY = cy + r * 0.56;
    ctx.beginPath();
    ctx.moveTo(cx - hw, botY);
    ctx.lineTo(cx - hw * 1.05, topY + r * 0.34);
    ctx.lineTo(cx - hw * 0.46, cy + r * 0.05);
    ctx.lineTo(cx, topY);
    ctx.lineTo(cx + hw * 0.46, cy + r * 0.05);
    ctx.lineTo(cx + hw * 1.05, topY + r * 0.34);
    ctx.lineTo(cx + hw, botY);
    ctx.closePath();
    ctx.fillStyle = `rgba(${rgb}, 0.24)`;
    ctx.fill();
    strokeInk(ctx, color, Math.max(1.3, r * 0.1), 4);

    // Three crown jewels
    for (const [jx, jy] of [
      [cx - hw * 0.98, topY + r * 0.26],
      [cx, topY - r * 0.06],
      [cx + hw * 0.98, topY + r * 0.26],
    ]) {
      ctx.beginPath();
      ctx.arc(jx, jy, Math.max(1.8, r * 0.11), 0, Math.PI * 2);
      ctx.fillStyle = PAL.gold;
      ctx.fill();
    }
  }

  ctx.restore();
}

function drawBaizeTable(ctx, w, h) {
  const padX = Math.max(18, w * 0.045);
  const topY = 56;
  const botY = h - 42;
  const tableW = w - padX * 2;
  const tableH = botY - topY;
  const radius = Math.min(48, tableH * 0.16);

  ctx.save();
  ctx.beginPath();
  ctx.roundRect(padX, topY, tableW, tableH, radius);
  const grad = ctx.createRadialGradient(
    w * 0.5,
    h * 0.46,
    20,
    w * 0.5,
    h * 0.48,
    Math.max(tableW, tableH) * 0.65
  );
  grad.addColorStop(0, '#112224');
  grad.addColorStop(0.58, '#0D1422');
  grad.addColorStop(1, '#080A14');
  ctx.fillStyle = grad;
  ctx.fill();
  strokeInk(ctx, 'rgba(207, 164, 90, 0.34)', 1.6, 4);

  // Inner gilded Art-Nouveau stitch contour
  ctx.beginPath();
  ctx.roundRect(padX + 10, topY + 10, tableW - 20, tableH - 20, Math.max(18, radius - 8));
  strokeInk(ctx, 'rgba(155, 107, 255, 0.22)', 1.1, 0);
  ctx.restore();
}

function drawFoundationTray(ctx, cx, cy, trayW, trayH, quality, countInTray) {
  const meta = SUIT_META[quality];
  const x = cx - trayW * 0.5;
  const y = cy - trayH * 0.5;
  const hasCard = countInTray > 0;

  ctx.save();
  if (hasCard) {
    drawLightPool(ctx, cx, cy, trayW * 0.9, meta.rgb, 0.18);
  }

  ctx.beginPath();
  ctx.roundRect(x, y, trayW, trayH, 10);
  ctx.fillStyle = hasCard ? 'rgba(18, 15, 32, 0.88)' : 'rgba(10, 12, 22, 0.72)';
  ctx.fill();
  strokeInk(ctx, hasCard ? meta.color : 'rgba(207, 164, 90, 0.38)', hasCard ? 1.5 : 1.2, hasCard ? 6 : 0);

  // Corner brass rivets
  const inset = 6;
  for (const [rx, ry] of [
    [x + inset, y + inset],
    [x + trayW - inset, y + inset],
    [x + inset, y + trayH - inset],
    [x + trayW - inset, y + trayH - inset],
  ]) {
    ctx.beginPath();
    ctx.arc(rx, ry, 1.6, 0, Math.PI * 2);
    ctx.fillStyle = PAL.brass;
    ctx.fill();
  }

  if (!hasCard) {
    drawSuitEmblem(ctx, quality, cx, cy - 5, Math.min(trayW, trayH) * 0.22, meta.color, meta.rgb, 0.42);
    ctx.font = '500 9.5px "IBM Plex Mono", monospace';
    ctx.fillStyle = 'rgba(245, 232, 200, 0.52)';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(meta.chordLabel, cx, y + trayH - 12);
  }
  ctx.restore();
}

function drawTarotCard(ctx, card, cx, cy, cardW, cardH, isExposed, chargeProgress, compact) {
  const meta = SUIT_META[card.quality];
  const sc = card.scaleSpring.value;
  const rot = card.rotSpring.value;
  const lift = card.liftSpring.value;

  ctx.save();
  ctx.translate(cx, cy - lift * 8);
  ctx.rotate(rot);
  ctx.scale(sc, sc);

  const x = -cardW * 0.5;
  const y = -cardH * 0.5;
  const r = 10;

  if (isExposed || card.swept) {
    drawLightPool(
      ctx,
      0,
      0,
      Math.max(cardW, cardH) * (chargeProgress > 0.02 ? 0.95 : 0.72),
      meta.rgb,
      chargeProgress > 0.02 ? 0.22 + chargeProgress * 0.22 : 0.12
    );
  }

  // Soft drop shadow beneath overlapping card
  ctx.beginPath();
  ctx.roundRect(x + 2, y + 4, cardW, cardH, r);
  ctx.fillStyle = 'rgba(3, 4, 8, 0.65)';
  ctx.fill();

  // Card body
  ctx.beginPath();
  ctx.roundRect(x, y, cardW, cardH, r);
  if (isExposed || card.swept) {
    fillLuminousShape(ctx, {
      cx: 0,
      cy: -cardH * 0.1,
      radius: Math.max(cardW, cardH) * 0.85,
      strokeColor: chargeProgress > 0.04 ? INK.chalk : meta.color,
      innerRgb: meta.rgb,
      coreAlpha: 0.17 + chargeProgress * 0.16,
      edgeAlpha: 0.04,
      lineWidth: chargeProgress > 0.04 ? 2.1 : 1.6,
      glow: chargeProgress > 0.04 ? 12 : 5,
    });
  } else {
    ctx.fillStyle = PAL.cardBuried;
    ctx.fill();
    strokeInk(ctx, 'rgba(207, 164, 90, 0.34)', 1.2, 0);
  }

  // Inset Art-Nouveau filigree frame
  const pad = 6;
  ctx.beginPath();
  ctx.roundRect(x + pad, y + pad, cardW - pad * 2, cardH - pad * 2, 6);
  strokeInk(
    ctx,
    isExposed || card.swept ? `rgba(${meta.rgb}, 0.35)` : 'rgba(207, 164, 90, 0.15)',
    1.0,
    0
  );

  // Corner suit pips (always visible even on buried peek edge!)
  const pipR = compact ? 5.5 : 7.5;
  drawSuitEmblem(
    ctx,
    card.quality,
    x + pad + pipR + 3,
    y + pad + pipR + 3,
    pipR,
    meta.color,
    meta.rgb,
    isExposed || card.swept ? 0.95 : 0.55
  );

  // Top-right chord title peek so even buried cards hint their identity subtly
  ctx.font = `600 ${compact ? 8.5 : 10}px "IBM Plex Mono", monospace`;
  ctx.textAlign = 'right';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = isExposed || card.swept ? meta.color : 'rgba(245, 232, 200, 0.45)';
  ctx.fillText(meta.chordLabel, x + cardW - pad - 5, y + pad + pipR + 3);

  // Center emblem & interval formula on exposed or swept cards
  if (isExposed || card.swept) {
    const embR = Math.min(cardW, cardH) * 0.23;
    drawSuitEmblem(ctx, card.quality, 0, -cardH * 0.05, embR, meta.color, meta.rgb, 0.96);

    ctx.font = `600 ${compact ? 10 : 11.5}px "IBM Plex Mono", monospace`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = PAL.cream;
    ctx.fillText(meta.chordLabel, 0, cardH * 0.25);

    ctx.font = `500 ${compact ? 8.5 : 9.5}px "IBM Plex Mono", monospace`;
    ctx.fillStyle = 'rgba(245, 232, 200, 0.68)';
    ctx.fillText(meta.intervalsText, 0, cardH * 0.39);
  }

  // Sweeping golden progress border around card while holding chord
  if (isExposed && chargeProgress > 0.02) {
    ctx.beginPath();
    ctx.roundRect(x - 3, y - 3, cardW + 6, cardH + 6, r + 2);
    ctx.save();
    ctx.setLineDash([Math.max(8, (cardW + cardH) * 2 * chargeProgress), 9999]);
    strokeInk(ctx, PAL.gold, 2.5, 10);
    ctx.restore();
  }

  ctx.restore();
}

export const solitaireHarmonyWorld = {
  id: '042_solitaire_harmony',
  number: 42,
  chapter: 11,
  slotInChapter: 2,
  title: 'SOLITAIRE HARMONY',
  subtitle: 'Tarot & Parlor Tableau',
  normalizationMode: 'CHORD_SHAPE',
  pacing: 'untimed',

  create() {
    let foley = null;
    let stageIdx = 0;
    let cards = [];
    let holdTimer = 0;
    let activeCardId = null;
    let advanceTimer = 0;
    let clearHold = 0;
    let time = 0;
    let buriedHintText = '';

    function loadStage(idx) {
      stageIdx = idx;
      const deal = DEALS[idx];
      const numCols = deal.columns.length;
      const maxDepth = Math.max(...deal.columns.map((c) => c.length));

      cards = [];
      let uid = 0;
      for (let c = 0; c < numCols; c++) {
        const stack = deal.columns[c];
        const nx = columnNx(c, numCols);
        for (let d = 0; d < stack.length; d++) {
          const ny = cardTableauNy(d, maxDepth);
          cards.push({
            id: uid++,
            quality: stack[d],
            col: c,
            depth: d,
            swept: false,
            xSpring: new SmoothSpring(nx, 145, 19),
            ySpring: new SmoothSpring(ny, 145, 19),
            scaleSpring: new SmoothSpring(1.0, 175, 20),
            rotSpring: new SmoothSpring(0, 140, 14),
            liftSpring: new SmoothSpring(0, 210, 18),
          });
        }
      }

      holdTimer = 0;
      activeCardId = null;
      advanceTimer = 0;
      buriedHintText = '';
    }

    function getExposedCards() {
      const topByCol = new Map();
      for (const card of cards) {
        if (card.swept) continue;
        const prev = topByCol.get(card.col);
        if (!prev || card.depth > prev.depth) {
          topByCol.set(card.col, card);
        }
      }
      return [...topByCol.values()].sort((a, b) => a.col - b.col);
    }

    function sweepCard(card, rootNote) {
      const trayIdx = SUIT_META[card.quality].trayIdx;
      const sweptInTray = cards.filter((c) => c.swept && c.quality === card.quality).length;
      card.swept = true;
      card.xSpring.target = trayNx(trayIdx);
      card.ySpring.target = TRAY_NY - sweptInTray * 0.008;
      card.scaleSpring.target = 0.72;
      card.rotSpring.kick((card.col - 1) * 0.35);
      card.rotSpring.target = 0;
      card.liftSpring.kick(2.4);
      card.liftSpring.target = 0;

      foley?.playChordBloom(card.quality, rootNote);
      foley?.playDominoSnap();

      holdTimer = 0;
      activeCardId = null;
      buriedHintText = '';

      // Lift newly uncovered card gently
      const remainingInCol = cards.filter((c) => !c.swept && c.col === card.col);
      if (remainingInCol.length > 0) {
        const nextTop = remainingInCol.reduce((a, b) => (b.depth > a.depth ? b : a));
        nextTop.liftSpring.kick(1.8);
      }

      const anyLeft = cards.some((c) => !c.swept);
      if (!anyLeft) {
        if (stageIdx + 1 < DEALS.length) {
          advanceTimer = 0.72;
        } else {
          foley?.playWorldStinger('tabletop');
          clearHold = 0.01;
        }
      }
    }

    return {
      init(env) {
        foley = env?.foley || null;
        clearHold = 0;
        time = 0;
        loadStage(0);
      },

      resetRoom() {
        foley?.playResetSoft();
        clearHold = 0;
        loadStage(stageIdx);
      },

      onInput() {
        // Evaluated continuously against exposed cards in update(dt, frame).
      },

      update(dt, frame) {
        const step = Math.min(dt, 0.05);
        time += step;

        for (const card of cards) {
          card.xSpring.update(step);
          card.ySpring.update(step);
          card.scaleSpring.update(step);
          card.rotSpring.update(step);
          card.liftSpring.update(step);
        }

        if (clearHold > 0) {
          clearHold += step;
          if (clearHold >= 1.38) return { cleared: true };
          return null;
        }

        if (advanceTimer > 0) {
          advanceTimer -= step;
          if (advanceTimer <= 0) {
            loadStage(stageIdx + 1);
          }
          return null;
        }

        const exposed = getExposedCards();
        let matchedCard = null;
        let matchedRoot = 60;

        for (const card of exposed) {
          const check = matchesChordTarget(frame, card.quality);
          if (check.matched) {
            matchedCard = card;
            matchedRoot = check.rootNote;
            break;
          }
        }

        if (matchedCard) {
          buriedHintText = '';
          if (activeCardId !== matchedCard.id) {
            activeCardId = matchedCard.id;
            holdTimer = 0;
          }
          holdTimer += step;
          matchedCard.liftSpring.target = 0.75;
          if (holdTimer >= HOLD_DURATION) {
            sweepCard(matchedCard, matchedRoot);
          }
        } else {
          holdTimer = Math.max(0, holdTimer - step * 2.6);
          if (holdTimer === 0) activeCardId = null;
          for (const card of exposed) {
            card.liftSpring.target = 0;
          }

          // Helpful gentle hint if player holds a chord matching a buried card only
          const heldAny = matchesChordTarget(frame, 'major');
          const heldQ = heldAny.heldQuality;
          if (heldQ && SUIT_META[heldQ]) {
            const hasBuried = cards.some((c) => !c.swept && c.quality === heldQ);
            if (hasBuried) {
              buriedHintText = `${SUIT_META[heldQ].chordLabel} is buried; clear the top card covering it first.`;
            } else {
              buriedHintText = '';
            }
          } else {
            buriedHintText = '';
          }
        }

        return null;
      },

      render(ctx, w, h) {
        const deal = DEALS[stageIdx];
        const compact = h < 500;
        const cardW = clamp(w * (compact ? 0.155 : 0.12), 78, 138);
        const cardH = Math.round(cardW * 1.32);
        const trayW = Math.round(cardW * 0.84);
        const trayH = Math.round(cardH * 0.84);

        paintStageBackdrop(ctx, w, h, {
          spotX: w * 0.5,
          spotY: h * 0.46,
          spotR: Math.max(w, h) * 0.65,
          spotColor: 'rgba(155, 107, 255, 0.14)',
        });

        ctx.save();

        // 1. Art-Nouveau Curved Baize Solitaire Table
        drawBaizeTable(ctx, w, h);

        // 2. Top Brass Foundation Trays (Sun/Major, Moon/Minor, Pillars/Fifth, Crown/Octave)
        for (let s = 0; s < SUIT_ORDER.length; s++) {
          const quality = SUIT_ORDER[s];
          const countInTray = cards.filter((c) => c.swept && c.quality === quality).length;
          drawFoundationTray(ctx, w * trayNx(s), h * TRAY_NY, trayW, trayH, quality, countInTray);
        }

        // 3. Draw Cards: Swept cards on foundation trays first, then tableau back-to-front
        const exposedSet = new Set(getExposedCards().map((c) => c.id));
        const orderedCards = [...cards].sort((a, b) => {
          if (a.swept !== b.swept) return a.swept ? -1 : 1;
          return a.depth - b.depth;
        });

        for (const card of orderedCards) {
          const isExposed = exposedSet.has(card.id);
          const charge =
            isExposed && card.id === activeCardId ? clamp(holdTimer / HOLD_DURATION, 0, 1) : 0;
          drawTarotCard(
            ctx,
            card,
            card.xSpring.value * w,
            card.ySpring.value * h,
            cardW,
            cardH,
            isExposed,
            charge,
            compact
          );
        }

        // 4. Gentle notice if player holds a chord for a buried card
        if (buriedHintText) {
          ctx.save();
          ctx.font = '500 11px "IBM Plex Mono", monospace';
          ctx.fillStyle = PAL.cream;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(buriedHintText, w * 0.5, h * 0.37);
          ctx.restore();
        }

        // 5. Standard Top-Left Stage Header, Top-Right Progress Diamonds, Bottom Caption
        const sweptCount = cards.filter((c) => c.swept).length;
        drawStageHeader(
          ctx,
          28,
          32,
          `Deal ${stageIdx + 1} of ${DEALS.length} · ${deal.name} (${sweptCount}/${cards.length})`,
          PAL.gold
        );
        drawStageDiamonds(ctx, w - 44, 32, DEALS.length, stageIdx, PAL.gold);

        let captionText = deal.caption;
        if (clearHold > 0) {
          captionText = 'All tarot suits gathered into their brass trays.';
        } else if (advanceTimer > 0) {
          captionText = `${deal.name} cleared. Dealing the next spread.`;
        }

        drawStageCaption(ctx, w, h, captionText, {
          color: INK.chalkSoft,
          accent: 'rgba(247, 201, 86, 0.34)',
        });

        ctx.restore();
      },

      destroy() {},
    };
  },
};
