// A game controller: dead zones, the mapping, and how the sticks reach the thrusters. Run: node --test nodes/rov_sim/web/sim/tests/
import test from "node:test";
import assert from "node:assert/strict";
import { readPad } from "../../gamepad.js";
import { computeCommand } from "../../controls.js";

const pad = (axes = [0, 0, 0, 0], on = {}) => ({ axes, buttons: Array.from({ length: 17 }, (_, i) => ({ pressed: !!on[i], value: on[i] || 0 })) });

test("a resting stick, even a little off centre, does nothing", () => {
  const r = readPad(pad([0.1, -0.12, 0.2, 0.09]));
  assert.equal(r.fwd, 0); assert.equal(r.turn, 0); assert.equal(r.up, 0); assert.equal(r.strafe, 0);
});
test("left stick: up is forward, down is reverse; the turn has a bigger dead zone", () => {
  assert.ok(readPad(pad([0, -1])).fwd === 1);
  assert.ok(readPad(pad([0, 1])).fwd === -1);
  assert.equal(readPad(pad([0.2, -1])).turn, 0, "20% sideways is still inside the turn's dead zone");
  assert.ok(readPad(pad([0.6, -1])).turn > 0.4, "pushed right: turn right");
  const half = readPad(pad([0, -0.575])).fwd; assert.ok(half > 0.45 && half < 0.55, "power grows smoothly out of the dead zone");
});
test("going backward the steering is reversed, like a car", () => {
  assert.ok(readPad(pad([0.8, -0.8])).turn > 0, "forward, push right: turn right");
  assert.ok(readPad(pad([0.8, 0.8])).turn < 0, "backward, push right: the other way");
});
test("right stick and the triggers go up and down; shoulder buttons are the claw; A and X are buttons", () => {
  assert.equal(readPad(pad([0, 0, 0, -1])).up, 1);
  assert.equal(readPad(pad([0, 0, 0, 1])).up, -1);
  assert.equal(readPad(pad([0, 0, 0, 0], { 7: 1 })).up, 1); assert.equal(readPad(pad([0, 0, 0, 0], { 6: 1 })).up, -1);
  assert.equal(readPad(pad([0, 0, 0, 0], { 5: 1 })).claw, 1); assert.equal(readPad(pad([0, 0, 0, 0], { 4: 1 })).claw, -1);
  const r = readPad(pad([0, 0, 0, 0], { 0: 1 })); assert.equal(r.a, true); assert.equal(r.x, false);
  assert.equal(readPad(null).fwd, 0, "no pad: nothing");
});
test("the sticks reach the thrusters: full stick is full power (the keys give 80%), and they add to the keys", () => {
  const none = new Set();
  const fwd = computeCommand(none, [0, 0, 0], 0, { thrusters: 4, analog: { fwd: 1 } });
  assert.deepEqual([fwd.t1, fwd.t2], [1, 1]);
  const turn = computeCommand(none, [0, 0, 0], 0, { thrusters: 3, analog: { fwd: 0.5, turn: 0.5 } });
  assert.deepEqual([turn.t1, turn.t2, turn.t3], [1, 0, 0]);
  assert.equal(computeCommand(none, [0, 0, 0], 0, { thrusters: 3, analog: { up: -0.4 } }).t3, -0.4);
  const keys = computeCommand(new Set(["KeyW"]), [0, 0, 0], 0, { thrusters: 4, hOnly: false });
  assert.equal(keys.t1, 0.8, "the keys alone are unchanged");
  const both = computeCommand(new Set(["KeyW"]), [0, 0, 0], 0, { thrusters: 4, hOnly: false, analog: { fwd: 0.5 } });
  assert.equal(both.t1, 1, "keys and stick add, never above full power");
  const six = computeCommand(none, [0, 0, 0], 0, { thrusters: 6, analog: { strafe: 1 } });
  assert.deepEqual([six.t1, six.t2, six.t3, six.t4], [1, -1, -1, 1]);
  assert.equal(computeCommand(none, [0, 0, 0], 0, { thrusters: 4, analog: null }).t1, 0);
});
