// hotspots.js — what the cursor is over and what the cursor becomes. The room's hotspots come
// from the table in layout.js: the LAST one whose area holds the point wins, so the lock on the
// door beats the door and the drawer beats the desk, and a hotspot is only there while its `when`
// says so. Below the bar the satchel and the logbook answer instead; while a panel is open its
// own regions do (overlay.js); once the door is open only the card's button does. main.js asks
// targetAt() where a click would go and updateHover() what to light and whether to show a hand.

import { BAR, HOTSPOTS, pointInArea } from './layout.js';
import { VICTORY_BUTTON } from './render-props.js';
import { overlayHitTest } from './overlay.js';
import { inventoryHitTest } from './inventory.js';

/** The hotspot under the point, among those that are there now, or null. */
export function hotspotAt(state, x, y) {
  let found = null;
  for (const spot of HOTSPOTS) {
    if (!spot.when(state)) continue;
    if (pointInArea(spot.area, x, y)) found = spot;
  }
  return found;
}

export function hotspotById(id) {
  return HOTSPOTS.find((h) => h.id === id) ?? null;
}

/**
 * What a click at the point would reach: the card's button once the game is won, the bar, the
 * open panel, or a hotspot of the room — or nothing.
 */
export function targetAt(state, x, y) {
  if (state.flags.won) {
    const b = VICTORY_BUTTON;
    if (x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h) return { kind: 'restart' };
    const bar = inventoryHitTest(state, x, y);
    return bar ? { kind: 'bar', hit: bar } : null;
  }
  const bar = inventoryHitTest(state, x, y);
  if (bar) return { kind: 'bar', hit: bar };
  if (state.ui.view) return y < BAR.y ? { kind: 'overlay' } : null;
  const spot = hotspotAt(state, x, y);
  return spot ? { kind: 'hotspot', spot } : null;
}

/**
 * Notes where the cursor is and what is under it (state.ui.hover for the room and the bar,
 * state.ui.viewData.hover inside a panel), and returns the cursor to show.
 */
export function updateHover(state, x, y) {
  state.ui.pointer.x = x;
  state.ui.pointer.y = y;
  state.ui.hover = null;
  if (state.ui.view) state.ui.viewData.hover = null;
  const target = targetAt(state, x, y);
  if (!target) return 'default';
  switch (target.kind) {
    case 'restart':
      state.ui.hover = 'restart';
      return 'pointer';
    case 'bar': {
      const { hit } = target;
      const full = hit.type === 'logbook' || Boolean(state.satchel[hit.index]);
      if (full) state.ui.hover = hit.type === 'logbook' ? 'logbook' : `slot:${hit.index}`;
      return full ? 'pointer' : 'default';
    }
    case 'overlay': {
      const id = overlayHitTest(state, x, y);
      if (id) state.ui.viewData.hover = id;
      return id ? 'pointer' : 'default';
    }
    case 'hotspot':
      state.ui.hover = target.spot.id;
      return 'pointer';
    default:
      return 'default';
  }
}
