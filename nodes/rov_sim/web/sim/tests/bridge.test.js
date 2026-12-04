// The ROS bridge backend (backend-bridge.js) without a server: ROS messages drive the sim, and the sensor reply has what rov_bridge.py needs. Run: node --test nodes/rov_sim/web/sim/tests/
import test from "node:test";
import assert from "node:assert/strict";

globalThis.location = { search: "?mission=none" }; globalThis.document = globalThis.document ?? { addEventListener() {} };
const b = await import("../../backend-bridge.js");

test("ROS thruster, claw, wrist and tool messages reach the ROV; unknown ones are ignored", () => {
  b.applyRos({ t1: 0.5, t2: -2 });
  assert.equal(b.rov.cmd.t1, 0.5);
  assert.equal(b.rov.cmd.t2, -1, "clamped");
  b.applyRos({ claw: 1, wrist: -0.5, tool: "claw", bogus: 3, t8: 1 });
  assert.equal(b.rov.claw_target, 1); assert.equal(b.rov.wrist_target, -0.5); assert.equal(b.rov.tool, "claw");
  b.applyRos({ reset: 1 });
  assert.equal(b.rov.cmd.t1, 0, "reset zeroes the thrusters");
});

test("the sensor reply: depth, heading in degrees 0..360, and the IMU fields", () => {
  const s = b.sensors(b.world.state());
  assert.equal(typeof s.depth, "number");
  assert.ok(s.heading >= 0 && s.heading < 360);
  for (const k of ["roll", "pitch", "yaw", "gx", "gy", "gz", "ax", "ay", "az"]) assert.equal(typeof s.imu[k], "number", k);
  assert.ok(Math.abs(s.imu.az - 9.81) < 1.5, "gravity shows in the accelerometer at rest");
});

test("the bridge backend keeps the browser version's features", () => {
  assert.equal(b.features.imu, true); assert.equal(typeof b.setPoolSize, "function");
});
