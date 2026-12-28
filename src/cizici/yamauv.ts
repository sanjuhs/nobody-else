import type { Yama } from '../goz/yama.ts';
import type { Kafa } from '../sozlesme/kafa.ts';
/** Kapak yamasının köşe UV'leri (kaba üçgenin içinden). Sayfada hesap işçisi verir (`hesap.ts`): canlı yüz 28 ms durmasın. */
export function yamaUv(Y: Pick<Yama, 'kose'>, K: Pick<Kafa, 'uv' | 'ucgen'>): Float32Array<ArrayBuffer> {
  const m = Y.kose.length / 4, uv = new Float32Array(2 * m);
  for (let i = 0; i < m; i++) { const t = 3 * Y.kose[4 * i], b1 = (Y.kose[4 * i + 1] & 65535) / 65535, b2 = (Y.kose[4 * i + 1] >>> 16) / 65535, b0 = 1 - b1 - b2; for (let a = 0; a < 2; a++) uv[2 * i + a] = b0 * K.uv[2 * K.ucgen[t] + a] + b1 * K.uv[2 * K.ucgen[t + 1] + a] + b2 * K.uv[2 * K.ucgen[t + 2] + a]; }
  return uv;
}
