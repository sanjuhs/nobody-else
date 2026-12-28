/**
 * Hedef adam: referans portrelere oturtulmuş biçim. Darbesiz, bakışımlı `S`den iki parça:
 * gövde = yer değiştirme (0. düzey 0,2 mm + 1. düzey artık 0,15 mm); kıvrım = gövdenin normali boyunca kayma (2. düzey + 3. düzey artık);
 * açma = dar oluklarda birbirini delen yüzleri ayıran seyrek kayma (0,03 mm).
 * Köşe sırası, UV ve üçgenler değişmez.
 */
import type { V3 } from '../sozlesme/kafa.ts';
import { normaller, type Kafes } from './ag.ts';
import type { Bolum } from './bolme.ts';
import { CUKUR } from './cukur_tablo.ts';
import { BOYUN } from './boyun_tablo.ts';
import { baytlar } from './dizi.ts';
import { GOLGE } from './golge_tablo.ts';
import { GOVDE } from './govde_tablo.ts';
import { HEDEF, HEDEF_GOZ } from './hedef_tablo.ts';
import { kodOku } from './kod.ts';
import { KAPAK } from './kapak_tablo.ts';
import { KULAK } from './kulak_tablo.ts';

/** Göz küresi merkezleri (mm; sol, sağ): kapak kenarı ve iris yerinden. */
export const GOZLER = HEDEF_GOZ as [V3, V3];
/** Katmanların yuvarlama adımı (mm): gövde 0 ve 1, kıvrım 2 ve 3, açma. Yazan araçlar buradan okur. */
export const ADIM = [0.2, 0.15, 0.055, 0.07, 0.045], BAGLAM = 80;
/** Boynun altı (sırt, omuz, göğüs) ayrı tabloda (0. düzey + 1. düzey artık): üretilmiş portrelerin siluetlerine oturur, baş sıfır kalır. */
export const GOVDE_ADIM = [0.4, 0.3];
/** İki kulak ayrı tabloda (1. düzey + 2. ve 3. düzey artık), 3. düzeyde eklenir: ışıktan çözülür. */
export const KULAK_ADIM = [0.2, 0.12, 0.09];
/** Göz çukuru, burun kökü ve yan duvarı: gövdenin normali boyunca kayma (1. düzey + 2. düzey artık, mm); üretilmiş portrenin gölgesinden, kapak kenarı sıfır kalır. */
export const CUKUR_ADIM = [0.2, 0.08];
/** Yüzün büyük, yumuşak biçimi (alın köşesi, şakak, yanak, çene altı): 1. düzeyde dikme boyunca kayma (mm); ışıktan çözülür. Göz çevresi, dudak, burun deliği, kulak sıfır kalır. */
export const GOLGE_ADIM = 0.08;
/** Boyun: kirişler, çene altı, gırtlak, ense (çene kenarının altı); `golge` gibi dikme boyunca kayma, 1. düzey + 2. düzey artık (mm). */
export const BOYUN_ADIM = [0.24, 0.26];
/** Küçük sıralı komşular (yüz kenarları): tahmin ve bağlam bunlardan. */
function onceki(n: number, q: ArrayLike<number>): { bas: Uint32Array; kom: Uint32Array } {
  const bas = new Uint32Array(n + 1), L = q.length; for (let i = 0; i < L; i++) { const a = q[i], b = q[(i & 3) === 3 ? i - 3 : i + 1]; bas[(a > b ? a : b) + 1]++; } for (let i = 0; i < n; i++) bas[i + 1] += bas[i];
  const yer = bas.slice(), kom = new Uint32Array(bas[n]); for (let i = 0; i < L; i++) { const a = q[i], b = q[(i & 3) === 3 ? i - 3 : i + 1]; if (a > b) kom[yer[a]++] = b; else kom[yer[b]++] = a; } return { bas, kom };
}
/** Bir katman: her köşede `d` sayı; `sayi(bağlam, tahmin, sıra)` okurken kodu çözer, yazarken kodlar. `tahmin`: komşu ortalaması (yalnız 0. ve 4. katman). */
export function katman(n: number, q: ArrayLike<number>, d: number, k: number, sayi: (c: number, tahmin: number, i: number) => number): Int32Array {
  const { bas, kom } = onceki(n, q), Q = new Int32Array(n * d), A = new Int32Array(n);
  for (let v = 0; v < n; v++) {
    const a = bas[v], b = bas[v + 1]; let s = 0; for (let i = a; i < b; i++) s += A[kom[i]]; const m = b > a ? s / (b - a) : 6, g = m < 0.05 ? 0 : m < 0.5 ? 1 : m < 1.5 ? 2 : m < 4 ? 3 : m < 10 ? 4 : m < 25 ? 5 : m < 70 ? 6 : 7; let top = 0;
    for (let e = 0; e < d; e++) { let t = 0; if (!(k & 3)) { for (let i = a; i < b; i++) t += Q[d * kom[i] + e]; t = b > a ? Math.round(t / (b - a)) : 0; } const r = sayi(16 * k + 8 * +(e > 0) + g, t, d * v + e); Q[d * v + e] = t + r; top += Math.abs(r); } A[v] = d > 1 ? top / 1.5 : 2 * top;
  }
  return Q;
}
/** Bütün düzeylerin dörtgenleri art arda: seyrek katmanda eski köşenin de kendi düzeyinden küçük sıralı komşusu olur. */
export const hepsi = (l: ArrayLike<number>[]) => { const q = new Uint32Array(l.reduce((a, b) => a + b.length, 0)); let i = 0; for (const a of l) { q.set(a, i); i += a.length; } return q; };
/** Yanağın düz yeri (burun-dudak oluğu ile kulak arası): portre oturtmasının 7–15 mm'lik dalgası burada gürültüdür, sıyıran ışıkta dikey kıvrım gibi görünür (24.12.2026). */
const yanakta = (X: Float64Array, v: number): number => { const x = Math.abs(X[3 * v]) - 53, y = X[3 * v + 1] + 40, q = (x / 16) ** 2 + (y / 42) ** 2; return X[3 * v + 2] < -10 ? 0 : Math.max(0, Math.min(1, 1.6 - 1.6 * q)); };
/** Köprücük üstü ve omuz: kıvrım katmanı eski gövdeye göreydi, gövde tablosuyla orada kanca gibi bir çizgi bırakıyordu. */
const omuzda = (X: Float64Array, v: number): number => { const k = (t: number) => { const u = Math.max(0, Math.min(1, t)); return u * u * (3 - 2 * u); }; return k((Math.abs(X[3 * v]) - 42) / 12) * k((-114 - X[3 * v + 1]) / 12) * k((34 - X[3 * v + 2]) / 14); };
/** Kapağın çevresinde çukur kayması göz küresinin gerisindeki noktadan dışarı yönde: kıvrımda katlı duran derinin iki yüzü birlikte gider (kendi normalleri ters, birbirini delerlerdi). 1: yalnız bu yön, 0: yalnız normal. */
const kapakta = (x: number, y: number, m: V3): number => { const r = Math.hypot((x - m[0]) / 17, (y - m[1] - 3) / 12), t = Math.max(0, Math.min(1, (1.35 - r) / 0.3)); return t * t * (3 - 2 * t); };
/** Üst kapak: kıvrımın yeri, iç ucu ve kenarın dolgunluğu; kaba kafesin P, C, H, S halkaları (mm). Kapak ön kenarı yerinde kalır. */
export const KAPAK_ADIM = 0.1;
/** `kaba` + `ince`: en ince düzeyde yer değiştirme (mm). `ince`: yaşla güçlenen / sönen kıvrım (kapak, dudak, kulak, burun deliği yakınında söner, orada `kaba`ya geçer). `xd`: düzeylerin `S` konumu. */
export function hedefKay(k: Kafes, d: Bolum[], xd: Float64Array[], acik: (v: number) => boolean): { kaba: Float32Array; ince: Float32Array } {
  const oku = kodOku(baytlar(HEDEF), BAGLAM), b1 = d[0], al = (n: number, q: ArrayLike<number>, m: number, i: number) => { const Q = katman(n, q, m, i, (c) => oku(c)), y = new Float32Array(Q.length); for (let j = 0; j < y.length; j++) y[j] = ADIM[i] * Q[j]; return y; };
  const k0 = al(k.n, k.q, 3, 0), o = GOVDE ? kodOku(baytlar(GOVDE), 32) : undefined, govde = (n: number, q: ArrayLike<number>, i: number, y: Float32Array) => { if (o) katman(n, q, 3, i, (c) => o(c)).forEach((v, j) => { y[j] += GOVDE_ADIM[i] * v; }); }; govde(k.n, k.q, 0, k0);
  let kaba = b1.tasi(k0), m = new Float32Array(b1.n), h = new Float32Array(0); const r = al(b1.n, b1.q, 3, 1); for (let j = 0; j < r.length; j++) kaba[j] += r[j] * (1 - yanakta(xd[0], (j / 3) | 0)); govde(b1.n, b1.q, 1, kaba); for (let v = 0; v < b1.n; v++) m[v] = +acik(v);
  let golge = new Float32Array(0); if (GOLGE || BOYUN) { const X = xd[0].slice(); for (let j = 0; j < X.length; j++) X[j] += kaba[j]; const N = normaller(b1.n, b1.q, X); golge = new Float32Array(3 * b1.n); const ekle = (o: (c: number) => number, g: Bolum, N: Float64Array, i: number, a: number) => { const Q = katman(g.n, g.q, 1, i, (c) => o(c)); for (let j = 0; j < golge.length; j++) golge[j] += a * Q[(j / 3) | 0] * N[j]; }, o = BOYUN ? kodOku(baytlar(BOYUN), 32) : undefined; if (GOLGE) ekle(kodOku(baytlar(GOLGE), 16), b1, N, 0, GOLGE_ADIM); if (o) ekle(o, b1, N, 0, BOYUN_ADIM[0]); for (let i = 1; i < d.length; i++) { golge = d[i].tasi(golge); if (o && i === 1) { const Y = d[1].tasi(kaba); for (let j = 0; j < Y.length; j++) Y[j] += xd[1][j]; ekle(o, d[1], normaller(d[1].n, d[1].q, Y), 1, BOYUN_ADIM[1]); } } }
  for (let i = 1; i < d.length; i++) { kaba = d[i].tasi(kaba); m = d[i].tasi(m, 1); if (i > 2) { h = d[i].tasi(h, 1); continue; } const e = al(d[i].n, d[i].q, 1, i + 1); for (let v = 0; v < e.length; v++) e[v] *= (1 - yanakta(xd[i], v)) * (1 - omuzda(xd[i], v)); if (i > 1) { h = d[i].tasi(h, 1); for (let v = 0; v < h.length; v++) h[v] += e[v]; } else h = e; }
  let c = new Float32Array(0); if (CUKUR && d.length > 1) { const o = kodOku(baytlar(CUKUR), 32), kat = (n: number, q: ArrayLike<number>, i: number) => Float32Array.from(katman(n, q, 1, i, (b) => o(b)), (v) => CUKUR_ADIM[i] * v), c1 = kat(b1.n, b1.q, 0), r = kat(d[1].n, d[1].q, 1); c = d[1].tasi(c1, 1); for (let v = 0; v < c.length; v++) c[v] += r[v]; for (let i = 2; i < d.length; i++) c = d[i].tasi(c, 1); }
  const s = d.length - 1, ince = new Float32Array(kaba.length); if (!s) return { kaba, ince };
  const X = xd[s].slice(); for (let j = 0; j < X.length; j++) X[j] += kaba[j]; const N = normaller(d[s].n, d[s].q, X); for (let v = 0; v < h.length; v++) if (h[v]) for (let e = 3 * v; e < 3 * v + 3; e++) { const t = h[v] * N[e]; ince[e] = m[v] * t; kaba[e] += (1 - m[v]) * t; }
  for (let v = 0; v < c.length; v++) if (c[v]) { const j = 3 * v, m = GOZLER[X[j] > 0 ? 0 : 1], a = [X[j] - m[0], X[j + 1] - m[1], X[j + 2] - m[2] + 24], l = Math.hypot(...a), w = kapakta(X[j], X[j + 1], m); for (let e = 0; e < 3; e++) kaba[j + e] += c[v] * ((1 - w) * N[j + e] + (w * a[e]) / l); }
  if (KAPAK && s === 2) { const o = kodOku(baytlar(KAPAK), 16); let t = Float32Array.from(katman(k.n, k.q, 3, 0, (b) => o(b)), (v) => KAPAK_ADIM * v); for (const b of d) t = b.tasi(t); for (let j = 0; j < t.length; j++) kaba[j] += t[j]; }
  for (let j = 0; j < golge.length; j++) kaba[j] += golge[j];
  if (s === 2) { const a = al(d[2].n, hepsi([k.q, ...d.map((b) => b.q)]), 3, 4); for (let j = 0; j < a.length; j++) kaba[j] += a[j];
    if (KULAK) { const o = kodOku(baytlar(KULAK), 48); let y = new Float32Array(3 * d[0].n); d.forEach((b, i) => { if (i) y = b.tasi(y); katman(b.n, b.q, 3, i, (c) => o(c)).forEach((v, j) => { y[j] += KULAK_ADIM[i] * v; }); }); for (let j = 0; j < y.length; j++) kaba[j] += y[j]; } }
  return { kaba, ince };
}
