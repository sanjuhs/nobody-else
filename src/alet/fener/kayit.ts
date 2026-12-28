/** Fenerin kart kaydı (fener.wgsl `Fener`, 112 bayt) ve konisi. Saf işlemci. Dünya, metre. */
import type { V3 } from '../../sozlesme/kafa.ts';

export const top = (a: V3, b: V3, t = 1): V3 => [a[0] + t * b[0], a[1] + t * b[1], a[2] + t * b[2]], ic = (a: V3, b: V3): number => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], capraz = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const boyu = (a: V3): number => Math.hypot(a[0], a[1], a[2]), birim = (a: V3): V3 => { const b = 1 / Math.max(1e-9, boyu(a)); return [a[0] * b, a[1] * b, a[2] * b]; };
/** Haritanın yarı açısı 34°. */ export const TAN = Math.tan((34 * Math.PI) / 180);
/** Koni payı, açı derece. */
export const koni = (t: number): number => { const ys = (a: number, b: number): number => { const s = Math.max(0, Math.min(1, (t - a) / (b - a))); return 1 - s * s * (3 - 2 * s); }; return 0.81 * Math.exp(-((t / 4.7) ** 4)) + (0.12 + 0.055 * Math.exp(-((t / 9) ** 2))) * ys(10.5, 14.8) + 0.012 * Math.exp(-(((t - 17.6) / 1.1) ** 2)) + 0.015 * ys(26, 32); };
export interface FenerDurum { yer: V3; /** birim, fenerden yüze */ yon: V3; /** 0–1 */ acik: number; /** eksende 0,35 m'de E/π */ guc: number; renk: V3; /** başa uzaklık, m: harita aralığı bundan */ uzak: number }
export function fenerKayit({ yer, yon, acik, guc, renk, uzak }: FenerDurum): Float32Array<ArrayBuffer> {
  const x = birim(capraz(yon, Math.abs(yon[1]) > 0.97 ? [0, 0, -1] : [0, 1, 0])), y = capraz(x, yon), n = Math.max(0.03, uzak - 0.3), f = uzak + 0.55, A = f / (f - n), k = 1 / TAN, S: V3[] = [[x[0] * k, x[1] * k, x[2] * k], [y[0] * k, y[1] * k, y[2] * k], [yon[0] * A, yon[1] * A, yon[2] * A], yon], t = [0, 0, -A * n, 0], v = new Float32Array(28);
  v.set([...yer, acik, ...yon, guc, ...renk, f]); S.forEach((s, i) => { for (let j = 0; j < 3; j++) v[12 + 4 * j + i] = s[j]; v[24 + i] = t[i] - ic(s, yer); }); return v;
}
