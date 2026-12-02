// The fish's leap (sim/fishbrain.js): turns up toward the surface while speeding up, flies a ballistic arc (every 4th leap with one somersault), dives back in,
// and then swims on normally, still keeping clear of the ROV. Run: node --test nodes/rov_sim/web/sim/tests/
import test from "node:test";
import assert from "node:assert/strict";
import { Rov, POOL_WATER, setPool } from "../physics.js";
import { addTo } from "../fishbrain.js";

setPool(1, 1, 2);
const DT = 1 / 60;
const inPool = (x, y) => POOL_WATER.some((r) => r[0] - 1e-6 <= x && x <= r[1] + 1e-6 && r[2] - 1e-6 <= y && y <= r[3] + 1e-6);
function make(seed = 11) {
  const rov = new Rov({ tool: "claw" });
  addTo(rov, 1);
  const fish = rov.props[0]; fish.seed = seed; fish.reset();
  rov.x = fish.x < 0 ? 2.5 : -2.5; rov.y = fish.y < 0 ? 1.0 : -1.0;       // the ROV parked well away
  return { rov, fish };
}
/** Put the fish back at a good starting spot (swimming, well away from the ROV). */
const start = (fish) => { Object.assign(fish, { mode: "wander", target: null, x: -1.4, y: 0, depth: 1.2, yaw: 0, pitch: 0, speed: 0.2 }); };
/** Leap, and record every step until it is swimming on its own again. */
function leapOnce(rov, fish, extra = 0) {
  assert.equal(fish.leap(rov), true);
  const log = [];
  for (let i = 0; i < 600 && (fish.mode === "leap" || i < 5); i++) { rov.step(DT); log.push({ x: fish.x, y: fish.y, depth: fish.depth, pitch: fish.pitch, speed: fish.speed, phase: fish.leap_phase, mode: fish.mode }); }
  for (let i = 0; i < Math.round(extra / DT); i++) { rov.step(DT); log.push({ x: fish.x, y: fish.y, depth: fish.depth, pitch: fish.pitch, speed: fish.speed, phase: "after", mode: fish.mode, gap: fish.gap }); }
  return log;
}

test("it turns upward and speeds up before it reaches the surface, then leaves the water nose up", () => {
  const { rov, fish } = make();
  const log = leapOnce(rov, fish);
  const climb = log.filter((s) => s.phase === "climb");
  assert.ok(climb.length > 5, "it spends time climbing");
  assert.ok(climb[0].pitch <= 0, "nose up (negative) from the start");
  for (let i = 1; i < climb.length; i++) assert.ok(climb[i].speed >= climb[i - 1].speed - 1e-9, "it keeps speeding up");
  assert.ok(climb[climb.length - 1].pitch < -0.8, `nose well up when it leaves the water (${climb[climb.length - 1].pitch.toFixed(2)})`);
  assert.ok(climb[climb.length - 1].speed > 2.5, "and fast");
  assert.ok(log.some((s) => s.depth < -0.3), "it clears the water");
});

const range = (log) => { const p = log.filter((s) => s.phase === "air").map((s) => s.pitch); return Math.max(...p) - Math.min(...p); };
test("most leaps are plain, with no somersault: out, over in an arc, and back in; every 4th turns a somersault", () => {
  const { rov, fish } = make();
  const logs = [];
  for (let n = 1; n <= 8; n++) { start(fish); logs.push(leapOnce(rov, fish, 0.5)); }
  logs.forEach((log, i) => {
    const flips = (i + 1) % 4 === 0;
    assert.equal(range(log) > 2 * Math.PI, flips, `leap ${i + 1}: ${flips ? "a somersault" : "plain"} (nose swept ${range(log).toFixed(2)} rad)`);
    if (!flips) assert.ok(range(log) < Math.PI, "a plain leap only tips the nose over along the arc");
  });
  fish.reset(); assert.equal(fish.leaps, 0, "a reset starts counting again");
});

test("in the air it follows a ballistic arc and comes back in nose first (the 4th leap also flips)", () => {
  const { rov, fish } = make();
  for (let n = 0; n < 3; n++) { start(fish); leapOnce(rov, fish, 0.5); }
  start(fish);
  const log = leapOnce(rov, fish);
  const air = log.filter((s) => s.phase === "air");
  const top = Math.min(...air.map((s) => s.depth));
  assert.ok(-top > 0.4 && -top < 1.2, `about half a metre or more above the water (${(-top).toFixed(2)})`);
  const pitches = air.map((s) => s.pitch);
  assert.ok(Math.max(...pitches) - Math.min(...pitches) > 2 * Math.PI, "a full somersault");
  for (let i = 1; i < pitches.length; i++) assert.ok(Math.abs(pitches[i] - pitches[i - 1]) < 0.3, "turning smoothly, no jumps");
  const dive = log.filter((s) => s.phase === "dive");
  assert.ok(dive.length > 2); assert.ok(dive[0].pitch > 0.6, "nose down going in");
  const after = log[log.length - 1];
  assert.notEqual(after.mode, "leap"); assert.ok(after.depth > 0, "swimming under water again");
});

test("it never teleports, and it stays in the pool the whole time (also from the corners)", () => {
  for (const seed of [1, 2, 3, 11, 18, 25]) {
    const { rov, fish } = make(seed);
    for (const [x, y] of [[null, null], [-2.7, -1.2], [2.7, 1.2], [-2.7, 1.2]]) {
      if (x !== null) { fish.x = x; fish.y = y; fish.depth = 1.0; }
      const log = leapOnce(rov, fish, 2);
      let [px, py, pd] = [log[0].x, log[0].y, log[0].depth];
      for (const s of log) {
        assert.ok(Math.hypot(s.x - px, s.y - py, s.depth - pd) < 0.1, `a step of ${Math.hypot(s.x - px, s.y - py, s.depth - pd).toFixed(3)} m`);
        assert.ok(inPool(s.x, s.y), `left the pool at ${s.x.toFixed(2)}, ${s.y.toFixed(2)}`);
        assert.ok(Number.isFinite(s.depth) && Number.isFinite(s.pitch));
        [px, py, pd] = [s.x, s.y, s.depth];
      }
    }
  }
});

test("afterwards it swims normally and keeps clear of the ROV", () => {
  const { rov, fish } = make();
  const log = leapOnce(rov, fish, 6);
  assert.equal(fish.mode === "leap", false);
  const after = log.filter((s) => s.phase === "after");
  assert.ok(Math.min(...after.map((s) => s.gap)) > 0.25, "keeps clear of the ROV");
  assert.ok(after.every((s) => s.depth >= 0), "stays in the water");
});

test("an ROV in the way underwater cancels the leap: the fish flees instead and is never caught", () => {
  const { rov, fish } = make();
  rov.x = fish.x + 0.55 * Math.cos(fish.yaw); rov.y = fish.y + 0.55 * Math.sin(fish.yaw); rov.depth = fish.depth;
  fish.leap(rov);
  let min = 99;
  for (let i = 0; i < 360; i++) { rov.step(DT); min = Math.min(min, fish.gap); }
  assert.ok(min > 0.25, `never closer than ${min.toFixed(2)} m`);
  assert.notEqual(fish.mode, "leap");
});

test("leap() does nothing while leaping, and a reset ends it", () => {
  const { rov, fish } = make();
  assert.equal(fish.leap(rov), true); assert.equal(fish.leap(rov), false);
  fish.reset(); assert.equal(fish.mode, "wander");
});
