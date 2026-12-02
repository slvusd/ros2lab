// turnable.js — something the claw can grip and TURN by rolling its wrist: a breaker's handle, a tee on top of a sensor's leg. No DOM, no three.js.
// Grip: the claw is open with the grip point between the jaws and is commanded closed; it stays gripped until the claw is opened again (the jaws cannot close past the handle: `claw_floor`).
// While it is gripped, every change of the wrist turns the turnable by the same angle (the grip point is on the claw's axis). Gripping again later carries on from where it was left,
// so a tee can be turned many times by "grip, roll, let go, roll back, grip ..." (a ratchet), like with a real claw.
import { CLAMP_COMMAND, inJaws } from "./carry.js";
import { WRIST_MAX } from "../../sim/shape.js";

export class Turnable {
  static OPEN_FLOOR = 0.12;                         // the jaws stay at least this open round a gripped handle (a fraction of fully open)
  /** pos(): world [x, y, z (up, 0 = the surface)] of the grip point. limits: [min, max] angle in radians (default: no limit). `r`: how close the middle of the handle must be to the axis. */
  constructor(id, kind, pos, { limits = [-Infinity, Infinity], angle = 0, r = 0.03 } = {}) {
    this.type = "r_turnable"; this.id = id; this.kind = kind; this.pos = pos; this.limits = limits; this.angle0 = angle; this.r = r;
    this.reset();
  }
  reset() { this.angle = this.angle0; this.gripped = false; this.prev_wrist = 0; this.prev_claw = 0; }
  get turns() { return this.angle / (2 * Math.PI); }
  step(rov) {
    const w = rov.wrist || 0;
    if (rov.tool !== "claw") { this.gripped = false; this.prev_wrist = w; this.prev_claw = rov.claw; return; }
    const p = this.pos();
    if (this.gripped) {
      if (rov.claw_target > CLAMP_COMMAND || !inJaws(rov, p, 0.0)) this.gripped = false;        // opened, or pulled away
      else {
        this.angle = Math.max(this.limits[0], Math.min(this.limits[1], this.angle + (w - this.prev_wrist) * WRIST_MAX));
        rov.claw_floor = Math.max(rov.claw_floor, Turnable.OPEN_FLOOR);
      }
    } else if (rov.claw_holder === null && !rov.mission_carry && rov.claw_target <= CLAMP_COMMAND && rov.claw < this.prev_claw - 1e-4 && inJaws(rov, p, Math.min(this.r, 0.03))) {
      this.gripped = true;                                                                        // the claw was closing with the handle between its jaws
      rov.claw_floor = Math.max(rov.claw_floor, Turnable.OPEN_FLOOR);
    }
    this.prev_wrist = w; this.prev_claw = rov.claw;
  }
  state() { const [x, y, z] = this.pos(); return { type: this.type, id: this.id, kind: this.kind, x, y, z, angle: this.angle, gripped: this.gripped }; }
}
