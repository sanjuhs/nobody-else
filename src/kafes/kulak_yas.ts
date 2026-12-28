/** Kulağın içi 8, 24 ve 90'da: 58'in kıvrımları + fark (`kulak_tablo.ts` `KULAK_YAS`, mm; 1. düzey, noktadan sonrası varsa 2. düzeyin artığı). 90'da kıvrım 58'inki, yalnız kayar; 8 ve 24'ün kıvrımı ve kâse çanağı kendinin; dış kenar, meme ve kulağın arkası o yaşın kendi tablosunda kalır. */
import type { Kafes } from './ag.ts';
import type { Bolum } from './bolme.ts';
import { baytlar } from './dizi.ts';
import { katman } from './hedef.ts';
import { kodOku } from './kod.ts';
import { kulakEk } from './kulak_ek.ts';
import { KULAK_YAS } from './kulak_tablo.ts';
export const KULAK_YAS_ADIM = 0.12, KULAK_YAS_ADIM2 = 0.06;
/** Kulak içinin payı, en ince düzeyde: dudakta (K3) dahil 1, dış kenarda (K2) 0. */
export function kulakIci(k: Kafes, d: Bolum[]): Float32Array { let m = Float32Array.from(k.adlar, (a) => +/^kulak\/(K[3-7]|ic)/.test(a)); for (const b of d) m = b.tasi(m, 1); return m.map((v) => { const t = Math.max(0, Math.min(1, (v - 0.5) / 0.3)); return t * t * (3 - 2 * t); }); }
/** `X`: o yaşın başı (en ince düzey, mm), yerinde değişir. `j`: 0 → 8, 1 → 24, 2 → 90. */
export function kulakYas(d: Bolum[], j: number, X: Float32Array, Y58: ArrayLike<number>, ic: Float32Array): Float32Array {
  if (!KULAK_YAS[j]) return X; const [k1, k2] = KULAK_YAS[j].split('.'), o = kodOku(baytlar(k1), 32); let D = d[1].tasi(Float32Array.from(katman(d[0].n, d[0].q, 3, 1, (c) => o(c)), (v) => v * KULAK_YAS_ADIM));
  if (k2) { const o2 = kodOku(baytlar(k2), 32), R = katman(d[1].n, d[1].q, 3, 1, (c) => o2(c)); for (let i = 0; i < D.length; i++) D[i] += R[i] * KULAK_YAS_ADIM2; }
  D = d[2].tasi(D);
  for (let i = 0; i < X.length; i++) { const m = ic[(i / 3) | 0]; if (m) X[i] += m * (Y58[i] + D[i] - X[i]); }
  const E = kulakEk(d, j); if (E) for (let i = 0; i < X.length; i++) X[i] += E[i]; return X;
}
