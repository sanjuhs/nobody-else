/** Üretilmiş tablo, elle değiştirilmez. Göz dış köşesi, kulak ve dudak köşesinde birbirini delen yüzleri açan kaymalar: [köşe artışı, dx, dy, dz] × 0.005 mm, sol yan. */
import { baytlar, isaretli, okur } from './dizi.ts';
const D = '', N = 0;
export function duzelt(S: Float64Array | Float32Array, es: Uint32Array) { const al = okur(baytlar(D)); for (let i = 0, v = 0; i < N; i++) { v += al(); const w = es[v]; for (let a = 0; a < 3; a++) { const d = 0.005 * isaretli(al()); S[3 * v + a] += d; if (w !== v) S[3 * w + a] += a ? d : -d; } } }
