// The 2027 missions' pool: the floor plan (nothing overlaps, the manual's distances hold, every plaque is clear and beside its task) and the drawing (built with the real three.js).
// Run: node --test nodes/rov_sim/web/missions/
import test from "node:test";
import assert from "node:assert/strict";
import * as THREE from "../../../vendor/three.module.min.js";
import { Rov, setPool, POOL_WATER } from "../../../sim/physics.js";
import { plaqueHits, PLAQUE_ACROSS, PLAQUE_ALONG } from "../plaques.js";

// a fake canvas: the textures are drawn into nothing
const ctx = new Proxy({}, { get: (t, k) => (k === "measureText" ? () => ({ width: 10 }) : () => {}), set: () => true });
globalThis.document = { createElement: () => ({ width: 0, height: 0, getContext: () => ctx }) };

const MISSIONS = [
  { name: "scout2027beta", pool: [1, 2, 2], tasks: 6 },
  { name: "ranger2027beta", pool: [2, 2, 4], tasks: 11 },
];
async function load(name, pool) {
  setPool(...pool);
  const L = await import(`../../${name}/layout.js`), P = await import(`../../${name}/plaques.js`), M = await import(`../../${name}/${name}.js`), V = await import(`../../${name}/props3d.js`);
  return { L, P, M, V };
}
const rect = (L, f) => { const [x, y] = L.at(f.u, f.v); return { x, y, hx: f.hu, hy: f.hv }; };

for (const { name, pool, tasks } of MISSIONS) {
  test(`${name}: the floor plan: nothing touches, everything is in the pool, the manual's distances hold`, async () => {
    const { L } = await load(name, pool);
    const main = POOL_WATER.reduce((a, b) => (b[4] > a[4] ? b : a));
    const R = L.FOOTPRINTS.map((f) => ({ id: f.id, ...rect(L, f) })), attached = (L.ATTACHED || []).map((p) => p.join());
    for (const r of R) assert.ok(r.x - r.hx >= main[0] + 0.2 && r.x + r.hx <= main[1] - 0.2 && r.y - r.hy >= main[2] + 0.2 && r.y + r.hy <= main[3] - 0.2, `${r.id} is inside the pool`);
    for (let i = 0; i < R.length; i++) for (let j = i + 1; j < R.length; j++) {
      const a = R[i], b = R[j]; if (attached.includes(a.id + "," + b.id) || attached.includes(b.id + "," + a.id)) continue;
      const gapX = Math.abs(a.x - b.x) - a.hx - b.hx, gapY = Math.abs(a.y - b.y) - a.hy - b.hy;
      assert.ok(Math.max(gapX, gapY) >= 0.15, `${a.id} and ${b.id} are too close (${Math.max(gapX, gapY).toFixed(2)} m)`);
    }
    for (const [a, b, most] of L.MAX_GAPS) {
      const A = R.find((r) => r.id === a), B = R.find((r) => r.id === b);
      const gap = Math.hypot(Math.max(Math.abs(A.x - B.x) - A.hx - B.hx, 0), Math.max(Math.abs(A.y - B.y) - A.hy - B.hy, 0));
      assert.ok(gap <= most, `${a} and ${b} are ${gap.toFixed(2)} m apart: the manual says within ${most} m`);
    }
  });

  test(`${name}: a plaque beside every task, on the floor tiles, clear of the props and of each other`, async () => {
    const { L, P } = await load(name, pool);
    const list = P.placed(), feet = L.FOOTPRINTS.map((f) => rect(L, f));
    assert.equal(list.length, tasks);
    for (const p of list) {
      assert.ok(p.title && p.text && p.real && p.task, `${p.id} has all its words`);
      assert.ok(Math.hypot(p.x - p.wantX, p.y - p.wantY) <= 1.3, `${p.id} is ${Math.hypot(p.x - p.wantX, p.y - p.wantY).toFixed(2)} m from its task`);
      for (const f of feet) assert.equal(plaqueHits(p.x, p.y, f, 0.0), false, `${p.id} covers ${f.hx}`);
      assert.ok(Math.abs(((p.x - 0.25) / 0.5) - Math.round((p.x - 0.25) / 0.5)) < 1e-9, `${p.id} is on the tile grid (x)`);
    }
    for (let i = 0; i < list.length; i++) for (let j = i + 1; j < list.length; j++) assert.ok(Math.abs(list[i].x - list[j].x) >= PLAQUE_ACROSS - 1e-9 || Math.abs(list[i].y - list[j].y) >= PLAQUE_ALONG - 1e-9, `${list[i].id} and ${list[j].id} overlap`);
  });

  test(`${name}: every prop and fixture can be drawn with three.js, the plaques too, as the mission runs`, async () => {
    const { M, V } = await load(name, pool);
    const rov = new Rov({ tool: "claw", buoyancy: 0.0 }), m = M.addTo(rov);
    const scene = new THREE.Scene(), view = new V.MissionView(scene, THREE);
    assert.equal(view.hasLabels, true);
    const floorAt = () => pool[2];
    for (let i = 0; i < 30; i++) rov.step(1 / 60);
    const props = rov.state().props;
    view.update(props, 1 / 60, 0, floorAt);
    view.setLabels(true, floorAt); assert.equal(view.labelsOn, true); assert.equal(view.plaques.length, tasks);
    const items = props.filter((p) => p.type === "m_item");
    assert.equal(view.items.size, items.length); assert.ok(items.length >= 10);
    for (const p of items) assert.ok(view.items.get(p.id).children.length >= 2, `${p.id} (${p.kind}) is a real model, not a placeholder box`);
    assert.ok(view.zones.size >= 5);
    if (name === "ranger2027beta") {
      assert.ok(view.fixtures.size >= 7 && view.survey, "the fixtures, the sheet, the posters and the transect");
      assert.ok(view.items.get("ptsensor").userData.bubble && view.items.get("ptsensor").userData.legs.length === 3, "the level and three legs");
      view.update(props.map((p) => (p.id === "ptsensor" ? { ...p, level: { gx: 0.1, gy: -0.05, heights: [0.01, 0.02, 0.0] } } : p)), 1 / 60, 0, floorAt);   // (it moves the bubble and the legs)
    } else assert.equal(view.items.get("ptsensor").userData.legs.length, 4);
    view.setLabels(false); assert.ok(view.plaques.every((q) => !q.visible));
  });
}
