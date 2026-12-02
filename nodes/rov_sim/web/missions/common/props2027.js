// props2027.js — what the 2027 competition props LOOK like, built from three.js shapes (used by the SCOUT and RANGER betas through view2027.js). three.js axes: x ahead, y up, z = -sim y.
// Every builder returns a Group whose origin is the middle of the prop's BASE (what rests on the floor). Sizes in metres.
//
// WHERE THE SIZES COME FROM. The 2027 manuals say what each prop is made of (1/2" PVC, a milk crate, a 5-gallon bucket, corrugated plastic, a #386 U-bolt ...) and give a few sizes
// (the squares, the 8 m rope, the 3.5 cm gap in the panel framework, the 2" numbers). The 2027 props manual is not out yet, so the rest are GUESSES from the 2026 prop building instructions
// and from the real parts (a milk crate is about 33 cm, a 5-gallon bucket 36 cm tall). Change them in SIZE below, in one place.
import { PVC_R, pipe, standard } from "./view3d.js";

export const SIZE = {
  seagrass: { tee: 0.06 },                                              // a 1/2" tee painted brown, pipe cleaners
  crabTrap: { l: 0.30, w: 0.22, h: 0.17 },                              // 1/2" PVC with green plastic mesh on every face, a #386 U-bolt on top
  crate: { w: 0.33, h: 0.28 },                                          // the primary node: a milk crate
  panel: { w: 0.30, h: 0.18 },                                          // corrugated plastic on a 2" pipe (top) and 1/2" pipe
  bucket: { top: 0.145, bottom: 0.125, h: 0.36 },                       // the 5-gallon bucket of the cargo payload
  sensor: { legR: 0.10, legH: 0.16 },                                   // three (RANGER) or four (SCOUT) legs, a 1" body
  generator: { l: 0.32, w: 0.24, h: 0.20 },                             // a 1/2" PVC framework with a 3" port on top
  platform: { w: 0.60, h: 0.12 },                                       // 1/2" PVC and green plastic mesh
};
export const COLORS = { pvc: 0xf2f2ec, corrugated: 0xf6f0d8, mesh: 0x3f9a3f, ubolt: 0xb8c2c8, black: 0x161616, blue: 0x2f6fe0, red: 0xd62d2d, yellow: 0xf2c500, orange: 0xff8a1a, green: 0x31d46b };

// ---------- textures (little canvases; made once and reused)
const cache = new Map();
const tex = (T, key, w, h, draw, repeat = null) => {
  if (!cache.has(key)) {
    const c = document.createElement("canvas"); c.width = w; c.height = h; draw(c.getContext("2d"), w, h);
    const t = new T.CanvasTexture(c); t.anisotropy = 4;
    if (repeat) { t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(...repeat); }
    cache.set(key, t);
  }
  return cache.get(key);
};
/** Corrugated plastic sheeting: pale with the long flutes showing as fine lines. */
export const corrugated = (T, color = COLORS.corrugated) => new T.MeshStandardMaterial({ color, roughness: 0.6, map: tex(T, "flutes", 64, 64, (g, w, h) => { g.fillStyle = "#fff"; g.fillRect(0, 0, w, h); g.strokeStyle = "rgba(0,0,0,.18)"; g.lineWidth = 2; for (let x = 4; x < w; x += 8) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h); g.stroke(); } }, [1, 1]) });
/** Green plastic mesh (see-through, with a fine grid). */
export const meshMaterial = (T) => new T.MeshStandardMaterial({ color: COLORS.mesh, transparent: true, opacity: 0.55, side: T.DoubleSide, roughness: 0.8, map: tex(T, "mesh", 64, 64, (g, w, h) => { g.fillStyle = "#fff"; g.fillRect(0, 0, w, h); g.strokeStyle = "rgba(0,0,0,.55)"; g.lineWidth = 3; for (let i = 0; i <= w; i += 8) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i, h); g.moveTo(0, i); g.lineTo(w, i); g.stroke(); } }, [3, 3]) });
/** A 2" number on a corrugated plate. */
export const numberMaterial = (T, k) => new T.MeshBasicMaterial({ map: tex(T, "n" + k, 64, 64, (g, w, h) => { g.fillStyle = "#f6f2e0"; g.fillRect(0, 0, w, h); g.fillStyle = "#111"; g.font = "bold 48px system-ui, sans-serif"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(String(k), 32, 36); }) });
/** The April tag on the cargo payload's 2" pipe: a black and white pattern. */
export const aprilMaterial = (T) => new T.MeshBasicMaterial({ map: tex(T, "april", 64, 64, (g, w, h) => { g.fillStyle = "#fff"; g.fillRect(0, 0, w, h); g.fillStyle = "#000"; g.fillRect(6, 6, 52, 52); g.fillStyle = "#fff"; g.fillRect(14, 14, 36, 36); let s = 11; for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { s = (s * 16807) % 2147483647; if (s % 2) { g.fillStyle = "#000"; g.fillRect(14 + i * 9, 14 + j * 9, 9, 9); } } }) });
/** A 10 x 10 grid of green (seagrass) and white squares: the seagrass-recovery sheet. `year`: 0 = last year's, 1 = this year's (a few squares different). */
export const gridMaterial = (T, year) => new T.MeshBasicMaterial({ map: tex(T, "grid" + year, 200, 200, (g, w, h) => {
  let s = 7; const rnd = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
  g.fillStyle = "#fff"; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 10; i++) for (let j = 0; j < 10; j++) {
    const base = rnd() < 0.6, flip = rnd() < 0.12;                                                       // (the same sequence for both years: this year differs by the flips)
    g.fillStyle = (year ? base !== flip : base) ? "#2f9e44" : "#ffffff"; g.fillRect(i * 20 + 1, j * 20 + 1, 18, 18);
  }
  g.strokeStyle = "#333"; g.lineWidth = 2; g.strokeRect(1, 1, w - 2, h - 2);
}) });
/** The hurricane on a map with longitude and latitude lines. */
export const mapMaterial = (T) => new T.MeshBasicMaterial({ map: tex(T, "map", 256, 192, (g, w, h) => {
  g.fillStyle = "#cfe6f5"; g.fillRect(0, 0, w, h); g.strokeStyle = "#5a7d94"; g.lineWidth = 1;
  for (let x = 0; x <= w; x += 32) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h); g.stroke(); }
  for (let y = 0; y <= h; y += 32) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); }
  g.fillStyle = "#e8e0c8"; g.fillRect(0, 0, 50, h); g.fillStyle = "#355"; g.font = "10px sans-serif"; g.fillText("150°W", 70, 10); g.fillText("20°N", 2, 100);
  for (let r = 60; r > 8; r -= 10) { g.strokeStyle = `rgba(255,255,255,${0.5 + (60 - r) / 120})`; g.lineWidth = 5; g.beginPath(); g.arc(150, 96, r, r * 0.4, r * 0.4 + 4.6); g.stroke(); }
  g.fillStyle = "#1d4d7a"; g.beginPath(); g.arc(150, 96, 7, 0, 7); g.fill();
}) });
/** The bubble level's face: a circle with a smaller 2 degree circle in the middle. */
export const levelMaterial = (T) => new T.MeshBasicMaterial({ map: tex(T, "level", 64, 64, (g, w, h) => { g.fillStyle = "#e8f6e8"; g.fillRect(0, 0, w, h); g.strokeStyle = "#222"; g.lineWidth = 3; g.beginPath(); g.arc(32, 32, 28, 0, 7); g.stroke(); g.lineWidth = 2; g.beginPath(); g.arc(32, 32, 9, 0, 7); g.stroke(); }) });

// ---------- small parts
const ring = (T, r, color, at = [0, 0, 0]) => { const m = new T.Mesh(new T.TorusGeometry(r, 0.004, 6, 22), standard(T, color, 0.9)); m.rotation.x = Math.PI / 2; m.position.set(...at); return m; };
/** A #386 U-bolt standing on its two nuts, centred at (0, y, 0). */
const uBolt = (T, y) => { const g = new T.Group(); const arc = new T.Mesh(new T.TorusGeometry(0.022, 0.0032, 6, 14, Math.PI), standard(T, COLORS.ubolt, 0.3)); arc.position.y = y + 0.004; g.add(arc); for (const s of [-1, 1]) { const nut = new T.Mesh(new T.CylinderGeometry(0.006, 0.006, 0.006, 6), standard(T, COLORS.ubolt, 0.3)); nut.position.set(s * 0.022, y, 0); g.add(nut); } return g; };
const tube = (T, r, h, mat, open = false, seg = 18) => new T.Mesh(new T.CylinderGeometry(r, r, h, seg, 1, open), mat);
const plate = (T, w, h, d, mat) => new T.Mesh(new T.BoxGeometry(w, h, d), mat);
/** Four legs of a square of 1/2" PVC, or a rectangular frame of pipes: the corners a, b are [x, z], the heights y0 .. y1. */
const frame = (T, hx, hz, y0, y1, mat) => { const g = new T.Group(); for (const [sx, sz] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) g.add(pipe(T, [sx * hx, y0, sz * hz], [sx * hx, y1, sz * hz], PVC_R, mat, 6)); for (const y of [y0, y1]) { for (const sz of [-1, 1]) g.add(pipe(T, [-hx, y, sz * hz], [hx, y, sz * hz], PVC_R, mat, 6)); for (const sx of [-1, 1]) g.add(pipe(T, [sx * hx, y, -hz], [sx * hx, y, hz], PVC_R, mat, 6)); } return g; };

// ---------- the props the ROV carries. ctx: { T, white, ranger }
export const ITEMS = {
  seagrass(c, p) {
    const T = c.T, g = new T.Group(), brown = standard(T, 0x7a4a24);
    g.add(pipe(T, [-0.03, 0.011, 0], [0.03, 0.011, 0], PVC_R, brown)); g.add(pipe(T, [0, 0.011, 0], [0, 0.07, 0], PVC_R, brown));
    let h = 0; for (const ch of p.id) h = (h * 31 + ch.charCodeAt(0)) >>> 0; const rnd = () => { h = (h * 1664525 + 1013904223) >>> 0; return h / 4294967296; };
    for (let i = 0; i < 9; i++) { const a = rnd() * Math.PI * 2, lean = 0.1 + rnd() * 0.35, len = 0.14 + rnd() * 0.10; g.add(pipe(T, [0, 0.07, 0], [Math.sin(a) * Math.sin(lean) * len, 0.07 + Math.cos(lean) * len, Math.cos(a) * Math.sin(lean) * len], 0.004, standard(T, i % 2 ? 0x2f9e44 : 0x4fbf5a, 0.8), 5)); }
    return g;
  },
  seedling(c) {
    const T = c.T, g = new T.Group(), green = standard(T, 0x2fa84a);
    g.add(pipe(T, [-0.03, 0.011, 0], [0.03, 0.011, 0], PVC_R, green)); g.add(pipe(T, [0, 0.011, 0], [0, 0.05, 0], PVC_R, green));
    for (const a of [0, 1.6, 3.2, 4.8]) g.add(pipe(T, [0, 0.05, 0], [Math.sin(a) * 0.05, 0.14, Math.cos(a) * 0.05], 0.004, standard(T, 0x4fbf5a, 0.8), 5));
    return g;
  },
  crab_trap(c) {
    const T = c.T, g = new T.Group(), s = SIZE.crabTrap, pvc = c.white;
    g.add(frame(T, s.l / 2, s.w / 2, 0.006, s.h, pvc));
    const box = plate(T, s.l, s.h - 0.006, s.w, meshMaterial(T)); box.position.y = s.h / 2 + 0.003; g.add(box);                                   // mesh on every face
    const slit = plate(T, 0.05, 0.05, 0.004, standard(T, 0x111111)); slit.position.set(s.l / 2, 0.06, 0); slit.rotation.y = Math.PI / 2; g.add(slit);       // the entrance
    g.add(uBolt(T, s.h));
    return g;
  },
  node(c) {
    const T = c.T, g = new T.Group(), s = SIZE.crate, dark = standard(T, c.ranger ? 0x1d3f7a : 0x161616, 0.8);
    for (const [sx, sz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) for (let k = 0; k < 3; k++) {                                                      // a milk crate: slatted walls and a slatted base
      const slat = plate(T, sx ? 0.012 : s.w, 0.045, sz ? 0.012 : s.w, dark); slat.position.set(sx * s.w / 2, 0.05 + k * 0.085, sz * s.w / 2); g.add(slat);
    }
    for (const [sx, sz] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) { const post = plate(T, 0.03, s.h, 0.03, dark); post.position.set(sx * (s.w / 2 - 0.008), s.h / 2, sz * (s.w / 2 - 0.008)); g.add(post); }
    for (let i = -2; i <= 2; i++) { const bar = plate(T, 0.02, 0.012, s.w, dark); bar.position.set(i * 0.07, 0.008, 0); g.add(bar); }
    g.add(pipe(T, [-0.05, s.h, 0], [-0.05, s.h + 0.07, 0], PVC_R, c.white)); g.add(pipe(T, [-0.05, s.h + 0.07, -0.06], [-0.05, s.h + 0.07, 0.06], PVC_R, c.white));     // the 1/2" handle
    if (c.ranger) { for (const z of [-0.04, 0.04]) { const port = tube(T, 0.0201, 0.16, standard(T, COLORS.yellow, 0.6), true); port.position.set(0.09, 0.2, z); g.add(port); } }   // the connection port: two 1 1/2" pipes
    else { const port = tube(T, 0.0302, 0.20, standard(T, 0xe8e6dc, 0.6), true); port.position.set(0.08, 0.18, 0); g.add(port); }                          // a 2" pipe
    return g;
  },
  pt_sensor(c) {
    const T = c.T, g = new T.Group(), w = c.white, s = SIZE.sensor, n = c.ranger ? 3 : 4;
    const body = tube(T, 0.0302, 0.12, w); body.position.y = 0.10; g.add(body);                                                                      // the 1" body
    const cap = new T.Mesh(new T.SphereGeometry(0.032, 14, 8), standard(T, 0xdad8d0)); cap.position.y = 0.17; g.add(cap);
    const legs = [];
    for (let i = 0; i < n; i++) {
      const a = Math.PI / 2 + i * 2 * Math.PI / n, x = Math.cos(a) * s.legR, z = -Math.sin(a) * s.legR;
      g.add(pipe(T, [0, 0.07, 0], [x, 0.03, z], PVC_R, w, 6));                                                                                        // a strut to the leg
      const rod = tube(T, PVC_R, 1, w, false, 8), tee = new T.Group();
      tee.add(pipe(T, [-0.025, 0, 0], [0.025, 0, 0], PVC_R, standard(T, c.ranger ? 0xe03030 : 0xf2f2ec))); tee.add(pipe(T, [0, -0.02, 0], [0, 0, 0], PVC_R, w));
      g.add(rod); g.add(tee); legs.push({ rod, tee, x, z });
    }
    g.userData.legs = legs;
    if (c.ranger) {                                                                                                                                  // the bubble level on top
      const disc = new T.Mesh(new T.CylinderGeometry(0.045, 0.045, 0.01, 24), levelMaterial(T)); disc.position.y = 0.205; g.add(disc);
      const bubble = new T.Mesh(new T.SphereGeometry(0.008, 10, 8), new T.MeshStandardMaterial({ color: 0x9ad0ff, transparent: true, opacity: 0.85 })); bubble.position.y = 0.215; g.add(bubble); g.userData.bubble = bubble;
    }
    g.add(ring(T, 0.07, 0xe03030, [0, 0.24, 0]));                                                                                                    // the carrying rope
    g.userData.setLegs = (heights, level, yaw) => {                                                                                                  // (called every frame with the sensor's state)
      legs.forEach((l, i) => { const h = s.legH + (heights ? heights[i] : 0); l.rod.scale.y = h; l.rod.position.set(l.x, h / 2, l.z); l.tee.position.set(l.x, h, l.z); l.tee.rotation.y = (heights ? heights[i] : 0) / 0.02 * 2 * Math.PI; });
      if (g.userData.bubble && level) { const K = 0.17, wx = level.gx * K, wy = level.gy * K, c0 = Math.cos(yaw), s0 = Math.sin(yaw); const lx = wx * c0 + wy * s0, ly = -wx * s0 + wy * c0, r = Math.hypot(lx, ly), k = r > 0.03 ? 0.03 / r : 1; g.userData.bubble.position.set(lx * k, 0.215, -ly * k); }
    };
    g.userData.setLegs(null, null, 0);
    return g;
  },
  connector(c) {
    const T = c.T, g = new T.Group(), y = standard(T, COLORS.yellow);
    const holder = tube(T, 0.0151, 0.06, c.white, true); holder.position.y = 0.19; g.add(holder);                                                    // the 1" holder
    g.add(pipe(T, [0, 0, 0], [0, 0.20, 0], PVC_R, c.white)); g.add(pipe(T, [-0.05, 0.21, 0], [0.05, 0.21, 0], PVC_R, y));
    if (c.ranger) g.add(pipe(T, [0.012, 0, 0], [0.012, 0.18, 0], PVC_R, c.white));                                                                   // two 1/2" pipes for the node's two 1 1/2" pipes
    return g;
  },
  solar_panel(c, p) {
    const T = c.T, g = new T.Group(), s = SIZE.panel, damaged = p.id === "panel_old";
    const sheet = plate(T, s.w, s.h, 0.008, corrugated(T, damaged ? 0xe8e4d0 : 0xf6f0d8)); sheet.position.y = s.h / 2 + 0.01; g.add(sheet);        // corrugated plastic, standing on its edge
    for (const sx of [-1, 1]) g.add(pipe(T, [sx * s.w / 2, 0.01, 0], [sx * s.w / 2, s.h + 0.01, 0], PVC_R, c.white, 6));                       // 1/2" pipe down each side
    const top = tube(T, 0.0302, s.w + 0.02, c.white); top.rotation.z = Math.PI / 2; top.position.y = s.h + 0.02; g.add(top);                         // the 2" pipe at the top
    g.add(uBolt(T, s.h + 0.05));
    const cells = plate(T, s.w - 0.03, s.h - 0.03, 0.002, standard(T, 0x24408c, 0.3)); cells.position.set(0, s.h / 2 + 0.01, 0.006); g.add(cells);   // the blue panel face
    if (damaged) { const tape = plate(T, 0.03, 0.005, 0.003, standard(T, 0x050505)); tape.position.set(0.05, s.h / 2 + 0.03, 0.0085); tape.rotation.z = 0.5; g.add(tape); }   // 3 cm x 0.5 cm black tape
    return g;
  },
  payload(c) {
    const T = c.T, g = new T.Group(), s = SIZE.bucket;
    const bucket = new T.Mesh(new T.CylinderGeometry(s.top, s.bottom, s.h, 24, 1, true), standard(T, 0xd8d8d0, 0.6)); bucket.position.y = s.h / 2 + 0.03; g.add(bucket);   // a 5-gallon bucket
    const rim = new T.Mesh(new T.TorusGeometry(s.top, 0.006, 6, 24), standard(T, 0xc8c8c0)); rim.rotation.x = Math.PI / 2; rim.position.y = s.h + 0.03; g.add(rim);
    for (const sz of [-1, 1]) { const fin = plate(T, 0.30, 0.20, 0.006, corrugated(T)); fin.position.set(0, 0.22, sz * (s.top + 0.003)); g.add(fin); }                   // corrugated plastic fins (they can hide the view)
    const pipe2 = tube(T, 0.0302, 0.06, c.white); pipe2.position.y = 0.03; g.add(pipe2);                                                            // the 2" pipe that goes into the docking port
    const tag = new T.Mesh(new T.CircleGeometry(0.028, 16).rotateX(Math.PI / 2), aprilMaterial(T)); tag.position.y = 0.0; g.add(tag);               // the April tag on its end
    g.add(uBolt(T, s.h + 0.03));
    return g;
  },
  sgant(c) {
    const T = c.T, g = new T.Group(), w = c.white;
    g.add(pipe(T, [-0.05, 0.011, 0], [0.05, 0.011, 0], PVC_R, w)); g.add(pipe(T, [0, 0.011, -0.05], [0, 0.011, 0.05], PVC_R, w));                    // the base: 1/2" PVC (two sections go through the slot)
    g.add(pipe(T, [0, 0.011, 0], [0, 0.22, 0], PVC_R, w));
    const lid = new T.Mesh(new T.CylinderGeometry(0.15, 0.15, 0.018, 28, 1, true), standard(T, 0xd8d8d0, 0.5)); lid.position.set(0, 0.25, 0); lid.rotation.z = 0.5; g.add(lid);   // the bucket lid dish
    const dish = new T.Mesh(new T.CircleGeometry(0.15, 28).rotateX(-Math.PI / 2), standard(T, 0xe8e8e0, 0.5)); dish.position.copy(lid.position); dish.rotation.z = 0.5; g.add(dish);
    g.add(ring(T, 0.05, COLORS.yellow, [0, 0.30, 0]));
    return g;
  },
  link(c) { const T = c.T, g = new T.Group(); g.add(pipe(T, [0, 0, 0], [0, 0.20, 0], PVC_R, c.white)); g.add(pipe(T, [-0.04, 0.21, 0], [0.04, 0.21, 0], PVC_R, standard(T, COLORS.yellow))); return g; },
  power_conn(c) { const T = c.T, g = new T.Group(); const t = tube(T, 0.0302, 0.18, c.white); t.position.y = 0.09; g.add(t); g.add(pipe(T, [0, 0.18, 0], [0, 0.26, 0], PVC_R, standard(T, COLORS.red))); g.add(pipe(T, [-0.04, 0.26, 0], [0.04, 0.26, 0], PVC_R, standard(T, COLORS.red))); return g; },
  plug(c) { const T = c.T, g = new T.Group(); const t = tube(T, 0.0302, 0.14, c.white); t.position.y = 0.07; g.add(t); g.add(pipe(T, [0, 0.14, 0], [0, 0.2, 0], PVC_R, standard(T, COLORS.red))); g.add(pipe(T, [-0.04, 0.2, 0], [0.04, 0.2, 0], PVC_R, standard(T, COLORS.red))); return g; },
  tool(c) {
    const T = c.T, g = new T.Group();
    g.add(pipe(T, [-0.14, 0.012, 0], [0.12, 0.012, 0], PVC_R, c.white));                                                                             // a 1/2" PVC handle with a corrugated blade
    const blade = plate(T, 0.10, 0.004, 0.08, corrugated(T)); blade.position.set(0.12, 0.014, 0); g.add(blade);
    g.add(ring(T, 0.06, 0xff3030, [-0.05, 0.12, 0]));
    return g;
  },
  turb_cover(c) { const T = c.T, g = new T.Group(); const cap = tube(T, 0.0445, 0.045, standard(T, 0xd8d8d0)); cap.position.y = 0.022; g.add(cap); g.add(ring(T, 0.06, COLORS.blue, [0, 0.12, 0])); return g; },
  gen_cover(c) { const T = c.T, g = new T.Group(); const sheet = plate(T, 0.22, 0.006, 0.16, corrugated(T)); sheet.position.y = 0.01; g.add(sheet); g.add(pipe(T, [-0.04, 0.01, 0], [-0.04, 0.10, 0], PVC_R, c.white)); g.add(pipe(T, [-0.04, 0.10, -0.05], [-0.04, 0.10, 0.05], PVC_R, c.white)); return g; },
};

// ---------- the fixtures (they stay put). p: the state from the sim
export const FIXTURES = {
  turb_pipe(c, p) {
    const T = c.T, g = new T.Group();
    g.add(pipe(T, [-0.08, 0.011, 0], [0.08, 0.011, 0], PVC_R, c.white));
    const t = new T.Mesh(new T.CylinderGeometry(0.0302, 0.0302, p.height, 16, 1, true), new T.MeshStandardMaterial({ color: 0xf4f0e0, transparent: true, opacity: 0.75 })); t.position.y = p.height / 2 + 0.01; g.add(t);   // milky water in a 2" pipe
    return g;
  },
  generator(c, p) {
    const T = c.T, g = new T.Group(), s = SIZE.generator;
    g.add(frame(T, s.l / 2, s.w / 2, 0.01, s.h, c.white));
    const port = tube(T, 0.0445, 0.06, standard(T, 0x1a1a1a, 0.7), true); port.position.y = p.height - 0.03; g.add(port);                              // the 3" port on top
    return g;
  },
  platform(c, p) {
    const T = c.T, g = new T.Group(), s = SIZE.platform;
    const top = plate(T, s.w, 0.008, s.w, meshMaterial(T)); top.position.y = p.height; g.add(top);
    g.add(frame(T, s.w / 2 - 0.01, s.w / 2 - 0.01, 0.01, p.height, c.white));
    return g;
  },
  breaker(c, p) {
    const T = c.T, g = new T.Group();
    g.add(pipe(T, [0, 0, 0], [0, 0.22, 0], PVC_R, c.white));
    const box = plate(T, 0.07, 0.09, 0.04, standard(T, 0x1a1a1a, 0.6)); box.position.y = 0.22; g.add(box);
    const handle = new T.Group(); handle.position.set(0, 0.25, 0); handle.add(pipe(T, [0, 0, 0], [0.12, 0, 0], 0.0115, standard(T, COLORS.blue))); g.add(handle); g.userData.handle = handle;     // the 1/2" handle turns 90 degrees
    const led = new T.Mesh(new T.SphereGeometry(0.014, 8, 6), new T.MeshStandardMaterial({ color: COLORS.blue, emissive: 0x1a3f9a })); led.position.set(0, 0.28, 0.025); g.add(led); g.userData.led = led;
    return g;
  },
  grid_sheet(c, p) { const T = c.T, g = new T.Group(); const sheet = new T.Mesh(new T.PlaneGeometry(0.40, 0.40).rotateX(-Math.PI / 2), gridMaterial(T, 1)); sheet.position.y = 0.006; g.add(sheet); return g; },
  poster(c, p) {                                                                                                                                     // a board on the deck: last year's seagrass image, or the hurricane map
    const T = c.T, g = new T.Group();
    const board = new T.Mesh(new T.PlaneGeometry(0.5, p.which === "map" ? 0.375 : 0.5), p.which === "map" ? mapMaterial(T) : gridMaterial(T, 0)); board.position.y = 0.25; board.rotation.y = Math.PI / 2; g.add(board);
    g.add(pipe(T, [0, 0, -0.2], [0, 0.25, -0.2], PVC_R, c.white)); g.add(pipe(T, [0, 0, 0.2], [0, 0.25, 0.2], PVC_R, c.white));
    return g;
  },
};

// ---------- the ports the props go into. p: { kind, height }
export const PORTS = {
  dock(c, p) {                                                                                                                                       // 4" pipe on a 1/2" PVC base, a camera looking up inside
    const T = c.T, g = new T.Group(), t = tube(T, 0.0508, p.height, standard(T, 0x1a1a1a, 0.7), true); t.position.y = p.height / 2 + 0.02; g.add(t);
    g.add(frame(T, 0.15, 0.15, 0.011, 0.011, c.white));
    const lens = new T.Mesh(new T.CylinderGeometry(0.012, 0.012, 0.02, 10), standard(T, 0x111111)); lens.position.y = 0.05; g.add(lens);
    return g;
  },
  mast(c, p) {                                                                                                                                       // the SGANT port: 1/2" PVC holding corrugated plastic with a slot
    const T = c.T, g = new T.Group();
    for (const [sx, sz] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) g.add(pipe(T, [sx * 0.14, 0, sz * 0.10], [sx * 0.14, p.height, sz * 0.10], PVC_R, c.white));
    const sheet = plate(T, 0.30, 0.008, 0.22, corrugated(T)); sheet.position.y = p.height; g.add(sheet);
    const slot = plate(T, 0.11, 0.01, 0.015, standard(T, 0x111111)); slot.position.y = p.height + 0.002; g.add(slot);
    return g;
  },
  socket(c, p) {                                                                                                                                     // the 3" main power socket, a green LED beside it
    const T = c.T, g = new T.Group(), t = tube(T, 0.0445, p.height, standard(T, 0xe8e6dc, 0.6), true); t.position.y = p.height / 2 + 0.01; g.add(t);
    g.add(pipe(T, [-0.08, 0.011, 0], [0.08, 0.011, 0], PVC_R, c.white));
    const led = new T.Mesh(new T.SphereGeometry(0.012, 8, 6), new T.MeshStandardMaterial({ color: COLORS.green, emissive: 0x0a6a2a })); led.position.set(0.07, 0.05, 0); g.add(led); g.userData.led = led;
    return g;
  },
  linkport(c, p) { const T = c.T, g = new T.Group(), t = tube(T, 0.0215, p.height, standard(T, COLORS.yellow, 0.6), true); t.position.y = p.height / 2 + 0.01; g.add(t); g.add(pipe(T, [-0.06, 0.011, 0], [0.06, 0.011, 0], PVC_R, c.white)); return g; },
};

/** The marked squares of the pool floor. kind: "paint" (a painted square), "square" (a 1/2" PVC square painted a colour), "rails" (the solar panel framework: two parallel pipes 3.5 cm apart). */
export function zone(c, p) {
  const T = c.T, g = new T.Group(), h = p.half;
  if (p.kind === "paint") { const patch = new T.Mesh(new T.BoxGeometry(2 * h, 0.006, 2 * h), standard(T, p.color, 0.9)); patch.position.y = 0.004; g.add(patch); }
  else if (p.kind === "rails") { for (const z of [-0.0175, 0.0175]) g.add(pipe(T, [-h, 0.011, z], [h, 0.011, z], PVC_R, c.white)); for (const x of [-h, h]) g.add(pipe(T, [x, 0.011, -0.0175], [x, 0.011, 0.0175], PVC_R, c.white)); }
  else {
    const m = standard(T, p.color), k = [[-h, -h], [h, -h], [h, h], [-h, h]];
    for (let i = 0; i < 4; i++) { const a = k[i], b = k[(i + 1) % 4]; g.add(pipe(T, [a[0], 0.011, a[1]], [b[0], 0.011, b[1]], PVC_R, m)); }
    for (const [x, z] of k) { const e = new T.Mesh(new T.SphereGeometry(PVC_R * 1.4, 8, 6), c.white); e.position.set(x, 0.011, z); g.add(e); }       // an elbow in each corner
  }
  return g;
}
/** The 8 m transect rope with its ten numbers on corrugated plates. */
export function survey(c, p) {
  const T = c.T, g = new T.Group();
  g.add(pipe(T, [0, 0.012, 0], [-p.length, 0.012, 0], 0.004, standard(T, 0xcccc66, 0.9), 5));
  const plates = [];
  for (let k = 0; k < p.n; k++) {
    const m = new T.Mesh(new T.PlaneGeometry(0.15, 0.15).rotateX(-Math.PI / 2), numberMaterial(T, k)); m.position.set(-k * p.length / (p.n - 1), 0.02, 0); g.add(m); plates.push(m);
  }
  g.userData.plates = plates;
  return g;
}
