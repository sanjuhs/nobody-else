/**
 * Göz akı haritası: damarlar (saf işlemci, tohumlu). Eş uzaklıklı izdüşüm: (x, y)/|(x, y)| yön, |·| = tepeden yay uzunluğu (mm). Kare ±YARI mm.
 * Kanallar: R yüzey damarı (keskin, kırmızı), G orta (0,1 mm bulanık), B derin (0,4 mm bulanık, morumsu), A sarılık / benek.
 */
import { OLCU, boylar, gauss, gurultu2, kis, rasgele, yum } from './olcu.ts';
export const DAMAR = { n: 2048, yari: 18 } as const;
/** `keskin`: R, 2048²; `yumusak`: G, B, A, 512² (kendi çözünürlükleri: 2048²'ye büyütmek yalnız yer yiyordu, 45 → 14 MB). */ export interface DamarHarita { keskin: ReturnType<typeof boylar>; yumusak: ReturnType<typeof boylar> }
/** Limbusun tepeden yay uzunluğu. */ const LIMBUS = OLCU.R * Math.asin(6 / OLCU.R);

export function damarKur(tohum: number, yan: 1 | -1): DamarHarita {
  const { n: N, yari } = DAMAR, r = rasgele(tohum ^ 0x5a17), KN = [N, N / 4, N / 16], kat = KN.map((n) => new Float32Array(n * n)); let adim = 0;
  /** Yumuşak uçlu çizgi; optik kalınlık üst üste gelince en büyüğü alır. */
  const ciz = (kt: number, x0: number, y0: number, x1: number, y1: number, cap: number, guc: number, bul: number): void => {
    const K = kat[kt], M = KN[kt], pk = M / (2 * yari), R = Math.hypot(cap / 2, bul) * pk, g = guc * Math.min(1, cap / 2 / Math.hypot(cap / 2, bul) * 1.6), ax = (x0 + yari) * pk, ay = (y0 + yari) * pk, dx = (x1 - x0) * pk, dy = (y1 - y0) * pk, L = dx * dx + dy * dy || 1, p = R * 1.7 + 1.2;
    for (let j = Math.max(0, Math.floor(Math.min(ay, ay + dy) - p)); j <= Math.min(M - 1, Math.max(ay, ay + dy) + p); j++) for (let i = Math.max(0, Math.floor(Math.min(ax, ax + dx) - p)); i <= Math.min(M - 1, Math.max(ax, ax + dx) + p); i++) {
      const t = kis(((i - ax) * dx + (j - ay) * dy) / L), d = Math.hypot(i - ax - t * dx, j - ay - t * dy), k = bul > 0 ? Math.exp(-1.6 * d * d / (R * R)) : R < 0.7 ? Math.max(0, 1 - d / 1.2) * R / 0.7 : kis(R + 0.5 - d) * (0.65 + 0.35 * Math.sqrt(Math.max(0, 1 - (d / (R + 0.5)) ** 2))); const o = j * M + i; if (g * k > K[o]) K[o] = g * k; }
  };
  /** Kök: köşeden limbusa akan, dallanan yol. `kivrim` kıvrımın genliği. */
  const yol = (K: number, x: number, y: number, a: number, cap: number, guc: number, kivrim: number, derin: number): void => {
    // Yön = limbusa doğru + sınırlı sapma (döngü olmaz); limbusa varınca çevresinden dolanır.
    let faz = r() * 50, hiz = 0; const f1 = 0.5 + 0.7 * r(), bul = [0, 0.07, 0.30][K], yon0 = r() < 0.5 ? 1 : -1; let sap = a - Math.atan2(-y, -x); sap -= Math.round(sap / (2 * Math.PI)) * 2 * Math.PI;
    for (let s = 0; s < 160 && cap > 0.012 && adim < 60000; s++) { adim++;
      const q = Math.hypot(x, y); if (q < LIMBUS + 0.25) break; const yakin = 1 - yum(LIMBUS + 0.4, LIMBUS + 2.6, q);
      hiz = hiz * 0.82 + 0.10 * gauss(r); sap = (sap + hiz * kivrim) * 0.975; const enc = 1.5 - 0.95 * yum(8.0, 10.8, q); /* haritanın kenarından içeri: ağ orada bitip sınır çizmesin */ faz += 0.15 * f1 * 2 * Math.PI / 1.3; a = Math.atan2(-y, -x) + kis(sap, -enc, enc) + 0.42 * kivrim * Math.sin(faz + 1.3 * Math.sin(faz * 0.37)) + yon0 * yakin * 0.75;
      const x1 = x + 0.15 * Math.cos(a), y1 = y + 0.15 * Math.sin(a);
      const sol = yum(LIMBUS + 0.2, LIMBUS + 3.6, q); ciz(K, x, y, x1, y1, cap, guc * (0.35 + 0.65 * sol) * (0.8 + 0.2 * Math.sin(faz)), bul); x = x1; y = y1; cap *= 0.9965 - 0.012 * yakin; /* limbus çevresinde incelip söner: kırmızı halka kalmasın */
      // Dallanma: d0³ = d1³ + d2³, açı 25–45°.
      if (derin < 3 && r() < (K ? 0.02 : 0.045) && cap > 0.018) { const k = 0.25 + 0.45 * r(), d2 = cap * Math.cbrt(k), yon = r() < 0.5 ? 1 : -1, b = (25 + 20 * r()) * Math.PI / 180; cap *= Math.cbrt(1 - k); yol(K, x, y, a + yon * b, d2, guc * 0.88, kivrim * 1.15, derin + 1); sap -= yon * b * 0.35; }
    }
  };
  const kok = (K: number, n: number, cap: number, guc: number): void => {
    for (let i = 0; i < n; i++) {
      // Çoğu iki köşeden (yatay kaslar), azı üstten ve alttan.
      const yatay = r() < 0.78, ic = r() < 0.5, a = yatay ? (ic ? Math.PI : 0) + gauss(r) * 0.42 : (r() < 0.5 ? 1 : -1) * Math.PI / 2 + gauss(r) * 0.6, q = 16.5 + 2.5 * r();
      yol(K, q * Math.cos(a), q * Math.sin(a), a + Math.PI + gauss(r) * 0.35, cap * (0.7 + 0.6 * r()), guc * (0.6 + 0.6 * r()), 0.8 + 0.5 * r(), 0);
    }
  };
  kok(2, 8, 0.22, 0.7); kok(1, 12, 0.075, 0.7); kok(0, 11, 0.075, 0.85); kok(0, 12, 0.032, 0.55);
  // Limbus çevresi ince ilmekler.
  for (let i = 0; i < 64; i++) { const a = r() * 2 * Math.PI, q = LIMBUS + 0.9 + 0.6 * r(); if (Math.abs(Math.sin(a)) < 0.9 || r() < 0.5) yol(0, q * Math.cos(a), q * Math.sin(a), a + Math.PI + gauss(r) * 0.8, 0.017 + 0.008 * r(), 0.36, 1.6, 3); }
  const g1 = gurultu2(tohum ^ 0x77, 64, 64), Y = N / 4, v = new Uint8Array(N * N), w4 = new Uint8Array(Y * Y * 4), px = -yan * 9.6, py = -0.6; // Pinguekula burun yanında.
  /** Küçük katmanı 512²'ye büyütür (çift doğrusal). */
  const al = (k: number, i: number, j: number): number => { const M = KN[k], q = M / Y, x = kis((i + 0.5) * q - 0.5, 0, M - 1.001), y = kis((j + 0.5) * q - 0.5, 0, M - 1.001), a = Math.floor(x), b = Math.floor(y), u = x - a, w = y - b, o = b * M + a, K = kat[k]; return (K[o] * (1 - u) + K[o + 1] * u) * (1 - w) + (K[o + M] * (1 - u) + K[o + M + 1] * u) * w; };
  // Benek alçak sıklıklı: 4×4 hücrede bir hesaplanır.
  const pk = N / (2 * yari), S = 4, bn = new Float32Array((N / S) ** 2); for (let j = 0; j < N / S; j++) for (let i = 0; i < N / S; i++) { const x = (i + 0.5) * S / pk - yari, y = (j + 0.5) * S / pk - yari, p = Math.exp(-(((x - px) / 1.3) ** 2) - ((y - py) / 0.9) ** 2); bn[j * (N / S) + i] = (0.5 + 0.22 * g1(x * 0.8, y * 0.8) + 0.12 * g1(x * 2.3, y * 2.3) + 0.06 * g1(x * 6, y * 6)) * 0.55 + 0.42 * p; }
  for (let o = 0; o < N * N; o++) v[o] = 255 * kis(kat[0][o]) + 0.5;
  for (let j = 0; j < Y; j++) for (let i = 0; i < Y; i++) { const o = 4 * (j * Y + i); w4[o] = 255 * kis(kat[1][j * Y + i]) + 0.5; w4[o + 1] = 255 * kis(al(2, i, j)) + 0.5; w4[o + 2] = 255 * kis(bn[j * Y + i]) + 0.5; w4[o + 3] = 255; }
  return { keskin: boylar(v, N, N, 1), yumusak: boylar(w4, Y, Y, 4) };
}
