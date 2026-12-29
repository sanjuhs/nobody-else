import { HER } from '../person/person.ts';
/**
 * YAŞ: ağırlıklar ve modüllerin okuduğu düz sayılar tek yerde. Anahtar yaşlar 8 · 24 · 58 · 90; arası sürekli.
 * Her şey ağırlıklarla doğrusaldır: biçim = 58 + Σ w · fark (`bicim.ts`), sayı = Σ w · anahtar değer. 58'de tam [0, 0, 1, 0]: hiçbir şey değişmez.
 */
export const ANAHTAR = [8, 24, 58, 90] as const, EN_AZ = 8, EN_COK = 90, ADAM_YAS = 58;
/** Farkı olan yaşların ağırlıktaki sırası: 8, 24, 90. */ export const SIRA = [0, 1, 3] as const;
/** [w08, w24, w58, w90]; toplam 1. */ export type Agirlik = [number, number, number, number];
/** 0 → 1, uçlarda eğimi 0 (C1), ortada düz: anahtar yaşta takılmaz, yalnız hafifçe tutar. `a`: uçtaki yumuşak pay. */
const RAMPA = 0.16; const rampa = (u: number, a = RAMPA): number => { u = Math.max(0, Math.min(1, u)); const t = u < 0.5 ? u : 1 - u, y = (t < a ? (t * t) / (2 * a) : t - a / 2) / (1 - a); return u < 0.5 ? y : 1 - y; };
/** Aralığın eğrisi yana yatar (uçlar ve uçlardaki 0 eğim yerinde kalır): büyüme 10–19 arasına yayılsın (11 ile 14 aynı duruyordu); 70 yaş 64 okunuyordu. 8–24, 24–58, 58–90 */ const YATIR = [0.12, 0, 0.28] as const;
export function agirlik(yas: number): Agirlik {
  const y = Math.max(EN_AZ, Math.min(EN_COK, yas)), w: Agirlik = [0, 0, 0, 0]; if (y === ADAM_YAS) { w[2] = 1; return w; } let i = 0; while (i < 2 && y > ANAHTAR[i + 1]) i++; const u = (y - ANAHTAR[i]) / (ANAHTAR[i + 1] - ANAHTAR[i]), t = rampa(u + YATIR[i] * u * (1 - u)); w[i] = 1 - t; w[i + 1] = t; return w;
}
/** Kaydırıcıda yazan yaş → iç yaş (araçlar hep iç yaşla konuşur). 8, 24, 58, 90 yazınca ölçülmüş başın KENDİSİ gelir; ayar yalnız arada: 18–21 ve 42–50 yazdığından yaşlı okunuyordu. [yazan, iç, eğim], arası üçüncü derece, hızı sürekli. */
const OKUNUR = [[8, 8, 1], [18, 16.3, 1], [24, 24, 1.25], [42, 40.5, 0.95], [58, 58, 1]] as const;
export const icYas = (y: number): number => { if (y <= EN_AZ || y >= ADAM_YAS) return y; let i = 0; while (y > OKUNUR[i + 1][0]) i++; const [a, p, m] = OKUNUR[i], [b, q, n] = OKUNUR[i + 1], h = b - a, t = (y - a) / h, r = 1 - t; return r * r * (p * (1 + 2 * t) + h * t * m) + t * t * (q * (3 - 2 * t) - h * r * n); };
/** Anahtar yaştaki değerlerin karışımı. */ export const karis = (w: Agirlik, d: readonly [number, number, number, number]): number => w[0] * d[0] + w[1] * d[1] + w[2] * d[2] + w[3] * d[3];
/** Düz sayılar, 58 = 1 (kapak: 58 = 0). */
export const SAYI = { /** kıvrımların (oluk, torba, çizgi) derinliği */ kirisik: [0, 0.1, 1, 1.6], /** yumuşak dokunun aşağı akışı */ sarkma: [0, 0.08, 1, 2.2], /** başın gerçek boyu; fiziğin yer değiştirmesi de bununla ölçeklenir */ boy: [0.9, 1, 1, 1], /** göz bebekleri arası, mm */ goz_ara: [57.9, 63.8, 63.8, 63.8], /** elin tutma gücü (çocukta nazik) */ tutus: [0.4, 1, 1, 0.9], /** çekilip bırakılan etin sönümü: çocukta gergin deri çabuk döner, 90'da gevşek deri ağır (`fizik/denetim.ts` yasla) */ donus: [0.6, 0.85, 1, 6], /** üst kapağın düşüklüğü, mm (58 yorgun bakar; çocuk gözünü açık tutar; 24'ün kapağı biçimde, portredeki yerinde) */ kapak: [-1.6, 0, 0, 1] } as const satisfies Record<string, readonly [number, number, number, number]>;
/** Yakanın altı (gövde ve tişört) her yaşta aynı bedendir, yalnız ölçeği ve yeri değişir: x, y, z ölçeği · kayma, m. */
export const BEDEN = { olcek: [[0.73, 0.8, 0.77], HER.body, [1, 1, 1], [1, 1, 1]], kay: [[0, 0.013, -0.005], [0, 0, -0.002] /* HER: lower, softer shoulders */, [0, 0, 0], [0, 0.016, 0]] } as const;
export const beden = (w: Agirlik): { olcek: number[]; kay: number[] } => { const k = (d: readonly (readonly number[])[]) => [0, 1, 2].map((a) => karis(w, [d[0][a], d[1][a], d[2][a], d[3][a]])); return { olcek: k(BEDEN.olcek), kay: k(BEDEN.kay) }; };
export type YasSayi = Record<keyof typeof SAYI, number>;
export const yasSayi = (yas: number): YasSayi => { const w = agirlik(yas); return Object.fromEntries(Object.entries(SAYI).map(([k, d]) => [k, karis(w, d)])) as YasSayi; };
