// layout.js — where things are in the 2027 SCOUT BETA mission. Positions are WALL-RELATIVE: `u` metres out from the pool wall at the shallow end's side (the wall the stairs are in),
// `v` metres to the left of the pool's middle line when looking out from the wall (sim y = middle + v).
// BETA: from the 2027 SCOUT manual (tasks, points, the 10 minute run, the colours and sizes of the marked squares). The props manual and the pool layout were not out yet:
// the places below and the shapes and sizes of the props are GUESSES to be replaced when they are.
import { POOL_WATER } from "../../sim/physics.js";
import { stairsRect } from "../common/stairs.js";

export const ASSIST = 1.5;                                   // props are a little bigger and the targets a little more forgiving than in real life
export const RUN_SECONDS = 600;                              // the manual: a 10 minute performance period

function frame() {
  const main = POOL_WATER.reduce((a, b) => (b[4] > a[4] ? b : a));
  return { wallX: main[1], midY: (main[2] + main[3]) / 2 };
}
/** World [x, y] of a wall-relative spot. */
export function at(u, v) { const f = frame(); return [f.wallX - u, f.midY + v]; }

export { stairsRect };
/** Is the ROV at the stairs (over a step, or just in front of them), near the surface, where the crew can reach it? */
export function atStairs(rov) {
  const r = stairsRect();
  if (!r) return false;
  const m = 0.6;
  return rov.x >= r[0] - m && rov.x <= r[1] + 0.1 && rov.y >= r[2] - 0.2 && rov.y <= r[3] + 0.2 && rov.depth < 0.9;
}
/** Where the ROV starts: near the stairs' end of the wall, at the surface, facing out into the pool. */
export function startPose() { const [x, y] = at(1.2, 2.0); return { x, y, depth: 0.3, yaw: Math.PI }; }
/** The spots on the deck, beside the stairs, where things the crew has taken sit (index 0, 1, 2 ...). Returns [x, y] or null when the pool has no stairs. */
export function deckSlot(i) {
  const r = stairsRect();
  if (!r) return null;
  const cols = 4, col = i % cols, row = Math.floor(i / cols);
  return [r[0] + 0.3 + 0.45 * col, r[3] + 0.5 + 0.4 * row];
}
/** The crew's table: [x0, x1, y0, y1] around all the deck slots, or null. */
export function deckRect() {
  const a = deckSlot(0), b = deckSlot(19);
  if (!a || !b) return null;
  return [a[0] - 0.25, a[0] + 3 * 0.45 + 0.25, a[1] - 0.25, b[1] + 0.25];
}

/** Wall-relative spots (u out from the wall, v to the left) of the stations. The manual gives sizes and colours but no layout: this is a floor plan made for the simulator.
 *  Task 1 (Zone Defense) is on the right-hand side (v < 0) as you look out from the wall, Task 2 (Zero-G Training Camp) on the left (v > 0), so the two halves of the pool are the two tasks. */
export const SPOTS = {
  bed: [1.6, -2.2],           // the 30 x 30 cm green square with the two healthy seagrasses
  plot1: [1.6, -1.3],         // the two 30 x 30 cm black squares for the seedlings (two in each)
  plot2: [1.6, -0.4],
  trap: [3.2, -2.2],          // the 40 x 40 cm yellow square: the old crab trap starts in it, the new one goes in it
  node: [3.2, -0.7],          // the 40 x 40 cm orange square: the primary node
  ptSensor: [4.5, -0.7],      // the 40 x 40 cm red square (within 1 m of the orange one): the pressure and tilt sensor
  panel: [1.6, 2.0],          // the solar panel framework: the damaged panel starts in it, the new one goes in it
  dock: [3.2, 2.0],           // the cargo docking bay
  mast: [4.6, 2.0],           // the SGANT port on the space station
};
export const COLORS = { bed: 0x2f9e44, plot1: 0x111111, plot2: 0x111111, trap: 0xf2e600, node: 0xff8a1a, ptSensor: 0xe03030, panel: 0x9fb0c4 };
export const COLOR_NAMES = { trap: "yellow", node: "orange", ptSensor: "red" };
/** The ground each station takes, as rectangles in the wall frame (centre u, v and half sizes along u and v): the layout test checks nothing touches, and the plaques keep clear of them. */
const F = (id, k, hu, hv = hu) => ({ id, u: SPOTS[k][0], v: SPOTS[k][1], hu, hv });
export const FOOTPRINTS = [F("bed", "bed", 0.15), F("plot1", "plot1", 0.15), F("plot2", "plot2", 0.15), F("trap", "trap", 0.20), F("node", "node", 0.20), F("ptSensor", "ptSensor", 0.20),
  F("panel", "panel", 0.20, 0.20), F("dock", "dock", 0.15), F("mast", "mast", 0.15)];
/** The edge-to-edge distances the manual limits: [a, b, most] (the red square within 1 m of the orange one). */
export const MAX_GAPS = [["node", "ptSensor", 1.0]];
