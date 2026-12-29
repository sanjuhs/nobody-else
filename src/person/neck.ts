/**
 * HER NECK. The engine's neck is a smooth tube at her age, but a slim neck shows what is under the skin: the two long muscles that run from
 * behind the ears to the breastbone, the hollow between their feet, the collarbones and the dips above them.
 * Where each of them lies was read off her front picture; the numbers are millimetres on the body at 24. A ridge or a dip is a soft bell across a line.
 */
import { HER } from './person.ts';

type Line = readonly (readonly [x: number, y: number])[];
/** One feature, left and right alike: its line, how far it rises at the first and the last point, how wide the bell is above and below the line. */
interface Ridge { line: Line; rise: readonly [number, number]; above: number; below: number }
export const NECK: readonly Ridge[] = [
  /* long muscle, tendon at its foot */ { line: [[10, -161], [17, -143], [33, -123], [47, -104], [58, -86]], rise: [3.6, 1.0], above: 5.5, below: 5 },
  /* beside the windpipe */ { line: [[8, -152], [14, -132], [24, -114]], rise: [-1.6, -0.6], above: 5, below: 5 },
  /* collarbone */ { line: [[13, -166], [30, -165.5], [50, -164], [76, -158], [110, -149]], rise: [5.5, 7], above: 3.4, below: 6.5 },
  /* dip above the collarbone */ { line: [[27, -154.5], [44, -153], [66, -147]], rise: [-3.4, -5], above: 10, below: 5 },
  /* windpipe */ { line: [[0, -150], [0, -112]], rise: [1.2, 0.6], above: 6, below: 6 },
];
/** The hollow between the collarbones: middle, half widths, depth. */
export const NOTCH = { y: -163, across: 7.5, up: 7, depth: 5 };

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
/** Moves the front of the neck, in place. `grown`: the points are those of the engine's body at 58, which is wider than hers. */
export function herNeck<T extends Float32Array | Float64Array>(points: T, grown: boolean): T {
  const [sx, sy, sz] = grown ? HER.body : [1, 1, 1], dz = grown ? -2 : 0;
  for (let i = 0; i < points.length; i += 3) {
    const y = points[i + 1] * sy; if (y > -78 || y < -205) continue; const x = points[i] * sx, z = points[i + 2] * sz + dz, r = Math.hypot(x, z + 45); if (r < 30 || z < -30) continue;
    const h = neckRise(x, y) * smooth(-205, -188, y) * smooth(-78, -92, y) * smooth(-30, -8, z); points[i] += h * x / r / sx; points[i + 2] += h * (z + 45) / r / sz;
  }
  return points;
}
