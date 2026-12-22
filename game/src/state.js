// state.js — the one game state. Every progress flag, every lock's setting, the satchel, the logbook,
// the open panel and the animation values live here; the renderers and the puzzles read it and change
// it through the small helpers below, and nothing else keeps progress, so resetting is one call.

export const ITEM_MAGNIFIER = 'magnifier';
export const ITEM_CRANK = 'crank';
export const ITEM_STAR_KEY = 'starKey';

/** The three symbols of the drawer's brass dials, in wheel order (a click turns a dial one step on). */
export const DIAL_SYMBOLS = ['lighthouse', 'anchor', 'compass'];
/** The six constellations engraved on the door's rings, in ring order. */
export const RING_CONSTELLATIONS = ['lyra', 'triangulum', 'chariots', 'plough', 'cross', 'crown'];

export const DIAL_SOLUTION = [0, 2, 1]; // lighthouse · compass · anchor, under the ★★★ · ★★ · ★★★★★ marks
export const RING_SOLUTION = [0, 1, 2]; // outer ring Lyra, middle Triangle, inner Chariots
export const KEYPAD_CODE = '4261'; // the numbered spines, left to right: IV · II · VI · I

/** Views a modal panel can show; each has a module that draws and handles it. */
export const VIEW = {
  CHART: 'chart',
  BOOKS: 'books',
  PAINTING: 'painting',
  DIAL: 'dial',
  SAFE: 'safe',
  RINGS: 'rings',
  JOURNAL: 'journal',
};

function initialAnimations() {
  const three = (value) => ({ value: [value, value, value], target: [value, value, value] });
  // A wheel's drawn angle follows the symbol it shows: symbol k sits at the pointer when the wheel
  // has turned -k steps, so the first angles mirror the locks' first settings.
  const DIAL_STEPS = [1, 2, 0].map((k) => -k * 120);
  const RING_STEPS = [3, 5, 2].map((k) => -k * 60);
  return {
    drawer: { value: 0, target: 0 }, // 0 shut .. 1 pulled out
    painting: { value: 0, target: 0 }, // 0 hanging .. 1 swung aside
    safePanel: { value: 0, target: 0 }, // 0 shut .. 1 keypad cover open
    safeDoor: { value: 0, target: 0 }, // 0 shut .. 1 swung open
    door: { value: 0, target: 0 }, // 0 shut .. 1 open on the night
    crank: { value: 0, target: 0 }, // turns of the crank, in whole revolutions
    dialAngle: { value: DIAL_STEPS, target: DIAL_STEPS.slice() }, // each dial's drawn angle in degrees
    ringAngle: { value: RING_STEPS, target: RING_STEPS.slice() }, // each ring's drawn angle in degrees
    shake: { value: 0, target: 0 }, // a lock rattling on a wrong try
    shakeAt: null, // which thing rattles: 'drawer' | 'safe' | 'door'
    glowAt: { x: 640, y: 360 }, // where the last lock came undone
    glow: { value: 0, target: 0 }, // the warm flash of a lock coming undone
    victory: { value: 0, target: 0 }, // the title card fading in
    panelIn: { value: 0, target: 0 }, // the open panel settling into place
  };
}

export function createState() {
  return {
    flags: {
      hasMagnifier: false,
      chartSeen: false,
      chartRead: false, // read through the lens: the symbols and star counts are known
      dialMarksSeen: false,
      dialSolved: false,
      drawerOpen: false,
      hasCrank: false,
      crankUsed: false,
      paintingMoved: false,
      safeSeen: false,
      safePanelOpen: false,
      safeOpen: false,
      hasStarKey: false,
      booksRead: false,
      ringsSeen: false,
      ringsActivated: false,
      ringsSolved: false,
      doorOpen: false,
      won: false,
    },
    locks: {
      dials: [1, 2, 0], // the symbol each dial shows at its pointer
      rings: [3, 5, 2], // the constellation each ring shows at its pointer
      keypad: '', // the digits typed so far
      keypadFaults: 0,
    },
    satchel: [], // item ids in the order they were found, shown left to right
    selected: null, // the item id held ready to use, or null
    journal: [], // clue ids in the order they were found
    journalUnread: 0,
    ui: {
      view: null, // the open panel's VIEW name, or null
      viewData: {}, // the open panel's own working data (lens position, typed digits...)
      hover: null, // the hotspot id under the cursor
      pointer: { x: -100, y: -100 },
      message: { text: '', age: Infinity },
      idleSeconds: 0,
      hintUp: false, // the idle hint arrow on the logbook's corner
    },
    anim: initialAnimations(),
    clock: { startedAt: null, solvedAt: null, clicks: 0 },
  };
}

export function resetState(state) {
  const fresh = createState();
  for (const key of Object.keys(fresh)) state[key] = fresh[key];
  return state;
}

export function setFlag(state, name, value = true) {
  state.flags[name] = value;
}

export function flag(state, name) {
  return state.flags[name] === true;
}

export function hasItem(state, itemId) {
  return state.satchel.includes(itemId);
}

export function addItem(state, itemId) {
  if (!hasItem(state, itemId)) state.satchel.push(itemId);
}

export function removeItem(state, itemId) {
  state.satchel = state.satchel.filter((id) => id !== itemId);
  if (state.selected === itemId) state.selected = null;
}

/** Select an item to use, or put it away when it is already in hand. */
export function toggleSelected(state, itemId) {
  state.selected = state.selected === itemId ? null : itemId;
  noteInteraction(state);
}

export function openView(state, view, data = {}) {
  state.ui.view = view;
  state.ui.viewData = data;
  state.anim.panelIn.value = 0;
  state.anim.panelIn.target = 1;
  noteInteraction(state);
}

export function closeView(state) {
  state.ui.view = null;
  state.ui.viewData = {};
  noteInteraction(state);
}

export function say(state, text) {
  state.ui.message = { text, age: 0 };
}

/** Every click, key and panel change passes through here: the clock starts and the idle hint resets. */
export function noteInteraction(state) {
  state.clock.clicks += 1;
  state.ui.idleSeconds = 0;
  state.ui.hintUp = false;
  if (state.clock.startedAt === null) state.clock.startedAt = performance.now();
}

export function setAnimationTarget(state, name, target, index = null) {
  const anim = state.anim[name];
  if (index === null) anim.target = target;
  else anim.target[index] = target;
}

export function snapAnimations(state) {
  for (const anim of Object.values(state.anim)) {
    if (anim === null) continue; // shakeAt is a plain string flag, not an animated value
    if (Array.isArray(anim.value)) anim.value = anim.target.slice();
    else anim.value = anim.target;
  }
}

/**
 * Move every animation value toward its target. Angles and slides ease out exponentially (frame-rate
 * independent), shakes and glows decay to zero; nothing here touches the puzzle logic.
 */
export function advanceAnimations(state, dt) {
  const ease = (value, target, rate) => value + (target - value) * (1 - Math.exp(-dt * rate));
  const anim = state.anim;
  anim.drawer.value = ease(anim.drawer.value, anim.drawer.target, 7);
  anim.painting.value = ease(anim.painting.value, anim.painting.target, 5);
  anim.safePanel.value = ease(anim.safePanel.value, anim.safePanel.target, 9);
  anim.safeDoor.value = ease(anim.safeDoor.value, anim.safeDoor.target, 3.5);
  anim.door.value = ease(anim.door.value, anim.door.target, 2.2);
  anim.crank.value = ease(anim.crank.value, anim.crank.target, 5);
  anim.panelIn.value = ease(anim.panelIn.value, anim.panelIn.target, 14);
  anim.victory.value = ease(anim.victory.value, anim.victory.target, 2.5);
  for (let i = 0; i < 3; i += 1) {
    anim.dialAngle.value[i] = ease(anim.dialAngle.value[i], anim.dialAngle.target[i], 12);
    anim.ringAngle.value[i] = ease(anim.ringAngle.value[i], anim.ringAngle.target[i], 8);
  }
  anim.shake.value = Math.max(0, anim.shake.value - dt * 2.4);
  anim.glow.value = Math.max(0, anim.glow.value - dt * 1.1);
}

/** Whether every eased value has settled, as the screenshot staging needs. */
export function animationsSettled(state) {
  const anim = state.anim;
  const near = (a, b) => Math.abs(a - b) < 0.002;
  let ok = near(anim.drawer.value, anim.drawer.target) && near(anim.painting.value, anim.painting.target);
  ok = ok && near(anim.safePanel.value, anim.safePanel.target) && near(anim.safeDoor.value, anim.safeDoor.target);
  ok = ok && near(anim.door.value, anim.door.target) && near(anim.victory.value, anim.victory.target);
  for (let i = 0; i < 3; i += 1) {
    ok = ok && near(anim.dialAngle.value[i], anim.dialAngle.target[i]) && near(anim.ringAngle.value[i], anim.ringAngle.target[i]);
  }
  return ok;
}
