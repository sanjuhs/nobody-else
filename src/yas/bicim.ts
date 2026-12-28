/**
 * YAŞIN BİÇİMİ: 8, 24 ve 90 kendi başına birer baş. Her birinin tablosu ayrı dosyada (`tablo08.ts`, `tablo24.ts`, `tablo90.ts`), dayanağı 58 değil DEĞİŞMEYEN ŞABLON (`S`: darbesiz, bakışımlı baş).
 * Dört düzey: 0 ve 1 kafes kayması (x, y, z); 2 yüzeyin kendi çatısında (dik, iki yatay); 3 yalnız yüzeye dik. Şablonun ince ayrıntısı yalnız kulak, burun deliği, ağız içi ve kapağın iç yüzünde altta kalır; yüzün kendisi pürüzsüz tabandan başlar:
 * 58'in kıvrımı, kapağı, dudak çizgisi genç yüzde alttan sırıtmaz. Yakanın altı her yaşta 58'in ölçeklenmiş bedenidir (tişörtle birebir). Yaşlar arası doğrusal karışır; kartta da işlemcide de aynı toplama.
 */
import type { V3 } from '../sozlesme/kafa.ts';
import { type Kafes, normaller } from '../kafes/ag.ts';
import type { Ag4, Bolum } from '../kafes/bolme.ts';
import { baytlar } from '../kafes/dizi.ts';
import { katman } from '../kafes/hedef.ts';
import { kodOku } from '../kafes/kod.ts';
import { kulakIci, kulakYas } from '../kafes/kulak_yas.ts';
import { agirlik, BEDEN, SIRA, type Agirlik } from './yas.ts';
import { boyunDoldur } from './boyun8.ts';
import { yanakOturt } from './yanak8.ts';
import * as T08 from './tablo08.ts';
import * as T24 from './tablo24.ts';
import * as T90 from './tablo90.ts';

/** `ADIM`: dört düzeyin yuvarlama adımı, mm; `GOZ`: göz küresi merkezinin 58'e göre kayması (sol, sağ), mm. */ export interface YasTablo { FARK: string; ADIM: readonly number[]; GOZ: readonly (readonly number[])[] }
/** 8, 24, 90. */ export const TABLO: readonly YasTablo[] = [T08, T24, T90]; export const YAS_BAGLAM = 64; /** 2. düzeyde yatay kayma göze az görünür: adımı bu kat kaba. */ export const YATAY = 2.5;
export const gozKay = (w: Agirlik): [V3, V3] => [0, 1].map((g) => [0, 1, 2].map((a) => SIRA.reduce((t: number, s, j) => t + w[s] * TABLO[j].GOZ[g][a], 0))) as [V3, V3];
/** Bir biçimin 1. düzeydeki yumuşak tabanı `U` (en ince düzeye bölününce köşelerde biçimin kendisi) ve ondan artan ince ayrıntının yüzde kalan payı `pay` (0: ayrıntı kalır, 1: silinir). mm */
function ayir(k: Kafes, d: Bolum[], X: ArrayLike<number>, burun = 0.55): { U: Float32Array; Y: Float32Array; pay: Float32Array } {
  const b1 = d[0], tasi = (v: Float32Array): Float32Array => { for (let i = 1; i < d.length; i++) v = d[i].tasi(v); return v; }, n1 = b1.n; let U = Float32Array.from({ length: 3 * n1 }, (_, i) => X[i]); for (let t = 0; t < 4; t++) { const Y = tasi(U); U = U.map((v, i) => v + X[i] - Y[i]); } const Y = tasi(U);
  // 0/1 pay kafeste; bölme onu yumuşatır. Kıvrımlı parçaya değen dörtgenler dışarıda.
  const m0 = Float32Array.from(k.adlar, (a) => (/^(g|t|goz\/[SHCFP]|agiz\/([DVM]\d?))(\/|$)/.test(a) ? 1 : /^burun\/N/.test(a) || (burun === 1 && a.startsWith('burun')) ? burun : 0)), ko = Float32Array.from(k.adlar, (a) => +!/^(kulak|delik|goz\/[BI]|agiz\/[Cgbi])/.test(a)); for (let f = 0; f < k.q.length; f += 4) { const t = Math.min(ko[k.q[f]], ko[k.q[f + 1]], ko[k.q[f + 2]], ko[k.q[f + 3]]); if (!t) for (let c = 0; c < 4; c++) m0[k.q[f + c]] = 0; }
  let m = new Float32Array(3 * k.n); m0.forEach((v, i) => { m[3 * i] = v; }); for (const b of d) m = b.tasi(m) as typeof m; return { U, Y, pay: Float32Array.from({ length: m.length / 3 }, (_, i) => Math.max(0, Math.min(1, m[3 * i]))) };
}
/** Yakanın kaç mm altında (58'in uzayı): dikilmiş yakanın üst kenarı, ensede y = −120, önde −188. */
const YZ = [-85, -75, -47, -38, 4, 10, 35, 45], YY = [-120, -125, -130, -137, -158, -166, -186, -188]; export const yakaAlti = (y: number, z: number): number => { let i = 0; while (i < 6 && z > YZ[i + 1]) i++; const t = Math.max(0, Math.min(1, (z - YZ[i]) / (YZ[i + 1] - YZ[i]))); return YY[i] + t * (YY[i + 1] - YY[i]) - y; };
/** 8 yaş: ince düzeyin kabartısı yakanın kaç mm üstünde sönmeye başlar, kaç mm'de biter (58'in uzayı). Çizgide birden kesilince boyun çukurunun altında 70°'lik basamak kalıyordu; çocuğun geniş yakası orayı gösteriyor. */ const SON8 = [10, 9] as const;
/** Bütün yaşların ortak dayanağı. */
export interface YasAg { k: Kafes; d: Bolum[]; /** şablonun yumuşak tabanı, 1. düzey */ U: Float32Array; /** şablonun altta kalan ince ayrıntısı, en ince düzey */ ayr: Float32Array; /** 0 yüz ve boyun, 1 yakanın altı (58'in bedeni) */ g: Float32Array; /** 8 yaşta ince kabartının payı: yakaya doğru söner */ g8: Float32Array; Y58: ArrayLike<number> }
export function yasAg(k: Kafes, d: Bolum[], S: ArrayLike<number>, Y58: ArrayLike<number>): YasAg {
  const { U, Y, pay } = ayir(k, d, S), ayr = Y.map((v, i) => (S[i] - v) * (1 - pay[(i / 3) | 0])), gec = (bas: number, boy: number) => pay.map((_, v) => { const t = Math.max(0, Math.min(1, (yakaAlti(Y58[3 * v + 1], Y58[3 * v + 2]) + bas) / boy)); return t * t * (3 - 2 * t); }); return { k, d, U, ayr, g: gec(1, 8), g8: gec(SON8[0], SON8[1]).map((v) => 1 - v), Y58 };
}
/** Yüzeyin çatısı: köşe başına dik, yatay, yatay (9 sayı). */
export function cati(b: Ag4, X: ArrayLike<number>): Float32Array { const N = normaller(b.n, b.q, X), o = new Float32Array(9 * b.n); for (let v = 0; v < b.n; v++) { const x = N[3 * v], y = N[3 * v + 1], z = N[3 * v + 2], dik = Math.abs(y) > 0.9; let a = dik ? 0 : -z, c = dik ? z : 0, e = dik ? -y : x; const u = 1 / (Math.hypot(a, c, e) || 1); a *= u; c *= u; e *= u; o.set([x, y, z, a, c, e, y * e - z * c, z * a - x * e, x * c - y * a], 9 * v); } return o; }
/** Bir düzeyin sayıları: okurken koddan, yazarken hedeften. `P`: o düzeyde şu ana dek kurulan yer (0. düzeyde kayma: hep sıfır). */
export type Kaynak = (i: number, b: Ag4, dal: number, P: Float32Array, C?: Float32Array) => Int32Array;
/** Bir yaşın en ince düzeyde köşeleri, mm (kapak küreden açılmadan). */
export function yasYer(a: YasAg, s: 0 | 1 | 3, A: readonly number[], al: Kaynak): Float32Array {
  const [b1, b2, b3] = a.d, D0 = Float32Array.from(al(0, a.k, 3, new Float32Array(3 * a.k.n)), (v) => v * A[0]); let X = b1.tasi(D0); X = X.map((v, i) => v + a.U[i]); const Q1 = al(1, b1, 3, X); X = b2.tasi(X.map((v, i) => v + A[1] * Q1[i]));
  let C = cati(b2, X); const Q2 = al(2, b2, 3, X, C); for (let v = 0; v < b2.n; v++) for (let e = 0; e < 3; e++) { const q = Q2[3 * v + e] * A[2] * (e ? YATAY : 1); if (q) for (let c = 0; c < 3; c++) X[3 * v + c] += q * C[9 * v + 3 * e + c]; }
  X = b3.tasi(X); const { olcek: o, kay } = BEDEN; for (let v = 0; v < b3.n; v++) { const g = a.g[v]; for (let c = 0; c < 3; c++) { const i = 3 * v + c, x = X[i] + a.ayr[i]; X[i] = g ? x + g * (a.Y58[i] * o[s][c] + 1000 * kay[s][c] - x) : x; } }
  C = cati(b3, X); const Q3 = al(3, b3, 1, X, C); for (let v = 0; v < b3.n; v++) if (Q3[v]) { const h = s ? Q3[v] * A[3] : Q3[v] * A[3] * a.g8[v]; for (let c = 0; c < 3; c++) X[3 * v + c] += h * C[9 * v + c]; } return X;
}
/** 8, 24, 90'nın en ince düzeyde 58'den farkı (mm, asıl köşe sırası). `S`: şablon; `Y58`: kapağı açılmamış 58. */
export function yasFark(k: Kafes, d: Bolum[], S: ArrayLike<number>, Y58: ArrayLike<number>): Float32Array[] {
  const a = yasAg(k, d, S, Y58), ic = kulakIci(k, d); return SIRA.map((s, j) => { const T = TABLO[j]; if (!T.FARK) return new Float32Array(3 * k.n); const oku = kodOku(baytlar(T.FARK), YAS_BAGLAM); const Y = yasYer(a, s, T.ADIM, (i, b, dal) => katman(b.n, b.q, dal, i, (c) => oku(c))); return kulakYas(d, j, s ? Y : yanakOturt(boyunDoldur(Y)), Y58, ic).map((v, i) => v - Y58[i]); });
}
/** Oturtma dayanağı (sayfada çalışmaz): 58'in kıvrımı ve ince kabartısı alınmış hâlinin 58'den farkı, mm. */
export function yalinFark(k: Kafes, d: Bolum[], kivrim: Float32Array, Y58: ArrayLike<number>): Float32Array { const X = Float32Array.from(Y58, (v, i) => v - kivrim[i]), { Y, pay } = ayir(k, d, X, 1); return X.map((v, i) => -kivrim[i] - (v - Y[i]) * pay[(i / 3) | 0]); }
/** O yaşın köşeleri = 58 + Σ w · fark; 58'de `Y58`in kopyası. */
export function yasKat(Y58: Float64Array, fark: ArrayLike<number>[], yas: number): Float64Array { const Y = new Float64Array(Y58), w = agirlik(yas); SIRA.forEach((s, j) => { const c = w[s], f = fark[j]; if (c) for (let i = 0; i < Y.length; i++) Y[i] += c * f[i]; }); return Y; }
