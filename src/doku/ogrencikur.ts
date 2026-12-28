/**
 * ÖĞRENCİ: portreden ölçülmüş cildin sayıları (`ogrenci.ts`) → gölgelendiricinin çizeceği atomlar ve küçük ızgaralar. Yer şablon UV'sinde, uzunluk UV karesinde mm.
 * Kabartı atomu: yönlü pencere (1 − u²)² × (çift kesit: oluk / sırt + tek kesit: kıvrımın bir yanı). Renk atomu: Gauss lekesi (ln melanin, ln kan); uzun ve kızıl olanı kılcal damar.
 * Izgara: kübik B-eğri katsayısı, 6 bit, satır boyunca farkı yazılı.
 */
import { AYRINTI_KAB, AYRINTI_RENK } from './ayrintiharita.ts';
import { BOYUN_YON } from './boyunharita.ts';
import { DOKU_ADAM } from './dokuharita.ts';
import { KULAK_ADAM, KULAK_EN } from './kulakharita.ts';
import { OGRENCI } from './ogrenci.ts';
import { ORTA_ADAM, ORTA_KUTU } from './ortaharita.ts';
import { YAN_ADAM, YAN_KUTU } from './yanharita.ts';
const HARF = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/', KOD = /* @__PURE__ */ (() => { const k = new Uint8Array(128); for (let i = 0; i < 64; i++) k[HARF.charCodeAt(i)] = i; return k; })();
/** kabartı kesiti σ, yarı boy; renk lekesi σ, boy / σ (mm) */ const EN = /* @__PURE__ */ (() => OGRENCI.en as number[])(), SV = /* @__PURE__ */ EN.slice(0, 4), BU = /* @__PURE__ */ EN.slice(4, 8), RSV = /* @__PURE__ */ EN.slice(8, 12), RB = /* @__PURE__ */ EN.slice(12, 16);
export const IZGARA = 96;
/** ızgara katmanları (rgba): 0 = ln melanin, ln kan, renk payı, iri yükseklik (mm); 1 = kabartı payı, ince kabartı (mm), ince melanin, ince kan (ln, sapma); 2 = 1–4 mm'de atomların bıraktığı yükseklik gücü (mm), boşluk payı (sakal, kaş, boynun üstü: fotoğrafta deriyi kıl örtüyor, ölçülmüş ince doku yok; harita.wgsl istatistikten doldurur), boyun payı; 3 = hücre ağının gücü (mm), ölçeği (0 ince … 1 iri), dağınık kızarıklık payı (deri.ts yazar), atomların kalan payı */
export interface Ogrenci { kab: Float32Array<ArrayBuffer>; renk: Float32Array<ArrayBuffer>; izgara: Float32Array<ArrayBuffer>; /** ızgara değeri (kübik B-eğri) */ oku: (ad: string, u: number, v: number) => number }
/** Kulağın ölçülmüş rengi: baş uzayında yer (mm) → [ln melanin, ln kan, oksijen]. Sayılar UV ızgarasında değil 3B noktada durur: kulakta UV yön yön 2–5 kat gerilir, ızgaranın hücresi kıvrım boyunca çizgi çizgi uzuyordu. */
export function kulakAc(): (p: readonly number[]) => [number, number, number] {
  const y = (['L', 'R'] as const).map((s) => { const [n, kutu, ...t] = KULAK_ADAM[s], v = t.map((z, k) => Float32Array.from({ length: n }, (_, i) => kutu[2 * k] + (KOD[z.charCodeAt(i)] / 63) * (kutu[2 * k + 1] - kutu[2 * k]))); return { n, v }; });
  return (p) => { const { n, v } = y[p[0] > 0 ? 0 : 1], s = [0, 0, 0]; let W = 0; for (let i = 0; i < n; i++) { const e = (p[0] - v[0][i]) ** 2 + (p[1] - v[1][i]) ** 2 + (p[2] - v[2][i]) ** 2, w = (e < 60 ? Math.exp(-e / (2 * KULAK_EN * KULAK_EN)) : 0) + 1e-3 / (1 + e * e); W += w; for (let k = 0; k < 3; k++) s[k] += w * v[3 + k][i]; } return [s[0] / W, s[1] / W, s[2] / W]; };
}
/** Orta boy renk (3–20 mm; kızarıklık bulutu, leke): UV → [ln melanin, ln kan, oksijen] eki; kutunun dışında null. */
export const ortaAc = (): ((u: number, v: number) => [number, number, number] | null) => kutuAc(ORTA_KUTU, [ORTA_ADAM.mel, ORTA_ADAM.kan, ORTA_ADAM.ok]) as (u: number, v: number) => [number, number, number] | null;
/** Kıl altı ve kıyısı (saç, favori, şakak): temiz deriden süren mutlak boya, UV → [ln melanin, ln kan, oksijen, pay]. */
export const yanAc = (): ((u: number, v: number) => [number, number, number, number]) => kutuAc(YAN_KUTU, [YAN_ADAM.mel, YAN_ADAM.kan, YAN_ADAM.ok, YAN_ADAM.pay]) as (u: number, v: number) => [number, number, number, number];
/** Boyun derisinin yönü: baş uzayında yer (mm) → [cos 2θ, sin 2θ] × tutarlılık; açılmış silindirde (s, y). */
export const boyunAc = (): ((p: readonly number[]) => [number, number]) => { const { kutu: [a, b, c, d], boy: [gx, gy], r, z0 } = BOYUN_YON, K = [BOYUN_YON.c, BOYUN_YON.s].map((t) => Float32Array.from(t, (h) => (KOD[h.charCodeAt(0)] - 32) / 31)); return (p) => { const X = ((r * Math.atan2(p[0], p[2] - z0) - a) / (b - a)) * gx - 0.5, Y = Math.min(gy - 1.001, Math.max(0, ((p[1] - c) / (d - c)) * gy - 0.5)), i = Math.floor(X), j = Math.floor(Y), f = X - i, h = Y - j, i0 = (i + gx) % gx, i1 = (i + 1) % gx; return K.map((v) => (v[j * gx + i0] * (1 - f) + v[j * gx + i1] * f) * (1 - h) + (v[(j + 1) * gx + i0] * (1 - f) + v[(j + 1) * gx + i1] * f) * h) as [number, number]; }; };
/** UV'de bir kutuyu kaplayan, 6 bitlik fark yazılı kare ızgaralar; arası doğrusal. */
function kutuAc(k: number[], alan: (number | string)[][]): (u: number, v: number) => number[] | null {
  const A = alan.map((z) => { const [g, a, b, t] = z as [number, number, number, string], v = new Float32Array(g * g); let s = 0; for (let i = 0; i < g * g; i++) { s = (s + KOD[t.charCodeAt(i)]) & 63; v[i] = a + (s / 63) * (b - a); } return v; }), g = alan[0][0] as number;
  return (u, w) => { const p = (u - k[0]) / k[2], q = (w - k[1]) / k[3]; if (p < 0 || p > 1 || q < 0 || q > 1) return null; const X = Math.min(g - 1.001, Math.max(0, p * g - 0.5)), Y = Math.min(g - 1.001, Math.max(0, q * g - 0.5)), i = Math.floor(X), j = Math.floor(Y), f = X - i, h = Y - j, o = j * g + i; return A.map((v) => (v[o] * (1 - f) + v[o + 1] * f) * (1 - h) + (v[o + g] * (1 - f) + v[o + g + 1] * f) * h); };
}
export function ogrenciAc(): Ogrenci {
  const al = (ad: string): { g: number; v: Float32Array } => { const [g, a, b, t] = (DOKU_ADAM[ad] ?? OGRENCI[ad]) as [number, number, number, string], v = new Float32Array(g * g); let s = 0; for (let i = 0; i < g * g; i++) { s = (s + KOD[t.charCodeAt(i)]) & 63; v[i] = a + (s / 63) * (b - a); } return { g, v }; };
  const I: Record<string, { g: number; v: Float32Array }> = {}; for (const ad of ['ph', 'pr', 'hlo', 'hin', 'mel', 'kan', 'ok', 'gm', 'gk', 'hor', 'parla', 'puruz', 'goz', 'aGuc', 'aOlcek']) I[ad] = al(ad);
  const oku = (ad: string, u: number, w: number): number => { const { g, v } = I[ad], X = u * g - 0.5, Y = w * g - 0.5, x = Math.floor(X), y = Math.floor(Y), B = (f: number) => [(1 - f) ** 3 / 6, (3 * f ** 3 - 6 * f * f + 4) / 6, (-3 * f ** 3 + 3 * f * f + 3 * f + 1) / 6, f ** 3 / 6], bx = B(X - x), by = B(Y - y); let t = 0; for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) t += bx[i] * by[j] * v[Math.min(g - 1, Math.max(0, y - 1 + j)) * g + Math.min(g - 1, Math.max(0, x - 1 + i))]; return t; };
  const G = IZGARA, izgara = new Float32Array(G * G * 16), alt = (ad: string, x: number, y: number): number => { const { g, v } = I[ad]; return g === G ? v[y * G + x] : oku(ad, (x + 0.5) / G, (y + 0.5) / G); };
  ['mel', 'kan', 'pr', 'hlo', 'ph', 'hin', 'gm', 'gk', 'hor'].forEach((ad, k) => { const kat = ad === 'hlo' ? 0.001 : 1; for (let y = 0; y < G; y++) for (let x = 0; x < G; x++) izgara[(k >> 2) * G * G * 4 + (y * G + x) * 4 + (k & 3)] = alt(ad, x, y) * kat; });
  for (let i = 0; i < G * G; i++) { const o = (2 * G * G + i) * 4, gm = izgara[(G * G + i) * 4 + 2], gor = Math.max(izgara[i * 4 + 2], izgara[(G * G + i) * 4]), v = (Math.floor(i / G) + 0.5) / G; izgara[o + 1] = Math.min(1, Math.max(0, (0.115 - gm) / 0.05)) * Math.min(1, Math.max(0, gor)); /* boyunda çapraz kırışık daha derin */ izgara[o + 2] = 1 + 1.2 * Math.min(1, Math.max(0, (0.37 - v) / 0.05)); }
  for (let y = 0; y < G; y++) for (let x = 0; x < G; x++) { const o = (3 * G * G + y * G + x) * 4; izgara[o] = Math.max(0, alt('aGuc', x, y)) * 0.001; izgara[o + 1] = alt('aOlcek', x, y); }
  const atom = (ad: string, renk: boolean): Float32Array<ArrayBuffer> => { const [n, yh, xh, yl, xl, t, s, p, q] = OGRENCI[ad] as [number, ...string[]], o = new Float32Array(n * 8), k = (z: string, i: number) => KOD[z.charCodeAt(i)], [e0, e1] = OGRENCI[`${ad}O`] as number[];
    for (let i = 0; i < n; i++) { const a = (k(t, i) / 64) * Math.PI, iv = k(s, i) >> 2, ib = k(s, i) & 3, m = Math.exp(e0 + (k(p, i) / 27) * (e1 - e0)), f = (k(q, i) / 24) * 2 * Math.PI, ra = renk ? ((k(p, i) - 31) / 31) * e0 : 0, rb = renk ? ((k(q, i) - 31) / 31) * e0 : 0, guc = Math.min(1, Math.max(0, (Math.abs(8.4 * ra + 8 * rb) - 2.5) / 4)), /* zayıf, küçük, uzun renk atomu kısılır: eşit serpilmiş kısa tire gibi okunuyordu; belirgin leke ve iri alaca kalır */ sr = guc + (1 - guc) * [0.45, 0.7, 1.35, 1.5][iv] * (ib > 0 && iv < 2 ? 0.7 : 1); o.set([((k(xh, i) * 64 + k(xl, i) + 0.5) / 4096) * 400, ((k(yh, i) * 64 + k(yl, i) + 0.5) / 4096) * 400, Math.cos(a), Math.sin(a), renk ? RSV[iv] : SV[iv], renk ? RSV[iv] * RB[ib] : BU[ib], renk ? ra * sr : m * Math.cos(f), renk ? rb * sr : m * Math.sin(f)], 8 * i); } return o; };
  const ekle = (a: Float32Array<ArrayBuffer>, b: number[]): Float32Array<ArrayBuffer> => { const o = new Float32Array(a.length + b.length); o.set(a); o.set(b, a.length); return o; }; // tek tek lekeler, kılcal damarlar, milia
  return { kab: ekle(atom('kab', false), AYRINTI_KAB), renk: ekle(atom('renk', true), AYRINTI_RENK), izgara, oku };
}
