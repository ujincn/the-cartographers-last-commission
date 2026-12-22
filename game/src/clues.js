// clues.js — what the room teaches: the registry of clues the logbook records, the logbook page
// itself, and the star chart — drawn on the wall by the room and read close-up here, through the
// lens. The chart is the room's open secret: three constellations circled in red, their order and,
// for anyone who looks closely, their emblems and their stars.

import { ITEM_MAGNIFIER, flag, setFlag } from './state.js';
import {
  PALETTE, circle, drawConstellation, drawStar, drawSymbol, glow, hash, line, linear, paragraph, pathRoundRect,
  parchment, radial, setFont, spacedText, text,
} from './render-kit.js';
import { hintForProgress } from './hints.js';

/** Every line the logbook can hold. The order a player meets them in is the order they are recorded. */
export const CLUES = {
  lens: { title: 'A brass lens', body: 'Hung by the chart. Small print will not stay hidden.' },
  chartCircles: { title: 'Three circles in red ink', body: 'Lyra is marked first, Triangulum second, the Five Chariots third. The door has three rings.' },
  chartRead: {
    title: 'The chart, read through the lens',
    body: 'A small emblem beside each circle: a lighthouse by Triangulum, three stars; an anchor by the Five Chariots, five stars; a compass needle by Lyra, two stars.',
    foot: 'the light keeps three stars · the anchor sinks beneath five · the needle turns but two',
  },
  dialMarks: { title: 'The drawer lock', body: 'Three brass dials. Star tallies beneath them: three · two · five.' },
  crank: { title: 'A crank handle', body: 'Steel shaft, oak grip. Something in the room wants winding.' },
  spines: { title: 'Numbered spines', body: 'Upper shelf, left to right: IV · II · VI · I.' },
  safeFound: { title: 'Behind the painting', body: 'A wall safe with a square socket and a keypad behind a small cover.' },
  rings: { title: 'The three-ring lock', body: 'Outer ring engraved I, middle ring II, inner ring III. A star-shaped keyhole at the centre.' },
};

/** Adds a clue to the logbook the first time it is found; returns whether it was new. */
export function recordClue(state, id) {
  if (state.journal.includes(id)) return false;
  state.journal.push(id);
  state.journalUnread += 1;
  return true;
}

// ---- the chart --------------------------------------------------------------------------------------

/** The chart's content, in chart units (0..1 across, 0..1 down), so it draws at any scale. */
export const CHART = {
  title: 'THE NORTHERN SKY',
  subtitle: 'as seen from Cape Wyse · 1841',
  figures: {
    triangulum: { u: 0.272, v: 0.466, size: 0.118, ring: 0.112, order: 2, stars: 3, symbol: 'lighthouse', emblem: { u: 0.13, v: 0.6 }, orderAt: [0.8, -0.8], countAt: [-1.0, 0.92] },
    chariots: { u: 0.6, v: 0.33, size: 0.135, ring: 0.13, order: 3, stars: 5, symbol: 'anchor', emblem: { u: 0.44, v: 0.17 }, orderAt: [0.82, 0.86], countAt: [-0.95, 0.95] },
    lyra: { u: 0.824, v: 0.66, size: 0.09, ring: 0.07, order: 1, stars: 2, symbol: 'compass', emblem: { u: 0.93, v: 0.5 }, orderAt: [-0.85, -0.8], countAt: [-0.9, 0.95] },
  },
  decoys: [
    { kind: 'plough', u: 0.3, v: 0.86, size: 0.09 },
    { kind: 'crown', u: 0.5, v: 0.78, size: 0.085 },
    { kind: 'cross', u: 0.9, v: 0.24, size: 0.08 },
  ],
  verse: ['the light keeps three stars', 'the anchor sinks beneath five', 'the needle turns but two'],
};

const ROMAN = { 1: 'I', 2: 'II', 3: 'III', 4: 'IV', 5: 'V' };
const INK = 'rgba(42, 53, 86, 0.88)';
const INK_FAINT = 'rgba(42, 53, 86, 0.34)';
const RED_INK = '#b8322a';

/**
 * Paints the chart into a rectangle of any size: the room paints it small, the reading view large.
 * With `read` set (seen through the lens) each circled figure is washed in red and tagged with its
 * count of stars — what the small print gives up only under glass.
 */
export function drawStarChart(ctx, x, y, w, h, { read = false } = {}) {
  parchment(ctx, x, y, w, h, 17);
  ctx.save();
  ctx.beginPath();
  ctx.rect(x, y, w, h);
  ctx.clip();
  const thin = Math.max(0.6, w * 0.0016);
  // the frame rules
  ctx.strokeStyle = 'rgba(109, 78, 40, 0.85)';
  ctx.lineWidth = Math.max(1, w * 0.0035);
  ctx.strokeRect(x + w * 0.026, y + h * 0.036, w * 0.948, h * 0.928);
  ctx.lineWidth = thin;
  ctx.strokeRect(x + w * 0.036, y + h * 0.054, w * 0.928, h * 0.892);
  // graticule: arcs of a sphere too large to see whole
  ctx.strokeStyle = INK_FAINT;
  ctx.lineWidth = thin;
  for (let i = 0; i < 4; i += 1) {
    ctx.beginPath();
    ctx.ellipse(x + w * 0.5, y + h * 2.2, w * (0.95 + i * 0.24), h * (1.85 + i * 0.24), 0, Math.PI * 1.2, Math.PI * 1.8);
    ctx.stroke();
  }
  for (let i = 1; i < 6; i += 1) {
    line(ctx, x + (w * i) / 6, y + h * 0.06, x + (w * i) / 6, y + h * 0.94, INK_FAINT, thin);
  }
  // the unnamed sky
  for (const d of CHART.decoys) {
    drawConstellation(ctx, d.kind, x + d.u * w, y + d.v * h, d.size * w, { lineColor: INK_FAINT, starColor: 'rgba(42, 53, 86, 0.62)', lineWidth: Math.max(0.6, w * 0.0016), starSize: Math.max(1, w * 0.0045) });
  }
  // title
  setFont(ctx, w * 0.027, 'bold');
  ctx.fillStyle = INK;
  spacedText(ctx, CHART.title, x + w * 0.06, y + h * 0.09, w * 0.004, 'left');
  text(ctx, CHART.subtitle, x + w * 0.06, y + h * 0.145, 'rgba(70, 52, 30, 0.85)', { size: w * 0.017, style: 'italic' });
  // the three circled figures
  for (const [kind, f] of Object.entries(CHART.figures)) {
    const cx = x + f.u * w;
    const cy = y + f.v * h;
    const r = f.ring * w;
    if (read) glow(ctx, cx, cy, r * 2, [[0, 'rgba(192, 57, 43, 0.2)'], [1, 'rgba(192, 57, 43, 0)']]);
    drawConstellation(ctx, kind, cx, cy, f.size * w, { lineColor: INK, starColor: '#241a2c', lineWidth: Math.max(0.9, w * 0.0026), starSize: Math.max(1.5, w * 0.0078) });
    handDrawnCircle(ctx, cx, cy, r, Math.max(1.4, w * 0.0056), f.order);
    setFont(ctx, w * 0.036, 'bold');
    ctx.fillStyle = RED_INK;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(ROMAN[f.order], cx + f.orderAt[0] * r, cy + f.orderAt[1] * r);
    ctx.textBaseline = 'alphabetic';
    // the emblem, inked small beside the circle
    drawSymbol(ctx, f.symbol, x + f.emblem.u * w, y + f.emblem.v * h, w * 0.05, 'rgba(92, 58, 28, 0.92)', { style: 'line', lineWidth: Math.max(0.7, w * 0.0024) });
    if (read) {
      const tx = cx + f.countAt[0] * r;
      const ty = cy + f.countAt[1] * r;
      drawStar(ctx, tx - w * 0.016, ty - w * 0.011, w * 0.011, RED_INK, { inner: 0.4, points: 4 });
      setFont(ctx, w * 0.032, 'bold');
      ctx.fillStyle = RED_INK;
      ctx.textAlign = 'left';
      ctx.fillText(String(f.stars), tx, ty);
    }
  }
  // the verse in the corner
  setFont(ctx, w * 0.019, 'normal', 'italic');
  ctx.fillStyle = 'rgba(84, 62, 36, 0.95)';
  ctx.textAlign = 'left';
  CHART.verse.forEach((lineText, i) => ctx.fillText(lineText, x + w * 0.62, y + h * (0.86 + i * 0.045)));
  // a small compass rose
  drawCompassRose(ctx, x + w * 0.1, y + h * 0.86, w * 0.04);
  ctx.restore();
}

/** A circle drawn the way a hand draws one: a little uneven, the ends overlapping. */
function handDrawnCircle(ctx, cx, cy, r, lineWidth, seed) {
  ctx.save();
  ctx.strokeStyle = RED_INK;
  ctx.lineCap = 'round';
  for (let pass = 0; pass < 2; pass += 1) {
    ctx.lineWidth = lineWidth * (pass === 0 ? 1 : 0.5);
    ctx.globalAlpha = pass === 0 ? 0.92 : 0.35;
    ctx.beginPath();
    for (let a = -0.4; a <= Math.PI * 2 + 0.25; a += 0.12) {
      const wobble = 1 + 0.045 * Math.sin(3 * a + seed * 1.7) + 0.03 * Math.sin(5 * a + seed) + pass * 0.012;
      const px = cx + Math.cos(a) * r * wobble;
      const py = cy + Math.sin(a) * r * wobble * 0.96;
      if (a === -0.4) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.stroke();
  }
  ctx.restore();
}

function drawCompassRose(ctx, cx, cy, r) {
  circle(ctx, cx, cy, r, null, 'rgba(92, 58, 28, 0.7)', 1);
  for (let i = 0; i < 8; i += 1) {
    const a = (i * Math.PI) / 4 - Math.PI / 2;
    const len = i % 2 === 0 ? r * 0.92 : r * 0.55;
    const px = cx + Math.cos(a) * len;
    const py = cy + Math.sin(a) * len;
    ctx.fillStyle = i % 2 === 0 ? 'rgba(42, 53, 86, 0.9)' : 'rgba(184, 50, 42, 0.8)';
    ctx.beginPath();
    ctx.moveTo(px, py);
    ctx.lineTo(cx + Math.cos(a + 0.35) * r * 0.18, cy + Math.sin(a + 0.35) * r * 0.18);
    ctx.lineTo(cx + Math.cos(a - 0.35) * r * 0.18, cy + Math.sin(a - 0.35) * r * 0.18);
    ctx.closePath();
    ctx.fill();
  }
  text(ctx, 'N', cx, cy - r - 2, 'rgba(60, 44, 24, 0.9)', { size: r * 0.6, align: 'center' });
}

// ---- the reading view (a panel the overlay framework hosts) -----------------------------------------

const CHART_VIEW = { width: 904, height: 604 };
const LENS = { radius: 104, zoom: 2.1 };
const RESOLUTION = 2; // the chart is painted at twice its shown size so the lens stays crisp
let chartFace = null;

function chartFaceCanvas(w, h) {
  if (!chartFace) {
    chartFace = document.createElement('canvas');
    chartFace.width = Math.round(w * RESOLUTION);
    chartFace.height = Math.round(h * RESOLUTION);
    const face = chartFace.getContext('2d');
    face.scale(RESOLUTION, RESOLUTION);
    drawStarChart(face, 0, 0, w, h);
    drawStarChart(face, 0, 0, w, h, { read: true });
  }
  return chartFace;
}

/** Where the lens sits in the reading view when nothing guides it: over Triangulum's emblem. */
function lensRestsAt(content) {
  const f = CHART.figures.triangulum;
  return { x: content.x + (f.u - 0.06) * content.w, y: content.y + (f.v + 0.08) * content.h };
}

export const chartView = {
  name: 'chart',
  title: 'The star chart',
  subtitle: 'three figures circled in red — click the lens in your satchel to read the small print',
  width: CHART_VIEW.width,
  height: CHART_VIEW.height,

  draw(ctx, state, panel, api) {
    const content = panel.content;
    const face = chartFaceCanvas(content.w, content.h);
    ctx.drawImage(face, content.x, content.y, content.w, content.h);
    const lensOn = state.selected === ITEM_MAGNIFIER || state.ui.viewData.lens === true;
    if (!lensOn) {
      // the fine print stays a blur: a soft band of paper grain where the verse and emblems sit
      setFont(ctx, 15, 'normal', 'italic');
      ctx.fillStyle = 'rgba(40, 30, 16, 0.72)';
      ctx.textAlign = 'center';
      ctx.fillText('the small print is too fine to read without a lens', content.x + content.w / 2, content.y + content.h - 14);
      return;
    }
    const p = state.ui.pointer;
    const inside = p.x >= content.x && p.x <= content.x + content.w && p.y >= content.y && p.y <= content.y + content.h;
    const at = inside ? p : lensRestsAt(content);
    drawLens(ctx, face, content, at.x, at.y);
  },

  /** Opening the chart through the lens is what teaches the emblems. */
  onOpen(state, api) {
    state.ui.viewData.lens = state.selected === ITEM_MAGNIFIER;
    if (!flag(state, 'chartSeen')) {
      setFlag(state, 'chartSeen');
      api.record('chartCircles');
    }
    if (state.ui.viewData.lens) chartReadThroughLens(state, api);
  },

  /** Selecting the lens while the chart is open starts the reading too. */
  onSelect(state, api) {
    if (state.selected === ITEM_MAGNIFIER) {
      state.ui.viewData.lens = true;
      chartReadThroughLens(state, api);
    }
  },
};

function chartReadThroughLens(state, api) {
  if (flag(state, 'chartRead')) return;
  setFlag(state, 'chartRead');
  api.record('chartRead');
  api.say('Three emblems, three tallies of stars. Noted in the logbook.');
}

/** The magnifier's eye over the chart: the zoomed paper, a brass rim, a wooden handle, a glint. */
function drawLens(ctx, face, content, lx, ly) {
  const r = LENS.radius;
  const z = LENS.zoom;
  ctx.save();
  ctx.beginPath();
  ctx.arc(lx, ly, r, 0, Math.PI * 2);
  ctx.clip();
  ctx.fillStyle = PALETTE.parchment;
  ctx.fillRect(lx - r, ly - r, r * 2, r * 2);
  const sx = (lx - content.x - r / z) * RESOLUTION;
  const sy = (ly - content.y - r / z) * RESOLUTION;
  const sw = (r * 2 * RESOLUTION) / z;
  ctx.drawImage(face, sx, sy, sw, sw, lx - r, ly - r, r * 2, r * 2);
  // glass: a cool tint at the edge, a highlight across the top-left
  ctx.fillStyle = radial(ctx, lx, ly, r, [[0.62, 'rgba(160, 200, 255, 0)'], [1, 'rgba(120, 160, 230, 0.28)']]);
  ctx.fillRect(lx - r, ly - r, r * 2, r * 2);
  ctx.fillStyle = radial(ctx, lx - r * 0.35, ly - r * 0.45, r * 0.9, [[0, 'rgba(255, 255, 255, 0.28)'], [0.5, 'rgba(255, 255, 255, 0.05)'], [1, 'rgba(255, 255, 255, 0)']]);
  ctx.fillRect(lx - r, ly - r, r * 2, r * 2);
  ctx.restore();
  // shadow, rim and handle
  ctx.save();
  ctx.translate(lx, ly);
  ctx.rotate(Math.PI / 4);
  ctx.fillStyle = 'rgba(0, 0, 0, 0.35)';
  ctx.beginPath();
  ctx.ellipse(6, 10, r + 8, r + 6, 0, 0, Math.PI * 2);
  ctx.fill();
  pathRoundRect(ctx, r * 0.86, -9, r * 1.25, 18, 8);
  ctx.fillStyle = linear(ctx, 0, -9, 0, 9, [[0, '#7a4e2c'], [0.5, '#3b2313'], [1, '#1f110a']]);
  ctx.fill();
  circle(ctx, r * 2.08, 0, 11, '#2a1a10');
  ctx.rotate(-Math.PI / 4);
  ctx.restore();
  circle(ctx, lx, ly, r + 7, null, 'rgba(0, 0, 0, 0.55)', 10);
  circle(ctx, lx, ly, r + 5, null, linear(ctx, lx - r, ly - r, lx + r, ly + r, [[0, PALETTE.brassLight], [0.5, PALETTE.brass], [1, PALETTE.brassMid]]), 8);
  circle(ctx, lx, ly, r + 1, null, 'rgba(60, 40, 10, 0.9)', 2);
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.7)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(lx, ly, r - 10, Math.PI * 1.05, Math.PI * 1.4);
  ctx.stroke();
}

// ---- the logbook view -------------------------------------------------------------------------------

export const journalView = {
  name: 'journal',
  title: 'Field notes',
  subtitle: 'what the room has taught you so far',
  width: 900,
  height: 560,

  onOpen(state) {
    state.journalUnread = 0;
  },

  draw(ctx, state, panel) {
    const c = panel.content;
    const margin = 10;
    const coverW = c.w - margin * 2;
    const coverH = c.h - margin * 2;
    const cx = c.x + margin;
    const cy = c.y + margin;
    // leather cover, then the block of pages
    pathRoundRect(ctx, cx, cy, coverW, coverH, 10);
    ctx.fillStyle = linear(ctx, cx, cy, cx, cy + coverH, [[0, '#5a2d1a'], [1, '#341708']]);
    ctx.fill();
    speckleLeather(ctx, cx, cy, coverW, coverH);
    pathRoundRect(ctx, cx, cy, coverW, coverH, 10);
    ctx.strokeStyle = 'rgba(0, 0, 0, 0.6)';
    ctx.lineWidth = 2;
    ctx.stroke();
    const pageW = (coverW - 44) / 2;
    const pageH = coverH - 28;
    const left = { x: cx + 16, y: cy + 14, w: pageW, h: pageH };
    const right = { x: cx + coverW - 16 - pageW, y: cy + 14, w: pageW, h: pageH };
    // page edges: a few lines to suggest a thick block
    for (let i = 5; i >= 0; i -= 1) {
      ctx.fillStyle = i % 2 === 0 ? '#c9ad74' : '#d8c08a';
      ctx.fillRect(left.x + 3 + i, left.y + 3 + i, left.w, left.h);
      ctx.fillRect(right.x - 1, right.y + 3 + i, right.w, right.h);
    }
    parchment(ctx, left.x, left.y, left.w, left.h, 21);
    parchment(ctx, right.x, right.y, right.w, right.h, 22);
    // the gutter
    ctx.fillStyle = linear(ctx, cx + coverW / 2 - 26, 0, cx + coverW / 2 + 26, 0, [[0, 'rgba(60, 36, 12, 0)'], [0.5, 'rgba(60, 36, 12, 0.42)'], [1, 'rgba(60, 36, 12, 0)']]);
    ctx.fillRect(cx + coverW / 2 - 26, left.y, 52, left.h);
    // ribbon
    ctx.fillStyle = PALETTE.red;
    ctx.beginPath();
    ctx.moveTo(cx + coverW / 2 - 6, cy + coverH - 40);
    ctx.lineTo(cx + coverW / 2 + 6, cy + coverH - 40);
    ctx.lineTo(cx + coverW / 2 + 6, cy + coverH + 26);
    ctx.lineTo(cx + coverW / 2, cy + coverH + 16);
    ctx.lineTo(cx + coverW / 2 - 6, cy + coverH + 26);
    ctx.closePath();
    ctx.fill();

    const entries = state.journal.map((id) => CLUES[id]).filter(Boolean);
    const pages = [left, right];
    const perPage = Math.max(1, Math.ceil(Math.max(1, entries.length) / 2));
    entries.forEach((entry, index) => {
      const page = pages[Math.min(1, Math.floor(index / perPage))];
      drawJournalEntry(ctx, entry, page, index % perPage, perPage);
    });
    if (entries.length === 0) {
      setFont(ctx, 19, 'normal', 'italic');
      ctx.fillStyle = 'rgba(70, 50, 26, 0.8)';
      ctx.textAlign = 'center';
      ctx.fillText('Nothing noted yet. Look closely at what the room shows you.', left.x + left.w / 2, left.y + 90);
    }
    // page heads
    for (const page of pages) {
      setFont(ctx, 15, 'bold');
      ctx.fillStyle = 'rgba(60, 40, 18, 0.9)';
      spacedText(ctx, page === left ? 'FIELD NOTES' : 'AND WHAT THEY MEAN', page.x + page.w / 2, page.y + 30, 2.5, 'center');
      line(ctx, page.x + 28, page.y + 40, page.x + page.w - 28, page.y + 40, 'rgba(60, 40, 18, 0.5)', 1);
    }
    // the idle thought, only while the room has stalled
    if (state.ui.hintUp) {
      const hint = hintForProgress(state);
      ctx.fillStyle = 'rgba(184, 50, 42, 0.12)';
      pathRoundRect(ctx, right.x + 22, right.y + right.h - 76, right.w - 44, 56, 6);
      ctx.fill();
      setFont(ctx, 15, 'normal', 'italic');
      ctx.fillStyle = RED_INK;
      paragraph(ctx, `A thought: ${hint}`, right.x + 34, right.y + right.h - 52, right.w - 68, 19, RED_INK, { size: 15, style: 'italic' });
    }
  },
};

function drawJournalEntry(ctx, entry, page, row, perPage) {
  const top = page.y + 60 + (row * (page.h - 80)) / perPage;
  const x = page.x + 30;
  const w = page.w - 60;
  drawStar(ctx, x + 6, top - 5, 6, 'rgba(42, 53, 86, 0.9)', { inner: 0.4, points: 4 });
  setFont(ctx, 17, 'bold');
  ctx.fillStyle = 'rgba(48, 32, 14, 0.95)';
  ctx.textAlign = 'left';
  ctx.fillText(entry.title, x + 22, top);
  let bottom = paragraph(ctx, entry.body, x + 22, top + 22, w - 22, 18, 'rgba(58, 40, 18, 0.9)', { size: 14.5, style: 'italic' });
  if (entry.foot) {
    bottom = paragraph(ctx, entry.foot, x + 22, bottom + 2, w - 22, 17, 'rgba(120, 40, 30, 0.9)', { size: 13, style: 'italic' });
  }
  line(ctx, x + 22, bottom + 4, x + 22 + Math.min(w - 30, 220), bottom + 4, 'rgba(60, 40, 18, 0.25)', 1);
}

function speckleLeather(ctx, x, y, w, h) {
  ctx.save();
  ctx.beginPath();
  ctx.rect(x, y, w, h);
  ctx.clip();
  for (let i = 0; i < 260; i += 1) {
    const px = x + hash(i, 3) * w;
    const py = y + hash(7, i) * h;
    ctx.fillStyle = hash(i, 9) > 0.5 ? 'rgba(255, 200, 150, 0.06)' : 'rgba(0, 0, 0, 0.18)';
    ctx.fillRect(px, py, 1.5, 1.5);
  }
  ctx.restore();
}
