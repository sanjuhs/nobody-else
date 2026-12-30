/**
 * HER LIPS. The measured cage is too coarse for what makes a mouth hers: the groove between nose and lip with its two soft ridges, the two peaks and the dip
 * of the bow, and sides that sweep in towards the corners. They were read off her front picture and are modelled here on the fine mesh, in millimetres at 24.
 */
type Points = Float32Array | Float64Array;
const smooth = (a: number, b: number, x: number): number => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); }, bell = (x: number, w: number): number => Math.exp(-((x / w) ** 2));
/** Upper edge of the red before this step: distance from the middle, height. */ const EDGE: readonly (readonly [number, number])[] = [[0, -41.9], [3.1, -41.3], [6.3, -40.9], [9.1, -41.2], [12.3, -42.3], [14.8, -43.3], [17.2, -44.2], [19.4, -45.1], [21.5, -46.0], [24.2, -47.8], [26, -50.6]];
/** How far that edge moves up (+) or down, mm. */ const BOW: readonly (readonly [number, number])[] = [[0, -0.62], [1.6, -0.50], [3.4, 0.05], [5.0, 0.35], [6.6, 0.18], [9.5, -0.35], [12.5, -0.6], [16, -1.0], [19.5, -1.3], [22.5, -1.15], [25, -0.45], [27, 0]];
const along = (t: readonly (readonly [number, number])[], x: number): number => { for (let i = 1; i < t.length; i++) if (x <= t[i][0]) { const u = (x - t[i - 1][0]) / (t[i][0] - t[i - 1][0]); return t[i - 1][1] + (t[i][1] - t[i - 1][1]) * u * u * (3 - 2 * u); } return t[t.length - 1][1]; };
/** How far the lip moves at a place on its front: up and forward, mm. */
export function lipMove(x: number, y: number): [up: number, out: number] {
  const ax = Math.abs(x), e = along(EDGE, ax), d = y - e, near = d > 0 ? bell(d, 3.4) : bell(d, 3.0) * smooth(-7.2, -4.2, d), up = along(BOW, ax) * near * smooth(27.5, 24, ax);
  const t = Math.min(1, Math.max(0, (-29.5 - y) / 11)) /* 0 under the nose, 1 at the lip */, win = smooth(-28.6, -32, y) * smooth(-43.6, -40.6, y), ridge = 3.1 + 2.6 * t, groove = 2.1 + 1.3 * t;
  let out = win * (-1.35 * bell(ax, groove) + 0.95 * bell(ax - ridge, 1.8)); /* groove and ridges */
  out += 0.30 * bell(d - 0.1, 0.9) * smooth(23, 15, ax); /* the pale rim of the red */ out += 0.45 * bell(ax, 4.2) * bell(y + 46.2, 2.3) /* small swelling in the middle */ + 0.22 * bell(ax - 9.5, 4.5) * bell(y + 45.6, 2.2) - 0.30 * bell(ax - 5.0, 2.2) * bell(y + 47.4, 1.6);
  return [up, out];
}
/** The bottom lip, read off her side view: it comes as far forward as the top one, round and full, over a soft hollow above the chin. How far it moves out at a place on its front, mm. */
export function lowerOut(x: number, y: number): number { const ax = Math.abs(x), side = smooth(25, 9, ax); return side * (3.1 * smooth(-48.5, -55, y) * smooth(-69.5, -61.5, y) + 0.35 * bell(ax - 7, 4.5) * bell(y + 60, 3.5) /* two soft cushions */) - 1.5 * smooth(21, 7, ax) * bell(y + 71.5, 3.6); }
/** In place; `share`: how much of it this age has. */
export function herMouth<T extends Points>(points: T, share: number): T {
  for (let i = 0; i < points.length; i += 3) { const x = points[i], y = points[i + 1], z = points[i + 2]; if (y > -26 || y < -80 || Math.abs(x) > 29 || z < 84 + 0.02 * (30 - Math.abs(x)) ** 1.55) continue; const [up, top] = y > -54 ? lipMove(x, y) : [0, 0], out = top + (y < -48.5 ? lowerOut(x, y) : 0), k = share * smooth(84, 88, z + 0.10 * Math.abs(x)); points[i + 1] += k * up; points[i + 2] += k * out; }
  return points;
}
