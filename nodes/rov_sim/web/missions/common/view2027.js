// view2027.js — draws the 2027 missions' pool from the sim's state: the props (props2027.js), the marked squares, the ports, the cables, the fixtures, the transect, the crew's table and
// the floor plaques. The page loads it through scout2027beta/props3d.js or ranger2027beta/props3d.js (which say whether it is the RANGER pool and where the plaques are).
// three.js axes: x ahead, y up, z = -sim y. Items are built once (a Group whose origin is the middle of the prop's base) and moved with the state.
import { PVC_R, pipe, standard } from "./view3d.js";
import { ITEMS, FIXTURES, PORTS, zone, survey } from "./props2027.js";
import { makePlaque } from "./plaquesView.js";

export class View2027 {
  /** o: { ranger: bool, plaques: () => [{ x, y, task, title, text, real, points }] } */
  constructor(scene, THREE, o = {}) {
    this.scene = scene; this.T = THREE; this.o = o;
    this.c = { T: THREE, white: standard(THREE, 0xf2f2ec), ranger: !!o.ranger };
    this.items = new Map(); this.zones = new Map(); this.ports = new Map(); this.cables = new Map(); this.fixtures = new Map(); this.survey = null; this.deck = null;
    this.labelsOn = false; this.hasLabels = !!o.plaques; this.plaques = null;
  }

  build(p) {
    const f = ITEMS[p.kind];
    const g = f ? f(this.c, p) : new this.T.Mesh(new this.T.BoxGeometry(0.1, 0.1, 0.1), standard(this.T, 0xcccccc));          // (unknown kind: a plain box)
    g.rotation.order = "YXZ";                                                                                                 // yaw first, then a roll about the item's own x axis (a claw's wrist)
    this.scene.add(g);
    return g;
  }
  buildCable(p) {
    const T = this.T, geo = new T.BufferGeometry();
    geo.setAttribute("position", new T.BufferAttribute(new Float32Array(160 * 3), 3));
    geo.setDrawRange(0, 0);
    const line = new T.Line(geo, new T.LineBasicMaterial({ color: 0xf2c500 }));
    line.frustumCulled = false;
    this.scene.add(line);
    return line;
  }
  buildDeck(m) {
    const T = this.T, d = m.deck, g = new T.Mesh(new T.BoxGeometry(d[1] - d[0], 0.05, d[3] - d[2]), standard(T, 0xb8c2c8, 0.8));
    g.position.set((d[0] + d[1]) / 2, 0.035, -(d[2] + d[3]) / 2);
    this.scene.add(g);
    return g;
  }

  /** The floor plaques (key P / the Labels button). */
  setLabels(on, floorAt = () => 3) {
    this.labelsOn = on;
    if (on && !this.plaques && this.o.plaques) {
      this.plaques = this.o.plaques().map((p) => { const mesh = makePlaque(this.T, p); mesh.position.set(p.x, -floorAt(p.x, -p.y) + 0.02, -p.y); this.scene.add(mesh); return mesh; });
    }
    for (const m of this.plaques || []) m.visible = on;
  }

  update(list, dt, t, floorAt = () => 3) {
    const mission = (list || []).find((p) => p.type === "mission");
    if (mission && mission.deck && !this.deck) this.deck = this.buildDeck(mission);
    for (const p of list || []) {
      if (p.type === "m_item") {
        let g = this.items.get(p.id);
        if (!g) { g = this.build(p); this.items.set(p.id, g); }
        g.position.set(p.x, p.mode === "deck" ? 0.06 : -p.depth, -p.y);
        g.rotation.y = p.yaw; g.rotation.x = (p.roll || 0) * Math.PI / 2;
        if (g.userData.setLegs) g.userData.setLegs(p.level ? p.level.heights : null, p.level, p.yaw);
      } else if (p.type === "m_zone") {
        let g = this.zones.get(p.id);
        if (!g) { g = zone(this.c, p); this.scene.add(g); this.zones.set(p.id, g); }
        g.position.set(p.x, -floorAt(p.x, -p.y), -p.y);
      } else if (p.type === "m_port") {
        if (p.owner || !PORTS[p.kind]) continue;                                                // (the node's and the generator's ports are part of their drawings)
        let g = this.ports.get(p.id);
        if (!g) { g = PORTS[p.kind](this.c, p); this.scene.add(g); this.ports.set(p.id, g); }
        g.position.set(p.x, -floorAt(p.x, -p.y), -p.y);
        if (g.userData.led) { const plug = (list || []).find((q) => q.type === "m_item" && q.id === "plug"); g.userData.led.visible = !!plug && Math.hypot(plug.x - p.x, plug.y - p.y) < 0.1; }    // the green LED: the plug is in
      } else if (p.type === "m_cable") {
        let line = this.cables.get(p.id);
        if (!line) { line = this.buildCable(p); this.cables.set(p.id, line); }
        const a = line.geometry.attributes.position, n = Math.min(p.pts.length, 160);
        for (let i = 0; i < n; i++) { const q = p.pts[p.pts.length - n + i]; a.setXYZ(i, q[0], Math.max(q[2], -floorAt(q[0], -q[1]) + 0.012), -q[1]); }
        a.needsUpdate = true; line.geometry.setDrawRange(0, n);
      } else if (p.type === "r_fixture") {
        let g = this.fixtures.get(p.id);
        if (!g) { const f = FIXTURES[p.kind]; if (!f) continue; g = f(this.c, p); this.scene.add(g); this.fixtures.set(p.id, g); }
        g.position.set(p.x, p.deck ? 0.06 : -floorAt(p.x, -p.y), -p.y);
        if (g.userData.handle) g.userData.handle.rotation.y = -(p.angle || 0);                      // the breaker's handle, turned by the claw
        if (g.userData.led && p.kind === "breaker") g.userData.led.visible = !!p.on;               // its blue LED is on while the breaker is on
      } else if (p.type === "r_survey") {
        if (!this.survey) this.survey = survey(this.c, p), this.scene.add(this.survey);
        this.survey.position.set(p.x, -floorAt(p.x - p.length / 2, -p.y), -p.y);
        this.survey.userData.plates.forEach((m, k) => m.material.color.setHex(p.seen.includes(k) ? 0x9bf2ab : 0xffffff));
      }
    }
  }
}
