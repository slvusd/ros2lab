// The 2027 RANGER BETA mission. Run: node --test nodes/rov_sim/web/missions/
import test from "node:test";
import assert from "node:assert/strict";
import { Rov, setPool } from "../../../sim/physics.js";
import { addTo, SCORED } from "../ranger2027beta.js";
import { POOL, SPOTS, stairsRect } from "../layout.js";
import { parseConfig, MISSION_NAMES, startView } from "../../../config.js";

const DT = 1 / 60, F = 4;
function make() {
  setPool(POOL.poollength, POOL.poolwidth, POOL.pooldepth);
  const rov = new Rov({ tool: "nose", buoyancy: 0.0 });
  const m = addTo(rov);
  return { rov, m, item: (id) => m.items.find((i) => i.id === id), by: (id) => rov.props.find((p) => p.id === id) };
}
function noseAt(rov, x, y, z, yaw = 0) { rov.yaw = yaw; rov.pitch = 0; rov.x = x - 0.485 * Math.cos(yaw); rov.y = y - 0.485 * Math.sin(yaw); rov.depth = -z - 0.195; rov.u = rov.v = rov.w = 0; }

test("the mission is known to the address: a 12 m long, 4 m deep pool, a name, the deck view", () => {
  const c = parseConfig("?mission=RANGER2027beta");
  assert.equal(c.mission, "ranger2027beta"); assert.equal(c.poollength, 2); assert.equal(c.poolwidth, 2); assert.equal(c.pooldepth, 4); assert.equal(c.rings, 0);
  assert.equal(c.camera, true, "RANGER needs the camera"); assert.equal(c.thrusters, 6); assert.equal(c.controls, "all", "no H-circuit");
  assert.equal(parseConfig("?mission=ranger2027beta&thrusters=4&camera=off").thrusters, 4, "the address still wins");
  assert.match(MISSION_NAMES.ranger2027beta, /Ranger 2027/);
  assert.equal(startView("", "ranger2027beta"), "deck");
});

test("the board: the manual's points, in groups, a 15 minute clock, and the title says beta", () => {
  const { rov, m } = make();
  assert.equal(SCORED.length, 27);
  const s = m.state(rov);
  assert.match(s.title, /Ranger 2027 BETA/); assert.equal(s.board.total, 0); assert.equal(s.board.max, 175); assert.equal(s.clock.total, 900);
  const pts = Object.fromEntries(SCORED.map((i) => [i.id, i.points]));
  assert.deepEqual([pts.grass1, pts.panel_in, pts.panel_out, pts.cargo, pts.sgant, pts.link, pts.node, pts.tool_caught + pts.tool_air, pts.level], [5, 15, 5, 10, 10, 5, 10, 15, 15]);
});

test("what starts on the deck and what starts in the pool", () => {
  const { m } = make();
  assert.deepEqual(m.inventory().map((i) => i.id).sort(), ["cargo", "connector", "link", "node", "panel_new", "power_conn", "seed1", "seed2", "seed3", "seed4", "sgant", "tool", "trap_new"].sort());
  assert.deepEqual(m.items.filter((i) => i.mode === "floor").map((i) => i.id).sort(), ["gen_cover", "grass1", "panel_old", "plug", "ptsensor", "trap_old", "turb_cover"]);
});

test("nothing scores by itself; the old panel cannot score before the power is disconnected", () => {
  const { rov, m, item } = make();
  for (let i = 0; i < 120; i++) rov.step(DT);
  assert.equal(m.board.total, 0);
  const p = item("panel_old"); p.mode = "deck"; for (let i = 0; i < 5; i++) rov.step(DT);
  assert.equal(m.board.get("panel_out"), false, "on the deck but the breaker is still on and the plug still in");
});

test("a run through every task scores all 175 points", () => {
  const { rov, m, item, by } = make();
  const hold = (secs, x, y, z, yaw = 0) => { for (let i = 0; i < Math.round(secs / DT); i++) { noseAt(rov, x, y, z, yaw); rov.step(DT); } };
  const fly = (a, b, z, steps = 90, yaw = 0) => { for (let i = 0; i <= steps; i++) { const u = i / steps; noseAt(rov, a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, z, yaw); rov.step(DT); } };
  m.clock.start();
  const R = stairsRect(), stairs = [R[0] + 0.3, (R[2] + R[3]) / 2];
  const toStairs = () => { fly([rov.x, rov.y], stairs, -0.3, 60); rov.depth = 0.35; rov.step(DT); };
  const give = (id) => { toStairs(); assert.equal(m.give(rov, id), true, `the crew hands over ${id}`); };
  const carry = (id) => { const it = item(id), c = it.catches[0]; hold(0.5, it.x, it.y, -it.depth + c.up); assert.equal(it.held, "nose", id); hold(0.6, it.x, it.y, -it.depth + c.up + 0.5); };
  const deliver = (id) => { toStairs(); m.deliver(rov); rov.step(DT); assert.equal(item(id).mode, "deck", id); };
  const setDown = (id, [x, y]) => {
    const up = item(id).catches[0].up;
    fly([rov.x, rov.y], [x, y], -F + up + 0.3, 140);
    hold(0.6, x, y, -F + up); hold(0.6, x - 0.4, y, -F + up);
    for (let i = 0; i < 90; i++) rov.step(DT);
  };
  const insert = (id, [x, y], baseH) => {
    const up = item(id).catches[0].up;
    fly([rov.x, rov.y], [x, y], -F + up + 0.6, 140);
    for (let i = 0; i < 60; i++) { noseAt(rov, x, y, -F + up + 0.6 + (baseH - 0.6) * i / 59); rov.step(DT); }
    hold(0.5, x - 0.4, y, -F + up + baseH);
  };
  /** Switch to the claw, grip a turnable (the claw's axis through its grip point), roll the wrist from `from` to `to`, let go; back to the nose. */
  const clawTurn = (t, from, to) => {
    rov.tool = "claw";
    const stay = (secs) => { for (let i = 0, n = Math.round(secs / DT); i < n; i++) { const [gx, gy, gz] = t.pos(); rov.x = gx - 0.5; rov.y = gy; rov.yaw = 0; rov.pitch = 0; rov.depth = -gz - 0.25; rov.u = rov.v = rov.w = 0; rov.step(DT); } };
    rov.claw_target = 1; rov.wrist_target = from; stay(2.2);
    rov.claw_target = 0; stay(1.0); assert.equal(t.gripped, true, `${t.id} gripped`);
    rov.wrist_target = to; stay(2.2);
    rov.claw_target = 1; stay(1.0); rov.wrist_target = 0; stay(1.2);
    rov.tool = "nose"; rov.claw_target = 0; rov.wrist_target = 0;
  };
  const zoneAt = (k, dy = 0) => { const c = by(k).centre(); return [c[0], c[1] + dy]; };

  // 1.1: the transect: fly along the rope low over the bottom; all ten numbers
  const sv = rov.props.find((p) => p.type === "r_survey"), a = sv.at(0), b = sv.at(9);
  fly([a[0] + 0.5, a[1]], [b[0] - 0.3, b[1]], -F + 0.6, 400, Math.PI);
  assert.equal(sv.seen.size, 10); assert.equal(m.board.get("survey10"), true);
  // 1.1: the seagrass, the turbidity cover and the old crab trap to the deck; seedlings; the new crab trap
  for (const id of ["grass1", "turb_cover", "trap_old"]) { carry(id); deliver(id); }
  assert.equal(m.board.get("turb_cover"), true);
  [["seed1", "plot1", -0.06], ["seed2", "plot1", 0.06], ["seed3", "plot2", -0.06], ["seed4", "plot2", 0.06]].forEach(([id, z, dy]) => { give(id); setDown(id, zoneAt(z, dy)); });
  give("trap_new"); setDown("trap_new", zoneAt("trap"));
  // 2.1: breaker off (the nose rests against the handle), plug out, damaged panel out, new panel in, plug in, breaker on
  const br = by("breaker");
  clawTurn(br, 0, 1);
  assert.equal(br.off, true, "turned a quarter turn with the claw");
  carry("plug"); deliver("plug"); carry("panel_old"); deliver("panel_old");
  assert.equal(m.board.get("panel_out"), true);
  give("panel_new"); setDown("panel_new", zoneAt("panel"));
  give("plug"); insert("plug", by("socket").port(), 0.08);
  clawTurn(br, 1, -1);
  assert.equal(br.on, true);
  // 1.3: the generator's cover, the node, the power connector, the sensor from its platform, its connector
  carry("gen_cover"); deliver("gen_cover");
  give("node"); setDown("node", zoneAt("node"));
  give("power_conn"); insert("power_conn", by("genport").port(), 0.25);
  carry("ptsensor"); setDown("ptsensor", zoneAt("ptSensor"));
  // level the sensor: it starts about 7 degrees off; grip each leg's tee and screw it up or down (a full roll of the wrist moves a leg 1 cm, a part roll less)
  const sl = item("ptsensor").legs, tilt0 = sl.level().deg;
  assert.ok(tilt0 > 3, `starts tilted ${tilt0.toFixed(1)}`); assert.equal(m.board.get("level"), false);
  for (let k = 0; k < 20 && sl.level().deg > 1.5; k++) {
    const h = sl.level().heights, mean = (h[0] + h[1] + h[2]) / 3, i = h.map((v) => Math.abs(v - mean)).indexOf(Math.max(...h.map((v) => Math.abs(v - mean))));
    const dh = mean - h[i], span = Math.min(2, Math.abs(dh) / 0.005);          // a full roll (-1 to 1) moves a leg 1 cm; a part roll moves it less
    dh > 0 ? clawTurn(sl.legs[i], -1, -1 + span) : clawTurn(sl.legs[i], 1, 1 - span);
  }
  assert.ok(sl.level().deg <= 2, `levelled to ${sl.level().deg.toFixed(2)}`); assert.equal(m.board.get("level"), true);
  give("connector"); insert("connector", by("nodeport").port(), 0.25);
  // 2.2: the ROV on the bottom in the blue square; the tool is thrown in; catch it in the water
  const [qx, qy] = zoneAt("blue");
  rov.x = qx; rov.y = qy; rov.depth = F - 0.3; rov.yaw = 0;
  for (let i = 0; i < 90; i++) { rov.x = qx; rov.y = qy; rov.depth = F - 0.3; rov.u = rov.v = rov.w = 0; rov.step(DT); }
  assert.equal(m.board.get("locate"), true); const tool = item("tool"); assert.equal(tool.mode, "sink", "the crew threw it in");
  for (let i = 0; i < 400 && !tool.held; i++) { noseAt(rov, tool.x, tool.y, -tool.depth + 0.12); rov.step(DT); } rov.step(DT);
  assert.equal(tool.held, "nose"); assert.equal(m.board.get("tool_air"), true, "caught before it hit the bottom");
  deliver("tool");
  // 2.4 and 2.5
  give("cargo"); insert("cargo", by("dock").port(), 0.08);
  give("sgant"); insert("sgant", by("mast").port(), 0.08);
  give("link"); insert("link", by("linkport").port(), 0.08);
  for (const s of m.board.items) assert.equal(s.earned, true, s.label);
  assert.equal(m.board.total, 175);
  assert.equal(m.done, true);
});

test("a tool caught after it has landed is worth 5, not 15", () => {
  const { rov, m, item, by } = make();
  const [qx, qy] = by("blue").centre(), tool = item("tool");
  for (let i = 0; i < 90; i++) { rov.x = qx; rov.y = qy; rov.depth = F - 0.3; rov.u = rov.v = rov.w = 0; rov.step(DT); }
  for (let i = 0; i < 60 * 25 && tool.mode !== "floor"; i++) { rov.x = qx; rov.y = qy; rov.depth = F - 0.3; rov.step(DT); }
  assert.equal(tool.mode, "floor");
  for (let i = 0; i < 90; i++) { noseAt(rov, tool.x, tool.y, -tool.depth + 0.12); rov.step(DT); }
  assert.equal(tool.held, "nose");
  assert.equal(m.board.get("tool_caught"), true); assert.equal(m.board.get("tool_air"), false);
});

test("a RANGER page starts with the claw, the others with the nose", async () => {
  globalThis.location = { search: "?mission=ranger2027beta" };
  const r = await import("../../../backend-local.js?ranger");
  assert.equal(r.defaultTool, "claw");
  globalThis.location = { search: "?mission=scout2027beta" };
  const s = await import("../../../backend-local.js?scout");
  assert.equal(s.defaultTool, "nose");
  delete globalThis.location;
});
