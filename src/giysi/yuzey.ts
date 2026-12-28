/** İnce ızgaranın satırları, düz kumaş koordinatları, vekil ağ (ışık atlası ve ışın ağacı) ve işlemcideki yüzey değeri (yuzey.wgsl ile aynı). */
import { BOLGELER, type Kafa } from '../sozlesme/kafa.ts';
import { MB } from './beden.ts';
import { A, type Kalip, type Kumas, N, NF, R, uzak, type V3, YK } from './kalip.ts';
export const FS = 4 * A + 2;
/** Satır: v (ızgara satırı), normal kayması, yukarı kayma (mm), normalin dönmesi (rad; > 2: yakanın iç yüzü). */
export function satirlar(K: Kumas): { s: number[][]; dis: number[]; ic: number[] } {
  const t = K.yaka.kalin / 2, s: number[][] = [], dis: number[] = [], kat = (v: number, n: number, y: number, a: number) => s.push([v, n, y, a]); for (const v of [3.6, 2.7, 1.8, 1, 0.4, 0]) kat(v, -t, 0, Math.PI); const ic = [0, 1, 2, 3, 5];
  for (let i = 5; i >= 1; i--) { const a = (i / 6) * Math.PI; kat(0, t * Math.cos(a), t * Math.sin(a), a); } for (let i = 0; i <= 12; i++) { if (i % 3 === 0) dis.push(s.length); kat(i / 3, t, 0, 0); } kat(4.04, 0.5 * t, 0, 0); kat(4.12, 0.1, 0, 0);
  for (let v = 4.4; v < 5; v += 0.3) kat(v, 0, 0, 0); for (let i = 0; i <= 3 * (R - 1 - YK - 1); i++) { if (i % 3 === 0) dis.push(s.length); kat(YK + 1 + i / 3, 0, 0, 0); } return { s, dis, ic };
}
/** ASTAR: yakanın iç yüzü birkaç santim sonra bitiyor, boyunla kumaş arasındaki boşluktan altta kalan deri (kesilen yerin içi) görünüyordu. İç yüzün altından boyna doğru inen kumaş boşluğu kapatır; ucu derinin içinde kalır. Dönme 4π fazla: `giysi.wgsl` astarı bundan tanır. Sınamalar ve ışık vekili görmez. */
export function astarSatir(K: Kumas): number[][] { const t = K.yaka.kalin / 2; return [[0.7, 0, 0], [0.8, 3, 1], [1.0, 7, 2.5], [1.4, 13, 3.5], [2.2, 22, 3], [3.2, 34, 2], [3.8, 46, 0]].map(([v, n, y]) => [v, -t - n, y, 4.5 * Math.PI]); }
/** İnce köşe → (parça x, parça y, dikiş boyunca yol, yaka kenarından uzaklık) mm. */
export function duzYer(K: Kumas, L: Kalip, S: number[][]): Float32Array {
  const o = new Float32Array(4 * FS * S.length), ara = (a: number, b: number, t: number) => a + (b - a) * t; let yb = 0; S.forEach(([v]) => {
    const j = Math.max(YK, Math.min(R - 2, Math.floor(v))), b = Math.max(0, v - j), uz = v < YK ? (v / YK) * K.yaka.bant : K.yaka.bant + ara(uzak(Math.max(YK, Math.floor(v))), uzak(Math.min(R - 1, Math.max(YK, Math.floor(v)) + 1)), Math.max(0, v - Math.floor(v)));
    for (let c = 0; c < FS; c++) { const on = c <= 4 * NF, u = (on ? c : c - 1) / 4, i = Math.min(Math.floor(u), on ? NF - 1 : A - 1), a = u - i, p = L.yer(i, j, on), q = L.yer(i + 1, j, on), k = L.yer(i, j + 1, on), l = L.yer(i + 1, j + 1, on), w = 4 * yb++; for (const e of [0, 1]) o[w + e] = ara(ara(p[e], q[e], a), ara(k[e], l[e], a), b); o[w + 2] = ara(L.yol[i], L.yol[i + 1], a); o[w + 3] = uz; }
  }); return o;
}
/**
 * ETEĞİN UZAMASI, DOKUDA: küçülen tişörtün altı aşağı uzatılır (yuzey.wgsl `kuc`); koordinat bunu bilmezse tane ve ilmek de uzar, pikselin ayak izi yatık bakışa benzer ve iri kırçıl açılır (8 yaşın göğsündeki sınır).
 * Izgara köşesi başına, birim uzama (gyY[0].w = 1) için parça koordinatına eklenecek kayma, mm: her kenarda "aşağı"nın kumaş düzlemindeki payı kadar artar (en küçük kareler). Uzamayan yerde tam 0. Yaşa bağlı değil: ilk kez 24'ün altına inilince bir kez.
 */
export function uzamaKay(L: Kalip, P: Float32Array, /** köşe başına aşağı kayma, mm (verilmezse eteğinki) */ kay?: Float64Array): Float32Array<ArrayBuffer> {
  const n = A * R, D = new Float64Array(n), y = new Float64Array(2 * n), o = new Float32Array(2 * n), no = (i: number, j: number) => ((i + A) % A) + j * A; for (let v = 0; v < n; v++) { const k = Math.max(0, -0.24 - P[3 * v + 1] / 1000) / 0.234; D[v] = kay ? kay[v] : (2000 * k * k) / (k + 0.15); }
  // Yüzeyde parça eksenlerinin (x, y) aşağıya bakan payı
  for (let j = YK; j < R; j++) for (let i = 0; i < A; i++) { const on = i < NF, a = L.yer(i, j, on), s = L.yer(i + 1, j, on), j1 = Math.min(R - 1, j + 1), j0 = Math.max(YK, j - 1), t1 = L.yer(i, j1, on), t0 = L.yer(i, j0, on), u = [s[0] - a[0], s[1] - a[1]], v = [t1[0] - t0[0], t1[1] - t0[1]], q = 1 / (u[0] * v[1] - u[1] * v[0]), U = [0, 1, 2].map((c) => P[3 * no(i + 1, j) + c] - P[3 * no(i, j) + c]), V = [0, 1, 2].map((c) => P[3 * no(i, j1) + c] - P[3 * no(i, j0) + c]), X = U.map((x, c) => (x * v[1] - V[c] * u[1]) * q), Y = U.map((x, c) => (V[c] * u[0] - x * v[0]) * q); y[2 * no(i, j)] = -X[1] / Math.hypot(...X); y[2 * no(i, j) + 1] = -Y[1] / Math.hypot(...Y); }
  const S = Array.from({ length: n }, (_, v) => v).filter((v) => D[v] > 0 && v >= YK * A), K = S.map((v) => { const i = v % A, j = Math.floor(v / A); return [no(i + 1, j), no(i - 1, j), ...(j > YK ? [v - A] : []), ...(j < R - 1 ? [v + A] : [])]; });
  for (let t = 0; t < 160; t++) for (let m = 0; m < S.length; m++) { const v = S[m]; for (let e = 0; e < 2; e++) { let s = 0; for (const w of K[m]) s += o[2 * w + e] + (D[v] - D[w]) * 0.5 * (y[2 * v + e] + y[2 * w + e]); o[2 * v + e] += 1.7 * (s / K[m].length - o[2 * v + e]); } } return o;
}
/** SARKAN KOL (yuzey.wgsl `kw`): omuz başından (KOLX, m) sonrası KOLW'lik bir yayla aşağı döner. Dokudaki karşılığı, mm. */
export const KOL = { KOLX: 0.195, KOLW: 0.055, KOLK: 2.3 };
export function kolKay(L: Kalip, P: Float32Array): Float32Array<ArrayBuffer> {
  const Q = P.slice(), D = new Float64Array(P.length / 3), [x0, w] = [1000 * KOL.KOLX, 1000 * KOL.KOLW]; for (let v = 0; v < D.length; v++) { const e = Math.abs(P[3 * v]) - x0; if (e <= 0) continue; const d = w * (1 - Math.exp(-e / w)); D[v] = KOL.KOLK * (e - d); Q[3 * v] = Math.sign(P[3 * v]) * (x0 + d); Q[3 * v + 1] -= D[v]; } return uzamaKay(L, Q, D);
}
export function inceUcgen(n: number, ilk = 0): Uint32Array { const o: number[] = []; for (let r = ilk; r < n - 1; r++) for (let c = 0; c < FS - 1; c++) { if (c === 4 * NF) continue; const a = r * FS + c, b = a + 1, d = a + FS, e = d + 1; o.push(a, b, d, b, e, d); } return Uint32Array.from(o); }
/** Yüzey noktası (mm) ve normali; P: ızgara (mm). */
export function yuzeyde(P: Float32Array, u: number, s: number[]): { p: V3; n: V3 } {
  const i = Math.floor(u), j = Math.min(R - 2, Math.floor(s[0])), a = u - i, b = s[0] - j, w = (t: number) => [(1 - t) ** 3 / 6, (4 - 6 * t * t + 3 * t ** 3) / 6, (1 + 3 * t + 3 * t * t - 3 * t ** 3) / 6, t ** 3 / 6], d = (t: number) => [-((1 - t) ** 2) / 2, (3 * t * t - 4 * t) / 2, (1 + 2 * t - 3 * t * t) / 2, (t * t) / 2], wa = w(a), wb = w(b), da = d(a), db = d(b), q = [0, 0, 0], U = [0, 0, 0], T = [0, 0, 0];
  const al = (x: number, y: number, c: number) => { const k = ((x % A) + A) % A, o = (r: number) => P[3 * (k + r * A) + c]; return y < 0 ? 2 * o(0) - o(1) : y >= R ? 2 * o(R - 1) - o(R - 2) : o(y); }; for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) for (let c = 0; c < 3; c++) { const v = al(i + x - 1, j + y - 1, c); q[c] += wa[x] * wb[y] * v; U[c] += da[x] * wb[y] * v; T[c] += wa[x] * db[y] * v; }
  const n = [U[1] * T[2] - U[2] * T[1], U[2] * T[0] - U[0] * T[2], U[0] * T[1] - U[1] * T[0]], l = Math.hypot(...n), m = Math.hypot(...T); for (let c = 0; c < 3; c++) { n[c] /= l; q[c] += s[1] * n[c] - (s[2] * T[c]) / m; } return { p: q as V3, n: n as V3 };
}
/** Vekil: dış yüz ızgaranın kendisi, yakada iç yüz de var (boyundan bakan ışın içeriden görür). no: ince köşe. */
export function vekilKur(sat: ReturnType<typeof satirlar>): { no: Uint32Array; ucgen: number[]; uv: Float32Array } {
  const no: number[] = [], uv: number[] = [], F: number[] = [], sut = (i: number) => (i > NF ? 4 * i + 1 : 4 * i), ekle = (r: number, j: number) => { for (let i = 0; i < A; i++) { no.push(r * FS + sut(i)); uv.push(HUCRE[0] + (HUCRE[2] * (i + 0.5)) / A, HUCRE[1] + (HUCRE[3] * (j + 0.5)) / R); } }; sat.dis.forEach((r, j) => ekle(r, j)); sat.ic.forEach((r) => ekle(r, 1));
  const bant = (a: number, b: number) => { for (let i = 0; i < A; i++) { const e = (i + 1) % A; F.push(a * A + i, a * A + e, b * A + i, a * A + e, b * A + e, b * A + i); } }; for (let j = 0; j < R - 1; j++) bant(j, j + 1); for (let j = 0; j < sat.ic.length - 1; j++) bant(R + j, R + j + 1); bant(R + sat.ic.length - 1, 0); return { no: Uint32Array.from(no), ucgen: F, uv: Float32Array.from(uv) };
}
/** Kumaşın çıkan ışığının UV karesindeki yeri (şablonun boş köşesi): x, y, en, boy. */
export const HUCRE = [0.004, 0.004, 0.3, 0.045]; export const ORTA = N;
/** Yaka dikişinin ~8 mm altında kalan deri üçgenleri çizilmez. */
export function gorunenDeri(K: Pick<Kafa, 'ucgen' | 'konum' | 'bolge'>, P: Float32Array): Uint32Array {
  const E = new Float32Array(361), t = new Float64Array(A), f = new Float64Array(A); for (let i = 0; i < A; i++) { const v = 3 * (i + (YK + 2) * A), x = P[v] - MB[0], y = P[v + 1] - MB[1], z = P[v + 2] - MB[2]; t[i] = Math.acos(y / Math.hypot(x, y, z)); f[i] = Math.atan2(x, z); }
  for (let q = 0; q <= 360; q++) { const a = ((q - 180) * Math.PI) / 180; let en = 9, d = 0; for (let i = 0; i < A; i++) { let u = Math.abs(f[i] - a); if (u > Math.PI) u = 2 * Math.PI - u; if (u < en) { en = u; d = t[i]; } } E[q] = d; }
  const o: number[] = [], B = BOLGELER.indexOf('govde'), C = BOLGELER.indexOf('boyun'), { ucgen: F, konum: X, bolge } = K; for (let i = 0; i < F.length; i += 3) { const b = bolge[F[i]]; if (b === B || b === C) { const v = 3 * F[i], x = 1000 * X[v] - MB[0], y = 1000 * X[v + 1] - MB[1], z = 1000 * X[v + 2] - MB[2]; if (Math.acos(y / Math.hypot(x, y, z)) > E[Math.round((Math.atan2(x, z) * 180) / Math.PI + 180)]) continue; } o.push(F[i], F[i + 1], F[i + 2]); } return Uint32Array.from(o);
}
