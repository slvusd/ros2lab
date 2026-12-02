// props3d.js — draws the 2027 RANGER BETA pool: the shared 2027 view (common/view2027.js) with the RANGER floor plaques (plaques.js). three.js axes: x ahead, y up, z = -sim y.
import { View2027 } from "../common/view2027.js";
import { placed } from "./plaques.js";

export class MissionView extends View2027 {
  constructor(scene, THREE) { super(scene, THREE, { ranger: true, plaques: placed }); }
}
