/**
 * HER HAIR, before anything is drawn.
 *
 * Nobody combs thousands of strands one by one. A few hundred GUIDES are laid out here as plain curves, and every strand on the
 * graphics card follows a mix of three of them, with its own small offset, wave and frizz (long.wgsl).
 *
 *   crown  from the hairline over the skull to the hair tie, following the head like a comb would
 *   tail   out of the tie, up, over and down: most of it over her left shoulder, a thinner part behind her right one
 *   lock   the loose pieces that frame her face, and wisps at the nape
 *   baby   short fine hair along the hairline
 *
 * Millimetres. +x her left, +y up, +z towards you, origin midway between the ear holes.
 */
import { BOLGELER, type Kafa } from '../../sozlesme/kafa.ts';

export type P3 = [number, number, number];
/** Points on one guide. long.wgsl reads the same number. */ export const POINTS = 40;
export const KIND = { crown: 0, tail: 1, lock: 2, baby: 3 } as const; /** guides only: the lower one of each crown pair */ const UNDER = 9;
export interface Guide { kind: number; p: P3[]; /** where it leaves the head: crown and baby strands look for the nearest ones */ root: P3; /** 0: glued to the skull, 1: free to swing */ free: number }
/** Everything one strand needs. `off` is where it sits inside its bundle, mm. */
export interface Strand { kind: number; g: [number, number, number]; w: [number, number, number]; off: P3; from: number; to: number; /** thickness, micrometres across */ thick: number; /** how far it strays, mm */ frizz: number; /** 0 on the surface of the bundle, 1 buried in it */ deep: number; tri: number; bary: [number, number]; points: number; tone: number }

/** The hair tie, on the crown a little behind the top. */ export const TIE: P3 = [3, 141, -38];
/** The point the skull is measured from. */ const MID: P3 = [0, 42, -12];

export const HAIR = {
  count: { crown: 43000, tail: 8600, lock: 1250, baby: 3400 },
  /** strand width, micrometres (real hair is 60 to 100): thin enough to look soft, thick enough to fill */ thick: 92,
  /** wave of the loose hair: length of one wave, how far it swings, mm */ wave: [122, 12.5] as [number, number],
};

const add = (a: P3, b: P3, k = 1): P3 => [a[0] + k * b[0], a[1] + k * b[1], a[2] + k * b[2]];
const dot = (a: P3, b: P3): number => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const unit = (a: P3): P3 => { const l = Math.hypot(...a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
const cross = (a: P3, b: P3): P3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const mix = (a: P3, b: P3, t: number): P3 => [a[0] + t * (b[0] - a[0]), a[1] + t * (b[1] - a[1]), a[2] + t * (b[2] - a[2])];
const clamp = (x: number, a = 0, b = 1): number => Math.min(b, Math.max(a, x));
const smooth = (a: number, b: number, x: number): number => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
/** Small repeatable random numbers: the same person every time. */
const dice = (seed: number): (() => number) => { let t = seed | 0; return () => { t = (t + 0x6d2b79f5) | 0; let r = Math.imul(t ^ (t >>> 15), 1 | t); r = (r + Math.imul(r ^ (r >>> 7), 61 | r)) ^ r; return ((r ^ (r >>> 14)) >>> 0) / 4294967296; }; };

/** Smooth curve through points, resampled to `n` points at equal distances. */
export function curve(knots: P3[], n = POINTS): P3[] {
  const k = [add(knots[0], add(knots[0], knots[1], -1)), ...knots, add(knots[knots.length - 1], add(knots[knots.length - 1], knots[knots.length - 2], -1))], fine: P3[] = [];
  for (let i = 1; i < k.length - 2; i++) for (let s = 0; s < 24; s++) { const t = s / 24, [a, b, c, d] = [k[i - 1], k[i], k[i + 1], k[i + 2]]; fine.push([0, 1, 2].map((e) => 0.5 * (2 * b[e] + (c[e] - a[e]) * t + (2 * a[e] - 5 * b[e] + 4 * c[e] - d[e]) * t * t + (3 * b[e] - a[e] - 3 * c[e] + d[e]) * t * t * t)) as P3); }
  fine.push(knots[knots.length - 1]); const len = [0]; for (let i = 1; i < fine.length; i++) len.push(len[i - 1] + Math.hypot(...add(fine[i], fine[i - 1], -1)));
  const out: P3[] = []; for (let j = 0, i = 0; j < n; j++) { const s = (len[len.length - 1] * j) / (n - 1); while (i < len.length - 2 && len[i + 1] < s) i++; out.push(mix(fine[i], fine[i + 1], clamp((s - len[i]) / Math.max(len[i + 1] - len[i], 1e-6)))); }
  return out;
}

/** The skull as distance from `MID` in every direction, read from the head itself. Ears, inner mouth and body are left out. */
export function skull(kafa: Pick<Kafa, 'konum' | 'bolge'>): (dir: P3) => number {
  const W = 120, H = 60, r = new Float32Array(W * H), skip = new Set(['kulak', 'govde', 'agizici', 'burunici', 'kapakici'].map((a) => BOLGELER.indexOf(a as never))), P = kafa.konum;
  for (let i = 0; i < P.length; i += 3) { if (skip.has(kafa.bolge[i / 3])) continue; const q: P3 = [1e3 * P[i] - MID[0], 1e3 * P[i + 1] - MID[1], 1e3 * P[i + 2] - MID[2]], l = Math.hypot(...q); if (q[1] < -125) continue; const a = Math.floor(((Math.atan2(q[0], q[2]) / Math.PI + 1) / 2) * W) % W, b = Math.min(H - 1, Math.floor((Math.acos(clamp(q[1] / l, -1, 1)) / Math.PI) * H)); r[b * W + a] = Math.max(r[b * W + a], l); }
  for (let pass = 0; pass < 40; pass++) for (let b = 0; b < H; b++) for (let a = 0; a < W; a++) if (!r[b * W + a]) { let s = 0, n = 0; for (const [x, y] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const v = r[clamp(b + y, 0, H - 1) * W + ((a + x + W) % W)]; if (v) { s += v; n++; } } if (n) r[b * W + a] = s / n; }
  return (d) => { const u = ((Math.atan2(d[0], d[2]) / Math.PI + 1) / 2) * W - 0.5, v = clamp((Math.acos(clamp(d[1], -1, 1)) / Math.PI) * H - 0.5, 0, H - 1.001), a = Math.floor(u), b = Math.floor(v), f = u - a, g = v - b, at = (x: number, y: number): number => r[Math.min(H - 1, y) * W + ((x + W) % W)]; return (1 - g) * ((1 - f) * at(a, b) + f * at(a + 1, b)) + g * ((1 - f) * at(a, b + 1) + f * at(a + 1, b + 1)); };
}

/** Height of the hairline at an angle around the head, degrees from straight ahead: forehead, temple, over the ear, nape. */
const LINE = [[0, 84], [8, 84], [18, 77], [28, 64], [37, 48], [46, 33], [56, 21], [64, 8], [70, 6], [76, 33], [98, 28], [107, -8], [120, -34], [140, -48], [180, -56]];
export const hairline = (deg: number): number => { const a = Math.abs(deg); let i = 0; while (i < LINE.length - 2 && LINE[i + 1][0] < a) i++; return LINE[i][1] + smooth(LINE[i][0], LINE[i + 1][0], a) * (LINE[i + 1][1] - LINE[i][1]); };
/** Millimetres inside the hairline; negative on the face. */
export const inside = (p: P3): number => p[1] - hairline((Math.atan2(p[0], p[2] + 12) * 180) / Math.PI) - (1.5 * Math.sin(0.41 * p[0] + 1.3 * Math.sin(0.23 * p[0])) + 1.3 * Math.sin(1.07 * p[0] + 2 * Math.sin(0.31 * p[0]))) * smooth(0, 20, p[2]);

/** From a root over the skull to the tie. The front is swept back, with a hint of a parting. */
function overSkull(root: P3, R: (d: P3) => number, lift: number, r: () => number, way = 0): P3[] {
  const a = add(root, MID, -1), b = add(TIE, MID, -1), da = unit(a), db = unit(b), w = Math.acos(clamp(dot(da, db), -1, 1)), front = smooth(48, 84, root[2]) * smooth(46, 12, Math.abs(root[0])), side = way || (root[0] < 0.5 + 2 * (r() - 0.5) ? -1 : 1), out: P3[] = [], n = 15;
  for (let i = 0; i < n; i++) {
    const t = i / (n - 1), s = Math.sin(w) || 1e-6; let d: P3 = add([0, 0, 0], da, Math.sin((1 - t) * w) / s); d = add(d, db, Math.sin(t * w) / s); d[0] += side * 0.018 * front * Math.sin(Math.PI * Math.pow(t, 0.5)); /* the parting closes again a finger's width behind the hairline */ d = unit(d);
    const puff = (1 + lift * Math.pow(Math.sin(Math.PI * Math.min(1, 0.1 + 0.9 * t)), 0.8)) * smooth(-0.06, 0.2, t), rad = R(d) + puff, near = smooth(0.8, 1, t), tie = Math.hypot(...b); out.push(add(MID, d, rad + near * (tie - rad)));
  }
  // It arrives at the tie on the side it came from.
  const from = unit(add(out[n - 4], TIE, -1)); out[n - 1] = add(TIE, from, 6.5); return curve(out);
}

/** Turns a smooth line into a loose wave: a flattened corkscrew that opens towards the end. */
function wavy(line: P3[], len: number, size: number, phase: number, start = 0.08): P3[] {
  let u: P3 = unit(cross(unit(add(line[1], line[0], -1)), [0.2, 0.1, 1])), s = 0; const out: P3[] = [];
  for (let i = 0; i < line.length; i++) { const T = unit(add(line[Math.min(i + 1, line.length - 1)], line[Math.max(i - 1, 0)], -1)); u = unit(add(u, T, -dot(u, T))); const v = cross(T, u); if (i) s += Math.hypot(...add(line[i], line[i - 1], -1)); const t = i / (line.length - 1), a = size * smooth(start, start + 0.3, t) * (0.8 + 0.35 * t), f = phase + (2 * Math.PI * s) / len; out.push(add(add(line[i], u, a * Math.cos(f)), v, 0.62 * a * Math.sin(f))); }
  return out;
}

/** Middle lines of the two halves of the tail. */
const TAIL_LEFT: P3[] = [TIE, [9, 158, -44], [32, 171, -52], [62, 154, -58], [84, 108, -58], [95, 50, -50], [99, -12, -40], [99, -66, -20], [94, -112, 6], [88, -152, 32], [82, -190, 56], [77, -226, 74]];
const TAIL_BACK: P3[] = [TIE, [-2, 160, -46], [-20, 172, -58], [-46, 156, -68], [-66, 112, -74], [-76, 54, -72], [-80, -4, -62], [-82, -60, -52], [-86, -108, -40], [-88, -140, -22]];
/** Shorter layers that spill out of the tie to the front and the sides, so the top is a fountain and not two bows. */
const TAIL_TOP: P3[][] = [
  [TIE, [1, 160, -36], [-6, 176, -30], [-24, 178, -30], [-44, 160, -36], [-60, 128, -46], [-70, 94, -56], [-76, 62, -62]],
  [TIE, [6, 160, -35], [17, 178, -25], [37, 175, -20], [58, 150, -25], [73, 114, -34], [84, 72, -40], [92, 30, -42]],
  [TIE, [3, 162, -40], [6, 184, -40], [16, 190, -48], [34, 178, -62], [48, 146, -76], [54, 100, -86], [56, 50, -90]],
];
/** Loose pieces, her left side; the same again on her right with small changes. */
const LOCKS: { line: P3[]; n: number; r: number; share: number }[] = [
  { line: [[20, 104, 58], [31, 90, 73], [43, 78, 78], [55, 66, 72], [64, 46, 66], [69, 20, 63], [68, -10, 66], [62, -46, 72], [58, -90, 72], [63, -132, 60], [64, -172, 58]], n: 9, r: 3.6, share: 1 },
  { line: [[30, 102, 52], [44, 88, 60], [56, 72, 60], [69, 48, 48], [75, 14, 44], [75, -28, 42], [71, -72, 42], [74, -114, 38], [80, -152, 40]], n: 6, r: 3.2, share: 0.7 },
  { line: [[62, 62, 4], [70, 46, 14], [76, 30, 22], [79, 0, 27], [78, -38, 27], [74, -76, 28], [77, -108, 26]], n: 4, r: 2.0, share: 0.25 },
  { line: [[44, -30, -46], [52, -44, -44], [58, -72, -34], [62, -104, -22], [72, -132, -4], [80, -156, 14]], n: 5, r: 3.4, share: 0.4 },
];

export interface Groom { guides: Guide[]; strands: Strand[] }

export function groom(kafa: Pick<Kafa, 'konum' | 'ucgen' | 'bolge'>, seed: number): Groom {
  const r = dice(seed + 4100), bell = (): number => r() + r() + r() - 1.5, R = skull(kafa), P = kafa.konum, U = kafa.ucgen, guides: Guide[] = [], strands: Strand[] = [], EAR = BOLGELER.indexOf('kulak'), BODY = BOLGELER.indexOf('govde'), at = (v: number): P3 => [1e3 * P[3 * v], 1e3 * P[3 * v + 1], 1e3 * P[3 * v + 2]];

  // --- the scalp: triangles inside the hairline, and their area
  const tris: number[] = [], sum: number[] = []; let area = 0;
  for (let i = 0; i < U.length / 3; i++) { const b = kafa.bolge[U[3 * i]]; if (b === EAR || b === BODY) continue; const a = at(U[3 * i]); if (a[1] < -70 || inside(a) < -9) continue; if (a[2] > -30 && Math.abs(a[0]) < 62 && a[1] < 6) continue; const n = cross(add(at(U[3 * i + 1]), a, -1), add(at(U[3 * i + 2]), a, -1)), s = Math.hypot(...n) / 2; area += s; tris.push(i); sum.push(area); }
  const pick = (): { i: number; b: [number, number]; p: P3 } => { const x = r() * area; let lo = 0, hi = sum.length - 1; while (lo < hi) { const m = (lo + hi) >> 1; if (sum[m] < x) lo = m + 1; else hi = m; } const i = tris[lo]; let u = r(), v = r(); if (u + v > 1) { u = 1 - u; v = 1 - v; } const a = at(U[3 * i]), b = at(U[3 * i + 1]), c = at(U[3 * i + 2]); return { i, b: [u, v], p: [0, 1, 2].map((e) => (1 - u - v) * a[e] + u * b[e] + v * c[e]) as P3 }; };

  // --- crown guides: spread evenly by keeping a distance from the ones already there
  const far = (p: P3, d: number): boolean => guides.every((g) => g.kind !== KIND.crown || Math.hypot(...add(g.root, p, -1)) > d);
  // Guides come in pairs, the same way over the head twice: one lies on the skin, one is the surface of the hair. Strands fill the space between.
  for (let k = 0; k < 9000 && guides.length < 840; k++) { const q = pick(), f = inside(q.p); if (f < 0 || !far(q.p, f < 12 ? 9 : 12)) continue; const up = overSkull(q.p, R, 3.2 + 4.6 * smooth(20, 95, q.p[1]) + 2.6 * bell(), r), down = overSkull(q.p, R, 1.0, r, Math.sign(up[14][0]) || 1); guides.push({ kind: KIND.crown, root: q.p, p: up, free: 0 }, { kind: UNDER, root: q.p, p: down, free: 0 }); }
  const nCrown = guides.length;

  // --- tail guides: each is one thick strand of hair with its own wave
  // Neighbours wave together: some ten big locks, each a handful of guides. If every guide had its own wave the tail would look crimped.
  const locks = Array.from({ length: 11 }, (_, i) => { const a = i * 2.39996, d = Math.sqrt((i + 0.4) / 11); return { cx: Math.cos(a) * d, cz: Math.sin(a) * d, phase: 6.283 * r(), wave: HAIR.wave[0] * (1 + 0.28 * bell()), swing: HAIR.wave[1] * (0.6 + 0.7 * r()), x: 5 * bell(), y: 5 * bell(), z: 4 * bell() }; }), bigLock = (x: number, z: number): (typeof locks)[0] => locks.reduce((b, l) => ((l.cx - x) ** 2 + (l.cz - z) ** 2 < (b.cx - x) ** 2 + (b.cz - z) ** 2 ? l : b));
  const tailAt: { i: number; o: P3; share: number }[] = [];
  for (const [line, n, wide, share] of [[TAIL_LEFT, 58, 30, 1], [TAIL_BACK, 13, 24, 0.34], [TAIL_TOP[0], 9, 17, 0.42], [TAIL_TOP[1], 11, 18, 0.5], [TAIL_TOP[2], 8, 18, 0.45]] as [P3[], number, number, number][]) for (let j = 0; j < n; j++) {
    const a = j * 2.39996, d = Math.sqrt((j + 0.5) / n), big = bigLock(Math.cos(a) * d, Math.sin(a) * d), o: P3 = [Math.cos(a) * d, 0.35 * Math.sin(3 * a) * d, Math.sin(a) * d], cut = 0.8 + 0.2 * r(), knots = line.map((q, i): P3 => { const t = i / (line.length - 1), w = i === 0 ? 5.5 : wide * (0.55 + 0.45 * smooth(0, 0.35, t)) * (1 - 0.35 * smooth(0.6, 1, t)); return add(add(q, o, w), [big.x + bell() * 2.2, big.y + bell() * 2.2, big.z + bell() * 2.2], smooth(0, 0.2, t)); });
    const smoothLine = curve(knots), ph = big.phase + 0.4 * bell(); tailAt.push({ i: guides.length, o, share }); guides.push({ kind: KIND.tail, root: knots[0], p: wavy(curve(smoothLine.slice(0, Math.ceil(POINTS * cut))), big.wave * (1 + 0.04 * bell()), big.swing * (0.85 + 0.3 * r()), ph), free: 1 });
  }

  /** Keeps a hanging lock off the skin of the face and neck. */
  const outside = (p: P3[], gap: number): P3[] => p.map((q, i) => { const d = add(q, MID, -1), l = Math.hypot(...d), t = i / (p.length - 1), skin = R(unit(d)), need = skin + gap * smooth(0.02, 0.14, t); return q[1] < -118 ? q : t < 0.06 ? add(MID, unit(d), skin + 0.6 + 40 * t) : l >= need ? q : add(MID, unit(d), need); });
  // --- loose locks, both sides
  const lockAt: { i: number; r: number; share: number }[] = [];
  for (const side of [1, -1]) for (const L of LOCKS) { const ph = 6.283 * r(); for (let j = 0; j < L.n; j++) {
    const a = 6.283 * r(), d = L.r * Math.sqrt(r()), grow = 1 + 0.5 * r(), line = L.line.map((q, i): P3 => { const t = i / (L.line.length - 1), w = d * (0.5 + 2.1 * t) * grow; const b = (1 - smooth(0, 0.3, t)) * (j / L.n) * 15 /* roots strung out along the parting, not all in one spot */; return [side * (q[0] + Math.cos(a) * w + 7 * t * bell() + (side < 0 ? 5 * t : 0)), q[1] + 2 * bell() * t + 0.62 * b, q[2] + Math.sin(a) * w * 0.8 + 5 * t * bell() - 0.78 * b]; }), long = curve(curve(line).slice(0, Math.ceil(POINTS * (0.72 + 0.28 * r()))));
    lockAt.push({ i: guides.length, r: L.r, share: L.share / L.n }); guides.push({ kind: KIND.lock, root: long[0], p: outside(wavy(long, 104 * (1 + 0.16 * bell()), 8.5 * (0.6 + 0.7 * r()), ph + 0.9 * bell(), 0.26), 2.2 + 0.5 * L.r), free: 1 });
  } }

  // --- strands
  const roots = Float32Array.from(guides.slice(0, nCrown).flatMap((g) => [...g.root, g.root[0]]));
  /** The three nearest crown guides and how much each counts. `side`: near the parting, hair only follows guides that fall the same way. */
  const near = (p: P3, side: number): { g: [number, number, number]; w: [number, number, number] } => {
    let i0 = 0, i1 = 0, i2 = 0, d0 = 1e9, d1 = 1e9, d2 = 1e9; // even rows are the upper guides, each followed by its lower twin
    for (let i = 0; i < nCrown; i += 2) { const o = 4 * i, x = roots[o] - p[0], y = roots[o + 1] - p[1], z = roots[o + 2] - p[2], d = x * x + y * y + z * z; if (d >= d2 || (side && roots[o + 3] * side < 0 && Math.abs(roots[o]) <= 26)) continue; if (d < d0) { d2 = d1; i2 = i1; d1 = d0; i1 = i0; d0 = d; i0 = i; } else if (d < d1) { d2 = d1; i2 = i1; d1 = d; i1 = i; } else { d2 = d; i2 = i; } }
    const w = [d0, d1, d2].map((d) => 1 / (Math.sqrt(d) + 1.2) ** 2), t = w[0] + w[1] + w[2]; return { g: [i0, i1, i2], w: w.map((x) => x / t) as [number, number, number] };
  };
  /** How much hair grows this far inside the hairline: a few strands at the edge, all of them two fingers in, and in tufts, never along a ruler. */
  const ragged = (p: P3, f: number): number => { const u = 0.21 * p[0] + 40, i = Math.floor(u), h = (n: number): number => { const v = Math.sin(127.1 * n) * 43758.5; return v - Math.floor(v); }, e = f - 5 * (h(i) + smooth(0, 1, u - i) * (h(i + 1) - h(i))) * smooth(10, 40, p[2]); return (0.05 + 0.95 * Math.pow(smooth(-2, 24, e), 1.25)) * smooth(-3, 1, f); };
  const blend = (g: number[], w: number[], j: number): P3 => [0, 1, 2].map((e) => g.reduce((t, i, k) => t + w[k] * guides[i].p[j][e], 0)) as P3;
  const N = HAIR.count, own = guides.map(() => 0.42 * bell()), /** neighbours share a tone, so locks can be told apart */ tone = (g: number): number => clamp(0.5 + own[g] + 0.26 * bell());
  for (let k = 0, tries = 0; k < N.crown + N.baby && tries < 400000; tries++) {
    const q = pick(), f = inside(q.p), baby = k >= N.crown; if (baby ? f < -5 || f > 9 : r() > ragged(q.p, f) * (1 - 0.8 * smooth(12, 40, f)) * (q.p[2] > 25 ? 1 : 0.62) /* hair from the hairline already covers what is further back */) continue;
    const n = near(q.p, 0), o = add(q.p, blend(n.g, n.w, 0), -1); if (Math.hypot(...o) > 24) continue;
    const layer = r(), long = 0.09 + 0.16 * r() * r(), a = n.w[0] / (n.w[0] + n.w[1]);
    strands.push(baby ? { kind: KIND.baby, ...n, off: o, from: 0, to: long, thick: 34 + 20 * r(), frizz: 1 + 3.5 * r() * r(), deep: 0, tri: q.i, bary: q.b, points: 7, tone: tone(n.g[0]) }
      : { kind: KIND.crown, g: [n.g[0], n.g[1], n.g[0] + 1], w: [layer * a, layer * (1 - a), 1 - layer], off: o, from: 0, to: r() < 0.05 ? 0.45 + 0.5 * r() : 1, thick: HAIR.thick * (0.75 + 0.5 * r()) * (0.6 + 0.4 * smooth(-1, 9, f)), frizz: r() < 0.03 ? 2 + 5 * r() : 0.5 + 0.9 * r(), deep: 1 - layer, tri: q.i, bary: q.b, points: 12, tone: tone(n.g[0]) }); k++;
  }
  /** Fills guides of their own with strands. `wide`: how far from the guide a strand may sit, mm. */
  const fill = <L extends { i: number; share: number }>(kind: number, list: L[], count: number, points: number, wide: (l: L) => number, mixIn: (l: L) => Pick<Strand, 'g' | 'w'> = (l) => ({ g: [l.i, l.i, l.i], w: [1, 0, 0] })): void => {
    const all = list.reduce((t, l) => t + l.share, 0); let need = 0;
    for (const l of list) for (need += (count * l.share) / all; need >= 1; need--) {
      const a = 6.283 * r(), b = Math.sqrt(r()), R0 = wide(l), off: P3 = [Math.cos(a) * b * R0, (r() - 0.5) * R0, Math.sin(a) * b * R0];
      strands.push({ kind, ...mixIn(l), off, from: 0, to: 0.72 + 0.28 * Math.sqrt(r()), thick: HAIR.thick * (0.7 + 0.55 * r()), frizz: r() < 0.05 ? 4 + 12 * r() * r() : 0.6 + 1.3 * r(), deep: 1 - b, tri: tris[0], bary: [0.3, 0.3], points, tone: tone(l.i) });
    }
  };
  // A strand of the tail borrows a little from two neighbours, so the bundles melt into each other instead of looking like ropes.
  const pals = new Map(tailAt.map((l) => [l.i, tailAt.filter((t) => t !== l && t.share === l.share).sort((a, b) => Math.hypot(...add(a.o, l.o, -1)) - Math.hypot(...add(b.o, l.o, -1))).slice(0, 2).map((t) => t.i)]));
  fill(KIND.tail, tailAt, N.tail, 46, () => 7.2, (l) => { const a = 0.32 * r() * r(), b = 0.2 * r() * r(), [p, q] = pals.get(l.i)!; return { g: [l.i, p, q], w: [1 - a - b, a, b] }; });
  fill(KIND.lock, lockAt, N.lock, 40, (l) => 0.7 + 0.5 * l.r);
  return { guides, strands };
}
