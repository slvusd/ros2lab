// plaques.js — the floor plaques of the 2027 SCOUT beta: one beside each task (task number, what the task is, what to do, the real-world thing it stands for). Edit the words here;
// `near` is the station (a key of SPOTS) the plaque wants to be beside. placed() puts them on the floor tiles, clear of every prop (common/plaques.js).
import { POOL_WATER } from "../../sim/physics.js";
import { placePlaques } from "../common/plaques.js";
import { FOOTPRINTS, SPOTS, at } from "./layout.js";

export const PLAQUES = [
  { id: "p11a", near: "plot1", task: "1.1", title: "Seagrass bed", points: "5 + 10", text: "Take the 2 healthy seagrasses to the deck. Plant 2 seedlings in each black square.", real: "Real world: seagrass beds shelter young fish and store carbon; teams replant them." },
  { id: "p11b", near: "trap", task: "1.1", title: "Crab trap", points: "5 + 5", text: "Old trap to the deck; new trap upright in the yellow square.", real: "Real world: invasive European green crabs destroy seagrass. Traps remove them." },
  { id: "p12", near: "node", task: "1.2", title: "Node and sensor", points: "10 + 5 + 5", text: "Primary node in the orange square; pressure and tilt sensor in the red one; plug in its connector.", real: "Real world: cabled arrays on the seafloor send power and data to shore." },
  { id: "p21", near: "panel", task: "2.1", title: "Solar panel", points: "10 + 10", text: "Damaged panel to the deck; new panel between the two pipes.", real: "Real world: astronauts repair torn solar arrays on the space station." },
  { id: "p23", near: "dock", task: "2.3", title: "Cargo docking", points: "10", text: "Put the cargo payload into the docking bay.", real: "Real world: cargo spacecraft dock with the station every few months." },
  { id: "p24", near: "mast", task: "2.4", title: "SGANT antenna", points: "10", text: "Lower the new antenna into its port.", real: "Real world: the Space-to-Ground ANTenna links the station to Earth." },
];

/** The plaques with their place on the floor: { ...plaque, x, y } (sim coordinates, snapped to the tiles, clear of the props and of each other). */
export function placed() {
  const main = POOL_WATER.reduce((a, b) => (b[4] > a[4] ? b : a)), m = 0.1;
  const feet = FOOTPRINTS.map((f) => { const [x, y] = at(f.u, f.v); return { x, y, hx: f.hu, hy: f.hv }; });
  return placePlaques(PLAQUES.map((p) => { const [x, y] = at(...SPOTS[p.near]); return { ...p, x, y }; }), feet, [main[0] + m, main[1] - m, main[2] + m, main[3] - m]);
}
