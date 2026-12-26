// worlds/ch06_022_crystalTwentyOne.js — #022 CRYSTAL TWENTY-ONE (Chapter 06 • Familiar Classic + Twist)
// Nocturne Instrument Cinema v2: 1920s Monte Carlo Midnight Speakeasy Card Salon.
// Familiar Classic + MIDI Twist: Blackjack (21) with a transparent crystal card-counter's shoe!
// Hold N simultaneous keys (1..6, pitch ignored) to slide the glowing cyan bracket up the glass shoe
// and sweep N consecutive cards onto the obsidian baize to beat the Dealer without busting over 21!

import {
  INK,
  SmoothSpring,
  paintStageBackdrop,
  drawLightPool,
  strokeInk,
  drawTechFrame,
  drawStageCaption,
  drawStageDiamonds,
} from '../engine/lineArt.js';

const HANDS = [
  {
    dealerCards: [
      { rank: '10', suit: '♠', val: 10 },
      { rank: '8', suit: '♥', val: 8 },
    ],
    dealerScore: 18,
    startCards: [
      { rank: '9', suit: '♦', val: 9 },
      { rank: '3', suit: '♣', val: 3 },
    ],
    // Hold 2 keys -> draws 3♠ + 5♥ -> 12 + 8 = 20 (beats 18; 3 keys = 24 bust!)
    shoe: [
      { rank: '3', suit: '♠', val: 3 },
      { rank: '5', suit: '♥', val: 5 },
      { rank: '4', suit: '♦', val: 4 },
      { rank: '6', suit: '♣', val: 6 },
      { rank: '2', suit: '♠', val: 2 },
      { rank: '7', suit: '♥', val: 7 },
    ],
  },
  {
    dealerCards: [
      { rank: 'K', suit: '♠', val: 10 },
      { rank: 'Q', suit: '♦', val: 10 },
    ],
    dealerScore: 20,
    startCards: [{ rank: 'A', suit: '♠', val: 11, ace: true }],
    // Soft Ace Flip! Hold 4 keys -> A(1) + 6 + 7 + 4 + 3 = 21 (beats 20!)
    shoe: [
      { rank: '6', suit: '♦', val: 6 },
      { rank: '7', suit: '♣', val: 7 },
      { rank: '4', suit: '♥', val: 4 },
      { rank: '3', suit: '♠', val: 3 },
      { rank: '5', suit: '♦', val: 5 },
      { rank: '2', suit: '♣', val: 2 },
    ],
  },
  {
    // Hand 3: THE DEALER BUST TRAP!
    // Dealer shows 15 and MUST hit (< 17) from whatever cards you leave behind in the crystal shoe!
    // Hold 4 keys -> sweeps [3, 2, 2, 3] for Player 20, forcing K♠ onto Dealer's 15 -> 25 DEALER BUST!
    dealerCards: [
      { rank: '10', suit: '♥', val: 10 },
      { rank: '5', suit: '♣', val: 5 },
    ],
    dealerScore: 15,
    dealerHitsUnder17: true,
    startCards: [
      { rank: '6', suit: '♦', val: 6 },
      { rank: '5', suit: '♠', val: 5 },
    ],
    shoe: [
      { rank: '3', suit: '♠', val: 3 },
      { rank: '2', suit: '♥', val: 2 },
      { rank: '2', suit: '♣', val: 2 },
      { rank: '3', suit: '♦', val: 3 },
      { rank: 'K', suit: '♠', val: 10 },
      { rank: '8', suit: '♦', val: 8 },
    ],
  },
];

export function scoreBlackjack(cards) {
  let total = 0;
  let aces = 0;
  for (const c of cards) {
    total += c.val;
    if (c.ace || c.rank === 'A') aces++;
  }
  while (total > 21 && aces > 0) {
    total -= 10;
    aces--;
  }
  return total;
}

export const crystalTwentyOneWorld = {
  id: '022_crystal_twenty_one',
  number: 22,
  chapter: 6,
  slotInChapter: 2,
  title: 'CRYSTAL TWENTY-ONE',
  subtitle: 'Noir Speakeasy Card Shoe',
  normalizationMode: 'TOPOLOGY_AGNOSTIC',
  pacing: 'untimed',

  create() {
    let foley = null;
    let handIdx = 0;
    const bracketSpring = new SmoothSpring(0, 210, 22);
    const dealFanSpring = new SmoothSpring(0, 180, 20);
    let committedCount = 0;
    let holdCommit = 0;
    let lockedCount = 0;
    let resolveState = null; // null | 'WIN' | 'BUST' | 'SHORT'
    let resolvedDealerCards = [];
    let resolvedDealerTotal = 18;
    let resolveTimer = 0;
    let clearHold = 0;
    let prevHeld = 0;
    let time = 0;

    function loadHand(idx) {
      handIdx = idx;
      committedCount = 0;
      holdCommit = 0;
      lockedCount = 0;
      resolveState = null;
      resolvedDealerCards = [...HANDS[idx].dealerCards];
      resolvedDealerTotal = HANDS[idx].dealerScore;
      resolveTimer = 0;
      dealFanSpring.snap(0);
    }

    return {
      init(env) {
        foley = env.foley;
        clearHold = 0;
        prevHeld = 0;
        time = 0;
        bracketSpring.snap(0);
        loadHand(0);
      },

      resetRoom() {
        foley.playResetSoft();
        loadHand(handIdx);
      },

      onInput(evt, frame) {
        if (clearHold > 0 || resolveState !== null) return;
        const clamped = Math.min(6, frame.heldCount);
        if (evt.type === 'noteOn' && clamped !== prevHeld) {
          foley.playTokenDrop(clamped);
        }
        prevHeld = clamped;
      },

      update(dt, frame) {
        time += dt;
        const activeDraw =
          resolveState !== null ? committedCount : Math.min(6, frame.heldCount);
        bracketSpring.target = activeDraw;
        bracketSpring.update(dt);
        dealFanSpring.update(dt);

        if (clearHold > 0) {
          clearHold += dt;
          if (clearHold >= 0.85) return { cleared: true };
          return null;
        }

        if (resolveState !== null) {
          resolveTimer -= dt;
          if (resolveTimer <= 0) {
            if (resolveState === 'WIN') {
              if (handIdx + 1 < HANDS.length) {
                loadHand(handIdx + 1);
              } else {
                clearHold = 0.01;
                foley.playWorldStinger('tabletop');
              }
            } else {
              // Crisp non-punitive re-rack of current hand
              loadHand(handIdx);
            }
          }
          return null;
        }

        const clamped = Math.min(6, frame.heldCount);
        if (clamped > 0) {
          if (clamped === lockedCount) {
            holdCommit += dt;
          } else {
            lockedCount = clamped;
            holdCommit = dt;
          }

          if (holdCommit >= 0.58) {
            committedCount = clamped;
            dealFanSpring.target = 1;
            const h = HANDS[handIdx];
            const finalCards = [...h.startCards, ...h.shoe.slice(0, committedCount)];
            const playerTotal = scoreBlackjack(finalCards);

            // Dealer draws from remaining shoe cards if dealerHitsUnder17 and player didn't bust!
            resolvedDealerCards = [...h.dealerCards];
            if (playerTotal <= 21 && h.dealerHitsUnder17) {
              let remIdx = committedCount;
              while (scoreBlackjack(resolvedDealerCards) < 17 && remIdx < h.shoe.length) {
                resolvedDealerCards.push(h.shoe[remIdx++]);
              }
            }
            resolvedDealerTotal = scoreBlackjack(resolvedDealerCards);

            if (playerTotal <= 21 && (resolvedDealerTotal > 21 || playerTotal > resolvedDealerTotal)) {
              resolveState = 'WIN';
              resolveTimer = 0.62;
              foley.playFossilPickup();
            } else if (playerTotal > 21) {
              resolveState = 'BUST';
              resolveTimer = 0.55;
              foley.playResetSoft();
            } else {
              resolveState = 'SHORT';
              resolveTimer = 0.55;
              foley.playResetSoft();
            }
          }
        } else {
          lockedCount = 0;
          holdCommit = Math.max(0, holdCommit - dt * 3);
        }

        return null;
      },

      render(ctx, w, h, frame) {
        const hand = HANDS[handIdx];
        const liveDraw =
          resolveState !== null ? committedCount : Math.min(6, frame.heldCount);

        const spotTint =
          resolveState === 'WIN'
            ? 'rgba(32, 92, 74, 0.30)'
            : resolveState === 'BUST' || resolveState === 'SHORT'
            ? 'rgba(110, 28, 56, 0.28)'
            : 'rgba(26, 62, 58, 0.26)';

        paintStageBackdrop(ctx, w, h, {
          spotX: w * 0.44,
          spotY: h * 0.5,
          spotColor: spotTint,
        });

        // Curved Monte Carlo Speakeasy Salon Table Rim (Left/Center Stage)
        const tableCx = w * 0.4;
        const tableCy = h * 0.55;
        const tableRx = Math.min(430, w * 0.38);
        const tableRy = Math.min(265, h * 0.38);

        ctx.beginPath();
        ctx.ellipse(tableCx, tableCy, tableRx + 14, tableRy + 14, 0, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(8, 12, 20, 0.92)';
        ctx.fill();
        strokeInk(ctx, INK.amber, 1.8, 6);

        ctx.beginPath();
        ctx.ellipse(tableCx, tableCy, tableRx, tableRy, 0, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(9, 20, 24, 0.72)';
        ctx.fill();
        strokeInk(ctx, INK.emerald, 1.3, 0);

        // Semicircular Betting Insurance Arc on Baize
        ctx.beginPath();
        ctx.ellipse(tableCx, tableCy - 18, tableRx * 0.68, tableRy * 0.56, 0, 0.15 * Math.PI, 0.85 * Math.PI);
        strokeInk(ctx, 'rgba(242, 244, 248, 0.16)', 1.2, 0);

        // --- DEALER HAND (TOP OF TABLE) ---
        const dealerY = tableCy - tableRy * 0.54;
        const shownDealerCards = resolveState !== null ? resolvedDealerCards : hand.dealerCards;
        const dSpan = (shownDealerCards.length - 1) * 62;
        shownDealerCards.forEach((c, idx) => {
          const cx = tableCx - dSpan * 0.5 + idx * 62;
          drawNocturneCard(
            ctx,
            cx,
            dealerY,
            56,
            78,
            c,
            resolvedDealerTotal > 21 ? INK.crimson : INK.amber,
            false
          );
        });

        drawTechFrame(
          ctx,
          tableCx + Math.max(84, dSpan * 0.5 + 46),
          dealerY - 22,
          136,
          44,
          resolvedDealerTotal > 21 ? INK.crimson : INK.amber
        );
        const badgeCenterX = tableCx + Math.max(84, dSpan * 0.5 + 46) + 68;
        ctx.font = '600 10.5px "IBM Plex Mono", monospace';
        ctx.textAlign = 'center';
        ctx.fillStyle = resolvedDealerTotal > 21 ? INK.crimson : INK.slate;
        ctx.fillText(
          resolvedDealerTotal > 21
            ? 'Dealer busts'
            : hand.dealerHitsUnder17 && resolveState === null
            ? 'Hits under 17'
            : 'Dealer stands',
          badgeCenterX,
          dealerY - 5
        );
        ctx.font = '700 16px "Space Grotesk", sans-serif';
        ctx.fillStyle = resolvedDealerTotal > 21 ? INK.crimson : INK.amber;
        ctx.fillText(
          `${resolveState !== null ? resolvedDealerTotal : hand.dealerScore}`,
          badgeCenterX,
          dealerY + 14
        );

        // --- PLAYER HAND (BOTTOM OF TABLE) ---
        const playerY = tableCy + tableRy * 0.36;
        const displayedCards =
          resolveState !== null
            ? [...hand.startCards, ...hand.shoe.slice(0, committedCount)]
            : hand.startCards;

        const spanW = (displayedCards.length - 1) * 62;
        displayedCards.forEach((c, idx) => {
          const isDealt = idx >= hand.startCards.length;
          const animT = isDealt ? dealFanSpring.value : 1;
          const targetX = tableCx - spanW * 0.5 + idx * 62;
          const shoeOriginX = w * 0.8;
          const cx = shoeOriginX + (targetX - shoeOriginX) * animT;
          const cy = (tableCy - 40) + (playerY - (tableCy - 40)) * animT;
          const rim =
            resolveState === 'WIN'
              ? INK.emerald
              : resolveState === 'BUST'
              ? INK.crimson
              : isDealt
              ? INK.cyan
              : INK.chalk;
          drawNocturneCard(ctx, cx, cy, 58, 82, c, rim, true);
        });

        const shownScore = scoreBlackjack(displayedCards);
        const startHasSoftAce =
          resolveState === null && hand.startCards.some((c) => c.ace) && shownScore <= 21;

        drawTechFrame(
          ctx,
          tableCx - 74,
          playerY + 52,
          148,
          36,
          resolveState === 'WIN'
            ? INK.emerald
            : resolveState === 'BUST'
            ? INK.crimson
            : INK.cyan
        );
        ctx.font = '600 12.5px "IBM Plex Mono", monospace';
        ctx.textAlign = 'center';
        ctx.fillStyle =
          resolveState === 'WIN'
            ? INK.emerald
            : resolveState === 'BUST' || resolveState === 'SHORT'
            ? INK.magenta
            : INK.chalk;

        const badgeLabel =
          resolveState === 'WIN'
            ? `Hand ${shownScore} · Wins`
            : resolveState === 'BUST'
            ? `Hand ${shownScore} · Bust`
            : resolveState === 'SHORT'
            ? `Hand ${shownScore} · Short`
            : startHasSoftAce
            ? 'Your hand: 11 or 1'
            : `Your hand: ${shownScore}`;
        ctx.fillText(badgeLabel, tableCx, playerY + 74);

        // Stacked Casino Chips beside Player Hand
        drawChipStack(ctx, tableCx - tableRx * 0.66, playerY + 12, handIdx + 2, INK.magenta);
        drawChipStack(ctx, tableCx - tableRx * 0.52, playerY + 22, handIdx + 1, INK.amber);

        // --- TRANSPARENT CRYSTAL CARD-COUNTER'S SHOE (RIGHT STAGE) ---
        const shoeX = Math.min(w - 220, w * 0.78);
        const shoeTop = Math.max(76, h * 0.16);
        const slotH = Math.min(54, (h - shoeTop - 92) / 6);
        const shoeW = 148;
        const shoeTotalH = slotH * 6 + 20;

        drawLightPool(ctx, shoeX + shoeW * 0.5, shoeTop + shoeTotalH * 0.4, 130, '36, 230, 248', 0.14);

        // Slanted Crystal Rail Frame
        drawTechFrame(ctx, shoeX, shoeTop, shoeW, shoeTotalH, INK.slate, 'rgba(8, 14, 24, 0.88)', 0);

        ctx.font = '600 11px "IBM Plex Mono", monospace';
        ctx.textAlign = 'center';
        ctx.fillStyle = INK.cyan;
        ctx.fillText('Crystal card shoe', shoeX + shoeW * 0.5, shoeTop - 12);

        // Sliding Cyan Sweep Bracket for N Simultaneous Held Keys!
        if (bracketSpring.value > 0.04) {
          const bh = bracketSpring.value * slotH + 8;
          ctx.beginPath();
          ctx.roundRect(shoeX - 7, shoeTop + 6, shoeW + 14, bh, 5);
          ctx.fillStyle = 'rgba(36, 230, 248, 0.12)';
          ctx.fill();
          strokeInk(ctx, INK.cyan, 2.1, 12);

          // Commit hold progress bar along bracket top
          if (holdCommit > 0 && resolveState === null) {
            const prog = Math.min(1, holdCommit / 0.58);
            ctx.beginPath();
            ctx.moveTo(shoeX - 4, shoeTop + 4);
            ctx.lineTo(shoeX - 4 + (shoeW + 8) * prog, shoeTop + 4);
            strokeInk(ctx, INK.emerald, 2.6, 10);
          }
        }

        // 6 Visible Upcoming Cards in Order (Top = Card #1 drawn first!)
        hand.shoe.forEach((sc, i) => {
          const sy = shoeTop + 10 + i * slotH;
          const claimed = i < liveDraw;
          const isRed = sc.suit === '♥' || sc.suit === '♦';

          ctx.beginPath();
          ctx.roundRect(shoeX + 10, sy + 3, shoeW - 20, slotH - 6, 4);
          ctx.fillStyle = claimed ? 'rgba(20, 36, 52, 0.94)' : 'rgba(11, 16, 26, 0.92)';
          ctx.fill();
          strokeInk(ctx, claimed ? INK.cyan : INK.dim, claimed ? 1.7 : 1.1, claimed ? 6 : 0);

          // Draw index tag (#1..#6)
          ctx.font = '500 10.5px "IBM Plex Mono", monospace';
          ctx.textAlign = 'left';
          ctx.fillStyle = claimed ? INK.cyan : INK.slate;
          ctx.fillText(`+${i + 1}`, shoeX + 20, sy + slotH * 0.5 + 4);

          // Card Rank + Suit
          ctx.font = '700 16px "Space Grotesk", sans-serif';
          ctx.textAlign = 'right';
          ctx.fillStyle = isRed ? INK.magenta : INK.chalk;
          ctx.fillText(`${sc.rank}${sc.suit}`, shoeX + shoeW - 22, sy + slotH * 0.5 + 5);
        });

        ctx.font = '500 11.5px "IBM Plex Mono", monospace';
        ctx.fillStyle = liveDraw > 0 ? INK.cyan : INK.chalkSoft;
        ctx.textAlign = 'center';
        ctx.fillText(
          liveDraw > 0
            ? `Sweeping ${liveDraw} card${liveDraw > 1 ? 's' : ''}...`
            : 'Hold 1 to 6 keys',
          shoeX + shoeW * 0.5,
          shoeTop + shoeTotalH + 22
        );

        drawStageDiamonds(ctx, w - 42, 34, HANDS.length, handIdx, INK.emerald);

        let captionText = '';
        if (resolveState === 'WIN') {
          captionText = 'Hand won. Clearing the table for the next deal.';
        } else if (resolveState === 'BUST') {
          captionText = 'Over 21. Resetting the hand.';
        } else if (resolveState === 'SHORT') {
          captionText = 'Short of the dealer. Resetting the hand.';
        } else if (holdCommit > 0 && liveDraw > 0) {
          captionText = `Keep holding to draw ${liveDraw} card${liveDraw > 1 ? 's' : ''} from the shoe.`;
        } else if (handIdx === 0) {
          captionText = 'Hold as many keys as cards you want to draw, then hold steady to deal.';
        } else if (handIdx === 1) {
          captionText = 'Aces count as 11 or 1. Draw enough cards to beat 20 without busting.';
        } else {
          captionText = 'The dealer must hit under 17 using whatever cards you leave in the shoe.';
        }

        drawStageCaption(ctx, w, h, captionText, {
          color:
            resolveState === 'WIN'
              ? INK.emerald
              : resolveState === 'BUST' || resolveState === 'SHORT'
              ? INK.magenta
              : liveDraw > 0
              ? INK.cyan
              : INK.chalkSoft,
          accent:
            resolveState === 'WIN'
              ? 'rgba(52, 232, 158, 0.45)'
              : resolveState === 'BUST' || resolveState === 'SHORT'
              ? 'rgba(255, 51, 133, 0.45)'
              : null,
          yOffset: 16,
        });
      },

      getPianoSpec() {
        return {
          range: [48, 72],
          showCount: true,
          rightNote: 'Ace = 1 or 11 · Dealer 17',
        };
      },

      destroy() {},
    };
  },
};

function drawNocturneCard(ctx, cx, cy, w, h, card, rimColor, glowActive) {
  const x = cx - w * 0.5;
  const y = cy - h * 0.5;
  const isRed = card.suit === '♥' || card.suit === '♦';

  // Cast shadow
  ctx.fillStyle = 'rgba(0, 0, 0, 0.55)';
  ctx.beginPath();
  ctx.roundRect(x + 3, y + 5, w, h, 5);
  ctx.fill();

  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 5);
  ctx.fillStyle = '#0D1320';
  ctx.fill();
  strokeInk(ctx, rimColor, glowActive ? 1.8 : 1.4, glowActive ? 7 : 0);

  // Inner pinstripe border
  ctx.beginPath();
  ctx.roundRect(x + 4, y + 4, w - 8, h - 8, 3);
  strokeInk(ctx, 'rgba(242, 244, 248, 0.14)', 1.0, 0);

  ctx.fillStyle = isRed ? INK.magenta : INK.chalk;
  ctx.font = '700 14px "Space Grotesk", sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(card.rank, x + 8, y + 19);

  ctx.font = '700 22px "Space Grotesk", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(card.suit, cx, cy + 12);
}

function drawChipStack(ctx, cx, cy, count, color) {
  for (let i = 0; i < count; i++) {
    const y = cy - i * 6;
    ctx.beginPath();
    ctx.ellipse(cx, y, 16, 7, 0, 0, Math.PI * 2);
    ctx.fillStyle = '#0B101B';
    ctx.fill();
    strokeInk(ctx, color, 1.5, i === count - 1 ? 6 : 0);
  }
}
