// scout2027beta.js — the 2027 SCOUT competition mission, BETA (browser version only). Started by ?mission=scout2027beta (see backend-local.js). Built like scout2026 (same clock, board, carry rules).
// BETA: the tasks, points and the 10 minute run are from the 2027 SCOUT manual. The props manual and the pool layout were not out yet, so the places and the shapes and sizes of the props
// are GUESSES (see layout.js and items.js). The paper task (hurricane latitude / longitude, 10 points) and the MATE Floats task (50 points) are not in the simulator.
// Tasks: 1.1 seagrass (collect 2, plant 4 seedlings) and crab traps (new in, old out); 1.2 primary node, pressure and tilt sensor, and its connector;
//        2.1 solar panel (damaged out, new in); 2.3 cargo payload into the docking bay; 2.4 new SGANT into its port.
import { RunClock } from "../common/clock.js";
import { ScoreBoard } from "../common/board.js";
import { noseTip } from "../common/carry.js";
import { Cable } from "../common/cable.js";
import { RUN_SECONDS, SPOTS, COLORS, COLOR_NAMES, atStairs, deckRect, deckSlot, startPose } from "./layout.js";
import { Connector, CrabTrap, Payload, Port, PrimaryNode, PtSensor, Seagrass, Seedling, Sgant, SolarPanel, Zone, standing } from "./items.js";

const N = (k) => COLOR_NAMES[k];
/** The 12 scored items (90 points: the manual's points for the physical tasks): [id, label, points, group]. */
export const SCORED = [
  ["grass1", "Seagrass 1 to the deck", 5, "1.1 Seagrass field"], ["grass2", "Seagrass 2 to the deck", 5, "1.1 Seagrass field"],
  ["plant1", "2 seedlings in the 1st black square", 5, "1.1 Seagrass field"], ["plant2", "2 seedlings in the 2nd black square", 5, "1.1 Seagrass field"],
  ["trap_new", `New crab trap in the ${N("trap")} square`, 5, "1.1 Seagrass field"], ["trap_old", "Old crab trap to the deck", 5, "1.1 Seagrass field"],
  ["node", `Primary node in the ${N("node")} square`, 10, "1.2 Deep Sea Relay"], ["ptsensor", `Pressure/tilt sensor in the ${N("ptSensor")} square`, 5, "1.2 Deep Sea Relay"],
  ["connector", "Sensor connector in the node's port", 5, "1.2 Deep Sea Relay"],
  ["panel_out", "Damaged solar panel to the deck", 10, "2.1 Solar panel"], ["panel_in", "New solar panel in the framework", 10, "2.1 Solar panel"],
  ["cargo", "Cargo payload in the docking bay", 10, "2.3 Cargo payload"], ["sgant", "New SGANT in its port", 10, "2.4 SGANT"],
].map(([id, label, points, group]) => ({ id, label, points, group }));

export class Mission {
  /** o: { id, title, hint, scored, seconds } (ranger2027beta makes its own Mission from this one). */
  constructor(rov, o = {}) {
    this.type = "mission"; this.id = o.id ?? "scout2027beta"; this.title = o.title ?? "Scout 2027 BETA";
    this.hint = o.hint ?? "Beta: the places and prop sizes are guesses. G at the stairs hands over what the ROV carries; I asks the crew for something.";
    this.clock = new RunClock(o.seconds ?? RUN_SECONDS);
    this.board = new ScoreBoard(o.scored ?? SCORED);
    this.resetters = [];                                       // functions that put a judge's own memory back on Reset
    this.items = [];                                           // the carryable props (also in rov.props, so the sim steps them)
    this.judges = [];                                          // functions (mission, rov) that set the board each step
    this.locked = false; this.done = false; this.overtime_said = false;
    this.msg = { n: 0, text: "" };
    this.rov = rov;
  }
  reset() {
    this.rov.mission_carry = null;
    this.clock.reset(); this.board.reset();
    for (const f of this.resetters) f();
    this.locked = false; this.done = false; this.overtime_said = false;
    this.msg = { n: this.msg.n + 1, text: "" };
  }
  say(text) { this.msg = { n: this.msg.n + 1, text }; }

  step(rov, dt) {
    if (this.clock.state === "ready" && (Object.values(rov.cmd).some((v) => v !== 0) || rov.claw_target !== rov.claw)) this.clock.start();
    this.clock.step(dt);
    if (!this.overtime_said && this.clock.over) { this.overtime_said = true; this.say(`Time! The clock keeps counting, below zero. Score ${this.board.total} of ${this.board.max}`); }
    for (const j of this.judges) j(this, rov, dt);
    this._busyHint(rov, dt);
    if (!this.done && this.board.total === this.board.max) { this.done = true; this.say(`All tasks done! ${this.board.total} points, clock at ${this.clock.text()}`); }
  }

  /** The nose is right in something's catch point while it is already carrying another thing: tell the student how to let go. */
  _busyHint(rov, dt) {
    const carried = rov.mission_carry;
    if (!carried || rov.tool !== "nose") { this.busy_t = 0; return; }
    const tip = noseTip(rov);
    const near = this.items.some((i) => i !== carried && (i.mode === "floor" || i.mode === "sink") && i.catches.some((c) => c.kind !== "claw" && Math.hypot(tip[0] - i.x, tip[1] - i.y, tip[2] + i.depth - c.up) < c.r));
    this.busy_t = near ? (this.busy_t ?? 0) + dt : 0;
    if (this.busy_t > 0.6 && (this.busy_say ?? -99) < this.clock.elapsed - 6) { this.busy_say = this.clock.elapsed; this.say(`The nose is busy with ${carried.label ?? carried.id}: press G to let go of it`); }
  }

  /** Set a scored item (true = earned, false = lost again) with the clock's time; announces what changed. */
  score(id, earned) {
    const was = this.board.total;
    if (this.board.set(id, earned, this.clock.elapsed)) {
      const it = this.board.byId.get(id), d = this.board.total - was;
      this.say(`${d > 0 ? "+" : ""}${d}  ${it.label}`);
    }
  }

  // ---- the crew on the deck (keys G and Tab on the page)
  /** G: the crew takes what the ROV carries and sets it on the deck (at the stairs); anywhere else it is just let go. Returns a message. */
  deliver(rov) {
    if (this.locked) return "";
    const item = rov.mission_carry;
    if (!item) { this.say("Nothing on the ROV to hand over"); return this.msg.text; }
    if (!atStairs(rov)) {
      item.release(rov);
      this.say(`Let go of ${item.label ?? item.id} (at the stairs, G hands it to the crew)`);
      return this.msg.text;
    }
    const used = new Set(this.items.filter((i) => i.mode === "deck" && i.slot).map((i) => i.slot.join()));
    let k = 0, slot;
    while ((slot = deckSlot(k)) && used.has(slot.join())) k++;
    item.toDeck(rov, slot);
    this.say(`On the deck: ${item.label ?? item.id}`);
    if (item.scoreId) this.score(item.scoreId, true);                     // (it stays scored when the crew hands it back later)
    return this.msg.text;
  }
  /** The inventory: what is on the deck. */
  inventory() { return this.items.filter((i) => i.mode === "deck").map((i) => ({ id: i.id, kind: i.kind, label: i.label ?? i.id })); }
  /** The crew gives the ROV an item from the deck (it hangs on the nose, or goes in the open claw). */
  give(rov, id) {
    if (this.locked) return false;
    if (!atStairs(rov)) { this.say("The ROV has to be at the stairs"); return false; }
    const item = this.items.find((i) => i.id === id && i.mode === "deck");
    if (!item) return false;
    if (!item.giveTo(rov)) { this.say(rov.mission_carry ? "The ROV is already carrying something" : "The tool cannot take that (open the claw first)"); return false; }
    return true;
  }

  state(rov) {
    return {
      type: this.type, id: this.id, title: this.title, hint: this.hint,
      locked: this.locked, clock: this.clock.data(), board: this.board.data(), inventory: this.inventory(),
      carrying: this.rov.mission_carry ? this.rov.mission_carry.id : null, atStairs: atStairs(this.rov), msg: this.msg, deck: deckRect(),
    };
  }
}

/** Put the mission into the pool: its props and the ROV's start. Returns the Mission. */
export function addTo(rov) {
  const m = new Mission(rov);
  rov.start_pose = startPose();
  rov.props.push(m);
  rov.mission = m;
  m.addItem = (item) => {
    m.items.push(item); rov.props.push(item);
    if (!item.home_pose) { item.start_slot = deckSlot(m.items.filter((i) => !i.home_pose).length - 1); item.reset(); }       // deck-start props begin in the crew's inventory
    return item;
  };
  const zone = (id, k, half, kind) => { const z = new Zone(id, SPOTS[k], COLORS[k], half, kind); rov.props.push(z); return z; };
  // task 1.1: the seagrass bed (a 30 cm green square) with two seagrasses; four seedlings on the deck for the two black squares (two in each)
  zone("bed", "bed", 0.15, "paint");
  m.addItem(new Seagrass("grass1", "Seagrass 1", "grass1", [SPOTS.bed[0] - 0.05, SPOTS.bed[1] - 0.05], 0.3));
  m.addItem(new Seagrass("grass2", "Seagrass 2", "grass2", [SPOTS.bed[0] + 0.06, SPOTS.bed[1] + 0.05], -0.4));
  const plots = [zone("plot1", "plot1", 0.15, "paint"), zone("plot2", "plot2", 0.15, "paint")];
  const seeds = [1, 2, 3, 4].map((k) => m.addItem(new Seedling("seed" + k, "Seagrass seedling " + k)));
  m.judges.push((mm) => plots.forEach((z, k) => mm.score(`plant${k + 1}`, seeds.filter((s) => standing(s, z, 0.04)).length >= 2)));
  // task 1.1: the crab traps: the old one starts in the yellow square (to the deck), the new one goes in the square once it is free
  const trapZone = zone("trap", "trap", 0.20);
  const newTrap = m.addItem(new CrabTrap("trap_new", "New crab trap", null));
  m.addItem(new CrabTrap("trap_old", "Old crab trap", "trap_old", SPOTS.trap, 0.5));
  m.judges.push((mm) => mm.score("trap_new", standing(newTrap, trapZone, 0.12) && mm.board.get("trap_old")));
  // task 1.2: the primary node (orange square) with its 2" port, the pressure and tilt sensor (red square) and its connector on a 2 m rope
  const nodeZone = zone("node", "node", 0.20), ptZone = zone("ptSensor", "ptSensor", 0.20);
  const node = m.addItem(new PrimaryNode("node", "Primary node", null)), pt = m.addItem(new PtSensor("ptsensor", "Pressure/tilt sensor", null));
  const conn = m.addItem(new Connector("connector", "Sensor connector"));
  const nodePort = new Port("nodeport", "nodeport", null, { radius: 0.035, reach: 0.40, seat: 0.30, height: 0.30, owner: node });
  const rope = new Cable("pt_cable", () => [pt.x, pt.y, -pt.depth + 0.18], () => (conn.mode === "deck" ? null : [conn.x, conn.y, -conn.depth + 0.15]), 2.0);
  rov.props.push(nodePort, rope);
  m.judges.push((mm, r) => {
    mm.score("node", standing(node, nodeZone, 0.15));
    mm.score("ptsensor", standing(pt, ptZone, 0.10));
    nodePort.step(r, 0, conn);
    mm.score("connector", conn.mode === "stuck" && conn.stuck_to === "nodeport");
  });
  // task 2.1: the solar panel framework: the damaged panel starts in it; the new one goes in once the old one is out
  const frame = zone("panel", "panel", 0.20, "rails");
  m.addItem(new SolarPanel("panel_old", "Damaged solar panel", "panel_out", SPOTS.panel, 0));
  const newPanel = m.addItem(new SolarPanel("panel_new", "New solar panel", null));
  m.judges.push((mm) => mm.score("panel_in", standing(newPanel, frame, 0.12) && mm.board.get("panel_out")));
  // task 2.3: the cargo payload (from the deck) into the docking bay
  const cargo = m.addItem(new Payload("cargo", "Cargo payload", null));
  const dock = new Port("dock", "dock", SPOTS.dock, { radius: 0.045, reach: 0.12, seat: 0.03, height: 0.25 });
  // task 2.4: the new SGANT into its port on the space station
  const sgant = m.addItem(new Sgant("sgant", "New SGANT antenna", null));
  const mast = new Port("mast", "mast", SPOTS.mast, { radius: 0.05, reach: 0.15, seat: 0.05, height: 0.20 });
  rov.props.push(dock, mast);
  m.judges.push((mm, r) => {
    dock.step(r, 0, cargo); mm.score("cargo", cargo.mode === "stuck" && cargo.stuck_to === "dock");
    mast.step(r, 0, sgant); mm.score("sgant", sgant.mode === "stuck" && sgant.stuck_to === "mast");
  });
  rov.reset();
  return m;
}
