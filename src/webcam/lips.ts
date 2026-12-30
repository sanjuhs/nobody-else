/**
 * READING LIPS. The face finder also gives named movements ("jaw open 0.2"), but in ordinary talk those hardly stir and they know nothing of her mouth. So her
 * mouth follows the points themselves: where the edge of your lips and your chin have gone since your face was at rest, with the movement of the head taken out.
 *
 * `liptable.ts` says where the same points go on HER when each muscle pulls. It was measured: some seven hundred poses of her, looked at by the same face finder that
 * looks at you. Here that is run backwards, thirty times a second: which pulls put her lips where yours are? Least squares, a few steps from the last answer.
 */
import { CONTROLS, GAPS, PAIRS, PATTERN, PATTERNS, POINTS, POSES, RULE, SHARES, SHUT, WIDE } from './liptable.ts';

export type Marks = ArrayLike<number>; /* 478 points, x y z, in pixels of the picture */
const K = CONTROLS.length, P = POINTS.length, OUT = 3 * P, ROWS = OUT + GAPS.length, at = (name: string): number => CONTROLS.indexOf(name);
/** Points of forehead, temples, eye corners and nose: they hardly move but with the head. The foot of the nose counts twice, it is nearest. */ const STILL = [10, 151, 9, 8, 168, 6, 197, 195, 109, 338, 67, 297, 103, 332, 127, 356, 33, 263, 133, 362, 1, 4, 5, 2, 94, 98, 327, 2, 94, 19];
const EYE = [33, 263] as const, JAW = at('jaw'), SIDE = at('side'), CLOSE = at('dudak_kapa'), TUCK = at('dudak_ice'), PRESS = at('dudak_bastir'), CHIN = at('cene_ucu');
/** How much each point counts: outer edge of the lips, inner edge, chin, the skin around. */ const WEIGHT = POINTS.map((_, i) => (i < 20 ? 1 : i < 40 ? 1.6 : i < 53 ? 1 : 0.35));
/** Depth is a guess of the face finder. */ const AXIS = [1, 1, 0.25], GAP = 4.5;
/** What a pull costs, so that of two ways to the same shape she takes the easy one. */
const COST = CONTROLS.map((c) => (c === 'jaw' ? 0.16 : c === 'side' ? 0.3 : /agiz_ic|bastir|dudak_ice|gamze|cene_ucu|kose/.test(c) ? 0.08 : 0.045));
/** Faces are nearly even: a difference between left and right costs extra. */ const EVEN = 0.28; /** Staying where she was, against flicker. */ const STAY = 0.05;
/** What is left of a nod looks as if the whole mouth had slid up or down. A slide costs little, so that no muscle has to act it out. */ const SLIDE = [3, 2.4];
/** Her upper lip goes up this far, in eye distances, and shows her teeth; beyond, it would show gum. The opening stays as wide as yours: her lower lip makes up for it. */ const LIFT = 0.04;
/** Her chin at the widest. */ const DROP = 0.185;
const TWIN = CONTROLS.map((c) => (/_L$/.test(c) ? at(c.replace(/_L$/, '_R')) : /_R$/.test(c) ? at(c.replace(/_R$/, '_L')) : -1));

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
const TOP = new Set([409, 270, 269, 267, 0, 37, 39, 40, 185, 415, 310, 311, 312, 13, 82, 81, 80, 191]), V = K + 2;

/** One muscle that alone would bare her gums. */ const RAISE = new Set([at('dudak_kaldiran_L'), at('dudak_kaldiran_R')]);
/** Pulls that come with a hint. */ const LOW = new Set([at('altdudak_indiren_L'), at('altdudak_indiren_R')]);

export class LipReader {
  private readonly z = new Float64Array(V); /** what each control pulls now, order of CONTROLS */ readonly x = this.z.subarray(0, K); private readonly slide = this.z.subarray(K);
  private readonly W = numbers(RULE); private readonly share = numbers(SHARES); private readonly pattern = numbers(PATTERN); private readonly pose: Float32Array; private readonly goal = new Float64Array(ROWS); private readonly want = new Float64Array(ROWS); private readonly J = new Float64Array(V * ROWS); private readonly now = new Float64Array(ROWS); private readonly laid = new Float64Array(3 * 478);
  constructor() { const b = atob(POSES); this.pose = Float32Array.from(b, (c, i) => (i % K === SIDE ? c.charCodeAt(0) / 127.5 - 1 : c.charCodeAt(0) / 255)); }
  /** Where the points go for the pulls x, into `now`, and how that changes with each pull, into `J`. */
  private her(): void {
    const { W, now, J, x, share, pattern, pose } = this, n = pose.length / K, M = PATTERNS, f = new Float64Array(M), df = new Float64Array(M * K), away = new Float64Array(K); now.fill(0);
    for (let c = 0; c < K; c++) { const v = x[c], q = c * ROWS; for (let o = 0; o < OUT; o++) { const a = W[c * OUT + o], b = W[(K + c) * OUT + o]; now[o] += v * (a + v * b); J[q + o] = a + 2 * v * b; } }
    PAIRS.forEach(([a, b], j) => { const w = (2 * K + j) * OUT, u = x[a], v = x[b]; for (let o = 0; o < OUT; o++) { const q = W[w + o]; now[o] += u * v * q; J[a * ROWS + o] += v * q; J[b * ROWS + o] += u * q; } });
    for (let i = 0; i < n; i++) { let d = 0; for (let c = 0; c < K; c++) { const q = pose[i * K + c] - x[c]; away[c] = q; d += q * q; } const k = Math.exp(-d / (2 * WIDE * WIDE)); if (k < 2e-3) continue; for (let m = 0; m < M; m++) { const q = k * share[i * M + m]; f[m] += q; const e = q / (WIDE * WIDE); for (let c = 0; c < K; c++) df[m * K + c] += e * away[c]; } }
    for (let m = 0; m < M; m++) for (let o = 0; o < OUT; o++) { const q = pattern[m * OUT + o]; now[o] += f[m] * q; for (let c = 0; c < K; c++) J[c * ROWS + o] += df[m * K + c] * q; }
  }
  reset(): void { this.z.fill(0); }
  /** Pulls to expect, from the named movements: the points alone cannot always tell a dropped jaw from a lowered lip. */ readonly hint = new Float64Array(K);

  /** `rest`: the same points on your relaxed face; `turn`: degrees your head is turned (+ your left): the far side of the mouth counts less. */
  read(marks: Marks, rest: Marks, turn = 0): Float64Array {
    const { goal, want, J, now, x, z, slide, laid } = this, e = Math.hypot(rest[3 * EYE[0]] - rest[3 * EYE[1]], rest[3 * EYE[0] + 1] - rest[3 * EYE[1] + 1], rest[3 * EYE[0] + 2] - rest[3 * EYE[1] + 2]) || 1, mid = (rest[3 * 0] + rest[3 * 17]) / 2; overlay(marks, rest, laid);
    const far = Math.min(1, Math.max(0, (Math.abs(turn) - 12) / 26)), sight = POINTS.map((p) => { const s = (rest[3 * p] - mid) / e / 0.28 /* + on the picture's right: your left */; return 1 - 0.85 * far * Math.min(1, Math.max(0, turn > 0 ? s : -s)); }), counts = POINTS.map((_, i) => WEIGHT[i] * sight[i]), opens = GAPS.map(([a, b]) => GAP * Math.min(sight[a], sight[b]));
    let gap = 0; /** 1 while your lips are this near, mm on her scale, 0 beyond: what brings lips together does not work against what opens them */ const near = (a: number, b: number): number => { const t = Math.min(1, Math.max(0, (gap * 88 - a) / (b - a))); return 1 - t * t * (3 - 2 * t); };
    for (let i = 0; i < P; i++) for (let k = 0; k < 3; k++) goal[3 * i + k] = (laid[3 * POINTS[i] + k] - rest[3 * POINTS[i] + k]) / e;
    /* How far the jaw is down shows at the chin; but a chin that comes down without the mouth opening is mostly a nod. */ { gap = (laid[3 * 14 + 1] - laid[3 * 13 + 1]) / e; const chin = (laid[3 * 152 + 1] - rest[3 * 152 + 1]) / e; this.hint[JAW] = Math.max(0, Math.min(1, chin / DROP, (gap + 0.06) / 0.25)); }
    /* lips that touch are shut on her too, however far apart yours were at rest */ GAPS.forEach(([a, b], j) => { want[OUT + j] = opens[j] * ((laid[3 * POINTS[b] + 1] - laid[3 * POINTS[a] + 1]) / e - SHUT[j]); });
    const weigh = (o: Float64Array, at0: number): void => { GAPS.forEach(([a, b], j) => { o[at0 + OUT + j] = opens[j] * (o[at0 + 3 * b + 1] - o[at0 + 3 * a + 1]); }); for (let i = 0; i < P; i++) for (let k = 0; k < 3; k++) o[at0 + 3 * i + k] *= counts[i] * AXIS[k]; };
    J.fill(0, K * ROWS); for (let i = 0; i < P; i++) { J[K * ROWS + 3 * i] = counts[i]; J[(K + 1) * ROWS + 3 * i + 1] = counts[i]; } /* the two slides */
    const from = Float64Array.from(z), A = new Float64Array(V * V), g = new Float64Array(V), s = new Float64Array(V);
    for (let step = 0; step < 3; step++) {
      for (let i = 0; i < P; i++) for (let k = 0; k < 3; k++) { let d = goal[3 * i + k]; if (k === 1 && TOP.has(POINTS[i])) { const up = Math.min(0, slide[1]) - d; if (up > LIFT) d += 0.65 * (up - LIFT); } want[3 * i + k] = counts[i] * AXIS[k] * d; }
      this.her(); weigh(now, 0);
      for (let i = 0; i < P; i++) for (const k of [0, 1]) now[3 * i + k] += counts[i] * slide[k];
      for (let c = 0; c < K; c++) weigh(J, c * ROWS);
      for (let a = 0; a < V; a++) { for (let b = a; b < V; b++) { let t = 0; for (let r = 0; r < ROWS; r++) t += J[a * ROWS + r] * J[b * ROWS + r]; A[a * V + b] = A[b * V + a] = t; } let t = 0; for (let r = 0; r < ROWS; r++) t += J[a * ROWS + r] * (want[r] - now[r]); g[a] = t; }
      for (let a = 0; a < V; a++) { const h = a < K ? this.hint[a] : 0, c2 = (a < K ? (LOW.has(a) ? 0.2 : COST[a]) : SLIDE[a - K]) ** 2, s2 = (a < K ? STAY : 1) ** 2, t = a < K ? TWIN[a] : -1; A[a * V + a] += c2 + s2 + 4e-4; g[a] += c2 * (h - z[a]) + s2 * (from[a] - z[a]); if (t >= 0) { A[a * V + a] += EVEN ** 2; A[a * V + t] -= EVEN ** 2; g[a] += EVEN ** 2 * (x[t] - x[a]); } }
      /* the step within its bounds: every pull from 0 to 1, one after the other until they agree */
      const least = (c: number): number => (c === SIDE ? -1 : c < K ? 0 : -0.25), most = (c: number): number => (c === CLOSE ? this.room() * near(2, 8) : c === TUCK || c === PRESS ? near(3, 11) : c === CHIN ? 0.15 + 0.85 * near(3, 11) : RAISE.has(c) ? 0.55 : c < K ? 1 : 0.25); s.fill(0);
      for (let n = 0; n < 40; n++) for (let c = 0; c < V; c++) { let q = g[c]; for (let b = 0; b < V; b++) if (b !== c) q -= A[c * V + b] * s[b]; const lo = Math.max(-0.4, least(c) - z[c]), hi = Math.min(0.4, most(c) - z[c]); s[c] = Math.max(Math.min(lo, hi), Math.min(hi, q / A[c * V + c])); }
      for (let c = 0; c < V; c++) z[c] = Math.max(least(c), Math.min(c < K ? 1 : 0.25, z[c] + s[c]));
    }
    x[CLOSE] = Math.min(x[CLOSE], this.room() * near(2, 8)); return x;
  }
  /** Lips can only be brought together where something holds them apart; more would push one through the other. */
  private room(): number { const v = (n: string): number => this.x[at(n)]; return Math.min(1, 0.1 + 1.85 * this.x[JAW] + 0.5 * v('agiz_dis') + 0.35 * v('dudak_huni') + 0.3 * (v('altdudak_indiren_L') + v('altdudak_indiren_R')) + 0.2 * (v('dudak_kaldiran_L') + v('dudak_kaldiran_R'))); }
}
