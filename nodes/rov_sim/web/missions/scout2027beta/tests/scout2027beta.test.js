// The 2027 SCOUT BETA mission. Run: node --test nodes/rov_sim/web/missions/
import test from "node:test";
import assert from "node:assert/strict";
import { Rov, setPool } from "../../../sim/physics.js";
import { addTo, SCORED } from "../scout2027beta.js";
import { SPOTS, stairsRect } from "../layout.js";
import { parseConfig, MISSION_NAMES, startView } from "../../../config.js";

const DT = 1 / 60;
function make() {
  setPool(1, 2, 2);
  const rov = new Rov({ tool: "nose", buoyancy: 0.0 });
  const m = addTo(rov);
  return { rov, m, item: (id) => m.items.find((i) => i.id === id), by: (id) => rov.props.find((p) => p.id === id) };
}
function noseAt(rov, x, y, z, yaw = 0) { rov.yaw = yaw; rov.pitch = 0; rov.x = x - 0.485 * Math.cos(yaw); rov.y = y - 0.485 * Math.sin(yaw); rov.depth = -z - 0.195; rov.u = rov.v = rov.w = 0; }

test("the mission is known to the address: the 2026 pool, a name, and the deck view", () => {
  const c = parseConfig("?mission=Scout2027Beta");
  assert.equal(c.mission, "scout2027beta"); assert.equal(c.poolwidth, 2); assert.equal(c.pooldepth, 2); assert.equal(c.rings, 0);
  assert.match(MISSION_NAMES.scout2027beta, /2027/);
  assert.equal(startView("", "scout2027beta"), "deck");
});

test("the board: 13 scored SCOUT tasks of the 2027 manual, none earned, and the title says beta", () => {
  const { rov, m } = make();
  assert.equal(SCORED.length, 13);
  assert.equal(new Set(SCORED.map((s) => s.group)).size, 5);
  const s = m.state(rov);
  assert.match(s.title, /2027 BETA/); assert.equal(s.board.total, 0); assert.equal(s.board.max, 90); assert.equal(s.clock.total, 600);
});

test("what starts on the deck and what starts in the pool", () => {
  const { m } = make();
  assert.deepEqual(m.inventory().map((i) => i.id).sort(), ["cargo", "connector", "node", "ptsensor", "panel_new", "seed1", "seed2", "seed3", "seed4", "sgant", "trap_new"].sort());
  assert.deepEqual(m.items.filter((i) => i.mode === "floor").map((i) => i.id).sort(), ["grass1", "grass2", "panel_old", "trap_old"]);
});

test("nothing scores by itself, and a new panel or trap does not count while the damaged one is still in the frame", () => {
  const { rov, m, item } = make();
  for (let i = 0; i < 120; i++) rov.step(DT);
  assert.equal(m.board.total, 0);
  const p = item("panel_new"); [p.x, p.y] = item("panel_old").home_pose; p.mode = "floor"; p.depth = 2; p.held = null;
  for (let i = 0; i < 5; i++) rov.step(DT);
  assert.equal(m.board.get("panel_in"), false);
});

test("a nose-only run through every task scores all 90 points", () => {
  const { rov, m, item, by } = make();
  const F = 2, hold = (secs, x, y, z, yaw = 0) => { for (let i = 0; i < Math.round(secs / DT); i++) { noseAt(rov, x, y, z, yaw); rov.step(DT); } };
  const fly = (a, b, z, steps = 90, yaw = 0) => { for (let i = 0; i <= steps; i++) { const u = i / steps; noseAt(rov, a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, z, yaw); rov.step(DT); } };
  m.clock.start();
  const R = stairsRect(), stairs = [R[0] + 0.3, (R[2] + R[3]) / 2];
  const toStairs = () => { fly([rov.x, rov.y], stairs, -0.3, 60); rov.depth = 0.35; rov.step(DT); };
  const give = (id) => { toStairs(); assert.equal(m.give(rov, id), true, `the crew hands over ${id}`); };
  const carry = (id) => { const it = item(id), c = it.catches[0]; hold(0.5, it.x, it.y, -it.depth + c.up); assert.equal(it.held, "nose", id); hold(0.6, it.x, it.y, -it.depth + c.up + 0.5); };
  const deliver = (id) => { toStairs(); m.deliver(rov); assert.equal(item(id).mode, "deck", id); };
  /** Carry the item (already on the nose) over (x, y), lower it onto the floor, back the nose off. */
  const setDown = (id, [x, y]) => {
    const up = item(id).catches[0].up;
    fly([rov.x, rov.y], [x, y], -F + up + 0.3, 140);
    hold(0.6, x, y, -F + up);
    hold(0.6, x - 0.4, y, -F + up);
    for (let i = 0; i < 90; i++) rov.step(DT);
  };
  const zoneAt = (k, dy = 0) => { const c = by(k).centre(); return [c[0], c[1] + dy]; };
  /** Carry the item over (x, y), lower it until its base is `baseH` above the floor, back the nose off. */
  const insert = (id, [x, y], baseH) => {
    const up = item(id).catches[0].up;
    fly([rov.x, rov.y], [x, y], -F + up + 0.6, 140);
    for (let i = 0; i < 60; i++) { noseAt(rov, x, y, -F + up + 0.6 + (baseH - 0.6) * i / 59); rov.step(DT); }
    hold(0.5, x - 0.4, y, -F + up + baseH);
  };

  for (const id of ["grass1", "grass2", "trap_old", "panel_old"]) { carry(id); deliver(id); }
  assert.equal(m.board.total, 5 + 5 + 5 + 10, "two seagrass, the old trap and the damaged panel");
  [["seed1", "plot1", -0.06], ["seed2", "plot1", 0.06], ["seed3", "plot2", -0.06], ["seed4", "plot2", 0.06]].forEach(([id, z, dy]) => { give(id); setDown(id, zoneAt(z, dy)); });
  assert.equal(m.board.get("plant1") && m.board.get("plant2"), true, "two seedlings in each black square");
  [["trap_new", "trap"], ["node", "node"], ["ptsensor", "ptSensor"], ["panel_new", "panel"]].forEach(([id, z]) => { give(id); setDown(id, zoneAt(z)); });
  give("connector"); insert("connector", by("nodeport").port(), 0.25);
  give("cargo"); insert("cargo", by("dock").port(), 0.08);
  give("sgant"); insert("sgant", by("mast").port(), 0.08);
  for (const s of m.board.items) assert.equal(s.earned, true, s.label);
  assert.equal(m.board.total, 90);
  assert.equal(m.done, true);
});

test("one seedling in a black square is not enough; the points go when one is taken out again", () => {
  const { rov, m, item, by } = make();
  const seed = (id, z, dy) => { const s = item(id), c = by(z).centre(); s.mode = "floor"; s.held = null; s.x = c[0]; s.y = c[1] + dy; s.depth = 2; };
  seed("seed1", "plot1", -0.06); for (let i = 0; i < 5; i++) rov.step(DT);
  assert.equal(m.board.get("plant1"), false);
  seed("seed2", "plot1", 0.06); for (let i = 0; i < 5; i++) rov.step(DT);
  assert.equal(m.board.get("plant1"), true);
  item("seed2").x += 1.0; for (let i = 0; i < 5; i++) rov.step(DT);
  assert.equal(m.board.get("plant1"), false);
});
