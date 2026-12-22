// render-kit.js — the painter's kit every renderer shares: the palette, shape helpers (rounded
// rectangles, polygons, letter-spaced type), deterministic texture noise, a few materials (brass,
// parchment, oak, steel) and the vector glyphs the game reuses everywhere — the three lock symbols
// (lighthouse, anchor, compass), the constellation figures and the three items for the satchel.
// Nothing here knows about the game: it draws, in logical 1280×720 pixels.

export const PALETTE = {
  night: '#06080c',
  ceiling: ['#0c1016', '#1a212a'],
  wall: ['#1a2531', '#2e3b49'],
  floor: ['#2f2824', '#161210'],
  beam: '#2a1f16',
  beamFace: '#3c2c1f',
  oak: '#6a4a2e',
  oakLight: '#946d46',
  oakDark: '#3c2818',
  walnut: ['#3a2719', '#22150e'],
  brass: '#c9a24a',
  brassLight: '#f3dc8a',
  brassMid: '#a9823a',
  brassDark: '#6e521c',
  iron: '#3a3f47',
  ironLight: '#7b838e',
  ironDark: '#20242a',
  steel: ['#5c6f70', '#3b4a4a', '#252f30'],
  parchment: '#e8d6a8',
  parchmentMid: '#dcc48f',
  parchmentDark: '#b99a62',
  parchmentEdge: '#8d6c3e',
  ink: '#2a3556',
  inkSoft: '#5a6a96',
  red: '#c0392b',
  redLight: '#e8604f',
  redDark: '#8e2a20',
  lamp: '#ffcf87',
  lampHot: '#fff3d0',
  lampGlow: '#f29a3c',
  moon: '#d6e4f7',
  moonGlow: '#8fb3e6',
  moonDeep: '#5d84bd',
  glassGreen: '#1f6b4a',
  glassGreenLight: '#46a877',
  cream: '#efe3c4',
  velvet: '#4a1420',
  book: {
    oxblood: '#7a2e2a',
    teal: '#2f5d62',
    navy: '#2b3a5c',
    olive: '#5c6632',
    brown: '#5a3f2b',
    green: '#34452b',
    grey: '#55606b',
    plum: '#5a2d4a',
  },
  rug: { red: '#6b1f22', redDark: '#4a1416', navy: '#1f2a4d', ochre: '#b8862e', cream: '#d9c49a' },
};

export const FONT_SERIF = 'Palatino, "Palatino Linotype", "Book Antiqua", "URW Palladio L", Georgia, "Times New Roman", serif';

export function font(size, weight = 'normal', style = 'normal') {
  return `${style} ${weight} ${size}px ${FONT_SERIF}`;
}

// ---- shapes -----------------------------------------------------------------------------------------

/** A rounded rectangle path; `r` is one radius or [topLeft, topRight, bottomRight, bottomLeft]. */
export function pathRoundRect(ctx, x, y, w, h, r = 0) {
  const [tl, tr, br, bl] = typeof r === 'number' ? [r, r, r, r] : r;
  const max = Math.min(w, h) / 2;
  const a = Math.min(tl, max);
  const b = Math.min(tr, max);
  const c = Math.min(br, max);
  const d = Math.min(bl, max);
  ctx.beginPath();
  ctx.moveTo(x + a, y);
  ctx.lineTo(x + w - b, y);
  ctx.arcTo(x + w, y, x + w, y + b, b);
  ctx.lineTo(x + w, y + h - c);
  ctx.arcTo(x + w, y + h, x + w - c, y + h, c);
  ctx.lineTo(x + d, y + h);
  ctx.arcTo(x, y + h, x, y + h - d, d);
  ctx.lineTo(x, y + a);
  ctx.arcTo(x, y, x + a, y, a);
  ctx.closePath();
}

export function pathPolygon(ctx, points) {
  ctx.beginPath();
  ctx.moveTo(points[0].x, points[0].y);
  for (let i = 1; i < points.length; i += 1) ctx.lineTo(points[i].x, points[i].y);
  ctx.closePath();
}

export function fillPolygon(ctx, points, fill) {
  pathPolygon(ctx, points);
  ctx.fillStyle = fill;
  ctx.fill();
}

export function line(ctx, x0, y0, x1, y1, color, width = 1) {
  ctx.beginPath();
  ctx.moveTo(x0, y0);
  ctx.lineTo(x1, y1);
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.stroke();
}

export function circle(ctx, cx, cy, r, fill, stroke = null, lineWidth = 1) {
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  if (fill) {
    ctx.fillStyle = fill;
    ctx.fill();
  }
  if (stroke) {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = lineWidth;
    ctx.stroke();
  }
}

/** A regular star path: `points` tips of radius `outer`, valleys of radius `outer * inner`. */
export function starPath(ctx, cx, cy, outer, inner = 0.42, points = 5, rotation = -Math.PI / 2) {
  ctx.beginPath();
  for (let i = 0; i < points * 2; i += 1) {
    const r = i % 2 === 0 ? outer : outer * inner;
    const a = rotation + (i * Math.PI) / points;
    const x = cx + Math.cos(a) * r;
    const y = cy + Math.sin(a) * r;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
}

export function drawStar(ctx, cx, cy, outer, fill, { inner = 0.42, points = 5, rotation = -Math.PI / 2, stroke = null, lineWidth = 1 } = {}) {
  starPath(ctx, cx, cy, outer, inner, points, rotation);
  ctx.fillStyle = fill;
  ctx.fill();
  if (stroke) {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = lineWidth;
    ctx.stroke();
  }
}

// ---- gradients --------------------------------------------------------------------------------------

/** `stops` are [offset, color] pairs. */
export function linear(ctx, x0, y0, x1, y1, stops) {
  const g = ctx.createLinearGradient(x0, y0, x1, y1);
  for (const [offset, color] of stops) g.addColorStop(offset, color);
  return g;
}

export function radial(ctx, cx, cy, r, stops, innerR = 0) {
  const g = ctx.createRadialGradient(cx, cy, innerR, cx, cy, r);
  for (const [offset, color] of stops) g.addColorStop(offset, color);
  return g;
}

/** Fills a rectangle with a top-to-bottom gradient. */
export function fillVertical(ctx, x, y, w, h, stops) {
  ctx.fillStyle = linear(ctx, x, y, x, y + h, stops);
  ctx.fillRect(x, y, w, h);
}

/** Fills a rectangle with a left-to-right gradient. */
export function fillHorizontal(ctx, x, y, w, h, stops) {
  ctx.fillStyle = linear(ctx, x, y, x + w, y, stops);
  ctx.fillRect(x, y, w, h);
}

/** Paints a soft round glow (no clipping): the material of every pool of light in the room. */
export function glow(ctx, cx, cy, r, stops, innerR = 0) {
  ctx.fillStyle = radial(ctx, cx, cy, r, stops, innerR);
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.fill();
}

// ---- type -------------------------------------------------------------------------------------------

export function setFont(ctx, size, weight = 'normal', style = 'normal') {
  ctx.font = font(size, weight, style);
}

/** Letter-spaced text (small-caps titles, engraved labels): returns the width it took. */
export function spacedText(ctx, text, x, y, spacing = 2, align = 'center') {
  const chars = [...text];
  let width = 0;
  for (const ch of chars) width += ctx.measureText(ch).width + spacing;
  width = Math.max(0, width - spacing);
  let cursor = align === 'center' ? x - width / 2 : align === 'right' ? x - width : x;
  const alignSaved = ctx.textAlign;
  ctx.textAlign = 'left';
  for (const ch of chars) {
    ctx.fillText(ch, cursor, y);
    cursor += ctx.measureText(ch).width + spacing;
  }
  ctx.textAlign = alignSaved;
  return width;
}

export function text(ctx, value, x, y, color, { size = 16, weight = 'normal', style = 'normal', align = 'left', baseline = 'alphabetic' } = {}) {
  ctx.font = font(size, weight, style);
  ctx.fillStyle = color;
  ctx.textAlign = align;
  ctx.textBaseline = baseline;
  ctx.fillText(value, x, y);
  ctx.textBaseline = 'alphabetic';
}

/** Wraps `value` to lines of at most `maxWidth`, drawn from `y` downward by `lineHeight`; returns the bottom y. */
export function paragraph(ctx, value, x, y, maxWidth, lineHeight, color, { size = 16, weight = 'normal', style = 'normal', align = 'left' } = {}) {
  ctx.font = font(size, weight, style);
  ctx.fillStyle = color;
  ctx.textAlign = align;
  const words = value.split(' ');
  let lineText = '';
  let cursor = y;
  const flush = () => {
    ctx.fillText(lineText.trim(), x, cursor);
    cursor += lineHeight;
  };
  for (const word of words) {
    const candidate = `${lineText} ${word}`;
    if (lineText !== '' && ctx.measureText(candidate.trim()).width > maxWidth) {
      flush();
      lineText = word;
    } else {
      lineText = candidate;
    }
  }
  if (lineText !== '') flush();
  return cursor;
}

// ---- texture ----------------------------------------------------------------------------------------

/** A deterministic hash of two integers to [0, 1): the only "randomness" in the game, and it never is. */
export function hash(x, y) {
  let h = (Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263) + 1013904223) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

/** Smooth value noise in [0, 1], for plaster mottling and grain. */
export function noise(x, y) {
  const x0 = Math.floor(x);
  const y0 = Math.floor(y);
  const fx = x - x0;
  const fy = y - y0;
  const sx = fx * fx * (3 - 2 * fx);
  const sy = fy * fy * (3 - 2 * fy);
  const a = hash(x0, y0);
  const b = hash(x0 + 1, y0);
  const c = hash(x0, y0 + 1);
  const d = hash(x0 + 1, y0 + 1);
  return a + (b - a) * sx + (c - a) * sy + (a - b - c + d) * sx * sy;
}

/** `count` specks at hashed positions inside the rectangle: paper fibre, stone pitting, dust. */
export function speckle(ctx, x, y, w, h, count, seed, color, size = 1) {
  ctx.save();
  ctx.beginPath();
  ctx.rect(x, y, w, h);
  ctx.clip();
  ctx.fillStyle = color;
  for (let i = 0; i < count; i += 1) {
    const px = x + hash(i * 7 + seed, seed * 13 + 1) * w;
    const py = y + hash(seed * 31 + 5, i * 11 + seed) * h;
    const s = size * (0.5 + hash(i, seed) * 0.8);
    ctx.fillRect(px, py, s, s);
  }
  ctx.restore();
}

// ---- materials --------------------------------------------------------------------------------------

/** Aged paper: a warm base, fibre specks and darkened edges, as every chart and page in the room. */
export function parchment(ctx, x, y, w, h, seed = 1, base = PALETTE.parchment) {
  fillVertical(ctx, x, y, w, h, [
    [0, shade(base, 0.1)],
    [0.18, base],
    [0.6, lighten(base, 0.06)],
    [1, shade(base, 0.16)],
  ]);
  speckle(ctx, x, y, w, h, Math.round((w * h) / 260), seed, 'rgba(90, 62, 30, 0.16)', 1.2);
  const edge = Math.min(26, w / 4, h / 4);
  ctx.fillStyle = linear(ctx, x, y, x, y + edge, [[0, 'rgba(80, 52, 20, 0.34)'], [1, 'rgba(80, 52, 20, 0)']]);
  ctx.fillRect(x, y, w, edge);
  ctx.fillStyle = linear(ctx, x, y + h, x, y + h - edge, [[0, 'rgba(80, 52, 20, 0.42)'], [1, 'rgba(80, 52, 20, 0)']]);
  ctx.fillRect(x, y + h - edge, w, edge);
  ctx.fillStyle = linear(ctx, x, y, x + edge, y, [[0, 'rgba(80, 52, 20, 0.3)'], [1, 'rgba(80, 52, 20, 0)']]);
  ctx.fillRect(x, y, edge, h);
  ctx.fillStyle = linear(ctx, x + w, y, x + w - edge, y, [[0, 'rgba(80, 52, 20, 0.3)'], [1, 'rgba(80, 52, 20, 0)']]);
  ctx.fillRect(x + w - edge, y, edge, h);
}

/** A brass plate with a lit top-left bevel and a shaded bottom-right one. */
export function brassPlate(ctx, x, y, w, h, r = 4) {
  pathRoundRect(ctx, x, y, w, h, r);
  ctx.fillStyle = linear(ctx, x, y, x + w, y + h, [
    [0, PALETTE.brassLight],
    [0.35, PALETTE.brass],
    [0.7, PALETTE.brassMid],
    [1, PALETTE.brassDark],
  ]);
  ctx.fill();
  pathRoundRect(ctx, x + 1.5, y + 1.5, w - 3, h - 3, Math.max(0, r - 1));
  ctx.strokeStyle = 'rgba(255, 246, 200, 0.55)';
  ctx.lineWidth = 1;
  ctx.stroke();
  pathRoundRect(ctx, x, y, w, h, r);
  ctx.strokeStyle = PALETTE.brassDark;
  ctx.lineWidth = 1.5;
  ctx.stroke();
  speckle(ctx, x, y, w, h, Math.round((w * h) / 120), 3, 'rgba(70, 48, 10, 0.18)', 1);
}

/** An oak board: a gradient along its length and a few grain lines. */
export function oakBoard(ctx, x, y, w, h, { light = PALETTE.oakLight, mid = PALETTE.oak, dark = PALETTE.oakDark, seed = 1, grains = 5 } = {}) {
  fillVertical(ctx, x, y, w, h, [
    [0, mid],
    [0.35, light],
    [1, dark],
  ]);
  ctx.save();
  ctx.beginPath();
  ctx.rect(x, y, w, h);
  ctx.clip();
  for (let i = 0; i < grains; i += 1) {
    const gy = y + 4 + hash(i, seed) * (h - 8);
    ctx.strokeStyle = 'rgba(30, 16, 6, 0.28)';
    ctx.lineWidth = 0.8 + hash(seed, i) * 0.8;
    ctx.beginPath();
    ctx.moveTo(x, gy);
    ctx.bezierCurveTo(x + w * 0.3, gy + (hash(i, seed + 2) - 0.5) * 6, x + w * 0.7, gy + (hash(i, seed + 3) - 0.5) * 6, x + w, gy + (hash(i, seed + 4) - 0.5) * 3);
    ctx.stroke();
  }
  ctx.restore();
}

/** Brushed steel with rivets, for the safe. */
export function steelPlate(ctx, x, y, w, h, r = 3) {
  pathRoundRect(ctx, x, y, w, h, r);
  ctx.fillStyle = linear(ctx, x, y, x, y + h, [
    [0, PALETTE.steel[0]],
    [0.5, PALETTE.steel[1]],
    [1, PALETTE.steel[2]],
  ]);
  ctx.fill();
  speckle(ctx, x, y, w, h, Math.round((w * h) / 90), 9, 'rgba(255, 255, 255, 0.05)', 1);
  pathRoundRect(ctx, x + 1, y + 1, w - 2, h - 2, r);
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.22)';
  ctx.lineWidth = 1;
  ctx.stroke();
  pathRoundRect(ctx, x, y, w, h, r);
  ctx.strokeStyle = 'rgba(0, 0, 0, 0.6)';
  ctx.lineWidth = 1.5;
  ctx.stroke();
}

export function rivet(ctx, cx, cy, r = 2.4) {
  circle(ctx, cx, cy, r, linear(ctx, cx - r, cy - r, cx + r, cy + r, [[0, '#9aa6a8'], [1, '#2a3334']]));
  circle(ctx, cx - r * 0.3, cy - r * 0.35, r * 0.35, 'rgba(255,255,255,0.5)');
}

/** A soft contact shadow: a blurred dark ellipse under something heavy. */
export function contactShadow(ctx, cx, cy, rx, ry, alpha = 0.5) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(1, ry / rx);
  glow(ctx, 0, 0, rx, [
    [0, `rgba(0, 0, 0, ${alpha})`],
    [0.7, `rgba(0, 0, 0, ${alpha * 0.45})`],
    [1, 'rgba(0, 0, 0, 0)'],
  ]);
  ctx.restore();
}

// ---- colour helpers ---------------------------------------------------------------------------------

/** Darkens a colour by `amount` (0..1); a negative amount lightens it. */
export function shade(hex, amount) {
  return amount >= 0 ? mix(hex, '#000000', amount) : mix(hex, '#ffffff', -amount);
}

export function lighten(hex, amount) {
  return mix(hex, '#ffffff', amount);
}

/** Mixes two #rrggbb colours; `t` is how much of `b` (0 gives a, 1 gives b). */
export function mix(a, b, t) {
  const pa = parseHex(a);
  const pb = parseHex(b);
  const out = pa.map((v, i) => Math.round(v + (pb[i] - v) * t));
  return `rgb(${out[0]}, ${out[1]}, ${out[2]})`;
}

function parseHex(hex) {
  const h = hex.replace('#', '');
  return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)];
}

// ---- glyphs: the lock symbols -----------------------------------------------------------------------

/**
 * Draws one of the dial's symbols inside a circle of diameter `size` centred on (cx, cy).
 * `style` is 'line' (ink on paper: strokes only), 'solid' (a silhouette with a lit edge, for
 * engraved brass) or 'plate' (a dark engraving cut into brass).
 */
export function drawSymbol(ctx, kind, cx, cy, size, color, { style = 'line', lineWidth = 1.6, accent = null } = {}) {
  const s = size;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineWidth = lineWidth;
  const stroke = () => ctx.stroke();
  if (kind === 'lighthouse') {
    // tower, gallery, lantern, roof, rays and base
    const tower = () => {
      ctx.beginPath();
      ctx.moveTo(-0.11 * s, -0.12 * s);
      ctx.lineTo(0.11 * s, -0.12 * s);
      ctx.lineTo(0.2 * s, 0.44 * s);
      ctx.lineTo(-0.2 * s, 0.44 * s);
      ctx.closePath();
    };
    if (style === 'line') {
      tower();
      stroke();
      ctx.strokeRect(-0.16 * s, -0.23 * s, 0.32 * s, 0.11 * s); // gallery
      ctx.strokeRect(-0.1 * s, -0.38 * s, 0.2 * s, 0.15 * s); // lantern
      ctx.beginPath();
      ctx.moveTo(-0.14 * s, -0.38 * s);
      ctx.lineTo(0, -0.5 * s);
      ctx.lineTo(0.14 * s, -0.38 * s);
      stroke();
      line(ctx, -0.3 * s, -0.48 * s, -0.5 * s, -0.36 * s, color, lineWidth); // left ray
      line(ctx, 0.3 * s, -0.48 * s, 0.5 * s, -0.36 * s, color, lineWidth); // right ray
      ctx.strokeRect(-0.3 * s, 0.44 * s, 0.6 * s, 0.08 * s); // base
      line(ctx, -0.165 * s, 0.12 * s, 0.165 * s, 0.12 * s, color, lineWidth); // band
    } else {
      tower();
      ctx.fill();
      ctx.fillRect(-0.16 * s, -0.23 * s, 0.32 * s, 0.11 * s);
      ctx.fillRect(-0.1 * s, -0.38 * s, 0.2 * s, 0.15 * s);
      ctx.beginPath();
      ctx.moveTo(-0.14 * s, -0.38 * s);
      ctx.lineTo(0, -0.5 * s);
      ctx.lineTo(0.14 * s, -0.38 * s);
      ctx.closePath();
      ctx.fill();
      ctx.fillRect(-0.3 * s, 0.44 * s, 0.6 * s, 0.08 * s);
      if (accent) {
        ctx.fillStyle = accent;
        ctx.fillRect(-0.08 * s, -0.36 * s, 0.16 * s, 0.11 * s);
        ctx.beginPath();
        ctx.moveTo(-0.1 * s, -0.4 * s);
        ctx.lineTo(-0.56 * s, -0.26 * s);
        ctx.lineTo(-0.56 * s, -0.6 * s);
        ctx.closePath();
        ctx.fill();
        ctx.beginPath();
        ctx.moveTo(0.1 * s, -0.4 * s);
        ctx.lineTo(0.56 * s, -0.26 * s);
        ctx.lineTo(0.56 * s, -0.6 * s);
        ctx.closePath();
        ctx.fill();
        ctx.fillRect(-0.19 * s, 0.1 * s, 0.38 * s, 0.05 * s);
      }
    }
  } else if (kind === 'anchor') {
    if (style === 'line') {
      ctx.beginPath();
      ctx.arc(0, -0.4 * s, 0.09 * s, 0, Math.PI * 2);
      stroke();
      line(ctx, 0, -0.31 * s, 0, 0.44 * s, color, lineWidth * 1.2);
      line(ctx, -0.2 * s, -0.16 * s, 0.2 * s, -0.16 * s, color, lineWidth * 1.4);
      ctx.beginPath();
      ctx.arc(0, 0.08 * s, 0.36 * s, Math.PI * 0.12, Math.PI * 0.88);
      stroke();
      flukes(color, lineWidth);
    } else {
      ctx.beginPath();
      ctx.arc(0, -0.4 * s, 0.09 * s, 0, Math.PI * 2);
      ctx.lineWidth = lineWidth * 2.4;
      stroke();
      ctx.lineWidth = lineWidth;
      ctx.fillRect(-0.04 * s, -0.31 * s, 0.08 * s, 0.75 * s);
      ctx.fillRect(-0.22 * s, -0.2 * s, 0.44 * s, 0.07 * s);
      ctx.beginPath();
      ctx.arc(0, 0.08 * s, 0.36 * s, Math.PI * 0.1, Math.PI * 0.9);
      ctx.lineWidth = lineWidth * 2.2;
      stroke();
      ctx.lineWidth = lineWidth;
      flukes(accent || color, lineWidth * 1.6);
    }
  } else if (kind === 'compass') {
    ctx.beginPath();
    ctx.arc(0, 0, 0.42 * s, 0, Math.PI * 2);
    if (style === 'line') {
      stroke();
      ctx.beginPath();
      ctx.arc(0, 0, 0.34 * s, 0, Math.PI * 2);
      stroke();
    } else {
      ctx.fill();
      circle(ctx, 0, 0, 0.34 * s, accent || 'rgba(0,0,0,0.35)');
    }
    const tick = style === 'line' ? color : accent || color;
    for (let i = 0; i < 4; i += 1) {
      const a = (i * Math.PI) / 2;
      line(ctx, Math.cos(a) * 0.42 * s, Math.sin(a) * 0.42 * s, Math.cos(a) * 0.3 * s, Math.sin(a) * 0.3 * s, tick, lineWidth);
    }
    const needle = style === 'line' ? color : accent || PALETTE.cream;
    ctx.fillStyle = needle;
    ctx.beginPath();
    ctx.moveTo(0, -0.28 * s);
    ctx.lineTo(0.07 * s, 0);
    ctx.lineTo(-0.07 * s, 0);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(0, 0.28 * s);
    ctx.lineTo(0.07 * s, 0);
    ctx.lineTo(-0.07 * s, 0);
    ctx.closePath();
    ctx.globalAlpha *= 0.55;
    ctx.fill();
    ctx.globalAlpha /= 0.55;
    circle(ctx, 0, 0, 0.04 * s, needle);
  }
  ctx.restore();

  function flukes(fillColor, width) {
    // the two barbs at the ends of the arms
    ctx.fillStyle = fillColor;
    for (const side of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(side * 0.36 * s, 0.2 * s);
      ctx.lineTo(side * 0.44 * s, 0.02 * s);
      ctx.lineTo(side * 0.26 * s, 0.1 * s);
      ctx.closePath();
      ctx.fill();
    }
    ctx.lineWidth = width;
  }
}

// ---- glyphs: constellations -------------------------------------------------------------------------

/** Star positions (unit: within a radius-1 circle) and the lines joining them, by index. */
export const CONSTELLATION = {
  lyra: { stars: [[-0.6, 0.45], [0.6, -0.45]], lines: [[0, 1]], label: 'Lyra' },
  triangulum: { stars: [[-0.78, 0.55], [0.82, 0.42], [0.02, -0.78]], lines: [[0, 1], [1, 2], [2, 0]], label: 'Triangulum' },
  chariots: {
    stars: [[0, -0.84], [-0.8, -0.26], [-0.5, 0.68], [0.5, 0.68], [0.8, -0.26]],
    lines: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 0]],
    label: 'Five Chariots',
  },
  plough: {
    stars: [[-0.2, -0.3], [0.3, -0.4], [0.4, 0.3], [-0.1, 0.4], [-0.5, -0.1], [-0.8, -0.3], [-0.98, -0.02]],
    lines: [[0, 1], [1, 2], [2, 3], [3, 0], [0, 4], [4, 5], [5, 6]],
    label: 'The Plough',
  },
  cross: { stars: [[0, -0.85], [0, 0.8], [-0.7, 0], [0.7, 0], [0, 0]], lines: [[0, 4], [4, 1], [2, 4], [4, 3]], label: 'The Swan' },
  crown: {
    stars: [[-0.72, -0.2], [-0.42, -0.62], [0.05, -0.78], [0.55, -0.6], [0.8, -0.2]],
    lines: [[0, 1], [1, 2], [2, 3], [3, 4]],
    label: 'The Crown',
  },
};

/** Draws a constellation figure of radius `size` at (cx, cy): ink lines and small stars. */
export function drawConstellation(ctx, kind, cx, cy, size, { lineColor = PALETTE.ink, starColor = '#2a2030', lineWidth = 1, starSize = 2, glowColor = null } = {}) {
  const figure = CONSTELLATION[kind];
  if (!figure) return;
  const at = ([x, y]) => ({ x: cx + x * size, y: cy + y * size });
  ctx.save();
  ctx.lineCap = 'round';
  ctx.strokeStyle = lineColor;
  ctx.lineWidth = lineWidth;
  for (const [a, b] of figure.lines) {
    const p = at(figure.stars[a]);
    const q = at(figure.stars[b]);
    ctx.beginPath();
    ctx.moveTo(p.x, p.y);
    ctx.lineTo(q.x, q.y);
    ctx.stroke();
  }
  for (const star of figure.stars) {
    const p = at(star);
    if (glowColor) circle(ctx, p.x, p.y, starSize * 2.2, glowColor);
    drawStar(ctx, p.x, p.y, starSize, starColor, { inner: 0.4, points: 4 });
  }
  ctx.restore();
}

// ---- glyphs: the satchel items ----------------------------------------------------------------------

/** Draws a satchel item of about `size` pixels across, centred on (cx, cy). */
export function drawItemIcon(ctx, kind, cx, cy, size) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  if (kind === 'magnifier') drawMagnifier(ctx, size);
  else if (kind === 'crank') drawCrank(ctx, size);
  else if (kind === 'starKey') drawStarKey(ctx, size);
  ctx.restore();
}

function drawMagnifier(ctx, size) {
  const r = size * 0.3;
  const lx = -size * 0.12;
  const ly = -size * 0.12;
  // handle
  ctx.strokeStyle = '#2c1a10';
  ctx.lineWidth = size * 0.13;
  ctx.beginPath();
  ctx.moveTo(lx + r * 0.72, ly + r * 0.72);
  ctx.lineTo(size * 0.4, size * 0.42);
  ctx.stroke();
  ctx.strokeStyle = '#6b452a';
  ctx.lineWidth = size * 0.06;
  ctx.beginPath();
  ctx.moveTo(lx + r * 0.74, ly + r * 0.7);
  ctx.lineTo(size * 0.37, size * 0.39);
  ctx.stroke();
  // glass
  circle(ctx, lx, ly, r, radial(ctx, lx - r * 0.3, ly - r * 0.3, r * 1.2, [
    [0, 'rgba(255, 255, 255, 0.75)'],
    [0.35, 'rgba(190, 220, 255, 0.32)'],
    [1, 'rgba(90, 130, 190, 0.3)'],
  ]));
  // rim
  circle(ctx, lx, ly, r, null, PALETTE.brassDark, size * 0.075);
  circle(ctx, lx, ly, r, null, linear(ctx, lx - r, ly - r, lx + r, ly + r, [[0, PALETTE.brassLight], [0.5, PALETTE.brass], [1, PALETTE.brassMid]]), size * 0.055);
  // glint
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.85)';
  ctx.lineWidth = size * 0.035;
  ctx.beginPath();
  ctx.arc(lx, ly, r * 0.62, Math.PI * 1.1, Math.PI * 1.45);
  ctx.stroke();
}

function drawCrank(ctx, size) {
  const steel = linear(ctx, -size * 0.5, 0, size * 0.5, 0, [[0, '#9aa5ad'], [0.5, '#5c666e'], [1, '#2f363c']]);
  // socket end (square)
  ctx.fillStyle = '#3a4047';
  ctx.fillRect(-size * 0.52, -size * 0.12, size * 0.14, size * 0.24);
  ctx.fillStyle = 'rgba(255,255,255,0.25)';
  ctx.fillRect(-size * 0.52, -size * 0.12, size * 0.14, size * 0.04);
  // shaft
  ctx.strokeStyle = steel;
  ctx.lineWidth = size * 0.1;
  ctx.beginPath();
  ctx.moveTo(-size * 0.38, 0);
  ctx.lineTo(size * 0.12, 0);
  ctx.lineTo(size * 0.12, -size * 0.36);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(255,255,255,0.3)';
  ctx.lineWidth = size * 0.025;
  ctx.beginPath();
  ctx.moveTo(-size * 0.38, -size * 0.03);
  ctx.lineTo(size * 0.09, -size * 0.03);
  ctx.lineTo(size * 0.09, -size * 0.36);
  ctx.stroke();
  // wooden grip
  const grip = linear(ctx, size * 0.1, -size * 0.5, size * 0.4, -size * 0.22, [[0, '#9a6a3c'], [1, '#4a2c16']]);
  pathRoundRect(ctx, size * 0.08, -size * 0.5, size * 0.14, size * 0.3, size * 0.05);
  ctx.fillStyle = grip;
  ctx.fill();
  circle(ctx, size * 0.15, -size * 0.5, size * 0.07, '#2a1a10');
}

function drawStarKey(ctx, size) {
  const brass = linear(ctx, -size * 0.5, -size * 0.3, size * 0.5, size * 0.3, [[0, PALETTE.brassLight], [0.5, PALETTE.brass], [1, PALETTE.brassMid]]);
  // shaft
  pathRoundRect(ctx, -size * 0.12, -size * 0.05, size * 0.62, size * 0.1, size * 0.03);
  ctx.fillStyle = brass;
  ctx.fill();
  // teeth
  ctx.fillRect(size * 0.3, size * 0.03, size * 0.07, size * 0.16);
  ctx.fillRect(size * 0.42, size * 0.03, size * 0.07, size * 0.22);
  // star bow
  starPath(ctx, -size * 0.22, 0, size * 0.3, 0.46, 5);
  ctx.fillStyle = brass;
  ctx.fill();
  ctx.strokeStyle = PALETTE.brassDark;
  ctx.lineWidth = size * 0.025;
  ctx.stroke();
  starPath(ctx, -size * 0.22, 0, size * 0.3, 0.46, 5);
  ctx.strokeStyle = 'rgba(255, 246, 200, 0.5)';
  ctx.lineWidth = size * 0.018;
  ctx.stroke();
  circle(ctx, -size * 0.22, 0, size * 0.07, PALETTE.brassDark);
  circle(ctx, -size * 0.24, -size * 0.02, size * 0.05, 'rgba(20, 14, 4, 0.8)');
}
