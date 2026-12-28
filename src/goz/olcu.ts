/**
 * Göz ölçüleri ve yüzey matematiği (saf işlemci; `goz.wgsl` aynı formülleri kullanır). Birim mm.
 * GÖZ UZAYI: köken ak küresinin merkezi, +z ışık ekseni (saydam tabaka tepesine), +x adamın solu, +y yukarı.
 * YUVA UZAYI: aynı köken, başla döner, gözle dönmez (kapak eğrileri, ışıklar burada).
 */
import type { V3 } from '../sozlesme/kafa.ts';
export type { V3 };
/** R 11,6; saydam tabaka 7,8, Q −0,2; tepe merkezden 12,6 önde; iris 11,8 × 11,3. */
export const OLCU = { R: 11.6, Rk: 7.8, Q: -0.2, tepe: 12.6, iris: 5.9, dikey: 11.3 / 11.8, k: 0.25, z0: 3.10, z1: 3.35, n: 1.336 } as const;

export const top = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
export const cik = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
export const kat = (a: V3, k: number): V3 => [a[0] * k, a[1] * k, a[2] * k];
export const nok = (a: V3, b: V3): number => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const vek = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const boy = (a: V3): number => Math.hypot(a[0], a[1], a[2]);
export const bir = (a: V3): V3 => kat(a, 1 / (boy(a) || 1));
export const ara = (a: number, b: number, t: number): number => a + (b - a) * t;
export const kis = (x: number, a = 0, b = 1): number => (x < a ? a : x > b ? b : x);
export const yum = (a: number, b: number, x: number): number => { const t = kis((x - a) / (b - a)); return t * t * (3 - 2 * t); };

/** mulberry32: tohumlu rastgele. */
export function rasgele(tohum: number): () => number {
  let a = tohum >>> 0;
  return () => { a = (a + 0x6d2b79f5) >>> 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
export const gauss = (r: () => number): number => Math.sqrt(-2 * Math.log(1 - r())) * Math.cos(2 * Math.PI * r());
/** Tek boyutlu yumuşak gürültü; `cevre` verilirse o aralıkta kapanır (iris açısı). −1…1. */
export function gurultu1(tohum: number, cevre = 0): (x: number) => number {
  const n = cevre || 256, r = rasgele(tohum), v = Float32Array.from({ length: n }, () => r() * 2 - 1);
  return (x) => { const i = Math.floor(x), f = x - i, a = v[((i % n) + n) % n], b = v[(((i + 1) % n) + n) % n]; return a + (b - a) * f * f * (3 - 2 * f); };
}
/** İki boyutlu yumuşak gürültü, x'te `cx` hücrede kapanır. −1…1. */
export function gurultu2(tohum: number, cx = 256, cy = 256): (x: number, y: number) => number {
  const r = rasgele(tohum), v = Float32Array.from({ length: cx * cy }, () => r() * 2 - 1), m = (a: number, n: number): number => ((a % n) + n) % n;
  return (x, y) => {
    const i = Math.floor(x), j = Math.floor(y); let f = x - i, g = y - j; f = f * f * (3 - 2 * f); g = g * g * (3 - 2 * g); const a = m(i, cx), b = m(i + 1, cx), c = m(j, cy) * cx, d = m(j + 1, cy) * cx;
    return (v[c + a] * (1 - f) + v[c + b] * f) * (1 - g) + (v[d + a] * (1 - f) + v[d + b] * f) * g;
  };
}

/** Yüzeye işaretli uzaklık (yaklaşık, mm) ve eğimi: ak küresi ile saydam tabaka koniğinin yumuşak birleşimi. */
export function yuzey(p: V3): { f: number; g: V3 } {
  const { R, Rk, Q, tepe, k } = OLCU, b = boy(p), fa = b - R, s = tepe - p[2], r2 = p[0] * p[0] + p[1] * p[1], fk = (r2 + (1 + Q) * s * s - 2 * Rk * s) / (2 * Rk);
  const h = kis(0.5 + 0.5 * (fa - fk) / k), f = ara(fa, fk, h) - k * h * (1 - h), ga = kat(p, 1 / (b || 1)), gk: V3 = [p[0] / Rk, p[1] / Rk, (Rk - (1 + Q) * s) / Rk];
  return { f, g: [ara(ga[0], gk[0], h), ara(ga[1], gk[1], h), ara(ga[2], gk[2], h)] };
}
/** Merkezden `y` yönünde yüzeye uzaklık (kapak buna + pay kadar açıkta durur). */
export function yaricap(y: V3): number { const u = bir(y); let r = 12.6; for (let i = 0; i < 8; i++) { const q = yuzey(kat(u, r)); r -= q.f / Math.max(0.3, nok(q.g, u)); } return r; }
/** Aynısı, tablodan (kapaklar kare başına binlerce kez sorar): ışık ekseniyle açının kosinüsü → yarıçap. */
const RN = 512, RT = Float32Array.from({ length: RN + 1 }, (_, i) => { const c = i / RN; return yaricap([Math.sqrt(1 - c * c), 0, c]); });
/** Kart için aynı tablo. */ export const YUZEY_TABLO: Float32Array<ArrayBuffer> = RT;
export const yuzeyR = (c: number): number => { if (c <= 0) return 11.6; const u = Math.min(1, c) * RN, i = Math.min(RN - 1, Math.floor(u)); return RT[i] + (RT[i + 1] - RT[i]) * (u - i); };
/** Işının yüzeye ilk değdiği uzaklık; değmezse −1. */
export function carp(o: V3, d: V3): number {
  const { R, Rk, Q, tepe } = OLCU, b = nok(o, d), c = nok(o, o) - R * R, D = b * b - c; let t = D >= 0 ? -b - Math.sqrt(D) : 1e9;
  const s0 = tepe - o[2], A = d[0] * d[0] + d[1] * d[1] + (1 + Q) * d[2] * d[2], B = o[0] * d[0] + o[1] * d[1] - (1 + Q) * s0 * d[2] + Rk * d[2], C = o[0] * o[0] + o[1] * o[1] + (1 + Q) * s0 * s0 - 2 * Rk * s0, E = B * B - A * C;
  if (E >= 0) t = Math.min(t, (-B - Math.sqrt(E)) / A); if (t > 1e8) return -1;
  for (let i = 0; i < 4; i++) { const p = top(o, kat(d, t)), q = yuzey(p); t -= q.f / Math.min(-0.15, nok(q.g, d)); } return t;
}
/** Snell. `eta` = n1/n2; tam yansımada null. */
export function kir(d: V3, n: V3, eta: number): V3 | null { const c = -nok(d, n), k = 1 - eta * eta * (1 - c * c); return k < 0 ? null : top(kat(d, eta), kat(n, eta * c - Math.sqrt(k))); }
/** Yalıtkan Fresnel (havadan n'e, kutupsuz). */
export function fresnel(c: number, n: number = OLCU.n): number { const g = Math.sqrt(n * n - 1 + c * c), a = (g - c) / (g + c), b = (c * (g + c) - 1) / (c * (g - c) + 1); return 0.5 * a * a * (1 + b * b); }
/** İris yüzeyinin merkezden yüksekliği (kabartısız). */
export const irisZ = (r: number, rp: number): number => OLCU.tepe - (OLCU.z0 + (OLCU.z1 - OLCU.z0) * (r - rp) / (OLCU.iris - rp));

/** Ara boylar (kutu süzgeci), işlemcide. `sar`: x ekseni kapalı. */
export function boylar(v: Uint8Array<ArrayBuffer>, w: number, h: number, kanal: number): { v: Uint8Array<ArrayBuffer>; w: number; h: number }[] {
  const c = [{ v, w, h }];
  while (w > 1 || h > 1) {
    const a = c[c.length - 1].v, W = Math.max(1, w >> 1), H = Math.max(1, h >> 1), y = new Uint8Array(W * H * kanal), sx = w > 1 ? 1 : 0, sy = h > 1 ? w : 0;
    for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) { const o = (j * (h > 1 ? 2 : 1) * w + i * (w > 1 ? 2 : 1)); for (let k = 0; k < kanal; k++) y[(j * W + i) * kanal + k] = (a[o * kanal + k] + a[(o + sx) * kanal + k] + a[(o + sy) * kanal + k] + a[(o + sx + sy) * kanal + k] + 2) >> 2; }
    c.push({ v: y, w: W, h: H }); w = W; h = H;
  }
  return c;
}
export const sRGB = (x: number): number => (x <= 0.0031308 ? 12.92 * x : 1.055 * x ** (1 / 2.4) - 0.055);
/** Bakış yönü (derece: x adamın soluna, y yukarı) → göz uzayı → yuva dönmesi, sütunlar. Listing: eksen ön düzlemde, burulma yok. */
export function gozDon(x: number, y: number): [V3, V3, V3] {
  const a = x * Math.PI / 180, b = y * Math.PI / 180, z: V3 = [Math.sin(a) * Math.cos(b), Math.sin(b), Math.cos(a) * Math.cos(b)], s = Math.hypot(z[0], z[1]); if (s < 1e-6) return [[1, 0, 0], [0, 1, 0], [0, 0, 1]];
  const u: V3 = [-z[1] / s, z[0] / s, 0], c = z[2], d = (p: V3): V3 => top(top(kat(p, c), kat(vek(u, p), s)), kat(u, nok(u, p) * (1 - c))); return [d([1, 0, 0]), d([0, 1, 0]), d([0, 0, 1])];
}
