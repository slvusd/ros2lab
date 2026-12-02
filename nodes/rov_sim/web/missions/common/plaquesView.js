// plaquesView.js — draws the floor plaques of plaques.js: one canvas texture per plaque (task, title, what to do, the real-world thing). three.js axes: x ahead, y up, z = -sim y.
import { PLAQUE_ACROSS, PLAQUE_ALONG } from "./plaques.js";

/** One plaque's mesh. p: { task, title, text, real, points? }. */
export function makePlaque(T, p) {
  const c = document.createElement("canvas"); c.width = 768; c.height = 384;
  const g = c.getContext("2d");
  g.fillStyle = "#0d3b4f"; g.fillRect(0, 0, 768, 384); g.strokeStyle = "#f2c500"; g.lineWidth = 10; g.strokeRect(8, 8, 752, 368);
  const wrap = (text, x, y, maxW, lh, font, color) => {
    g.font = font; g.fillStyle = color; let line = "";
    for (const w of text.split(" ")) { const t = line ? line + " " + w : w; if (g.measureText(t).width > maxW && line) { g.fillText(line, x, y); y += lh; line = w; } else line = t; }
    g.fillText(line, x, y); return y + lh;
  };
  g.textBaseline = "top";
  g.font = "bold 54px system-ui, sans-serif"; g.fillStyle = "#f2c500"; g.fillText(`TASK ${p.task}`, 32, 26);
  if (p.points) { g.textAlign = "right"; g.fillText(p.points, 736, 26); g.textAlign = "left"; }
  g.font = "bold 46px system-ui, sans-serif"; g.fillStyle = "#ffffff"; g.fillText(p.title, 32, 92);
  const y = wrap(p.text, 32, 160, 704, 40, "34px system-ui, sans-serif", "#e8f6ff");
  wrap(p.real, 32, y + 8, 704, 34, "italic 28px system-ui, sans-serif", "#a9d6e8");
  const tex = new T.CanvasTexture(c); tex.anisotropy = 4;
  const m = new T.Mesh(new T.PlaneGeometry(PLAQUE_ALONG, PLAQUE_ACROSS).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ map: tex, transparent: true, opacity: 0.96, side: T.DoubleSide }));
  m.rotation.y = Math.PI / 2;                                  // fixed: text running along the pool's width, its top pointing away from the wall
  return m;
}
