// layout.js — where things are in the 2027 RANGER BETA mission. The frame (wall-relative u / v), the stairs and the deck are the 2027 SCOUT beta's (scout2027beta/layout.js).
// BETA: the tasks, points and the 15 minute run are from the 2027 RANGER manual; the manual gives the squares' sizes and colours but not where anything goes: the places are GUESSES.
import { ASSIST, at, atStairs, deckRect, deckSlot, startPose, stairsRect } from "../scout2027beta/layout.js";
export { ASSIST, at, atStairs, deckRect, deckSlot, startPose, stairsRect };

export const RUN_SECONDS = 900;                              // the manual: a 15 minute performance period
export const POOL = { poollength: 2, poolwidth: 2, pooldepth: 4 };   // RANGER is done in a 12 ft (3.7 m) pool: the nearest pool here is 4 m deep; 12 m long so the 8 m transect fits

/** Wall-relative spots (u out from the wall, v to the left) of the stations. The manual gives sizes and colours but no layout: this is a floor plan made for the simulator.
 *  Task 1 (Zone Defense) is on the right-hand side (v < 0) as you look out from the wall, Task 2 (Zero-G Training Camp) on the left (v > 0); a clear lane runs down the middle. */
export const SPOTS = {
  bed: [2.0, -2.2],           // 30 x 30 cm green square, the healthy seagrass
  sheet: [3.5, -2.2],         // the laminated 10 x 10 sheet: this year's seagrass (compare it with last year's, on the deck)
  turb: [5.0, -2.2],          // the turbidity sample: a 2" pipe with a cover
  trap: [6.5, -2.2],          // 40 x 40 cm yellow square: the old crab trap starts in it
  transect: [1.5, -0.9],      // the 8 m transect rope starts here and runs out from the wall (u 1.5 .. 9.5)
  plot1: [4.0, -0.9],         // the two 30 x 30 cm black squares, attached to the transect rope
  plot2: [7.0, -0.9],
  node: [9.8, -1.9],          // 35 x 35 cm orange square: the primary node
  ptSensor: [10.1, -0.95],    // 50 x 50 cm red square (within 1 m of the orange one)
  gen: [11.0, -2.2],          // the generator (within 1 m of the node's square)
  platform: [11.0, -0.8],     // the platform the pressure and tilt sensor starts on
  breaker: [1.6, 2.4],        // the solar array's breaker handle
  panel: [3.0, 1.9],          // the solar panel framework: the damaged panel starts in it
  socket: [4.2, 2.4],         // the main power socket (the plug starts in it)
  blue: [6.5, 1.5],           // the 1 x 1 m blue square for the orbital fumble
  dock: [8.2, 1.7],           // the cargo docking bay
  mast: [9.4, 2.2],           // the SGANT port
  link: [9.4, 1.5],           // the SGANT's power and communications port (1 1/4" pipe)
};
export const COLORS = { bed: 0x2f9e44, plot1: 0x111111, plot2: 0x111111, trap: 0xf2e600, node: 0xff8a1a, ptSensor: 0xe03030, panel: 0x9fb0c4, blue: 0x2f6fe0 };
/** The ground each station takes, as rectangles in the wall frame (centre u, v and half sizes along u and v): the layout test checks nothing touches, and the plaques keep clear of them. */
const F = (id, k, hu, hv = hu) => ({ id, u: SPOTS[k][0], v: SPOTS[k][1], hu, hv });
export const FOOTPRINTS = [F("bed", "bed", 0.15), F("sheet", "sheet", 0.22), F("turb", "turb", 0.10), F("trap", "trap", 0.20), { id: "transect", u: 5.5, v: -0.9, hu: 4.1, hv: 0.15 },
  F("plot1", "plot1", 0.15), F("plot2", "plot2", 0.15), F("node", "node", 0.175), F("ptSensor", "ptSensor", 0.25), F("gen", "gen", 0.20, 0.15), F("platform", "platform", 0.30),
  F("breaker", "breaker", 0.12), F("panel", "panel", 0.20), F("socket", "socket", 0.10), F("blue", "blue", 0.5), F("dock", "dock", 0.20), F("mast", "mast", 0.15, 0.12), F("link", "link", 0.08)];
export const ATTACHED = [["transect", "plot1"], ["transect", "plot2"]];        // these two are meant to touch
/** The edge-to-edge distances the manual limits: [a, b, most] (red within 1 m of orange; the generator within 1 m of the node). */
export const MAX_GAPS = [["node", "ptSensor", 1.0], ["node", "gen", 1.0]];
