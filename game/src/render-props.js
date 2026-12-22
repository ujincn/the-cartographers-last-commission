// render-props.js — everything in the room that is not in the room layer because it changes: the
// magnifier on its hook until it is taken; the middle drawer with its brass lock as it slides out;
// the painting as it swings aside on its hinge and the safe it hides (its cover, its socket, its
// door); the oak door leaf with its ring lock swinging open on the moonlight; the title in the
// roof; and the card that ends the game. Each reads its share of state.anim and draws at the
// geometry in layout.js, so the thing you click and the thing you see never drift apart.

import { DRAWER_LOCK, ROOM, TITLE } from './layout.js';
import { ITEM_CRANK, ITEM_STAR_KEY, flag } from './state.js';
import {
  PALETTE as P, brassPlate, circle, contactShadow, drawItemIcon, drawStar, fillHorizontal, fillPolygon, fillVertical, glow,
  linear, pathRoundRect, radial, rivet, setFont, speckle, steelPlate, text,
} from './render-kit.js';
import { drawDoorwayLight, shakeOffset } from './render-effects.js';
import { drawDrawerFront } from './render-room.js';
import { DIAL_TALLIES, drawDial } from './puzzle-dial.js';
import { drawRingLock } from './puzzle-rings.js';

/** Where the "Begin again" button sits on the victory card; main.js tests clicks against it. */
export const VICTORY_BUTTON = { x: 540, y: 396, w: 200, h: 46 };

/** The moving things on the walls and the furniture, in the order the room stacks them. */
export function drawProps(ctx, state, seconds) {
  drawTitle(ctx);
  drawSafe(ctx, state);
  drawPaintingOnWall(ctx, state);
  drawMiddleDrawer(ctx, state);
  drawMagnifier(ctx, state, seconds);
}

/** The bright night beyond the door, then the leaf swinging into the room over it. */
export function drawDoor(ctx, state) {
  drawDoorwayLight(ctx, state);
  drawDoorLeaf(ctx, state);
}

// ---- the title --------------------------------------------------------------------------------------

function drawTitle(ctx) {
  ctx.save();
  ctx.shadowColor = 'rgba(0, 0, 0, 0.85)';
  ctx.shadowBlur = 8;
  text(ctx, 'The Cartographer\u2019s', TITLE.x, TITLE.y + 20, P.cream, { size: 21, weight: 'bold' });
  text(ctx, 'Last Commission', TITLE.x, TITLE.y + 44, P.cream, { size: 21, weight: 'bold' });
  text(ctx, 'an attic escape room', TITLE.x + 1, TITLE.y + 66, 'rgba(214, 196, 160, 0.78)', { size: 13, style: 'italic' });
  ctx.restore();
}

// ---- the magnifier on its hook ----------------------------------------------------------------------

function drawMagnifier(ctx, state, seconds) {
  if (flag(state, 'hasMagnifier')) return;
  const m = ROOM.magnifier;
  const hook = ROOM.magnifierHook;
  const pivotY = hook.y + 12;
  // it stirs a little in the draught from the skylight: decoration only, and still at t = 0
  const sway = Math.sin(seconds * 0.9) * 0.035;
  ctx.save();
  ctx.translate(hook.x, pivotY);
  ctx.rotate(sway);
  ctx.translate(-hook.x, -pivotY);
  glow(ctx, m.cx + 9, m.cy + 10, 36, [[0, 'rgba(0, 0, 0, 0.38)'], [1, 'rgba(0, 0, 0, 0)']]);
  // the handle, hung from the hook's curl
  pathRoundRect(ctx, hook.x - 8, pivotY + 2, 9, m.cy - m.r - pivotY + 2, 3);
  ctx.fillStyle = linear(ctx, hook.x - 8, 0, hook.x + 1, 0, [[0, '#7a4e2c'], [0.5, '#3b2313'], [1, '#1f110a']]);
  ctx.fill();
  // the glass, the rim, a glint
  circle(ctx, m.cx, m.cy, m.r, radial(ctx, m.cx - m.r * 0.3, m.cy - m.r * 0.3, m.r * 1.2, [[0, 'rgba(255, 255, 255, 0.5)'], [0.4, 'rgba(170, 200, 240, 0.3)'], [1, 'rgba(60, 90, 150, 0.35)']]));
  circle(ctx, m.cx, m.cy, m.r, null, P.brassDark, 4);
  circle(ctx, m.cx, m.cy, m.r, null, linear(ctx, m.cx - m.r, m.cy - m.r, m.cx + m.r, m.cy + m.r, [[0, P.brassLight], [0.5, P.brass], [1, P.brassMid]]), 2.4);
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.8)';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.arc(m.cx, m.cy, m.r * 0.6, Math.PI * 1.1, Math.PI * 1.45);
  ctx.stroke();
  ctx.restore();
}

// ---- the middle drawer ------------------------------------------------------------------------------

function drawMiddleDrawer(ctx, state) {
  const face = ROOM.drawers[1];
  const open = state.anim.drawer.value;
  const off = shakeOffset(state, 'drawer');
  const drop = open * 44;
  ctx.save();
  ctx.translate(off.x, off.y);
  if (open > 0.01) {
    // the open top of the drawer: its inside walls and floor, seen from a little above
    fillPolygon(ctx, [
      { x: face.x + 3, y: face.y + 2 },
      { x: face.x + face.w - 3, y: face.y + 2 },
      { x: face.x + face.w + 4, y: face.y + drop },
      { x: face.x - 4, y: face.y + drop },
    ], linear(ctx, 0, face.y, 0, face.y + drop, [[0, '#0a0604'], [1, '#2a1a10']]));
    fillHorizontal(ctx, face.x + 3, face.y + 2, face.w - 6, Math.min(10, drop * 0.5), [[0, 'rgba(0, 0, 0, 0.3)'], [0.5, 'rgba(120, 86, 52, 0.5)'], [1, 'rgba(0, 0, 0, 0.3)']]);
    if (!flag(state, 'hasCrank') && open > 0.3) {
      ctx.save();
      ctx.globalAlpha = Math.min(1, (open - 0.3) / 0.4);
      ctx.translate(face.x + face.w / 2, face.y + drop * 0.55);
      ctx.rotate(-0.25);
      drawItemIcon(ctx, ITEM_CRANK, 0, 0, 56);
      ctx.restore();
    }
    // the front board's top edge, catching the lamp
    fillHorizontal(ctx, face.x - 4, face.y + drop - 3, face.w + 8, 3, [[0, '#5a3d25'], [0.5, '#9a7448'], [1, '#4a3220']]);
  }
  const shifted = { ...face, y: face.y + drop };
  drawDrawerFront(ctx, shifted, true);
  drawDrawerLock(ctx, state, shifted);
  ctx.restore();
}

/** The brass plate and its three dials, on the drawer's face; the bolt shows drawn back once it has given. */
function drawDrawerLock(ctx, state, face) {
  const L = DRAWER_LOCK;
  const dy = face.y - ROOM.drawers[1].y;
  const cy = L.cy + dy;
  const cx = L.cx;
  const solved = flag(state, 'dialSolved');
  brassPlate(ctx, cx - L.w / 2, cy - L.h / 2, L.w, L.h, 4);
  setFont(ctx, 7, 'bold');
  ctx.fillStyle = 'rgba(50, 34, 8, 0.85)';
  ctx.textAlign = 'left';
  ctx.fillText('WYSE', cx - L.w / 2 + 5, cy - L.h / 2 + 9);
  for (let i = 0; i < 3; i += 1) {
    const dx = cx + (i - 1) * L.dialGap;
    drawDial(ctx, dx, cy - 3, L.dialR, state.anim.dialAngle.value[i], { detail: false });
    for (let s = 0; s < DIAL_TALLIES[i]; s += 1) {
      drawStar(ctx, dx + (s - (DIAL_TALLIES[i] - 1) / 2) * 4.6, cy + 13, 1.9, solved ? P.brassLight : 'rgba(50, 34, 8, 0.9)', { inner: 0.45, points: 5 });
    }
  }
  const boltX = cx + L.w / 2 - 2 + (solved ? -12 : 0);
  fillVertical(ctx, boltX, cy - 4, 14, 8, [[0, '#9aa6a8'], [0.5, '#5c666e'], [1, '#2f363c']]);
}

// ---- the painting and the safe ----------------------------------------------------------------------

function drawPaintingOnWall(ctx, state) {
  const p = ROOM.painting;
  const moved = state.anim.painting.value;
  const theta = moved * 1.42;
  const cosT = Math.max(0.05, Math.cos(theta));
  const cy = p.y + p.h / 2;
  if (moved > 0.01) {
    // the frame's edge, coming toward the viewer as the picture turns
    fillVertical(ctx, p.x + p.w * cosT, p.y - 6 * moved, 8 * Math.sin(theta), p.h + 12 * moved, [[0, '#e8cc78'], [1, '#6a4a14']]);
  }
  ctx.save();
  ctx.translate(p.x, cy);
  ctx.scale(cosT, 1 + 0.06 * Math.sin(theta));
  ctx.translate(-p.x, -cy);
  ctx.translate(p.x + p.w / 2, cy);
  ctx.rotate(p.tilt);
  ctx.translate(-(p.x + p.w / 2), -cy);
  drawPainting(ctx, p.x, p.y, p.w, p.h);
  if (moved > 0) {
    ctx.fillStyle = `rgba(0, 0, 0, ${0.35 * moved})`;
    ctx.fillRect(p.x, p.y, p.w, p.h);
  }
  ctx.restore();
}

/** "The Light in the Storm": a gilt-framed oil of a lighthouse on a rock, at any size. */
export function drawPainting(ctx, x, y, w, h) {
  const f = Math.max(6, w * 0.07);
  fillHorizontal(ctx, x + w, y + 8, 14, h, [[0, 'rgba(0, 0, 0, 0.45)'], [1, 'rgba(0, 0, 0, 0)']]);
  fillVertical(ctx, x, y + h, w, 12, [[0, 'rgba(0, 0, 0, 0.4)'], [1, 'rgba(0, 0, 0, 0)']]);
  pathRoundRect(ctx, x, y, w, h, 3);
  ctx.fillStyle = linear(ctx, x, y, x + w, y + h, [[0, '#e8cc78'], [0.3, '#b8903e'], [0.6, '#8a6a24'], [1, '#d8b864']]);
  ctx.fill();
  ctx.strokeStyle = '#3a2808';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  pathRoundRect(ctx, x + f - 3, y + f - 3, w - 2 * f + 6, h - 2 * f + 6, 2);
  ctx.strokeStyle = 'rgba(255, 246, 200, 0.5)';
  ctx.lineWidth = 2;
  ctx.stroke();
  paintStormScene(ctx, x + f, y + f, w - 2 * f, h - 2 * f);
  // corner blocks on the frame
  const b = f * 1.4;
  for (const [bx, by] of [[x, y], [x + w - b, y], [x, y + h - b], [x + w - b, y + h - b]]) {
    pathRoundRect(ctx, bx + 1, by + 1, b - 2, b - 2, 2);
    ctx.fillStyle = linear(ctx, bx, by, bx + b, by + b, [[0, '#f0d890'], [1, '#7a5a1c']]);
    ctx.fill();
    ctx.strokeStyle = '#3a2808';
    ctx.lineWidth = 1;
    ctx.stroke();
    drawStar(ctx, bx + b / 2, by + b / 2, b * 0.28, '#5a4014', { inner: 0.5, points: 4 });
  }
}

function paintStormScene(ctx, x, y, w, h) {
  ctx.save();
  ctx.beginPath();
  ctx.rect(x, y, w, h);
  ctx.clip();
  fillVertical(ctx, x, y, w, h, [[0, '#0f1622'], [0.45, '#22304a'], [0.75, '#3a4a62'], [1, '#1a2a3a']]);
  const clouds = [[0.3, 0.2, 0.3, 0.1, 'rgba(10, 14, 22, 0.75)'], [0.75, 0.12, 0.35, 0.09, 'rgba(14, 20, 32, 0.7)'], [0.55, 0.3, 0.4, 0.08, 'rgba(30, 40, 60, 0.6)']];
  for (const [u, v, rx, ry, col] of clouds) {
    ctx.fillStyle = col;
    ctx.beginPath();
    ctx.ellipse(x + u * w, y + v * h, rx * w, ry * h, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  // lightning
  ctx.strokeStyle = 'rgba(230, 236, 255, 0.85)';
  ctx.lineWidth = Math.max(1, w * 0.012);
  ctx.beginPath();
  ctx.moveTo(x + w * 0.62, y + h * 0.04);
  ctx.lineTo(x + w * 0.56, y + h * 0.14);
  ctx.lineTo(x + w * 0.62, y + h * 0.15);
  ctx.lineTo(x + w * 0.54, y + h * 0.28);
  ctx.stroke();
  glow(ctx, x + w * 0.58, y + h * 0.12, w * 0.3, [[0, 'rgba(200, 215, 255, 0.25)'], [1, 'rgba(200, 215, 255, 0)']]);
  // the sea
  const seaY = y + h * 0.66;
  fillVertical(ctx, x, seaY, w, y + h - seaY, [[0, '#1c2a36'], [1, '#0a1016']]);
  ctx.strokeStyle = 'rgba(200, 220, 235, 0.35)';
  ctx.lineWidth = Math.max(0.8, w * 0.006);
  for (let i = 0; i < 7; i += 1) {
    const wy = seaY + h * 0.05 + i * h * 0.04;
    ctx.beginPath();
    ctx.moveTo(x + w * 0.3, wy);
    ctx.bezierCurveTo(x + w * 0.45, wy - h * 0.02, x + w * 0.6, wy + h * 0.02, x + w * 0.95, wy - h * 0.01);
    ctx.stroke();
  }
  // the rock
  fillPolygon(ctx, [
    { x, y: y + h },
    { x: x + w * 0.06, y: seaY + h * 0.02 },
    { x: x + w * 0.22, y: seaY - h * 0.02 },
    { x: x + w * 0.4, y: seaY + h * 0.1 },
    { x: x + w * 0.42, y: y + h },
  ], '#0c0e12');
  // the lighthouse: its beam first, then the tower, a band, the gallery, the lit lantern and the roof
  const tx = x + w * 0.2;
  const tw = w * 0.075;
  const topY = y + h * 0.28;
  const baseY = seaY + h * 0.02;
  fillPolygon(ctx, [
    { x: tx + tw / 2, y: topY + h * 0.02 },
    { x: x + w, y: topY - h * 0.12 },
    { x: x + w, y: topY + h * 0.14 },
  ], linear(ctx, tx, 0, x + w, 0, [[0, 'rgba(255, 230, 160, 0.55)'], [1, 'rgba(255, 230, 160, 0)']]));
  fillPolygon(ctx, [
    { x: tx - tw / 2, y: baseY },
    { x: tx + tw / 2, y: baseY },
    { x: tx + tw * 0.38, y: topY },
    { x: tx - tw * 0.38, y: topY },
  ], linear(ctx, tx - tw / 2, 0, tx + tw / 2, 0, [[0, '#8a8d94'], [0.5, '#e4e6ea'], [1, '#5a5e66']]));
  ctx.fillStyle = '#7a1e1a';
  ctx.fillRect(tx - tw * 0.44, topY + h * 0.1, tw * 0.88, h * 0.07);
  ctx.fillStyle = '#2a2c30';
  ctx.fillRect(tx - tw * 0.6, topY - h * 0.01, tw * 1.2, h * 0.02);
  ctx.fillStyle = '#1a1c20';
  ctx.fillRect(tx - tw * 0.36, topY - h * 0.07, tw * 0.72, h * 0.06);
  glow(ctx, tx, topY - h * 0.04, w * 0.22, [[0, 'rgba(255, 240, 190, 0.95)'], [0.3, 'rgba(255, 210, 130, 0.4)'], [1, 'rgba(255, 210, 130, 0)']]);
  circle(ctx, tx, topY - h * 0.04, Math.max(1.5, w * 0.012), '#fff6d8');
  fillPolygon(ctx, [
    { x: tx - tw * 0.45, y: topY - h * 0.07 },
    { x: tx + tw * 0.45, y: topY - h * 0.07 },
    { x: tx, y: topY - h * 0.12 },
  ], '#1a1c20');
  // varnish and age
  speckle(ctx, x, y, w, h, Math.round((w * h) / 160), 77, 'rgba(255, 240, 200, 0.06)', 1);
  ctx.fillStyle = linear(ctx, x, y, x, y + h * 0.12, [[0, 'rgba(0, 0, 0, 0.45)'], [1, 'rgba(0, 0, 0, 0)']]);
  ctx.fillRect(x, y, w, h * 0.12);
  ctx.restore();
}

/** The safe at room scale, under the painting until it swings aside. */
function drawSafe(ctx, state) {
  const s = ROOM.safe;
  const off = shakeOffset(state, 'safe');
  const open = state.anim.safeDoor.value;
  const cover = state.anim.safePanel.value;
  const used = flag(state, 'crankUsed');
  const d = { x: s.x + 6, y: s.y + 6, w: s.w - 12, h: s.h - 12 };
  ctx.save();
  ctx.translate(off.x, off.y);
  steelPlate(ctx, s.x, s.y, s.w, s.h, 4);
  for (const [rx, ry] of [[s.x + 7, s.y + 7], [s.x + s.w - 7, s.y + 7], [s.x + 7, s.y + s.h - 7], [s.x + s.w - 7, s.y + s.h - 7]]) rivet(ctx, rx, ry, 2);
  fillVertical(ctx, d.x, d.y, d.w, d.h, [[0, '#140a0e'], [1, '#2a0f18']]);
  if (open > 0.05 && !flag(state, 'hasStarKey')) {
    ctx.save();
    ctx.globalAlpha = Math.min(1, open * 2);
    drawStar(ctx, d.x + d.w / 2, d.y + d.h / 2, 20, '#070305');
    drawItemIcon(ctx, ITEM_STAR_KEY, d.x + d.w / 2, d.y + d.h / 2, 30);
    ctx.restore();
  }
  const theta = open * 1.45;
  const cosT = Math.max(0.06, Math.cos(theta));
  if (open > 0.01) fillVertical(ctx, d.x + d.w * cosT, d.y, 7 * Math.sin(theta), d.h, [[0, '#9aa6a8'], [1, '#2a3334']]);
  ctx.save();
  ctx.translate(d.x, d.y + d.h / 2);
  ctx.scale(cosT, 1);
  ctx.translate(-d.x, -(d.y + d.h / 2));
  steelPlate(ctx, d.x, d.y, d.w, d.h, 3);
  const k = { x: d.x + d.w / 2 - 16, y: d.y + 40, w: 32, h: 44 };
  fillVertical(ctx, k.x, k.y, k.w, k.h, [[0, '#0c0e10'], [1, '#1c2024']]);
  if (cover > 0.3) {
    ctx.fillStyle = '#302410';
    ctx.fillRect(k.x + 4, k.y + 3, k.w - 8, 7);
    ctx.fillStyle = 'rgba(201, 162, 74, 0.55)';
    for (let i = 0; i < 12; i += 1) ctx.fillRect(k.x + 4 + (i % 3) * 9, k.y + 13 + Math.floor(i / 3) * 8, 7, 6);
  }
  if (cover < 0.999) {
    const cc = Math.max(0.02, Math.cos(cover * 1.5));
    ctx.save();
    ctx.translate(k.x + k.w + 2, 0);
    ctx.scale(cc, 1);
    ctx.translate(-(k.x + k.w + 2), 0);
    brassPlate(ctx, k.x - 2, k.y - 2, k.w + 4, k.h + 4, 3);
    setFont(ctx, 7, 'bold');
    ctx.fillStyle = 'rgba(50, 34, 8, 0.9)';
    ctx.textAlign = 'center';
    ctx.fillText('WYSE', k.x + k.w / 2, k.y + k.h / 2 + 2);
    ctx.textAlign = 'left';
    ctx.restore();
  }
  const sx = d.x + 14;
  const sy = d.y + d.h - 18;
  brassPlate(ctx, sx - 9, sy - 9, 18, 18, 2);
  pathRoundRect(ctx, sx - 5, sy - 5, 10, 10, 1.5);
  ctx.fillStyle = used ? '#1a1206' : '#050304';
  ctx.fill();
  if (used) {
    ctx.save();
    ctx.translate(sx, sy);
    ctx.rotate(state.anim.crank.value * Math.PI * 2);
    ctx.translate(12, 0);
    drawItemIcon(ctx, ITEM_CRANK, 0, 0, 32);
    ctx.restore();
  }
  fillVertical(ctx, d.x + d.w - 14, d.y + d.h / 2 - 12, 5, 24, [[0, '#9aa6a8'], [1, '#2a3334']]);
  if (open > 0) {
    ctx.fillStyle = `rgba(0, 0, 0, ${0.4 * open})`;
    ctx.fillRect(d.x, d.y, d.w, d.h);
  }
  ctx.restore();
  ctx.restore();
}

// ---- the door ---------------------------------------------------------------------------------------

function drawDoorLeaf(ctx, state) {
  const d = ROOM.door;
  const open = state.anim.door.value;
  const off = shakeOffset(state, 'door');
  const theta = open * 1.48;
  const cosT = Math.max(0.087, Math.cos(theta));
  const sinT = Math.sin(theta);
  const cy = d.y + d.h / 2;
  ctx.save();
  ctx.translate(off.x, off.y);
  if (open > 0.01) {
    // the leaf's edge, coming toward the viewer
    fillVertical(ctx, d.x + d.w * cosT, d.y - 20 * open, 9 * sinT, d.h + 40 * open, [[0, '#8a6a48'], [1, '#3a2818']]);
  }
  ctx.translate(d.x, cy);
  ctx.scale(cosT, 1 + 0.08 * sinT);
  ctx.translate(-d.x, -cy);
  // the leaf: oak boards, two raised panels, iron straps top and bottom
  fillVertical(ctx, d.x, d.y, d.w, d.h, [[0, '#6b4a2e'], [0.5, '#563a24'], [1, '#3e2a18']]);
  for (let i = 1; i < 4; i += 1) {
    const gx = d.x + (d.w * i) / 4;
    ctx.fillStyle = 'rgba(0, 0, 0, 0.35)';
    ctx.fillRect(gx, d.y + 10, 1.4, d.h - 20);
  }
  speckle(ctx, d.x, d.y, d.w, d.h, 420, 91, 'rgba(30, 16, 6, 0.2)', 1.3);
  for (const [py, ph] of [[d.y + 44, 150], [d.y + 262, 200]]) {
    pathRoundRect(ctx, d.x + 26, py, d.w - 52, ph, 4);
    ctx.fillStyle = linear(ctx, d.x + 26, py, d.x + 26, py + ph, [[0, '#4a3220'], [1, '#5e4029']]);
    ctx.fill();
    ctx.strokeStyle = 'rgba(0, 0, 0, 0.55)';
    ctx.lineWidth = 2;
    ctx.stroke();
    pathRoundRect(ctx, d.x + 31, py + 5, d.w - 62, ph - 10, 3);
    ctx.strokeStyle = 'rgba(255, 235, 200, 0.1)';
    ctx.lineWidth = 1.2;
    ctx.stroke();
  }
  for (const sy of [d.y + 12, d.y + d.h - 28]) {
    fillVertical(ctx, d.x + 6, sy, d.w - 12, 16, [[0, '#4a4f57'], [0.5, '#3a3f47'], [1, '#20242a']]);
    ctx.strokeStyle = 'rgba(0, 0, 0, 0.7)';
    ctx.lineWidth = 1;
    ctx.strokeRect(d.x + 6, sy, d.w - 12, 16);
    for (let i = 0; i < 6; i += 1) rivet(ctx, d.x + 22 + (i * (d.w - 44)) / 5, sy + 8, 2.4);
  }
  // the ring lock at shoulder height, and the lever by the free edge
  const lock = ROOM.ringLock;
  drawRingLock(ctx, lock.cx, lock.cy, lock.r, state, { detail: false });
  const hd = ROOM.doorHandle;
  brassPlate(ctx, hd.cx - 9, hd.cy - 22, 18, 44, 4);
  for (const hy of [hd.cy - 14, hd.cy + 14]) circle(ctx, hd.cx, hy, 2.4, P.brassDark);
  ctx.strokeStyle = P.brass;
  ctx.lineWidth = 5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(hd.cx, hd.cy - 2);
  ctx.lineTo(hd.cx - 22, hd.cy + 4);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(255, 246, 200, 0.45)';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(hd.cx - 2, hd.cy - 4);
  ctx.lineTo(hd.cx - 21, hd.cy + 1);
  ctx.stroke();
  if (open > 0) {
    ctx.fillStyle = `rgba(0, 0, 0, ${0.45 * open})`;
    ctx.fillRect(d.x, d.y, d.w, d.h);
  }
  ctx.restore();
  // the leaf's shadow on the boards, stretched as it opens
  if (open > 0.02) {
    const sh = open * 170;
    contactShadow(ctx, d.x + d.w * cosT + sh / 2, 560 + 18 * open, sh / 2 + 10, 10, 0.35 * open);
  }
}

// ---- the end ----------------------------------------------------------------------------------------

/** The card over the open door: the title, a line, the time and the clicks, and a way to begin again. */
export function drawVictoryCard(ctx, state) {
  const v = state.anim.victory.value;
  if (v <= 0.001) return;
  const w = 680;
  const h = 270;
  const x = (1280 - w) / 2;
  const y = 190;
  ctx.save();
  ctx.globalAlpha = v;
  glow(ctx, 640, y + h / 2, 540, [[0, 'rgba(4, 6, 10, 0.6)'], [1, 'rgba(4, 6, 10, 0)']]);
  pathRoundRect(ctx, x, y, w, h, 10);
  ctx.fillStyle = linear(ctx, x, y, x, y + h, [[0, 'rgba(22, 18, 14, 0.96)'], [1, 'rgba(10, 8, 6, 0.97)']]);
  ctx.fill();
  ctx.strokeStyle = P.brass;
  ctx.lineWidth = 1.5;
  ctx.stroke();
  pathRoundRect(ctx, x + 7, y + 7, w - 14, h - 14, 6);
  ctx.strokeStyle = 'rgba(201, 162, 74, 0.35)';
  ctx.lineWidth = 1;
  ctx.stroke();
  text(ctx, 'Commission complete', 640, y + 72, P.brassLight, { size: 44, weight: 'bold', align: 'center' });
  text(ctx, 'The door stands open on the moonlight. The coast will keep its name for another night.', 640, y + 106, P.cream, { size: 18, style: 'italic', align: 'center' });
  const elapsed = state.clock.solvedAt !== null && state.clock.startedAt !== null ? Math.max(0, (state.clock.solvedAt - state.clock.startedAt) / 1000) : 0;
  const mm = String(Math.floor(elapsed / 60)).padStart(2, '0');
  const ss = String(Math.floor(elapsed % 60)).padStart(2, '0');
  text(ctx, `Solved in ${mm}:${ss} · ${state.clock.clicks} clicks`, 640, y + 136, 'rgba(239, 227, 196, 0.7)', { size: 15, align: 'center' });
  const b = VICTORY_BUTTON;
  const hovered = state.ui.hover === 'restart';
  if (hovered) glow(ctx, b.x + b.w / 2, b.y + b.h / 2, b.w * 0.75, [[0, 'rgba(255, 214, 130, 0.45)'], [1, 'rgba(255, 214, 130, 0)']]);
  brassPlate(ctx, b.x, b.y, b.w, b.h, 6);
  if (!hovered) {
    pathRoundRect(ctx, b.x, b.y, b.w, b.h, 6);
    ctx.fillStyle = 'rgba(0, 0, 0, 0.22)';
    ctx.fill();
  }
  text(ctx, 'Begin again', b.x + b.w / 2, b.y + 30, '#1a1206', { size: 19, weight: 'bold', align: 'center' });
  ctx.restore();
}
