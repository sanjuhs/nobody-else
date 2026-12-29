/**
 * HER T-SHIRT below the collar. The engine cuts a shirt from two flat pieces and lets it fall, which is right for the hand's breadth under a man's
 * collar that it shows. Further down that cut is a cape: no sleeves, no waist, no bust. So from there on the cloth is laid on a designed surface instead:
 * her figure (beden.ts FIGURE) with some ease, sleeves around the arms, cloth that falls from the bust instead of clinging under it, and a few soft folds.
 * The surface is a distance from one point inside the chest for every direction, like the body map. Millimetres, the engine's oldest size.
 */
import { type Beden, eli, ek, FIGURE, kap, MB, NP, NT } from '../giysi/beden.ts';
import { A, NF, R, UC, uzak, YK } from '../giysi/kalip.ts';

const smooth = (a: number, b: number, x: number): number => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
/** Room between skin and cloth. */ const EASE = 6;
/** The outside of the shirt as a distance, mm. */
export function shirtSolid(x: number, y: number, z: number): number {
  x = Math.abs(x); const F = FIGURE, ball = (q: readonly number[], e = EASE) => eli(x - q[0], y - q[1], z - q[2], q[3] + e, q[4] + e, q[5] + e), core = (q: readonly number[], e = EASE) => eli(x, y - q[0], z - q[1], q[2] + e, q[3] + e, q[4] + e);
  let d = ek(core(F.ribs), core(F.waist, EASE + 8), 90); d = ek(d, core(F.hips, EASE + 2), 90); d = ek(d, ball(F.slope), 40); d = ek(d, ball(F.blades), 60);
  d = ek(d, ball(F.bust, 3), 34); d = ek(d, kap(x, y, z, F.bust[0] - 6, F.bust[1] - 6, F.bust[2] - 2, F.bust[0] - 22, -620, 8, F.bust[5] + 1), 46); /* cloth falls from the bust */
  d = ek(d, kap(x, y, z, 84, -202, -44, 164, -230, -36, F.shoulder + 3), 34); /* shoulder */
  const [ex, ey, ez] = F.elbow; return ek(d, kap(x, y, z, 170, -248, -34, ex + 2, ey, ez, F.arm + 7), 40); /* sleeve */
}
/** Soft folds, how far the cloth stands out, mm. */
function folds(x: number, y: number, z: number): number {
  const s = x < 0 ? -1 : 1, ax = Math.abs(x), front = smooth(-10, 25, z); let h = 0;
  const line = (x0: number, y0: number, x1: number, y1: number, w: number, rise: number) => { const ex = x1 - x0, ey = y1 - y0, L = ex * ex + ey * ey, t = ((ax - x0) * ex + (y - y0) * ey) / L, u = Math.min(1, Math.max(0, t)), dx = ax - x0 - u * ex, dy = y - y0 - u * ey; h += rise * Math.sin(Math.PI * Math.min(1, Math.max(0, 0.12 + 0.88 * t))) ** 0.7 * Math.exp(-(dx * dx + dy * dy) / (w * w)) * front; };
  /* from the armpit to the bust */ line(146, -286, 96, -330, 8, 2.4 + 0.5 * s); line(148, -312, 104, -356, 9, 2.0 - 0.6 * s); line(140, -262, 88, -292, 9, 1.3);
  /* hanging from the bust */ line(84 + 4 * s, -398, 76 + 10 * s, -600, 11, 3.6); line(48 - 5 * s, -404, 40, -600, 12, 2.6 + s); line(112, -392, 108 - 6 * s, -600, 12, 3.2 - s); line(10, -350, 14 - 6 * s, -580, 13, -1.6);
  /* sleeve */ const arm = smooth(158, 178, ax); h += arm * smooth(-262, -320, y) * (2.6 * Math.sin((y + 0.55 * ax + 0.5 * z) / 9.5 + s) + 1.4 * Math.sin((y - 0.4 * z) / 6.3 + 2 * s)) * 0.55;
  return h;
}
/** Lays the rows below the collar on the shirt, in place. `P`: the sewn grid; `body`: what lies under it. */
export function layShirt(P: Float32Array, body: Beden): void {
  // the surface, sampled in every direction
  const nt = 145, na = 97, G = new Float64Array(nt * na), at = (a: number, t: number, r: number): [number, number, number] => [MB[0] + r * Math.sin(t) * Math.sin(a), MB[1] + r * Math.cos(t), MB[2] + r * Math.sin(t) * Math.cos(a)];
  for (let j = 0; j < na; j++) for (let i = 0; i < nt - 1; i++) { const a = (i / (nt - 1)) * 2 * Math.PI - Math.PI, t = (j / (na - 1)) * Math.PI; let r = 620; for (let k = 0; k < 48; k++) { const d = shirtSolid(...at(a, t, r)); r -= 0.97 * d; if (Math.abs(d) < 0.1 || r < 10) break; } G[j * nt + i] = r; }
  for (let j = 0; j < na; j++) G[j * nt + nt - 1] = G[j * nt];
  const pick = (g: ArrayLike<number>, w: number, h: number, u: number, v: number, wrap: boolean, st = 1): number => { const i = Math.floor(u), j = Math.min(h - 2, Math.max(0, Math.floor(v))), s = u - i, t = Math.min(1, Math.max(0, v - j)), q = (c: number, r: number) => g[st * (r * w + (wrap ? (c + w) % w : Math.min(w - 1, Math.max(0, c))))]; return (q(i, j) * (1 - s) + q(i + 1, j) * s) * (1 - t) + (q(i, j + 1) * (1 - s) + q(i + 1, j + 1) * s) * t; };
  const point = (a: number, t: number): [number, number, number] => {
    while (a > Math.PI) a -= 2 * Math.PI; while (a < -Math.PI) a += 2 * Math.PI; const r0 = pick(G, nt, na, ((a + Math.PI) / (2 * Math.PI)) * (nt - 1), (t / Math.PI) * (na - 1), false), skin = pick(body.h, NP, NT, ((a + Math.PI) / (2 * Math.PI)) * NP - 0.5, (t / Math.PI) * NT - 0.5, true, 4) + 2;
    const p = at(a, t, Math.max(r0, skin)), h = folds(...p); return at(a, t, Math.max(r0 + h, skin));
  };
  // where the columns arrive at the bottom: evenly around the shirt, seam to seam
  const LOW = -470, ring = (a: number): number => { let lo = Math.PI / 2, hi = Math.PI; for (let k = 0; k < 24; k++) { const m = (lo + hi) / 2; if (point(a, m)[1] > LOW) lo = m; else hi = m; } return (lo + hi) / 2; };
  const spread = (from: number, to: number, n: number): number[] => { const M = 240, L = [0]; let q = point(from, ring(from)); for (let k = 1; k <= M; k++) { const a = from + ((to - from) * k) / M, p = point(a, ring(a)); L.push(L[k - 1] + Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2])); q = p; } const o: number[] = []; let k = 0; for (let i = 0; i <= n; i++) { const h = (i / n) * L[M]; while (k < M - 1 && L[k + 1] < h) k++; o.push(from + ((to - from) * (k + (h - L[k]) / (L[k + 1] - L[k] || 1))) / M); } return o; };
  const seam = 3 * (YK + 8) * A, start = Math.sign(P[seam]) * Math.PI / 2 /* which side column 0 lies on */, front = spread(start, -start, NF), back = spread(-start, start > 0 ? -1.5 * Math.PI : 1.5 * Math.PI, A - NF), end = [...front.slice(0, NF), ...back.slice(0, A - NF)];
  const JB = YK + 6, STEPS = 160;
  for (let i = 0; i < A; i++) {
    const b = 3 * (i + JB * A), x = P[b] - MB[0], y = P[b + 1] - MB[1], z = P[b + 2] - MB[2], t0 = Math.acos(y / Math.hypot(x, y, z)); let a0 = Math.atan2(x, z); while (a0 - end[i] > Math.PI) a0 -= 2 * Math.PI; while (a0 - end[i] < -Math.PI) a0 += 2 * Math.PI;
    const t1 = ring(end[i]) + 0.10, line: [number, number, number][] = [], L = [0]; for (let k = 0; k <= STEPS; k++) { const s = k / STEPS, p = point(a0 + (end[i] - a0) * smooth(0, 0.62, s), t0 + (t1 - t0) * s); if (k) { const q = line[k - 1]; L.push(L[k - 1] + Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2])); } line.push(p); }
    let k = 0; for (let j = JB; j < R; j++) { const h = ((uzak(j) - uzak(JB)) / (UC - uzak(JB))) * L[STEPS]; while (k < STEPS - 1 && L[k + 1] < h) k++; const s = Math.min(1, (h - L[k]) / (L[k + 1] - L[k] || 1)), w = smooth(JB, JB + 9, j), v = 3 * (i + j * A); for (let c = 0; c < 3; c++) { const q = line[k][c] + s * (line[k + 1][c] - line[k][c]); P[v + c] += w * (q - P[v + c]); } }
  }
}
