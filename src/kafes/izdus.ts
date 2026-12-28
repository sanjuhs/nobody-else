/** Bölünmüş ağın dış derisini uzaklık alanına indirir; iç yüzler (kapak içi, ağız torbası, burun içi) kenardan yumuşakça izler. mm, bakışımlı ağ. */
import { normaller, type Kafes } from './ag.ts';
import type { Ag4, Bolum } from './bolme.ts';
import { yum } from './nitelik.ts';
import { kipKur } from '../yontu/sdf.ts';
export type Alan = (x: number, y: number, z: number) => number;

const DIS = /^(g$|t$|burun|kulak|goz\/[BFPCHS]|agiz\/[CMVD]|delik\/d1)/;
/** Parça dış deri mi? */
export const disDeri = (p: string) => DIS.test(p);
/** Köşe → parça sırası (`adlar`): sınırda dış halka içi, halka ızgarayı yener. `duzey`: q kaç kez bölünmüş. */
export function parcalar(k: Kafes, q: ArrayLike<number>, duzey: number, n: number): Uint16Array {
  const { adlar, yuz } = parcaAdlari(k), s = adlar.map((p) => (p === 'g' || p === 't' ? 1 : disDeri(p) ? 2 : 0)), P = new Uint16Array(n), S = new Int8Array(n).fill(-1); for (let i = 0; i < q.length; i++) { const f = yuz[i >> (2 + 2 * duzey)], v = q[i]; if (s[f] > S[v]) { S[v] = s[f]; P[v] = f; } } return P;
}
let son: { k: Kafes; adlar: string[]; yuz: Uint16Array } | undefined;
export function parcaAdlari(k: Kafes) { if (son?.k !== k) { const adlar = [...new Set(k.parca)], no = new Map(adlar.map((a, i) => [a, i])); son = { k, adlar, yuz: Uint16Array.from(k.parca, (p) => no.get(p)!) }; } return son!; }
/** Dudakların değdiği halka (`agiz/C`): yarığın dibi; `b` verilirse ince düzeye taşınır. */
export function yarikKur(k: Kafes): Uint8Array { return Uint8Array.from(k.adlar, (a) => (a.startsWith('agiz/C/') ? 1 : 0)); }
export function yarikBol(y: Uint8Array, b: Bolum): Uint8Array { const o = new Uint8Array(b.n); o.set(y); for (let i = 0; i < b.a.length; i++) o[b.n0 + i] = y[b.a[i]] & y[b.b[i]]; return o; }
/** Yüzeye inme payı 0–1. Göz pınarının tabanı (iç köşede kapakla küre arası) da yüzeyindir; dudak yarığının dibi inmez (karşı dudağa atlar), komşusunu izler. */
export function paylar(k: Kafes, P: Uint16Array, x: Float64Array, yarik: Uint8Array): Float32Array { const { adlar } = parcaAdlari(k), t = adlar.map((p) => (disDeri(p) ? 1 : p === 'goz/I1' ? 2 : 0)); return Float32Array.from(P, (p, v) => (yarik[v] ? 0 : t[p] < 2 ? t[p] : yum(23, 21.4, Math.abs(x[3 * v])))); }

/** Aynadaki köşe ve yüz. */
export interface Es { v: Uint32Array; f: Uint32Array }
export function esKafes(k: Kafes): Es { const h = k.parca.length / 2; return { v: Uint32Array.from(k.adlar, (a, i) => (a.endsWith('/L') ? k.ad.get(a.slice(0, -1) + 'R')! : a.endsWith('/R') ? k.ad.get(a.slice(0, -1) + 'L')! : i)), f: Uint32Array.from(k.parca, (_, i) => (i < h ? i + h : i - h)) }; }
export function esBol(e: Es, b: Bolum): Es {
  const F = e.f.length, v = new Uint32Array(b.n), f = new Uint32Array(4 * F), n = b.n0, o = b.n - F; v.set(e.v); for (let i = 0; i < b.a.length; i++) v[n + i] = b.kenar(e.v[b.a[i]], e.v[b.b[i]]);
  for (let i = 0; i < F; i++) { v[o + i] = o + e.f[i]; for (let j = 0; j < 4; j++) f[4 * i + j] = 4 * e.f[i] + ((4 - j) & 3); } return { v, f };
}
/** Yuvarlamadan doğan ayna farkını siler. */
export function esle(x: Float64Array, e: Es) { for (let v = 0; v < e.v.length; v++) { const w = e.v[v]; if (w < v) continue; if (w === v) { x[3 * v] = 0; continue; } const a = (x[3 * v] - x[3 * w]) / 2, b = (x[3 * v + 1] + x[3 * w + 1]) / 2, c = (x[3 * v + 2] + x[3 * w + 2]) / 2; x.set([a, b, c], 3 * v); x.set([-a, b, c], 3 * w); } }

/** Bütün köşeleri dış deride olan yüzler: normal yalnız bunlardan alınır (kapak rafı ve dudak kıyısı içe devrilmesin). */
export function disYuz(q: ArrayLike<number>, w: Float32Array): Uint32Array { let n = 0; const o = new Uint32Array(q.length); for (let i = 0; i < q.length; i += 4) if (w[q[i]] && w[q[i + 1]] && w[q[i + 2]] && w[q[i + 3]]) { o[n] = q[i]; o[n + 1] = q[i + 1]; o[n + 2] = q[i + 2]; o[n + 3] = q[i + 3]; n += 4; } return o.subarray(0, n); }
/** Sıradaki düzeyde izdüşümü atlanacak köşeler: çevresindeki kaba köşeler `esik` mm'den az kaydıysa bölme zaten yüzeydedir (hata her düzeyde ~1/16). */
export function susBul(kay: Float32Array, q: ArrayLike<number>, qi: ArrayLike<number>, n: number, esik: number): Uint8Array { const y = new Uint8Array(n).fill(1); for (let i = 0; i < q.length; i += 4) if (kay[q[i]] > esik || kay[q[i + 1]] > esik || kay[q[i + 2]] > esik || kay[q[i + 3]] > esik) for (let e = 4 * i; e < 4 * i + 16; e++) y[qi[e]] = 0; return y; }
/** `x`i yerinde değiştirir; köşe başına kaymayı (mm) verir. Köşe kendi (komşularıyla yumuşatılmış) normali boyunca Newton adımıyla sıfıra iner. */
export function izdus(x: Float64Array, c: Ag4, w: Float32Array, es: Es, f: Alan, sus?: Uint8Array): Float32Array {
  const n = c.n; for (let v = 0; v < n; v++) if (es.v[v] === v) x[3 * v] = 0; const q = disYuz(c.q, w), N = normaller(n, q, x), M = new Float64Array(3 * n), D = new Float64Array(3 * n), F0 = 4e-3;
  for (let i = 0; i < q.length; i += 4) for (let a = 0; a < 3; a++) { const t = N[3 * q[i] + a] + N[3 * q[i + 1] + a] + N[3 * q[i + 2] + a] + N[3 * q[i + 3] + a]; for (let j = 0; j < 4; j++) M[3 * q[i + j] + a] += t; }
  for (let v = 0; v < n; v++) { if (es.v[v] < v || !w[v] || (sus && sus[v])) continue; const X = x[3 * v], Y = x[3 * v + 1], Z = x[3 * v + 2]; if (X < -1e-6) throw new Error('izdüşüm: köşe karşı yanda'); // sol yan önce gelir
    let a = N[3 * v] + 0.15 * M[3 * v], b = N[3 * v + 1] + 0.15 * M[3 * v + 1], g = N[3 * v + 2] + 0.15 * M[3 * v + 2]; if (es.v[v] === v) a = 0; const l = Math.sqrt(a * a + b * b + g * g) || 1; a /= l; b /= l; g /= l;
    // Kip 1 en yakın parçayı aklında tutar, kip 2 (≤ 0,1 mm yanı) eğimi ucuza verir; 0,1 mm'den yakında tek adım yeter.
    let t = 0, en = 0, ev = 1e9; for (let i = 0; i < 6; i++) { kipKur(1); const v1 = f(Math.abs(X + t * a), Y + t * b, Z + t * g), m = Math.abs(v1); if (m < ev) { ev = m; en = t; } if (m < F0) break; const h = v1 > 0 ? -Math.min(0.08, v1) : Math.min(0.08, -v1); kipKur(2); const s = (f(Math.abs(X + (t + h) * a), Y + (t + h) * b, Z + (t + h) * g) - v1) / h; if (s < 0.6 && X < 60) break; /* normal yüzeye yan yatıyor: aşağıda eğim boyunca; kulakta kıvrımlar geniş, normal daha iyi */ t = Math.max(-3, Math.min(3, t - Math.max(-1.5, Math.min(1.5, v1 / Math.max(0.35, s))))); if (m < 0.1 && s > 0.5) { en = t; ev = 0; break; } } kipKur(0);
    if (ev > 0.03) { // normal yüzeyi dik kesmiyor (dar oluk, dudak yarığı): eğim boyunca en yakın yere
      let p = X, r = Y, z = Z, h = 0.03; for (let i = 0; i < 6; i++) { const u = f(Math.abs(p), r, z), gx = (f(Math.abs(p + h), r, z) - u) / h, gy = (f(Math.abs(p), r + h, z) - u) / h, gz = (f(Math.abs(p), r, z + h) - u) / h, k = Math.max(-1, Math.min(1, u)) / (gx * gx + gy * gy + gz * gz || 1); p -= k * gx; r -= k * gy; z -= k * gz; if (Math.abs(u) < F0) break; } if (es.v[v] === v) p = 0;
      const d = Math.sqrt((p - X) ** 2 + (r - Y) ** 2 + (z - Z) ** 2); if (d < 3) { en = d || 1e-9; a = (p - X) / en; b = (r - Y) / en; g = (z - Z) / en; } }
    en *= w[v]; const e = es.v[v]; D[3 * v] = en * a; D[3 * v + 1] = en * b; D[3 * v + 2] = en * g; if (e !== v) { D[3 * e] = -D[3 * v]; D[3 * e + 1] = D[3 * v + 1]; D[3 * e + 2] = D[3 * v + 2]; } }
  yay(D, c, w, n > 1e5 ? 5 : 14); const kay = new Float32Array(n); for (let v = 0, i = 0; v < n; v++, i += 3) { const a = D[i], b = D[i + 1], g = D[i + 2]; x[i] += a; x[i + 1] += b; x[i + 2] += g; kay[v] = Math.sqrt(a * a + b * b + g * g); } ac(x, q, n, M, es, f, sus); return kay;
}
/** Kıvrımda üst üste binen yüzleri açar: köşeleri komşu ortasına kayar, yüzeye yeniden iner. Kalan ters yüz sayısını verir. */
function ac(x: Float64Array, q: Uint32Array, n: number, M: Float64Array, es: Es, f: Alan, sus?: Uint8Array, tur = 8): number {
  let kotu = sus ? sus.map((v) => 1 - v) : new Uint8Array(n).fill(1); const h = 0.03; let say = 0; const g = [0, 0, 0], egim = (X: number, Y: number, Z: number) => { const u = f(Math.abs(X), Y, Z); g[0] = (f(Math.abs(X + h), Y, Z) - u) / h; g[1] = (f(Math.abs(X), Y + h, Z) - u) / h; g[2] = (f(Math.abs(X), Y, Z + h) - u) / h; return u; };
  for (let t = 0; t <= tur; t++) {
    const bak = kotu; kotu = new Uint8Array(n); say = 0; for (let i = 0; i < q.length; i += 4) { if (!(bak[q[i]] | bak[q[i + 1]] | bak[q[i + 2]] | bak[q[i + 3]])) continue; /* yalnız kıpırdayan köşelerin yüzleri */ const a = 3 * q[i], b = 3 * q[i + 1], d = 3 * q[i + 2], e = 3 * q[i + 3]; if (x[a] + x[b] + x[d] + x[e] < 0) continue;
      const u0 = x[d] - x[a], u1 = x[d + 1] - x[a + 1], u2 = x[d + 2] - x[a + 2], v0 = x[e] - x[b], v1 = x[e + 1] - x[b + 1], v2 = x[e + 2] - x[b + 2], X = u1 * v2 - u2 * v1, Y = u2 * v0 - u0 * v2, Z = u0 * v1 - u1 * v0, m0 = M[a] + M[b] + M[d] + M[e], m1 = M[a + 1] + M[b + 1] + M[d + 1] + M[e + 1], m2 = M[a + 2] + M[b + 2] + M[d + 2] + M[e + 2], k = X * m0 + Y * m1 + Z * m2;
      if (k > 0 && k * k > 0.3 * (X * X + Y * Y + Z * Z) * (m0 * m0 + m1 * m1 + m2 * m2)) continue; // başlangıç normaliyle uyumlu: sağlam
      egim((x[a] + x[b] + x[d] + x[e]) / 4, (x[a + 1] + x[b + 1] + x[d + 1] + x[e + 1]) / 4, (x[a + 2] + x[b + 2] + x[d + 2] + x[e + 2]) / 4); const l = X * g[0] + Y * g[1] + Z * g[2]; if (l > 0.1 * Math.sqrt((X * X + Y * Y + Z * Z) * (g[0] * g[0] + g[1] * g[1] + g[2] * g[2]))) continue; say++; for (let j = 0; j < 4; j++) kotu[q[i + j]] = 1; }
    if (!say || t === tur) break;
    const T = new Map<number, [number, number, number, number]>(); for (let i = 0; i < q.length; i += 4) for (let j = 0; j < 4; j++) if (kotu[q[i + j]]) { const v = q[i + j]; let s = T.get(v); if (!s) T.set(v, s = [0, 0, 0, 0]); for (const u of [q[i + ((j + 1) & 3)], q[i + ((j + 3) & 3)]]) { s[0] += x[3 * u]; s[1] += x[3 * u + 1]; s[2] += x[3 * u + 2]; s[3]++; } }
    for (const [v, s] of T) { const e = es.v[v]; let X = s[0] / s[3], Y = s[1] / s[3], Z = s[2] / s[3]; if (e === v) X = 0; for (let i = 0; i < 6; i++) { const u = egim(X, Y, Z), k = Math.max(-0.8, Math.min(0.8, u)) / (g[0] * g[0] + g[1] * g[1] + g[2] * g[2] || 1); X -= k * g[0]; Y -= k * g[1]; Z -= k * g[2]; if (e === v) X = 0; if (Math.abs(u) < 4e-3) break; } x[3 * v] = X; x[3 * v + 1] = Y; x[3 * v + 2] = Z; if (e !== v) { x[3 * e] = -X; x[3 * e + 1] = Y; x[3 * e + 2] = Z; } }
  } return say;
}
/** Kaymayı payı 1'den küçük köşelere komşularından taşır; uzaklaştıkça söner. */
export function yay(D: Float64Array, c: Ag4, w: Float32Array, tur = 14) {
  const q = c.q, yuz: number[] = [], ic: number[] = [], yer = new Int32Array(c.n).fill(-1); for (let i = 0; i < q.length; i += 4) if (w[q[i]] < 1 || w[q[i + 1]] < 1 || w[q[i + 2]] < 1 || w[q[i + 3]] < 1) { yuz.push(i); for (let j = 0; j < 4; j++) { const v = q[i + j]; if (w[v] < 1 && yer[v] < 0) { yer[v] = ic.length; ic.push(v); } } }
  const m = ic.length, E = new Float64Array(3 * m), k = new Uint16Array(m); for (const i of yuz) for (let j = 0; j < 4; j++) { const y = yer[q[i + j]]; if (y >= 0) k[y] += 2; } const D0 = new Float64Array(3 * m); ic.forEach((v, i) => { for (let a = 0; a < 3; a++) D0[3 * i + a] = w[v] * D[3 * v + a]; });
  for (let t = 0; t < tur; t++) { E.fill(0); for (const i of yuz) for (let j = 0; j < 4; j++) { const y = yer[q[i + j]]; if (y < 0) continue; const a = 3 * q[i + ((j + 1) & 3)], b = 3 * q[i + ((j + 3) & 3)]; E[3 * y] += D[a] + D[b]; E[3 * y + 1] += D[a + 1] + D[b + 1]; E[3 * y + 2] += D[a + 2] + D[b + 2]; } for (let i = 0; i < m; i++) { const v = ic[i], s = (1 - w[v]) * 0.97 / k[i]; for (let a = 0; a < 3; a++) D[3 * v + a] = D0[3 * i + a] + s * E[3 * i + a]; } }
}
