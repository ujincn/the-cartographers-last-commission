// render-room.js — the attic as it stands before anything is touched: the shed roof and its
// skylight, the plaster wall, the floor boards, the bookshelf with its eight books, the star chart
// on its rod, the cartographer's desk and what lies on it, the lamp, the rug, the door's casing and
// the hook the magnifier hangs from. None of it ever changes, so main.js paints it once into a
// layer and the moving things (render-props.js) are drawn over that every frame.

import { ROOM, VIEWPORT } from './layout.js';
import {
  PALETTE as P, circle, contactShadow, drawStar, fillHorizontal, fillPolygon, fillVertical, glow, hash, line, oakBoard, linear,
  parchment, pathPolygon, pathRoundRect, radial, setFont, shade, lighten, speckle,
} from './render-kit.js';
import { drawStarChart } from './clues.js';

export function createRoomLayer() {
  const layer = document.createElement('canvas');
  layer.width = VIEWPORT.width;
  layer.height = VIEWPORT.height;
  paintRoom(layer.getContext('2d'));
  return layer;
}

export function paintRoom(ctx) {
  drawCeiling(ctx);
  drawWall(ctx);
  drawFloor(ctx);
  drawSkirting(ctx);
  drawSkylight(ctx);
  drawCobwebs(ctx);
  drawCornerPost(ctx);
  drawRug(ctx);
  drawDoorCasing(ctx);
  drawBookshelf(ctx);
  drawChart(ctx);
  drawDesk(ctx);
  drawLamp(ctx);
  drawDeskProps(ctx);
  drawRolledCharts(ctx);
  drawMagnifierHook(ctx);
}

// ---- the shell: roof, wall, floor -------------------------------------------------------------------

function drawCeiling(ctx) {
  const [low, high] = ROOM.ceiling;
  const depth = ROOM.beamDepth;
  fillPolygon(ctx, [{ x: 0, y: 0 }, { x: 1280, y: 0 }, { x: high.x, y: high.y }, { x: low.x, y: low.y }], linear(ctx, 0, 0, 0, low.y, [[0, P.ceiling[0]], [1, P.ceiling[1]]]));
  ctx.save();
  pathPolygon(ctx, [{ x: 0, y: 0 }, { x: 1280, y: 0 }, { x: high.x, y: high.y }, { x: low.x, y: low.y }]);
  ctx.clip();
  // the boards of the roof, running with the slope
  for (let k = 24; k <= 168; k += 24) {
    ctx.strokeStyle = 'rgba(0, 0, 0, 0.38)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(0, low.y - k);
    ctx.lineTo(1280, high.y - k);
    ctx.stroke();
  }
  // rafters
  for (const k of [54, 108, 162]) {
    const strip = [{ x: 0, y: low.y - k }, { x: 1280, y: high.y - k }, { x: 1280, y: high.y - k + 13 }, { x: 0, y: low.y - k + 13 }];
    fillPolygon(ctx, strip, linear(ctx, 0, low.y - k, 0, low.y - k + 13, [[0, '#2c2019'], [1, '#160f0a']]));
    ctx.strokeStyle = 'rgba(255, 235, 200, 0.07)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(0, low.y - k + 1);
    ctx.lineTo(1280, high.y - k + 1);
    ctx.stroke();
  }
  ctx.restore();
  // the wall plate: the heavy beam along the roof's edge
  const plate = [{ x: 0, y: low.y }, { x: 1280, y: high.y }, { x: 1280, y: high.y + depth }, { x: 0, y: low.y + depth }];
  fillPolygon(ctx, plate, linear(ctx, 0, low.y, 0, low.y + depth, [[0, '#4a3626'], [0.45, '#3a2a1d'], [1, '#241810']]));
  ctx.strokeStyle = 'rgba(255, 235, 200, 0.14)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(0, low.y + 1);
  ctx.lineTo(1280, high.y + 1);
  ctx.stroke();
  fillPolygon(ctx, [{ x: 0, y: low.y + depth }, { x: 1280, y: high.y + depth }, { x: 1280, y: high.y + depth + 12 }, { x: 0, y: low.y + depth + 12 }], linear(ctx, 0, low.y + depth, 0, low.y + depth + 12, [[0, 'rgba(0, 0, 0, 0.4)'], [1, 'rgba(0, 0, 0, 0)']]));
}

function wallTop(x) {
  const [low, high] = ROOM.ceiling;
  return low.y + ((high.y - low.y) * x) / 1280 + ROOM.beamDepth;
}

function drawWall(ctx) {
  const top = [{ x: 0, y: wallTop(0) }, { x: 1280, y: wallTop(1280) }];
  fillPolygon(ctx, [top[0], top[1], { x: 1280, y: ROOM.floorLine }, { x: 0, y: ROOM.floorLine }], linear(ctx, 0, 0, 0, ROOM.floorLine, [[0, P.wall[0]], [0.7, P.wall[1]], [1, shade(P.wall[1], 0.12)]]));
  ctx.save();
  pathPolygon(ctx, [top[0], top[1], { x: 1280, y: ROOM.floorLine }, { x: 0, y: ROOM.floorLine }]);
  ctx.clip();
  // old plaster: mottled, a little stained
  for (let i = 0; i < 70; i += 1) {
    const x = hash(i, 11) * 1280;
    const y = 60 + hash(12, i) * 420;
    const r = 30 + hash(i, 13) * 80;
    const light = hash(i, 14) > 0.5;
    glow(ctx, x, y, r, [[0, light ? 'rgba(255, 240, 210, 0.035)' : 'rgba(0, 0, 0, 0.07)'], [1, 'rgba(0, 0, 0, 0)']]);
  }
  // damp streaks down from the beam
  for (let i = 0; i < 6; i += 1) {
    const x = 120 + hash(i, 21) * 1000;
    fillVertical(ctx, x, wallTop(x), 10 + hash(i, 22) * 16, 90 + hash(i, 23) * 140, [[0, 'rgba(0, 0, 0, 0.12)'], [1, 'rgba(0, 0, 0, 0)']]);
  }
  // two hairline cracks
  ctx.strokeStyle = 'rgba(0, 0, 0, 0.3)';
  ctx.lineWidth = 0.8;
  for (const crack of [[1000, 120, 1012, 190, 1004, 250], [360, 300, 372, 340, 366, 400]]) {
    ctx.beginPath();
    ctx.moveTo(crack[0], crack[1]);
    ctx.quadraticCurveTo(crack[2], crack[3], crack[4], crack[5]);
    ctx.stroke();
  }
  ctx.restore();
}

function drawFloor(ctx) {
  const top = ROOM.floorLine;
  fillVertical(ctx, 0, top, 1280, 720 - top, [[0, P.floor[0]], [1, P.floor[1]]]);
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, top, 1280, 720 - top);
  ctx.clip();
  let y = top;
  const widths = [11, 13, 15, 17, 20, 23, 26, 30, 34, 38, 42];
  widths.forEach((w, row) => {
    // the gap between boards, then the lit lip of the next board
    ctx.fillStyle = 'rgba(0, 0, 0, 0.5)';
    ctx.fillRect(0, y, 1280, 1.6);
    ctx.fillStyle = 'rgba(255, 230, 190, 0.04)';
    ctx.fillRect(0, y + 1.6, 1280, 1);
    // board ends
    const seams = 3 + Math.floor(hash(row, 31) * 3);
    for (let s = 0; s < seams; s += 1) {
      const x = hash(row * 9 + s, 33) * 1280;
      ctx.fillStyle = 'rgba(0, 0, 0, 0.32)';
      ctx.fillRect(x, y, 1.2, w);
    }
    // grain
    for (let g = 0; g < 2; g += 1) {
      const gy = y + 3 + hash(row, 40 + g) * (w - 5);
      ctx.strokeStyle = 'rgba(0, 0, 0, 0.12)';
      ctx.lineWidth = 0.8;
      ctx.beginPath();
      ctx.moveTo(0, gy);
      ctx.bezierCurveTo(300, gy + (hash(row, g) - 0.5) * 4, 800, gy + (hash(g, row) - 0.5) * 4, 1280, gy);
      ctx.stroke();
    }
    y += w;
  });
  // the wall's shadow on the boards
  fillVertical(ctx, 0, top, 1280, 26, [[0, 'rgba(0, 0, 0, 0.55)'], [1, 'rgba(0, 0, 0, 0)']]);
  ctx.restore();
}

function drawSkirting(ctx) {
  const y = ROOM.floorLine - 11;
  fillVertical(ctx, 0, y, 1280, 11, [[0, '#2c211a'], [1, '#150e0a']]);
  ctx.fillStyle = 'rgba(255, 235, 200, 0.09)';
  ctx.fillRect(0, y, 1280, 1);
}

// ---- the skylight -----------------------------------------------------------------------------------

function drawSkylight(ctx) {
  const s = ROOM.skylight;
  ctx.save();
  ctx.translate(s.cx, s.cy);
  ctx.rotate(s.tilt);
  const f = 9;
  // its shadow on the ceiling boards
  pathRoundRect(ctx, -s.w / 2 - f - 3, -s.h / 2 - f + 2, s.w + f * 2 + 10, s.h + f * 2 + 10, 4);
  ctx.fillStyle = 'rgba(0, 0, 0, 0.45)';
  ctx.fill();
  // frame
  pathRoundRect(ctx, -s.w / 2 - f, -s.h / 2 - f, s.w + f * 2, s.h + f * 2, 3);
  ctx.fillStyle = linear(ctx, 0, -s.h / 2 - f, 0, s.h / 2 + f, [[0, '#3d2c1f'], [1, '#1a110b']]);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255, 235, 200, 0.16)';
  ctx.lineWidth = 1;
  ctx.stroke();
  // the night outside
  ctx.save();
  ctx.beginPath();
  ctx.rect(-s.w / 2, -s.h / 2, s.w, s.h);
  ctx.clip();
  fillVertical(ctx, -s.w / 2, -s.h / 2, s.w, s.h, [[0, '#0a1531'], [0.55, '#15294f'], [1, '#28466f']]);
  const mx = -s.w / 2 + 44;
  const my = -s.h / 2 + 32;
  glow(ctx, mx, my, 74, [[0, 'rgba(214, 228, 247, 0.6)'], [0.4, 'rgba(160, 190, 235, 0.18)'], [1, 'rgba(160, 190, 235, 0)']]);
  circle(ctx, mx, my, 19, '#eef3fb');
  circle(ctx, mx - 5, my + 3, 3.4, 'rgba(165, 182, 210, 0.55)');
  circle(ctx, mx + 6, my - 6, 2.4, 'rgba(165, 182, 210, 0.5)');
  circle(ctx, mx + 3, my + 8, 1.8, 'rgba(165, 182, 210, 0.5)');
  for (let i = 0; i < 22; i += 1) {
    const x = -s.w / 2 + 6 + hash(i, 4) * (s.w - 12);
    const y = -s.h / 2 + 6 + hash(5, i) * (s.h - 12);
    if (Math.hypot(x - mx, y - my) < 30) continue;
    ctx.globalAlpha = 0.5 + hash(i, 6) * 0.5;
    drawStar(ctx, x, y, 1 + hash(i, 7) * 1.6, '#e6edf8', { inner: 0.35, points: 4 });
  }
  ctx.globalAlpha = 1;
  // a bank of cloud below the moon
  ctx.fillStyle = 'rgba(12, 22, 46, 0.75)';
  ctx.beginPath();
  ctx.ellipse(mx + 20, s.h / 2 - 16, 60, 11, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(30, 50, 90, 0.6)';
  ctx.beginPath();
  ctx.ellipse(mx - 30, s.h / 2 - 24, 44, 8, 0, 0, Math.PI * 2);
  ctx.fill();
  // frost creeping in from the corners
  for (const [fx, fy] of [[-s.w / 2, -s.h / 2], [s.w / 2, -s.h / 2], [-s.w / 2, s.h / 2], [s.w / 2, s.h / 2]]) {
    glow(ctx, fx, fy, 30, [[0, 'rgba(230, 240, 255, 0.22)'], [1, 'rgba(230, 240, 255, 0)']]);
  }
  ctx.restore();
  // mullions and inner bevel
  ctx.fillStyle = '#1a120c';
  ctx.fillRect(-3, -s.h / 2, 6, s.h);
  ctx.fillRect(-s.w / 2, -3, s.w, 6);
  ctx.fillStyle = 'rgba(255, 235, 200, 0.12)';
  ctx.fillRect(-3, -s.h / 2, 1.5, s.h);
  ctx.fillRect(-s.w / 2, -3, s.w, 1.5);
  pathRoundRect(ctx, -s.w / 2, -s.h / 2, s.w, s.h, 2);
  ctx.strokeStyle = 'rgba(0, 0, 0, 0.65)';
  ctx.lineWidth = 2;
  ctx.stroke();
  // the brass latch
  pathRoundRect(ctx, -10, s.h / 2 + f - 5, 20, 9, 2);
  ctx.fillStyle = linear(ctx, 0, s.h / 2, 0, s.h / 2 + f, [[0, P.brassLight], [1, P.brassMid]]);
  ctx.fill();
  circle(ctx, 0, s.h / 2 + f, 2.6, P.brassDark);
  ctx.restore();
}

function drawCobwebs(ctx) {
  ctx.save();
  ctx.strokeStyle = 'rgba(220, 230, 245, 0.09)';
  ctx.lineWidth = 0.8;
  const rays = [[120, 0], [86, 16], [46, 40], [16, 78], [0, 118]];
  for (const [x, y] of rays) {
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(x, y);
    ctx.stroke();
  }
  for (const t of [0.3, 0.55, 0.8]) {
    ctx.beginPath();
    rays.forEach(([x, y], i) => {
      const sag = 1 - 0.12 * Math.sin((i / (rays.length - 1)) * Math.PI);
      if (i === 0) ctx.moveTo(x * t * sag, y * t * sag);
      else ctx.lineTo(x * t * sag, y * t * sag);
    });
    ctx.stroke();
  }
  ctx.restore();
}

function drawCornerPost(ctx) {
  const post = ROOM.post;
  const top = wallTop(post.x + post.w / 2) - 2;
  fillPolygon(ctx, [{ x: post.x, y: top + 1.5 }, { x: post.x + post.w, y: top - 1.5 }, { x: post.x + post.w, y: ROOM.floorLine }, { x: post.x, y: ROOM.floorLine }], linear(ctx, post.x, 0, post.x + post.w, 0, [[0, '#1c130c'], [0.35, '#3b2a1e'], [1, '#1a110b']]));
  ctx.fillStyle = 'rgba(255, 235, 200, 0.07)';
  ctx.fillRect(post.x + post.w * 0.35, top, 1, ROOM.floorLine - top);
  for (const ky of [250, 372]) {
    ctx.fillStyle = 'rgba(0, 0, 0, 0.3)';
    ctx.beginPath();
    ctx.ellipse(post.x + post.w * 0.55, ky, 4, 7, 0, 0, Math.PI * 2);
    ctx.fill();
  }
}

// ---- the rug ----------------------------------------------------------------------------------------

function rugPoint(u, v) {
  const { back, front } = ROOM.rug;
  const left = back.x + (front.x - back.x) * v;
  const width = back.w + (front.w - back.w) * v;
  return { x: left + u * width, y: back.y + (front.y - back.y) * v };
}

function rugQuad(u0, v0, u1, v1) {
  return [rugPoint(u0, v0), rugPoint(u1, v0), rugPoint(u1, v1), rugPoint(u0, v1)];
}

function drawRug(ctx) {
  const whole = rugQuad(0, 0, 1, 1);
  fillPolygon(ctx, whole, linear(ctx, 0, ROOM.rug.back.y, 0, ROOM.rug.front.y, [[0, P.rug.redDark], [0.5, P.rug.red], [1, shade(P.rug.red, 0.2)]]));
  ctx.save();
  pathPolygon(ctx, whole);
  ctx.clip();
  strokeRugBand(ctx, rugQuad(0.035, 0.05, 0.965, 0.95), P.rug.navy, 9);
  strokeRugBand(ctx, rugQuad(0.085, 0.13, 0.915, 0.87), P.rug.ochre, 2);
  strokeRugBand(ctx, rugQuad(0.1, 0.16, 0.9, 0.84), P.rug.navy, 1);
  // cream diamonds along the navy band
  for (let i = 0; i < 14; i += 1) {
    const p = rugPoint(0.06 + (i * 0.88) / 13, 0.09);
    drawStar(ctx, p.x, p.y, 3.2, P.rug.cream, { inner: 0.45, points: 4 });
    const q = rugPoint(0.06 + (i * 0.88) / 13, 0.91);
    drawStar(ctx, q.x, q.y, 3.6, P.rug.cream, { inner: 0.45, points: 4 });
  }
  // the medallion on the front band, and the knots that trace stars on either side
  const m = rugPoint(0.5, 0.78);
  ctx.fillStyle = P.rug.navy;
  ctx.beginPath();
  ctx.ellipse(m.x, m.y, 74, 19, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = P.rug.ochre;
  ctx.lineWidth = 2;
  ctx.stroke();
  linkedStars(ctx, rugPoint(0.5, 0.78), 30, 11, 5);
  linkedStars(ctx, rugPoint(0.17, 0.7), 22, 9, 3);
  linkedStars(ctx, rugPoint(0.83, 0.7), 24, 9, 2);
  // wear
  speckle(ctx, whole[0].x, whole[0].y, whole[1].x - whole[0].x, whole[2].y - whole[1].y, 900, 5, 'rgba(255, 235, 200, 0.07)', 1.6);
  ctx.restore();
  // fringe along the front edge
  ctx.strokeStyle = 'rgba(217, 196, 154, 0.7)';
  ctx.lineWidth = 1.4;
  for (let x = ROOM.rug.front.x + 4; x < ROOM.rug.front.x + ROOM.rug.front.w - 4; x += 6) {
    ctx.beginPath();
    ctx.moveTo(x, ROOM.rug.front.y);
    ctx.lineTo(x + 1, ROOM.rug.front.y + 6);
    ctx.stroke();
  }
}

function strokeRugBand(ctx, quad, color, width) {
  pathPolygon(ctx, quad);
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.stroke();
}

/** `count` cream knots joined by thread: the shapes of the circled constellations, worked in wool. */
function linkedStars(ctx, centre, rx, ry, count) {
  const points = [];
  for (let i = 0; i < count; i += 1) {
    const a = -Math.PI / 2 + (i * Math.PI * 2) / count;
    points.push({ x: centre.x + Math.cos(a) * rx, y: centre.y + Math.sin(a) * ry });
  }
  ctx.strokeStyle = P.rug.ochre;
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  points.forEach((p, i) => (i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
  if (count > 2) ctx.closePath();
  ctx.stroke();
  for (const p of points) circle(ctx, p.x, p.y, 2.6, P.rug.cream);
}

// ---- the door's casing ------------------------------------------------------------------------------

export function drawDoorCasing(ctx) {
  const c = ROOM.doorCasing;
  const d = ROOM.door;
  // shadow the casing throws on the wall
  fillHorizontal(ctx, c.x + c.w, c.y + 6, 14, c.h, [[0, 'rgba(0, 0, 0, 0.4)'], [1, 'rgba(0, 0, 0, 0)']]);
  // the dark beyond, should the door ever stand open
  ctx.fillStyle = '#07080a';
  ctx.fillRect(d.x, d.y, d.w, d.h);
  oakBoard(ctx, c.x, c.y, c.w, 12, { seed: 61 });
  oakBoard(ctx, c.x, c.y + 12, 12, c.h - 12, { seed: 62, grains: 2 });
  oakBoard(ctx, c.x + c.w - 12, c.y + 12, 12, c.h - 12, { seed: 63, grains: 2 });
  ctx.fillStyle = 'rgba(255, 235, 200, 0.14)';
  ctx.fillRect(c.x, c.y, c.w, 1);
  ctx.fillRect(c.x, c.y + 12, 1, c.h - 12);
  ctx.fillRect(c.x + c.w - 12, c.y + 12, 1, c.h - 12);
  ctx.strokeStyle = 'rgba(0, 0, 0, 0.7)';
  ctx.lineWidth = 2;
  ctx.strokeRect(d.x - 1, d.y - 1, d.w + 2, d.h + 2);
  // threshold and the shadow it lays on the boards
  const t = ROOM.threshold;
  oakBoard(ctx, t.x, t.y, t.w, t.h, { seed: 64, light: '#5a3f28', mid: '#3e2a18', dark: '#22160c' });
  fillVertical(ctx, t.x, t.y + t.h, t.w, 16, [[0, 'rgba(0, 0, 0, 0.5)'], [1, 'rgba(0, 0, 0, 0)']]);
}

// ---- the bookshelf ----------------------------------------------------------------------------------

const NUMBERED_BOOKS = [
  { w: 54, numeral: 'IV', color: P.book.oxblood },
  { w: 50, numeral: 'II', color: P.book.teal },
  { w: 56, numeral: 'VI', color: P.book.navy },
  { w: 48, numeral: 'I', color: P.book.olive },
];
const PLAIN_BOOKS = [
  { w: 58, color: P.book.brown },
  { w: 44, color: P.book.green },
  { w: 60, color: P.book.grey },
  { w: 50, color: P.book.plum, lean: -0.22 },
];

export function drawBookshelf(ctx) {
  const bs = ROOM.bookshelf;
  for (const boardY of bs.boards) {
    fillVertical(ctx, bs.x, boardY + 13, bs.w + 8, 12, [[0, 'rgba(0, 0, 0, 0.45)'], [1, 'rgba(0, 0, 0, 0)']]);
    for (const bx of [bs.x + 14, bs.x + bs.w - 34]) {
      fillPolygon(ctx, [{ x: bx, y: boardY + 13 }, { x: bx + 20, y: boardY + 13 }, { x: bx, y: boardY + 46 }], linear(ctx, bx, boardY, bx + 20, boardY, [[0, '#1c120b'], [1, '#3a2a1d']]));
    }
    oakBoard(ctx, bs.x - 6, boardY, bs.w + 12, 13, { seed: boardY });
    ctx.fillStyle = 'rgba(255, 235, 200, 0.16)';
    ctx.fillRect(bs.x - 6, boardY, bs.w + 12, 1);
  }
  let x = bs.x + 12;
  for (const book of NUMBERED_BOOKS) {
    drawBookSpine(ctx, x, bs.boards[0] - bs.bookHeight, book.w, bs.bookHeight, book.color, book.numeral);
    x += book.w + 6;
  }
  x = bs.x + 12;
  for (const book of PLAIN_BOOKS) {
    drawBookSpine(ctx, x, bs.boards[1] - bs.bookHeight, book.w, bs.bookHeight, book.color, null, book.lean || 0);
    x += book.w + (book.lean ? 2 : 6);
  }
}

/** One book seen spine-on, standing on `bottomY`; a numeral makes it one of the four that count. */
export function drawBookSpine(ctx, x, y, w, h, color, numeral, lean = 0) {
  ctx.save();
  ctx.translate(x, y + h);
  ctx.rotate(lean);
  ctx.translate(-x, -(y + h));
  fillHorizontal(ctx, x + w, y + 5, 10, h - 5, [[0, 'rgba(0, 0, 0, 0.4)'], [1, 'rgba(0, 0, 0, 0)']]);
  fillHorizontal(ctx, x, y, w, h, [[0, shade(color, 0.38)], [0.2, lighten(color, 0.14)], [0.55, color], [1, shade(color, 0.42)]]);
  ctx.fillStyle = 'rgba(0, 0, 0, 0.4)';
  ctx.fillRect(x + 2, y, w - 4, 2);
  ctx.fillStyle = 'rgba(255, 240, 210, 0.12)';
  ctx.fillRect(x + 1, y + 2, 1, h - 4);
  if (numeral) {
    ctx.fillStyle = 'rgba(0, 0, 0, 0.25)';
    ctx.fillRect(x + 3, y + h * 0.66, w - 6, 1);
    const gold = '#dcb45e';
    ctx.fillStyle = gold;
    ctx.fillRect(x + 4, y + 9, w - 8, 3);
    ctx.fillRect(x + 4, y + h - 14, w - 8, 3);
    ctx.fillStyle = 'rgba(220, 180, 94, 0.6)';
    ctx.fillRect(x + 4, y + 15, w - 8, 1);
    ctx.fillRect(x + 4, y + h - 19, w - 8, 1);
    setFont(ctx, h * 0.27, 'bold');
    ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(0, 0, 0, 0.55)';
    ctx.fillText(numeral, x + w / 2 + 1, y + h * 0.5 + 1);
    ctx.fillStyle = '#efd48a';
    ctx.fillText(numeral, x + w / 2, y + h * 0.5);
    drawStar(ctx, x + w / 2, y + h * 0.6, 3.4, gold, { inner: 0.45, points: 4 });
  } else {
    ctx.fillStyle = 'rgba(0, 0, 0, 0.28)';
    ctx.fillRect(x + 4, y + 12, w - 8, 2);
    ctx.fillRect(x + 4, y + h - 18, w - 8, 2);
    ctx.fillStyle = 'rgba(0, 0, 0, 0.18)';
    ctx.fillRect(x + 3, y + h * 0.68, w - 6, 1);
  }
  ctx.restore();
}

// ---- the chart on its rod ---------------------------------------------------------------------------

export function drawChart(ctx) {
  const c = ROOM.chart;
  const rod = ROOM.chartRod;
  fillHorizontal(ctx, c.x + c.w, c.y + 6, 14, c.h, [[0, 'rgba(0, 0, 0, 0.4)'], [1, 'rgba(0, 0, 0, 0)']]);
  fillVertical(ctx, c.x + 6, c.y + c.h, c.w, 12, [[0, 'rgba(0, 0, 0, 0.35)'], [1, 'rgba(0, 0, 0, 0)']]);
  drawStarChart(ctx, c.x, c.y, c.w, c.h);
  // the roller the paper hangs from, and the one it rolls onto
  ctx.fillStyle = linear(ctx, 0, rod.y, 0, rod.y + rod.h, [[0, '#4a3320'], [1, '#1d120a']]);
  ctx.fillRect(rod.x, rod.y, rod.w, rod.h);
  ctx.fillStyle = 'rgba(255, 235, 200, 0.18)';
  ctx.fillRect(rod.x, rod.y, rod.w, 1);
  for (const fx of [rod.x - 2, rod.x + rod.w + 2]) {
    circle(ctx, fx, rod.y + rod.h / 2, 7, linear(ctx, fx - 7, rod.y, fx + 7, rod.y + 8, [[0, P.brassLight], [0.5, P.brass], [1, P.brassDark]]));
  }
  ctx.fillStyle = linear(ctx, 0, c.y + c.h - 1, 0, c.y + c.h + 7, [[0, '#3a2818'], [1, '#150d07']]);
  ctx.fillRect(c.x - 8, c.y + c.h - 1, c.w + 16, 8);
  for (const fx of [c.x - 10, c.x + c.w + 10]) {
    circle(ctx, fx, c.y + c.h + 3, 5, P.brassMid);
  }
}

// ---- the desk ---------------------------------------------------------------------------------------

export function drawDesk(ctx) {
  const d = ROOM.desk;
  contactShadow(ctx, d.x + d.w / 2, d.bottom + 6, 236, 20, 0.6);
  // legs, turned
  for (const lx of d.legs) {
    fillHorizontal(ctx, lx, d.topBottom, 18, d.bottom - d.topBottom, [[0, '#2a1a0f'], [0.4, '#6a4a2e'], [1, '#1e120a']]);
    for (const ry of [d.topBottom + 22, d.topBottom + 30, d.bottom - 36, d.bottom - 26]) {
      ctx.fillStyle = 'rgba(0, 0, 0, 0.28)';
      ctx.fillRect(lx, ry, 18, 3);
      ctx.fillStyle = 'rgba(255, 235, 200, 0.08)';
      ctx.fillRect(lx, ry + 3, 18, 1);
    }
    ctx.fillStyle = '#1a1008';
    ctx.fillRect(lx - 3, d.bottom - 8, 24, 8);
  }
  // the carcass between the legs and the two drawers that never move
  fillVertical(ctx, d.x + 16, d.topBottom, d.w - 32, 86, [[0, '#2b1b10'], [1, '#3b2718']]);
  fillVertical(ctx, d.x + 16, d.topBottom, d.w - 32, 12, [[0, 'rgba(0, 0, 0, 0.55)'], [1, 'rgba(0, 0, 0, 0)']]);
  drawDrawerFront(ctx, ROOM.drawers[0], false);
  drawDrawerFront(ctx, ROOM.drawers[2], false);
  // the top
  const top = [{ x: d.x + 12, y: d.y }, { x: d.x + d.w - 12, y: d.y }, { x: d.x + d.w, y: d.y + 24 }, { x: d.x, y: d.y + 24 }];
  fillPolygon(ctx, top, linear(ctx, 0, d.y, 0, d.y + 24, [[0, '#8a6442'], [1, '#6a4a2e']]));
  ctx.save();
  pathPolygon(ctx, top);
  ctx.clip();
  for (let i = 0; i < 5; i += 1) {
    const gy = d.y + 4 + i * 4.5;
    ctx.strokeStyle = 'rgba(40, 20, 8, 0.22)';
    ctx.lineWidth = 0.9;
    ctx.beginPath();
    ctx.moveTo(d.x, gy);
    ctx.bezierCurveTo(d.x + 140, gy + 2, d.x + 280, gy - 2, d.x + d.w, gy + 1);
    ctx.stroke();
  }
  ctx.restore();
  ctx.fillStyle = 'rgba(255, 240, 210, 0.16)';
  ctx.fillRect(d.x + 12, d.y, d.w - 24, 1);
  // the slab's front edge
  fillVertical(ctx, d.x, d.y + 24, d.w, 12, [[0, '#5c3d25'], [1, '#2e1c0f']]);
  ctx.fillStyle = 'rgba(255, 240, 210, 0.2)';
  ctx.fillRect(d.x, d.y + 24, d.w, 1);
}

/** A drawer's face: an oak panel with a bevel and a brass bail pull; the middle one wears the lock. */
export function drawDrawerFront(ctx, face, lock, shadeAmount = 0) {
  fillVertical(ctx, face.x, face.y, face.w, face.h, [[0, '#7d593a'], [0.5, '#6a4a2e'], [1, '#4a3220']]);
  ctx.fillStyle = `rgba(0, 0, 0, ${0.18 + shadeAmount})`;
  ctx.fillRect(face.x, face.y, face.w, 2);
  ctx.fillRect(face.x, face.y, 2, face.h);
  ctx.fillStyle = 'rgba(255, 235, 200, 0.14)';
  ctx.fillRect(face.x, face.y + face.h - 1, face.w, 1);
  ctx.fillRect(face.x + face.w - 1, face.y, 1, face.h);
  const inset = 9;
  fillVertical(ctx, face.x + inset, face.y + inset, face.w - inset * 2, face.h - inset * 2, [[0, '#8a6644'], [1, '#5e4029']]);
  ctx.strokeStyle = 'rgba(0, 0, 0, 0.4)';
  ctx.lineWidth = 1.2;
  ctx.strokeRect(face.x + inset, face.y + inset, face.w - inset * 2, face.h - inset * 2);
  ctx.strokeStyle = 'rgba(255, 235, 200, 0.12)';
  ctx.strokeRect(face.x + inset + 1.5, face.y + inset + 1.5, face.w - inset * 2 - 3, face.h - inset * 2 - 3);
  // bail pull (the locked drawer keeps it up top, clear of the lock)
  const hx = face.x + face.w / 2;
  const hy = lock ? face.y + 17 : face.y + face.h / 2 - 6;
  const hr = lock ? 12 : 17;
  for (const side of [-1, 1]) {
    circle(ctx, hx + side * hr, hy, 3.6, linear(ctx, hx + side * hr - 4, hy - 4, hx + side * hr + 4, hy + 4, [[0, P.brassLight], [1, P.brassDark]]));
  }
  ctx.strokeStyle = P.brass;
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.arc(hx, hy, hr, 0, Math.PI * 0.92);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(255, 246, 200, 0.45)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.arc(hx, hy - 1, hr, 0.1, Math.PI * 0.8);
  ctx.stroke();
}

// ---- the lamp ---------------------------------------------------------------------------------------

export function drawLamp(ctx) {
  const l = ROOM.lamp;
  // the hot glow under the shade
  glow(ctx, l.shadeX, l.shadeY + 16, 70, [[0, 'rgba(255, 220, 150, 0.55)'], [1, 'rgba(255, 220, 150, 0)']]);
  // base and stem
  ctx.fillStyle = linear(ctx, l.baseX - 26, 0, l.baseX + 26, 0, [[0, P.brassDark], [0.5, P.brassLight], [1, P.brassDark]]);
  ctx.beginPath();
  ctx.ellipse(l.baseX, l.baseY, 26, 7, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(0, 0, 0, 0.35)';
  ctx.beginPath();
  ctx.ellipse(l.baseX + 2, l.baseY + 3, 28, 6, 0, 0, Math.PI);
  ctx.fill();
  fillHorizontal(ctx, l.shadeX - 3, l.shadeY + 12, 6, l.baseY - l.shadeY - 14, [[0, P.brassDark], [0.5, P.brassLight], [1, P.brassMid]]);
  circle(ctx, l.shadeX, l.shadeY + 20, 6, linear(ctx, l.shadeX - 6, l.shadeY + 14, l.shadeX + 6, l.shadeY + 26, [[0, P.brassLight], [1, P.brassMid]]));
  // the green glass shade
  const w = l.shadeW / 2;
  ctx.beginPath();
  ctx.moveTo(l.shadeX - w, l.shadeY + 10);
  ctx.bezierCurveTo(l.shadeX - w, l.shadeY - 22, l.shadeX + w, l.shadeY - 22, l.shadeX + w, l.shadeY + 10);
  ctx.closePath();
  ctx.fillStyle = linear(ctx, l.shadeX - w, 0, l.shadeX + w, 0, [[0, '#0f3f2c'], [0.3, P.glassGreen], [0.6, P.glassGreenLight], [1, '#0e3a28']]);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255, 240, 200, 0.22)';
  ctx.lineWidth = 1.2;
  ctx.stroke();
  // the lit mouth of the shade
  ctx.beginPath();
  ctx.ellipse(l.shadeX, l.shadeY + 10, w, 9, 0, 0, Math.PI * 2);
  ctx.fillStyle = radial(ctx, l.shadeX, l.shadeY + 10, w, [[0, P.lampHot], [0.6, P.lamp], [1, P.lampGlow]]);
  ctx.fill();
  ctx.strokeStyle = P.brassMid;
  ctx.lineWidth = 2;
  ctx.stroke();
  // finial
  circle(ctx, l.shadeX, l.shadeY - 24, 4.5, linear(ctx, l.shadeX - 4, l.shadeY - 28, l.shadeX + 4, l.shadeY - 20, [[0, P.brassLight], [1, P.brassMid]]));
  // glint on the glass
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.3)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.ellipse(l.shadeX - 14, l.shadeY - 2, 12, 7, -0.4, Math.PI * 1.1, Math.PI * 1.6);
  ctx.stroke();
}

// ---- what lies on the desk --------------------------------------------------------------------------

function drawDeskProps(ctx) {
  // the unfinished chart
  const c = ROOM.deskChart;
  const sheet = [{ x: c.x + 10, y: c.y }, { x: c.x + c.w - 10, y: c.y }, { x: c.x + c.w, y: c.y + c.h }, { x: c.x, y: c.y + c.h }];
  fillPolygon(ctx, [{ x: c.x + 14, y: c.y + 4 }, { x: c.x + c.w - 6, y: c.y + 4 }, { x: c.x + c.w + 2, y: c.y + c.h + 3 }, { x: c.x + 2, y: c.y + c.h + 3 }], 'rgba(0, 0, 0, 0.3)');
  ctx.save();
  pathPolygon(ctx, sheet);
  ctx.clip();
  parchment(ctx, c.x, c.y, c.w, c.h + 2, 41);
  ctx.strokeStyle = 'rgba(42, 53, 86, 0.8)';
  ctx.lineWidth = 1;
  // a coast
  ctx.beginPath();
  ctx.moveTo(c.x + 22, c.y + c.h - 4);
  ctx.bezierCurveTo(c.x + 70, c.y + c.h - 14, c.x + 60, c.y + 10, c.x + 120, c.y + 8);
  ctx.bezierCurveTo(c.x + 150, c.y + 7, c.x + 150, c.y + 26, c.x + 176, c.y + 28);
  ctx.stroke();
  // rhumb lines from an unlabeled point
  ctx.strokeStyle = 'rgba(42, 53, 86, 0.35)';
  for (let i = 0; i < 7; i += 1) {
    const a = (i * Math.PI) / 6;
    line(ctx, c.x + 96, c.y + 24, c.x + 96 + Math.cos(a) * 160, c.y + 24 + Math.sin(a) * 22, 'rgba(42, 53, 86, 0.35)', 0.7);
  }
  // the part he never reached: pencil grid only
  ctx.strokeStyle = 'rgba(60, 50, 40, 0.3)';
  for (let i = 0; i < 6; i += 1) line(ctx, c.x + 186 + i * 11, c.y + 4, c.x + 184 + i * 11, c.y + c.h - 2, 'rgba(60, 50, 40, 0.3)', 0.6);
  for (let i = 0; i < 3; i += 1) line(ctx, c.x + 180, c.y + 10 + i * 10, c.x + c.w, c.y + 9 + i * 10, 'rgba(60, 50, 40, 0.3)', 0.6);
  ctx.restore();
  // set square
  const t = ROOM.setSquare;
  fillPolygon(ctx, [{ x: t.x, y: t.y + t.h }, { x: t.x + t.w, y: t.y + t.h }, { x: t.x, y: t.y }], 'rgba(214, 178, 110, 0.55)');
  ctx.strokeStyle = 'rgba(90, 62, 30, 0.8)';
  ctx.lineWidth = 1.2;
  pathPolygon(ctx, [{ x: t.x, y: t.y + t.h }, { x: t.x + t.w, y: t.y + t.h }, { x: t.x, y: t.y }]);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(90, 62, 30, 0.45)';
  pathPolygon(ctx, [{ x: t.x + 8, y: t.y + t.h - 4 }, { x: t.x + 46, y: t.y + t.h - 4 }, { x: t.x + 8, y: t.y + 8 }]);
  ctx.stroke();
  // inkwell and the snapped quill
  const k = ROOM.inkwell;
  fillVertical(ctx, k.x + 2, k.y + 4, k.w - 4, k.h - 4, [[0, '#1b2229'], [0.5, '#0e1216'], [1, '#05070a']]);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.14)';
  ctx.fillRect(k.x + 4, k.y + 7, 3, k.h - 12);
  ctx.fillStyle = linear(ctx, k.x, 0, k.x + k.w, 0, [[0, P.brassDark], [0.5, P.brassLight], [1, P.brassMid]]);
  ctx.fillRect(k.x + 3, k.y, k.w - 6, 6);
  ctx.strokeStyle = '#d8ccb0';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(k.x + k.w / 2, k.y + 2);
  ctx.quadraticCurveTo(k.x + 12, k.y - 24, k.x + 26, k.y - 40);
  ctx.stroke();
  ctx.fillStyle = 'rgba(236, 226, 200, 0.85)';
  ctx.beginPath();
  ctx.moveTo(k.x + 11, k.y - 16);
  ctx.quadraticCurveTo(k.x + 18, k.y - 34, k.x + 30, k.y - 46);
  ctx.quadraticCurveTo(k.x + 20, k.y - 30, k.x + 17, k.y - 12);
  ctx.closePath();
  ctx.fill();
}

function drawRolledCharts(ctx) {
  const r = ROOM.rolledCharts;
  contactShadow(ctx, r.x + r.w / 2, r.y + r.h - 2, 40, 8, 0.5);
  const rolls = [
    { x: r.x + 8, len: 92, tilt: -0.2, band: P.rug.navy },
    { x: r.x + 26, len: 100, tilt: -0.12, band: P.red },
    { x: r.x + 42, len: 86, tilt: -0.04, band: P.rug.ochre },
  ];
  for (const roll of rolls) {
    ctx.save();
    ctx.translate(roll.x, r.y + r.h);
    ctx.rotate(roll.tilt);
    pathRoundRect(ctx, -6, -roll.len, 12, roll.len, 5);
    ctx.fillStyle = linear(ctx, -6, 0, 6, 0, [[0, '#8d6c3e'], [0.4, '#d9c496'], [1, '#6a4a2a']]);
    ctx.fill();
    ctx.fillStyle = roll.band;
    ctx.fillRect(-6, -roll.len * 0.62, 12, 6);
    circle(ctx, 0, -roll.len, 5.5, '#4a3220');
    circle(ctx, 0, -roll.len, 2.6, '#1f150c');
    ctx.restore();
  }
}

export function drawMagnifierHook(ctx) {
  const h = ROOM.magnifierHook;
  pathRoundRect(ctx, h.x - 5, h.y - 8, 10, 12, 2);
  ctx.fillStyle = linear(ctx, h.x - 5, 0, h.x + 5, 0, [[0, P.brassDark], [0.5, P.brassLight], [1, P.brassMid]]);
  ctx.fill();
  ctx.strokeStyle = P.brass;
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.moveTo(h.x, h.y + 3);
  ctx.lineTo(h.x, h.y + 12);
  ctx.arc(h.x - 4, h.y + 12, 4, 0, Math.PI * 0.9);
  ctx.stroke();
  circle(ctx, h.x, h.y - 5, 1.3, P.brassDark);
}
