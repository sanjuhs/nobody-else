/** Serbest jet yasası, işlemci eşi (alan.wgsl ile aynı sayılar): huyun duyduğu, basınç lekeleri ve sınama buradan. Metre, m/sn, Pa. */
import type { V3 } from '../../sozlesme/kafa.ts';
export const JET = { D: 0.045, /** ağız hızı (26.12'ye dek 18: evden bakınca fön "etkisiz" görünüyordu; evdeki makine 20–30 m/sn üfler) */ U0: 29, cocukU0: 5, /** çocukta en az uzaklık */ cocukUzak: 0.25, cocukPa: 15, RO: 1.2, /** yarı genişliğin uzaklıkla açılması */ AC: 0.17 } as const;
/** Ağız hızında durma basıncı, Pa. */ export const TEPE = 0.5 * JET.RO * JET.U0 ** 2;
/** Eksende hız. */ export const eksen = (U0: number, x: number): number => (x <= 0 ? 0 : U0 * Math.min(1, (6 * JET.D) / x));
/** Yarı hıza düşülen yarıçap. */ export const yariEn = (x: number): number => Math.max(JET.D / 2, JET.AC * x);
export const ic = (a: readonly number[], b: readonly number[]): number => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
/** Noktadaki hız (engelsiz). */ export function jetHiz(U0: number, agiz: V3, yon: V3, P: V3): number { const q = P.map((v, i) => v - agiz[i]), x = ic(q, yon), r2 = Math.max(0, ic(q, q) - x * x), b = yariEn(x); return eksen(U0, x) * 2 ** (-r2 / b / b); }
/** Duvara vurunca yana yayılan akış (yüzeyde), jet eksenine uzaklıktan. */ export function duvarHiz(U0: number, agiz: V3, yon: V3, P: V3): number { const q = P.map((v, i) => v - agiz[i]), x = ic(q, yon), ro = Math.sqrt(Math.max(0, ic(q, q) - x * x)) / yariEn(x); return (1.36 * eksen(U0, x) * ro) / (1 + ro * ro); }
/** Çarpınca aşağı dökülen akış (baş uzayı, m/sn): yüze ya da saça vuran jetin bir payı boyundan yakaya ve omuza iner; `vurus` ağızdan çarptığı yere uzaklık. alan.wgsl `inen` ile aynı sayılar. Çocukta (tavan ≤ 5) yok. */
export function inenHiz(U0: number, agiz: V3, yon: V3, vurus: number, tavan: number, P: V3): V3 {
  const guc = Math.min(1, Math.max(0, (tavan - 5) / 24)); if (!guc || vurus <= 0) return [0, 0, 0]; const V = agiz.map((v, i) => v + vurus * yon[i]), s = V[1] - P[1], yum = (a: number, b: number, x: number): number => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  const w = 0.055 + 0.42 * Math.max(0, s), rx = P[0] - V[0] - 0.3 * s * yon[0], rz = P[2] - V[2] - 0.3 * s * yon[2], A = 0.75 * guc * eksen(U0, vurus) * yum(0.03, 0.09, s) * Math.exp(-(rx * rx + rz * rz) / (w * w)) / (1 + (s / 0.3) ** 2), D = [(0.5 * rx) / w + 0.35 * yon[0], -1, (0.5 * rz) / w + 0.35 * yon[2]], l = Math.hypot(...D); return D.map((v) => (A * v) / l) as V3;
}
/** Vuruştaki tepe basınç (Pa, tam hızda). Yaprak üfleyici çekimleri gibi, gerçeğin ötesinde: işlemci fiziğinde yanak tepeden tepeye 24'te 11, 58'de 13, 90'da 11 mm oynar, cepheden üflenince dudak 8 mm; deri ters dönmez (en küçük J 0,1–0,2; 2600 Pa'da −0,13). Dalganın yeri ve yönü `leke.ts`. */
export const fonDeri = (yas: number): { pa: number } => { const t = Math.min(1, Math.max(0, (yas - 24) / 66)); return { pa: 1020 + 280 * t }; };
