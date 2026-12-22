// puzzle-keypad.js — the wall safe behind the painting, close up: a steel door with a small brass
// cover screwed shut over a keypad and, at its foot, a square socket. The crank, seated in the
// socket, turns and springs the cover; then twelve keys and four digits. The code is the numerals
// on the four numbered spines, read left to right along the upper shelf. Four digits and the lock
// tries them by itself (Enter tries them sooner): right, and the door swings open on a velvet
// recess with a star-shaped key in it; wrong, and the box buzzes, clears and rattles. The number
// keys of the keyboard work the keypad too.

import { ITEM_CRANK, ITEM_STAR_KEY, KEYPAD_CODE, VIEW, addItem, flag, noteInteraction, setFlag } from './state.js';
import { ROOM } from './layout.js';
import {
  PALETTE as P, brassPlate, circle, drawItemIcon, fillVertical, glow, line, linear, paragraph, pathRoundRect, rivet, setFont,
  spacedText, speckle, starPath, steelPlate, text,
} from './render-kit.js';
import { shakeOffset } from './render-effects.js';

const KEYS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', 'C', '0', '↵'];
const CODE_LENGTH = 4;

/** The safe's body and door, the keypad and its keys, the socket and the column of words, from the panel's content rect. */
function geometry(panel) {
  const c = panel.content;
  const body = { x: c.x + 24, y: c.y + 6, w: 396, h: c.h - 12 };
  const door = { x: body.x + 18, y: body.y + 18, w: body.w - 36, h: body.h - 36 };
  const keypad = { x: door.x + door.w / 2 - 72, y: door.y + 74, w: 144, h: 196 };
  const keys = KEYS.map((label, index) => ({
    label,
    x: keypad.x + 6 + (index % 3) * 46,
    y: keypad.y + 58 + Math.floor(index / 3) * 36,
    w: 40,
    h: 30,
  }));
  const socket = { cx: door.x + 46, cy: door.y + door.h - 44, size: 28 };
  const words = { x: body.x + body.w + 36, y: body.y + 12, w: c.x + c.w - (body.x + body.w + 36) };
  return { body, door, keypad, keys, socket, words };
}

function keypadActive(state) {
  return flag(state, 'safePanelOpen') && !flag(state, 'safeOpen');
}

export const safeView = {
  name: VIEW.SAFE,
  title: 'The wall safe',
  subtitle(state) {
    if (flag(state, 'safeOpen')) {
      return flag(state, 'hasStarKey') ? 'the safe stands open; nothing left inside but velvet' : 'the safe stands open; something brass lies in the velvet';
    }
    if (flag(state, 'crankUsed')) return 'a keypad of twelve keys and four digits to fill';
    return 'a steel door with a small cover screwed shut and a square socket beside it';
  },
  width: 840,
  height: 520,
  footer: 'number keys type · Backspace deletes · Enter tries the code',

  onOpen(state, api) {
    if (state.selected === ITEM_CRANK && !flag(state, 'crankUsed')) seatCrank(state, api);
  },

  onSelect(state, api) {
    if (state.selected === ITEM_CRANK && !flag(state, 'crankUsed')) seatCrank(state, api);
  },

  hits(state, panel) {
    const g = geometry(panel);
    const hits = [];
    if (!flag(state, 'crankUsed')) {
      hits.push({ id: 'socket', area: { type: 'circle', cx: g.socket.cx, cy: g.socket.cy, r: 36 }, label: 'the square socket' });
    }
    if (flag(state, 'safeOpen') && !flag(state, 'hasStarKey')) {
      hits.push({
        id: 'star-key',
        area: { type: 'circle', cx: g.door.x + g.door.w / 2, cy: g.door.y + g.door.h / 2, r: 72 },
        label: 'take the star key',
      });
    }
    for (const k of g.keys) {
      hits.push({
        id: `key:${k.label}`,
        area: { type: 'rect', x: k.x, y: k.y, w: k.w, h: k.h },
        when: keypadActive,
        label: k.label === '↵' ? 'try the code' : k.label === 'C' ? 'clear' : null,
      });
    }
    return hits;
  },

  onClick(state, id, api) {
    if (id === 'socket') {
      if (state.selected === ITEM_CRANK && !flag(state, 'crankUsed')) seatCrank(state, api);
      else {
        api.sound('click');
        api.say('A square socket, a quarter-inch deep. Something wants winding.');
      }
      return true;
    }
    if (id === 'star-key') {
      takeKey(state, api);
      return true;
    }
    if (id.startsWith('key:')) {
      const key = id.slice(4);
      if (key === 'C') clearCode(state, api);
      else if (key === '↵') submitCode(state, api);
      else typeDigit(state, key, api);
      return true;
    }
    return false;
  },

  onKey(state, key, api) {
    if (!keypadActive(state)) return false;
    if (key.length === 1 && key >= '0' && key <= '9') {
      typeDigit(state, key, api);
      return true;
    }
    if (key === 'Backspace') {
      if (state.locks.keypad !== '') {
        state.locks.keypad = state.locks.keypad.slice(0, -1);
        noteInteraction(state);
        api.sound('click');
      }
      return true;
    }
    if (key === 'Enter') {
      submitCode(state, api);
      return true;
    }
    return false;
  },

  draw(ctx, state, panel) {
    const g = geometry(panel);
    const off = shakeOffset(state, 'safe');
    const open = state.anim.safeDoor.value;
    const cover = state.anim.safePanel.value;
    const d = g.door;
    ctx.save();
    ctx.translate(off.x, off.y);
    // the body round the door
    steelPlate(ctx, g.body.x, g.body.y, g.body.w, g.body.h, 6);
    for (const [rx, ry] of [[g.body.x + 10, g.body.y + 10], [g.body.x + g.body.w - 10, g.body.y + 10], [g.body.x + 10, g.body.y + g.body.h - 10], [g.body.x + g.body.w - 10, g.body.y + g.body.h - 10]]) {
      rivet(ctx, rx, ry, 3.2);
    }
    // the dark inside, and what lies in it
    fillVertical(ctx, d.x, d.y, d.w, d.h, [[0, '#140a0e'], [1, '#2c1019']]);
    speckle(ctx, d.x, d.y, d.w, d.h, 260, 23, 'rgba(120, 40, 60, 0.18)', 1.4);
    if (open > 0.04 && !flag(state, 'hasStarKey')) {
      const kx = d.x + d.w / 2;
      const ky = d.y + d.h / 2;
      ctx.save();
      ctx.globalAlpha = Math.min(1, open * 1.6);
      starPath(ctx, kx, ky, 70, 0.5, 5);
      ctx.fillStyle = '#0a0508';
      ctx.fill();
      ctx.strokeStyle = 'rgba(201, 162, 74, 0.5)';
      ctx.lineWidth = 2;
      ctx.stroke();
      drawItemIcon(ctx, ITEM_STAR_KEY, kx, ky, 84);
      glow(ctx, kx, ky, 110, [[0, 'rgba(255, 232, 160, 0.28)'], [1, 'rgba(255, 232, 160, 0)']]);
      ctx.restore();
    }
    // the door, swinging about its left edge
    const theta = open * 1.45;
    const cosT = Math.max(0.05, Math.cos(theta));
    if (open > 0.01) {
      fillVertical(ctx, d.x + d.w * cosT, d.y, 10 * Math.sin(theta), d.h, [[0, '#b0babd'], [0.5, '#5c666e'], [1, '#2a3334']]);
    }
    ctx.save();
    ctx.translate(d.x, d.y + d.h / 2);
    ctx.scale(cosT, 1);
    ctx.translate(-d.x, -(d.y + d.h / 2));
    steelPlate(ctx, d.x, d.y, d.w, d.h, 4);
    // the seam of the door and three heavy hinges down its left edge
    ctx.strokeStyle = 'rgba(0, 0, 0, 0.55)';
    ctx.lineWidth = 2;
    ctx.strokeRect(d.x + 10, d.y + 10, d.w - 20, d.h - 20);
    for (const hy of [d.y + 40, d.y + d.h / 2, d.y + d.h - 40]) {
      fillVertical(ctx, d.x - 4, hy - 16, 14, 32, [[0, '#7b838e'], [1, '#20242a']]);
      circle(ctx, d.x + 3, hy - 10, 1.8, '#1a1d22');
      circle(ctx, d.x + 3, hy + 10, 1.8, '#1a1d22');
    }
    // the keypad recess (under the cover until it springs)
    drawKeypad(ctx, state, g.keypad);
    // the cover, hinged on its right edge
    if (cover < 0.999) {
      const k = g.keypad;
      const cc = Math.max(0.02, Math.cos(cover * 1.5));
      if (cover > 0.01) fillVertical(ctx, k.x + k.w + 4, k.y - 4, 8 * Math.sin(cover * 1.5), k.h + 8, [[0, '#f3dc8a'], [1, '#6e521c']]);
      ctx.save();
      ctx.translate(k.x + k.w + 4, 0);
      ctx.scale(cc, 1);
      ctx.translate(-(k.x + k.w + 4), 0);
      brassPlate(ctx, k.x - 4, k.y - 4, k.w + 8, k.h + 8, 5);
      for (const [sx, sy] of [[k.x + 6, k.y + 6], [k.x + k.w - 6, k.y + 6], [k.x + 6, k.y + k.h - 6], [k.x + k.w - 6, k.y + k.h - 6]]) {
        circle(ctx, sx, sy, 3.4, linear(ctx, sx - 3, sy - 3, sx + 3, sy + 3, [[0, '#9aa6a8'], [1, '#2a3334']]));
        line(ctx, sx - 2, sy, sx + 2, sy, '#1a1d22', 1.2);
      }
      setFont(ctx, 15, 'bold');
      ctx.fillStyle = 'rgba(50, 34, 8, 0.9)';
      ctx.textAlign = 'center';
      ctx.fillText('WYSE & SONS', k.x + k.w / 2, k.y + k.h / 2 - 6);
      setFont(ctx, 12, 'normal', 'italic');
      ctx.fillText('WIND TO OPEN', k.x + k.w / 2, k.y + k.h / 2 + 14);
      ctx.textAlign = 'left';
      ctx.restore();
    }
    // the square socket at the door's foot, and the crank seated in it
    drawSocket(ctx, state, g.socket);
    // the lever at the door's right edge
    fillVertical(ctx, d.x + d.w - 22, d.y + d.h / 2 - 34, 9, 68, [[0, '#b0babd'], [0.5, '#5c666e'], [1, '#2a3334']]);
    circle(ctx, d.x + d.w - 17.5, d.y + d.h / 2 - 34, 6, linear(ctx, d.x + d.w - 24, d.y + d.h / 2 - 40, d.x + d.w - 11, d.y + d.h / 2 - 28, [[0, '#b0babd'], [1, '#2a3334']]));
    if (open > 0) {
      ctx.fillStyle = `rgba(0, 0, 0, ${0.4 * open})`;
      ctx.fillRect(d.x, d.y, d.w, d.h);
    }
    ctx.restore();
    drawWords(ctx, state, g.words);
    ctx.restore();
  },
};

/** The twelve keys and the four-slot display above them. */
function drawKeypad(ctx, state, k) {
  const hover = state.ui.viewData.hover;
  fillVertical(ctx, k.x, k.y, k.w, k.h, [[0, '#0b0d10'], [1, '#1a1e23']]);
  pathRoundRect(ctx, k.x, k.y, k.w, k.h, 4);
  ctx.strokeStyle = 'rgba(0, 0, 0, 0.8)';
  ctx.lineWidth = 2;
  ctx.stroke();
  // the display
  const dx = k.x + 8;
  const dy = k.y + 8;
  const dw = k.w - 16;
  fillVertical(ctx, dx, dy, dw, 38, [[0, '#1c1608'], [1, '#0e0b04']]);
  ctx.strokeStyle = 'rgba(201, 162, 74, 0.35)';
  ctx.lineWidth = 1;
  ctx.strokeRect(dx, dy, dw, 38);
  const fault = state.anim.shakeAt === 'safe' && state.anim.shake.value > 0.35;
  const shown = fault ? '----' : state.locks.keypad.padEnd(CODE_LENGTH, '·');
  setFont(ctx, 26, 'bold');
  ctx.textAlign = 'center';
  for (let i = 0; i < CODE_LENGTH; i += 1) {
    const ch = shown[i];
    ctx.fillStyle = fault ? P.redLight : ch === '·' ? 'rgba(201, 162, 74, 0.28)' : P.lampHot;
    ctx.shadowColor = fault ? 'rgba(232, 96, 79, 0.9)' : 'rgba(255, 243, 208, 0.7)';
    ctx.shadowBlur = 8;
    ctx.fillText(ch, dx + (dw * (i + 0.5)) / CODE_LENGTH, dy + 28);
    ctx.shadowBlur = 0;
  }
  ctx.textAlign = 'left';
  // the keys
  KEYS.forEach((key, index) => {
    const x = k.x + 6 + (index % 3) * 46;
    const y = k.y + 58 + Math.floor(index / 3) * 36;
    const hot = hover === `key:${key}` && keypadActive(state);
    if (hot) glow(ctx, x + 20, y + 15, 34, [[0, 'rgba(255, 214, 130, 0.45)'], [1, 'rgba(255, 214, 130, 0)']]);
    pathRoundRect(ctx, x, y + (hot ? 1.5 : 0), 40, 30, 4);
    ctx.fillStyle = linear(ctx, x, y, x, y + 30, hot ? [[0, '#6a747c'], [1, '#3a434a']] : [[0, '#4c565e'], [1, '#23282d']]);
    ctx.fill();
    ctx.strokeStyle = 'rgba(0, 0, 0, 0.7)';
    ctx.lineWidth = 1.2;
    ctx.stroke();
    setFont(ctx, 18, 'bold');
    ctx.fillStyle = key === 'C' ? P.redLight : key === '↵' ? P.brassLight : P.cream;
    ctx.textAlign = 'center';
    ctx.fillText(key, x + 20, y + (hot ? 22 : 21));
    ctx.textAlign = 'left';
  });
}

function drawSocket(ctx, state, s) {
  const used = flag(state, 'crankUsed');
  const hot = state.ui.viewData.hover === 'socket';
  const wanting = state.selected === ITEM_CRANK && !used;
  if (hot || wanting) glow(ctx, s.cx, s.cy, 44, [[0, `rgba(255, 214, 130, ${wanting ? 0.5 : 0.3})`], [1, 'rgba(255, 214, 130, 0)']]);
  // the brass plate round the hole
  brassPlate(ctx, s.cx - 26, s.cy - 26, 52, 52, 5);
  pathRoundRect(ctx, s.cx - s.size / 2, s.cy - s.size / 2, s.size, s.size, 2);
  ctx.fillStyle = used ? '#1a1206' : '#050304';
  ctx.fill();
  ctx.strokeStyle = P.brassDark;
  ctx.lineWidth = 1.5;
  ctx.stroke();
  if (used) {
    // the crank seated in the hole, its grip swung round by the turning
    ctx.save();
    ctx.translate(s.cx, s.cy);
    ctx.rotate(state.anim.crank.value * Math.PI * 2);
    ctx.translate(28, 0);
    drawItemIcon(ctx, ITEM_CRANK, 0, 0, 72);
    ctx.restore();
  }
}

function drawWords(ctx, state, w) {
  brassPlate(ctx, w.x, w.y, w.w, 62, 5);
  setFont(ctx, 14, 'bold');
  spacedText(ctx, 'WYSE & SONS', w.x + w.w / 2, w.y + 25, 3, 'center');
  text(ctx, 'MAKERS · BRISTOL · 1834', w.x + w.w / 2, w.y + 46, 'rgba(50, 34, 8, 0.85)', { size: 12, align: 'center' });
  const lines = flag(state, 'safeOpen')
    ? ['The door hangs open. The velvet inside is cut to the shape of what lay here.']
    : flag(state, 'crankUsed')
      ? ['Four digits, and the bolts draw back one after another.', 'Where would a careful man keep four digits? On a shelf, perhaps, in gilt.']
      : ['The cover over the keypad is screwed shut and will not lift.', 'Beside it, a square socket waits for a winding key.'];
  let y = w.y + 96;
  for (const value of lines) {
    y = paragraph(ctx, value, w.x, y, w.w, 19, 'rgba(239, 227, 196, 0.86)', { size: 15, style: 'italic' }) + 8;
  }
  if (state.locks.keypadFaults > 0 && !flag(state, 'safeOpen')) {
    text(ctx, `${state.locks.keypadFaults} wrong ${state.locks.keypadFaults === 1 ? 'try' : 'tries'}`, w.x, y + 6, 'rgba(232, 96, 79, 0.8)', { size: 13, style: 'italic' });
  }
}

// ---- what the lock does ------------------------------------------------------------------------------

/** Types one digit; the fourth digit is tried at once. */
export function typeDigit(state, digit, api) {
  if (!keypadActive(state) || state.locks.keypad.length >= CODE_LENGTH) return;
  noteInteraction(state);
  state.locks.keypad += digit;
  api.sound('key');
  if (state.locks.keypad.length === CODE_LENGTH) submitCode(state, api);
}

export function clearCode(state, api) {
  if (!keypadActive(state)) return;
  noteInteraction(state);
  state.locks.keypad = '';
  api.sound('click');
}

export function submitCode(state, api) {
  if (!keypadActive(state)) return;
  noteInteraction(state);
  if (state.locks.keypad.length < CODE_LENGTH) {
    api.shake('safe');
    api.sound('thunk');
    api.say(`${CODE_LENGTH} digits. The display holds ${state.locks.keypad.length}.`);
    return;
  }
  if (state.locks.keypad === KEYPAD_CODE) {
    setFlag(state, 'safeOpen');
    state.anim.safeDoor.target = 1;
    api.glow(ROOM.safe.x + ROOM.safe.w / 2, ROOM.safe.y + ROOM.safe.h / 2);
    api.sound('unlock');
    api.say('The bolts draw back, one after another. The safe swings open on a velvet recess.');
    return;
  }
  state.locks.keypadFaults += 1;
  state.locks.keypad = '';
  api.shake('safe');
  api.sound('thunk');
  api.say(state.locks.keypadFaults === 1
    ? 'The keypad buzzes and clears. Not those digits.'
    : 'Wrong again. The numbered spines stand on the upper shelf; read them left to right.');
}

/** The crank goes into the socket and turns: the cover over the keypad springs open. */
export function seatCrank(state, api) {
  setFlag(state, 'crankUsed');
  setFlag(state, 'safePanelOpen');
  state.selected = null;
  state.anim.crank.target += 4;
  state.anim.safePanel.target = 1;
  noteInteraction(state);
  api.glow(ROOM.safe.x + ROOM.safe.w / 2, ROOM.safe.y + ROOM.safe.h / 2);
  api.sound('crank');
  api.say('The crank seats in the socket and turns. The cover springs open: a keypad.');
}

export function takeKey(state, api) {
  if (flag(state, 'hasStarKey')) return;
  setFlag(state, 'hasStarKey');
  addItem(state, ITEM_STAR_KEY);
  noteInteraction(state);
  api.sound('pick');
  api.say('A star-shaped key of brass. It wants a star-shaped hole.');
  api.closeIn(0.5);
}
