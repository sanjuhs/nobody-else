/** Beden haritası + kalıp + oturtma: saf işlemci, ~0,3 sn. Sayfa işçide koşturur, sonucu `giysiTak(…, { dikilmis })` alır. */
import type { Kafa } from '../sozlesme/kafa.ts';
import { type Beden, bedenKur, bedenUcgen, yokla } from './beden.ts';
import { A, type Kumas, YK } from './kalip.ts';
import { oturt } from './oturt.ts';
export interface Dikilmis { P: Float32Array; /** `uzamaKay` sonucu: sayfada hesap işçisi hazırlar, yoksa ilk gerektiğinde çizim işçisi hesaplar (60–100 ms takılma). */ uzama?: Float32Array<ArrayBuffer>; beden: Beden; ucgen: Uint32Array; ms: Record<string, number> }
export type DikKafa = Pick<Kafa, 'konum' | 'ucgen' | 'bolge'>;
export function dik(K: Kumas, kafa: DikKafa): Dikilmis { const ms: Record<string, number> = {}; let t = performance.now(); const an = (a: string) => { const s = performance.now(); ms[a] = Math.round(s - t); t = s; }; const ucgen = bedenUcgen(kafa), beden = bedenKur(kafa.konum, ucgen); an('beden'); const o = oturt(K, beden); an('oturt'); if (K.yaka.duz) { yakaDuz(o.P, beden, K.yaka.duz, K.yaka.kalin / 2 + 0.25); an('yaka'); } return { P: o.P, beden, ucgen, ms }; }
/** Yakanın kenarı ve altındaki birkaç sıra `H` harmoniğe iner (dalgasız halka); deriye giren yer çevresiyle birlikte dışarı itilir: itiş tek köşede kalırsa kenar yine dalgalanır. */
export function yakaDuz(P: Float32Array, beden: Beden, H: number, pay: number): void {
  const GEC = 7, YAY = 6, s = new Float64Array(4), itis = new Float64Array(A), yon = new Float64Array(3 * A);
  for (let t = 0; t < 3; t++) for (let j = 0; j <= YK + GEC; j++) {
    const u = Math.max(0, j - YK) / (GEC + 1), w = 1 - u * u * (3 - 2 * u), o = 3 * j * A, K = Array.from({ length: 3 }, () => new Float64Array(2 * H + 1));
    for (let i = 0; i < A; i++) for (let k = 0; k <= H; k++) { const f = (2 * Math.PI * k * i) / A, c = Math.cos(f), d = Math.sin(f); for (let e = 0; e < 3; e++) { const x = P[o + 3 * i + e] * (k ? 2 : 1) / A; K[e][2 * k] += x * c; if (k) K[e][2 * k - 1] += x * d; } }
    for (let i = 0; i < A; i++) { const v = o + 3 * i; for (let e = 0; e < 3; e++) { let x = K[e][0]; for (let k = 1; k <= H; k++) { const f = (2 * Math.PI * k * i) / A; x += K[e][2 * k] * Math.cos(f) + K[e][2 * k - 1] * Math.sin(f); } P[v + e] += w * (x - P[v + e]); } yokla(beden, P[v], P[v + 1], P[v + 2], s); itis[i] = Math.max(0, pay - s[0]); yon.set([s[1], s[2], s[3]], 3 * i); }
    const bol = (f: (a: number, b: number) => number, x: Float64Array, son = 1): Float64Array => x.map((_, i) => { let u = 0; for (let k = -YAY; k <= YAY; k++) u = f(u, x[(i + k + A) % A]); return u / son; }), topla = (a: number, b: number): number => a + b, e = bol(topla, bol(topla, bol(Math.max, bol(Math.max, itis)), 2 * YAY + 1), 2 * YAY + 1);
    for (let i = 0; i < 3 * A; i++) P[o + i] += e[(i / 3) | 0] * yon[i];
  }
}
export const dikIscide = (K: Kumas, k: DikKafa, ac: () => Worker): Promise<Dikilmis> => new Promise((ok, hata) => { const w = ac(); w.onmessage = (e: MessageEvent<Dikilmis>) => { ok(e.data); w.terminate(); }; w.onerror = (e) => { hata(new Error(`giysi işçisi: ${e.message}`)); w.terminate(); }; w.postMessage({ K, kafa: { konum: k.konum, ucgen: k.ucgen, bolge: k.bolge } }); });
