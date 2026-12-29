/**
 * HOW HER FACE MOVES. The engine pulls the skin with springs that were placed by hand for a man's face. She has something better: `expressions.ts` holds,
 * for each muscle, where GNM, Google's head model, puts every part of the skin; it learned that from real faces. That movement is laid on the skin directly (`ifade` in `fizik/coz.wgsl`); the soft body
 * still does the rest: the jaw, lips and lids meeting, the weight and swing of the flesh, and touch.
 */
import type { Kafes } from '../kafes/ag.ts';
import type { Bolum } from '../kafes/bolme.ts';
import { baytlar } from '../kafes/dizi.ts';
import { katman } from '../kafes/hedef.ts';
import { kodOku } from '../kafes/kod.ts';
import { MOVES, STEP } from './expressions.ts';

/** Muscles that move the way GNM's do; the others (nostrils, neck, throat) keep the engine's springs. */
export const SCANNED: readonly string[] = Object.keys(MOVES);

/** For each scanned muscle, the movement of every corner of the soft body's skin (mm), both sides pulling. `order`: which corner of the once-divided cage each of them is. */
export function herMovement(cage: Kafes, first: Bolum, mirror: ArrayLike<number>, order: ArrayLike<number>): Float32Array {
  const out = new Float32Array(SCANNED.length * 3 * order.length);
  SCANNED.forEach((name, j) => {
    const read = kodOku(baytlar(MOVES[name]), 16), Q = new Int32Array(3 * cage.n);
    katman(cage.n, cage.q, 3, 0, (c, guess, i) => { const v = (i / 3) | 0, m = mirror[v], r = m < v ? (i % 3 ? 1 : -1) * Q[3 * m + (i % 3)] - guess : m === v && i % 3 === 0 ? -guess : read(c); Q[i] = guess + r; return r; });
    const fine = first.tasi(Float32Array.from(Q, (v) => v * STEP), 3); for (let i = 0, o = j * 3 * order.length; i < order.length; i++) for (let a = 0; a < 3; a++) out[o++] = fine[3 * order[i] + a];
  });
  return out;
}

/** The movement of one skin node, m; `at`: where it starts in the table, `share`: how much of it this place takes. */
export function herMove(table: Float32Array, at: number, share: number, o: Float32Array, to: number): void { for (let a = 0; a < 3; a++) o[to + a] = share * table[at + a] / 1000; }
