// A claw grips a handle and turns it with the wrist. Run: node --test nodes/rov_sim/web/missions/
import test from "node:test";
import assert from "node:assert/strict";
import { Rov, setPool } from "../../../sim/physics.js";
import { Turnable } from "../turnable.js";
import { WRIST_MAX } from "../../../sim/shape.js";

const DT = 1 / 60;
function make(limits) {
  setPool(1, 1, 2);
  const rov = new Rov({ tool: "claw", buoyancy: 0.0 });
  rov.x = 0; rov.y = 0; rov.depth = 1.5; rov.yaw = 0; rov.pitch = 0;
  const handle = new Turnable("h", "handle", () => [0.5, 0, -1.5 - 0.25], { limits });         // on the claw's axis, 0.5 m ahead (the claw rides 0.25 m below the ROV's middle)
  rov.props.push(handle);
  const run = (secs) => { for (let i = 0, n = Math.round(secs / DT); i < n; i++) { rov.x = 0; rov.y = 0; rov.depth = 1.5; rov.yaw = 0; rov.step(DT); } };
  return { rov, handle, run };
}

test("grip with the handle between the open jaws, roll the wrist a quarter of the range: the handle turns the same angle", () => {
  const { rov, handle, run } = make();
  rov.claw_target = 1; run(1);                                    // open
  run(0.1); assert.equal(handle.gripped, false, "not gripped just by being there");
  rov.claw_target = 0; run(1);                                    // squeeze
  assert.equal(handle.gripped, true); assert.ok(rov.claw >= 0.1, "the jaws stop on the handle");
  rov.wrist_target = 0.5; run(1);
  assert.ok(Math.abs(handle.angle - 0.5 * WRIST_MAX) < 0.02, `turned ${handle.angle}`);
});

test("open the claw and it lets go: rolling the wrist no longer turns it; gripping again carries on (a ratchet)", () => {
  const { rov, handle, run } = make();
  rov.claw_target = 1; run(1); rov.claw_target = 0; run(1);
  rov.wrist_target = 1; run(1.2);
  const first = handle.angle; assert.ok(first > 1.4);
  rov.claw_target = 1; run(1);                                    // let go
  assert.equal(handle.gripped, false);
  rov.wrist_target = -1; run(2.5); assert.equal(handle.angle, first, "not turned back while let go");
  rov.claw_target = 0; run(1); assert.equal(handle.gripped, true);
  rov.wrist_target = 1; run(2.5);
  assert.ok(handle.angle > first + 1.5 * WRIST_MAX, `second turn: ${handle.angle}`);
});

test("limits: a breaker's handle only turns a quarter turn", () => {
  const { rov, handle, run } = make([0, Math.PI / 2]);
  rov.claw_target = 1; run(1); rov.claw_target = 0; run(1);
  rov.wrist_target = -1; run(2); assert.equal(handle.angle, 0);
  rov.wrist_target = 1; run(3); assert.equal(handle.angle, Math.PI / 2);
});

test("with the nose, or nothing between the jaws, nothing is gripped", () => {
  const { rov, handle, run } = make();
  rov.tool = "nose"; rov.claw_target = 1; run(1); rov.claw_target = 0; run(1); assert.equal(handle.gripped, false);
  rov.tool = "claw"; handle.pos = () => [2, 2, -1]; rov.claw_target = 1; run(1); rov.claw_target = 0; run(1); assert.equal(handle.gripped, false);
});
