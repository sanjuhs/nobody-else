/** KUBBE TABLOSU (işlemci, derinin işçisinde): kubbe.wgsl hücreleri UV'de değil derinin gerçek yüzeyinde (mm) kurar; burada 1,56 mm arayla deri noktasının yeri ve bölgenin sayıları. */
import type { Ad, Yuz } from '../doku/bolge.ts';
/** Kenarı; düğüm başına söz (yer: 3 × f32; 3 × 4 sayı, 8 bit). kubbe.wgsl ile aynı. */
export const KBG = 256, KBS = 8;
/** Bölge → [kubbe yüksekliği (mm), çocukta yüksekliğin kalan payı (yaş 8), uzama (oluk yönünde), renk alacası, halka, gözenekli hücre payı, parıltının tepeye toplanması, eski kabartının kısılması]. */
export const KUBBE: Partial<Record<Ad, number[]>> = {
  alin: [0.03, 0.35, 1.4, 0.45, 0, 0.08, 0.3, 0.1], kasarasi: [0.03, 0.35, 1.4, 0.45, 0, 0.08, 0.3, 0.1], sakak: [0.035, 0.95, 1.4, 0.55, 0, 0.1, 0.4, 0.25], kazayagi: [0.035, 0.6, 1.4, 0.45, 0, 0.1, 0.4, 0.25], gozalti: [0.035, 0.45, 1.4, 0.5, 0, 0.08, 0.4, 0.35],
  burunsirti: [0.026, 0.75, 1.8, 0.5, 0.35, 0.12, 0.8, 0.6], burunucu: [0.011, 0.6, 1.3, 0.5, 1, 0.2, 0.85, 0.65], burunkanadi: [0.01, 0.55, 1.2, 0.55, 0.25, 0.2, 0.7, 0.65],
  elmacik: [0.042, 0.5, 1.5, 0.7, 0, 0.1, 0.45, 0.45], yanak: [0.036, 0.8, 1.45, 0.9, 0, 0.1, 0.4, 0.45], oluk: [0.03, 0.35, 1.3, 0.6, 0, 0.1, 0.4, 0.3], cene: [0.022, 0.9, 1.3, 0.5, 0, 0.08, 0.2, 0.1], ustdudak: [0.02, 0.5, 1.3, 0.4, 0, 0.06, 0.2, 0.1] };
/** Öbür yaşların yakın dokusu: bölge → [90'da tanenin gücü (kubbe.wgsl kbTane), 8 ve 24'te buruşuğun payı (kbBurus)]. 58'de okunmaz. */
export const BURUS: Partial<Record<Ad, number[]>> = {
  alin: [1, 1], kafa: [0.9, 0], kasarasi: [0.5, 0.8], sakak: [0.8, 0.9], kazayagi: [0.95, 1.1], gozalti: [0.6, 0.5], kapak: [0.5, 0.9], burunsirti: [0, 0.3], elmacik: [0.5, 0.65], yanak: [0.62, 0.75], oluk: [0.8, 0.7], ustdudak: [1.35, 0.5], cene: [1.15, 0.5], cenealti: [0.7, 0.5], boyun: [0.5, 0.6], kulak: [0.5, 0.3] };
/** Yaşların PORTRE UZAKLIĞINDAKİ ince kabartısı (yaskabart.wgsl, pişerken): bölge → [gözenek 8, 24 (mm / 0,04), 90'da boynun yatay dalgası (0–1), 90'da içe çöken ince ağ (mm / 0,3) | solucan atomların kısılması 8, 24, 90]. 58'de okunmaz. */
export const YASGOZ: Partial<Record<Ad, number[]>> = {
  alin: [0.2, 0.28, 0, 0.024, 0.1, 0.163, 0], kasarasi: [0.1, 0.21, 0, 0.03, 0, 0.163, 0], sakak: [0.18, 0.46, 0, 0.12, 0, 0.125, 0], kazayagi: [0.1, 0.35, 0, 0.08, 0, 0.125, 0], gozalti: [0, 0.12, 0, 0.05, 0, 0.05, 0], burunsirti: [0, 0.189, 0, 0.05, 0, 0.1, 0], burunucu: [0, 0.189, 0, 0.04, 0, 0.1, 0], burunkanadi: [0, 0.189, 0, 0.04, 0, 0.1, 0],
  elmacik: [0.4, 0.26, 0, 0.1, 0, 0.125, 0], yanak: [0.44, 0.2, 0, 0.11, 0, 0.113, 0], oluk: [0.1, 0.245, 0, 0.12, 0, 0.125, 0], ustdudak: [0, 0.175, 0, 0.1, 0, 0.1, 0], cene: [0.05, 0.105, 0, 0.1, 0, 0.15, 0], cenealti: [0, 0.07, 0.3, 0.1, 0, 0.125, 0], boyun: [0, 0.105, 1, 0.1, 0, 0.05, 0] };
/** Bölge ağırlıklarından kubbenin payı ve kalan eski gözenek. */
const GOZ: Partial<Record<Ad, number>> = { burunucu: 0.45, burunkanadi: 0.5, burunsirti: 0.5, yanak: 0.7, elmacik: 0.65, sakak: 0.8, oluk: 0.8 };
export const kubPay = (w: number[], ad: readonly Ad[]): [number, number] => { let a = 0, g = 0; ad.forEach((q, k) => { a += KUBBE[q] ? w[k] : 0; g += w[k] * (KUBBE[q] ? (GOZ[q] ?? 1) : 1); }); return [Math.min(1, a), Math.min(1, g)]; };
/** Yükseklik 5–11 mm'lik dalgayla oynar: yer yer düz, yer yer kabarık (her yerde aynı güçte desen kör bakışta "yapay gürültü" dendi). [yön × 2π / boy, evre] */
const DALGA = [[0.71, 0.52, 0.33, 0.4], [-0.44, 0.83, 0.21, 2.1], [0.9, -0.37, 0.48, 4.4], [0.28, 0.61, -0.72, 1.3], [-0.95, -0.41, 0.36, 5.2], [0.35, -1.12, -0.2, 3.3]], dalga = (p: number[]): number => Math.min(1.45, Math.max(0.3, 0.95 + 0.34 * DALGA.reduce((s, [x, y, z, f]) => s + Math.sin(p[0] * x + p[1] * y + p[2] * z + f), 0)));
const UST = [0.12, 1, 3, 1, 1, 0.5, 1, 1], USB = [2, 2];
/** Üst sınırlar, kubbe.wgsl KBU ile aynı sırada. */
export function kubbeTablo(yuz: Yuz, ad: readonly Ad[], uc: number[] | null): Uint32Array<ArrayBuffer> {
  const o = new Uint32Array(KBG * KBG * KBS), f = new Float32Array(o.buffer), h = 1 / 1024, yer = yuz.yer!, ayri = (a: number[], b: number[]): boolean => Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]) + Math.abs(a[2] - b[2]) > 0.02, P: (number[] | null)[] = new Array(KBG * KBG);
  for (let j = 0; j < KBG; j++) for (let i = 0; i < KBG; i++) { const u = (4 * i + 2.5) * h, v = (4 * j + 2.5) * h, q = j * KBG + i, p = yer(u, v); P[q] = p[2] !== 0 && ayri(p, yer(u + h, v)) && ayri(p, yer(u, v + h)) && ayri(p, yer(u - h, v)) && ayri(p, yer(u, v - h)) ? p : null; // ada dışında `yer` kenarın noktasını yineler
    const w = P[q] || p[2] !== 0 ? yuz.agirlik?.(u, v) : null; if (!w) continue; const s = [0, 0, 0, 0, 0, 0, 0, 0]; let t = 1e-6; ad.forEach((b, k) => { const z = KUBBE[b]; if (!z || w[k] < 0.01) return; s[0] += w[k] * z[0]; t += w[k]; for (let e = 1; e < 8; e++) s[e] += w[k] * z[e]; });
    for (let e = 0; e < 8; e++) o[KBS * q + 3 + (e >> 2)] |= Math.round(255 * Math.min(1, Math.max(0, (e === 0 ? s[0] * dalga(p) : e === 4 ? s[4] : s[e] / t) / UST[e]))) << (8 * (e & 3));
    for (let e = 0; e < 2; e++) o[KBS * q + 5] |= Math.round(255 * Math.min(1, ad.reduce((r, b, k) => r + w[k] * (BURUS[b]?.[e] ?? 0), 0) / USB[e])) << (8 * e);
    for (let e = 0; e < 7; e++) o[KBS * q + 6 + (e >> 2)] |= Math.round(255 * Math.min(1, ad.reduce((r, b, k) => r + w[k] * (YASGOZ[b]?.[e] ?? 0), 0))) << (8 * (e & 3)); }
  for (let tur = 0; tur < 3; tur++) { const E = P.slice(); for (let j = 0; j < KBG; j++) for (let i = 0; i < KBG; i++) { const q = j * KBG + i; if (E[q]) continue; const z = [0, 0, 0]; let n = 0; for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { if (i + 2 * a < 0 || i + 2 * a >= KBG || j + 2 * b < 0 || j + 2 * b >= KBG) continue; const r = E[q + a + b * KBG], s = E[q + 2 * a + 2 * b * KBG]; if (r && s) { for (let e = 0; e < 3; e++) z[e] += 2 * r[e] - s[e]; n++; } } if (n) P[q] = z.map((v) => v / n); } } // ada kenarı: komşudan doğrusal uzar
  P.forEach((p, q) => { if (p) f.set(p, KBS * q); });
  if (uc) { const x = uc[0] + 6 * Math.sign(yer(0.36, 0.66)[0]), y = uc[1] + 2; let en = 1e9, c = uc; P.forEach((p) => { if (!p || p[2] < uc[2] - 15) return; const d = (p[0] - x) ** 2 + (p[1] - y) ** 2; if (d < en) { en = d; c = p; } }); f.set(c, KBS * (KBG * KBG - 1)); } /* burun halkalarının ortası: ucun ışık alan yanı */ return o;
}
