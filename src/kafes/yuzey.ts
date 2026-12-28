/** `yontu` uzaklık alanı üstünde araçlar: eğim, yüzeye indirme, ışın, kesit izi; göz küresi; eğri. mm; alan bakışımlı (|x|). */
import { alanKur, GOZ as MERKEZ, R as YARICAP } from '../yontu/alan.ts';
import { kulakta } from '../yontu/kulak.ts';
import type { V3 } from '../sozlesme/kafa.ts';

export const GOZ = MERKEZ as V3, GOZ_R = YARICAP;
/** Göz merkezinden φ açısındaki yüzey uzaklığı (ak ya da saydam tabaka). */
export const gozYuzey = (fi: number) => { const s = 4.8 * Math.sin(fi); return fi < Math.PI / 2 && Math.abs(s) < 7.8 ? Math.max(GOZ_R, 4.8 * Math.cos(fi) + Math.sqrt(60.84 - s * s)) : GOZ_R; };
export type T = Record<number, V3>;
/** Düğümleri verilmiş eğri (eşit aralıklı olmayan Catmull-Rom); `cevrim` > 0 ise kapalı. */
export function egri(t: T, k: number, cevrim = 0): V3 {
  const a = Object.keys(t).map(Number).sort((p, q) => p - q), n = a.length, al = (i: number): [number, V3] => (cevrim ? [a[((i % n) + n) % n] + cevrim * Math.floor(i / n), t[a[((i % n) + n) % n]]] : [a[Math.max(0, Math.min(n - 1, i))], t[a[Math.max(0, Math.min(n - 1, i))]]]);
  if (cevrim) k = ((k - a[0]) % cevrim + cevrim) % cevrim + a[0]; let i = 0; while (i < (cevrim ? n - 1 : n - 2) && k > al(i + 1)[0]) i++;
  const [t1, p1] = al(i), [t2, p2] = al(i + 1), [t0, p0] = al(i - 1), [t3, p3] = al(i + 2), h = t2 - t1, u = (k - t1) / h;
  return [0, 1, 2].map((d) => { const m1 = t0 === t1 ? (p2[d] - p1[d]) / h : ((p1[d] - p0[d]) / (t1 - t0) * h + (p2[d] - p1[d]) / h * (t1 - t0)) / (t2 - t0), m2 = t3 === t2 ? (p2[d] - p1[d]) / h : ((p2[d] - p1[d]) / h * (t3 - t2) + (p3[d] - p2[d]) / (t3 - t2) * h) / (t3 - t1); return (2 * u ** 3 - 3 * u * u + 1) * p1[d] + (u ** 3 - 2 * u * u + u) * h * m1 + (3 * u * u - 2 * u ** 3) * p2[d] + (u ** 3 - u * u) * h * m2; }) as V3;
}
export const y3 = (s: string): T => Object.fromEntries(s.trim().split(/\s*\|\s*/).map((q) => { const [k, p] = q.split(':'); return [Number(k), p.split(',').map(Number) as V3]; }));

export interface Iz { p: V3; /** normalin b ekseninden a yönüne açısı (derece; sürekli) */ a: number }
export function alanda(alan = alanKur()) {
  const f = (x: number, y: number, z: number) => alan(Math.abs(x), y, z), h = 0.04;
  /** Birim eğim ve boyu. */
  const egim = (p: V3): [V3, number] => { const [x, y, z] = p, g: V3 = [(f(x + h, y, z) - f(x - h, y, z)) / (2 * h), (f(x, y + h, z) - f(x, y - h, z)) / (2 * h), (f(x, y, z + h) - f(x, y, z - h)) / (2 * h)], l = Math.hypot(...g) || 1; return [[g[0] / l, g[1] / l, g[2] / l], l]; };
  /** En yakın yüzeye iner. */
  const indir = (p: V3): V3 => { let q = p; for (let t = 0; t < 30; t++) { const [g, l] = egim(q), d = Math.max(-2, Math.min(2, f(...q) / l)); q = [q[0] - d * g[0], q[1] - d * g[1], q[2] - d * g[2]]; if (p[0] === 0) q[0] = 0; if (Math.abs(d) < 1e-3) break; } return q; };
  // Adım sınırlı: alan, kulak kutusunun dışında başın uzaklığını verir.
  const isin = (o: V3, d: V3, son: number): V3 => { let t = 0, v = 0; for (let i = 0; i < 2000 && t < son; i++) { v = f(o[0] + t * d[0], o[1] + t * d[1], o[2] + t * d[2]); if (v < 0.002) break; t += Math.max(0.015, Math.min(0.4, v * 0.6)); } return [o[0] + t * d[0], o[1] + t * d[1], o[2] + t * d[2]]; };
  /** Önden (−z) ilk yüzey. */
  const on = (x: number, y: number) => isin([x, y, 132], [0, 0, -1], 200)[2];
  /** p0'dan a yönüne, a–b düzleminde yüzey boyunca iz; `n` adım. */
  const iz = (p0: V3, a: V3, b: V3, n: number, adim: number): Iz[] => { const o: Iz[] = []; let p = p0, on_ = 0; const ic = (u: V3, v: V3) => u[0] * v[0] + u[1] * v[1] + u[2] * v[2]; for (let i = 0; i < n; i++) { let ga = 0, gb = 1; for (let t = 0; t < 3; t++) { const [g, l] = egim(p); ga = ic(g, a); gb = ic(g, b); const m = ga * ga + gb * gb || 1e-6, d = Math.max(-0.3, Math.min(0.3, f(...p) / l / m)); p = [0, 1, 2].map((q) => p[q] - d * (ga * a[q] + gb * b[q])) as V3; } const m = Math.hypot(ga, gb) || 1; ga /= m; gb /= m; let aci = Math.atan2(ga, gb) * 180 / Math.PI; while (aci - on_ > 180) aci -= 360; while (aci - on_ < -180) aci += 360; on_ = aci; o.push({ p, a: aci }); p = [0, 1, 2].map((q) => p[q] + adim * (gb * a[q] - ga * b[q])) as V3; } return o; };
  // Kulak düzlemi: kulakta() doğrusal; tersi (dik eksenler) devriğidir.
  const o0 = kulakta([0, 0, 0]), M = [[1, 0, 0], [0, 1, 0], [0, 0, 1]].map((e) => kulakta(e).map((v, q) => v - o0[q])), kulaktan = (u: number, v: number, w: number): V3 => { const q = [u - o0[0], v - o0[1], w - o0[2]]; return M.map((r) => r[0] * q[0] + r[1] * q[1] + r[2] * q[2]) as V3; };
  /** Kulağın (u, v) yerinde önden ilk yüzey. */
  const kulakOn = (u: number, v: number): V3 => { const a = kulaktan(u, v, 16), b = kulaktan(u, v, 15); return isin(a, [b[0] - a[0], b[1] - a[1], b[2] - a[2]], 60); };
  return { f, egim, indir, isin, on, iz, kulaktan, kulakOn };
}
