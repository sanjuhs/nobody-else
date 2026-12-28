/**
 * PİŞERKEN ELLE DÜZELTİLEN YERLER (yaskatman.ts `ac` çağırır), 90:
 * burun ucu: hedeften okunmuş kabartının ince atomları iç içe halka, parmak izi gibi duruyordu; pişmez, yerini yuz90.wgsl'in gelişigüzel gözeneği alır.
 * sol şakak (bakana göre): üretilmiş portredeki morluk ve yanındaki sarı alan 3–8 mm'lik alacaya geçmişti; söner, yerine yaşlılık lekeleri konur.
 */
const yum = (a: number, b: number, t: number): number => { const q = Math.min(1, Math.max(0, (t - a) / (b - a))); return q * q * (3 - 2 * q); };
/** Kabartı atomu pişsin mi (UV mm). */
export const doksanAtom = (x: number, y: number, renk: number): boolean => renk > 0 || ((x - 201) / 24) ** 2 + ((y - 243) / 15) ** 2 > 1;
/** 8'in alnındaki yatay kabartı atomunun gücü: üst üste binince ışıklı alın ince çizgili kumaş gibi duruyordu; yerini iz.wgsl'in gözenek ağı alır. */
export const alinYatay = (x: number, y: number, a: number): number => (y > 298 && y < 364 && Math.abs(x - 203) < 78 && Math.abs(Math.sin(a)) < 0.42 ? 0.45 : 1);
/** Morluğun ve sarının payı, 0–1: 1 iken alaca bütün bütün söner. */
export const morPay = (x: number, y: number): number => yum(1.35, 0.8, Math.hypot((x - 136) / 17, (y - 328) / 16));
/** GENİŞ BOYADA (2,3 mm'lik karo) aynı şakak: 345 mm'nin üstü portrenin göremediği yerden uzatılmış, dik kahverengi ve pembe şeritler bırakmıştı; karşıdan başın kenarında dikiş çizgisi okunuyordu. Pencere içinde 14 × 8 mm'lik ortalamaya karışır. `o`: RGBA karo, `kutu`: karonun UV kutusu. */
export function sakakYay(o: Float32Array, n: number, m: number, kutu: readonly number[]): void {
  const hx = (kutu[2] * 400) / n, hy = (kutu[3] * 400) / m, X = (i: number): number => kutu[0] * 400 + (i + 0.5) * hx, Y = (j: number): number => kutu[1] * 400 + (j + 0.5) * hy, i0 = Math.floor(76 / hx), i1 = Math.ceil(190 / hx), j0 = Math.floor((300 - kutu[1] * 400) / hy), W = i1 - i0, H = m - j0; let a = new Float32Array(3 * W * H); for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) for (let c = 0; c < 3; c++) a[3 * (j * W + i) + c] = o[4 * ((j + j0) * n + i + i0) + c];
  for (const [dx, dy, s] of [[1, 0, 14 / hx], [0, 1, 8 / hy]]) { const b = new Float32Array(a.length), R = Math.ceil(2 * s); for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) { let w = 0; const t = [0, 0, 0]; for (let q = -R; q <= R; q++) { const x = i + q * dx, y = j + q * dy; if (x < 0 || y < 0 || x >= W || y >= H) continue; const g = Math.exp(-0.5 * (q / s) ** 2); w += g; for (let c = 0; c < 3; c++) t[c] += g * a[3 * (y * W + x) + c]; } for (let c = 0; c < 3; c++) b[3 * (j * W + i) + c] = t[c] / w; } a = b; }
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) { const x = X(i + i0), y = Y(j + j0), p = 0.92 * Math.max(morPay(x, y), yum(92, 106, x) * yum(172, 156, x) * yum(326, 342, y)); if (p > 0) for (let c = 0; c < 3; c++) { const e = 4 * ((j + j0) * n + i + i0) + c; o[e] += p * (a[3 * (j * W + i) + c] - o[e]); } }
}
/** ÜST DUDAĞIN İKİ YANI (geniş boya): portrede kan az, zeytin-kum rengi (ton 51°, yanak 38°); kan eklenir. */
export function dudakUstu(o: Float32Array, n: number, m: number, kutu: readonly number[], ar: readonly (readonly [number, number])[]): void {
  for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) { const d = Math.abs((kutu[0] + ((i + 0.5) / n) * kutu[2]) * 400 - 200), y = (kutu[1] + ((j + 0.5) / m) * kutu[3]) * 400, w = yum(171, 179, y) * yum(217, 207, y) * yum(56, 46, d); if (w > 0) { o[4 * (j * n + i)] -= (255 / (ar[0][1] - ar[0][0])) * 0.16 * w; o[4 * (j * n + i) + 1] += (255 / (ar[1][1] - ar[1][0])) * 0.5 * w; } }
}
/** Yaşlılık lekeleri: u, v (UV mm), yarıçap (σ, mm), en / boy, açı, ln melanin. */
const LEKE: [number, number, number, number, number, number][] = [[131.5, 336.5, 0.95, 0.7, 0.4, 0.34], [137.2, 331.0, 0.55, 0.8, 1.2, 0.42], [133.4, 325.8, 1.15, 0.65, 2.3, 0.30], [141.6, 326.6, 0.7, 0.8, 0.1, 0.36], [128.3, 330.4, 0.45, 0.9, 0.7, 0.44], [125.6, 322.7, 1.3, 0.6, 1.9, 0.30], [146.1, 333.8, 0.5, 0.75, 2.8, 0.40], [139.0, 318.9, 0.85, 0.7, 0.9, 0.36], [121.9, 335.2, 0.65, 0.85, 1.5, 0.34], [143.8, 340.6, 0.9, 0.6, 0.2, 0.28], [130.2, 316.4, 0.5, 0.8, 2.1, 0.42], [118.8, 327.9, 0.8, 0.7, 0.5, 0.32], [135.6, 343.0, 0.6, 0.8, 2.6, 0.34], [126.0, 311.2, 0.95, 0.65, 1.1, 0.30]];
/** Lekeleri renk atomlarının ardına ekler; her biri iki parça: kenarı yuvarlak, düzgün olmasın. */
export function lekeEk(o: Float32Array<ArrayBuffer>): Float32Array<ArrayBuffer> {
  const c = new Float32Array(o.length + 16 * LEKE.length); c.set(o); LEKE.forEach(([x, y, s, k, a, g], i) => { for (const [n, d, b, q] of [[0, 0, 1, 0.78], [1, 0.75, 0.6, 0.55]]) { const t = a + 1.1 * n; c.set([x + d * s * Math.cos(a + 0.6), y + d * s * Math.sin(a + 0.6), Math.cos(t), Math.sin(t), s * k * b, 2.65 * s * b, q * g, 0.12 * q * g], o.length + 16 * i + 8 * n); } }); return c;
}
