/**
 * WHERE HER ARMS GO. The hand finder tells where a wrist is and which way every finger bone points; her own bones, with their own lengths, are laid along those
 * directions. The elbow stays near the end of her sleeve and gives way only a little. Springs in between, because the finder trembles.
 * Everything is worked out for the left hand; the right one is the same in the mirror (x turned round).
 */
import { add, BONES, cross, dot, ELBOW, JOINTS, type P3, unit, UPPER, UPPER_LONG } from './bones.ts';

/** One hand as the camera saw it, in the space of her body, mm: `wrist`, and the 21 joints around it (only their directions count). */
export interface HandSeen { wrist: P3; joints: ArrayLike<number> }
type M3 = [P3, P3, P3]; /* columns */
const mul = (m: M3, v: P3): P3 => [m[0][0] * v[0] + m[1][0] * v[1] + m[2][0] * v[2], m[0][1] * v[0] + m[1][1] * v[1] + m[2][1] * v[2], m[0][2] * v[0] + m[1][2] * v[1] + m[2][2] * v[2]], times = (a: M3, b: M3): M3 => [mul(a, b[0]), mul(a, b[1]), mul(a, b[2])], turnBack = (m: M3): M3 => [[m[0][0], m[1][0], m[2][0]], [m[0][1], m[1][1], m[2][1]], [m[0][2], m[1][2], m[2][2]]];
/** The shortest turn that takes direction a to b. */ function swing(a: P3, b: P3): M3 { const c = dot(a, b), v = cross(a, b), k = c < -0.999 ? 0 : 1 / (1 + c), [x, y, z] = v; return [[1 - k * (y * y + z * z), z + k * x * y, -y + k * x * z], [-z + k * x * y, 1 - k * (x * x + z * z), x + k * y * z], [y + k * x * z, -x + k * y * z, 1 - k * (x * x + y * y)]]; }
/** x across the palm to the thumb, y along the hand, z out of its back. */ const frame = (along: P3, across: P3): M3 => { const y = unit(along), x = unit(add(across, y, -dot(across, y))); return [x, y, cross(x, y)]; };
const J = JOINTS, away = (a: P3, b: P3): P3 => add(b, a, -1), REST = frame(away(J[0], J[9]), away(J[17], J[5])), LONG = -ELBOW[1];
/** Her elbow at rest and how far it gives way; the lowest and highest the wrist may stand. */ const HOME: P3 = [196, -488, -14], GIVE = 86, /** out of the picture, forearm in her lap */ LAP: P3 = [150, -640, 130], SHOULDER: P3 = [162, -236, -34];
const N = 3 + 63, SPRING = 26, clamp = (x: number, a: number, b: number): number => Math.min(b, Math.max(a, x));

export class Arm {
  /** 0: in her lap, out of the picture; 1: where the camera sees it. */ up = 0; private wanted = 0; private readonly x = new Float64Array(N); private readonly v = new Float64Array(N); private readonly aim = new Float64Array(N); private quiet = 9; hold = false;
  constructor(private readonly side: 0 | 1) { J.forEach((j, i) => { const p: P3 = [-j[0], j[1], -j[2]]; /* palm to you */ for (const k of [0, 1, 2]) this.x[3 + 3 * i + k] = this.aim[3 + 3 * i + k] = p[k]; }); }
  see(h: HandSeen | null): void {
    if (!h) { this.wanted = 0; return; } const m = this.side ? -1 : 1, a = this.aim, q = h.joints, s = 90 / (Math.hypot(q[27] - q[0], q[28] - q[1], q[29] - q[2]) || 1); this.wanted = 1; this.quiet = 0; a[0] = m * h.wrist[0]; a[1] = h.wrist[1]; a[2] = h.wrist[2];
    for (let i = 0; i < 21; i++) for (const k of [0, 1, 2]) a[3 + 3 * i + k] = (k ? 1 : m) * s * (q[3 * i + k] - q[k]); if (this.up < 0.02) { this.x.set(a); this.v.fill(0); }
  }
  /** One step; false while there is nothing to draw. */ step(dt: number): boolean {
    this.quiet += dt; const on = this.wanted && (this.quiet < 0.45 || this.hold) ? 1 : 0; this.up += (on - this.up) * (1 - Math.exp(-dt / (on ? 0.13 : 0.2))); if (this.up < 0.004) { this.up = 0; return false; }
    const n = Math.max(1, Math.ceil(dt * 120)), h = dt / n; for (let k = 0; k < n; k++) for (let i = 0; i < N; i++) { this.v[i] += h * (SPRING * SPRING * (this.aim[i] - this.x[i]) - 2 * SPRING * this.v[i]); this.x[i] += h * this.v[i]; } return true;
  }
  /** Rest place to place now, three rows of four for every bone, from `at` on. Mm; the shader turns the right hand round. */
  bones(o: Float32Array, at: number): void {
    const x = this.x, p = (i: number): P3 => [x[3 + 3 * i], x[4 + 3 * i], x[5 + 3 * i]], e = this.up * this.up * (3 - 2 * this.up); let W: P3 = [x[0], x[1], x[2]];
    /* not through her chest, not into her face */ W[2] = Math.max(W[2], W[1] < -190 ? 100 + 0.22 * Math.max(0, 150 - W[0]) : 104 - 0.5 * Math.max(0, W[0] - 120)); W = add(LAP, add(W, LAP, -1), e);
    /* hands before her chest hang a little lower than yours, so that her elbow stays under the edge of the picture; near her face they are where yours are */ W[1] -= clamp(W[1] - LONG + 482, 0, 62) * clamp((-50 - W[1]) / 50, 0, 1) * e;
    /* the forearm: as long as it is, from an elbow that gives way so far and no further */ const over = clamp((170 - W[0]) / 190, 0, 1) * e, home: P3 = [HOME[0] + 6 * over, HOME[1] + 24 * over, HOME[2] + 128 * over] /* a hand that comes across brings its elbow forward */, to = away(home, W), far = Math.hypot(...to), dir0 = unit(to), short = far - LONG; if (short > GIVE) W = add(home, dir0, LONG + GIVE); const E = add(W, dir0, -LONG), arm = unit(away(E, W));
    /* the hand: bends at the wrist so far and no further */ let along = unit(away(p(0), p(9))); const bend = Math.acos(clamp(dot(along, arm), -1, 1)); if (bend > 1.15) { const s = unit(add(along, arm, -dot(along, arm))); along = add([arm[0] * Math.cos(1.15), arm[1] * Math.cos(1.15), arm[2] * Math.cos(1.15)], s, Math.sin(1.15)); }
    const across = away(p(17), p(5)), H = times(frame(along, across), turnBack(REST)), A = times(frame(arm, H[0]), turnBack(frame([0, 1, 0], [1, 0, 0]))), put = (b: number, R: M3, from: P3, place: P3): void => { const t = add(place, mul(R, from), -1); for (const k of [0, 1, 2]) { const q = at + 12 * b + 4 * k; o[q] = R[0][k]; o[q + 1] = R[1][k]; o[q + 2] = R[2][k]; o[q + 3] = t[k]; } };
    /* the upper arm, from the elbow to her shoulder */ const up = away(E, SHOULDER), long = Math.hypot(...up) / UPPER_LONG, U = frame(up, [0, 0, 1]); { const t = add(E, U[1], -UPPER * long), q = at + 12 * 17; for (const k of [0, 1, 2]) { o[q + 4 * k] = U[0][k]; o[q + 4 * k + 1] = long * U[1][k]; o[q + 4 * k + 2] = U[2][k]; o[q + 4 * k + 3] = t[k]; } }
    put(0, A, [0, 0, 0], W); put(1, H, [0, 0, 0], W);
    for (let f = 0; f < 5; f++) {
      let R = H, place = add(W, mul(H, J[1 + 4 * f])); for (let k = 0; k < 3; k++) {
        const b = 2 + 3 * f + k, [i0, i1] = BONES[b], rest = unit(away(J[i0], J[i1])), seen = unit(away(p(i0), p(i1))), l = mul(turnBack(R), seen) /* as the bone before sees it */, base = rest;
        /* a finger bends at its joints like a hinge: hardly sideways, hardly backwards */ const d: P3 = [l[0] - base[0], l[1], l[2]]; let side = d[0], z = d[2]; if (f) { side = k ? 0.2 * side : clamp(side, -0.38, 0.38); z = Math.min(z, k ? base[2] + 0.12 : 0.42); } const bent = unit([base[0] + side, d[1] < 0.02 && z > -0.5 ? 0.02 : d[1], z]);
        R = times(R, swing(rest, bent)); put(b, R, J[i0], place); place = add(place, mul(R, away(J[i0], J[i1])));
      }
    }
  }
}
