// plaques.js — the little signs on the pool floor beside each task (key P / the Labels button): the task number, what the task is, what to do, and the real-world thing it stands for.
// Shared by the 2027 missions (the 2026 Scout mission has its own list in scout2026/plaques.js). No DOM, no three.js (plaquesView.js draws them).
// A plaque is two floor tiles (the tiles are 0.5 m): 1.0 m along the pool's width and 0.5 m along its length, fixed in place with the top of the text pointing away from the wall
// (so it reads the right way up for someone on the deck looking out over the pool). Its middle snaps to the tile grid: x to the middle of a tile, z (= -y) to a tile edge.
export const TILE = 0.5, PLAQUE_ALONG = 2 * TILE, PLAQUE_ACROSS = TILE;
/** The snapped middle [x, y] (sim coordinates) of a plaque wanted near (x, y). The tiles start at the pool's corner, a multiple of 0.5 m. */
export function snapPlaque(x, y) {
  const sx = Math.round((x - TILE / 2) / TILE) * TILE + TILE / 2, sz = Math.round(-y / TILE) * TILE;
  return [sx, -sz];
}
/** Does a plaque centred at (x, y) overlap a prop's footprint {x, y, hx, hy} (a rectangle: half sizes along x and y, sim coordinates)? `gap`: clear space to keep.
 *  The plaque is PLAQUE_ACROSS long in x and PLAQUE_ALONG wide in y. */
export function plaqueHits(x, y, f, gap = 0.08) {
  return Math.abs(f.x - x) < f.hx + PLAQUE_ACROSS / 2 + gap && Math.abs(f.y - y) < f.hy + PLAQUE_ALONG / 2 + gap;
}
/** Put each plaque as near as it can to the task it belongs to, on the tile grid, not touching any footprint, nor another plaque, and inside `bounds` ([x0, x1, y0, y1]).
 *  anchors: [{ x, y, ... }] in sim coordinates, footprints: [{ x, y, hx, hy }]. Returns the anchors with the snapped middle in `x`, `y` (the wanted place stays in `wantX`, `wantY`). */
export function placePlaques(anchors, footprints, bounds) {
  const placed = [], [x0, x1, y0, y1] = bounds;
  const inside = (x, y) => x - PLAQUE_ACROSS / 2 >= x0 && x + PLAQUE_ACROSS / 2 <= x1 && y - PLAQUE_ALONG / 2 >= y0 && y + PLAQUE_ALONG / 2 <= y1;
  const cands = [];
  for (let sx = Math.ceil(x0 / TILE) * TILE; sx <= x1; sx += TILE) for (let sz = Math.ceil(y0 / TILE) * TILE; sz <= y1; sz += TILE) cands.push(snapPlaque(sx, sz));
  const seen = new Set(), grid = cands.filter(([x, y]) => { const k = x + "," + y; if (seen.has(k)) return false; seen.add(k); return inside(x, y); });
  for (const a of anchors) {
    const order = grid.slice().sort((p, q) => Math.hypot(p[0] - a.x, p[1] - a.y) - Math.hypot(q[0] - a.x, q[1] - a.y));
    const spot = order.find(([x, y]) => !footprints.some((f) => plaqueHits(x, y, f)) && !placed.some((p) => Math.abs(p[0] - x) < PLAQUE_ACROSS - 1e-9 + 0.01 && Math.abs(p[1] - y) < PLAQUE_ALONG - 1e-9 + 0.01));
    if (!spot) throw new Error(`no room for the plaque of ${a.id}`);
    placed.push(spot);
  }
  return anchors.map((a, i) => ({ ...a, wantX: a.x, wantY: a.y, x: placed[i][0], y: placed[i][1] }));
}
