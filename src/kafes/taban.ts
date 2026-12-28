/** Kaba başın (yontu `tabanKur`: 280 nokta düzeltmesi + boyun) hazır ızgarası: açılışta dizge çözülmez, alan örneklenmez. mm, x'e göre bakışımlı. */
import { dogru, kip, type Alan } from '../yontu/sdf.ts';
import { isaretli, isaretsiz, okur, yazar } from './dizi.ts';

/** Izgara (yontu ile aynı): 4 mm, yarı baş. Değerler üçüncü derece B-eğrisi katsayısı. */
export const O = [-12, -268, -128], N = [58, 104, 70], H = 4, ORTA_X = 3, KA = 4, KQ = 0.25, IQ = 0.02, BANT = 8;
const KN = [15, 27, 19], NX = N[0] - ORTA_X; // seyrek ızgara (16 mm), yarı x
/** Seyrek değerlerden sık düğümlere üç doğrusal; bant dışı düğümler böyle kalır. */
function yay(K: Int32Array): Float32Array {
  const V = new Float32Array(NX * N[1] * N[2]), [a, b] = KN; let o = 0;
  for (let k = 0; k < N[2]; k++) { const kk = Math.min(KN[2] - 2, k >> 2), w = k / KA - kk; for (let j = 0; j < N[1]; j++) { const jj = Math.min(b - 2, j >> 2), v = j / KA - jj, e = (kk * b + jj) * a, f = e + a, g = e + a * b, h = g + a, p0 = (1 - v) * (1 - w), p1 = v * (1 - w), p2 = (1 - v) * w, p3 = v * w; let u0 = 0, u1 = KQ * (p0 * K[e] + p1 * K[f] + p2 * K[g] + p3 * K[h]);
    for (let i = 0; i < NX; i++) { const s = i & 3; if (!s) { u0 = u1; const q = Math.min(a - 1, (i >> 2) + 1); u1 = KQ * (p0 * K[e + q] + p1 * K[f + q] + p2 * K[g + q] + p3 * K[h + q]); } V[o++] = u0 + (u1 - u0) * s / 4; } } }
  return V;
}
/** Saklanan düğüm: yüzeye yakın olan; çene ucunda seyrek ızgara yanıltıcı, orası kutu. */
const sakla = (S: Float32Array, o: number) => { if (Math.abs(S[o]) < BANT) return true; const i = o % NX, j = Math.floor(o / NX) % N[1], k = Math.floor(o / NX / N[1]); return i < 10 && j > 39 && j < 52 && k > 47 && k < 61; };
/** Artan üç boyutlu tahmin: komşu yedi düğümden (Lorenzo). `gez` her saklanan düğümde kalanı verir (okurken) ya da alır (yazarken). */
function sira(Q: Int32Array, n: number[], var_: (o: number) => boolean, gez: (tahmin: number, o: number) => number) {
  const [a, b, c] = n, y = a, z = a * b; let o = 0; for (let k = 0; k < c; k++) for (let j = 0; j < b; j++) for (let i = 0; i < a; i++, o++) { if (!var_(o)) continue; let t = 0; if (i) t += Q[o - 1]; if (j) { t += Q[o - y]; if (i) t -= Q[o - y - 1]; } if (k) { t += Q[o - z]; if (i) t -= Q[o - z - 1]; if (j) { t -= Q[o - z - y]; if (i) t += Q[o - z - y - 1]; } } Q[o] = gez(t, o); }
}
/** Tam ızgaradan (N, B-eğrisi katsayısı) sayı akışı; geliştirme anında. */
export function yaz(V: ArrayLike<number>): Uint8Array {
  const d: number[] = [], koy = (r: number) => d.push(isaretsiz(r)), al = (i: number, j: number, k: number) => V[(k * N[1] + j) * N[0] + i + ORTA_X];
  const K = new Int32Array(KN[0] * KN[1] * KN[2]); sira(K, KN, () => true, (t, o) => { const i = o % KN[0], j = Math.floor(o / KN[0]) % KN[1], k = Math.floor(o / KN[0] / KN[1]), v = Math.round(al(Math.min(NX - 1, 4 * i), Math.min(N[1] - 1, 4 * j), Math.min(N[2] - 1, 4 * k)) / KQ); koy(v - t); return v; });
  const S = yay(K), Q = new Int32Array(S.length); sira(Q, [NX, N[1], N[2]], (o) => sakla(S, o), (t, o) => { const v = Math.round((al(o % NX, Math.floor(o / NX) % N[1], Math.floor(o / NX / N[1])) - S[o]) / IQ); koy(v - t); return v; });
  return yazar(d);
}
export function tabanOku(B: Uint8Array): Alan {
  const al = okur(B);
  const K = new Int32Array(KN[0] * KN[1] * KN[2]); sira(K, KN, () => true, (t) => t + isaretli(al())); const S = yay(K), Q = new Int32Array(S.length); sira(Q, [NX, N[1], N[2]], (o) => sakla(S, o), (t) => t + isaretli(al()));
  const [nx, ny, nz] = N, V = new Float64Array(nx * ny * nz); for (let r = 0, o = 0; r < V.length; r += nx) { for (let i = ORTA_X; i < nx; i++, o++) V[r + i] = S[o] + IQ * Q[o]; for (let i = 0; i < ORTA_X; i++) V[r + i] = V[r + 2 * ORTA_X - i]; }
  // Okuyucu (yontu `izgara` ile aynı): kip 1 değer + eğim, kip 2 son eğimle doğrusal.
  const w = new Float64Array(24), u = 1 / H, E = new Float64Array(7), W = (t: number, k: number) => { const a = 1 - t; w[k] = a * a * a / 6; w[k + 1] = (3 * t * t * t - 6 * t * t + 4) / 6; w[k + 2] = (3 * a * a * a - 6 * a * a + 4) / 6; w[k + 3] = t * t * t / 6; if (kip) { w[k + 12] = -a * a / 2 * u; w[k + 13] = (1.5 * t * t - 2 * t) * u; w[k + 14] = (2 * a - 1.5 * a * a) * u; w[k + 15] = t * t / 2 * u; } };
  return (x, y, z) => {
    if (kip === 2) return dogru(E, x, y, z);
    const a = (x - O[0]) * u, b = (y - O[1]) * u, c = (z - O[2]) * u, i = Math.min(nx - 3, Math.max(1, a | 0)), j = Math.min(ny - 3, Math.max(1, b | 0)), k = Math.min(nz - 3, Math.max(1, c | 0)); W(a - i, 0); W(b - j, 4); W(c - k, 8); let t = 0, gx = 0, gy = 0, gz = 0;
    if (!kip) { for (let r = 0; r < 4; r++) { let p = 0; for (let q = 0; q < 4; q++) { const e = ((k + r - 1) * ny + j + q - 1) * nx + i - 1; p += w[4 + q] * (V[e] * w[0] + V[e + 1] * w[1] + V[e + 2] * w[2] + V[e + 3] * w[3]); } t += w[8 + r] * p; } return t; }
    for (let r = 0; r < 4; r++) { let p = 0, px = 0, py = 0; for (let q = 0; q < 4; q++) { const e = ((k + r - 1) * ny + j + q - 1) * nx + i - 1, v = V[e] * w[0] + V[e + 1] * w[1] + V[e + 2] * w[2] + V[e + 3] * w[3]; p += w[4 + q] * v; py += w[16 + q] * v; px += w[4 + q] * (V[e] * w[12] + V[e + 1] * w[13] + V[e + 2] * w[14] + V[e + 3] * w[15]); } t += w[8 + r] * p; gx += w[8 + r] * px; gy += w[8 + r] * py; gz += w[20 + r] * p; }
    E[0] = x; E[1] = y; E[2] = z; E[3] = t; E[4] = gx; E[5] = gy; E[6] = gz; return t;
  };
}
