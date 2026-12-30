/** HER CHEEKS. A little more flesh than the measured head has: on the apple of the cheek and beside the mouth, where a smile gathers it. In millimetres at 24, on the fine mesh. */
type Points = Float32Array | Float64Array;
const smooth = (a: number, b: number, x: number): number => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); }, bell = (x: number, w: number): number => Math.exp(-((x / w) ** 2));
/** How far the cheek stands out more at this height and distance from the middle, mm. */
export const cheekFull = (x: number, y: number): number => { const ax = Math.abs(x); return (1.5 * bell(ax - 39, 14) * bell(y + 10, 13) + 1.2 * bell(ax - 41, 12) * bell(y + 37, 15)) * smooth(17, 27, ax) * smooth(9, -1, y); };
/** In place; `share`: how much of it this age has. */
export function herCheeks<T extends Points>(points: T, share: number): T {
  for (let i = 0; i < points.length; i += 3) { const x = points[i], y = points[i + 1], z = points[i + 2]; if (z < 25 || y > 10 || y < -75) continue; const k = share * cheekFull(x, y) * smooth(25, 45, z); points[i] += 0.48 * Math.sign(x) * k; points[i + 2] += 0.86 * k; }
  return points;
}
