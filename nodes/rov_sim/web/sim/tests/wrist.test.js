// The claw's roll (the "wrist"): the command, the servo, the jaw shape and the jaw test turn with it. Run: node --test nodes/rov_sim/web/
import test from "node:test";
import assert from "node:assert/strict";
import { Rov, WRIST_TIME, WRIST_MAX } from "../physics.js";
import { World, DT } from "../world.js";
import { capsules, JAW_Z } from "../shape.js";
import { inJaws } from "../../missions/common/carry.js";
import { DeviceLink } from "../devicelink.js";

const run = (rov, secs) => { for (let i = 0, n = Math.round(secs / DT); i < n; i++) rov.step(DT); };

test("the wrist servo turns at a fixed speed to the command and stays; Reset puts it back", () => {
  const rov = new Rov({ tool: "claw", buoyancy: 0.0 });
  assert.equal(rov.wrist, 0);
  rov.wrist_target = 1.0; run(rov, WRIST_TIME / 2);
  assert.ok(Math.abs(rov.wrist - 0.5) < 0.02, `after half the time: ${rov.wrist}`);
  run(rov, WRIST_TIME); assert.equal(rov.wrist, 1.0);
  rov.wrist_target = -1.0; run(rov, 3); assert.equal(rov.wrist, -1.0);
  rov.reset(); assert.equal(rov.wrist, 0); assert.equal(rov.state().wrist, 0);
});

test("the page's command path and the micro:bit line both set the wrist (clamped to -1 .. 1)", () => {
  const rov = new Rov({ tool: "claw", buoyancy: 0.0 }), world = new World(rov);
  world.command({ t1: 0, t2: 0, t3: 0, t4: 0, claw: 0, wrist: 0.7 }); assert.equal(rov.wrist_target, 0.7);
  world.command({ t1: 0, t2: 0, t3: 0, t4: 0, claw: 0, wrist: 5 }); assert.equal(rov.wrist_target, 1);
  const link = new DeviceLink(world);
  assert.equal(link.onLine("p:wrist,-0.5", 0), true); assert.equal(rov.wrist_target, -0.5);
});

test("rolled a quarter turn, the open jaws lie one above the other instead of side by side", () => {
  const rov = new Rov({ tool: "claw", buoyancy: 0.0 });
  rov.claw = 1.0; rov.x = 0; rov.y = 0; rov.depth = 2; rov.yaw = 0; rov.pitch = 0;
  const jawTips = () => capsules(rov).filter((c) => c[3] === "claw").slice(2);
  const spread = (axis) => { const v = jawTips().flatMap((c) => [c[0][axis], c[1][axis]]); return Math.max(...v) - Math.min(...v); };
  const side0 = spread(1), high0 = spread(2);
  assert.ok(side0 > 0.1 && high0 < 0.01, `unrolled: ${side0} wide, ${high0} high`);
  rov.wrist = 1.0;
  assert.ok(spread(2) > 0.1 && spread(1) < 0.01, `rolled: ${spread(1)} wide, ${spread(2)} high`);
  assert.ok(Math.abs(WRIST_MAX - Math.PI / 2) < 1e-12);
});

test("a point between the jaws: found when the claw is rolled to match, not when it is across the jaws", () => {
  const rov = new Rov({ tool: "claw", buoyancy: 0.0 });
  rov.claw = 1.0; rov.x = 0; rov.y = 0; rov.depth = 2; rov.yaw = 0; rov.pitch = 0;
  const at = (left, dz) => [0.5, left, -2 + JAW_Z + dz];                          // [x ahead, y left, z up] in the world (the ROV is at the origin, depth 2)
  assert.equal(inJaws(rov, at(0.0, 0.0), 0.0), true, "on the axis");
  assert.equal(inJaws(rov, at(0.04, 0.0), 0.0), true, "beside the axis: between open jaws");
  assert.equal(inJaws(rov, at(0.0, 0.04), 0.0), false, "above the axis: not between jaws that open sideways");
  rov.wrist = 1.0;
  assert.equal(inJaws(rov, at(0.0, 0.04), 0.0), true, "rolled: the jaws now open up and down");
  assert.equal(inJaws(rov, at(0.04, 0.0), 0.0), false);
});

test("the keys and the game controller: , and . are game keys, the command carries the wrist only when it is not 0", async () => {
  const { GAME_KEYS, computeCommand } = await import("../../controls.js");
  const { readPad } = await import("../../gamepad.js");
  assert.ok(GAME_KEYS.has("Comma") && GAME_KEYS.has("Period"));
  assert.equal("wrist" in computeCommand(new Set(), [0, 0, 0], 0), false, "unchanged commands look the same as before");
  assert.equal(computeCommand(new Set(), [0, 0, 0], 0, { wrist: 0.456 }).wrist, 0.46);
  const buttons = Array.from({ length: 17 }, () => ({ value: 0, pressed: false })); buttons[15] = { value: 1, pressed: true };
  assert.equal(readPad({ axes: [0, 0, 0, 0], buttons }).wrist, 1, "d-pad right rolls the claw");
});

test("Alt + mouse is an analog stick: up is forward, a short move is slow, a long one full, the dead zone is nothing, and reverse steers like a car", async () => {
  const { mouseStickFrom, computeCommand, MOUSE_STICK_PX } = await import("../../controls.js");
  assert.equal(mouseStickFrom(2, -3), null, "inside the dead zone");
  const slow = mouseStickFrom(0, -40), fast = mouseStickFrom(0, -MOUSE_STICK_PX - 50);
  assert.ok(slow.fwd > 0 && slow.fwd < 0.4 && fast.fwd === 1, `${slow.fwd} ${fast.fwd}`);
  assert.equal(mouseStickFrom(80, 0).turn > 0, true); assert.equal(mouseStickFrom(80, 0).fwd, 0);
  assert.equal(mouseStickFrom(80, 80).turn < 0, true, "backing up and moving right: the tail goes right, so it turns left");
  const cmd = computeCommand(new Set(), [0, 0, 0], 0, { thrusters: 6, analog: slow });
  assert.ok(cmd.t1 > 0 && cmd.t1 < 0.5 && cmd.t2 === cmd.t1, "a slow push is a small, equal command on both sides");
});

test("Alt + a two-finger swipe slides sideways: the way the fingers move, whichever way the scrolling is set", async () => {
  const { wheelStrafe, computeCommand } = await import("../../controls.js");
  assert.equal(wheelStrafe(50, false), 1); assert.equal(wheelStrafe(-5, false), -0.2); assert.equal(wheelStrafe(0), 0);
  assert.equal(wheelStrafe(-50, true), 1, "natural scrolling: the page's deltaX is the other way round");
  const cmd = computeCommand(new Set(), [0, 0, 0], 0, { thrusters: 6, analog: { fwd: 0, turn: 0, up: 0, strafe: 1 } });
  assert.ok(cmd.t1 !== 0 && cmd.t1 === -cmd.t2, "6 thrusters: sliding right pushes the left and right thrusters opposite ways");
});

test("the keys: Y / M trim the nose (I is the inventory, so it is not a driving key any more); a RANGER page has no H-circuit switch box", async () => {
  const { GAME_KEYS } = await import("../../controls.js");
  assert.ok(GAME_KEYS.has("KeyY") && GAME_KEYS.has("KeyM")); assert.equal(GAME_KEYS.has("KeyI"), false); assert.equal(GAME_KEYS.has("KeyK"), false);
  const { readFileSync } = await import("node:fs");
  const app = readFileSync(new URL("../../app.js", import.meta.url), "utf8");
  assert.match(app, /KeyI.*toggleInventory/, "I opens the inventory");
  assert.match(app, /isRanger[^\n]*switchbox[^\n]*display = "none"/, "RANGER hides the switch box");
});
