// inventory.js — the satchel along the bottom of the frame: six pockets that hold what has been
// found (the lens, the crank, the star key), the logbook button with its count of unread notes,
// and the line the room speaks between them. Clicking a full pocket takes the item in hand ready
// to use — and tells the open panel, if any, that it is in hand; clicking it again puts it away.

import { ITEM_CRANK, ITEM_MAGNIFIER, ITEM_STAR_KEY, VIEW, toggleSelected, noteInteraction } from './state.js';
import { BAR, LOGBOOK_BUTTON, MESSAGE_LINE, SATCHEL } from './layout.js';
import { PALETTE as P, circle, drawItemIcon, drawStar, fillVertical, glow, linear, paragraph, pathRoundRect, setFont, text } from './render-kit.js';
import { journalView } from './clues.js';
import { openPanel, viewByName } from './overlay.js';

export const ITEM_LABEL = { [ITEM_MAGNIFIER]: 'brass lens', [ITEM_CRANK]: 'crank', [ITEM_STAR_KEY]: 'star key' };
/** How long the room's spoken line stays up, in seconds. */
export const MESSAGE_SECONDS = 5.5;

export function slotRect(index) {
  return { x: SATCHEL.x + index * (SATCHEL.slot + SATCHEL.gap), y: SATCHEL.y, w: SATCHEL.slot, h: SATCHEL.slot };
}

/** The pocket or the logbook button under the point, or null. */
export function inventoryHitTest(state, x, y) {
  for (let i = 0; i < SATCHEL.count; i += 1) {
    const r = slotRect(i);
    if (x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h) return { type: 'slot', index: i };
  }
  const b = LOGBOOK_BUTTON;
  if (x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h) return { type: 'logbook' };
  return null;
}

/** A click on the bar: the logbook opens (or closes), or an item is taken in hand or put away. */
export function clickInventory(state, hit, api) {
  noteInteraction(state);
  if (hit.type === 'logbook') {
    if (state.ui.view === VIEW.JOURNAL) api.close();
    else openPanel(state, journalView, api);
    return true;
  }
  const itemId = state.satchel[hit.index];
  if (!itemId) {
    api.say('An empty pocket of the satchel.');
    return true;
  }
  toggleSelected(state, itemId);
  api.sound(state.selected ? 'pick' : 'close');
  const view = viewByName(state.ui.view);
  if (state.selected && view && view.onSelect) view.onSelect(state, api);
  return true;
}

/** The strip along the bottom: the satchel's pockets and the logbook. */
export function drawBar(ctx, state) {
  fillVertical(ctx, 0, BAR.y, 1280, BAR.height, [[0, 'rgba(16, 13, 10, 0.94)'], [1, 'rgba(6, 5, 4, 0.98)']]);
  ctx.fillStyle = 'rgba(201, 162, 74, 0.55)';
  ctx.fillRect(0, BAR.y, 1280, 1.5);
  ctx.fillStyle = 'rgba(255, 235, 200, 0.06)';
  ctx.fillRect(0, BAR.y + 2, 1280, 1);
  for (let i = 0; i < SATCHEL.count; i += 1) drawSlot(ctx, state, i, slotRect(i));
  drawLogbookButton(ctx, state);
}

function drawSlot(ctx, state, index, r) {
  const itemId = state.satchel[index];
  const selected = Boolean(itemId) && state.selected === itemId;
  const hovered = state.ui.hover === `slot:${index}`;
  if (selected) glow(ctx, r.x + r.w / 2, r.y + r.h / 2, r.w * 0.95, [[0, 'rgba(255, 214, 130, 0.42)'], [1, 'rgba(255, 214, 130, 0)']]);
  pathRoundRect(ctx, r.x, r.y, r.w, r.h, 8);
  ctx.fillStyle = linear(ctx, r.x, r.y, r.x, r.y + r.h, [[0, '#241a12'], [1, '#0e0a07']]);
  ctx.fill();
  ctx.strokeStyle = selected ? P.brassLight : hovered ? 'rgba(255, 226, 160, 0.85)' : 'rgba(201, 162, 74, 0.45)';
  ctx.lineWidth = selected ? 2.2 : 1.3;
  ctx.stroke();
  pathRoundRect(ctx, r.x + 6, r.y + 6, r.w - 12, r.h - 12, 5);
  ctx.fillStyle = selected ? 'rgba(60, 44, 18, 0.9)' : 'rgba(0, 0, 0, 0.55)';
  ctx.fill();
  if (itemId) {
    ctx.save();
    pathRoundRect(ctx, r.x + 6, r.y + 6, r.w - 12, r.h - 12, 5);
    ctx.clip();
    drawItemIcon(ctx, itemId, r.x + r.w / 2, r.y + r.h / 2 + 1, 50);
    ctx.restore();
    if (selected) drawStar(ctx, r.x + r.w - 11, r.y + 11, 5, P.brassLight, { inner: 0.45, points: 4 });
  } else {
    text(ctx, String(index + 1), r.x + r.w / 2, r.y + r.h / 2 + 5, 'rgba(201, 162, 74, 0.32)', { size: 13, style: 'italic', align: 'center' });
  }
}

function drawLogbookButton(ctx, state) {
  const b = LOGBOOK_BUTTON;
  const hovered = state.ui.hover === 'logbook';
  const open = state.ui.view === VIEW.JOURNAL;
  if (hovered || open) glow(ctx, b.x + b.w / 2, b.y + b.h / 2, b.w * 0.7, [[0, 'rgba(255, 214, 130, 0.3)'], [1, 'rgba(255, 214, 130, 0)']]);
  pathRoundRect(ctx, b.x, b.y, b.w, b.h, 8);
  ctx.fillStyle = linear(ctx, b.x, b.y, b.x, b.y + b.h, [[0, '#5a2d1a'], [1, '#2e1408']]);
  ctx.fill();
  ctx.strokeStyle = open ? P.brassLight : hovered ? 'rgba(255, 226, 160, 0.85)' : 'rgba(201, 162, 74, 0.5)';
  ctx.lineWidth = open ? 2 : 1.3;
  ctx.stroke();
  // the book: a leather volume with a page edge and a ribbon
  const bx = b.x + 18;
  const by = b.y + 12;
  const bw = 34;
  const bh = 40;
  pathRoundRect(ctx, bx, by, bw, bh, 3);
  ctx.fillStyle = linear(ctx, bx, 0, bx + bw, 0, [[0, '#7a3b22'], [0.5, '#5a2a16'], [1, '#4a2010']]);
  ctx.fill();
  ctx.strokeStyle = 'rgba(0, 0, 0, 0.6)';
  ctx.lineWidth = 1;
  ctx.stroke();
  ctx.fillStyle = '#d8c08a';
  ctx.fillRect(bx + bw - 5, by + 4, 3, bh - 8);
  ctx.fillStyle = '#1a0c06';
  ctx.fillRect(bx + 5, by, 2, bh);
  ctx.fillStyle = P.red;
  ctx.fillRect(bx + 20, by + bh - 14, 3, 18);
  text(ctx, 'Logbook', b.x + 66, b.y + 30, P.cream, { size: 17, weight: 'bold' });
  text(ctx, open ? 'press L or Esc to close' : 'press L', b.x + 66, b.y + 50, 'rgba(239, 227, 196, 0.6)', { size: 13, style: 'italic' });
  if (state.journalUnread > 0 && !open) {
    circle(ctx, b.x + b.w - 12, b.y + 12, 12, P.red);
    circle(ctx, b.x + b.w - 12, b.y + 12, 12, null, P.redLight, 1.5);
    text(ctx, String(state.journalUnread), b.x + b.w - 12, b.y + 17, P.cream, { size: 14, weight: 'bold', align: 'center' });
  }
}

/** The room's spoken line, between the satchel and the logbook, fading as it goes. */
export function drawMessage(ctx, state) {
  const m = state.ui.message;
  if (!m.text || m.age >= MESSAGE_SECONDS) return;
  const alpha = m.age > MESSAGE_SECONDS - 1 ? MESSAGE_SECONDS - m.age : 1;
  ctx.save();
  ctx.globalAlpha = Math.max(0, Math.min(1, alpha));
  setFont(ctx, 17, 'normal', 'italic');
  const w = ctx.measureText(m.text).width;
  if (w <= MESSAGE_LINE.w) {
    text(ctx, m.text, MESSAGE_LINE.x + MESSAGE_LINE.w / 2, 676, P.cream, { size: 17, style: 'italic', align: 'center' });
  } else {
    paragraph(ctx, m.text, MESSAGE_LINE.x + MESSAGE_LINE.w / 2, 664, MESSAGE_LINE.w - 16, 19, P.cream, { size: 15, style: 'italic', align: 'center' });
  }
  ctx.restore();
}

/** The item in hand, carried at the cursor. */
export function drawCarriedItem(ctx, state) {
  if (!state.selected) return;
  if (state.ui.view === VIEW.CHART && state.selected === ITEM_MAGNIFIER) return;
  const { x, y } = state.ui.pointer;
  if (x < 0) return;
  ctx.save();
  ctx.globalAlpha = 0.92;
  drawItemIcon(ctx, state.selected, x + 22, Math.min(692, y + 24), 36);
  ctx.restore();
}
