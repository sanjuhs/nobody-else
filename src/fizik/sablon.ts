/**
 * Kas yolları ve çekişler ŞABLON UZAYINDA yazılı (mm; 23.12 yüzü, ölçüldükleri biçim). Yeni biçimde bir noktanın şablondaki yeri, seyrek çapaların
 * (köşe → şablondaki konumu, `sablon_tablo.ts`) kaymasından yumuşak ara değerle bulunur. Köşe sırası değişmedikçe biçim ne kadar oynarsa oynasın
 * kaslar kendiliğinden yeni yüze oturur; yeniden ölçme ya da komut yok. Tablo yalnız `kas.ts` başka bir yüze göre yeniden yazılırsa üretilir.
 */
import type { Kafa } from '../sozlesme/kafa.ts';
import { CAPA } from './sablon_tablo.ts';

/** `P` (m, n×3) → şablondaki yer (mm). */
export function sablonda(kafa: Pick<Kafa, 'konum' | 'fizik'>, P: ArrayLike<number>): Float64Array {
  const m = CAPA.length / 4, A = new Float64Array(6 * m), n = P.length / 3, o = new Float64Array(3 * n);
  for (let j = 0; j < m; j++) { const v = 3 * kafa.fizik.kose[CAPA[4 * j]]; for (let a = 0; a < 3; a++) { const x = 1000 * kafa.konum[v + a]; A[6 * j + a] = x; A[6 * j + 3 + a] = CAPA[4 * j + 1 + a] / 10 - x; } }
  for (let i = 0; i < n; i++) { const x = 1000 * P[3 * i], y = 1000 * P[3 * i + 1], z = 1000 * P[3 * i + 2]; let s = 0, dx = 0, dy = 0, dz = 0;
    for (let j = 0; j < 6 * m; j += 6) { const a = x - A[j], b = y - A[j + 1], c = z - A[j + 2], q = 1 / (a * a + b * b + c * c + 6), w = q * q * q; s += w; dx += w * A[j + 3]; dy += w * A[j + 4]; dz += w * A[j + 5]; }
    o[3 * i] = x + dx / s; o[3 * i + 1] = y + dy / s; o[3 * i + 2] = z + dz / s; } return o;
}
