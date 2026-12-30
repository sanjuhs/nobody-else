/**
 * READING LIPS. The face finder also gives named movements ("jaw open 0.2"), but in ordinary talk those hardly stir and they know nothing of her mouth. So her
 * mouth follows the points themselves: where the edge of your lips and your chin have gone since your face was at rest, with the movement of the head taken out
 * and measured in mouths, yours against hers.
 *
 * `moves.ts` says what a mouth can do: ten things. `liptable.ts` says where the points go on HER for each of them; that was measured, some hundreds of poses
 * of her looked at by the same face finder that looks at you. Here it is run backwards, thirty times a second: which of the ten put her lips where yours are?
 * Least squares, a few steps from the last answer. The named movements only say which way to lean when the points could mean two things.
 */
import { ENDS, LEAST, MOST, WAYS, type Way } from './moves.ts';
import { GAPS, MOUTH, PAIRS, PATTERN, PATTERNS, POINTS, POSES, RULE, SHARES, SHUT, WIDE } from './liptable.ts';

export type Marks = ArrayLike<number>; /* 478 points, x y z, in pixels of the picture */
const K = WAYS.length, N = ENDS.length, P = POINTS.length, OUT = 3 * P, ROWS = OUT + GAPS.length, V = K + 2, at = (w: Way): number => WAYS.indexOf(w);
/** Points of forehead, temples, eye corners and nose: they hardly move but with the head. The foot of the nose counts twice, it is nearest. */ const STILL = [10, 151, 9, 8, 168, 6, 197, 195, 109, 338, 67, 297, 103, 332, 127, 356, 33, 263, 133, 362, 1, 4, 5, 2, 94, 98, 327, 2, 94, 19];
const EYE = [33, 263] as const, JAW = at('jaw'), CLOSE = at('close'), PRESS = at('press'), LOW = at('low'), WIDTH = at('wide'), LEFT = at('smile_L'), RIGHT = at('smile_R');
/** How much each point counts: outer edge of the lips, inner edge, chin (a beard hides it), the skin around. */ const WEIGHT = POINTS.map((_, i) => (i < 20 ? 1 : i < 40 ? 1.5 : i < 53 ? 0.5 : 0.35));
/** Depth is a guess of the face finder. */ const AXIS = [1, 1, 0.25], /** the opening between the lips counts most */ GAP = 3.6;
/** What it costs to leave the hint. On the lips alone a dropped jaw and a lowered lower lip look nearly the same, but one hides the lower teeth and the other shows them: there the hint decides. */
const COST: Readonly<Record<Way, number>> = { jaw: 0.15, side: 0.35, smile_L: 0.2, smile_R: 0.2, wide: 0.07, up: 0.2, low: 0.11, press: 0.12, close: 0.08, tuck: 0.14 }, PRICE = WAYS.map((w) => COST[w]);
/** Faces are nearly even: a difference between left and right costs extra. */ const EVEN = 0.24; /** Staying where she was, against flicker. */ const STAY = 0.05;
/** What is left of a nod looks as if the whole mouth had slid up or down. A slide costs little, so that no muscle has to act it out. */ const SLIDE = [3, 2.2];
/** Which ends belong to a movement: [above 0, below 0]. */ const PAIR = WAYS.map((w) => [ENDS.findIndex((e) => e[0] === w && e[1] >= 0), ENDS.findIndex((e) => e[0] === w && e[1] < 0)] as const);

/** `a` laid over `b` by the still points (turned, moved, scaled), into `o`. */
export function overlay(a: Marks, b: Marks, o: Float64Array): Float64Array {
  const ca = [0, 0, 0], cb = [0, 0, 0]; for (const i of STILL) for (let k = 0; k < 3; k++) { ca[k] += a[3 * i + k] / STILL.length; cb[k] += b[3 * i + k] / STILL.length; }
  const H = new Float64Array(9); let s = 0; for (const i of STILL) for (let k = 0; k < 3; k++) { const q = a[3 * i + k] - ca[k]; s += q * q; for (let m = 0; m < 3; m++) H[3 * m + k] += (b[3 * i + m] - cb[m]) * q; }
  let R = Float64Array.from(H); { const n = Math.hypot(...R) || 1; R = R.map((v) => v / n); } /* the turn nearest to H */
  for (let t = 0; t < 14; t++) { const [m0, m1, m2, m3, m4, m5, m6, m7, m8] = R, c = [m4 * m8 - m5 * m7, m5 * m6 - m3 * m8, m3 * m7 - m4 * m6, m2 * m7 - m1 * m8, m0 * m8 - m2 * m6, m1 * m6 - m0 * m7, m1 * m5 - m2 * m4, m2 * m3 - m0 * m5, m0 * m4 - m1 * m3], det = m0 * c[0] + m1 * c[1] + m2 * c[2]; if (Math.abs(det) < 1e-12) break; const g = Math.cbrt(1 / Math.abs(det)); for (let i = 0; i < 9; i++) R[i] = 0.5 * (g * R[i] + c[i] / (g * det)); }
  let tr = 0; for (let i = 0; i < 9; i++) tr += R[i] * H[i]; const k = tr / s;
  for (let i = 0; i < a.length; i += 3) { const x = a[i] - ca[0], y = a[i + 1] - ca[1], z = a[i + 2] - ca[2]; for (let m = 0; m < 3; m++) o[i + m] = k * (R[3 * m] * x + R[3 * m + 1] * y + R[3 * m + 2] * z) + cb[m]; }
  return o;
}

const numbers = ([scale, text]: readonly [number, string]): Float32Array => { const b = atob(text), o = new Float32Array(b.length / 2); for (let i = 0; i < o.length; i++) { const v = b.charCodeAt(2 * i) | (b.charCodeAt(2 * i + 1) << 8); o[i] = ((v & 0x8000 ? v - 0x10000 : v) / 32767) * scale; } return o; };

export class LipReader {
  private readonly z = new Float64Array(V); /** how far she goes now in each of WAYS */ readonly x = this.z.subarray(0, K); private readonly slide = this.z.subarray(K);
  private readonly W = numbers(RULE); private readonly share = numbers(SHARES); private readonly pattern = numbers(PATTERN); private readonly pose: Float32Array; private readonly goal = new Float64Array(ROWS); private readonly want = new Float64Array(ROWS); private readonly F = new Float64Array(N * ROWS); private readonly J = new Float64Array(V * ROWS); private readonly now = new Float64Array(ROWS); /** your points of this picture, laid over your face at rest: the motion of the head is taken out */ readonly laid = new Float64Array(3 * 478);
  /** Which way to lean, from the named movements. */ readonly hint = new Float64Array(K);
  /** The furthest her jaw may open now: teeth that show while the jaw is shut are clenched, and one millimetre of jaw would part them. */ jaw = MOST[JAW]; /** and the least, when the picture shows how far your teeth are apart (`rows.ts`) */ jawLeast = 0;
  /** How much of a sulk is believed, 0 to 1 (`solve.ts`). */ sulk = 1; /** and how much of lips turned out */ flare = 0;
  /** How far off the best answer is, in millimetres of her face: large when a hand covers the mouth and the finder guesses. */ off = 0;
  constructor() { const b = atob(POSES); this.pose = Float32Array.from(b, (c, i) => (ENDS[i % N][1] === 0 ? c.charCodeAt(0) / 127.5 - 1 : c.charCodeAt(0) / 255)); }
  reset(): void { this.z.fill(0); }
  /** Where her points go for x, into `now`, and how that changes with each movement, into `J`. */
  private her(): void {
    const { W, now, F, J, x, share, pattern, pose } = this, M = PATTERNS, n = pose.length / N, e = ENDS.map(([w, s]) => (s === 0 ? x[at(w)] : Math.max(0, s * x[at(w)]))), f = new Float64Array(M), df = new Float64Array(M * N), away = new Float64Array(N); now.fill(0);
    for (let c = 0; c < N; c++) { const v = e[c], q = c * ROWS; for (let o = 0; o < OUT; o++) { const a = W[c * OUT + o], b = W[(N + c) * OUT + o]; now[o] += v * (a + v * b); F[q + o] = a + 2 * v * b; } }
    PAIRS.forEach(([a, b], j) => { const w = (2 * N + j) * OUT, u = e[a], v = e[b]; for (let o = 0; o < OUT; o++) { const q = W[w + o]; now[o] += u * v * q; F[a * ROWS + o] += v * q; F[b * ROWS + o] += u * q; } });
    for (let i = 0; i < n; i++) { let d = 0; for (let c = 0; c < N; c++) { const q = pose[i * N + c] - e[c]; away[c] = q; d += q * q; } const k = Math.exp(-d / (2 * WIDE * WIDE)); if (k < 2e-3) continue; for (let m = 0; m < M; m++) { const q = k * share[i * M + m]; f[m] += q; const g = q / (WIDE * WIDE); for (let c = 0; c < N; c++) df[m * N + c] += g * away[c]; } }
    for (let m = 0; m < M; m++) for (let o = 0; o < OUT; o++) { const q = pattern[m * OUT + o]; now[o] += f[m] * q; for (let c = 0; c < N; c++) F[c * ROWS + o] += df[m * N + c] * q; }
    /* around 0 a movement with two ends leans on both */ for (let c = 0; c < K; c++) { const [up, down] = PAIR[c], t = down < 0 ? 1 : Math.min(1, Math.max(0, 0.5 + x[c] / 0.12)), q = c * ROWS; for (let o = 0; o < OUT; o++) J[q + o] = t * F[up * ROWS + o] - (down < 0 ? 0 : (1 - t) * F[down * ROWS + o]); }
  }
  /** Lay this picture over your relaxed face; `read` works on that. */ lay(marks: Marks, rest: Marks): Float64Array { return overlay(marks, rest, this.laid); }
  /** `rest`: the same points on your relaxed face; `turn`: degrees your head is turned (+ your left): the far side of the mouth counts less. */
  read(rest: Marks, turn = 0): Float64Array {
    const { goal, want, J, now, x, z, slide, laid } = this, dist = (a: number, b: number): number => Math.hypot(rest[3 * a] - rest[3 * b], rest[3 * a + 1] - rest[3 * b + 1], rest[3 * a + 2] - rest[3 * b + 2]), e = dist(EYE[0], EYE[1]) || 1, mid = (rest[3 * 0] + rest[3 * 17]) / 2;
    /* a wide mouth goes further than a small one for the same word; hers never goes further than yours did */ const size = Math.min(1, Math.max(0.72, MOUTH / (dist(61, 291) / e)));
    const far = Math.min(1, Math.max(0, (Math.abs(turn) - 12) / 26)), sight = POINTS.map((p) => { const s = (rest[3 * p] - mid) / e / 0.28 /* + on the picture's right: your left */; return 1 - 0.85 * far * Math.min(1, Math.max(0, turn > 0 ? s : -s)); }), counts = POINTS.map((_, i) => WEIGHT[i] * sight[i]), opens = GAPS.map(([a, b]) => GAP * Math.min(sight[a], sight[b]));
    for (let i = 0; i < P; i++) for (let k = 0; k < 3; k++) goal[3 * i + k] = size * (laid[3 * POINTS[i] + k] - rest[3 * POINTS[i] + k]) / e;
    const gap = size * (laid[3 * 14 + 1] - laid[3 * 13 + 1]) / e * 88 /* mm on her */, near = (a: number, b: number): number => { const t = Math.min(1, Math.max(0, (gap - a) / (b - a))); return 1 - t * t * (3 - 2 * t); };
    /* over clenched teeth her lips part 13 mm and no more: asked for yours, she would pull a square mouth and lose the smile */ const within = Math.min(1, (13 + 45 * this.jaw) / Math.max(1, gap));
    /* lips that touch are shut on her too, however far apart yours were at rest */ GAPS.forEach(([a, b], j) => { want[OUT + j] = opens[j] * (within * size * (laid[3 * POINTS[b] + 1] - laid[3 * POINTS[a] + 1]) / e - SHUT[j]); });
    const weigh = (o: Float64Array, at0: number): void => { GAPS.forEach(([a, b], j) => { o[at0 + OUT + j] = opens[j] * (o[at0 + 3 * b + 1] - o[at0 + 3 * a + 1]); }); for (let i = 0; i < P; i++) for (let k = 0; k < 3; k++) o[at0 + 3 * i + k] *= counts[i] * AXIS[k]; };
    J.fill(0, K * ROWS); for (let i = 0; i < P; i++) { J[K * ROWS + 3 * i] = counts[i]; J[(K + 1) * ROWS + 3 * i + 1] = counts[i]; for (let k = 0; k < 3; k++) want[3 * i + k] = counts[i] * AXIS[k] * goal[3 * i + k]; }
    const from = Float64Array.from(z), A = new Float64Array(V * V), g = new Float64Array(V), s = new Float64Array(V), look = (): void => { this.her(); weigh(now, 0); for (let i = 0; i < P; i++) for (const k of [0, 1]) now[3 * i + k] += counts[i] * slide[k]; };
    /* what brings lips together does not work against what opens them */ const least = (c: number): number => (c >= K ? -0.25 : c === JAW ? Math.min(this.jaw, this.jawLeast) : c === LOW ? LEAST[c] * near(3, 9) : c === LEFT || c === RIGHT ? LEAST[c] * (1 - 0.75 * Math.max(0, -x[WIDTH])) /* round lips do not sulk */ * this.sulk : c === PRESS ? LEAST[c] * Math.max(0.25, this.flare, Math.min(1, -3 * x[WIDTH])) /* only a narrow mouth turns its lips out: OH, SH */ : LEAST[c]), most = (c: number): number => (c >= K ? 0.25 : c === JAW ? Math.min(MOST[c], this.jaw) : c === CLOSE ? Math.min(1, 0.06 + 2.6 * x[JAW] + 0.3 * Math.max(0, x[LOW])) * near(2, 7) : c === PRESS ? near(1.5, 6) : c === WIDTH ? MOST[c] * (1 - 0.35 * Math.min(1, Math.max(0, x[LEFT] + x[RIGHT]) / 2)) : MOST[c]);
    for (let step = 0; step < 4; step++) {
      look(); for (let c = 0; c < K; c++) weigh(J, c * ROWS);
      for (let a = 0; a < V; a++) { for (let b = a; b < V; b++) { let t = 0; for (let r = 0; r < ROWS; r++) t += J[a * ROWS + r] * J[b * ROWS + r]; A[a * V + b] = A[b * V + a] = t; } let t = 0; for (let r = 0; r < ROWS; r++) t += J[a * ROWS + r] * (want[r] - now[r]); g[a] = t; }
      for (let a = 0; a < V; a++) { const c2 = (a < K ? PRICE[a] : SLIDE[a - K]) ** 2, s2 = (a < K ? STAY : 1) ** 2, t = a === LEFT ? RIGHT : a === RIGHT ? LEFT : -1; A[a * V + a] += c2 + s2 + 4e-4; g[a] += c2 * ((a < K ? this.hint[a] : 0) - z[a]) + s2 * (from[a] - z[a]); if (t >= 0) { A[a * V + a] += EVEN ** 2; A[a * V + t] -= EVEN ** 2; g[a] += EVEN ** 2 * (x[t] - x[a]); } }
      /* the step within its bounds, one after the other until they agree */ s.fill(0);
      for (let n = 0; n < 40; n++) for (let c = 0; c < V; c++) { let q = g[c]; for (let b = 0; b < V; b++) if (b !== c) q -= A[c * V + b] * s[b]; const lo = Math.max(-0.4, least(c) - z[c]), hi = Math.min(0.4, most(c) - z[c]); s[c] = Math.max(Math.min(lo, hi), Math.min(hi, q / A[c * V + c])); }
      for (let c = 0; c < V; c++) z[c] = Math.max(least(c), Math.min(Math.max(least(c), most(c)), z[c] + s[c]));
    }
    look(); let t = 0, w = 0; for (let i = 0; i < 40; i++) for (const k of [0, 1]) { t += (want[3 * i + k] - now[3 * i + k]) ** 2; w += counts[i] ** 2 / 2; } this.off = 88 * Math.sqrt(t / w); return x;
  }
}
