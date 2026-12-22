// hints.js — the room keeps quiet until it has stalled: after IDLE_SECONDS_BEFORE_HINT without a
// touch, an arrow starts tapping at the logbook's corner and the logbook shows one line about the
// next step. The first click puts it away again; nothing else in the game ever offers a hint.

import { PALETTE, circle, drawStar, font, glow, setFont, text } from './render-kit.js';
import { LOGBOOK_BUTTON } from './layout.js';

export const IDLE_SECONDS_BEFORE_HINT = 45;

/** The one line of help the logbook shows while the idle hint is up: the next step, never the answer. */
export function hintForProgress(state) {
  const f = state.flags;
  if (f.doorOpen) return 'The door stands open. Step out into the moonlight.';
  if (!f.hasMagnifier) return 'Something bright hangs on the wall between the bookshelf and the chart.';
  if (!f.chartRead) return 'Hold the lens (click it in the satchel), then look at the star chart.';
  if (!f.dialSolved) return 'The dials under the middle drawer carry star tallies. Each tally is a circled constellation\'s count of stars.';
  if (!f.hasCrank) return 'The open drawer holds a crank. Take it.';
  if (!f.paintingMoved) return 'A painting that hangs crooked can hide what is behind it. Give it a click.';
  if (!f.crankUsed) return 'The safe has a square socket. Select the crank, then use it on the socket.';
  if (!f.safeOpen) return 'Four digits. Count along the numbered spines on the upper shelf, left to right.';
  if (!f.hasStarKey) return 'Take the star key from the open safe.';
  if (!f.ringsActivated) return 'Select the star key, then use it on the door\'s three-ring lock.';
  return 'Ring I is the outer one. Turn each ring to the constellation the chart circles in that order.';
}

/** Counts the seconds since the last touch and raises the hint when the room has stalled. */
export function tickIdle(state, dt) {
  if (state.flags.won) return;
  state.ui.idleSeconds += dt;
  if (state.ui.idleSeconds >= IDLE_SECONDS_BEFORE_HINT) state.ui.hintUp = true;
}

/** The arrow that taps at the logbook's upper-right corner while the hint is up; `t` is the clock. */
export function drawIdleHintArrow(ctx, state, t) {
  if (!state.ui.hintUp) return;
  const { x, y, w } = LOGBOOK_BUTTON;
  const bounce = Math.sin(t * 5) * 5;
  const ax = x + w - 22;
  const ay = y - 26 + bounce;
  glow(ctx, ax, ay + 10, 34, [
    [0, 'rgba(255, 214, 130, 0.35)'],
    [1, 'rgba(255, 214, 130, 0)'],
  ]);
  ctx.save();
  ctx.fillStyle = PALETTE.redLight;
  ctx.strokeStyle = 'rgba(0, 0, 0, 0.5)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(ax, ay + 16);
  ctx.lineTo(ax - 11, ay);
  ctx.lineTo(ax - 4, ay);
  ctx.lineTo(ax - 4, ay - 14);
  ctx.lineTo(ax + 4, ay - 14);
  ctx.lineTo(ax + 4, ay);
  ctx.lineTo(ax + 11, ay);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();
  setFont(ctx, 15, 'normal', 'italic');
  ctx.fillStyle = 'rgba(239, 227, 196, 0.9)';
  text(ctx, 'the logbook has a thought…', ax - 16, ay - 22, 'rgba(239, 227, 196, 0.9)', { size: 15, style: 'italic', align: 'right' });
}
