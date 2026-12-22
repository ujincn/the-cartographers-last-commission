// layout.js — the room's geometry in one table: where every wall, window, piece of furniture, lock and
// light sits in the 1280×720 frame, the satchel and logbook along the bottom, and the hotspots a
// click can reach. Renderers draw from these numbers and the hit-testing reads the same ones, so a
// shape and the place you click to get it can never drift apart.

export const VIEWPORT = { width: 1280, height: 720 };

/** The strip along the bottom that holds the satchel and the logbook; the room continues behind it. */
export const BAR = { y: 640, height: 80 };
export const SATCHEL = { x: 22, y: 648, slot: 68, gap: 8, count: 6 };
export const LOGBOOK_BUTTON = { x: 1092, y: 648, w: 166, h: 64 };
/** Where the room's spoken line appears, in the bar between the satchel and the logbook. */
export const MESSAGE_LINE = { x: 500, y: 670, w: 572 };
export const TITLE = { x: 26, y: 40 };

export const ROOM = {
  floorLine: 474,
  // The shed roof slopes down to the left: everything above this line is ceiling.
  ceiling: [
    { x: 0, y: 190 },
    { x: 1280, y: 40 },
  ],
  beamDepth: 16,
  post: { x: 30, w: 22 },
  skylight: { cx: 325, cy: 80, w: 190, h: 104, tilt: -0.117 },
  moonbeam: {
    // The shaft from the skylight's lower edge to the pool it lays on the floor.
    top: [
      { x: 238, y: 128 },
      { x: 416, y: 106 },
    ],
    bottom: [
      { x: 384, y: 640 },
      { x: 618, y: 622 },
    ],
    pool: { cx: 500, cy: 630, rx: 150, ry: 26 },
  },
  bookshelf: { x: 62, y: 236, w: 252, boards: [336, 456], bookHeight: 76 },
  magnifierHook: { x: 430, y: 246 },
  magnifier: { cx: 430, cy: 288, r: 20 },
  chartRod: { x: 506, y: 166, w: 368, h: 8 },
  chart: { x: 520, y: 176, w: 340, h: 206 },
  lamp: { baseX: 508, baseY: 432, shadeX: 504, shadeY: 322, shadeW: 74 },
  desk: { x: 470, y: 416, w: 420, topBottom: 452, bottom: 566, legs: [478, 864] },
  drawers: [
    { x: 498, y: 460, w: 108, h: 72 },
    { x: 624, y: 460, w: 108, h: 72 },
    { x: 750, y: 460, w: 108, h: 72 },
  ],
  deskChart: { x: 598, y: 400, w: 256, h: 42 },
  inkwell: { x: 856, y: 396, w: 22, h: 34 },
  setSquare: { x: 690, y: 408, w: 74, h: 32 },
  rolledCharts: { x: 884, y: 466, w: 56, h: 100 },
  painting: { x: 896, y: 164, w: 136, h: 182, tilt: -0.055 },
  safe: { x: 928, y: 178, w: 100, h: 152 },
  doorCasing: { x: 1050, y: 92, w: 214, h: 468 },
  door: { x: 1062, y: 104, w: 190, h: 444 },
  threshold: { x: 1050, y: 548, w: 214, h: 12 },
  ringLock: { cx: 1157, cy: 318, r: 58 },
  doorHandle: { cx: 1222, cy: 432, r: 13 },
  rug: {
    back: { x: 452, y: 500, w: 456 },
    front: { x: 396, y: 632, w: 568 },
  },
};

/** The dial lock on the middle drawer: the brass plate and its three dials (room scale). */
export const DRAWER_LOCK = { cx: 678, cy: 504, w: 84, h: 34, dialR: 10, dialGap: 24 };

/**
 * The room's clickable places, most general first: the hit-test takes the LAST one that contains the
 * point, so a small thing lying on a big one (the lock on the door) wins over the big one.
 * `when` says when it can be clicked at all; `name` is the label shown on hover; `story` is the line
 * the room answers with when a hotspot has no lock or item to handle the click.
 */
export const HOTSPOTS = [
  { id: 'rug', kind: 'rug', area: rugPolygon(), name: 'A worn rug', when: () => true,
    story: 'The rug is worn thin where the captain stood to study his chart. Its knots trace stars.' },
  { id: 'skylight', kind: 'skylight', area: rect(228, 22, 196, 116), name: 'The skylight', when: () => true,
    story: 'Moonlight through the skylight. The glass is too grimy to see the sea beyond.' },
  { id: 'lamp', kind: 'lamp', area: rect(468, 296, 72, 140), name: "A banker's lamp", when: () => true,
    story: 'The green shade still smells of hot brass. Someone left in a hurry.' },
  { id: 'desk', kind: 'desk', area: rect(470, 400, 420, 166), name: "The cartographer's desk", when: () => true,
    story: 'Ink, whalebone rulers and a chart half finished. Three drawers sit under the top.' },
  { id: 'deskChart', kind: 'deskChart', area: rect(594, 394, 266, 50), name: 'The unfinished chart', when: () => true,
    story: 'A coast he never named. The rhumb lines all run toward the lighthouse on the wall.' },
  { id: 'inkwell', kind: 'inkwell', area: rect(852, 390, 36, 46), name: 'Inkwell and quill', when: () => true,
    story: 'India ink, gone thick. The quill is snapped at the nib.' },
  { id: 'door', kind: 'door', area: rect(1062, 104, 190, 444), name: 'The oak door', when: (s) => !s.flags.doorOpen,
    story: 'Oak, iron-bound. It does not give. Three rings are set into the wood at shoulder height.' },
  { id: 'books', kind: 'books', area: rect(54, 228, 268, 248), name: 'The bookshelf', when: () => true,
    story: 'Eight books. Four carry numerals on their spines.' },
  { id: 'chart', kind: 'chart', area: rect(510, 160, 360, 236), name: 'The star chart', when: () => true },
  { id: 'magnifier', kind: 'magnifier', area: rect(398, 252, 64, 96), name: 'A brass magnifying glass',
    when: (s) => !s.flags.hasMagnifier },
  { id: 'drawer', kind: 'drawer', area: rect(618, 452, 120, 164), name: 'The middle drawer',
    when: (s) => !s.flags.doorOpen },
  { id: 'painting', kind: 'painting', area: rect(890, 154, 150, 200), name: 'The Light in the Storm',
    when: (s) => !s.flags.paintingMoved },
  { id: 'safe', kind: 'safe', area: rect(922, 172, 112, 164), name: 'A wall safe', when: (s) => s.flags.paintingMoved },
  { id: 'ringLock', kind: 'ringLock', area: rect(1095, 256, 124, 124), name: 'The three-ring star lock',
    when: (s) => !s.flags.doorOpen },
];

function rect(x, y, w, h) {
  return { type: 'rect', x, y, w, h };
}

function rugPolygon() {
  const { back, front } = ROOM.rug;
  return {
    type: 'polygon',
    points: [
      { x: back.x, y: back.y },
      { x: back.x + back.w, y: back.y },
      { x: front.x + front.w, y: front.y },
      { x: front.x, y: front.y },
    ],
  };
}

export function pointInArea(area, x, y) {
  if (area.type === 'rect') return x >= area.x && x <= area.x + area.w && y >= area.y && y <= area.y + area.h;
  return pointInPolygon(area.points, x, y);
}

function pointInPolygon(points, x, y) {
  let inside = false;
  for (let i = 0, j = points.length - 1; i < points.length; j = i, i += 1) {
    const a = points[i];
    const b = points[j];
    const crosses = a.y > y !== b.y > y && x < ((b.x - a.x) * (y - a.y)) / (b.y - a.y) + a.x;
    if (crosses) inside = !inside;
  }
  return inside;
}

/** A rectangle that encloses an area, for outlines and brightening. */
export function areaBounds(area) {
  if (area.type === 'rect') return { x: area.x, y: area.y, w: area.w, h: area.h };
  let x0 = Infinity;
  let y0 = Infinity;
  let x1 = -Infinity;
  let y1 = -Infinity;
  for (const p of area.points) {
    x0 = Math.min(x0, p.x);
    y0 = Math.min(y0, p.y);
    x1 = Math.max(x1, p.x);
    y1 = Math.max(y1, p.y);
  }
  return { x: x0, y: y0, w: x1 - x0, h: y1 - y0 };
}
