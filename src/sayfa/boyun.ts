/** Baş dönünce boynun neresi başla, neresi gövdeyle gider (saf). */
import { yum } from './hesap_kucuk.ts';

/** Dinlenmedeki baş uzayında bir noktanın gövdeye bağlılığı (0 başla döner, 1 yerinde kalır). Yakanın 4 mm üstünden aşağısı hiç dönmez, yoksa deri kumaşı deler. `P`: dikilmiş tişört (mm). */
export type GovdePay = ((x: number, y: number, z: number) => number) & { /** Omuz kalkışının daha uzun geçişi (`Govde`). */ genis?: (x: number, y: number, z: number) => number };
export function govdePay(P: ArrayLike<number>): GovdePay {
  const N = 36, R = new Float64Array(N).fill(-1), at = (x: number, z: number) => ((Math.atan2(x, z + 0.03) / (2 * Math.PI) + 1) % 1) * N; for (let i = 0; i < P.length; i += 3) { const k = Math.floor(at(P[i] / 1000, P[i + 2] / 1000)); R[k] = Math.max(R[k], P[i + 1] / 1000); }
  const Y = R.map((_, i) => Math.max(...[-1, 0, 1].map((j) => R[(i + j + N) % N]))), yaka = Y.map((_, i) => (Y[(i + N - 1) % N] + 2 * Y[i] + Y[(i + 1) % N]) / 4 + 0.004);
  const alt = (x: number, z: number): number => { const a = at(x, z) - 0.5 + N, i = Math.floor(a), t = a - i; return yaka[i % N] * (1 - t) + yaka[(i + 1) % N] * t; };
  const f = ((x, y, z) => { const q = alt(x, z); return 1 - yum(q, Math.max(q + 0.05, -0.088 - 0.35 * z), y); }) as GovdePay;
  // Omuz kısılınca gövde blok hâlinde kalkar; 5 cm'lik geçiş 1,5–3 cm'yi karşılayamıyor, boynun yanında raf çıkıyordu. Kalkışın geçişi yakanın 3 cm altından (kumaşın altı) kulak memesine uzar; ensede çene kıyısına taşmaz.
  f.genis = (x, y, z) => { const q = alt(x, z); return 1 - yum(q - 0.03, Math.max(q + 0.05, -0.088 - 0.35 * z) + 0.016 * yum(0.03, -0.01, z) * yum(-0.075, -0.045, z), y); }; return f;
}
/** Tişörtsüz baş. */ export const yakasiz: GovdePay = (_x, y, z) => 1 - yum(-0.215, -0.088, y + 0.35 * z);
/** 8'in tişörtünün üst kenarı: −y, 0,1 mm; 5°'de bir, önden adamın soluna (eksen z = −2 cm). Tişört yeniden pişerse yenilenir. */
export const YAKA8 = [1470,1465,1455,1443,1427,1408,1388,1367,1345,1323,1302,1279,1255,1228,1197,1163,1124,1081,1034,990,949,916,889,869,854,844,837,831,827,824,822,820,819,818,818,817,815,815,814,814,814,815,817,821,827,835,846,860,877,900,925,954,985,1019,1051,1082,1112,1142,1170,1198,1228,1259,1290,1322,1353,1383,1409,1431,1448,1461,1468,1471];
/**
 * ÇOCUĞUN BOYNU (8). Kısa boyunda 58'in payı yakaya sıkışıyordu: yaka ensede yandan yüksek olduğundan yüzün kenar çizgisi boyunca pay 0,24'ten 0,90'a sıçrıyor, baş dönünce çene köşesinin altında V kırığı kalıyordu.
 * Bükülme çene düzleminden yakanın 2 cm altına yayılır (~40 mm); yakanın altında kalan dönme derinin kendi çevresinde kayar, kumaşı delmez. Nokta çocuğun kendi biçiminde, m.
 */
export const cocukPay: GovdePay = (x, y, z) => {
  const N = YAKA8.length, a = ((Math.atan2(x, z + 0.02) / (2 * Math.PI) + 1) % 1) * N, i = Math.floor(a), t = a - i, alt = -(YAKA8[i % N] * (1 - t) + YAKA8[(i + 1) % N] * t) / 1e4 - 0.02;
  return 1 - yum(alt, Math.max(alt + 0.012, Math.min(-0.065 - 0.35 * z, -0.054)), y);
};
