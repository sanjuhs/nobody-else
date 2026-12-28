/**
 * 8 VE 24'ÜN BURUN BOYASI. Pişmiş katmanın atomları (`ogrenci08/24.ts`) burnun eski biçimine göre ölçülmüştü: kanat oluğuna gömülü kabartı çizgisi, delikten ışın gibi çıkan uzun boya atomları (30°'de sürtülmüş iz), kanatta turuncu yama.
 * Burun kutusunda iri ve uzun atomlar konmaz (`burunAtom`), yerine yeni biçimle ve iki bakıştan çözülmüş yumuşak ızgara gelir (`burunEk`). Yer: UV'de mm (400'lük kare).
 */
import { BURUN08, BURUN24, ENBOY08, ENBOY24 } from './yasburunveri.ts';
import { IZGARA } from './ogrencikur.ts';
import { katsayi, KOD64 as KOD, ornekle } from './yasogrenci.ts';
/** Atom kalsın mı. iv: σ sırası (0–3), ib: boy sırası (0–2), koyu: kaç L* koyulttuğu. Burunda yalnız küçük ve yuvarlak olan (çil, gözenek), oluğun yanak yanında ince olan; ikisinde de tek duran koyu nokta yok. */
export const burunAtom = (x: number, y: number, renk: number, iv: number, ib: number, koyu: number): boolean => { const d = Math.abs(x - 200); if (y < 208 || y > 262) return true; if (y < 250 && d < 48 && koyu > 2.5) return false; if (y > 213 && d < 35 - Math.max(0, y - 240) * 0.5) return iv < 2 && ib < (renk ? 1 : 2); return !(y < 250 && d < 48) || iv < 2; };
/** 24: burun yan duvarı ile yanağın arası (gölge yanında bulanık kahve sürüntü). Deri orada yatayda 2,5 kat sıkışık, uzun renk atomu dik çizgiye dönüyor: yalnız yuvarlaklar kalır. */
export const yanAtom = (x: number, y: number, ib: number): boolean => { const d = Math.abs(x - 200); return !(ib > 0 && y > 246 && y < 276 && d > 14 && d < 42 - Math.max(0, y - 258) * 0.5); };
/** Izgara kutusu (x0, y0, göze mm, en, boy) ve gözenin atomu (σ, mm). */ export const BKUTU = [140, 206, 1.5, 80, 40] as const, BSIG = 1.2;
/** [en büyük |ln|, melanin, kan]: göze başına 1 harf, 31 = 0. */ export type BurunVeri = readonly [number, string, string];
/** Izgara ikiye ayrılır: 3 mm'den genişi taban karosuna (yasboya.ts; iki yaş arasında doğrusal karışır), incesi katmana. Katman ara yaşta güç toplamıyla büyütülür: geniş pay orada kalınca oluk 16'da 1,4 kat koyu ve kızıldı. */
const ayir = (yas: number): readonly [Float32Array, Float32Array] | null => {
  const v = ([BURUN08, BURUN24] as readonly BurunVeri[])[yas]; if (!v?.[1]) return null; const [, , , X, Y] = BKUTU, n = X * Y, ham = Float32Array.from({ length: 2 * n }, (_, i) => ((KOD[v[1 + (i % 2)].toString().charCodeAt(i >> 1)] - 31) / 31) * v[0]); let a = ham;
  for (const [dx, dy] of [[1, 0], [0, 1]]) { const b = new Float32Array(2 * n); for (let i = 0; i < 2 * n; i++) { const x = (i >> 1) % X, y = Math.floor((i >> 1) / X); let s = 0, t = 0; for (let q = -5; q <= 5; q++) { const g = Math.exp(-0.5 * (q / 2) ** 2), p = x + q * dx, r = y + q * dy; t += g; if (p >= 0 && r >= 0 && p < X && r < Y) s += g * a[2 * (r * X + p) + (i % 2)]; } b[i] = s / t; } a = b; }
  return [a, ham.map((h, i) => h - a[i])];
};
export function burunEk(yas: number, o: Float32Array<ArrayBuffer>): Float32Array<ArrayBuffer> {
  const v = ayir(yas)?.[1]; if (!v) return o; const [x0, y0, h, X, Y] = BKUTU, e: number[] = [], L = 2.65 * BSIG, kat = (h * h) / (Math.sqrt(2 * Math.PI) * BSIG * L * (16 / 15)); // atomların toplamı 1
  const s = (a: number, b: number, t: number): number => { const q = Math.min(1, Math.max(0, (t - a) / (b - a))); return q * q * (3 - 2 * q); };
  for (let i = 0; i < X * Y; i++) { const x = x0 + ((i % X) + 0.5) * h, y = y0 + (Math.floor(i / X) + 0.5) * h, g = yas ? 1 : 1 - 0.7 * s(36, 28, Math.abs(x - 200)) * s(222, 232, y) /* çocuk: sırtta ve yan duvarda 2–4 mm'lik kahve-mor sürüntü kalıyordu; hedefte orada yalnız çil var. Kanat oluğu kalır */; if (Math.abs(v[2 * i]) + Math.abs(v[2 * i + 1]) > 0.004) e.push(x, y, 1, 0, BSIG, L, v[2 * i] * kat * g, v[2 * i + 1] * kat * g); }
  const c = new Float32Array(o.length + e.length); c.set(o); c.set(e, o.length); return c;
}
/** Boyanın ızgarasından (4,2 mm) katmana giren pay: 8 mm'den genişi (GENIS göze) yaşın tabanındadır (yasboya.ts), iki yerde birden durmaz. B-eğri katsayısı döner. */ const GENIS = 2;
export function kabaRenk(z: [number, number, number, string], pay: number, yas: number, kat: (yas: number, v: number) => number): Float32Array<ArrayBuffer> {
  const G = IZGARA, h = katsayi(z), v = z[0] === G ? h : ornekle(h, z[0], G, G), w = Array.from({ length: 4 * GENIS + 1 }, (_, i) => Math.exp(-0.5 * ((i - 2 * GENIS) / GENIS) ** 2)), t = w.reduce((a, b) => a + b); let a = Float32Array.from(v);
  for (const [dx, dy] of [[1, 0], [0, 1]]) { const b = new Float32Array(G * G); for (let y = 0; y < G; y++) for (let x = 0; x < G; x++) { let s = 0; for (let q = 0; q < w.length; q++) { const e = q - 2 * GENIS; s += w[q] * a[Math.min(G - 1, Math.max(0, y + e * dy)) * G + Math.min(G - 1, Math.max(0, x + e * dx))]; } b[y * G + x] = s / t; } a = b; }
  return a.map((q, i) => (v[i] - q) * (1 + pay * kat(yas, (Math.floor(i / G) + 0.5) / G)));
}
/** Burun–dudak oluğu: bu ızgara orada 24'te +25 / −30 L*'lık bir çift taşır (kıvrımın gölgesi boya sanılmış). Katmanda kalınca 16'da 1,4 kat büyüyüp kahverengi leke oluyordu: orada karoya geçer (yasboya.ts), kendi yaşında toplam aynıdır. */
export const olukPay = (x: number, y: number): number => { const d = Math.abs(x - 200), s = (a: number, b: number, t: number): number => { const q = Math.min(1, Math.max(0, (t - a) / (b - a))); return q * q * (3 - 2 * q); }; return s(20, 27, d) * s(62, 52, d) * s(200, 207, y) * s(246, 236, y); };
/** Geniş pay: UV mm → [ln melanin, ln kan]; kutunun dışı 0. */
export function burunGenis(yas: number): (x: number, y: number) => readonly [number, number] {
  const v = ayir(yas)?.[0], [x0, y0, h, X, Y] = BKUTU; return (x, y) => { const a = (x - x0) / h - 0.5, b = (y - y0) / h - 0.5, i = Math.floor(a), j = Math.floor(b); if (!v || i < 0 || j < 0 || i > X - 2 || j > Y - 2) return [0, 0]; const f = a - i, g = b - j, k = 2 * (j * X + i), al = (c: number): number => (v[k + c] * (1 - f) + v[k + 2 + c] * f) * (1 - g) + (v[k + 2 * X + c] * (1 - f) + v[k + 2 * X + 2 + c] * f) * g; return [al(0), al(1)]; };
}
/** ½ ln (yaşın yatay / dikey gerilmesi, 58'e göre): 58'in ölçüsüyle yönsüz pişen tane 8'in burun ucunda 1,8 kat yana uzuyordu (sürtülmüş iz). Kutunun dışı 0. */
export function burunEnBoy(yas: number, x: number, y: number): number {
  const t = [ENBOY08, ENBOY24][yas]; if (!t) return 0; const X = (x - 140) / 6 - 0.5, Y = (y - 206) / 5 - 0.5, i = Math.floor(X), j = Math.floor(Y), f = X - i, g = Y - j, al = (a: number, b: number): number => (a < 0 || b < 0 || a > 19 || b > 11 ? 0 : (KOD[t.charCodeAt(b * 20 + a)] / 63) * 1.2 - 0.6);
  return (al(i, j) * (1 - f) + al(i + 1, j) * f) * (1 - g) + (al(i, j + 1) * (1 - f) + al(i + 1, j + 1) * f) * g;
}
