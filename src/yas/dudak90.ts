/** 90'IN KAPALI DUDAĞI: üst dudağın iç yüzü tabloda kenarın önüne sarkıyordu; çizginin sol yarısında alt dudağın üstünde iki köşeli siyah delik (önden 2,5 mm²) görünüyordu. İç yüz, kendi kenarının kaymasını izler ve ondan geride durur (`agiz/dudak.ts` dudakKapa'nın aynı kuralı; o, sayfada koşmaz). Dış yüze ve kenara dokunmaz. */
import { dudakKur } from '../agiz/dudak.ts';
import type { Kafa } from '../sozlesme/kafa.ts';
const yum = (a: number, b: number, x: number): number => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
/** F: 90'ın farkı (m), yerinde değişir. */
export function dudakIc(K: Kafa, F: Float32Array): number {
  const d = dudakKur(K), B = d.BK, U = K.egri.dudak_ust_ic, A = K.egri.dudak_alt_ic, S = U.length - 1; let sayi = 0; const eski = F.slice();
  for (let r = 0; r < B.length / 8; r++) { const o = B[8 * r + 2]; if (o >= -0.02) continue; const v = B[8 * r], kk = B[8 * r + 1], alt = kk >= 256, k = Math.min(S, alt ? kk - 256 : kk), w = yum(11, 7, -o); if (w <= 0) continue; const i = Math.min(S - 1, Math.floor(k)), f = k - i, L = alt ? A : U, g = yum(0, 0.8, -o) * yum(0, 2, Math.min(k, S - k)); sayi++;
    for (let e = 0; e < 3; e++) { const y = eski[3 * L[i] + e] * (1 - f) + eski[3 * L[i + 1] + e] * f + (e === 1 ? (alt ? -0.4e-3 : 0.4e-3) * g : e === 2 ? -2e-3 * g : 0); F[3 * v + e] = eski[3 * v + e] * (1 - w) + y * w; } }
  return sayi;
}
