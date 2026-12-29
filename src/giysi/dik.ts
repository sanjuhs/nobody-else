/** Beden haritası + kalıp + oturtma: saf işlemci, ~0,3 sn. Sayfa işçide koşturur, sonucu `giysiTak(…, { dikilmis })` alır. */
import type { Kafa } from '../sozlesme/kafa.ts';
import { type Beden, bedenKur, bedenUcgen, yokla } from './beden.ts';
import { A, type Kumas, YK } from './kalip.ts';
import { oturt } from './oturt.ts';
import { layShirt } from '../person/shirt.ts';
export interface Dikilmis { P: Float32Array; /** `uzamaKay` sonucu: sayfada hesap işçisi hazırlar, yoksa ilk gerektiğinde çizim işçisi hesaplar (60–100 ms takılma). */ uzama?: Float32Array<ArrayBuffer>; beden: Beden; ucgen: Uint32Array; ms: Record<string, number> }
export type DikKafa = Pick<Kafa, 'konum' | 'ucgen' | 'bolge'>;
export function dik(K: Kumas, kafa: DikKafa): Dikilmis { const ms: Record<string, number> = {}; let t = performance.now(); const an = (a: string) => { const s = performance.now(); ms[a] = Math.round(s - t); t = s; }; const ucgen = bedenUcgen(kafa), beden = bedenKur(kafa.konum, ucgen); an('beden'); const o = oturt(K, beden); an('oturt'); layShirt(o.P, beden); an('lay'); if (K.yaka.duz) { yakaDuz(o.P, beden, K.yaka.duz, K.yaka.kalin / 2 + 0.25); an('yaka'); } return { P: o.P, beden, ucgen, ms }; }
/** Yakanın kenarı ve altındaki birkaç sıra `H` harmoniğe iner (dalgasız halka); deriye giren yer çevresiyle birlikte dışarı itilir: itiş tek köşede kalırsa kenar yine dalgalanır. */
export function yakaDuz(P: Float32Array, beden: Beden, H: number, pay: number): void {
  const GEC = 7, YAY = 9, s = new Float64Array(4), itis = new Float64Array(A), yon = new Float64Array(3 * A);
  for (let t = 0; t < 3; t++) { const kay = new Float64Array(3 * A); /* the ribbed band is pushed off the skin in one piece: row by row its edge moved further than its seam and tipped outwards */ for (let j = 0; j <= YK + GEC; j++) {
    const u = Math.max(0, j - YK) / (GEC + 1), w = 1 - u * u * (3 - 2 * u), o = 3 * j * A, K = Array.from({ length: 3 }, () => new Float64Array(2 * H + 1));
    for (let i = 0; i < A; i++) for (let k = 0; k <= H; k++) { const f = (2 * Math.PI * k * i) / A, c = Math.cos(f), d = Math.sin(f); for (let e = 0; e < 3; e++) { const x = P[o + 3 * i + e] * (k ? 2 : 1) / A; K[e][2 * k] += x * c; if (k) K[e][2 * k - 1] += x * d; } }
    for (let i = 0; i < A; i++) { const v = o + 3 * i; for (let e = 0; e < 3; e++) { let x = K[e][0]; for (let k = 1; k <= H; k++) { const f = (2 * Math.PI * k * i) / A; x += K[e][2 * k] * Math.cos(f) + K[e][2 * k - 1] * Math.sin(f); } P[v + e] += w * (x - P[v + e]); } yokla(beden, P[v], P[v + 1], P[v + 2], s); itis[i] = Math.max(0, pay - s[0]); yon.set([s[1], s[2], s[3]], 3 * i); }
    const bol = (f: (a: number, b: number) => number, x: Float64Array, son = 1): Float64Array => x.map((_, i) => { let u = 0; for (let k = -YAY; k <= YAY; k++) u = f(u, x[(i + k + A) % A]); return u / son; }), topla = (a: number, b: number): number => a + b, e = bol(topla, bol(topla, bol(Math.max, bol(Math.max, itis)), 2 * YAY + 1), 2 * YAY + 1);
    if (j <= YK) { for (let i = 0; i < A; i++) { const eski = Math.hypot(kay[3 * i], kay[3 * i + 1], kay[3 * i + 2]); if (e[i] > eski) for (let c = 0; c < 3; c++) kay[3 * i + c] = e[i] * yon[3 * i + c]; } if (j === YK) for (let q = 0; q <= YK; q++) for (let i = 0; i < 3 * A; i++) P[3 * q * A + i] += kay[i]; } else for (let i = 0; i < 3 * A; i++) P[o + i] += e[(i / 3) | 0] * yon[i];
  } }
}
/** Lays the ribbed band on the skin of the body she is shown with. The cut lets its front stand up from the seam, two centimetres clear of a chest that curves away, and it was fitted to the oldest body of the engine. `o`, `y`: size and shift of the shirt at her age (yas.ts BEDEN), mm. */
export function yakaYatir(P: Float32Array, beden: Beden, o: readonly number[], y: readonly number[], pay: number): void {
  const s = new Float64Array(4), n = new Float64Array(3 * A), m = new Float64Array(A), L = Array.from({ length: YK }, (_, j) => Float64Array.from({ length: A }, (_, i) => Math.hypot(...[0, 1, 2].map((c) => P[3 * (i + j * A) + c] - P[3 * (i + (j + 1) * A) + c]))));
  const pencere = (x: Float64Array, r: number, f: (a: number, b: number) => number, b0: number): Float64Array => x.map((_, i) => { let u = b0; for (let k = -r; k <= r; k++) u = f(u, x[(i + k + A) % A]); return u; }), orta = (x: Float64Array): Float64Array => pencere(x, 4, (a, b) => a + b, 0).map((v) => v / 9);
  for (let t = 0; t < 8; t++) for (let j = YK + 6; j >= 0; j--) {
    if (t < 7 && j < YK) for (let c = 0; c < 3; c++) { const x = Float64Array.from({ length: A }, (_, i) => P[3 * (i + j * A) + c]), h = pencere(x, 7, (a, b) => a + b, 0); for (let i = 0; i < A; i++) P[3 * (i + j * A) + c] = 0.4 * x[i] + (0.6 * h[i]) / 15; } /* an even ring, without kinks */
    for (let i = 0; i < A; i++) { const v = 3 * (i + j * A); yokla(beden, P[v] * o[0] + y[0], P[v + 1] * o[1] + y[1], P[v + 2] * o[2] + y[2], s); m[i] = j < YK ? s[0] - pay : Math.min(0, s[0] - pay * 0.7); n.set([s[1], s[2], s[3]], 3 * i); }
    const e = orta(orta(pencere(m, 3, Math.min, 1e9)));
    for (let i = 0; i < A; i++) { const v = 3 * (i + j * A); for (let c = 0; c < 3; c++) P[v + c] -= (0.7 * e[i] * n[3 * i + c]) / o[c]; if (j < YK) { const d = [0, 1, 2].map((c) => P[v + c] - P[v + 3 * A + c]), k = L[j][i] / (Math.hypot(...d) || 1); for (let c = 0; c < 3; c++) P[v + c] = P[v + 3 * A + c] + d[c] * k; } }
  }
}
export const dikIscide = (K: Kumas, k: DikKafa, ac: () => Worker): Promise<Dikilmis> => new Promise((ok, hata) => { const w = ac(); w.onmessage = (e: MessageEvent<Dikilmis>) => { ok(e.data); w.terminate(); }; w.onerror = (e) => { hata(new Error(`giysi işçisi: ${e.message}`)); w.terminate(); }; w.postMessage({ K, kafa: { konum: k.konum, ucgen: k.ucgen, bolge: k.bolge } }); });
