import type { V3 } from '../../sozlesme/kafa.ts';
/** Birim yön → 24 bitlik tam sayı (sekizyüzlü açılım, 12 + 12 bit; 0,03°). */
export const yonPaket = ([x, y, z]: V3): number => { const s = Math.abs(x) + Math.abs(y) + Math.abs(z); let a = x / s, b = y / s; if (z < 0) [a, b] = [(1 - Math.abs(b)) * (a >= 0 ? 1 : -1), (1 - Math.abs(a)) * (b >= 0 ? 1 : -1)]; const q = (v: number): number => Math.round((v * 0.5 + 0.5) * 4095); return q(a) + 4096 * q(b); };
