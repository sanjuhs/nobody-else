/**
 * Deri rengi: iki katmanlı Kubelka-Munk, 31 dalga boyu, D65 + CIE 1931 → doğrusal sRGB.
 * Hemoglobin sönümü: omlc.org/spectra/hemoglobin (cm⁻¹/M); melanin ve taban soğurma: Jacques, omlc.org/news/jan98/skinoptics.html.
 */
export type V3 = [number, number, number];
const HBO2 = [266232, 466840, 480360, 246072, 102580, 62816, 44480, 33209.2, 26629.2, 23684.4, 20932.8, 20035.2, 24202.4, 39956.8, 53236, 43016, 32613.2, 44496, 50104, 14400.8, 3200, 1506, 942, 610, 442, 368, 319.6, 294, 277.6, 276, 290];
const HB = [223296, 303956, 407560, 528600, 413280, 103292, 23388.8, 16156.4, 14550, 16684, 20862, 25773.6, 31589.6, 39036.4, 46592, 53412, 53788, 45072, 37020, 28324.4, 14677.2, 9443.6, 6509.6, 5148.8, 4345.2, 3750.12, 3226.56, 2795.12, 2407.92, 2051.96, 1794.28];
const X = [0.01431, 0.04351, 0.13438, 0.2839, 0.34828, 0.3362, 0.2908, 0.19536, 0.09564, 0.03201, 0.0049, 0.0093, 0.06327, 0.1655, 0.2904, 0.43345, 0.5945, 0.7621, 0.9163, 1.0263, 1.0622, 1.0026, 0.85445, 0.6424, 0.4479, 0.2835, 0.1649, 0.0874, 0.04677, 0.0227, 0.01136];
const Y = [0.000396, 0.00121, 0.004, 0.0116, 0.023, 0.038, 0.06, 0.09098, 0.13902, 0.20802, 0.323, 0.503, 0.71, 0.862, 0.954, 0.99495, 0.995, 0.952, 0.87, 0.757, 0.631, 0.503, 0.381, 0.265, 0.175, 0.107, 0.061, 0.032, 0.017, 0.00821, 0.0041];
const Z = [0.06785, 0.2074, 0.6456, 1.3856, 1.74706, 1.77211, 1.6692, 1.28764, 0.81295, 0.46518, 0.272, 0.1582, 0.07825, 0.04216, 0.0203, 0.00875, 0.0039, 0.0021, 0.00165, 0.0011, 0.0008, 0.00034, 0.00019, 0.00005, 0.00002, 0, 0, 0, 0, 0, 0];
const D65 = [82.7549, 91.486, 93.4318, 86.6823, 104.865, 117.008, 117.812, 114.861, 115.923, 108.811, 109.354, 107.802, 104.79, 107.689, 104.405, 104.046, 100, 96.3342, 95.788, 88.6856, 90.0062, 89.5991, 87.6987, 83.2886, 83.6992, 80.0268, 80.2146, 82.2778, 78.2842, 69.7213, 71.6091];
const L = Array.from({ length: 31 }, (_, i) => 400 + 10 * i);

export const xyzRgb = ([x, y, z]: V3): V3 => [3.2404542 * x - 1.5371385 * y - 0.4985314 * z, -0.969266 * x + 1.8760108 * y + 0.041556 * z, 0.0556434 * x - 0.2040259 * y + 1.0572252 * z];
/** Tayf → XYZ; `isik` ile tartılır, beyazın Y'si 1. */
function xyz(s: (i: number) => number, isik: number[]): V3 { let x = 0, y = 0, z = 0, k = 0; for (let i = 0; i < 31; i++) { const v = s(i) * isik[i]; x += v * X[i]; y += v * Y[i]; z += v * Z[i]; k += isik[i] * Y[i]; } return [x / k, y / k, z / k]; }
// Tablo beyazı tam (1,1,1) çıksın diye kanal başına ölçek: 10 nm'lik toplamanın yuvarlaması (< %1).
const BEYAZ = xyzRgb(xyz(() => 1, D65));
const OPT = L.map((l) => ({ mel: 6.6e10 * l ** -3.33, taban: 7.84e7 * l ** -3.255, S: 0.5 * 4.6 * (l / 500) ** -1.421 }));

/** mel, kan: hacim payı; oks: 0–1. Dönüş: doğrusal sRGB yansıtma. */
export function deriRengi(mel: number, kan: number, oks: number): V3 {
  const c = xyzRgb(xyz((i) => {
    const o = OPT[i], S = o.S, Ke = 1.6 * (mel * o.mel + (1 - mel) * o.taban), Kd = 1.6 * (kan * 5.356e-4 * (oks * HBO2[i] + (1 - oks) * HB[i]) + (1 - kan) * o.taban);
    const f = 1 + Kd / S, Rs = f - Math.sqrt(f * f - 1), a = 1 + Ke / S, q = Math.sqrt(a * a - 1), x = q * S * 0.06, p = a * Math.sinh(x) + q * Math.cosh(x), R1 = Math.sinh(x) / p, T1 = q / p, R = R1 + (T1 * T1 * Rs) / (1 - R1 * Rs);
    return (0.47 * R) / (1 - 0.53 * R); // iç yansıma (kırılma 1,4)
  }, D65)); return [c[0] / BEYAZ[0], c[1] / BEYAZ[1], c[2] / BEYAZ[2]];
}
/** Tablo ekseni: melanin log %0,5–15, kan log %0,1–15, oksijen 0,3–0,95 (WGSL ikizi `deriRenk`, temel.wgsl). */
export const TABLO = { n: 64, o: 4, mel: [0.005, 0.15], kan: [0.001, 0.15], oks: [0.3, 0.95] } as const;
export function renkTablosu(): Float32Array<ArrayBuffer> {
  const { n, o, mel, kan, oks } = TABLO, t = new Float32Array(n * n * o * 4), l = (a: readonly [number, number], i: number, m: number) => a[0] * (a[1] / a[0]) ** (i / (m - 1));
  for (let k = 0, p = 0; k < o; k++) for (let j = 0; j < n; j++) for (let i = 0; i < n; i++, p += 4) { const c = deriRengi(l(mel, i, n), l(kan, j, n), oks[0] + ((oks[1] - oks[0]) * k) / (o - 1)); t.set([Math.max(0, c[0]), Math.max(0, c[1]), Math.max(0, c[2]), 1], p); }
  return t;
}
/** Kara cisim rengi, `beyaz` K ayarlı makinede; Y = 1. (Bradford yerine kanal ölçeği: 5000–5600 K arasında fark < %1.) */
export function isikRengi(T: number, beyaz = 5300): V3 {
  const p = (t: number) => { const s = L.map((l) => (l / 560) ** -5 * (Math.exp(1.4388e7 / (560 * t)) - 1) / (Math.exp(1.4388e7 / (l * t)) - 1)); let x = 0, y = 0, z = 0; s.forEach((v, i) => { x += v * X[i]; y += v * Y[i]; z += v * Z[i]; }); return xyzRgb([x / y, 1, z / y]); };
  const a = p(T), b = p(beyaz), c = a.map((v, i) => v / b[i]) as V3, y = 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]; return c.map((v) => v / y) as V3;
}
export const srgb = (x: number): number => (x <= 0.0031308 ? 12.92 * x : 1.055 * x ** (1 / 2.4) - 0.055);
export const dogrusal = (x: number): number => (x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4);
export function lab([r, g, b]: V3): V3 {
  const f = (t: number) => (t > 216 / 24389 ? Math.cbrt(t) : (24389 / 27 * t + 16) / 116), x = f((0.4124564 * r + 0.3575761 * g + 0.1804375 * b) / 0.95047), y = f(0.2126729 * r + 0.7151522 * g + 0.072175 * b), z = f((0.0193339 * r + 0.119192 * g + 0.9503041 * b) / 1.08883);
  return [116 * y - 16, 500 * (x - y), 200 * (y - z)];
}
/** CIEDE2000 (Sharma, Wu, Dalal 2005). */
export function dE00(p: V3, q: V3): number {
  const D = Math.PI / 180, C = (Math.hypot(p[1], p[2]) + Math.hypot(q[1], q[2])) / 2, G = 0.5 * (1 - Math.sqrt(C ** 7 / (C ** 7 + 25 ** 7))), a1 = p[1] * (1 + G), a2 = q[1] * (1 + G), C1 = Math.hypot(a1, p[2]), C2 = Math.hypot(a2, q[2]);
  const h = (b: number, a: number) => (a === 0 && b === 0 ? 0 : (Math.atan2(b, a) / D + 360) % 360), h1 = h(p[2], a1), h2 = h(q[2], a2); let dh = C1 * C2 === 0 ? 0 : h2 - h1; if (dh > 180) dh -= 360; if (dh < -180) dh += 360;
  const dL = q[0] - p[0], dC = C2 - C1, dH = 2 * Math.sqrt(C1 * C2) * Math.sin((dh * D) / 2), Lm = (p[0] + q[0]) / 2, Cm = (C1 + C2) / 2, hm = C1 * C2 === 0 ? h1 + h2 : Math.abs(h1 - h2) <= 180 ? (h1 + h2) / 2 : (h1 + h2 + (h1 + h2 < 360 ? 360 : -360)) / 2;
  const T = 1 - 0.17 * Math.cos((hm - 30) * D) + 0.24 * Math.cos(2 * hm * D) + 0.32 * Math.cos((3 * hm + 6) * D) - 0.2 * Math.cos((4 * hm - 63) * D), Sl = 1 + (0.015 * (Lm - 50) ** 2) / Math.sqrt(20 + (Lm - 50) ** 2), Sc = 1 + 0.045 * Cm, Sh = 1 + 0.015 * Cm * T;
  const R = -2 * Math.sqrt(Cm ** 7 / (Cm ** 7 + 25 ** 7)) * Math.sin(60 * Math.exp(-(((hm - 275) / 25) ** 2)) * D); return Math.sqrt((dL / Sl) ** 2 + (dC / Sc) ** 2 + (dH / Sh) ** 2 + (R * dC * dH) / (Sc * Sh));
}

/** Bölge başına [melanin, kan, oksijen] ve [α dar, α geniş, dar payı, F0 çarpanı]; çarpanlar kişinin yanağına göredir. `kafa.ts` BOLGELER sırası. */
const T = (m: number, k: number, o: number, d: number, g: number, p: number, f: number) => ({ ten: [m / 100, k / 100, o] as V3, yag: [d, g, p, f] as [number, number, number, number] });
/** Işığın arkadan sızdığı bölgeler (`ten` haritasının 4. kanalı −1). `src/sayfa/yumusat.ts` aynı girdiyi işçide kurar: buradan alsın. */ export const SIZAR = /kulak|burunkanadi|burunici|agizici|dudak/;
export const TEN: Record<string, ReturnType<typeof T>> = {
  alin: T(3, 2.3, 0.7, 0.22, 0.42, 0.35, 1.15), kasarasi: T(2.9, 2.6, 0.7, 0.22, 0.42, 0.35, 1.15), sakak: T(2.8, 1.8, 0.7, 0.28, 0.48, 0.25, 1), gozalti: T(2.8, 2.8, 0.45, 0.28, 0.48, 0.25, 0.95), kazayagi: T(2.7, 2.2, 0.65, 0.28, 0.48, 0.25, 0.95),
  burunsirti: T(2.8, 3, 0.7, 0.21, 0.41, 0.38, 1.2), burunucu: T(2.1, 4.4, 0.7, 0.2, 0.4, 0.4, 1.2), burunkanadi: T(1.8, 4.8, 0.7, 0.2, 0.4, 0.4, 1.2), elmacik: T(2, 3, 0.75, 0.26, 0.46, 0.3, 1), yanak: T(2, 2.3, 0.75, 0.32, 0.52, 0.2, 0.9), oluk: T(2.1, 2.7, 0.72, 0.27, 0.47, 0.28, 1),
  ustdudakderisi: T(2.1, 2.3, 0.65, 0.28, 0.48, 0.25, 0.95), dudak: T(2.1, 9, 0.65, 0.24, 0.5, 0.3, 1.1), cene: T(2.1, 1.9, 0.65, 0.28, 0.48, 0.25, 0.95), cenealti: T(2.4, 2.1, 0.68, 0.32, 0.52, 0.18, 0.85), boyun: T(3.5, 3, 0.7, 0.34, 0.54, 0.15, 0.8), kulak: T(1.4, 4.4, 0.75, 0.32, 0.52, 0.2, 0.9), kafaderisi: T(2.8, 1.9, 0.7, 0.28, 0.48, 0.25, 1),
  kapak: T(2.8, 2.8, 0.5, 0.28, 0.48, 0.25, 0.95), kapakici: T(0.8, 9, 0.75, 0.08, 0.3, 0.7, 1), agizici: T(0.6, 12, 0.7, 0.12, 0.3, 0.6, 1), burunici: T(6, 14, 0.6, 0.2, 0.45, 0.3, 1), govde: T(3, 2.5, 0.7, 0.34, 0.54, 0.15, 0.8),
};
