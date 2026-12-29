/**
 * THE HAIR MOVES. The tail is 197 curves of forty points, and only those are simulated; 12,500 strands follow them on the graphics card.
 * Every point hangs from its place in the groom like a pendulum as long as the hair above it: near the tie it is quick and stiff, at the
 * tips it takes about a second to swing back. After each step the curve is pulled back to its own length, because hair does not stretch.
 * Costs about half a millisecond per frame on the processor.
 */
import { POINTS } from './groom.ts';

type Rows = readonly (readonly number[])[];
export interface Jet { /** nozzle, metres in the head's space */ at: ArrayLike<number>; dir: ArrayLike<number>; /** air speed at a point, m/s */ speed(p: [number, number, number]): number }
const STEP = 1 / 120, MIDDLE = [0, 0.042, -0.012];

export class Sway {
  /** number of the first free guide; the crown lies before it and stays put */ readonly first: number;
  /** what the shader reads: the free guides in the head's space, metres */ readonly now: Float32Array<ArrayBuffer>;
  private readonly rest: Float32Array; private readonly len: Float32Array; private readonly rate: Float32Array; private readonly near: Float32Array; private readonly x: Float32Array; private readonly v: Float32Array; private readonly goal: Float32Array; private readonly before: Float32Array; private readonly air: Float32Array; /* world, metres */ private fresh = true; private late = 0; private clock = 0;

  constructor(guides: Uint32Array, free: Uint8Array) {
    const all = new Float32Array(guides.buffer, guides.byteOffset, guides.length); this.first = Math.max(0, free.indexOf(1)); this.rest = all.slice(this.first * POINTS * 3); this.now = new Float32Array(this.rest);
    const n = this.rest.length / 3; this.len = new Float32Array(n); this.rate = new Float32Array(n); this.near = new Float32Array(n); this.x = new Float32Array(3 * n); this.v = new Float32Array(3 * n); this.goal = new Float32Array(3 * n); this.before = new Float32Array(3 * n); this.air = new Float32Array(3 * n);
    for (let i = 0, s = 0; i < n; i++) { const o = 3 * i, r = this.rest; if (i % POINTS === 0) s = 0; else { this.len[i] = Math.hypot(r[o] - r[o - 3], r[o + 1] - r[o - 2], r[o + 2] - r[o - 1]); s += this.len[i]; }
      this.rate[i] = Math.min(48, 1.7 * Math.sqrt(9.81 / Math.max(s, 0.012))); this.near[i] = Math.hypot(r[o] - MIDDLE[0], r[o + 1] - MIDDLE[1], r[o + 2] - MIDDLE[2]); }
  }

  /** From the next step on the hair hangs at rest again, wherever the head is. */ settle(): void { this.fresh = true; }

  /** `M`, `T`: where the head is, x → M x + T. Returns whether anything moved enough to be drawn again. */
  step(dt: number, M: Rows, T: ArrayLike<number>, jet: Jet | null): boolean {
    const { rest, len, rate, near, x, v, goal, before, now, air } = this, n = len.length, [[a0, a1, a2], [b0, b1, b2], [c0, c1, c2]] = M, tx = T[0], ty = T[1], tz = T[2];
    before.set(goal);
    for (let o = 0; o < 3 * n; o += 3) { const p = rest[o], q = rest[o + 1], r = rest[o + 2]; goal[o] = a0 * p + a1 * q + a2 * r + tx; goal[o + 1] = b0 * p + b1 * q + b2 * r + ty; goal[o + 2] = c0 * p + c1 * q + c2 * r + tz; }
    if (this.fresh || dt > 0.25) { this.fresh = false; x.set(goal); v.fill(0); before.set(goal); }
    this.late = Math.min(this.late + dt, 31 * STEP); /* a slow frame takes more steps, never faster ones */ const steps = Math.floor(this.late / STEP); this.late -= steps * STEP; const pull = dt > 0 ? 0.55 / dt : 0, P: [number, number, number] = [0, 0, 0]; let w0 = 0, w1 = 0, w2 = 0;
    for (let k = 1; k <= steps; k++) {
      this.clock += STEP; const f = k / steps, t = this.clock;
      for (let i = 0; i < n; i++) {
        const o = 3 * i, j = i % POINTS, g0 = goal[o] - before[o], g1 = goal[o + 1] - before[o + 1], g2 = goal[o + 2] - before[o + 2], h0 = before[o] + f * g0, h1 = before[o + 1] + f * g1, h2 = before[o + 2] + f * g2;
        if (j < 2) { x[o] = h0; x[o + 1] = h1; x[o + 2] = h2; v[o] = v[o + 1] = v[o + 2] = 0; continue; }
        const w = rate[i], a = w * w, b = 0.6 * w, x0 = x[o], x1 = x[o + 1], x2 = x[o + 2];         if (jet && k === 1 && (j & 3) === 2) { // air: a steady push along the jet and gusts across it; one sample serves four points for the whole frame
          w0 = w1 = w2 = 0;
          const q0 = x0 - tx, q1 = x1 - ty, q2 = x2 - tz; P[0] = a0 * q0 + b0 * q1 + c0 * q2; P[1] = a1 * q0 + b1 * q1 + c1 * q2; P[2] = a2 * q0 + b2 * q1 + c2 * q2; const u = Math.min(14, jet.speed(P));
          if (u > 0.1) { const d0 = jet.dir[0], d1 = jet.dir[1], d2 = jet.dir[2], g = (i - j) / POINTS, s = j / POINTS, c = 0.34 * u * s, p1 = 23 * t - 7 * s + 1.4 * g, p2 = 37 * t - 11 * s + 2.3 * g, n1 = Math.sin(p1) + 0.6 * Math.sin(1.7 * p1 + 1), n2 = Math.sin(p2) + 0.5 * Math.sin(0.6 * p2 + 2), along = 1 + 0.5 * n1, e0 = d0 * along + 0.45 * n2 * d2, e1 = d1 * along + 0.55 * n1, e2 = d2 * along - 0.45 * n2 * d0;
            w0 = c * (a0 * e0 + a1 * e1 + a2 * e2); w1 = c * (b0 * e0 + b1 * e1 + b2 * e2); w2 = c * (c0 * e0 + c1 * e1 + c2 * e2); }
          for (let m = 0; m < 4 && j + m < POINTS; m++) { air[o + 3 * m] = w0; air[o + 3 * m + 1] = w1; air[o + 3 * m + 2] = w2; }
        }
        const v0 = v[o] + STEP * (a * (h0 - x0) - b * (v[o] - pull * g0) + air[o]), v1 = v[o + 1] + STEP * (a * (h1 - x1) - b * (v[o + 1] - pull * g1) + air[o + 1]), v2 = v[o + 2] + STEP * (a * (h2 - x2) - b * (v[o + 2] - pull * g2) + air[o + 2]);
        const m0 = x[o - 3], m1 = x[o - 2], m2 = x[o - 1], l = len[i], r0 = (h0 - before[o - 3] - f * (goal[o - 3] - before[o - 3])) / l, r1 = (h1 - before[o - 2] - f * (goal[o - 2] - before[o - 2])) / l, r2 = (h2 - before[o - 1] - f * (goal[o - 1] - before[o - 1])) / l; let d0 = x0 + STEP * v0 - m0, d1 = x1 + STEP * v1 - m1, d2 = x2 + STEP * v2 - m2; { const d = Math.sqrt(d0 * d0 + d1 * d1 + d2 * d2 + 1e-12), away = 0.72 - (d0 * r0 + d1 * r1 + d2 * r2) / d; if (away > 0) { const e = 0.9 * away * d; d0 += e * r0; d1 += e * r1; d2 += e * r2; } } /* hair swings but does not fold: no piece turns more than some 45 degrees from the way it was combed */
        const c = l / Math.sqrt(d0 * d0 + d1 * d1 + d2 * d2 + 1e-12), y0 = m0 + d0 * c, y1 = m1 + d1 * c, y2 = m2 + d2 * c;
        v[o] = (y0 - x0) / STEP; v[o + 1] = (y1 - x1) / STEP; v[o + 2] = (y2 - x2) / STEP; x[o] = y0; x[o + 1] = y1; x[o + 2] = y2;
      }
    }
    if (!jet) air.fill(0);
    let moved = 0;
    for (let i = 0; i < n; i++) {
      const o = 3 * i, q0 = x[o] - tx, q1 = x[o + 1] - ty, q2 = x[o + 2] - tz; let p0 = a0 * q0 + b0 * q1 + c0 * q2, p1 = a1 * q0 + b1 * q1 + c1 * q2, p2 = a2 * q0 + b2 * q1 + c2 * q2;
      if (near[i] < 0.16) { // close to the head it may swing out, not in
        const d0 = p0 - MIDDLE[0], d1 = p1 - MIDDLE[1], d2 = p2 - MIDDLE[2], l = Math.sqrt(d0 * d0 + d1 * d1 + d2 * d2), least = near[i] - 0.0012; if (l < least) { const c = least / l; p0 = MIDDLE[0] + d0 * c; p1 = MIDDLE[1] + d1 * c; p2 = MIDDLE[2] + d2 * c; }
      }
      moved = Math.max(moved, Math.abs(p0 - now[o]), Math.abs(p1 - now[o + 1]), Math.abs(p2 - now[o + 2])); now[o] = p0; now[o + 1] = p1; now[o + 2] = p2;
    }
    return moved > 2e-5;
  }
}
