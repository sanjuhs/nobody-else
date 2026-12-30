/**
 * HER SHAPE. The engine knows one head at four ages. She is that head with every corner of its cage moved to where her own face is.
 *
 * The movements are measured, not drawn. `src/person/face.ts` holds them: one small vector for each corner of the once-divided cage,
 * solved from pictures of one invented woman seen from eight sides. The surface between the corners is a smooth subdivision surface,
 * so a measured face cannot get the ledges and pits that hand-placed dents leave.
 *
 * What is his and not hers also has to go. His face is lopsided by 1.5 mm on average and his nose by 3 mm: LOPSIDED says how much of that is left.
 * At 24 the engine's head also carries his own small folds: YOUNG says how much of them stays, part by part.
 *
 * The same movements run on all four ages. The age slider, the soft body and the hair roots therefore keep agreeing with each other.
 */
import type { V3 } from '../sozlesme/kafa.ts';
import type { Kafes } from '../kafes/ag.ts';
import type { Bolum } from '../kafes/bolme.ts';
import { baytlar } from '../kafes/dizi.ts';
import { katman } from '../kafes/hedef.ts';
import { kodOku } from '../kafes/kod.ts';
import { MOVE, STEP } from './face.ts';
import { herMouth } from './mouth.ts';
import { herCheeks } from './cheeks.ts';
import { herNeck } from './neck.ts';

/** How much of the measured face each age takes: a child has not grown into it yet. */
export const SHARE: Readonly<Record<number, number>> = { 8: 0.62, 24: 1, 58: 0.95, 90: 0.85 };
/** Fine folds of the engine's head that stay on hers at 24, by the name of the cage part; everything else is smooth there. */
export const YOUNG: readonly (readonly [RegExp, number])[] = [[/^(kulak|goz\/I|agiz\/[gbi])/, 1], [/^goz\/[BF]/, 0.5], [/^agiz\/C/, 0.4]];
/** Share of the engine's crookedness that stays: a little, because nobody is a mirror image. */
export const LOPSIDED = 0.12;
/** The child keeps the engine's neck, because its small T-shirt was cut to it; the grown T-shirt is laid on her own neck when the page loads. */
export const CHILD_NECK = { top: -72, bottom: -96 };
/** Below these heights (mm), out of sight inside the shirt, the body is the engine's own. */
const COLLAR = { top: -198, bottom: -213 };

type Points = Float32Array | Float64Array;
const smooth = (a: number, b: number, x: number): number => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

/** The eyeballs of one age (left, right), as straight as the face around them. */
export const herEyes = (eyes: readonly V3[]): [V3, V3] => {
  const even = (p: V3, q: V3) => [0, 1, 2].map((a) => { const m = a ? q[a] : -q[a]; return (p[a] + m) / 2 + LOPSIDED * (p[a] - m) / 2; }) as V3; return [even(eyes[0], eyes[1]), even(eyes[1], eyes[0])];
};

/** `cage` with its three subdivisions, and the mirror of every corner after the first one. Returns a function that turns a head of one age (mm) into hers, in place. */
export function herShape(cage: Kafes, levels: readonly Bolum[], mirror: ArrayLike<number>): <T extends Points>(points: T, age: number) => T {
  const first = levels[0], read = kodOku(baytlar(MOVE), 16), Q = new Int32Array(3 * first.n);
  // The coder predicts each corner from its neighbours; the right half is not stored but mirrored.
  katman(first.n, first.q, 3, 0, (c, guess, i) => { const v = (i / 3) | 0, m = mirror[v], r = m < v ? (i % 3 ? 1 : -1) * Q[3 * m + (i % 3)] - guess : m === v && i % 3 === 0 ? -guess : read(c); Q[i] = guess + r; return r; });
  const down = (x: Float32Array, d = 3): Float32Array => { for (let i = 1; i < levels.length; i++) x = levels[i].tasi(x, d); return x; };
  const move = down(Float32Array.from(Q, (v) => v * STEP));
  let stay = Float32Array.from(cage.adlar, (a) => YOUNG.find(([r]) => r.test(a))?.[1] ?? 0); for (const l of levels) stay = l.tasi(stay, 1);
  return (points, age) => {
    const share = SHARE[age], n = points.length / 3; let U = Float32Array.from({ length: 3 * first.n }, (_, i) => points[i]);
    for (let t = 0; t < 4; t++) { const Y = down(U); U = U.map((v, i) => v + points[i] - Y[i]); } // what the once-divided cage can carry of this head
    const crooked = down(U.map((v, i) => { const m = 3 * mirror[(i / 3) | 0] + (i % 3); return (1 - LOPSIDED) * (v - (i % 3 ? U[m] : -U[m])) / 2; })), fine = age === 24 ? down(U) : undefined; // the rest is his fine detail
    for (let v = 0; v < n; v++) {
      const y = points[3 * v + 1], free = smooth(COLLAR.bottom, COLLAR.top, y), k = age === 8 ? share * smooth(CHILD_NECK.bottom, CHILD_NECK.top, y) : share;
      for (let a = 0; a < 3; a++) { const i = 3 * v + a; points[i] += k * move[i] - free * crooked[i] + (fine ? free * (1 - stay[v]) * (fine[i] - points[i]) : 0); }
    }
    if (age === 24) { herCheeks(points, 1); herMouth(points, 1); }
    return age === 24 || age === 58 ? herNeck(points, age === 58) : points;
  };
}
