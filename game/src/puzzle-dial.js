// puzzle-dial.js — the brass dial lock on the middle drawer, close up: three wheels set in a plate,
// each showing one of three symbols (lighthouse, anchor, compass) under a pointer, with a tally of
// stars engraved beneath it. The chart, read through the lens, says which emblem belongs to which
// count of stars; the tallies say which dial wants which emblem. Clicking a dial turns it one step
// on; when the three match, the bolt slips back and the drawer slides out. Pulling the bail before
// then only rattles the drawer. The wheel itself is drawn here at any size, so the room draws the
// same lock small on the drawer front.

import { DIAL_SOLUTION, DIAL_SYMBOLS, VIEW, flag, noteInteraction, setFlag } from './state.js';
import { DRAWER_LOCK } from './layout.js';
import {
  PALETTE as P, brassPlate, circle, drawStar, drawSymbol, fillVertical, glow, hash, line, linear, radial, setFont, speckle,
} from './render-kit.js';
import { shakeOffset } from './render-effects.js';

/** The stars engraved under the dials, left to right: a count of stars names a circled figure. */
export const DIAL_TALLIES = [3, 2, 5];

/**
 * One brass wheel of radius `r` centred on (cx, cy), turned `angleDeg` degrees clockwise from its
 * first symbol: symbol k sits at the pointer when angleDeg is -k * 120, which is the convention
 * state.js keeps between locks.dials and anim.dialAngle. The window at twelve o'clock is darker;
 * the symbols rotate with the wheel so the one at the pointer reads upright.
 */
export function drawDial(ctx, cx, cy, r, angleDeg, { detail = true } = {}) {
  const a0 = (angleDeg * Math.PI) / 180;
  // the bezel
  circle(ctx, cx, cy, r + 6, linear(ctx, cx - r, cy - r, cx + r, cy + r, [[0, P.brassLight], [0.5, P.brass], [1, P.brassDark]]));
  circle(ctx, cx, cy, r + 6, null, 'rgba(50, 34, 8, 0.9)', detail ? 1.6 : 1);
  // the wheel face
  circle(ctx, cx, cy, r, radial(ctx, cx - r * 0.3, cy - r * 0.3, r * 1.3, [[0, '#efd88a'], [0.6, P.brass], [1, P.brassMid]]));
  circle(ctx, cx, cy, r, null, 'rgba(60, 40, 10, 0.8)', detail ? 1.2 : 0.8);
  // knurling round the rim turns with the wheel
  for (let k = 0; k < 24; k += 1) {
    const a = a0 + (k * Math.PI) / 12;
    line(ctx, cx + Math.cos(a) * (r - 5), cy + Math.sin(a) * (r - 5), cx + Math.cos(a) * (r - 0.5), cy + Math.sin(a) * (r - 0.5), 'rgba(60, 40, 10, 0.45)', detail ? 1.2 : 0.7);
  }
  // the window: a darker wedge at twelve o'clock, fixed
  ctx.fillStyle = 'rgba(30, 20, 6, 0.26)';
  ctx.beginPath();
  ctx.moveTo(cx, cy);
  ctx.arc(cx, cy, r - 1, -Math.PI / 2 - 0.62, -Math.PI / 2 + 0.62);
  ctx.closePath();
  ctx.fill();
  // the symbols, 120 degrees apart, turning with the wheel
  for (let k = 0; k < 3; k += 1) {
    const a = a0 + (k * 2 * Math.PI) / 3;
    const sx = cx + Math.sin(a) * r * 0.62;
    const sy = cy - Math.cos(a) * r * 0.62;
    ctx.save();
    ctx.translate(sx, sy);
    ctx.rotate(a);
    drawSymbol(ctx, DIAL_SYMBOLS[k], 0, 0, r * 0.56, '#2e1e08', { style: 'plate', lineWidth: detail ? 1.8 : 0.9 });
    ctx.restore();
  }
  // the hub
  circle(ctx, cx, cy, r * 0.12, P.brassDark);
  circle(ctx, cx - r * 0.03, cy - r * 0.04, r * 0.045, 'rgba(255, 246, 200, 0.55)');
  // the pointer, cut into the bezel above the wheel
  ctx.fillStyle = '#2a1a06';
  ctx.beginPath();
  ctx.moveTo(cx - r * 0.16, cy - r - 7);
  ctx.lineTo(cx + r * 0.16, cy - r - 7);
  ctx.lineTo(cx, cy - r + 1);
  ctx.closePath();
  ctx.fill();
}

/** The drawer front close up and where its bail, plate, dials and tallies sit, from the panel's content rect. */
function geometry(panel) {
  const c = panel.content;
  const face = { x: c.x + 128, y: c.y + 6, w: 560, h: c.h - 12 };
  const bail = { cx: face.x + face.w / 2, cy: face.y + 50, r: 40 };
  const pull = { type: 'rect', x: bail.cx - 64, y: face.y + 8, w: 128, h: 86 };
  const plate = { cx: face.x + face.w / 2, cy: face.y + 214, w: 436, h: 168 };
  const dials = [0, 1, 2].map((i) => ({ cx: plate.cx + (i - 1) * 134, cy: plate.cy - 12, r: 52 }));
  return { face, bail, pull, plate, dials };
}

export const dialView = {
  name: VIEW.DIAL,
  title: 'The drawer lock',
  subtitle: 'three brass dials under star tallies — click a dial to turn it; click the bail to pull',
  width: 860,
  height: 500,
  footer: 'each tally is a count of stars',

  onOpen(state, api) {
    if (!flag(state, 'dialMarksSeen')) {
      setFlag(state, 'dialMarksSeen');
      api.record('dialMarks');
    }
  },

  hits(state, panel) {
    const g = geometry(panel);
    const locked = () => !flag(state, 'dialSolved');
    return [
      { id: 'pull', area: g.pull, when: locked, label: 'pull the drawer' },
      ...g.dials.map((d, i) => ({ id: `dial:${i}`, area: { type: 'circle', cx: d.cx, cy: d.cy, r: d.r + 10 }, when: locked, label: 'turn the dial' })),
    ];
  },

  onClick(state, id, api) {
    if (id.startsWith('dial:')) {
      turnDial(state, Number(id.slice(5)), api);
      return true;
    }
    if (id === 'pull') {
      pullDrawer(state, api);
      return true;
    }
    return false;
  },

  onKey(state, key, api) {
    if (key === 'Enter' || key === ' ') {
      pullDrawer(state, api);
      return true;
    }
    return false;
  },

  draw(ctx, state, panel) {
    const g = geometry(panel);
    const off = shakeOffset(state, 'drawer');
    const solved = flag(state, 'dialSolved');
    ctx.save();
    ctx.translate(off.x, off.y);
    // the drawer's front: an oak board with a raised panel, as the room draws it, larger
    fillVertical(ctx, g.face.x, g.face.y, g.face.w, g.face.h, [[0, '#7d593a'], [0.5, '#6a4a2e'], [1, '#4a3220']]);
    speckle(ctx, g.face.x, g.face.y, g.face.w, g.face.h, 520, 5, 'rgba(30, 16, 6, 0.22)', 1.4);
    for (let i = 0; i < 9; i += 1) {
      const gy = g.face.y + 12 + hash(i, 71) * (g.face.h - 24);
      ctx.strokeStyle = 'rgba(30, 16, 6, 0.22)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(g.face.x, gy);
      ctx.bezierCurveTo(g.face.x + 180, gy + (hash(i, 72) - 0.5) * 8, g.face.x + 380, gy + (hash(i, 73) - 0.5) * 8, g.face.x + g.face.w, gy);
      ctx.stroke();
    }
    ctx.fillStyle = 'rgba(255, 235, 200, 0.16)';
    ctx.fillRect(g.face.x, g.face.y, g.face.w, 2);
    ctx.fillStyle = 'rgba(0, 0, 0, 0.3)';
    ctx.fillRect(g.face.x, g.face.y + g.face.h - 2, g.face.w, 2);
    // the bail pull: two bosses and a brass half-ring hanging from them
    const b = g.bail;
    for (const side of [-1, 1]) {
      circle(ctx, b.cx + side * b.r, b.cy, 9, linear(ctx, b.cx + side * b.r - 9, b.cy - 9, b.cx + side * b.r + 9, b.cy + 9, [[0, P.brassLight], [1, P.brassDark]]));
      circle(ctx, b.cx + side * b.r, b.cy, 9, null, 'rgba(50, 34, 8, 0.8)', 1);
    }
    ctx.strokeStyle = P.brassDark;
    ctx.lineWidth = 8;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(b.cx, b.cy, b.r, 0, Math.PI * 0.94);
    ctx.stroke();
    ctx.strokeStyle = P.brass;
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(b.cx, b.cy, b.r, 0, Math.PI * 0.94);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(255, 246, 200, 0.5)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(b.cx, b.cy - 1.5, b.r, 0.2, Math.PI * 0.8);
    ctx.stroke();
    // the lock plate
    const p = g.plate;
    brassPlate(ctx, p.cx - p.w / 2, p.cy - p.h / 2, p.w, p.h, 8);
    setFont(ctx, 13, 'bold');
    ctx.fillStyle = 'rgba(50, 34, 8, 0.85)';
    ctx.textAlign = 'left';
    ctx.fillText('WYSE & SONS', p.cx - p.w / 2 + 16, p.cy - p.h / 2 + 22);
    ctx.textAlign = 'right';
    ctx.fillText(solved ? 'OPEN' : 'PATENT', p.cx + p.w / 2 - 16, p.cy - p.h / 2 + 22);
    ctx.textAlign = 'left';
    // the three dials
    for (let i = 0; i < 3; i += 1) {
      const d = g.dials[i];
      drawDial(ctx, d.cx, d.cy, d.r, state.anim.dialAngle.value[i]);
      // the tally under it
      const count = DIAL_TALLIES[i];
      const spacing = 15;
      for (let s = 0; s < count; s += 1) {
        const sx = d.cx + (s - (count - 1) / 2) * spacing;
        drawStar(ctx, sx, p.cy + 62, 5.5, solved ? P.brassLight : 'rgba(50, 34, 8, 0.9)', { inner: 0.45, points: 5 });
      }
    }
    // the bolt at the right end of the plate: out while locked, drawn back once it has given
    const boltX = p.cx + p.w / 2 - 4 + (solved ? -34 : 0);
    fillVertical(ctx, boltX, p.cy - 9, 40, 18, [[0, '#9aa6a8'], [0.5, '#5c666e'], [1, '#2f363c']]);
    ctx.strokeStyle = 'rgba(0, 0, 0, 0.6)';
    ctx.lineWidth = 1;
    ctx.strokeRect(boltX, p.cy - 9, 40, 18);
    if (solved) glow(ctx, p.cx, p.cy, 240, [[0, 'rgba(255, 232, 160, 0.22)'], [1, 'rgba(255, 232, 160, 0)']]);
    ctx.restore();
  },
};

/** Turns dial `index` one symbol on (clockwise); the lock opens by itself when the three then match. */
export function turnDial(state, index, api) {
  if (flag(state, 'dialSolved')) return;
  noteInteraction(state);
  state.locks.dials[index] = (state.locks.dials[index] + 1) % DIAL_SYMBOLS.length;
  state.anim.dialAngle.target[index] -= 360 / DIAL_SYMBOLS.length;
  api.sound('dial');
  if (state.locks.dials.every((symbol, i) => symbol === DIAL_SOLUTION[i])) openDrawer(state, api);
}

/** Pulling the bail: the drawer gives only when the dials are right; otherwise it rattles. */
export function pullDrawer(state, api) {
  if (flag(state, 'dialSolved')) return;
  noteInteraction(state);
  if (state.locks.dials.every((symbol, i) => symbol === DIAL_SOLUTION[i])) {
    openDrawer(state, api);
    return;
  }
  api.shake('drawer');
  api.sound('thunk');
  const wrong = state.locks.dials.filter((symbol, i) => symbol !== DIAL_SOLUTION[i]).length;
  api.say(wrong === 3 ? 'The drawer holds fast. None of the three dials shows the emblem its tally asks for.' : `The drawer holds fast. ${wrong === 1 ? 'One dial is' : 'Two dials are'} still under the wrong emblem.`);
}

function openDrawer(state, api) {
  setFlag(state, 'dialSolved');
  setFlag(state, 'drawerOpen');
  state.anim.drawer.target = 1;
  api.glow(DRAWER_LOCK.cx, DRAWER_LOCK.cy);
  api.sound('unlock');
  api.say('The bolt slips back. The drawer slides out, and something steel lies inside.');
  api.closeIn(0.9);
}
