// backend-bridge.js — the browser runs the simulation (same code as backend-local.js), and rov_bridge.py connects it to ROS 2.
//   ROS -> page   GET  bridge    Server-Sent Events: {"t1":0.5} {"claw":1} {"tool":"nose"} {"reset":1} ... (one event per ROS message; latched values are replayed on connect)
//   page -> ROS   POST sensors   {depth, heading, imu:{roll,pitch,yaw,gx,gy,gz,ax,ay,az}} about 25 times a second
// Everything else (physics, rings, fish, missions, micro:bit over USB, the keyboard) is the browser version, unchanged.
// A thruster command from ROS and one from the keyboard follow the same rule as always: whichever sends a new value last wins.
import * as local from "./backend-local.js";
export * from "./backend-local.js";
import { clamp } from "./sim/physics.js";

export const name = "sim connected (ROS bridge)";
const SENSOR_MS = 40;

/** One message from ROS -> the sim. Exported so the tests can drive it without a server. */
export function applyRos(msg) {
  const { rov, world } = local;
  for (const [k, v] of Object.entries(msg)) {
    if (k in rov.cmd) rov.set_cmd(k, v);
    else if (k === "claw") rov.claw_target = clamp(Number(v), 0, 1);
    else if (k === "wrist") rov.wrist_target = clamp(Number(v), -1, 1);
    else if (k === "tool") world.setTool(v);
    else if (k === "reset") world.reset();
  }
}

/** What goes back to ROS. */
export function sensors(s) {
  return { depth: s.depth, heading: ((s.yaw * 180 / Math.PI) % 360 + 360) % 360, imu: local.rov.imu() };
}

export function connect(onState) {
  let last = 0;
  local.connect((s) => {
    onState({ ...s, ros: true, joy_topics: [] });
    const now = performance.now();
    if (now - last >= SENSOR_MS) { last = now; fetch("sensors", { method: "POST", body: JSON.stringify(sensors(s)), keepalive: true }).catch(() => {}); }
  });
  const es = new EventSource("bridge");
  es.onmessage = (e) => { try { applyRos(JSON.parse(e.data)); } catch (err) { /* ignore a bad line */ } };
}
