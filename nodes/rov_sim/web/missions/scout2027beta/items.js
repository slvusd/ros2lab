// items.js — the props of the 2027 SCOUT BETA mission. The materials and the carrying handles are the manual's (U-bolts on the crab traps and panels, a handle on the node, rope on the sensor
// and the cargo ...); the exact sizes are GUESSES (no props manual yet). Each is a Carryable (a loop / handle for the nose, a body for the claw) so the carry rules are the 2026 mission's.
// Items that start on the deck ("the surface, side of the pool") are in the crew's inventory (I at the stairs).
import { Carryable } from "../common/carry.js";
import { ASSIST, at } from "./layout.js";
import { floorAt } from "../../sim/physics.js";
const A = (r) => r * ASSIST;

/** A class of carryable prop. `catches`: [{ id, up, r, kind }] (r is made a little bigger by ASSIST). */
export function prop(kind, RADIUS, BODY_HIGH, catches) {
  return class extends Carryable {
    static RADIUS = RADIUS; static BODY_HIGH = BODY_HIGH; static KIND = kind;
    /** spot: [u, v] where it starts on the pool floor, or null to start on the deck. scoreId: set when it is worth points on the deck. */
    constructor(id, label, scoreId, spot = null, yaw = 0) {
      const p = spot ? at(...spot) : [null, null];
      super(id, kind, p[0], p[1], catches.map((c) => ({ ...c, r: A(c.r) })), yaw);
      this.label = label; this.scoreId = scoreId;
    }
  };
}
const loop = (up, r) => ({ id: "loop", up, r, kind: "loop" }), body = (up, r) => ({ id: "body", up, r, kind: "claw" });

export const Seagrass = prop("seagrass", 0.06, 0.15, [{ id: "blades", up: 0.20, r: 0.11, kind: "branch" }, body(0.03, 0.04)]);   // a 1/2" tee painted brown with green pipe cleaners
export const Seedling = prop("seedling", 0.04, 0.10, [{ id: "leaves", up: 0.14, r: 0.09, kind: "branch" }, body(0.03, 0.035)]);   // a 1/2" tee painted green with green pipe cleaners
export const CrabTrap = prop("crab_trap", 0.15, 0.20, [loop(0.20, 0.09), body(0.08, 0.05)]);                                  // 1/2" PVC with green mesh, a #386 U-bolt on top (new and old are identical)
export const PrimaryNode = prop("node", 0.165, 0.35, [loop(0.35, 0.11), body(0.12, 0.05)]);                                    // a milk crate with PVC; a 1/2" handle; a 2" PVC connection port on top
export const PtSensor = prop("pt_sensor", 0.08, 0.20, [loop(0.24, 0.10), body(0.08, 0.04)]);                                  // 1/2" and 1" PVC with four legs; rope to carry it
export const Connector = prop("connector", 0.04, 0.10, [loop(0.21, 0.08), body(0.10, 0.03)]);                                 // a 1/2" PVC connector (in a 1" holder), 2 m of rope to the sensor
export const SolarPanel = prop("solar_panel", 0.15, 0.20, [loop(0.26, 0.09), body(0.10, 0.05)]);                              // a panel with a 2" pipe at the top and a #386 U-bolt; the OLD one is damaged
export const Payload = prop("payload", 0.145, 0.36, [loop(0.42, 0.10), body(0.20, 0.05)]);                                     // 3" and 1/2" PVC with rope
export const Sgant = prop("sgant", 0.06, 0.20, [loop(0.30, 0.09), body(0.10, 0.03)]);                                         // 1/2" PVC and a 2-gallon bucket lid: the Space to Ground ANTenna

/** A square marked on the pool floor (`kind`: "paint" a painted square, "square" a PVC-pipe square, "rails" two parallel pipes). */
export class Zone {
  constructor(id, spot, color, half, kind = "square") { this.type = "m_zone"; this.id = id; this.spot = spot; this.color = color; this.half = half; this.kind = kind; }
  centre() { return at(...this.spot); }
  /** Is a base of half-width `half` centred at (x, y) inside the square (a little forgiving)? */
  holds(x, y, half = 0.08) { const [cx, cy] = this.centre(), room = this.half - half + 0.03 * ASSIST; return Math.abs(x - cx) <= room && Math.abs(y - cy) <= room; }
  reset() {} step() {}
  state() { const [x, y] = this.centre(); return { type: this.type, id: this.id, x, y, half: this.half, color: this.color, kind: this.kind }; }
}
/** A prop that is standing still in a zone: on the floor, not carried. */
export const standing = (item, zone, half) => item.mode === "floor" && !item.held && zone.holds(item.x, item.y, half);

/** A port something is lowered into and stays: the SGANT port, the docking bay, the connection port on the primary node (`owner`: it moves with the node). `reach`: the item's base must
 *  be lowered to within this height of the floor; `seat`: the height its base ends up at. */
export class Port {
  constructor(id, kind, spot, { radius, reach, seat, height, owner = null, stuckTo = kind }) {
    this.type = "m_port"; this.id = id; this.kind = kind; this.spot = spot; this.owner = owner; this.item = null;
    this.enabled = null;                                                        // optional: a function that says whether the port can take anything now (a cover is off ...)
    this.radius = radius * ASSIST; this.reach = reach; this.seat = seat; this.height = height; this.stuckTo = stuckTo;
  }
  port() { return this.owner ? [this.owner.x, this.owner.y] : at(...this.spot); }
  reset() { this.item = null; }
  step(rov, dt, item) {
    if (!item || item.stuck_to || item.mode !== "held") return;
    if (this.enabled && !this.enabled()) return;
    if (this.owner && this.owner.mode !== "floor") return;                       // (the node has to be down on the floor)
    const [px, py] = this.port(), f = floorAt(px, py) ?? 3;
    if (Math.hypot(item.x - px, item.y - py) <= this.radius && item.depth >= f - this.reach) {
      this.item = item.id; item.stuck_to = this.stuckTo;
      item.x = px; item.y = py; item.depth = f - this.seat; item.supported = true;
    }
  }
  state() { const [x, y] = this.port(); return { type: this.type, id: this.id, kind: this.kind, x, y, height: this.height, item: this.item, owner: !!this.owner }; }
}
