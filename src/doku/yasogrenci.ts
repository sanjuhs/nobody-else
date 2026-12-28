/** Yaşların ölçülmüş derisi (öğretmen: yaş haritaları). Sıra [8, 24, 90]; null: o yaş eski görünüşünde kalır. */
import { OGRENCI08 } from './ogrenci08.ts';
import { OGRENCI24 } from './ogrenci24.ts';
import { OGRENCI90 } from './ogrenci90.ts';
export type Kayit = Record<string, (number | string)[]>;
export const YAS_OGRENCI: readonly (Kayit | null)[] = [OGRENCI08, OGRENCI24, OGRENCI90];
const HARF = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/'; export const KOD64 = /* @__PURE__ */ (() => { const k = new Uint8Array(128); for (let i = 0; i < 64; i++) k[HARF.charCodeAt(i)] = i; return k; })();
/** 6 bitlik fark yazılı kare ızgara → kübik B-eğri katsayıları. */
export function katsayi([g, a, b, t]: [number, number, number, string]): Float32Array { const v = new Float32Array(g * g); let s = 0; for (let i = 0; i < g * g; i++) { s = (s + KOD64[t.charCodeAt(i)]) & 63; v[i] = a + (s / 63) * (b - a); } return v; }
const B = (f: number): number[] => [(1 - f) ** 3 / 6, (3 * f ** 3 - 6 * f * f + 4) / 6, (-3 * f ** 3 + 3 * f * f + 3 * f + 1) / 6, f ** 3 / 6];
/** Bir dikdörtgenin (UV: x0, y0, en, boy) X × Y göze örneklenmiş hâli. */
export function ornekle(v: Float32Array, g: number, X: number, Y: number, [x0, y0, en, boy]: readonly number[] = [0, 0, 1, 1]): Float32Array<ArrayBuffer> {
  const o = new Float32Array(X * Y), sik = (i: number): number => Math.min(g - 1, Math.max(0, i)), ek = (n: number, a: number, b: number): { x: number; w: number[] }[] => Array.from({ length: n }, (_, i) => { const p = (a + ((i + 0.5) / n) * b) * g - 0.5, x = Math.floor(p); return { x, w: B(p - x) }; }), ex = ek(X, x0, en), ey = ek(Y, y0, boy);
  for (let y = 0; y < Y; y++) for (let x = 0; x < X; x++) { let q = 0; const p = ex[x], r = ey[y]; for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) q += p.w[i] * r.w[j] * v[sik(r.x - 1 + j) * g + sik(p.x - 1 + i)]; o[y * X + x] = q; } return o;
}
