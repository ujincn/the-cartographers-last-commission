// puzzle-rings.js — the three-ring star lock set into the oak door, close up: three brass rings,
// one inside the next, each engraved with six constellation figures and a Roman numeral (I outer,
// II middle, III inner), a pointer at twelve o'clock and a star-shaped keyhole at the centre. Until
// the star key turns in the keyhole the rings will not move. Then each click turns a ring one
// figure on; when the outer ring shows Lyra, the middle Triangulum and the inner the Five Chariots
// — the three figures the chart circles in red, in that order — the door swings open. The lock is
// drawn here at any size, so the room draws the same lock small on the door.

import { ITEM_STAR_KEY, RING_CONSTELLATIONS, RING_SOLUTION, VIEW, flag, noteInteraction, setFlag } from './state.js';
import { ROOM } from './layout.js';
import {
  CONSTELLATION, PALETTE as P, brassPlate, circle, drawConstellation, glow, linear, paragraph, pathRoundRect, radial, setFont,
  spacedText, starPath, text,
} from './render-kit.js';
import { shakeOffset } from './render-effects.js';

const RING_NAMES = ['I', 'II', 'III'];
/** Each ring's outer and inner radius as a share of the lock's radius, outer ring first. */
const BANDS = [[1, 0.755], [0.715, 0.5], [0.46, 0.27]];

/**
 * The whole lock of radius `R` centred on (cx, cy), reading the rings' angles from the state.
 * `detail` false is the room's small copy: no numerals, thinner lines.
 */
export function drawRingLock(ctx, cx, cy, R, state, { detail = true } = {}) {
  const activated = flag(state, 'ringsActivated');
  // the oak the lock is set into
  circle(ctx, cx, cy, R * 1.1, linear(ctx, cx - R, cy - R, cx + R, cy + R, [[0, '#8a6442'], [1, '#3a2616']]));
  circle(ctx, cx, cy, R * 1.1, null, 'rgba(0, 0, 0, 0.65)', Math.max(1, R * 0.02));
  // the brass face under the rings
  circle(ctx, cx, cy, R * 1.03, radial(ctx, cx, cy, R * 1.03, [[0, P.brassMid], [0.8, P.brassDark], [1, '#3a2a0c']]));
  const angles = state.anim.ringAngle.value;
  for (let i = 0; i < 3; i += 1) {
    const [fo, fi] = BANDS[i];
    const ro = R * fo;
    const ri = R * fi;
    const rm = (ro + ri) / 2;
    // the ring itself
    ctx.beginPath();
    ctx.arc(cx, cy, ro, 0, Math.PI * 2);
    ctx.arc(cx, cy, ri, 0, Math.PI * 2, true);
    ctx.fillStyle = i % 2 === 0
      ? linear(ctx, cx - ro, cy - ro, cx + ro, cy + ro, [[0, P.brassLight], [0.5, P.brass], [1, P.brassMid]])
      : linear(ctx, cx - ro, cy - ro, cx + ro, cy + ro, [[0, '#e2c274'], [0.5, '#b8934a'], [1, '#8a6a2c']]);
    ctx.fill('evenodd');
    for (const r of [ro, ri]) circle(ctx, cx, cy, r, null, 'rgba(50, 34, 8, 0.85)', detail ? 2 : 1);
    // the six figures, turning with the ring
    for (let k = 0; k < 6; k += 1) {
      const a = ((angles[i] + k * 60) * Math.PI) / 180;
      const gx = cx + Math.sin(a) * rm;
      const gy = cy - Math.cos(a) * rm;
      ctx.save();
      ctx.translate(gx, gy);
      ctx.rotate(a);
      drawConstellation(ctx, RING_CONSTELLATIONS[k], 0, 0, (ro - ri) * 0.36, {
        lineColor: 'rgba(40, 26, 6, 0.9)', starColor: '#1c1204', lineWidth: detail ? 1.6 : 0.7, starSize: detail ? 2.6 : 1.1,
      });
      ctx.restore();
    }
    // the ring's numeral, engraved at the lower left and left upright
    if (detail) {
      const a = Math.PI * 1.25;
      setFont(ctx, Math.max(11, R * 0.075), 'bold');
      ctx.fillStyle = 'rgba(40, 26, 6, 0.9)';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(RING_NAMES[i], cx + Math.sin(a) * rm, cy - Math.cos(a) * rm);
      ctx.textBaseline = 'alphabetic';
      ctx.textAlign = 'left';
    }
  }
  // the pointer: an arrow cut into the oak above the outer ring, pointing down at it
  ctx.fillStyle = '#f3dc8a';
  ctx.beginPath();
  ctx.moveTo(cx - R * 0.07, cy - R * 1.1 - 1);
  ctx.lineTo(cx + R * 0.07, cy - R * 1.1 - 1);
  ctx.lineTo(cx, cy - R * 1.0);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(50, 34, 8, 0.9)';
  ctx.lineWidth = detail ? 1.2 : 0.7;
  ctx.stroke();
  // the hub and the star-shaped keyhole
  circle(ctx, cx, cy, R * 0.25, linear(ctx, cx - R * 0.25, cy - R * 0.25, cx + R * 0.25, cy + R * 0.25, [[0, P.brassLight], [1, P.brassMid]]));
  circle(ctx, cx, cy, R * 0.25, null, 'rgba(50, 34, 8, 0.9)', detail ? 2 : 1);
  starPath(ctx, cx, cy, R * 0.15, 0.5, 5);
  ctx.fillStyle = activated ? '#2a1a06' : '#0a0602';
  ctx.fill();
  ctx.strokeStyle = P.brassDark;
  ctx.lineWidth = detail ? 2 : 1;
  ctx.stroke();
  if (activated) {
    // the key's star bow, seen end-on in the hole
    starPath(ctx, cx, cy, R * 0.19, 0.46, 5);
    ctx.fillStyle = linear(ctx, cx - R * 0.19, cy - R * 0.19, cx + R * 0.19, cy + R * 0.19, [[0, P.brassLight], [1, P.brassMid]]);
    ctx.fill();
    circle(ctx, cx, cy, R * 0.04, P.brassDark);
  } else if (detail) {
    glow(ctx, cx, cy, R * 0.3, [[0, 'rgba(255, 232, 160, 0.3)'], [1, 'rgba(255, 232, 160, 0)']]);
  }
}

/** The lock's centre and radius in the panel, and the column of words beside it. */
function geometry(panel) {
  const c = panel.content;
  const R = Math.min(212, (c.h - 16) / 2.2);
  const cx = c.x + R * 1.1 + 8;
  const cy = c.y + c.h / 2;
  const words = { x: cx + R * 1.1 + 40, y: c.y + 20, w: c.x + c.w - (cx + R * 1.1 + 40) - 6 };
  return { cx, cy, R, words };
}

export const ringsView = {
  name: VIEW.RINGS,
  title: 'The three-ring star lock',
  subtitle(state) {
    if (!flag(state, 'ringsActivated')) return 'the rings will not turn; a star-shaped keyhole sits at the centre';
    return 'ring I is the outer one, II the middle, III the inner — click a ring to turn it to its figure';
  },
  width: 760,
  height: 600,
  footer: 'the chart circles three figures in red, and numbers them',

  onOpen(state, api) {
    if (!flag(state, 'ringsSeen')) {
      setFlag(state, 'ringsSeen');
      api.record('rings');
    }
    if (state.selected === ITEM_STAR_KEY && !flag(state, 'ringsActivated')) activateRings(state, api);
  },

  onSelect(state, api) {
    if (state.selected === ITEM_STAR_KEY && !flag(state, 'ringsActivated')) activateRings(state, api);
  },

  hits(state, panel) {
    const g = geometry(panel);
    return BANDS.map(([fo, fi], i) => ({
      id: `ring:${i}`,
      area: { type: 'ring', cx: g.cx, cy: g.cy, r0: g.R * fi, r1: g.R * fo },
      label: `turn ring ${RING_NAMES[i]}`,
    }));
  },

  onClick(state, id, api) {
    if (id.startsWith('ring:')) {
      turnRing(state, Number(id.slice(5)), api);
      return true;
    }
    return false;
  },

  draw(ctx, state, panel) {
    const g = geometry(panel);
    const off = shakeOffset(state, 'door');
    ctx.save();
    ctx.translate(off.x, off.y);
    drawRingLock(ctx, g.cx, g.cy, g.R, state);
    ctx.restore();
    // the words beside it
    const w = g.words;
    brassPlate(ctx, w.x, w.y, w.w, 58, 5);
    setFont(ctx, 13, 'bold');
    spacedText(ctx, 'THE THREE-RING LOCK', w.x + w.w / 2, w.y + 24, 2, 'center');
    text(ctx, 'I outer · II middle · III inner', w.x + w.w / 2, w.y + 44, 'rgba(50, 34, 8, 0.9)', { size: 13, align: 'center' });
    paragraph(ctx, 'Six figures are cut into each ring. The chart on the wall circles three of them in red ink and numbers them.', w.x, w.y + 86, w.w, 19, 'rgba(239, 227, 196, 0.85)', { size: 15, style: 'italic' });
    // what each ring shows at the pointer, now
    const y0 = w.y + 170;
    text(ctx, 'At the pointer', w.x, y0, 'rgba(201, 162, 74, 0.9)', { size: 13, weight: 'bold' });
    for (let i = 0; i < 3; i += 1) {
      const shown = CONSTELLATION[RING_CONSTELLATIONS[state.locks.rings[i]]].label;
      const right = flag(state, 'ringsActivated') && state.locks.rings[i] === RING_SOLUTION[i];
      if (right) {
        pathRoundRect(ctx, w.x + 30, y0 + 13 + i * 26, w.w - 34, 21, 4);
        ctx.strokeStyle = 'rgba(201, 162, 74, 0.45)';
        ctx.lineWidth = 1;
        ctx.stroke();
      }
      text(ctx, `${RING_NAMES[i]}`, w.x, y0 + 28 + i * 26, 'rgba(239, 227, 196, 0.6)', { size: 16, weight: 'bold' });
      text(ctx, shown, w.x + 34, y0 + 28 + i * 26, right ? P.brassLight : 'rgba(239, 227, 196, 0.92)', { size: 16, style: right ? 'normal' : 'italic' });
    }
  },
};

/** The star key in the keyhole: from here the rings turn. */
export function activateRings(state, api) {
  setFlag(state, 'ringsActivated');
  noteInteraction(state);
  api.glow(ROOM.ringLock.cx, ROOM.ringLock.cy);
  api.sound('unlock');
  api.say('The star key turns, and something deep in the door lets go. The rings give.');
}

/** Turns ring `index` one figure on (clockwise); the door opens when the three then match. */
export function turnRing(state, index, api) {
  if (flag(state, 'doorOpen')) return;
  noteInteraction(state);
  if (!flag(state, 'ringsActivated')) {
    api.shake('door');
    api.sound('thunk');
    api.say('The ring is fixed fast. The star-shaped keyhole at the centre wants a key.');
    return;
  }
  state.locks.rings[index] = (state.locks.rings[index] + 1) % RING_CONSTELLATIONS.length;
  state.anim.ringAngle.target[index] -= 360 / RING_CONSTELLATIONS.length;
  api.sound('ring');
  if (state.locks.rings.every((figure, i) => figure === RING_SOLUTION[i])) openDoor(state, api);
}

function openDoor(state, api) {
  setFlag(state, 'ringsSolved');
  setFlag(state, 'doorOpen');
  setFlag(state, 'won');
  state.anim.door.target = 1;
  state.clock.solvedAt = performance.now();
  api.glow(ROOM.ringLock.cx, ROOM.ringLock.cy);
  api.sound('door');
  api.say('The three rings line up — Lyra, the Triangle, the Chariots — and the door swings open on the moonlight.');
  api.closeIn(1.6);
}
