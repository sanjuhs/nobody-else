/**
 * HER NECK. The engine's neck is a smooth tube at her age, but a slim neck shows what is under the skin: the two long muscles that run from
 * behind the ears to the breastbone, the hollow between their feet, the collarbones and the dips above them. All of it is broad and low:
 * drawn as sharp as in one picture, it reads as creases as soon as the lamp or the camera moves.
 * Where each of them lies was read off her front picture; the numbers are millimetres on the body at 24. A ridge or a dip is a soft bell across a line.
 */
import { HER } from './person.ts';

type Line = readonly (readonly [x: number, y: number])[];
/** One feature, left and right alike: its line, how far it rises at the first and the last point, how wide the bell is above and below the line. */
interface Ridge { line: Line; rise: readonly [number, number]; above: number; below: number }
export const NECK: readonly Ridge[] = [
  /* long muscle: a broad swelling, not a cord */ { line: [[10, -161], [17, -143], [33, -123], [47, -104], [58, -86]], rise: [1.5, 0.5], above: 11, below: 10 },
  /* collarbone */ { line: [[13, -166], [30, -165.5], [50, -164], [76, -158], [110, -149]], rise: [2.4, 3.6], above: 7.5, below: 13 },
  /* dip above the collarbone */ { line: [[27, -152], [44, -150], [66, -145]], rise: [-1.2, -2.2], above: 14, below: 9 },
];
/** The hollow between the collarbones: middle, half widths, depth. */
export const NOTCH = { y: -161, across: 13, up: 13, depth: 1.1 };

const smooth = (a: number, b: number, x: number): number => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
/** How far the skin stands out (mm) at a place on the front of the neck. */
export function neckRise(x: number, y: number): number {
  const ax = Math.abs(x); let h = -NOTCH.depth * Math.exp(-((x / NOTCH.across) ** 2) - ((y - NOTCH.y) / NOTCH.up) ** 2);
  for (const { line, rise, above, below } of NECK) {
    let best = Infinity, at = 0, side = 1, past = 0; const last = line.length - 1;
    for (let i = 0; i < last; i++) {
      const [x0, y0] = line[i], ex = line[i + 1][0] - x0, ey = line[i + 1][1] - y0, t = ((ax - x0) * ex + (y - y0) * ey) / (ex * ex + ey * ey), u = Math.min(1, Math.max(0, t)), dx = ax - x0 - u * ex, dy = y - y0 - u * ey, d = dx * dx + dy * dy;
      if (d < best) { best = d; at = (i + u) / last; side = dy; past = (i === 0 && t < 0) || (i === last - 1 && t > 1) ? 1 : 0; }
    }
    const s = side > 0 ? above : below; h += (rise[0] + (rise[1] - rise[0]) * at) * Math.exp(-best / (s * s)) * (past ? 0.9 : 1);
  }
  return h;
}
/** Irons the front of the neck, in place: the engine's neck has a ledge where it meets the chest and two upright cords below it. Distances from the axis of the neck are averaged over about a centimetre. */
function iron(points: Float32Array | Float64Array, sx: number, sy: number, sz: number, dz: number): void {
  const NA = 90, NY = 60, STEP = 2.5, TOP = -70, sum = new Float64Array(NA * NY), many = new Float64Array(NA * NY), at: [i: number, a: number, h: number, r: number, w: number][] = [];
  for (let i = 0; i < points.length; i += 3) {
    const x = points[i] * sx, y = points[i + 1] * sy, z = points[i + 2] * sz + dz; if (y > TOP || y < -212 || z < -45) continue; const r = Math.hypot(x, z + 45); if (r < 30 || r > 190) continue;
    const a = (Math.atan2(x, z + 45) / Math.PI + 0.5) * (NA - 1), h = (TOP - y) / STEP; if (h > NY - 1.01 || a < 0 || a > NA - 1.01) continue; at.push([i, a, h, r, smooth(-208, -186, y) * smooth(-112, -132, y) * smooth(-40, -10, z)]);
    const j = Math.round(h) * NA + Math.round(a); sum[j] += r; many[j]++;
  }
  let S = sum, M = many; for (let t = 0; t < 14; t++) { const S2 = new Float64Array(NA * NY), M2 = new Float64Array(NA * NY); for (let v = 0; v < NY; v++) for (let u = 0; u < NA; u++) for (const [du, dv, k] of [[0, 0, 0.4], [1, 0, 0.15], [-1, 0, 0.15], [0, 1, 0.15], [0, -1, 0.15]]) { const p = Math.min(NA - 1, Math.max(0, u + du)), q = Math.min(NY - 1, Math.max(0, v + dv)); S2[v * NA + u] += k * S[q * NA + p]; M2[v * NA + u] += k * M[q * NA + p]; } S = S2; M = M2; }
  for (const [i, a, h, r, w] of at) { if (w <= 0) continue; const u = Math.floor(a), v = Math.floor(h), s = a - u, t = h - v, get = (g: Float64Array): number => (g[v * NA + u] * (1 - s) + g[v * NA + u + 1] * s) * (1 - t) + (g[(v + 1) * NA + u] * (1 - s) + g[(v + 1) * NA + u + 1] * s) * t, m = get(M); if (m < 1e-6) continue; const k = 0.85 * w * (get(S) / m / r - 1); points[i] += k * points[i]; points[i + 2] += k * (points[i + 2] * sz + dz + 45) / sz; }
}
/** Moves the front of the neck, in place. `grown`: the points are those of the engine's body at 58, which is wider than hers. */
export function herNeck<T extends Float32Array | Float64Array>(points: T, grown: boolean): T {
  const [sx, sy, sz] = grown ? HER.body : [1, 1, 1], dz = grown ? -2 : 0; iron(points, sx, sy, sz, dz);
  for (let i = 0; i < points.length; i += 3) {
    const y = points[i + 1] * sy; if (y > -78 || y < -205) continue; const x = points[i] * sx, z = points[i + 2] * sz + dz, r = Math.hypot(x, z + 45); if (r < 30 || z < -30) continue;
    const h = neckRise(x, y) * smooth(-205, -188, y) * smooth(-78, -92, y) * smooth(-30, -8, z); points[i] += h * x / r / sx; points[i + 2] += h * (z + 45) / r / sz;
  }
  return points;
}
