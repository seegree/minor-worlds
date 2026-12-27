// engine/lineArt.js — "Nocturne Instrument Cinema" High-Craft Dark-Vector Engine (v2)
// Solves BOTH Anthology Cohesiveness and Per-World Design Variety:
//   - Deep obsidian stage (#05070C), soft multi-stop atmospheric light pools, smooth translucent
//     volumetric washes, inset architectural double-contours, and critically-damped spring motion.
//   - Strictly ZERO jarring hatch-stripe grids, ZERO flat programmer boxes, ZERO dust motes.

export const INK = {
  void: '#05070C',
  abyss: '#090D16',
  chalk: '#F2F4F8',
  chalkSoft: 'rgba(242, 244, 248, 0.76)',
  chalkDim: 'rgba(242, 244, 248, 0.34)',
  slate: '#5C667D',
  dim: '#262D3D',
  faint: '#151A26',
  cyan: '#24E6F8',
  cyanWash: 'rgba(36, 230, 248, 0.12)',
  magenta: '#FF3385',
  magentaWash: 'rgba(255, 51, 133, 0.13)',
  amber: '#FFB038',
  amberWash: 'rgba(255, 176, 56, 0.15)',
  emerald: '#34E89E',
  emeraldWash: 'rgba(52, 232, 158, 0.13)',
  crimson: '#FF4A4A',
  gold: '#F5C451',
};

export function seeded(seed) {
  const x = Math.sin(seed * 127.1 + 311.7) * 43758.5453123;
  return x - Math.floor(x);
}

export function clamp(v, lo, hi) {
  return Math.max(lo, Math.min(hi, v));
}

export function lerp(a, b, t) {
  return a + (b - a) * t;
}

// Smooth critically-damped 1D spring for tactile, non-robotic motion in every world
export class SmoothSpring {
  constructor(initial = 0, stiffness = 170, damping = 20) {
    this.value = initial;
    this.target = initial;
    this.vel = 0;
    this.stiffness = stiffness;
    this.damping = damping;
  }

  snap(v) {
    this.value = v;
    this.target = v;
    this.vel = 0;
  }

  kick(impulse) {
    this.vel += impulse;
  }

  update(dt) {
    const step = Math.min(dt, 0.05);
    const acc = (this.target - this.value) * this.stiffness - this.vel * this.damping;
    this.vel += acc * step;
    this.value += this.vel * step;
    return this.value;
  }
}

// Paint deep obsidian backdrop with subtle radial atmospheric spotlight
export function paintStageBackdrop(ctx, w, h, opts = {}) {
  const {
    bg = INK.void,
    spotX = w * 0.5,
    spotY = h * 0.48,
    spotR = Math.max(w, h) * 0.62,
    spotColor = 'rgba(36, 54, 88, 0.24)',
  } = opts;

  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  const grad = ctx.createRadialGradient(spotX, spotY, 12, spotX, spotY, spotR);
  grad.addColorStop(0, spotColor);
  grad.addColorStop(1, 'rgba(5, 7, 12, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);
}

// Soft radial glow pool behind relics, lanterns, magma cores, or active pieces
export function drawLightPool(ctx, cx, cy, radius, rgbCsv = '255, 176, 56', peakAlpha = 0.22) {
  if (radius <= 1) return;
  const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, radius);
  g.addColorStop(0, `rgba(${rgbCsv}, ${peakAlpha})`);
  g.addColorStop(0.5, `rgba(${rgbCsv}, ${peakAlpha * 0.38})`);
  g.addColorStop(1, `rgba(${rgbCsv}, 0)`);
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(cx, cy, radius, 0, Math.PI * 2);
  ctx.fill();
}

// Crisp luminous ink stroke on dark background
export function strokeInk(ctx, color, width = 1.6, glow = 0) {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  if (glow > 0) {
    ctx.shadowColor = color;
    ctx.shadowBlur = glow;
  }
  ctx.stroke();
  ctx.restore();
}

// Clean luminous translucent volume fill + crisp rim (replaces ugly diagonal hatch stripes!)
export function fillLuminousShape(ctx, opts = {}) {
  const {
    cx = 0,
    cy = 0,
    radius = 60,
    strokeColor = INK.amber,
    innerRgb = '255, 176, 56',
    coreAlpha = 0.28,
    edgeAlpha = 0.06,
    lineWidth = 1.8,
    glow = 10,
  } = opts;

  const grad = ctx.createRadialGradient(cx, cy, radius * 0.08, cx, cy, radius);
  grad.addColorStop(0, `rgba(${innerRgb}, ${coreAlpha})`);
  grad.addColorStop(1, `rgba(${innerRgb}, ${edgeAlpha})`);
  ctx.fillStyle = grad;
  ctx.fill();

  strokeInk(ctx, strokeColor, lineWidth, glow);
}

// Organic undulating horizontal contour line
export function traceStrataCurve(ctx, x0, x1, baseY, amp = 7, seed = 1, segments = 32) {
  ctx.beginPath();
  for (let i = 0; i <= segments; i++) {
    const t = i / segments;
    const x = x0 + (x1 - x0) * t;
    const y = strataYAt(x, x0, x1, baseY, amp, seed);
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
}

export function strataYAt(x, x0, x1, baseY, amp = 7, seed = 1) {
  const t = (x - x0) / Math.max(1, x1 - x0);
  return (
    baseY +
    Math.sin(t * Math.PI * 3.2 + seed * 1.7) * amp * 0.65 +
    Math.cos(t * Math.PI * 7.1 + seed * 3.1) * amp * 0.35
  );
}

// Architectural framed plaque with corner ticks (for elegant diegetic signage)
export function drawTechFrame(ctx, x, y, w, h, strokeColor = INK.dim, fillWash = 'rgba(9, 13, 22, 0.82)', glow = 0) {
  ctx.beginPath();
  ctx.rect(x, y, w, h);
  if (fillWash) {
    ctx.fillStyle = fillWash;
    ctx.fill();
  }
  strokeInk(ctx, strokeColor, 1.3, glow);

  const tk = 5;
  ctx.beginPath();
  ctx.moveTo(x - 2, y + tk);
  ctx.lineTo(x - 2, y - 2);
  ctx.lineTo(x + tk, y - 2);
  ctx.moveTo(x + w + 2, y + h - tk);
  ctx.lineTo(x + w + 2, y + h + 2);
  ctx.lineTo(x + w - tk, y + h + 2);
  strokeInk(ctx, strokeColor, 1.2, 0);
}

// Commensurate bottom stage caption & instructions (auto-scaled so 640x400 and 1280x800 never clip!)
export function drawStageCaption(ctx, w, h, text, opts = {}) {
  if (!text) return;
  const { color = INK.chalkSoft, accent = null, yOffset = 18 } = opts;
  const str = String(text);
  const maxTextW = Math.max(220, w - 48);
  const fontSize = Math.min(12, Math.max(9.5, maxTextW / Math.max(36, str.length * 0.62)));

  ctx.save();
  ctx.font = `500 ${fontSize.toFixed(1)}px "IBM Plex Mono", monospace`;
  const measuredW = Math.min(maxTextW, ctx.measureText(str).width + 26);
  const y = h - yOffset;
  const pillH = Math.round(fontSize + 10);

  ctx.beginPath();
  ctx.roundRect(w * 0.5 - measuredW * 0.5, y - pillH * 0.5, measuredW, pillH, 5);
  ctx.fillStyle = 'rgba(5, 7, 12, 0.84)';
  ctx.fill();
  strokeInk(ctx, accent || 'rgba(92, 102, 125, 0.34)', 1.0, 0);

  ctx.fillStyle = color;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(str, w * 0.5, y + 0.5);
  ctx.restore();
}

// Subtle top-left stage header (reserves top-right cleanly for drawStageDiamonds)
export function drawStageHeader(ctx, x, y, text, color = INK.chalkSoft) {
  if (!text) return;
  ctx.save();
  ctx.font = '500 11px "IBM Plex Mono", monospace';
  ctx.fillStyle = color;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(String(text), x, y);
  ctx.restore();
}

// Diegetic Stage Progress Diamonds (Top-Right corner standard across worlds)
export function drawStageDiamonds(ctx, rightX, topY, total, currentIdx, accent = INK.amber) {
  for (let i = 0; i < total; i++) {
    const dx = rightX - (total - 1 - i) * 20;
    const dy = topY;
    ctx.beginPath();
    ctx.moveTo(dx, dy - 5);
    ctx.lineTo(dx + 5, dy);
    ctx.lineTo(dx, dy + 5);
    ctx.lineTo(dx - 5, dy);
    ctx.closePath();
    if (i < currentIdx) {
      ctx.fillStyle = accent;
      ctx.fill();
    }
    strokeInk(ctx, i <= currentIdx ? accent : INK.slate, 1.4, i === currentIdx ? 6 : 0);
  }
}

// Hand-inked coiled logarithmic ammonite fossil inside a glowing magenta diamond
export function drawRelicDiamond(ctx, cx, cy, r, pulse = 0) {
  const dr = r * 1.45 + pulse;
  drawLightPool(ctx, cx, cy, dr * 2.1, '255, 51, 133', 0.18);

  ctx.beginPath();
  ctx.moveTo(cx, cy - dr);
  ctx.lineTo(cx + dr, cy);
  ctx.lineTo(cx, cy + dr);
  ctx.lineTo(cx - dr, cy);
  ctx.closePath();
  ctx.fillStyle = INK.magentaWash;
  ctx.fill();
  strokeInk(ctx, INK.magenta, 1.8, 10);

  ctx.beginPath();
  const turns = 2.65 * Math.PI * 2;
  const steps = 46;
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const a = t * turns;
    const rad = 1.5 + Math.pow(t, 1.35) * (r * 0.72);
    const px = cx + Math.cos(a) * rad;
    const py = cy + Math.sin(a) * rad;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  strokeInk(ctx, INK.magenta, 1.45, 5);

  ctx.beginPath();
  for (let j = 18; j <= steps; j += 4) {
    const t1 = j / steps;
    const t0 = Math.max(0, t1 - 0.24);
    const a = t1 * turns;
    const r1 = 1.5 + Math.pow(t1, 1.35) * (r * 0.72);
    const r0 = 1.5 + Math.pow(t0, 1.35) * (r * 0.72);
    ctx.moveTo(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0);
    ctx.lineTo(cx + Math.cos(a) * r1, cy + Math.sin(a) * r1);
  }
  strokeInk(ctx, INK.magenta, 1.0, 0);
}

// Scientific Left-Margin Depth Scale (0 .. -500m)
export function drawDepthScale(ctx, x, ySurface, layerH, numLayers, drillY) {
  const yBottom = ySurface + layerH * numLayers;

  ctx.beginPath();
  ctx.moveTo(x, ySurface);
  ctx.lineTo(x, yBottom);
  strokeInk(ctx, INK.chalkSoft, 1.4, 0);

  ctx.font = '500 11px "IBM Plex Mono", monospace';
  ctx.textAlign = 'right';
  ctx.textBaseline = 'middle';

  for (let d = 0; d <= numLayers; d++) {
    const y = ySurface + d * layerH;
    ctx.beginPath();
    ctx.moveTo(x - 8, y);
    ctx.lineTo(x, y);
    strokeInk(ctx, INK.chalkSoft, 1.3, 0);

    ctx.fillStyle = INK.chalkSoft;
    ctx.fillText(d === 0 ? '0' : `-${d * 100}`, x - 12, y);

    if (d < numLayers) {
      const midY = y + layerH * 0.5;
      ctx.beginPath();
      ctx.moveTo(x - 4, midY);
      ctx.lineTo(x, midY);
      strokeInk(ctx, INK.slate, 1.0, 0);
    }
  }

  if (drillY !== null && drillY >= ySurface) {
    ctx.beginPath();
    ctx.moveTo(x + 3, drillY);
    ctx.lineTo(x + 10, drillY - 4);
    ctx.lineTo(x + 10, drillY + 4);
    ctx.closePath();
    ctx.fillStyle = INK.cyan;
    ctx.fill();
  }
}

// Precision Radial Protractor Arc + Hot-Magenta Equilibrium Chevrons
export function drawEquilibriumArc(ctx, cx, cy, radius, isBottom = false) {
  const baseAngle = isBottom ? Math.PI * 0.5 : -Math.PI * 0.5;
  const spread = 0.62;
  const ticks = 14;

  ctx.beginPath();
  for (let i = -ticks / 2; i <= ticks / 2; i++) {
    if (i === 0) continue;
    const a = baseAngle + (i / (ticks / 2)) * spread;
    const r0 = radius;
    const r1 = radius + (i % 2 === 0 ? 9 : 5);
    ctx.moveTo(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0);
    ctx.lineTo(cx + Math.cos(a) * r1, cy + Math.sin(a) * r1);
  }
  strokeInk(ctx, INK.chalkSoft, 1.4, 0);

  const dir = isBottom ? 1 : -1;
  const tipY = cy + dir * (radius + 2);
  const baseTriY = cy + dir * (radius + 14);

  ctx.beginPath();
  ctx.moveTo(cx, tipY);
  ctx.lineTo(cx - 6, baseTriY);
  ctx.lineTo(cx + 6, baseTriY);
  ctx.closePath();
  strokeInk(ctx, INK.magenta, 1.8, 8);

  ctx.beginPath();
  ctx.moveTo(cx - 24, cy + dir * (radius - 2));
  ctx.lineTo(cx - 10, cy + dir * (radius - 2));
  ctx.moveTo(cx + 10, cy + dir * (radius - 2));
  ctx.lineTo(cx + 24, cy + dir * (radius - 2));
  ctx.moveTo(cx, cy + dir * (radius - 16));
  ctx.lineTo(cx, cy + dir * (radius - 4));
  strokeInk(ctx, INK.magenta, 1.6, 6);
}

// ===========================================================================
// Universal Live Mini-Piano Dock (Dedicated Bottom Strip)
// Teaches shapes, directions, distances, zones, and touch visually without
// requiring note names or music theory jargon.
// ===========================================================================

const _BLACK_PCS = new Set([1, 3, 6, 8, 10]);
function _isBlackNote(n) {
  return _BLACK_PCS.has(((n % 12) + 12) % 12);
}

const _DEFAULT_OCT_WHITE_POS = [0.0, 0.5, 1.0, 1.5, 2.0, 3.0, 3.5, 4.0, 4.5, 5.0, 5.5, 6.0];
function _physPos(n) {
  return Math.floor(n / 12) * 7 + _DEFAULT_OCT_WHITE_POS[((n % 12) + 12) % 12];
}

export function buildDefaultPianoSpec(worldDef, frame) {
  const ch = worldDef?.chapter || 0;
  const spec = { range: [48, 72] };
  if (ch === 4) {
    spec.range = [48, 72];
    const arrows = {};
    for (const base of [48, 60]) {
      arrows[base + 1] = '↖';
      arrows[base + 3] = '↗';
      arrows[base + 0] = '↙';
      arrows[base + 2] = '↘';
    }
    spec.arrows = arrows;
  } else if (ch === 5) {
    const anchor = frame?.octaveAnchorC ?? 60;
    const labels = {};
    const whites = [0, 2, 4, 5, 7, 9, 11, 12];
    whites.forEach((off, i) => {
      labels[anchor + off] = String(i + 1);
    });
    spec.range = [48, 72];
    spec.keyLabels = labels;
  } else if (ch === 6) {
    spec.showCount = true;
  } else if (ch === 7) {
    if (frame?.sortedNotes?.length >= 2) {
      spec.spanPair = [frame.sortedNotes[0], frame.sortedNotes[frame.sortedNotes.length - 1]];
    }
  } else if (ch === 8) {
    spec.mirrorAxis = frame?.mirrorAxisD ?? 62;
  } else if (ch === 9) {
    spec.showVelocity = true;
  } else if (ch === 12) {
    spec.splitNote = 60;
  }
  return spec;
}

export function drawPianoDock(ctx, w, h, dockH = 74, frame = null, spec = {}) {
  const y0 = h - dockH;
  const range = spec.range || [48, 72];
  const minN = range[0];
  const maxN = range[1];
  const hasMidi = Boolean(frame?.hasHardwareMidi);
  const latchOn = Boolean(frame?.latchMode);
  const latchedSet = frame?.latchedNotes || new Set();
  const heldMap = frame?.heldNotes || new Map();

  // Dock backdrop & crisp top divider
  ctx.save();
  ctx.fillStyle = '#050810';
  ctx.fillRect(0, y0, w, dockH);
  ctx.beginPath();
  ctx.moveTo(0, y0 + 0.5);
  ctx.lineTo(w, y0 + 0.5);
  strokeInk(ctx, 'rgba(92, 102, 125, 0.5)', 1.0, 0);

  // Sleek hold progress bar along top edge of dock when holding to lock/cast
  if (spec.holdProgress && spec.holdProgress > 0.01) {
    const p = Math.max(0, Math.min(1, spec.holdProgress));
    const col = spec.holdColor || INK.cyan;
    ctx.fillStyle = col;
    ctx.fillRect(0, y0, w * p, 2.5);
  }

  // Side control wings
  const compact = w < 760;
  const sideW = compact ? 102 : 148;
  const padX = compact ? 10 : 18;
  const pillH = 22;

  // Left wing: Latch toggle [L] + Held count or clickable Velocity readout
  const leftOnlyLatch = frame?.latchScope === 'left';
  const latchRect = { x: padX, y: y0 + 10, w: compact ? 92 : 122, h: pillH };
  ctx.beginPath();
  ctx.roundRect(latchRect.x, latchRect.y, latchRect.w, latchRect.h, 4);
  ctx.fillStyle = latchOn ? 'rgba(255, 176, 56, 0.22)' : 'rgba(14, 19, 30, 0.92)';
  ctx.fill();
  strokeInk(ctx, latchOn ? INK.amber : 'rgba(92, 102, 125, 0.5)', latchOn ? 1.4 : 1.0, latchOn ? 5 : 0);
  ctx.font = `600 ${compact ? 8.5 : 9.5}px "IBM Plex Mono", monospace`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = latchOn ? INK.amber : INK.chalkSoft;
  const latchText = latchOn
    ? leftOnlyLatch
      ? 'LATCH L [L]: ON'
      : 'LATCH [L]: ON'
    : leftOnlyLatch
      ? 'LATCH L [L]'
      : 'LATCH [L]';
  ctx.fillText(latchText, latchRect.x + latchRect.w * 0.5, latchRect.y + pillH * 0.5 + 0.5);

  let clearRect = null;
  let touchRect = null;
  if (latchedSet.size > 0) {
    clearRect = { x: padX, y: y0 + 38, w: compact ? 92 : 122, h: 20 };
    ctx.beginPath();
    ctx.roundRect(clearRect.x, clearRect.y, clearRect.w, clearRect.h, 4);
    ctx.fillStyle = 'rgba(255, 51, 133, 0.14)';
    ctx.fill();
    strokeInk(ctx, INK.magenta, 1.0, 0);
    ctx.fillStyle = INK.magenta;
    ctx.font = `600 ${compact ? 8.5 : 9}px "IBM Plex Mono", monospace`;
    ctx.fillText(`CLEAR [P] (${latchedSet.size})`, clearRect.x + clearRect.w * 0.5, clearRect.y + 10.5);
  } else if (spec.showVelocity) {
    const tier = frame?.qwertyTouchOverride || frame?.lastDynamicTier || 'mf';
    const label = tier === 'p' ? 'SOFT' : tier === 'f' ? 'HARD' : 'MED';
    const col = tier === 'p' ? INK.cyan : tier === 'f' ? INK.magenta : INK.amber;
    touchRect = { x: padX, y: y0 + 37, w: compact ? 92 : 122, h: 20 };
    ctx.beginPath();
    ctx.roundRect(touchRect.x, touchRect.y, touchRect.w, touchRect.h, 4);
    ctx.fillStyle = 'rgba(14, 19, 30, 0.92)';
    ctx.fill();
    strokeInk(ctx, col, frame?.qwertyTouchOverride || frame?.softArmed ? 1.4 : 0.9, 0);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = `600 ${compact ? 8.5 : 9}px "IBM Plex Mono", monospace`;
    ctx.fillStyle = col;
    const pinned = frame?.qwertyTouchOverride ? ' ★' : frame?.softArmed ? ' ·' : '';
    ctx.fillText(`TOUCH: ${label}${pinned}`, touchRect.x + touchRect.w * 0.5, touchRect.y + 10.5);
    if (!hasMidi && !compact) {
      ctx.textAlign = 'left';
      ctx.fillStyle = INK.slate;
      ctx.font = '500 8px "IBM Plex Mono", monospace';
      ctx.fillText('Space=Soft · Shift=Hard', padX, y0 + 64);
    }
  } else if (spec.showCount || heldMap.size > 0) {
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.font = `600 ${compact ? 9 : 10}px "IBM Plex Mono", monospace`;
    ctx.fillStyle = heldMap.size > 0 ? INK.cyan : INK.slate;
    ctx.fillText(`HELD: ${heldMap.size}`, padX, y0 + 48);
  } else if (spec.leftNote) {
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.font = `500 ${compact ? 8.5 : 9}px "IBM Plex Mono", monospace`;
    ctx.fillStyle = INK.slate;
    ctx.fillText(spec.leftNote, padX, y0 + 48);
  }

  // Right wing: Toggle strip [K] + mode/note legend
  const toggleRect = { x: w - padX - (compact ? 78 : 96), y: y0 + 10, w: compact ? 78 : 96, h: pillH };
  ctx.beginPath();
  ctx.roundRect(toggleRect.x, toggleRect.y, toggleRect.w, toggleRect.h, 4);
  ctx.fillStyle = 'rgba(14, 19, 30, 0.92)';
  ctx.fill();
  strokeInk(ctx, 'rgba(92, 102, 125, 0.5)', 1.0, 0);
  ctx.font = `600 ${compact ? 9 : 10}px "IBM Plex Mono", monospace`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = INK.chalkSoft;
  ctx.fillText('HIDE [K]', toggleRect.x + toggleRect.w * 0.5, toggleRect.y + pillH * 0.5 + 0.5);

  ctx.textAlign = 'right';
  ctx.textBaseline = 'middle';
  ctx.font = `500 ${compact ? 8.5 : 9}px "IBM Plex Mono", monospace`;
  if (spec.rightNote) {
    ctx.fillStyle = INK.chalkSoft;
    ctx.fillText(spec.rightNote, w - padX, y0 + 44);
  } else if (!hasMidi) {
    ctx.fillStyle = INK.slate;
    ctx.fillText(compact ? 'QWERTY keys' : 'Esc: Menu · ⌫: Reset', w - padX, y0 + 44);
  } else {
    ctx.fillStyle = INK.cyan;
    ctx.fillText('MIDI LIVE', w - padX, y0 + 44);
  }

  // Center Piano Keyboard Area
  const whites = [];
  const blacks = [];
  for (let n = minN; n <= maxN; n++) {
    if (_isBlackNote(n)) blacks.push(n);
    else whites.push(n);
  }

  const maxKbW = Math.max(220, w - sideW * 2 - padX * 2 - 12);
  const targetKbW = Math.min(maxKbW, whites.length * (compact ? 26 : 36));
  const kbX = Math.round((w - targetKbW) * 0.5);
  const hasZones = Array.isArray(spec.zones) && spec.zones.length > 0;
  const topSpace = hasZones || spec.spanPair || spec.splitNote !== undefined ? 17 : 9;
  const kbY = y0 + topSpace;
  const kbH = Math.max(38, dockH - topSpace - 7);
  const wkW = targetKbW / Math.max(1, whites.length);
  const bkW = wkW * 0.62;
  const bkH = kbH * 0.6;

  // Map each MIDI note -> center X and rectangle
  const keyRects = new Map();
  whites.forEach((n, idx) => {
    keyRects.set(n, { x: kbX + idx * wkW, y: kbY, w: wkW, h: kbH, cx: kbX + (idx + 0.5) * wkW, black: false });
  });
  blacks.forEach((n) => {
    const leftW = keyRects.get(n - 1);
    const rightW = keyRects.get(n + 1);
    let cx = kbX;
    if (leftW && rightW) cx = (leftW.x + leftW.w + rightW.x) * 0.5;
    else if (leftW) cx = leftW.x + leftW.w;
    else if (rightW) cx = rightW.x;
    keyRects.set(n, { x: cx - bkW * 0.5, y: kbY, w: bkW, h: bkH, cx, black: true });
  });

  // Lookup highlight entries by MIDI note
  const hlMap = new Map();
  if (Array.isArray(spec.highlights)) {
    for (const hl of spec.highlights) {
      if (hl && hl.note !== undefined) hlMap.set(hl.note, hl);
    }
  }
  const arrowMap = spec.arrows || {};
  const labelMap = spec.keyLabels || {};

  // Draw optional zone brackets above the keyboard
  if (hasZones) {
    ctx.font = `600 ${compact ? 7.5 : 8.5}px "IBM Plex Mono", monospace`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'bottom';
    for (const z of spec.zones) {
      const r0 = keyRects.get(z.fromNote);
      const r1 = keyRects.get(z.toNote);
      if (!r0 || !r1) continue;
      const xL = Math.min(r0.x, r1.x) + 1;
      const xR = Math.max(r0.x + r0.w, r1.x + r1.w) - 1;
      const col = z.color || INK.cyan;
      ctx.beginPath();
      ctx.moveTo(xL, kbY - 2);
      ctx.lineTo(xL, kbY - 5);
      ctx.lineTo(xR, kbY - 5);
      ctx.lineTo(xR, kbY - 2);
      strokeInk(ctx, col, 1.3, 0);
      ctx.fillStyle = col;
      ctx.fillText(z.label || '', (xL + xR) * 0.5, kbY - 6);
    }
  }

  // Draw white keys first
  for (const n of whites) {
    const kr = keyRects.get(n);
    const held = heldMap.has(n);
    const latched = latchedSet.has(n);
    const hl = hlMap.get(n);
    const fill = held
      ? 'rgba(0, 229, 255, 0.36)'
      : hl?.fill || (hl?.color ? 'rgba(20, 32, 48, 0.96)' : '#141B29');
    const border = held
      ? INK.cyan
      : hl?.color || 'rgba(130, 148, 178, 0.48)';

    ctx.beginPath();
    ctx.roundRect(kr.x + 0.75, kr.y, kr.w - 1.5, kr.h, [0, 0, 3, 3]);
    ctx.fillStyle = fill;
    ctx.fill();
    strokeInk(ctx, border, held || hl ? 1.5 : 0.9, held ? 6 : 0);

    // QWERTY cap (strictly hidden when hardware MIDI is plugged in)
    const qcap = !hasMidi ? frame?.noteToQwerty?.(n) || '' : '';
    if (qcap && wkW >= 15) {
      ctx.font = `500 ${wkW >= 24 ? 8 : 7}px "IBM Plex Mono", monospace`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'bottom';
      ctx.fillStyle = held ? INK.chalk : 'rgba(165, 180, 208, 0.65)';
      ctx.fillText(qcap, kr.cx, kr.y + kr.h - 2);
    }

    // Optional key label or directional arrow on white key
    const arrow = arrowMap[n];
    const kl = labelMap[n];
    const centerY = kr.y + (qcap ? kr.h * 0.64 : kr.h * 0.72);
    if (arrow) {
      ctx.font = `700 ${Math.max(10, Math.min(13, wkW * 0.46))}px "IBM Plex Mono", monospace`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = held ? INK.chalk : hl?.color || INK.cyan;
      ctx.fillText(arrow, kr.cx, centerY);
    } else if (kl) {
      ctx.font = `700 ${Math.max(8.5, Math.min(10.5, wkW * 0.38))}px "IBM Plex Mono", monospace`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = held ? INK.chalk : hl?.color || INK.chalkSoft;
      ctx.fillText(kl, kr.cx, centerY);
    } else if (hl?.dot !== false && hl?.color) {
      ctx.beginPath();
      ctx.arc(kr.cx, centerY - 2, Math.max(3, Math.min(4.8, wkW * 0.16)), 0, Math.PI * 2);
      ctx.fillStyle = hl.color;
      ctx.fill();
    }

    // Small amber latch pin if note is latched
    if (latched) {
      ctx.beginPath();
      ctx.arc(kr.cx, kr.y + 5, 2.4, 0, Math.PI * 2);
      ctx.fillStyle = INK.amber;
      ctx.fill();
    }
  }

  // Draw raised black keys on top
  for (const n of blacks) {
    const kr = keyRects.get(n);
    const held = heldMap.has(n);
    const latched = latchedSet.has(n);
    const hl = hlMap.get(n);
    const fill = held
      ? 'rgba(0, 229, 255, 0.78)'
      : hl?.color
        ? '#1A2438'
        : '#080B12';
    const border = held
      ? INK.chalk
      : hl?.color || 'rgba(130, 148, 178, 0.6)';

    ctx.beginPath();
    ctx.roundRect(kr.x, kr.y, kr.w, kr.h, [0, 0, 2.5, 2.5]);
    ctx.fillStyle = fill;
    ctx.fill();
    strokeInk(ctx, border, held || hl ? 1.5 : 0.9, held ? 6 : 0);

    const arrow = arrowMap[n];
    const kl = labelMap[n];
    const qcap = !hasMidi ? frame?.noteToQwerty?.(n) || '' : '';

    if (arrow) {
      ctx.font = `700 ${Math.max(8.5, Math.min(11, bkW * 0.58))}px "IBM Plex Mono", monospace`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = held ? '#050810' : hl?.color || INK.amber;
      ctx.fillText(arrow, kr.cx, kr.y + kr.h * 0.42);
    } else if (kl) {
      ctx.font = `700 8px "IBM Plex Mono", monospace`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = held ? '#050810' : hl?.color || INK.amber;
      ctx.fillText(kl, kr.cx, kr.y + kr.h * 0.4);
    } else if (hl?.dot !== false && hl?.color) {
      ctx.beginPath();
      ctx.arc(kr.cx, kr.y + kr.h * 0.4, Math.max(2.6, Math.min(4, bkW * 0.2)), 0, Math.PI * 2);
      ctx.fillStyle = hl.color;
      ctx.fill();
    }

    if (qcap && bkW >= 12) {
      ctx.font = '500 7px "IBM Plex Mono", monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'bottom';
      ctx.fillStyle = held ? '#050810' : 'rgba(180, 194, 218, 0.72)';
      ctx.fillText(qcap, kr.cx, kr.y + kr.h - 2);
    }

    if (latched) {
      ctx.beginPath();
      ctx.arc(kr.cx, kr.y + 4, 2.1, 0, Math.PI * 2);
      ctx.fillStyle = INK.amber;
      ctx.fill();
    }
  }

  // Optional symmetry mirror axis line (no note name!)
  if (spec.mirrorAxis !== undefined && keyRects.has(spec.mirrorAxis)) {
    const mr = keyRects.get(spec.mirrorAxis);
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(mr.cx, kbY - 5);
    ctx.lineTo(mr.cx, kbY + kbH + 2);
    strokeInk(ctx, '#F05E54', 2.0, 6);
    ctx.font = '600 8px "IBM Plex Mono", monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'bottom';
    ctx.fillStyle = '#F05E54';
    ctx.fillText('FOLD', mr.cx, kbY - 6);
    ctx.restore();
  }

  // Optional left/right hand split divider
  if (spec.splitNote !== undefined && keyRects.has(spec.splitNote)) {
    const sr = keyRects.get(spec.splitNote);
    const sx = sr.x;
    ctx.save();
    ctx.setLineDash([3, 3]);
    ctx.beginPath();
    ctx.moveTo(sx, kbY - 4);
    ctx.lineTo(sx, kbY + kbH + 2);
    strokeInk(ctx, INK.amber, 1.5, 0);
    ctx.setLineDash([]);
    ctx.font = '600 7.5px "IBM Plex Mono", monospace';
    ctx.textBaseline = 'bottom';
    ctx.textAlign = 'right';
    ctx.fillStyle = INK.cyan;
    ctx.fillText('LEFT HAND', sx - 6, kbY - 4);
    ctx.textAlign = 'left';
    ctx.fillStyle = INK.amber;
    ctx.fillText('RIGHT HAND', sx + 6, kbY - 4);
    ctx.restore();
  }

  // Optional Vernier span caliper bracket above 2 keys
  if (Array.isArray(spec.spanPair) && spec.spanPair.length === 2) {
    const rA = keyRects.get(spec.spanPair[0]);
    const rB = keyRects.get(spec.spanPair[1]);
    if (rA && rB) {
      const xL = Math.min(rA.cx, rB.cx);
      const xR = Math.max(rA.cx, rB.cx);
      const spanVal =
        spec.spanLabel !== undefined
          ? String(spec.spanLabel)
          : String(Math.round(Math.abs(_physPos(spec.spanPair[1]) - _physPos(spec.spanPair[0])) * 2) / 2);
      ctx.beginPath();
      ctx.moveTo(xL, kbY - 1);
      ctx.lineTo(xL, kbY - 6);
      ctx.lineTo(xR, kbY - 6);
      ctx.lineTo(xR, kbY - 1);
      strokeInk(ctx, spec.spanColor || INK.cyan, 1.5, 4);
      ctx.font = '600 8.5px "IBM Plex Mono", monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'bottom';
      ctx.fillStyle = spec.spanColor || INK.cyan;
      ctx.fillText(`SPAN ${spanVal}`, (xL + xR) * 0.5, kbY - 7);
    }
  }

  ctx.restore();
  return { latchRect, toggleRect, clearRect, touchRect };
}
