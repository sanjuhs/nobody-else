/**
 * Alan ışığında GGX parlaklığı: doğrusal dönüştürülmüş kosinüs (Heitz, Dupuy, Hill, Neubelt 2016). Tablo sayfada üretilir:
 * α (log, 0,05–0,7) × √(1−cosθ). Her gözde Nelder-Mead ile m11, m22, m13; ölçüt |f−g|³. Çıktı: ters matrisin 4 sayısı + [alb, S5] (F0·alb + (1−F0)·S5).
 */
import { LTC_TABLO } from './ltc_tablo.ts';
export const LTC = { na: 8, nt: 16, a0: 0.05, a1: 0.7 } as const;
type V = [number, number, number];
const birim = (x: number, y: number, z: number): V => { const l = Math.hypot(x, y, z); return [x / l, y / l, z / l]; };

/** f·cos ve örnek yoğunluğu (NDF örneklemesi). Smith G2, yükseklik bağlı. */
function ggx(v: V, l: V, a: number): [number, number, number] {
  if (l[2] <= 0) return [0, 0, 0]; const h = birim(v[0] + l[0], v[1] + l[1], v[2] + l[2]), a2 = a * a, d = h[2] * h[2] * (a2 - 1) + 1, D = a2 / (Math.PI * d * d), vh = v[0] * h[0] + v[1] * h[1] + v[2] * h[2];
  const L = (c: number) => Math.sqrt(a2 + (1 - a2) * c * c), G = 0.5 / (l[2] * L(v[2]) + v[2] * L(l[2])); return [D * G * l[2], (D * h[2]) / (4 * vh), vh];
}
const orn = (v: V, a: number, u1: number, u2: number): V => { const t = a * Math.sqrt(u1 / (1 - u1)), f = 2 * Math.PI * u2, h = birim(t * Math.cos(f), t * Math.sin(f), 1), k = 2 * (v[0] * h[0] + v[1] * h[1] + v[2] * h[2]); return [k * h[0] - v[0], k * h[1] - v[1], k * h[2] - v[2]]; };

/** Dönüştürülmüş kosinüs: M = [X Y Z]·[[a,0,c],[0,b,0],[0,0,1]] (Z = lobun ortalama yönü, Y = y ekseni). */
class Lob {
  M: number[] = []; T: number[] = []; det = 1;
  constructor(z: V, a: number, b: number, c: number) {
    const X: V = [z[2], 0, -z[0]]; // Y = (0,1,0): görüş düzlemi xz
    this.M = [a * X[0], 0, c * X[0] + z[0], 0, b, 0, a * X[2], 0, c * X[2] + z[2]]; const [m0, , m2, , m4, , m6, , m8] = this.M; this.det = m4 * (m0 * m8 - m2 * m6); const d = m0 * m8 - m2 * m6; this.T = [m8 / d, 0, -m2 / d, 0, 1 / m4, 0, -m6 / d, 0, m0 / d];
  }
  deger(l: V): number { const T = this.T, x = T[0] * l[0] + T[2] * l[2], y = T[4] * l[1], z = T[6] * l[0] + T[8] * l[2], n2 = x * x + y * y + z * z; return Math.max(0, z) / (Math.PI * Math.abs(this.det) * n2 * n2); }
  orn(u1: number, u2: number): V { const r = Math.sqrt(u1), f = 2 * Math.PI * u2, x = r * Math.cos(f), y = r * Math.sin(f), z = Math.sqrt(1 - u1), M = this.M; return birim(M[0] * x + M[2] * z, M[4] * y, M[6] * x + M[8] * z); }
}
const N = 14;
function hata(q: Lob, v: V, a: number, alb: number): number {
  let e = 0; const ek = (l: V) => { const [f, p] = ggx(v, l, a), g = alb * q.deger(l), t = q.deger(l) + p, d = Math.abs(f - g); if (t > 0) e += (d * d * d) / t; };
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const u1 = (i + 0.5) / N, u2 = (j + 0.5) / N; ek(q.orn(u1, u2)); ek(orn(v, a, u1, u2)); } return e / (N * N);
}
function nelderMead(f: (p: number[]) => number, p0: number[], d: number): number[] {
  const n = p0.length, S = [p0, ...p0.map((_, i) => p0.map((x, k) => (k === i ? x + d : x)))].map((p) => ({ p, e: f(p) })), kar = (a: number[], b: number[], t: number) => a.map((x, i) => x + t * (b[i] - x));
  for (let it = 0; it < 90; it++) {
    S.sort((a, b) => a.e - b.e); if (S[n].e - S[0].e < 1e-6 * S[0].e) break; const o = p0.map((_, i) => S.slice(0, n).reduce((t, s) => t + s.p[i], 0) / n), dene = (t: number) => { const p = kar(o, S[n].p, t); return { p, e: f(p) }; }, r = dene(-1);
    if (r.e < S[0].e) { const g = dene(-2); S[n] = g.e < r.e ? g : r; } else if (r.e < S[n - 1].e) S[n] = r; else { const k = dene(r.e < S[n].e ? -0.5 : 0.5); if (k.e < Math.min(r.e, S[n].e)) S[n] = k; else for (let i = 1; i <= n; i++) { S[i].p = kar(S[0].p, S[i].p, 0.5); S[i].e = f(S[i].p); } }
  }
  return S.sort((a, b) => a.e - b.e)[0].p;
}
export interface LtcTablo { m: Float32Array<ArrayBuffer>; b: Float32Array<ArrayBuffer> }
export function ltcTablo(): LtcTablo {
  let p0 = [1, 1, 0];
  const { na, nt, a0, a1 } = LTC, m = new Float32Array(na * nt * 4), b = new Float32Array(na * nt * 4);
  for (let j = na - 1; j >= 0; j--) {
    const a = a0 * (a1 / a0) ** (j / (na - 1)); let p = [1, 1, 0]; // en pürüzlüden başla, komşu gözün sonucu ilk tahmin
    for (let i = 0; i < nt; i++) {
      const x = i / (nt - 1), c = Math.max(1 - x * x, 0.02), v: V = [Math.sqrt(1 - c * c), 0, c], K = 40; let alb = 0, s5 = 0; const o: V = [0, 0, 0];
      for (let g = 0; g < K; g++) for (let h = 0; h < K; h++) { const l = orn(v, a, (g + 0.5) / K, (h + 0.5) / K), [f, q, vh] = ggx(v, l, a); if (q > 0 && f > 0) { const w = f / q / (K * K); alb += w; s5 += w * (1 - vh) ** 5; o[0] += w * l[0]; o[2] += w * l[2]; } }
      const z = birim(o[0], 0, o[2]), zz: V = i === 0 ? [0, 0, 1] : z, kur = (q: number[]) => new Lob(zz, Math.max(q[0], 1e-3), Math.max(i === 0 ? q[0] : q[1], 1e-3), i === 0 ? 0 : q[2]);
      if (i === 0) p = [j === na - 1 ? 1 : p0[0], j === na - 1 ? 1 : p0[0], 0]; p = nelderMead((q) => hata(kur(q), v, a, alb), p, 0.05); if (i === 0) { p = [p[0], p[0], 0]; p0 = p; }
      const T = kur(p).T, k = 4 * (j * nt + i); m.set([T[0] / T[4], T[2] / T[4], T[6] / T[4], T[8] / T[4]], k); b.set([alb, s5, 0, 1], k);
    }
  }
  return { m, b };
}
/** Hesaplanmış tablo, dosyadan (ltc_tablo.ts). */
export const ltcHazir = (): LtcTablo => { const v = new Float32Array(Uint8Array.from(atob(LTC_TABLO), (c) => c.charCodeAt(0)).buffer), n = v.length / 2; return { m: v.slice(0, n), b: v.slice(n) }; };
/** Tablo işçide.  */
export const ltcIscide = (isci: () => Worker): Promise<LtcTablo> => new Promise((ver, hata) => { const w = isci(); w.onmessage = (e: MessageEvent<LtcTablo>) => { w.terminate(); ver(e.data); }; w.onerror = (e) => { w.terminate(); hata(new Error(`LTC işçisi: ${e.message}`)); }; });
