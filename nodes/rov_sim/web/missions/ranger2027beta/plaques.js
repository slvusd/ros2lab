// plaques.js — the floor plaques of the 2027 RANGER beta: one beside each task (task number, what the task is, what to do, the real-world thing it stands for). Edit the words here;
// `near` is the station (a key of SPOTS) the plaque wants to be beside. placed() puts them on the floor tiles, clear of every prop (common/plaques.js).
import { POOL_WATER } from "../../sim/physics.js";
import { placePlaques } from "../common/plaques.js";
import { FOOTPRINTS, SPOTS, at } from "./layout.js";

export const PLAQUES = [
  { id: "p11a", near: "bed", task: "1.1", title: "Seagrass bed", points: "5", text: "Take the healthy seagrass to the deck.", real: "Real world: seagrass shelters young fish and stores carbon." },
  { id: "p11b", near: "plot1", task: "1.1", title: "Transect and seedlings", points: "10 + 10", text: "Fly low along the rope and show all ten numbers. Plant 2 seedlings in each black square.", real: "Real world: researchers survey a bed, then replant bare patches." },
  { id: "p11c", near: "sheet", task: "1.1", title: "Seagrass images", points: "5", text: "Compare this sheet with last year's picture on the deck. How many squares changed?", real: "Real world: scientists compare images to see if a bed is recovering." },
  { id: "p11d", near: "turb", task: "1.1", title: "Turbidity", points: "10", text: "Take off the cover, then judge how cloudy the water in the pipe is.", real: "Real world: cloudy water blocks light and hurts seagrass." },
  { id: "p11e", near: "trap", task: "1.1", title: "Crab trap", points: "5 + 5", text: "Old trap to the deck; new trap upright in the yellow square.", real: "Real world: invasive green crabs destroy seagrass. Traps remove them." },
  { id: "p13a", near: "node", task: "1.3", title: "Node and generator", points: "10 + 10", text: "Primary node in the orange square. Open the generator port, plug in the node's power connector.", real: "Real world: seafloor cables bring power from shore to instruments." },
  { id: "p13b", near: "ptSensor", task: "1.3", title: "Pressure and tilt sensor", points: "5 + 5 + 15", text: "Carry it from its platform to the red square, plug it in, then level it: turn the three tees until the bubble is in the circle.", real: "Real world: a level sensor measures the seafloor moving." },
  { id: "p21", near: "panel", task: "2.1", title: "Solar panel pit stop", points: "40", text: "In order: breaker off, unplug, remove the damaged panel, fit the new one, plug in, breaker on.", real: "Real world: astronauts repair solar arrays on the space station." },
  { id: "p22", near: "blue", task: "2.2", title: "Orbital fumble", points: "25", text: "Sit on the bottom in the blue square. The crew throws a tool in: catch it before it lands.", real: "Real world: a lost tool bag orbited Earth for months." },
  { id: "p24", near: "dock", task: "2.4", title: "Cargo docking", points: "10", text: "Put the cargo payload into the docking bay. The camera inside shows the approach.", real: "Real world: cargo capsules dock with the space station." },
  { id: "p25", near: "mast", task: "2.5", title: "SGANT antenna", points: "15", text: "Lower the antenna into its port, then plug its power and comms link into the small port.", real: "Real world: the Space-to-Ground ANTenna links the station to Earth." },
];

/** The plaques with their place on the floor: { ...plaque, x, y } (sim coordinates, snapped to the tiles, clear of the props and of each other). */
export function placed() {
  const main = POOL_WATER.reduce((a, b) => (b[4] > a[4] ? b : a)), m = 0.1;
  const feet = FOOTPRINTS.map((f) => { const [x, y] = at(f.u, f.v); return { x, y, hx: f.hu, hy: f.hv }; });
  return placePlaques(PLAQUES.map((p) => { const [x, y] = at(...SPOTS[p.near]); return { ...p, x, y }; }), feet, [main[0] + m, main[1] - m, main[2] + m, main[3] - m]);
}
