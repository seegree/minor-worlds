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
