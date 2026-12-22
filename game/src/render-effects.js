// render-effects.js — the light in the room and the light on the room's answers: the lamp's warm
// pool on the wall, the desk and the boards; the moon's shaft from the skylight and the pool it
// lays; the cool wash round the window; dust drifting through both lights; the lift and the label
// on the thing under the cursor; the flash of a lock coming undone; the vignette that keeps the
// corners dark; and the flood of moonlight when the door at last stands open.

import { HOTSPOTS, ROOM, areaBounds } from './layout.js';
import { ITEM_CRANK, ITEM_MAGNIFIER, ITEM_STAR_KEY } from './state.js';
import { PALETTE as P, circle, fillHorizontal, fillPolygon, fillVertical, glow, hash, linear, pathRoundRect, radial, setFont, text } from './render-kit.js';

const ITEM_LABEL = { [ITEM_MAGNIFIER]: 'brass lens', [ITEM_CRANK]: 'crank', [ITEM_STAR_KEY]: 'star key' };
const BEAM_MOTES = 34;
const WARM_MOTES = 22;

/** Everything that shines, drawn over the room and its props each frame. */
export function drawLight(ctx, state, seconds) {
  ctx.save();
  ctx.globalCompositeOperation = 'screen';
  drawLampPool(ctx);
  drawMoonShaft(ctx);
  drawSkylightWash(ctx);
  ctx.restore();
  drawDust(ctx, seconds);
}

/** The bright night beyond the door, painted behind the swinging leaf. */
export function drawDoorwayLight(ctx, state) {
  const open = state.anim.door.value;
  if (open <= 0.001) return;
  const d = ROOM.door;
  ctx.save();
  ctx.globalCompositeOperation = 'screen';
  ctx.fillStyle = linear(ctx, 0, d.y, 0, d.y + d.h, [
    [0, `rgba(214, 230, 255, ${0.95 * open})`],
    [0.6, `rgba(170, 200, 240, ${0.85 * open})`],
    [1, `rgba(120, 150, 200, ${0.6 * open})`],
  ]);
  ctx.fillRect(d.x, d.y, d.w, d.h);
  // a slice of what is outside: the moon, a horizon, a line of sea
  ctx.globalAlpha = open;
  circle(ctx, d.x + 60, d.y + 90, 22, '#f4f7fd');
  glow(ctx, d.x + 60, d.y + 90, 90, [[0, 'rgba(230, 240, 255, 0.5)'], [1, 'rgba(230, 240, 255, 0)']]);
  ctx.fillStyle = 'rgba(40, 70, 120, 0.5)';
  ctx.fillRect(d.x, d.y + 300, d.w, 144);
  ctx.restore();
}

/** The same light, spilling into the room over everything. */
export function drawDoorFlood(ctx, state) {
  const open = state.anim.door.value;
  if (open <= 0.001) return;
  const d = ROOM.door;
  const cx = d.x + d.w / 2;
  const cy = d.y + d.h / 2;
  ctx.save();
  ctx.globalCompositeOperation = 'screen';
  glow(ctx, cx, cy, 760, [
    [0, `rgba(190, 215, 255, ${0.42 * open})`],
    [0.35, `rgba(170, 200, 245, ${0.16 * open})`],
    [1, 'rgba(170, 200, 245, 0)'],
  ]);
  fillPolygon(ctx, [{ x: d.x, y: d.y + 30 }, { x: d.x + d.w, y: d.y + 70 }, { x: 720, y: 650 }, { x: 330, y: 636 }], linear(ctx, cx, cy, 520, 640, [[0, `rgba(200, 220, 255, ${0.26 * open})`], [1, 'rgba(200, 220, 255, 0)']]));
  fillVertical(ctx, 0, 0, 1280, 720, [[0, `rgba(120, 150, 200, ${0.05 * open})`], [1, `rgba(120, 150, 200, ${0.02 * open})`]]);
  ctx.restore();
}

function drawLampPool(ctx) {
  const lamp = ROOM.lamp;
  // on the wall, widening downward from under the shade
  ctx.save();
  ctx.translate(lamp.shadeX, lamp.shadeY + 34);
  ctx.scale(1, 0.72);
  glow(ctx, 0, 0, 440, [
    [0, 'rgba(255, 190, 110, 0.34)'],
    [0.3, 'rgba(255, 165, 85, 0.16)'],
    [0.65, 'rgba(240, 140, 70, 0.05)'],
    [1, 'rgba(240, 140, 70, 0)'],
  ]);
  ctx.restore();
  // on the desktop and the boards before it
  ctx.save();
  ctx.translate(lamp.baseX + 90, 500);
  ctx.scale(1, 0.4);
  glow(ctx, 0, 0, 340, [
    [0, 'rgba(255, 200, 125, 0.24)'],
    [0.5, 'rgba(255, 180, 100, 0.09)'],
    [1, 'rgba(255, 180, 100, 0)'],
  ]);
  ctx.restore();
}

function beamEdge(top, bottom, k) {
  return [
    { x: top[0].x + (bottom[0].x - top[0].x) * k, y: top[0].y + (bottom[0].y - top[0].y) * k },
    { x: top[1].x + (bottom[1].x - top[1].x) * k, y: top[1].y + (bottom[1].y - top[1].y) * k },
  ];
}

function drawMoonShaft(ctx) {
  const { top, bottom, pool } = ROOM.moonbeam;
  // three shafts inside one another: the middle of the beam is brightest
  for (let layer = 0; layer < 3; layer += 1) {
    const k = layer * 0.17;
    const midTop = { x: (top[0].x + top[1].x) / 2, y: top[0].y };
    const midBottom = { x: (bottom[0].x + bottom[1].x) / 2, y: bottom[0].y };
    const poly = [
      { x: top[0].x + (midTop.x - top[0].x) * k, y: top[0].y },
      { x: top[1].x + (midTop.x - top[1].x) * k, y: top[1].y },
      { x: bottom[1].x + (midBottom.x - bottom[1].x) * k, y: bottom[1].y },
      { x: bottom[0].x + (midBottom.x - bottom[0].x) * k, y: bottom[0].y },
    ];
    fillPolygon(ctx, poly, linear(ctx, 0, top[0].y, 0, bottom[0].y, [
      [0, `rgba(196, 218, 255, ${0.075 + layer * 0.045})`],
      [0.7, `rgba(196, 218, 255, ${0.045 + layer * 0.03})`],
      [1, 'rgba(196, 218, 255, 0.02)'],
    ]));
  }
  ctx.save();
  ctx.translate(pool.cx, pool.cy);
  ctx.scale(1, pool.ry / pool.rx);
  glow(ctx, 0, 0, pool.rx, [
    [0, 'rgba(200, 222, 255, 0.3)'],
    [0.5, 'rgba(200, 222, 255, 0.1)'],
    [1, 'rgba(200, 222, 255, 0)'],
  ]);
  ctx.restore();
}

function drawSkylightWash(ctx) {
  const s = ROOM.skylight;
  glow(ctx, s.cx, s.cy, 300, [
    [0, 'rgba(150, 185, 235, 0.14)'],
    [0.5, 'rgba(150, 185, 235, 0.05)'],
    [1, 'rgba(150, 185, 235, 0)'],
  ]);
}

/** Dust in the two lights: slow in the shaft, lazier still in the lamp's warmth. */
function drawDust(ctx, t) {
  const { top, bottom } = ROOM.moonbeam;
  for (let i = 0; i < BEAM_MOTES; i += 1) {
    const span = 510;
    const y = top[0].y + ((hash(i, 52) * span + t * (5 + hash(i, 51) * 8)) % span);
    const k = (y - top[0].y) / (bottom[0].y - top[0].y);
    const [left, right] = beamEdge(top, bottom, k);
    const x = left.x + 10 + hash(i, 53) * (right.x - left.x - 20) + Math.sin(t * 0.35 + i * 1.7) * 12;
    const twinkle = 0.4 + 0.6 * Math.abs(Math.sin(t * 0.8 + i * 2.3));
    ctx.fillStyle = `rgba(214, 230, 255, ${0.6 * twinkle})`;
    ctx.beginPath();
    ctx.arc(x, y, 0.9 + hash(i, 55) * 1.3, 0, Math.PI * 2);
    ctx.fill();
  }
  const lamp = ROOM.lamp;
  for (let i = 0; i < WARM_MOTES; i += 1) {
    const y = 330 + ((hash(i, 62) * 300 + t * (3 + hash(i, 61) * 5)) % 300);
    const x = lamp.shadeX - 60 + hash(i, 63) * 300 + Math.sin(t * 0.3 + i * 2.1) * 10;
    const twinkle = 0.4 + 0.6 * Math.abs(Math.sin(t * 0.7 + i * 1.9));
    ctx.fillStyle = `rgba(255, 226, 170, ${0.34 * twinkle})`;
    ctx.beginPath();
    ctx.arc(x, y, 0.8 + hash(i, 65) * 1.1, 0, Math.PI * 2);
    ctx.fill();
  }
}

/** The thing under the cursor: lifted a little, ringed in warm light, named in a small label. */
export function drawHover(ctx, state, roomLayer) {
  const id = state.ui.hover;
  if (!id || state.ui.view) return;
  const spot = HOTSPOTS.find((h) => h.id === id);
  if (!spot) return;
  const b = areaBounds(spot.area);
  const big = b.w * b.h > 60000;
  if (!big) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha = 0.1;
    ctx.drawImage(roomLayer, b.x, b.y, b.w, b.h, b.x, b.y, b.w, b.h);
    ctx.restore();
    ctx.save();
    ctx.shadowColor = 'rgba(255, 214, 130, 0.8)';
    ctx.shadowBlur = 14;
    pathRoundRect(ctx, b.x - 4, b.y - 4, b.w + 8, b.h + 8, 8);
    ctx.strokeStyle = 'rgba(255, 226, 160, 0.72)';
    ctx.lineWidth = 1.6;
    ctx.stroke();
    ctx.restore();
  }
  drawHoverLabel(ctx, state, spot);
}

function drawHoverLabel(ctx, state, spot) {
  const { x, y } = state.ui.pointer;
  const name = spot.when(state) ? spot.name : '';
  const label = state.selected && name ? `Use the ${ITEM_LABEL[state.selected]} on ${lowerFirst(name)}` : name;
  if (!label) return;
  setFont(ctx, 15, 'normal', 'italic');
  const w = ctx.measureText(label).width + 28;
  const h = 30;
  const lx = Math.max(8, Math.min(1280 - w - 8, x - w / 2));
  const ly = y - h - 18 < 8 ? y + 22 : y - h - 18;
  pathRoundRect(ctx, lx, ly, w, h, 15);
  ctx.fillStyle = 'rgba(12, 14, 18, 0.9)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(201, 162, 74, 0.6)';
  ctx.lineWidth = 1;
  ctx.stroke();
  text(ctx, label, lx + w / 2, ly + 20, P.cream, { size: 15, style: 'italic', align: 'center' });
}

function lowerFirst(value) {
  return value.charAt(0).toLowerCase() + value.slice(1);
}

/**
 * How far the thing that rattles is thrown off its place just now: nothing when it is another thing
 * that rattles or the rattle has died down. The phase runs on the wall clock, as the dust does: it is
 * decoration, and no lock's answer depends on it.
 */
export function shakeOffset(state, where) {
  const anim = state.anim;
  if (anim.shakeAt !== where || anim.shake.value <= 0) return { x: 0, y: 0 };
  const t = performance.now() / 1000;
  const k = anim.shake.value;
  return { x: Math.sin(t * 72) * 7 * k, y: Math.cos(t * 57) * 2.5 * k };
}

/** The warm flash where a lock has just come undone. */
export function drawUnlockGlow(ctx, state) {
  const g = state.anim.glow.value;
  if (g <= 0.001) return;
  const at = state.anim.glowAt;
  ctx.save();
  ctx.globalCompositeOperation = 'screen';
  glow(ctx, at.x, at.y, 230, [
    [0, `rgba(255, 232, 160, ${0.55 * g})`],
    [0.4, `rgba(255, 200, 110, ${0.24 * g})`],
    [1, 'rgba(255, 200, 110, 0)'],
  ]);
  ctx.restore();
}

/** The dark that keeps the eye in the middle: a vignette, a cooler right-hand side, a heavy roof. */
export function drawGrade(ctx, state) {
  ctx.fillStyle = radial(ctx, 640, 370, 800, [
    [0, 'rgba(0, 0, 0, 0)'],
    [0.5, 'rgba(0, 0, 0, 0.04)'],
    [1, 'rgba(0, 0, 0, 0.5)'],
  ]);
  ctx.fillRect(0, 0, 1280, 720);
  const open = state.anim.door.value;
  fillHorizontal(ctx, 900, 0, 380, 640, [[0, 'rgba(0, 0, 0, 0)'], [1, `rgba(8, 14, 26, ${0.3 * (1 - open)})`]]);
  fillVertical(ctx, 0, 0, 1280, 110, [[0, 'rgba(0, 0, 0, 0.28)'], [1, 'rgba(0, 0, 0, 0)']]);
  fillVertical(ctx, 0, 560, 1280, 80, [[0, 'rgba(0, 0, 0, 0)'], [1, 'rgba(0, 0, 0, 0.25)']]);
}
