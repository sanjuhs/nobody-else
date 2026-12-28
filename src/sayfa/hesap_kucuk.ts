/** Küçük matematik: yay, yumuşak sınır, duruş dönüşleri. */
import type { V3 } from '../sozlesme/kafa.ts';
export const kis = (x: number, a = 0, b = 1): number => Math.min(b, Math.max(a, x)), yum = (a: number, b: number, x: number): number => { const t = kis((x - a) / (b - a)); return t * t * (3 - 2 * t); }, RAD = Math.PI / 180;
export const ekle = (a: V3, b: V3, t = 1): V3 => [a[0] + t * b[0], a[1] + t * b[1], a[2] + t * b[2]], ic = (a: V3, b: V3): number => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], uz = (a: V3): number => Math.hypot(a[0], a[1], a[2]);

/** Kritik sönümlü yay, tam çözüm: kare süresinden bağımsız, her an yeni hedefe döner, hızı korur. `w`: rad/sn (yerleşme ≈ 4,7 / w). */
export class Yay {
  x: number; v = 0; constructor(x: number) { this.x = x; }
  git(hedef: number, w: number, dt: number): number { const d = this.x - hedef, j = this.v + w * d, e = Math.exp(-w * dt); this.x = hedef + (d + j * dt) * e; this.v = (this.v - w * j * dt) * e; return this.x; }
}
/** Sınırda sertleşen: ±L içinde kendisi, ötesinde en çok `pay` kadar daha gider. */
export const lastik = (x: number, L: number, pay: number): number => { const e = Math.abs(x) - L; return e <= 0 ? x : Math.sign(x) * (L + pay * (1 - 1 / (1 + e / pay))); };

export type M3 = number[][];
export const carp = (A: M3, B: M3): M3 => A.map((r) => [0, 1, 2].map((j) => r[0] * B[0][j] + r[1] * B[1][j] + r[2] * B[2][j])), devrik = (A: M3): M3 => [0, 1, 2].map((i) => [A[0][i], A[1][i], A[2][i]]), uygula = (A: M3, v: V3): V3 => [0, 1, 2].map((i) => A[i][0] * v[0] + A[i][1] * v[1] + A[i][2] * v[2]) as V3;
/** Duruş (derece): x adamın soluna (+), y yukarı, z yatma (+: başın tepesi adamın sağına). Çizicinin `durus`uyla aynı düzen (yukarı, sonra yana). */
export function donus(x: number, y: number, z = 0): M3 {
  const [cy, sy, cx, sx, cz, sz] = [Math.cos(x * RAD), Math.sin(x * RAD), Math.cos(y * RAD), Math.sin(y * RAD), Math.cos(z * RAD), Math.sin(z * RAD)];
  return carp([[cy, -sy * sx, sy * cx], [0, cx, sx], [-sy, -cy * sx, cy * cx]], [[cz, -sz, 0], [sz, cz, 0], [0, 0, 1]]);
}

/**
 * Dinlenirken ters duran dörtyüzlü (hacmi ≤ 0) kuvvet vermesin: hacmi eksi olunca sertliği de eksi, yani o yer kendini iter ve patlar.
 * Yüz biçimi değişince ağız köşesinde birkaç tane çıkabiliyor (52 binde 3); komşuları eti tutmaya yeter. Dönüş: aynı kurulum.
 */
export function tersiSustur<K extends { ag: { m: number; V: Float64Array; G: Float64Array } }>(k: K): K { const { m, V, G } = k.ag; for (let t = 0; t < m; t++) if (!(V[t] > 1e-14)) { V[t] = 0; G.fill(0, 9 * t, 9 * t + 9); } return k; }
/** `Fizik.kur` 1,7 milyon kaydı `Uint32Array.from(dizi, işlev)` ile kuruyor: tarayıcının genel yolu 170 ms, yüz donuyor; aynı sonucu veren döngü ~10 ms. Yalnız bu biçimi hızlandırır, ötekiler özgün yoldan gider. */
export function hizliDizi(): void {
  const asil = Uint32Array.from as (...v: unknown[]) => Uint32Array<ArrayBuffer>; if ((asil as { hizli?: boolean }).hizli) return;
  Uint32Array.from = Object.assign(function (this: unknown, k: unknown, f?: (v: number, i: number) => number, bu?: unknown): Uint32Array<ArrayBuffer> { if (this !== Uint32Array || !f || !(k instanceof Uint32Array)) return Reflect.apply(asil, this, f ? [k, f, bu] : [k]); const n = k.length, a = new Uint32Array(n); for (let i = 0; i < n; i++) a[i] = f.call(bu, k[i], i); return a; }, { hizli: true }) as typeof Uint32Array.from;
}
