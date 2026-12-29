/**
 * THE SOFT EDGE OF HER HAIR. Hair that is too short to reach the tie: in front of the ears it falls down the cheek, at the nape it fades
 * down the neck, and along the forehead a little of it slips out of the combing. Without it her hair ends like the rim of a wig.
 *
 * Short guides are laid on the skin itself (nearest skin points and their normals), and every fine hair follows a mix of the three nearest.
 * Where it grows and which way it falls was read off her side pictures. Millimetres, axes as in groom.ts.
 */
import { BOLGELER, type Kafa } from '../../sozlesme/kafa.ts';
import type { Guide, P3, Strand } from './groom.ts';

export interface Edge { /** height of the hairline at a point; mm inside it, negative on the skin */ inside: (p: P3) => number; /** the way the combed hair leaves the skin here */ combed: (p: P3) => P3; curve: (knots: P3[]) => P3[]; kind: number; darkAt: (p: P3) => number }
/** How many fine hairs, both sides together. */ export const FUZZ = { side: 4000, nape: 5200, brow: 1000 };

const sm = (a: number, b: number, x: number): number => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const len = (a: P3): number => Math.hypot(a[0], a[1], a[2]);

type Place = keyof typeof FUZZ;
/** Share of hair at a point of the skin, 0 to 1. */
const GROWS: Record<Place, (p: P3, f: number) => number> = {
  // in front of the ear: thick under the sweep, a few wisps down to the middle of the ear
  side: (p) => sm(-6, 2, p[2]) * sm(3, 0, p[2] - 0.40 * (p[1] + 1) - 26) * (0.05 + 0.95 * sm(5, 24, p[1]) ** 1.4) * sm(-10, 2, p[1]) * sm(46, 38, p[1]) * sm(56, 62, Math.abs(p[0])),
  // the nape: thins out over three centimetres
  nape: (p, f) => sm(-24, -32, p[2]) * sm(-34 + 14 * sm(34, 12, Math.abs(p[0])), 2, f) ** 1.7 * sm(16, 6, f),
  brow: (p, f) => sm(8, 26, p[2]) * sm(-7, -1, f) * sm(6, 1, f) * sm(2, 9, Math.abs(p[0])),
};
const LENGTH: Record<Place, number> = { side: 27, nape: 26, brow: 17 };

export function fuzz(kafa: Pick<Kafa, 'konum' | 'ucgen' | 'bolge'>, r: () => number, first: number, e: Edge): { guides: Guide[]; strands: Strand[] } {
  const P = kafa.konum, U = kafa.ucgen, ear = BOLGELER.indexOf('kulak'), body = BOLGELER.indexOf('govde'), at = (v: number): P3 => [1e3 * P[3 * v], 1e3 * P[3 * v + 1], 1e3 * P[3 * v + 2]], bell = (): number => r() + r() + r() - 1.5;
  const guides: Guide[] = [], strands: Strand[] = [], N = new Float32Array(P.length), use = new Set<number>(), tris: number[] = [];
  for (let i = 0; i < U.length; i += 3) {
    if (kafa.bolge[U[i]] === ear || kafa.bolge[U[i]] === body) continue; const a = at(U[i]); if (a[1] < -100 || a[1] > 96 || (a[1] < -20 && a[2] > -14)) continue; const b = at(U[i + 1]), c = at(U[i + 2]);
    const n: P3 = [(b[1] - a[1]) * (c[2] - a[2]) - (b[2] - a[2]) * (c[1] - a[1]), (b[2] - a[2]) * (c[0] - a[0]) - (b[0] - a[0]) * (c[2] - a[2]), (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])];
    tris.push(i / 3); for (let k = 0; k < 3; k++) { use.add(U[i + k]); for (let j = 0; j < 3; j++) N[3 * U[i + k] + j] += n[j]; }
  }
  const verts = [...use];
  /** Drops a point onto the skin and returns it with the normal there. */
  const land = (p: P3): { p: P3; n: P3 } | null => {
    let best = -1, d0 = 1e9; for (const v of verts) { const dx = 1e3 * P[3 * v] - p[0], dy = 1e3 * P[3 * v + 1] - p[1], dz = 1e3 * P[3 * v + 2] - p[2], d = dx * dx + dy * dy + dz * dz; if (d < d0) { d0 = d; best = v; } }
    if (d0 > 60) return null; const n: P3 = [N[3 * best], N[3 * best + 1], N[3 * best + 2]], l = len(n) || 1, m: P3 = [n[0] / l, n[1] / l, n[2] / l], q = at(best), h = (p[0] - q[0]) * m[0] + (p[1] - q[1]) * m[1] + (p[2] - q[2]) * m[2]; return { p: [p[0] - h * m[0], p[1] - h * m[1], p[2] - h * m[2]], n: m };
  };
  /** Which way a hair falls: `t` 0 at the root, 1 at the tip. Always a little unruly. */
  const falls = (place: Place, p: P3, t: number, turn: number, start: P3): P3 => {
    const s = Math.sign(p[0]) || 1;
    if (place === 'side') return [0, -1 + 0.55 * t, 0.10 - 1.75 * t + 0.45 * turn]; /* down, and in a curve back to the ear */
    if (place === 'nape') return [s * (0.10 + 0.25 * turn), -1, (1.25 - 1.7 * t) * sm(8, 34, Math.abs(p[0])) + 0.6 * turn];
    return [start[0] + 0.25 * s * t, start[1] - (0.55 + 0.35 * turn) * (0.5 + t), start[2]];
  };
  const sums = new Map<Place, { t: number[]; s: number[] }>();
  for (const place of Object.keys(FUZZ) as Place[]) { const t: number[] = [], s: number[] = []; let sum = 0; for (const i of tris) { const a = at(U[3 * i]), b = at(U[3 * i + 1]), c = at(U[3 * i + 2]), w = GROWS[place](a, e.inside(a)); if (w < 0.004) continue; const u: P3 = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v: P3 = [c[0] - a[0], c[1] - a[1], c[2] - a[2]]; sum += w * Math.hypot(u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]); t.push(i); s.push(sum); } sums.set(place, { t, s }); }
  const pick = (place: Place): { i: number; b: [number, number]; p: P3 } => { const { t, s } = sums.get(place)!, x = r() * s[s.length - 1]; let lo = 0, hi = s.length - 1; while (lo < hi) { const m = (lo + hi) >> 1; if (s[m] < x) lo = m + 1; else hi = m; } let u = r(), v = r(); if (u + v > 1) { u = 1 - u; v = 1 - v; } const i = t[lo], a = at(U[3 * i]), b = at(U[3 * i + 1]), c = at(U[3 * i + 2]); return { i, b: [u, v], p: [0, 1, 2].map((k) => (1 - u - v) * a[k] + u * b[k] + v * c[k]) as P3 }; };

  for (const place of Object.keys(FUZZ) as Place[]) {
    if (!sums.get(place)!.t.length) continue; const from = guides.length, step = LENGTH[place] / 12, apart = place === 'brow' ? 5 : 5.5;
    for (let k = 0; k < 900 && guides.length - from < 130; k++) {
      const q = pick(place); if (guides.slice(from).some((g) => len([g.root[0] - q.p[0], g.root[1] - q.p[1], g.root[2] - q.p[2]]) < apart)) continue;
      const turn = 0.8 * bell(), high = 0.7 + 0.6 * r(), start = e.combed(q.p), line: P3[] = []; let p = q.p; for (let j = 0; j <= 12; j++) { const l = land(p); if (!l) break; const lift = 0.15 + (place === 'side' ? 1.2 : 2.4) * sm(0, 1, j / 12) * high; line.push([l.p[0] + lift * l.n[0], l.p[1] + lift * l.n[1], l.p[2] + lift * l.n[2]]); let d = falls(place, l.p, j / 12, turn, start); const h = d[0] * l.n[0] + d[1] * l.n[1] + d[2] * l.n[2]; d = [d[0] - h * l.n[0], d[1] - h * l.n[1], d[2] - h * l.n[2]]; const m = step / (len(d) || 1); p = [l.p[0] + m * d[0], l.p[1] + m * d[1], l.p[2] + m * d[2]]; }
      if (line.length < 7) continue; for (let pass = 0; pass < 6; pass++) for (let j = 1; j < line.length - 1; j++) line[j] = [0, 1, 2].map((n) => 0.25 * line[j - 1][n] + 0.5 * line[j][n] + 0.25 * line[j + 1][n]) as P3; /* the skin is made of facets, hair is not */ guides.push({ kind: e.kind, root: line[0], p: e.curve(line), free: 0 });
    }
    const mine = guides.slice(from); if (mine.length < 3) continue;
    for (let k = 0; k < FUZZ[place]; k++) {
      const q = pick(place), near = mine.map((g, i) => ({ i, d: g.root[0] * q.p[0] < 0 ? 1e6 : (g.root[0] - q.p[0]) ** 2 + (g.root[1] - q.p[1]) ** 2 + (g.root[2] - q.p[2]) ** 2 })).sort((a, b) => a.d - b.d).slice(0, 3); if (near[0].d > 150) continue;
      const w = near.map((x) => 1 / (Math.sqrt(x.d) + 1.5) ** 2), all = w[0] + w[1] + w[2], W = w.map((x) => x / all) as [number, number, number], off = [0, 1, 2].map((j) => q.p[j] - near.reduce((t, x, n) => t + W[n] * mine[x.i].p[0][j], 0)) as P3;
      strands.push({ kind: e.kind, g: near.map((x) => first + from + x.i) as [number, number, number], w: W, off, from: 0, to: 0.28 + 0.72 * r() * (0.5 + 0.5 * r()), thick: (place === 'side' ? 40 : 24) + (place === 'side' ? 34 : 24) * r(), frizz: 0.2 + 0.8 * r() * r(), deep: 0, tri: q.i, bary: q.b, points: 8, dark: 0.7 * e.darkAt(q.p), tone: 0.5 + 0.3 * bell() });
    }
  }
  return { guides, strands };
}
