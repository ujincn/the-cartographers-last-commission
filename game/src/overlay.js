// overlay.js — the panel that comes up over the room when something is looked at closely: the
// chart read through the lens and the logbook (clues.js), the bookshelf and the painting (here),
// and the three locks (puzzle-*.js). The framework dims the room — never the satchel along the
// bottom, so an item can still be picked up while a panel is open — draws the frame with its
// title, subtitle, close button and footer, hands the content to the view that owns it, and routes
// hover, clicks and keys to the same view through its hits, labels and onOpen/onSelect/onClick/onKey.
// Escape closes any panel; a click on the dimmed room behind it closes it too.

import { VIEW, closeView, flag, openView, say, setFlag } from './state.js';
import { BAR, ROOM, areaBounds, pointInArea } from './layout.js';
import {
  PALETTE as P, brassPlate, circle, fillVertical, glow, line, linear, oakBoard, paragraph, pathRoundRect, setFont, spacedText,
  speckle, text,
} from './render-kit.js';
import { drawBookSpine } from './render-room.js';
import { drawPainting } from './render-props.js';
import { recordClue } from './clues.js';

const VIEWS = new Map();
const HEADER = 78;
const FOOTER = 40;
const PAD = 22;
const CLOSE = { size: 30, inset: 18 };

export function registerView(view) {
  VIEWS.set(view.name, view);
}

export function viewByName(name) {
  return name ? VIEWS.get(name) ?? null : null;
}

/**
 * What a view may do to the game: record a clue, speak a line, play a sound, rattle a lock, light
 * a flash where a lock came undone, open another panel, close this one now or in a moment.
 */
export function createApi(state, audio, { onSay = null } = {}) {
  const api = {
    state,
    record(id) {
      return recordClue(state, id);
    },
    say(value) {
      say(state, value);
      if (onSay) onSay(value);
    },
    sound(name) {
      audio.play(name);
    },
    shake(where) {
      state.anim.shake.value = 1;
      state.anim.shake.target = 0;
      state.anim.shakeAt = where;
    },
    glow(x, y) {
      state.anim.glowAt = { x, y };
      state.anim.glow.value = 1;
    },
    open(view) {
      openPanel(state, view, api);
    },
    close() {
      closeView(state);
      audio.play('close');
    },
    closeIn(seconds) {
      state.ui.viewData.autoClose = seconds;
    },
  };
  return api;
}

/** Shows a view: the state notes it, the view hears that it was opened, the room hears the panel. */
export function openPanel(state, view, api) {
  openView(state, view.name);
  if (view.onOpen) view.onOpen(state, api);
  api.sound('open');
}

/** The panel's rectangle for the open view, centred in the room above the bar, and its content rect. */
export function panelRect(state) {
  const view = viewByName(state.ui.view);
  const w = view.width;
  const h = Math.min(view.height, BAR.y - 16);
  const x = (1280 - w) / 2;
  const y = (BAR.y - h) / 2;
  const content = { x: x + PAD, y: y + HEADER, w: w - PAD * 2, h: h - HEADER - FOOTER };
  return { x, y, w, h, content, view };
}

export function closeButtonArea(panel) {
  return { type: 'rect', x: panel.x + panel.w - CLOSE.inset - CLOSE.size, y: panel.y + CLOSE.inset, w: CLOSE.size, h: CLOSE.size };
}

/** Every region of the open panel that answers a click: the close button, then the view's own. */
export function overlayHits(state) {
  const panel = panelRect(state);
  const own = panel.view.hits ? panel.view.hits(state, panel) : [];
  return [{ id: 'close', area: closeButtonArea(panel) }, ...own];
}

export function hitTest(area, x, y) {
  if (area.type === 'circle') return Math.hypot(x - area.cx, y - area.cy) <= area.r;
  if (area.type === 'ring') {
    const d = Math.hypot(x - area.cx, y - area.cy);
    return d >= area.r0 && d <= area.r1;
  }
  return pointInArea(area, x, y);
}

/** The id of the hit under the point (the last of those containing it, so a small one wins), or null. */
export function overlayHitTest(state, x, y) {
  let found = null;
  for (const hit of overlayHits(state)) {
    if (hit.when && !hit.when(state)) continue;
    if (hitTest(hit.area, x, y)) found = hit.id;
  }
  return found;
}

/** A click inside the open panel's region: the close button, a view's hit, or the dimmed room behind. */
export function handleOverlayClick(state, x, y, api) {
  const id = overlayHitTest(state, x, y);
  if (id === 'close') {
    api.close();
    return true;
  }
  if (id) {
    const view = viewByName(state.ui.view);
    return view.onClick ? view.onClick(state, id, api) !== false : false;
  }
  if (x >= 0 && x <= 1280 && y >= 0 && y < BAR.y) api.close();
  return false;
}

/** A key while a panel is open: Escape closes it; the rest is the view's to answer, or ignored. */
export function handleOverlayKey(state, key, api) {
  if (key === 'Escape') {
    api.close();
    return true;
  }
  const view = viewByName(state.ui.view);
  return view && view.onKey ? view.onKey(state, key, api) === true : false;
}

/** A panel that asked to close itself in a moment (after its lock has come undone) does so here. */
export function tickOverlay(state, dt) {
  const data = state.ui.viewData;
  if (data.autoClose === undefined) return;
  data.autoClose -= dt;
  if (data.autoClose <= 0) {
    delete data.autoClose;
    closeView(state);
  }
}

export function drawOverlay(ctx, state, seconds, api) {
  const panel = panelRect(state);
  const t = state.anim.panelIn.value;
  ctx.save();
  ctx.fillStyle = `rgba(3, 5, 9, ${0.66 * Math.min(1, t * 1.4)})`;
  ctx.fillRect(0, 0, 1280, BAR.y);
  ctx.globalAlpha = Math.min(1, t * 1.5);
  const s = 0.95 + 0.05 * t;
  ctx.translate(640, BAR.y / 2);
  ctx.scale(s, s);
  ctx.translate(-640, -BAR.y / 2);
  pathRoundRect(ctx, panel.x + 10, panel.y + 14, panel.w, panel.h, 12);
  ctx.fillStyle = 'rgba(0, 0, 0, 0.55)';
  ctx.fill();
  drawFrame(ctx, panel, state);
  ctx.save();
  pathRoundRect(ctx, panel.content.x, panel.content.y, panel.content.w, panel.content.h, 4);
  ctx.clip();
  panel.view.draw(ctx, state, panel, api);
  ctx.restore();
  drawCloseButton(ctx, panel, state);
  drawHoveredHit(ctx, state, panel);
  ctx.restore();
}

function drawFrame(ctx, panel, state) {
  const { view } = panel;
  pathRoundRect(ctx, panel.x, panel.y, panel.w, panel.h, 12);
  ctx.fillStyle = linear(ctx, panel.x, panel.y, panel.x, panel.y + panel.h, [[0, '#231c15'], [1, '#0f0b08']]);
  ctx.fill();
  speckle(ctx, panel.x, panel.y, panel.w, panel.h, 420, 17, 'rgba(255, 220, 170, 0.05)', 1.4);
  pathRoundRect(ctx, panel.x, panel.y, panel.w, panel.h, 12);
  ctx.strokeStyle = P.brass;
  ctx.lineWidth = 1.5;
  ctx.stroke();
  pathRoundRect(ctx, panel.x + 6, panel.y + 6, panel.w - 12, panel.h - 12, 8);
  ctx.strokeStyle = 'rgba(201, 162, 74, 0.35)';
  ctx.lineWidth = 1;
  ctx.stroke();
  text(ctx, view.title, panel.x + PAD, panel.y + 36, P.cream, { size: 26, weight: 'bold' });
  const subtitle = typeof view.subtitle === 'function' ? view.subtitle(state) : view.subtitle;
  if (subtitle) text(ctx, subtitle, panel.x + PAD, panel.y + 60, 'rgba(239, 227, 196, 0.72)', { size: 15, style: 'italic' });
  line(ctx, panel.x + PAD, panel.y + HEADER - 6, panel.x + panel.w - PAD, panel.y + HEADER - 6, 'rgba(201, 162, 74, 0.3)', 1);
  if (view.footer) text(ctx, view.footer, panel.x + PAD, panel.y + panel.h - 14, 'rgba(239, 227, 196, 0.55)', { size: 13, style: 'italic' });
}

function drawCloseButton(ctx, panel, state) {
  const a = closeButtonArea(panel);
  const cx = a.x + a.w / 2;
  const cy = a.y + a.h / 2;
  const hot = state.ui.viewData.hover === 'close';
  if (hot) glow(ctx, cx, cy, 30, [[0, 'rgba(255, 214, 130, 0.4)'], [1, 'rgba(255, 214, 130, 0)']]);
  circle(ctx, cx, cy, 14, hot ? '#3a2a14' : '#1a140e', P.brass, 1.5);
  ctx.strokeStyle = hot ? P.brassLight : P.brass;
  ctx.lineWidth = 2;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(cx - 6, cy - 6);
  ctx.lineTo(cx + 6, cy + 6);
  ctx.moveTo(cx + 6, cy - 6);
  ctx.lineTo(cx - 6, cy + 6);
  ctx.stroke();
}

/** The view's region under the cursor: ringed in warm light and, where it has one, named. */
function drawHoveredHit(ctx, state, panel) {
  const id = state.ui.viewData.hover;
  if (!id || id === 'close') return;
  const hit = overlayHits(state).find((h) => h.id === id);
  if (!hit || (hit.when && !hit.when(state))) return;
  ctx.save();
  ctx.shadowColor = 'rgba(255, 214, 130, 0.9)';
  ctx.shadowBlur = 16;
  ctx.strokeStyle = 'rgba(255, 226, 160, 0.85)';
  ctx.lineWidth = 2;
  ctx.lineJoin = 'round';
  const a = hit.area;
  if (a.type === 'circle') {
    ctx.beginPath();
    ctx.arc(a.cx, a.cy, a.r, 0, Math.PI * 2);
    ctx.stroke();
  } else if (a.type === 'ring') {
    ctx.beginPath();
    ctx.arc(a.cx, a.cy, (a.r0 + a.r1) / 2, 0, Math.PI * 2);
    ctx.stroke();
  } else {
    const b = areaBounds(a);
    pathRoundRect(ctx, b.x - 3, b.y - 3, b.w + 6, b.h + 6, 8);
    ctx.stroke();
  }
  ctx.restore();
  if (hit.label) drawTag(ctx, hit.label, state.ui.pointer.x, state.ui.pointer.y);
}

function drawTag(ctx, label, x, y) {
  setFont(ctx, 15, 'normal', 'italic');
  const w = ctx.measureText(label).width + 28;
  const h = 30;
  const lx = Math.max(8, Math.min(1280 - w - 8, x - w / 2));
  const ly = y - h - 18 < 8 ? y + 22 : y - h - 18;
  pathRoundRect(ctx, lx, ly, w, h, 15);
  ctx.fillStyle = 'rgba(12, 14, 18, 0.92)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(201, 162, 74, 0.6)';
  ctx.lineWidth = 1;
  ctx.stroke();
  text(ctx, label, lx + w / 2, ly + 20, P.cream, { size: 15, style: 'italic', align: 'center' });
}

// ---- the bookshelf ----------------------------------------------------------------------------------

const NUMBERED_BOOKS = [
  { w: 118, numeral: 'IV', color: P.book.oxblood },
  { w: 104, numeral: 'II', color: P.book.teal },
  { w: 124, numeral: 'VI', color: P.book.navy },
  { w: 96, numeral: 'I', color: P.book.olive },
];
const PLAIN_BOOKS = [
  { w: 112, color: P.book.brown },
  { w: 90, color: P.book.green },
  { w: 120, color: P.book.grey },
  { w: 100, color: P.book.plum, lean: -0.1 },
];

function booksGeometry(panel) {
  const c = panel.content;
  const upperY = c.y + 200;
  const lowerY = c.y + c.h - 24;
  const upperH = 170;
  const lowerH = lowerY - (upperY + 13);
  const numbered = [];
  let x = c.x + 56;
  for (const b of NUMBERED_BOOKS) {
    numbered.push({ x, y: upperY - upperH, w: b.w, h: upperH, numeral: b.numeral, color: b.color });
    x += b.w + 14;
  }
  const plain = [];
  x = c.x + 44;
  for (const b of PLAIN_BOOKS) {
    plain.push({ x, y: lowerY - lowerH, w: b.w, h: lowerH, color: b.color, lean: b.lean || 0 });
    x += b.w + 12;
  }
  return { upperY, lowerY, numbered, plain };
}

export const booksView = {
  name: VIEW.BOOKS,
  title: 'The bookshelf',
  subtitle: 'eight books; four carry numerals on their spines',
  width: 860,
  height: 480,
  footer: 'read the gilt numerals along the upper shelf',

  onOpen(state, api) {
    if (!flag(state, 'booksRead')) {
      setFlag(state, 'booksRead');
      api.record('spines');
    }
  },

  hits(state, panel) {
    return booksGeometry(panel).numbered.map((b, i) => ({
      id: `book:${i}`,
      area: { type: 'rect', x: b.x, y: b.y, w: b.w, h: b.h },
      label: b.numeral,
    }));
  },

  onClick(state, id, api) {
    if (!id.startsWith('book:')) return false;
    const numeral = NUMBERED_BOOKS[Number(id.slice(5))].numeral;
    api.sound('click');
    api.say(`${numeral}: ${ROMAN_WORDS[numeral]}.`);
    return true;
  },

  draw(ctx, state, panel) {
    const g = booksGeometry(panel);
    const c = panel.content;
    fillVertical(ctx, c.x, c.y, c.w, c.h, [[0, '#2a1c12'], [1, '#160e08']]);
    // the lower books, then the board they stand on, then the upper board and its books
    for (const b of g.plain) drawBookSpine(ctx, b.x, b.y, b.w, b.h, b.color, null, b.lean);
    for (const by of [g.upperY, g.lowerY]) {
      fillVertical(ctx, c.x, by + 13, c.w, 14, [[0, 'rgba(0, 0, 0, 0.5)'], [1, 'rgba(0, 0, 0, 0)']]);
      oakBoard(ctx, c.x, by, c.w, 13, { seed: by });
      ctx.fillStyle = 'rgba(255, 235, 200, 0.16)';
      ctx.fillRect(c.x, by, c.w, 1);
    }
    for (const b of g.numbered) drawBookSpine(ctx, b.x, b.y, b.w, b.h, b.color, b.numeral);
    // a label on the upper board's edge
    brassPlate(ctx, c.x + 24, g.upperY - 1, 214, 16, 2);
    setFont(ctx, 10, 'bold');
    ctx.fillStyle = 'rgba(50, 34, 8, 0.9)';
    spacedText(ctx, 'UPPER SHELF · LEFT TO RIGHT', c.x + 131, g.upperY + 10, 1.6, 'center');
    // the lower books' own board sits in front of them
    oakBoard(ctx, c.x, g.lowerY, c.w, 13, { seed: g.lowerY });
  },
};

const ROMAN_WORDS = { I: 'one', II: 'two', III: 'three', IV: 'four', V: 'five', VI: 'six' };

// ---- the painting -----------------------------------------------------------------------------------

function paintingGeometry(panel) {
  const c = panel.content;
  const h = c.h - 36;
  const w = h * (ROOM.painting.w / ROOM.painting.h);
  const x = c.x + 28;
  return { x, y: c.y + 18, w, h, words: { x: x + w + 44, y: c.y + 24, w: c.x + c.w - (x + w + 44) - 8 } };
}

export const paintingView = {
  name: VIEW.PAINTING,
  title: 'The Light in the Storm',
  subtitle(state) {
    return flag(state, 'paintingMoved') ? 'swung aside on its hinge; the wall behind it holds the safe' : 'oil on canvas, 1839 — hung on two brass hinges, and a half-inch crooked';
  },
  width: 700,
  height: 600,
  footer: 'a picture hung on hinges is a door',

  hits(state, panel) {
    const g = paintingGeometry(panel);
    return [{ id: 'painting', area: { type: 'rect', x: g.x, y: g.y, w: g.w, h: g.h }, when: (s) => !flag(s, 'paintingMoved'), label: 'swing the painting aside' }];
  },

  onClick(state, id, api) {
    if (id !== 'painting') return false;
    swingPaintingAside(state, api);
    return true;
  },

  draw(ctx, state, panel) {
    const g = paintingGeometry(panel);
    const c = panel.content;
    fillVertical(ctx, c.x, c.y, c.w, c.h, [[0, '#1a2531'], [1, '#121a22']]);
    speckle(ctx, c.x, c.y, c.w, c.h, 300, 29, 'rgba(255, 240, 210, 0.04)', 1.4);
    // the two hinges at its left edge
    for (const hy of [g.y + 60, g.y + g.h - 60]) {
      brassPlate(ctx, g.x - 12, hy - 14, 28, 28, 3);
      circle(ctx, g.x + 5, hy, 4, P.brassDark);
    }
    drawPainting(ctx, g.x, g.y, g.w, g.h);
    // the plaque and the words beside it
    const w = g.words;
    brassPlate(ctx, w.x, w.y, w.w, 62, 5);
    setFont(ctx, 13, 'bold');
    spacedText(ctx, 'THE LIGHT IN THE STORM', w.x + w.w / 2, w.y + 25, 2, 'center');
    text(ctx, 'oil on canvas · 1839', w.x + w.w / 2, w.y + 46, 'rgba(50, 34, 8, 0.85)', { size: 12, align: 'center' });
    paragraph(ctx, 'A lighthouse holding its beam across a heavy sea. The frame is hung from two brass hinges at its left edge — a door as much as a picture — and it sits a half-inch crooked, as if it was put back in a hurry.', w.x, w.y + 94, w.w, 19, 'rgba(239, 227, 196, 0.86)', { size: 15, style: 'italic' });
    if (!flag(state, 'paintingMoved')) {
      text(ctx, 'Click the painting to swing it aside.', w.x, w.y + 230, P.cream, { size: 15, style: 'italic' });
    }
  },
};

function swingPaintingAside(state, api) {
  setFlag(state, 'paintingMoved');
  setFlag(state, 'safeSeen');
  state.anim.painting.target = 1;
  api.record('safeFound');
  api.sound('thunk');
  api.say('The painting swings aside on its hinge. Behind it, a wall safe.');
  api.closeIn(0.5);
}
