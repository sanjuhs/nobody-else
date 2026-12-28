/**
 * GÖZ ÇEVRESİ: kaşın altından elmacığın başına, burun kökünden kaz ayağına. Hedef adamın iki göz yakınından çözülmüş kısa çizgi ve lekelerin sayıları → derinin atomları (`doku/harita.wgsl atomH, atomR`; [x, y, cos, sin, σ, yarı boy, iki genlik], mm).
 * Yazım: 16 × 12 göz (gözdeki sayı bir harf), sonra çizgi başına beş harf: gözdeki yer 5 + 5 bit, yön 6, biçim 4, iki genlik 5 + 5 (işaretli, küçükte sık). t[2]: aynı gözlerde plakaların gücü, yönü, uzaması, parıltısı, boyu, çiziğin gücü ve zeminin boyası (sekizer harf).
 */
import kod from './cevre.wgsl?raw';
import yer from './cevre_yer.wgsl?raw';
import { agirlik } from '../yas/yas.ts';
import { CEVRE } from './cevre_tablo.ts';
import { CEVRE_KAPAK } from './cevre_kapak_tablo.ts';
import { CEVRE_KIVRIM } from './cevre_kivrim_tablo.ts';
import { CEVRE_YAS } from './cevre_yas_tablo.ts';
import { GX, GY } from './cevre_izgara.ts';
/** Bölgenin ve ince katmanın yeri: hem yazan (harita) hem okuyan (deri) bilir. */
export const CEVRE_YER = yer;
/** harita.wgsl'in ardına eklenen kod; `var_` değilse (kadın, deneme derisi) bölge boştur. */
export const cevreKod = (var_: boolean): string => (var_ ? CEVRE_YER + kod : 'fn cevrePay(uv: vec2f) -> f32 { return 0.0; } fn cevreDis(uv: vec2f) -> f32 { return 0.0; }');
/** Biçimler [σ, yarı boy] mm: kabartı, renk. */
export const BICIM = [[[0.1, 0.5], [0.1, 1.1], [0.1, 2.2], [0.16, 0.8], [0.16, 1.7], [0.16, 3.4], [0.26, 0.9], [0.26, 2], [0.26, 4.2], [0.42, 1.4], [0.42, 3], [0.42, 6.5], [0.7, 2], [0.7, 5], [1.15, 3], [1.15, 7]], [[0.55, 1.5], [0.55, 3.5], [0.55, 6], [0.8, 2.1], [0.8, 4.5], [2.4, 6.2], [1, 2.6], [1, 5.5], [1, 9], [1.8, 4.7], [1.8, 9], [1.8, 15], [3, 7.8], [3, 14], [5, 13], [5, 22]]] as const;
const HARF = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/', N = 4096;
/** yer: `cevreIzgara`; hücrelerin ölçüsü UV'den değil gerçek yüzeyden gelir (burun yanında UV 2–3 kat geriliyor). */
export function cevreAc(yer: Float32Array): { kab: Float32Array<ArrayBuffer>; renk: Float32Array<ArrayBuffer>; ince: Float32Array<ArrayBuffer> } {
  const oku = (tur: 0 | 1): Float32Array<ArrayBuffer> => { const o: number[] = []; for (const { kutu: [x0, y0, w, h], en, t } of CEVRE) { const s = t[tur], k = (i: number): number => HARF.indexOf(s[i]); let j = 192; for (let g = 0; g < 192; g++) for (let n = k(g); n > 0; n--, j += 5) { let v = 0; for (let i = 0; i < 5; i++) v = v * 64 + k(j + i); const al = (b: number): number => { const r = v % 2 ** b; v = Math.floor(v / 2 ** b); return r; }, gen = (): number => { const q = al(5) - 15; return Math.sign(q) * (Math.abs(q) / 15) ** 1.6 * en[tur]; }, b2 = gen(), b1 = gen(), [sg, L] = BICIM[tur][al(4)], a = (al(6) / 64) * Math.PI, y = al(5), x = al(5); o.push(((x0 + (((g % 16) + (x + 0.5) / 32) * w) / 16) * 400) / N, ((y0 + (((g >> 4) + (y + 0.5) / 32) * h) / 12) * 400) / N, Math.cos(a), Math.sin(a), sg, L, b1, b2); } } return new Float32Array(o.length ? o : new Array(8).fill(0)); };
  const ince = new Float32Array((386 + 4 * GX * GY + 384) * 4); CEVRE.forEach(({ kutu, en, t }, g) => {
    const boy: number[] = []; for (let i = 0; i < 192; i++) { const n = t[2].length / 192, [a, b, c, d, e, f = 32, p = 32, q = 32] = Array.from({ length: n }, (_, r) => HARF.indexOf(t[2][n * i + r])), y = (b / 16) * Math.PI, z = 1 + c / 40; boy.push(0.35 + (e / 63) * 0.85); ince.set([f / 42, (p - 32) / 50, (q - 32) / 50], 4 * (386 + 2 * GX * GY + 192 * g + i)); ince.set([(a / 63) * en[2], z * Math.cos(y), z * Math.sin(y), d / 63], 4 * (192 * g + i)); } ince.set(kutu.map((v) => v / N), 4 * (384 + g));
    for (let j = 0; j < GY; j++) for (let i = 0; i < GX; i++) { const X = Math.min(14.99, Math.max(0, ((i + 0.5) / GX) * 16 - 0.5)), Y = Math.min(10.99, Math.max(0, ((j + 0.5) / GY) * 12 - 0.5)), a = Math.floor(X), b = Math.floor(Y), f = X - a, h = Y - b, s = (boy[16 * b + a] * (1 - f) + boy[16 * b + a + 1] * f) * (1 - h) + (boy[16 * b + 16 + a] * (1 - f) + boy[16 * b + 17 + a] * f) * h, o = g * GX * GY + j * GX + i; ince.set([...yer.subarray(3 * o, 3 * o + 3), s], 4 * (386 + o)); const kp = HARF.indexOf(CEVRE_KAPAK[g][j * GX + i]); ince[4 * (770 + 2 * GX * GY + o)] = (kp % 32) / 31; }
  });
  return { kab: oku(0), renk: oku(1), ince };
}
/** Bölgenin o yaştaki boyası: 16 × 24 rgba8 (R, G: ln melanin, ln kan, ±1,3; B: yağ çarpanı / 2). Anahtar yaşların ağırlıklı toplamı, 58'in payı sıfır: arada hayalet olmaz. Harf 31 → 0. */
export function cevreYas(yas: number): Uint8Array<ArrayBuffer> {
  const w = agirlik(yas), W = [w[0], w[1], w[3]], o = new Uint8Array(16 * 24 * 4); for (let g = 0; g < 2; g++) for (let i = 0; i < 192; i++) { const v = [0, 0, 0]; W.forEach((a, y) => { if (a) for (let c = 0; c < 3; c++) { let q = (HARF.indexOf(CEVRE_YAS[y][g][192 * c + i]) - 31) / 31; if (y < 2 && c < 2) { /* 8 ve 24: 58'in mor kapağı gencin tenine geçmesin; kapak tabloda 7–9. satırlarda (4 mm'lik göz), kapanınca enine mor bant gibi açılıyordu */ const k = [0.6, 1, 1][Math.floor(i / 16) - 7] ?? 0; q += k * Math.min(1, Math.max(0, (5.8 - Math.abs((i % 16) - 8)) / 2)) * (c ? -0.08 : -0.06); } v[c] += a * q; } }); o.set([...v.map((x) => 128 + 127 * x), 255].map((x) => Math.max(0, Math.min(255, Math.round(x)))), 4 * (192 * g + i)); } return o;
}
/** Kapak kıvrımının o yaştaki yeri: 48 × 2 rgba8 (RG: v 16 bit, B: güç). Yer, çizgisi olan yaşların ağırlıklı ortalaması; güç toplamla söner: kaydırırken çizgi yürür, ikizlenmez. */
export function cevreKivrim(yas: number): Uint8Array<ArrayBuffer> {
  const w = agirlik(yas), W = [w[0], w[1], w[3]], o = new Uint8Array(48 * 2 * 4); for (let g = 0; g < 2; g++) for (let i = 0; i < 48; i++) { let v = 0, a = 0, k = 0; W.forEach((c, y) => { const t = CEVRE_KIVRIM[y][g], q = (r: number): number => HARF.indexOf(t[3 * i + r]); v += (c + 1e-6) * (q(0) * 64 + q(1)); a += c + 1e-6; k += (c * q(2)) / 63; }); const e = Math.round((v / a / 4095) * 65535); o.set([e >> 8, e & 255, Math.round(255 * Math.min(1, k)), 255], 4 * (48 * g + i)); } return o;
}
