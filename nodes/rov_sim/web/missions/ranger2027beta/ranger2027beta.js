// ranger2027beta.js — the 2027 RANGER competition mission, BETA (browser version only). Started by ?mission=ranger2027beta (see backend-local.js). Built on the SCOUT beta mission
// (scout2027beta: the same Mission, clock, board, carry rules, crew keys).
// BETA: the tasks, points and the 15 minute run are from the 2027 RANGER manual; the places and the shapes and sizes of the props are GUESSES (no props manual or layout yet).
// In the simulator (175 points): 1.1 seagrass, the transect survey, seedlings, the turbidity cover, crab traps; 1.3 primary node, generator cover and power connector, pressure and tilt sensor and
// its connector; 2.1 the solar panel pit stop (breaker, plug, panels); 2.2 orbital fumble (the thrown tool); 2.4 cargo payload (manually); 2.5 SGANT and its link.
// NOT in the simulator: reading the turbidity and the seagrass images, the hurricane, the mid-water species, finding the damaged panel area, autonomous cargo, Technical Difficulties and the float.
// Simplifications: the power connector starts on the deck (really in the node's crate); the tool is thrown in once the ROV has been on the bottom in the blue square for a second.
// The breaker handle and the sensor's three leg tees are turned by the CLAW rolling its wrist (common/turnable.js).
import { floorAt } from "../../sim/physics.js";
import { Mission } from "../scout2027beta/scout2027beta.js";
import { Cable } from "../common/cable.js";
import { RUN_SECONDS, SPOTS, COLORS, POOL, at, startPose, deckSlot, deckRect } from "./layout.js";
import { Breaker, SensorLegs, Connector, CrabTrap, Fixture, GenCover, Link, Payload, Plug, Port, PowerConnector, PrimaryNode, RangerSensor, Seagrass, Seedling, Sgant, SolarPanel, Survey, Tool, TurbCover, Zone, standing } from "./items.js";

export { POOL };
/** The 27 scored items (175 points: the manual's points for the physical tasks): [id, label, points, group]. */
export const SCORED = [
  ["grass1", "Seagrass to the deck", 5, "1.1 Seagrass field"], ["survey4", "Transect: 4 or more numbers seen", 5, "1.1 Seagrass field"], ["survey10", "Transect: all 10 numbers seen", 5, "1.1 Seagrass field"],
  ["plant1", "2 seedlings in the 1st black square", 5, "1.1 Seagrass field"], ["plant2", "2 seedlings in the 2nd black square", 5, "1.1 Seagrass field"],
  ["turb_cover", "Turbidity sample's cover off", 5, "1.1 Seagrass field"], ["trap_new", "New crab trap in the yellow square", 5, "1.1 Seagrass field"], ["trap_old", "Old crab trap to the deck", 5, "1.1 Seagrass field"],
  ["node", "Primary node in the orange square", 10, "1.3 Deep Sea Relay"], ["gen_cover", "Generator port's cover off", 5, "1.3 Deep Sea Relay"], ["gen_power", "Power connector in the generator port", 5, "1.3 Deep Sea Relay"],
  ["ptsensor", "Pressure/tilt sensor in the red square", 5, "1.3 Deep Sea Relay"], ["connector", "Sensor connector in the node's port", 5, "1.3 Deep Sea Relay"],
  ["level", "Sensor levelled: bubble inside the circle (2\u00b0)", 15, "1.3 Deep Sea Relay"],
  ["breaker_off", "Breaker off", 5, "2.1 Solar panel"], ["unplug", "Main power plug out", 5, "2.1 Solar panel"], ["panel_out", "Damaged solar panel to the deck", 5, "2.1 Solar panel"],
  ["panel_in", "New solar panel in the framework", 15, "2.1 Solar panel"], ["plug_in", "Main power plug in again", 5, "2.1 Solar panel"], ["breaker_on", "Breaker on again", 5, "2.1 Solar panel"],
  ["locate", "ROV on the bottom in the blue square", 5, "2.2 Orbital fumble"], ["tool_caught", "Tool recovered", 5, "2.2 Orbital fumble"], ["tool_air", "... before it hit the bottom", 10, "2.2 Orbital fumble"],
  ["tool_back", "Tool to the deck", 5, "2.2 Orbital fumble"],
  ["cargo", "Cargo payload in the docking bay", 10, "2.4 Cargo payload"], ["sgant", "New SGANT in its port", 10, "2.5 SGANT"], ["link", "SGANT power/comms link in its port", 5, "2.5 SGANT"],
].map(([id, label, points, group]) => ({ id, label, points, group }));
const HINT = "Beta: the places and prop sizes are guesses. G at the stairs hands over what the ROV carries; I asks the crew for something. Seedlings, the node, the connectors, the new panel, the cargo, the SGANT and the tool are with the crew.";

/** Put the mission into the pool: its props and the ROV's start. Returns the Mission. (The pool must already be POOL: see MISSION_DEFAULTS in config.js.) */
export function addTo(rov) {
  const m = new Mission(rov, { id: "ranger2027beta", title: "Ranger 2027 BETA", hint: HINT, scored: SCORED, seconds: RUN_SECONDS });
  rov.start_pose = startPose();
  rov.props.push(m);
  rov.mission = m;
  m.addItem = (item) => {
    m.items.push(item); rov.props.push(item);
    if (!item.home_pose) { item.start_slot = deckSlot(m.items.filter((i) => !i.home_pose).length - 1); item.reset(); }
    return item;
  };
  const zone = (id, k, half, kind) => { const z = new Zone(id, SPOTS[k], COLORS[k], half, kind); rov.props.push(z); return z; };
  const fixture = (f) => { rov.props.push(f); return f; };
  const floorAtSpot = ([x, y]) => floorAt(x, y) ?? 3;

  // task 1.1: the seagrass bed (30 cm green square) with the seagrass; the transect rope with its ten numbers; four seedlings for the two black squares
  zone("bed", "bed", 0.15, "paint");
  m.addItem(new Seagrass("grass1", "Seagrass", "grass1", SPOTS.bed, 0.3));
  const survey = fixture(new Survey(SPOTS.transect));
  m.judges.push((mm) => { mm.score("survey4", survey.seen.size >= 4); mm.score("survey10", survey.seen.size >= 10); });
  const plots = [zone("plot1", "plot1", 0.15, "paint"), zone("plot2", "plot2", 0.15, "paint")];
  const seeds = [1, 2, 3, 4].map((k) => m.addItem(new Seedling("seed" + k, "Seagrass seedling " + k)));
  m.judges.push((mm) => plots.forEach((z, k) => mm.score(`plant${k + 1}`, seeds.filter((s) => standing(s, z, 0.04)).length >= 2)));
  // task 1.1: this year's seagrass sheet on the floor (compare it with last year's on the deck); task 2.3: the hurricane map is on the deck too
  fixture(new Fixture("sheet", "grid_sheet", SPOTS.sheet, { half: 0.22 }));
  const table = deckRect();
  if (table) {
    fixture(new Fixture("last_year", "poster", [table[1] + 0.35, table[2] + 0.3], { world: true, which: "grid" }));
    fixture(new Fixture("hurricane_map", "poster", [table[1] + 0.35, table[3] - 0.3], { world: true, which: "map" }));
  }
  // task 1.1: the turbidity sample's cover, and the crab traps (the old one starts in the yellow square)
  const turb = fixture(new Fixture("turb", "turb_pipe", SPOTS.turb, { height: 0.30, half: 0.08 }));
  const turbCover = m.addItem(new TurbCover("turb_cover", "Turbidity cover", null, SPOTS.turb, turb));
  m.judges.push((mm) => { const [cx, cy] = turb.centre(); mm.score("turb_cover", turbCover.mode === "deck" || !!turbCover.held || Math.hypot(turbCover.x - cx, turbCover.y - cy) > 0.14); });
  const trapZone = zone("trap", "trap", 0.20);
  const newTrap = m.addItem(new CrabTrap("trap_new", "New crab trap", null));
  m.addItem(new CrabTrap("trap_old", "Old crab trap", "trap_old", SPOTS.trap, 0.5));
  m.judges.push((mm) => mm.score("trap_new", standing(newTrap, trapZone, 0.12) && mm.board.get("trap_old")));
  // task 1.3: the primary node (orange square), the generator with its covered port and the node's power connector, the sensor on its platform (red square), its connector on a 2 m rope
  const nodeZone = zone("node", "node", 0.175), ptZone = zone("ptSensor", "ptSensor", 0.25);
  const node = m.addItem(new PrimaryNode("node", "Primary node", null));
  const gen = fixture(new Fixture("gen", "generator", SPOTS.gen, { height: 0.25, half: 0.12 }));
  const genCover = m.addItem(new GenCover("gen_cover", "Generator cover", null, SPOTS.gen, gen));
  const power = m.addItem(new PowerConnector("power_conn", "Node power connector", null));
  const genPort = new Port("genport", "genport", SPOTS.gen, { radius: 0.05, reach: 0.30, seat: 0.20, height: 0.25 });
  genPort.enabled = () => m.board.get("gen_cover");
  const platform = fixture(new Fixture("platform", "platform", SPOTS.platform, { height: 0.12, half: 0.3 }));
  const pt = m.addItem(new RangerSensor("ptsensor", "Pressure/tilt sensor", null, SPOTS.platform, platform));
  const legs = new SensorLegs(pt);
  rov.props.push(...legs.legs);
  const conn = m.addItem(new Connector("connector", "Sensor connector"));
  const nodePort = new Port("nodeport", "nodeport", null, { radius: 0.035, reach: 0.40, seat: 0.30, height: 0.30, owner: node });
  const rope = new Cable("pt_cable", () => [pt.x, pt.y, -pt.depth + 0.18], () => (conn.mode === "deck" ? null : [conn.x, conn.y, -conn.depth + 0.15]), 2.0);
  rov.props.push(genPort, nodePort, rope);
  m.judges.push((mm, r) => {
    mm.score("node", standing(node, nodeZone, 0.15));
    const [gx, gy] = gen.centre();
    mm.score("gen_cover", genCover.mode === "deck" || !!genCover.held || Math.hypot(genCover.x - gx, genCover.y - gy) > 0.16);
    genPort.step(r, 0, power); mm.score("gen_power", power.mode === "stuck" && power.stuck_to === "genport");
    mm.score("ptsensor", standing(pt, ptZone, 0.12) && !platform.holds(pt.x, pt.y));
    mm.score("level", mm.board.get("ptsensor") && legs.level().deg <= SensorLegs.LEVEL_DEG);       // (on the bottom, in its square)
    nodePort.step(r, 0, conn); mm.score("connector", conn.mode === "stuck" && conn.stuck_to === "nodeport");
  });
  // task 2.1: the solar panel pit stop, in order: breaker off, plug out, damaged panel out, new panel in, plug in, breaker on
  let offLatch = false, unplugLatch = false, plugAway = false;
  const frame = zone("panel", "panel", 0.20, "rails");
  const breaker = fixture(new Breaker("breaker", SPOTS.breaker));
  const [sx, sy] = at(...SPOTS.socket);
  const plug = m.addItem(new Plug("plug", "Main power plug", null, SPOTS.socket));
  const socket = new Port("socket", "socket", SPOTS.socket, { radius: 0.04, reach: 0.15, seat: 0, height: 0.12 });
  socket.enabled = () => plugAway;                                                                          // (it is already in: it only takes the plug again once the plug has been taken away from it)
  rov.props.push(socket);
  m.addItem(new SolarPanel("panel_old", "Damaged solar panel", null, SPOTS.panel, 0));
  const oldPanel = m.items.find((i) => i.id === "panel_old"), newPanel = m.addItem(new SolarPanel("panel_new", "New solar panel", null));
  m.resetters.push(() => { offLatch = unplugLatch = plugAway = false; });
  m.judges.push((mm, r) => {
    if (breaker.off) offLatch = true;
    if (plug.mode === "deck" || (plug.held && plug.depth < (floorAt(sx, sy) ?? 3) - 0.05) || (plug.mode !== "stuck" && Math.hypot(plug.x - sx, plug.y - sy) > 0.10)) unplugLatch = true;      // (lifted out, or moved away)
    if (plug.mode === "deck" || (plug.mode !== "stuck" && Math.hypot(plug.x - sx, plug.y - sy) > 0.25)) plugAway = true;
    mm.score("breaker_off", offLatch); mm.score("unplug", unplugLatch);
    mm.score("panel_out", oldPanel.mode === "deck" && offLatch && unplugLatch);                         // (the disconnecting has to come first)
    mm.score("panel_in", standing(newPanel, frame, 0.12) && mm.board.get("panel_out"));
    socket.step(r, 0, plug); mm.score("plug_in", plug.mode === "stuck" && plug.stuck_to === "socket" && mm.board.get("panel_in") && unplugLatch);
    mm.score("breaker_on", breaker.on && mm.board.get("panel_in") && offLatch);
  });
  // task 2.2: orbital fumble: the ROV on the bottom in the blue square; a second later the crew throws the tool in; catch it before it lands (15) or after (5); take it to the deck
  const blue = zone("blue", "blue", 0.5);
  const tool = m.addItem(new Tool("tool", "Dropped tool", "tool_back"));
  let located = false, thrown = false, caught = false, early = false, touched = false, still = 0;
  m.resetters.push(() => { located = thrown = caught = early = touched = false; still = 0; });
  m.judges.push((mm, r, dt) => {
    const [bx, by] = blue.centre(), on = floorAtSpot([r.x, r.y]) - r.depth <= 0.45 && Math.abs(r.x - bx) <= 0.6 && Math.abs(r.y - by) <= 0.6;
    if (on) located = true;
    mm.score("locate", located);
    still = located && !thrown && on ? still + dt : 0;
    if (!thrown && still >= 1.0) {
      thrown = true; tool.mode = "sink"; tool.slot = null; tool.held = null; tool.x = r.x + Math.cos(r.yaw) * 0.3; tool.y = r.y + Math.sin(r.yaw) * 0.3; tool.depth = 0.05;
      mm.say("The crew throws the tool into the pool!");
    }
    if (thrown && !caught) {
      if (tool.mode === "floor") touched = true;
      if (tool.held) { caught = true; early = !touched; }
    }
    mm.score("tool_caught", caught); mm.score("tool_air", caught && early);
  });
  // task 2.4: the cargo payload (from the deck) into the docking bay
  const cargo = m.addItem(new Payload("cargo", "Cargo payload", null));
  const dock = new Port("dock", "dock", SPOTS.dock, { radius: 0.045, reach: 0.12, seat: 0.03, height: 0.25 });
  // task 2.5: the SGANT into its port, and its power and communications link (1 m of cable) into the link port
  const sgant = m.addItem(new Sgant("sgant", "New SGANT antenna", null)), link = m.addItem(new Link("link", "SGANT power/comms link", null));
  const mast = new Port("mast", "mast", SPOTS.mast, { radius: 0.05, reach: 0.15, seat: 0.05, height: 0.20 });
  const linkPort = new Port("linkport", "linkport", SPOTS.link, { radius: 0.035, reach: 0.15, seat: 0.04, height: 0.15 });
  const cable = new Cable("sgant_cable", () => [sgant.x, sgant.y, -sgant.depth + 0.2], () => (link.mode === "deck" ? null : [link.x, link.y, -link.depth + 0.15]), 1.0);
  rov.props.push(dock, mast, linkPort, cable);
  m.judges.push((mm, r) => {
    dock.step(r, 0, cargo); mm.score("cargo", cargo.mode === "stuck" && cargo.stuck_to === "dock");
    mast.step(r, 0, sgant); mm.score("sgant", sgant.mode === "stuck" && sgant.stuck_to === "mast");
    linkPort.step(r, 0, link); mm.score("link", link.mode === "stuck" && link.stuck_to === "linkport");
  });
  rov.reset();
  return m;
}
