// walkthrough.mjs — plays the whole game through main.js's own event routing, in Node, without a
// browser: the DOM the game touches is replaced by a recording stub (a canvas whose 2D context
// accepts only real CanvasRenderingContext2D members, so a typo in a renderer fails the run), the
// frames are stepped by hand, and the full chain is walked by clicks and keys at the hotspots'
// coordinates. main.js keeps its own state, so each step asserts the line the room speaks (the
// status line index.html would announce) and that every frame painted without a mistake.
//
//   node tests/walkthrough.mjs               the full playthrough, then the wrong turns
//   node tests/walkthrough.mjs --shot=play   the ?shot=play scene (also start, solved): paints, sets __shotReady

import assert from 'node:assert/strict';
import { performance } from 'node:perf_hooks';

const args = process.argv.slice(2);
const shotArg = args.find((a) => a.startsWith('--shot='));
const search = shotArg ? `?${shotArg.slice(2)}&seed=1` : '';

// ---- the stub DOM -----------------------------------------------------------------------------------

const METHODS = new Set([
  'save', 'restore', 'translate', 'rotate', 'scale', 'transform', 'setTransform', 'resetTransform', 'beginPath', 'closePath',
  'moveTo', 'lineTo', 'arc', 'arcTo', 'ellipse', 'rect', 'roundRect', 'quadraticCurveTo', 'bezierCurveTo', 'fill', 'stroke', 'clip',
  'fillRect', 'strokeRect', 'clearRect',
  'fillText', 'strokeText', 'drawImage', 'createPattern', 'putImageData', 'getImageData', 'createImageData', 'isPointInPath',
  'getLineDash', 'setLineDash',
]);
const PROPS = new Set([
  'canvas', 'font', 'fillStyle', 'strokeStyle', 'lineWidth', 'lineCap', 'lineJoin', 'miterLimit', 'lineDashOffset', 'textAlign',
  'textBaseline', 'direction', 'globalAlpha', 'globalCompositeOperation', 'imageSmoothingEnabled', 'shadowColor', 'shadowBlur',
  'shadowOffsetX', 'shadowOffsetY', 'filter', 'letterSpacing',
]);
let drawCalls = 0;

function makeCtx() {
  const values = { font: '10px sans-serif', fillStyle: '#000', strokeStyle: '#000', lineWidth: 1, textAlign: 'left', textBaseline: 'alphabetic', globalAlpha: 1, globalCompositeOperation: 'source-over', shadowColor: '', shadowBlur: 0, lineCap: 'butt', lineJoin: 'miter' };
  return new Proxy(values, {
    get(target, prop) {
      if (typeof prop === 'symbol') return undefined;
      if (prop === 'measureText') return (s) => ({ width: String(s).length * 7.5 });
      if (prop === 'createLinearGradient' || prop === 'createRadialGradient' || prop === 'createConicGradient') return () => ({ addColorStop() {} });
      if (METHODS.has(prop)) return () => { drawCalls += 1; };
      if (PROPS.has(prop)) return target[prop];
      throw new Error(`ctx.${prop} is not a canvas member`);
    },
    set(target, prop, value) {
      if (typeof prop === 'symbol') return true;
      if (!PROPS.has(prop)) throw new Error(`ctx.${prop} is not a canvas property`);
      target[prop] = value;
      return true;
    },
  });
}

function makeCanvas() {
  const ctx = makeCtx();
  return {
    width: 0,
    height: 0,
    style: {},
    getContext: () => ctx,
    getBoundingClientRect: () => ({ left: 0, top: 0, width: 1280, height: 720 }),
    addEventListener(type, fn) {
      canvasListeners[type] = fn;
    },
  };
}

const canvasListeners = {};
const windowListeners = {};
const frames = [];
const gameCanvas = makeCanvas();
const statusEl = { textContent: '' };

globalThis.document = {
  createElement: () => makeCanvas(),
  getElementById: (id) => (id === 'game' ? gameCanvas : statusEl),
};
globalThis.window = {
  location: { search },
  addEventListener(type, fn) {
    windowListeners[type] = fn;
  },
};
globalThis.requestAnimationFrame = (cb) => {
  frames.push(cb);
};

let now = performance.now();
/** Steps `count` frames of 16 ms, running the loop exactly as the browser would. */
function step(count = 1) {
  for (let i = 0; i < count; i += 1) {
    const cb = frames.shift();
    if (!cb) throw new Error('no frame scheduled');
    now += 16;
    cb(now);
  }
}

function move(x, y) {
  canvasListeners.pointermove({ clientX: x, clientY: y });
}
function click(x, y, label) {
  move(x, y);
  canvasListeners.pointerdown({ clientX: x, clientY: y, preventDefault() {} });
  step();
  console.log(`  click ${label ?? `${x},${y}`}`);
}
function key(k, label) {
  windowListeners.keydown({ key: k, repeat: false, preventDefault() {} });
  step();
  console.log(`  key ${label ?? k}`);
}

// ---- the shot scenes --------------------------------------------------------------------------------

if (shotArg) {
  await import(`../game/src/main.js${search}`);
  assert.equal(frames.length, 1, 'the shot schedules one paint');
  step(2);
  assert.equal(window.__shotReady, true, `?${search} sets window.__shotReady`);
  console.log(`PASS ${shotArg}: painted (${drawCalls} canvas calls) and set __shotReady`);
  process.exit(0);
}

// ---- the full chain ---------------------------------------------------------------------------------

const { createState, setFlag } = await import('../game/src/state.js');
const { ROOM } = await import('../game/src/layout.js');
const { slotRect } = await import('../game/src/inventory.js');
const { panelRect, viewByName, registerView } = await import('../game/src/overlay.js');
const { chartView, journalView } = await import('../game/src/clues.js');
const { booksView, paintingView } = await import('../game/src/overlay.js');
const { dialView } = await import('../game/src/puzzle-dial.js');
const { safeView } = await import('../game/src/puzzle-keypad.js');
const { ringsView } = await import('../game/src/puzzle-rings.js');

await import('../game/src/main.js');
assert.equal(frames.length, 1, 'the loop schedules its first frame');
step();
console.log('boot: first frame painted');

// main.js keeps its own state; the views and the geometry are the same modules, so the walk below
// recomputes every hit's coordinates from the panel the view would draw, on a probe state that is
// given the flags the real game has reached by then (a hit exists only while its `when` holds).
const probe = createState();
const progress = (...names) => {
  for (const name of names) setFlag(probe, name);
};
registerView(chartView);
registerView(journalView);
registerView(booksView);
registerView(paintingView);
registerView(dialView);
registerView(safeView);
registerView(ringsView);

/** The point at the centre of a view's hit region once that view is open. */
function hitPoint(viewName, id) {
  probe.ui.view = viewName;
  const panel = panelRect(probe);
  const hit = [...viewByName(viewName).hits(probe, panel), { id: 'close', area: closeArea(panel) }].find((h) => h.id === id);
  if (!hit) throw new Error(`no hit ${id} in ${viewName}`);
  const a = hit.area;
  if (a.type === 'circle') return [a.cx, a.cy];
  if (a.type === 'ring') return [a.cx + (a.r0 + a.r1) / 2, a.cy];
  return [a.x + a.w / 2, a.y + a.h / 2];
}
function closeArea(panel) {
  return { type: 'rect', x: panel.x + panel.w - 18 - 30, y: panel.y + 18, w: 30, h: 30 };
}
const slot = (i) => [slotRect(i).x + slotRect(i).w / 2, slotRect(i).y + slotRect(i).h / 2];
const status = () => statusEl.textContent;

console.log('\n1. the lens on the wall goes into the satchel');
click(ROOM.magnifier.cx, ROOM.magnifier.cy, 'magnifier on the wall');
step(5);
progress('hasMagnifier');
console.log(`  status: ${status()}`);
assert.match(status(), /brass lens/i);

console.log('\n2. the lens, in hand, reads the chart');
click(...slot(0), 'satchel slot 0');
click(ROOM.chart.x + 180, ROOM.chart.y + 100, 'the star chart');
step(3);
console.log(`  status: ${status()}`);
assert.match(status(), /Noted in the logbook/);
key('Escape', 'Escape: close the chart');

console.log('\n3. the drawer lock: dial 0 twice, dial 2 once (lighthouse · compass · anchor)');
click(ROOM.drawers[1].x + 54, ROOM.drawers[1].y + 40, 'the middle drawer');
step(3);
console.log(`  status: ${status()}`);
assert.match(status(), /Noted in the logbook/, 'opening the lock panel says nothing yet');
// a wrong pull first: the drawer should hold
const [bx, by] = hitPoint('dial', 'pull');
click(bx, by, 'the bail, pulled');
console.log(`  status: ${status()}`);
assert.match(status(), /holds fast/);
let d0 = hitPoint('dial', 'dial:0');
click(d0[0], d0[1], 'dial 0');
click(d0[0], d0[1], 'dial 0');
const d2 = hitPoint('dial', 'dial:2');
click(d2[0], d2[1], 'dial 2');
console.log(`  status: ${status()}`);
assert.match(status(), /slides out/);
step(80); // the panel closes itself; the drawer eases out

console.log('\n4. the crank from the open drawer');
click(ROOM.drawers[1].x + 54, ROOM.drawers[1].y + 40, 'the open drawer');
console.log(`  status: ${status()}`);
assert.match(status(), /crank/i);

console.log('\n5. the painting swings aside');
click(ROOM.painting.x + 60, ROOM.painting.y + 90, 'the painting');
step(3);
const [px, py] = hitPoint('painting', 'painting');
click(px, py, 'the painting, swung');
console.log(`  status: ${status()}`);
assert.match(status(), /wall safe/);
step(60);

console.log('\n6. the crank, in hand, opens the safe: 4 · 2 · 6 · 1');
progress('dialSolved', 'drawerOpen', 'hasCrank', 'paintingMoved', 'crankUsed', 'safePanelOpen');
click(...slot(1), 'satchel slot 1 (crank)');
click(ROOM.safe.x + 50, ROOM.safe.y + 70, 'the safe');
console.log(`  status: ${status()}`);
assert.match(status(), /crank seats/);
// a wrong code first
for (const k of ['1', '1', '1', '1']) click(...hitPoint('safe', `key:${k}`), `key ${k}`);
console.log(`  status: ${status()}`);
assert.match(status(), /Not those digits/);
for (const k of ['4', '2', '6', '1']) click(...hitPoint('safe', `key:${k}`), `key ${k}`);
console.log(`  status: ${status()}`);
assert.match(status(), /swings open/);
progress('safeOpen');
step(40);
click(...hitPoint('safe', 'star-key'), 'the star key in the safe');
console.log(`  status: ${status()}`);
assert.match(status(), /star-shaped key/);
step(60);

console.log('\n7. the star key wakes the rings; Lyra, the Triangle, the Chariots');
progress('hasStarKey', 'ringsActivated');
click(...slot(2), 'satchel slot 2 (star key)');
click(ROOM.ringLock.cx, ROOM.ringLock.cy, 'the three-ring lock');
console.log(`  status: ${status()}`);
assert.match(status(), /rings give/);
const r0 = hitPoint('rings', 'ring:0');
const r1 = hitPoint('rings', 'ring:1');
const r2 = hitPoint('rings', 'ring:2');
// rings start at [3, 5, 2] and want [0, 1, 2]: outer +3, middle +2
for (let i = 0; i < 3; i += 1) click(r0[0], r0[1], 'outer ring');
for (let i = 0; i < 2; i += 1) click(r1[0], r1[1], 'middle ring');
console.log(`  status: ${status()}`);
assert.match(status(), /swings open/);
step(400); // the door eases open and the card comes up
console.log(`  status: ${status()}`);
assert.match(status(), /Commission complete/);

console.log('\n8. the logbook, Escape, and beginning again');
key('l', 'L: logbook');
key('Escape', 'Escape: close');
assert.equal(statusEl.textContent.includes('Commission'), true);
click(540 + 100, 396 + 23, 'Begin again');
step(5);
console.log(`  status: ${status()}`);
assert.match(status(), /Click what catches your eye/);

console.log(`\nPASS: the room was walked from the lens on the wall to the open door (${drawCalls} canvas calls, no renderer misspelled a member)`);
process.exit(0);
