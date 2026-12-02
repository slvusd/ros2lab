// items.js — the props of the 2027 RANGER BETA mission. Most are the SCOUT beta's (scout2027beta/items.js); these are the ones only RANGER has. Materials and carrying handles are the
// manual's; the exact sizes are GUESSES (no props manual yet).
import { floorAt } from "../../sim/physics.js";
import { Turnable } from "../common/turnable.js";
import { inJaws } from "../common/carry.js";
import { ASSIST, at } from "./layout.js";
import { prop, PtSensor } from "../scout2027beta/items.js";
export { Zone, Port, standing, Seagrass, Seedling, CrabTrap, PrimaryNode, Connector, SolarPanel, Payload, Sgant } from "../scout2027beta/items.js";

const loop = (up, r) => ({ id: "loop", up, r, kind: "loop" }), body = (up, r) => ({ id: "body", up, r, kind: "claw" });

/** Something that starts sitting on a fixture (a platform, a pipe): its base rests that high while it is over the fixture. */
const onStand = (Base) => class extends Base {
  constructor(id, label, scoreId, spot, stand) { super(id, label, scoreId, spot); this.stand = stand; this.reset(); }
  rest_depth(x, y) { const f = floorAt(x, y) ?? 3; return this.stand && this.stand.holds(x, y) ? f - this.stand.height : f; }
};
export const TurbCover = onStand(prop("turb_cover", 0.05, 0.05, [loop(0.12, 0.09), body(0.03, 0.04)]));     // a 3" end cap with a rope, over the turbidity sample's 2" pipe
export const GenCover = onStand(prop("gen_cover", 0.12, 0.03, [loop(0.10, 0.09), body(0.02, 0.05)]));       // corrugated plastic with a 1/2" handle, tied by a rope, over the generator's 3" port
export class RangerSensor extends onStand(PtSensor) {                                                       // the pressure and tilt sensor: starts on its platform; three legs with a tee each
  /** The claw round a leg's tee must not shove the sensor away. */
  _collide(rov, dt) {
    if (rov.tool === "claw" && this.legs && [0, 1, 2].some((i) => inJaws(rov, this.legs.top(i), 0.0))) return;
    super._collide(rov, dt);
  }
  state() { return { ...super.state(), level: this.legs ? this.legs.level() : null }; }
}
export const PowerConnector = prop("power_conn", 0.05, 0.12, [loop(0.22, 0.09), body(0.10, 0.04)]);         // the node's 2" power connector (in the real one it starts in the milk crate)
export const Plug = prop("plug", 0.05, 0.12, [loop(0.20, 0.09), body(0.08, 0.04)]);                         // the 2" main power plug
export const Link = prop("link", 0.04, 0.10, [loop(0.21, 0.08), body(0.10, 0.03)]);                         // the SGANT's power and communications link: 1/2" PVC on a 1 m cable
export const Tool = class extends prop("tool", 0.08, 0.04, [loop(0.12, 0.10), body(0.03, 0.05)]) { static SINK = 0.25; };   // the dropped tool: negatively buoyant, sinks faster than the other props

/** A fixture of the pool (a platform, a pipe, the generator ...): drawn by the page, and it can say whether (x, y) is over it. */
export class Fixture {
  /** spot: wall-relative [u, v], or, with `world`, the world [x, y] itself (something standing on the deck). `which` and `yaw` are for the page. */
  constructor(id, kind, spot, { height = 0, half = 0.1, world = false, which = "" } = {}) { this.type = "r_fixture"; this.id = id; this.kind = kind; this.spot = spot; this.height = height; this.half = half; this.world = world; this.which = which; }
  centre() { return this.world ? this.spot : at(...this.spot); }
  holds(x, y) { const [cx, cy] = this.centre(); return Math.hypot(x - cx, y - cy) <= this.half; }
  reset() {} step() {}
  state() { const [x, y] = this.centre(); return { type: this.type, id: this.id, kind: this.kind, x, y, height: this.height, half: this.half, deck: this.world, which: this.which }; }
}

/** The solar array's breaker: a 1/2" handle that the CLAW grips and turns a quarter turn with the wrist (on = 0, off = 90 degrees). */
export class Breaker extends Turnable {
  static HANDLE_UP = 0.25;
  constructor(id, spot) {
    super(id, "breaker", () => { const [x, y] = at(...spot); return [x, y, -(floorAt(x, y) ?? 3) + Breaker.HANDLE_UP]; }, { limits: [0, Math.PI / 2] });
    this.spot = spot; this.height = Breaker.HANDLE_UP; this.half = 0.1;
  }
  get on() { return this.angle < 0.25; }                  // handle back where it started
  get off() { return this.angle > Math.PI / 2 - 0.25; }   // turned (nearly) the whole quarter turn
  centre() { return at(...this.spot); }
  holds() { return false; }
  state() { const [x, y] = this.centre(); return { ...super.state(), type: "r_fixture", kind: "breaker", x, y, height: this.height, half: this.half, on: this.on, off: this.off }; }
}

/** The pressure and tilt sensor's three legs. Each leg has a tee on top: the claw grips it and rolls the wrist to screw the leg up or down (a 3/8" bolt in a nut). The real thread moves only
 *  about 1.6 mm a turn; here PITCH is 2 cm a turn so that a few ratchets level it. The sensor is level when its tilt is within 2 degrees (the bubble inside the circle). */
export class SensorLegs {
  static R = 0.10; static PITCH = 0.02; static TOP = 0.16; static START = [0.012, 0.0, 0.026]; static MAX_H = 0.07; static LEVEL_DEG = 2.0;
  constructor(sensor) {
    this.sensor = sensor; sensor.legs = this;
    const C = SensorLegs;
    this.legs = [0, 1, 2].map((i) => new Turnable(`leg${i}`, "leg_tee", () => this.top(i), { limits: [-C.START[i] / C.PITCH * 2 * Math.PI, (C.MAX_H - C.START[i]) / C.PITCH * 2 * Math.PI], r: 0.03 }));
  }
  angleOf(i) { return this.sensor.yaw + Math.PI / 2 + i * 2 * Math.PI / 3; }
  height(i) { return SensorLegs.START[i] + this.legs[i].angle / (2 * Math.PI) * SensorLegs.PITCH; }
  /** World [x, y, z up] of the top of leg i's tee. */
  top(i) { const a = this.angleOf(i), s = this.sensor; return [s.x + SensorLegs.R * Math.cos(a), s.y + SensorLegs.R * Math.sin(a), -s.depth + SensorLegs.TOP + this.height(i)]; }
  /** The tilt of the plane through the three leg ends: { deg, gx, gy } (gx, gy: how much higher the sensor is per metre to the east / north: the bubble moves towards the high side). */
  level() {
    const p = [0, 1, 2].map((i) => { const a = this.angleOf(i); return [SensorLegs.R * Math.cos(a), SensorLegs.R * Math.sin(a), this.height(i)]; });
    const u = [p[1][0] - p[0][0], p[1][1] - p[0][1], p[1][2] - p[0][2]], v = [p[2][0] - p[0][0], p[2][1] - p[0][1], p[2][2] - p[0][2]];
    const nx = u[1] * v[2] - u[2] * v[1], ny = u[2] * v[0] - u[0] * v[2], nz = u[0] * v[1] - u[1] * v[0];
    const gx = -nx / nz, gy = -ny / nz;
    return { deg: Math.atan(Math.hypot(gx, gy)) * 180 / Math.PI, gx, gy, heights: [0, 1, 2].map((i) => this.height(i)) };
  }
}

/** The 8 m transect rope with ten numbers (0 to 9) along it. A number counts as seen when the ROV is close to it (the judge has to be able to read it on the camera). */
export class Survey {
  static LENGTH = 8.0; static N = 10; static NEAR = 0.8; static ALT = 1.3;
  constructor(spot) { this.type = "r_survey"; this.spot = spot; this.reset(); }
  reset() { this.seen = new Set(); }
  start() { return at(...this.spot); }
  at(k) { const [x, y] = this.start(); return [x - k * Survey.LENGTH / (Survey.N - 1), y]; }
  step(rov) {
    const f = floorAt(rov.x, rov.y) ?? 3;
    if (f - rov.depth > Survey.ALT) return;
    for (let k = 0; k < Survey.N; k++) { const p = this.at(k); if (Math.hypot(rov.x - p[0], rov.y - p[1]) <= Survey.NEAR) this.seen.add(k); }
  }
  state() { const [x, y] = this.start(); return { type: this.type, x, y, length: Survey.LENGTH, n: Survey.N, seen: [...this.seen] }; }
}
