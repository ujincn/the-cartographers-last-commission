// main.js — boot and the one loop. The canvas is 1280×720 logical (index.html scales it to the
// window); the room layer is painted once and everything that moves is drawn over it each frame.
// The mouse is routed by what is under it: the satchel and the logbook along the bottom, the open
// panel's own regions, or the room's hotspots (an item in hand is used on what is clicked). The
// keys go to the open panel first (Escape closes it, L is the logbook, the number keys type on the
// keypad). ?shot=start|play|solved sets the state to that scene, paints it and sets
// window.__shotReady for a screenshot instead of running; ?seed= is read and ignored, as nothing
// in the game is random.

import {
  DIAL_SOLUTION, ITEM_CRANK, ITEM_MAGNIFIER, ITEM_STAR_KEY, KEYPAD_CODE, RING_SOLUTION, VIEW, createState, flag, openView,
  resetState, setFlag, snapAnimations, advanceAnimations, addItem, noteInteraction, say,
} from './state.js';
import { VIEWPORT } from './layout.js';
import { createRoomLayer } from './render-room.js';
import { drawDoorFlood, drawGrade, drawHover, drawLight, drawUnlockGlow } from './render-effects.js';
import { drawDoor, drawProps, drawVictoryCard } from './render-props.js';
import { targetAt, updateHover } from './hotspots.js';
import { ITEM_LABEL, clickInventory, drawBar, drawCarriedItem, drawMessage } from './inventory.js';
import { booksView, createApi, drawOverlay, handleOverlayClick, handleOverlayKey, openPanel, paintingView, registerView, tickOverlay } from './overlay.js';
import { chartView, journalView, recordClue } from './clues.js';
import { dialView } from './puzzle-dial.js';
import { safeView } from './puzzle-keypad.js';
import { ringsView } from './puzzle-rings.js';
import { drawIdleHintArrow, tickIdle } from './hints.js';
import { createAudio } from './audio.js';

/** The longest frame the loop catches up on; a longer stall (a hidden tab) is dropped, not replayed. */
const MAX_FRAME = 0.05;
const SHOTS = { start: stageStart, play: stagePlay, solved: stageSolved, end: stageSolved, dial: stageDial };

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const status = document.getElementById('status');
const roomLayer = createRoomLayer();
const audio = createAudio();
const state = createState();
const api = createApi(state, audio, { onSay: (value) => { status.textContent = value; } });
for (const view of [chartView, journalView, booksView, paintingView, dialView, safeView, ringsView]) registerView(view);

// A read-only handle for automated play-through checks and console inspection; nothing in the game reads it.
window.__game = { state, api };

let victoryAnnounced = false;

// ---- what the room answers --------------------------------------------------------------------------

function pickupMagnifier() {
  setFlag(state, 'hasMagnifier');
  addItem(state, ITEM_MAGNIFIER);
  api.record('lens');
  api.sound('pick');
  say(state, 'A brass lens on a cord, into the satchel. Click it there to hold it, then click what you want to read.');
}

function takeCrank() {
  setFlag(state, 'hasCrank');
  addItem(state, ITEM_CRANK);
  api.record('crank');
  api.sound('pick');
  say(state, 'A crank handle, steel and oak. Something in the room wants winding.');
}

/** An item in hand, used on a hotspot: the three that matter open their lock's panel, which takes it from there. */
function useItemOn(spot) {
  const item = state.selected;
  if (item === ITEM_MAGNIFIER && spot.kind === 'chart') {
    openPanel(state, chartView, api);
    return;
  }
  if (item === ITEM_CRANK && spot.kind === 'safe') {
    openPanel(state, safeView, api);
    return;
  }
  if (item === ITEM_STAR_KEY && spot.kind === 'ringLock') {
    openPanel(state, ringsView, api);
    return;
  }
  if (item === ITEM_MAGNIFIER && spot.kind === 'books') {
    api.sound('click');
    say(state, 'The numerals on the spines are gilt, and large enough already.');
    return;
  }
  api.sound('click');
  say(state, `The ${ITEM_LABEL[item]} has no use there.`);
}

function clickSpot(spot) {
  switch (spot.kind) {
    case 'magnifier':
      pickupMagnifier();
      return;
    case 'chart':
      openPanel(state, chartView, api);
      return;
    case 'books':
      openPanel(state, booksView, api);
      return;
    case 'painting':
      openPanel(state, paintingView, api);
      return;
    case 'safe':
      openPanel(state, safeView, api);
      return;
    case 'drawer':
      if (!flag(state, 'dialSolved')) openPanel(state, dialView, api);
      else if (!flag(state, 'hasCrank')) takeCrank();
      else {
        api.sound('click');
        say(state, 'The drawer is empty now but for a few wood shavings.');
      }
      return;
    case 'ringLock':
      openPanel(state, ringsView, api);
      return;
    case 'door':
      api.sound('thunk');
      say(state, spot.story);
      return;
    default:
      api.sound('click');
      if (spot.story) say(state, spot.story);
      return;
  }
}

function handleClick(x, y) {
  noteInteraction(state);
  const target = targetAt(state, x, y);
  if (!target) {
    if (state.selected) {
      state.selected = null;
      api.sound('close');
    }
    return;
  }
  switch (target.kind) {
    case 'restart':
      beginAgain();
      return;
    case 'bar':
      clickInventory(state, target.hit, api);
      return;
    case 'overlay':
      handleOverlayClick(state, x, y, api);
      return;
    case 'hotspot':
      if (state.selected) useItemOn(target.spot);
      else clickSpot(target.spot);
      return;
    default:
  }
}

function handleKey(key) {
  noteInteraction(state);
  if (state.flags.won) {
    if (key === 'Enter' || key === ' ') beginAgain();
    return;
  }
  if (state.ui.view) {
    if (handleOverlayKey(state, key, api)) return;
    if (key === 'l' || key === 'L') openPanel(state, journalView, api);
    return;
  }
  if (key === 'Escape') {
    if (state.selected) {
      state.selected = null;
      api.sound('close');
    }
    return;
  }
  if (key === 'l' || key === 'L') openPanel(state, journalView, api);
}

function beginAgain() {
  resetState(state);
  victoryAnnounced = false;
  api.sound('close');
  greet();
}

function greet() {
  say(state, 'Click what catches your eye. What you find goes into the satchel along the bottom.');
  status.textContent = 'The Cartographer\u2019s Last Commission. Click what catches your eye.';
}

// ---- the loop ---------------------------------------------------------------------------------------

function update(dt) {
  advanceAnimations(state, dt);
  // a fresh line from the room is announced to screen readers, whoever spoke it
  if (state.ui.message.age === 0 && state.ui.message.text) status.textContent = state.ui.message.text;
  state.ui.message.age += dt;
  tickIdle(state, dt);
  if (state.ui.view) tickOverlay(state, dt);
  if (state.flags.won && !victoryAnnounced && state.anim.door.value > 0.45) {
    victoryAnnounced = true;
    state.anim.victory.target = 1;
    audio.play('win');
    status.textContent = 'Commission complete. Press Enter, or click Begin again.';
  }
}

function render(seconds) {
  ctx.drawImage(roomLayer, 0, 0);
  drawProps(ctx, state, seconds);
  drawLight(ctx, state, seconds);
  drawDoor(ctx, state);
  drawDoorFlood(ctx, state);
  drawHover(ctx, state, roomLayer);
  drawUnlockGlow(ctx, state);
  drawGrade(ctx, state);
  drawBar(ctx, state);
  drawIdleHintArrow(ctx, state, seconds);
  drawMessage(ctx, state);
  if (state.ui.view) drawOverlay(ctx, state, seconds, api);
  drawVictoryCard(ctx, state);
  drawCarriedItem(ctx, state);
}

function toLogical(e) {
  const r = canvas.getBoundingClientRect();
  return { x: ((e.clientX - r.left) / r.width) * VIEWPORT.width, y: ((e.clientY - r.top) / r.height) * VIEWPORT.height };
}

function runGame() {
  greet();
  let last = performance.now();
  let seconds = 0;
  function frame(now) {
    const dt = Math.min(MAX_FRAME, (now - last) / 1000);
    last = now;
    seconds += dt;
    update(dt);
    render(seconds);
    requestAnimationFrame(frame);
  }
  canvas.addEventListener('pointermove', (e) => {
    const p = toLogical(e);
    canvas.style.cursor = updateHover(state, p.x, p.y);
  });
  canvas.addEventListener('pointerleave', () => {
    state.ui.pointer.x = -100;
    state.ui.pointer.y = -100;
    state.ui.hover = null;
    canvas.style.cursor = 'default';
  });
  canvas.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    audio.unlock();
    const p = toLogical(e);
    canvas.style.cursor = updateHover(state, p.x, p.y);
    handleClick(p.x, p.y);
  });
  window.addEventListener('keydown', (e) => {
    if (e.repeat) return;
    if (e.key === ' ' || e.key === 'Backspace' || e.key.startsWith('Arrow')) e.preventDefault();
    audio.unlock();
    handleKey(e.key);
  });
  requestAnimationFrame(frame);
}

// ---- the screenshot scenes --------------------------------------------------------------------------

/** The room as it stands before anything is touched. */
function stageStart() {
  say(state, 'Click what catches your eye. What you find goes into the satchel along the bottom.');
}

/** The drawer's brass dial lock open, one dial mid-turn: the puzzle the logbook's tallies answer. */
function stageDial() {
  setFlag(state, 'hasMagnifier');
  setFlag(state, 'chartSeen');
  setFlag(state, 'chartRead');
  setFlag(state, 'dialMarksSeen');
  state.journalUnread = 0;
  state.clock.startedAt = performance.now() - 186000;
  state.clock.clicks = 14;
  openPanel(state, dialView, api);
  say(state, 'Three brass dials under star tallies. The logbook keeps the count of stars.');
}

/** Halfway: the lens read, the drawer open, the crank found, the painting aside and its cover sprung, three digits typed. */
function stagePlay() {
  for (const name of ['hasMagnifier', 'chartSeen', 'chartRead', 'dialMarksSeen', 'dialSolved', 'drawerOpen', 'hasCrank', 'paintingMoved', 'safeSeen', 'crankUsed', 'safePanelOpen', 'booksRead']) {
    setFlag(state, name);
  }
  addItem(state, ITEM_MAGNIFIER);
  addItem(state, ITEM_CRANK);
  for (const id of ['lens', 'chartCircles', 'chartRead', 'dialMarks', 'crank', 'spines', 'safeFound']) recordClue(state, id);
  state.locks.dials = DIAL_SOLUTION.slice();
  state.anim.dialAngle.target = DIAL_SOLUTION.map((k) => -k * 120);
  state.locks.keypad = KEYPAD_CODE.slice(0, 3);
  state.anim.drawer.target = 1;
  state.anim.painting.target = 1;
  state.anim.safePanel.target = 1;
  state.anim.crank.target = 4;
  state.journalUnread = 0;
  state.clock.startedAt = performance.now() - 412000;
  state.clock.clicks = 37;
  openView(state, VIEW.SAFE);
  safeView.onOpen(state, api);
  say(state, 'Four digits, the keypad said. The numbered spines stand on the upper shelf.');
}

/** The end: the rings lined up, the door open on the moonlight, the card coming up. */
function stageSolved() {
  stagePlay();
  for (const name of ['safeOpen', 'hasStarKey', 'ringsSeen', 'ringsActivated', 'ringsSolved', 'doorOpen', 'won']) setFlag(state, name);
  addItem(state, ITEM_STAR_KEY);
  recordClue(state, 'rings');
  state.locks.keypad = KEYPAD_CODE;
  state.locks.rings = RING_SOLUTION.slice();
  state.anim.ringAngle.target = RING_SOLUTION.map((k) => -k * 60);
  state.anim.safeDoor.target = 1;
  state.anim.door.target = 1;
  state.anim.victory.target = 1;
  state.ui.view = null;
  state.ui.viewData = {};
  state.clock.solvedAt = performance.now();
  say(state, 'The door stands open on the moonlight.');
}

function runShot(name) {
  (SHOTS[name] || stageStart)();
  snapAnimations(state);
  state.ui.message.age = 0;
  render(0);
  requestAnimationFrame(() => {
    render(0);
    window.__shotReady = true;
  });
}

if (shot) runShot(shot);
else runGame();
