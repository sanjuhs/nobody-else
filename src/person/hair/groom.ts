/**
 * HER HAIR, before anything is drawn.
 *
 * Nobody combs thousands of strands one by one. A few hundred GUIDES are laid out here as plain curves, and every strand on the
 * graphics card follows a mix of three of them, with its own small offset, wave and frizz (long.wgsl).
 *
 *   crown  from the hairline over the skull to the hair tie, following the head like a comb would
 *   tail   out of the tie, up, over and down behind her, a little to her left
 *   lock   short wisps in front of the ears; she wears none at the moment (count.lock)
 *   baby   short fine hair along the hairline
 *
 * Millimetres. +x her left, +y up, +z towards you, origin midway between the ear holes.
 */
import { BOLGELER, type Kafa } from '../../sozlesme/kafa.ts';
import { DARK, FLOW, FLOW_COLUMNS, FLOW_ROWS } from './flow.ts';
import { fuzz } from './fuzz.ts';

export type P3 = [number, number, number];
/** Points on one guide. long.wgsl reads the same number. */ export const POINTS = 40;
export const KIND = { crown: 0, tail: 1, lock: 2, baby: 3 } as const; /** guides only: the lower one of each crown pair */ const UNDER = 9;
export interface Guide { kind: number; p: P3[]; /** where it leaves the head: crown and baby strands look for the nearest ones */ root: P3; /** 0: glued to the skull, 1: free to swing */ free: number }
/** Everything one strand needs. `off` is where it sits inside its bundle, mm. */
export interface Strand { kind: number; g: [number, number, number]; w: [number, number, number]; off: P3; from: number; to: number; /** thickness, micrometres across */ thick: number; /** how far it strays, mm */ frizz: number; /** 0 on the surface of the bundle, 1 buried in it */ deep: number; tri: number; bary: [number, number]; points: number; tone: number; /** strands of one lock wave together */ lock?: number; /** more (+) or less pigment than the rest, natural logarithm */ dark?: number }

/** The hair tie, high on the crown: triangulated from her front and side pictures, like every other number of this hairdo. */ export const TIE: P3 = [1, 160, -46];
/** Radius of the bundle inside the tie, mm. */ export const BUNCH = 9.5;
/** The point the skull is measured from. */ const MID: P3 = [0, 42, -12];

export const HAIR = {
  count: { crown: 38400, tail: 12500, lock: 0, baby: 1400, /** loose hairs over the crown */ stray: 3400 },
  /** strand width, micrometres (real hair is 60 to 100): thin enough to look soft, thick enough to fill */ thick: 92,
  /** wave of the loose hair: length of one wave, how far it swings, mm */ wave: [116, 9.2] as [number, number],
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

/** Height of the hairline at an angle around the head, degrees from straight ahead: forehead, temple, sideburn, over the ear, nape. The first ones are traced on her pictures. */
const LINE = [[0, 85.5], [7, 84.6], [12.5, 85], [18, 82], [22, 78], [26.5, 72.2], [30, 65.2], [33, 56.5], [35, 52.5], [37, 47], [39, 42.5], [43, 37.5], [48, 34.5], [54, 31], [60, 24], [65, 11], [70, 7], [76, 33], [98, 28], [107, -12], [120, -44], [140, -60], [180, -66]];
const along = (T: number[][], x: number): number => { let i = 0; while (i < T.length - 2 && T[i + 1][0] < x) i++; return T[i][1] + smooth(T[i][0], T[i + 1][0], x) * (T[i + 1][1] - T[i][1]); };
const around = (p: P3): number => (Math.atan2(p[0], p[2] + 12) * 180) / Math.PI;
/** Her two sides are not the same: the sweep on her left comes further down over the temple. Added to `LINE`, mm. */
const LEAN = { left: [[0, 0], [16, 0], [22, -1.8], [27, -4.6], [32, -6], [38, -8], [43, -7.5], [52, -2.5], [60, 0]], right: [[0, 0], [33, 0], [39, -6], [44, -8.5], [52, -3], [60, 0]] };
export const hairline = (deg: number): number => along(LINE, Math.abs(deg)) + (Math.abs(deg) < 60 ? along(deg > 0 ? LEAN.left : LEAN.right, Math.abs(deg)) : 0);
/** Millimetres inside the hairline; negative on the face. */
export const inside = (p: P3): number => p[1] - hairline(around(p)) - (1.0 * Math.sin(0.41 * p[0] + 1.3 * Math.sin(0.23 * p[0])) + 0.8 * Math.sin(1.07 * p[0] + 2 * Math.sin(0.31 * p[0]))) * smooth(0, 20, p[2]);

/** How far the combed hair stands off the skull, by elevation above the ears: read off the outlines of her pictures. */
const STAND = [[-50, 5], [-15, 8], [0, 10.5], [15, 13], [30, 17], [45, 21], [60, 24.5], [75, 26], [90, 26.5]];
const stand = (d: P3): number => along(STAND, (Math.asin(clamp(d[1], -1, 1)) * 180) / Math.PI);
/** The combed hair passes over the ear, never across it: lowest height at an angle around the head. */ const OVER_EAR = [[60, -40], [66, 14], [71, 26], [77, 32], [86, 35.5], [98, 36], [105, 27], [113, 0], [120, -60]];
const slerp = (a: P3, b: P3, t: number): P3 => { const w = Math.acos(clamp(dot(a, b), -1, 1)), s = Math.sin(w) || 1e-6; return unit(add([a[0] * Math.sin((1 - t) * w) / s, a[1] * Math.sin((1 - t) * w) / s, a[2] * Math.sin((1 - t) * w) / s], b, Math.sin(t * w) / s)); };
/** Beside the parting the hair lies flat on her head and rises only further out; without this the parting is the floor of a canyon nobody can see into. */
const flatAt = (p: P3): number => 1 - 0.80 * smooth(34, 5, Math.abs(p[0])) * smooth(8, 34, p[2]) * smooth(66, 40, inside(p));
/** The surface of the combed hair in a direction from the middle of the skull. */
export const surface = (d: P3, R: (d: P3) => number): P3 => { const u = unit(d); return add(MID, u, R(u) + stand(u)); };

/** Straight up through the tie, and around it: 0 ahead, 90 towards her left. */
const UP = unit(add(TIE, MID, -1)), AHEAD = unit(add([0, 0, 1], UP, -UP[2])), LEFT = cross(UP, AHEAD);
const table = (T: Int8Array, left: boolean, r: number, f: number): number => { const y = clamp(r / 4, 0, FLOW_ROWS - 1.001), x = clamp(f / 6, 0, FLOW_COLUMNS - 1.001), i = Math.floor(y), j = Math.floor(x), v = y - i, u = x - j, o = left ? 0 : FLOW_ROWS * FLOW_COLUMNS, g = (a: number, b: number): number => T[o + a * FLOW_COLUMNS + b]; return (1 - v) * ((1 - u) * g(i, j) + u * g(i, j + 1)) + v * ((1 - u) * g(i + 1, j) + u * g(i + 1, j + 1)); };
/** The measured direction of the hair (flow.ts), radians: `r` away from the tie, `f` around it, degrees. Behind the parting it runs straight back; beside it, it leaves the line sideways like the ribs of a feather. */
const flowAt = (left: boolean, r: number, f: number): number => { const a = ((table(FLOW, left, r, f) * Math.PI) / 180) * (1 - smooth(16, 0, f) * smooth(60, 46, r)), rib = smooth(13, 1, f) * smooth(44, 80, r); return a + Math.max(0, 0.98 - a) * rib; };
const polar = (d: P3): [boolean, number, number] => [dot(d, LEFT) >= 0, (Math.acos(clamp(dot(d, UP), -1, 1)) * 180) / Math.PI, Math.abs((Math.atan2(dot(d, LEFT), dot(d, AHEAD)) * 180) / Math.PI)];
/** Pigment of hair rooted here against the rest, natural logarithm, measured too. */ const darkAt = (p: P3): number => table(DARK, ...polar(unit(add(p, MID, -1)))) / 100;
/**
 * From a root over the skull to the tie, the way her hair is combed in the pictures: at the forehead it leaves the middle parting sideways, follows the hairline
 * down past the temple and over the ear; further back it runs straight up to the tie. `level`: 0 on the skin, 1 on the surface.
 */
function overSkull(root: P3, R: (d: P3) => number, level: number, bump: number): P3[] {
  const b = add(TIE, MID, -1), da = unit(add(root, MID, -1)), db = unit(b), deg = 180 / Math.PI; let [left, r, f] = polar(da); const way: P3[] = [da], turn = bump * 7 /* no two locks run quite the same way: they meet, part and cross */;
  for (let k = 0; k < 160 && r > 7; k++) { const a = flowAt(left, r, f) + (turn / deg) * smooth(0, 12, k), w = Math.max(Math.sin(r / deg), 0.06); r -= 2 * Math.cos(a); f = clamp(f + (2 * Math.sin(a)) / w, 0.5, 180); const q = r / deg, p = ((left ? f : -f) / deg); if (k % 3 === 2) way.push(unit(add(add([UP[0] * Math.cos(q), UP[1] * Math.cos(q), UP[2] * Math.cos(q)], AHEAD, Math.sin(q) * Math.cos(p)), LEFT, Math.sin(q) * Math.sin(p)))); }
  if (way.length < 3) way.push(slerp(da, db, 0.5)); way.push(db); const line = curve(way, 30).map((q) => { const d = unit(q), p = add(MID, d, R(d)), low = along(OVER_EAR, Math.abs(around(p))) + 0.25 * Math.max(0, inside(root)); return p[1] < low ? unit([d[0], d[1] + (low - p[1]) / R(d), d[2]]) : d; }), out: P3[] = []; for (let pass = 0; pass < 2; pass++) for (let i = 1; i < line.length - 1; i++) line[i] = unit([0, 1, 2].map((e) => 0.25 * line[i - 1][e] + 0.5 * line[i][e] + 0.25 * line[i + 1][e]) as P3); let s = 0, was = add(MID, da, R(da));
  line.forEach((d, i) => {
    const t = i / (line.length - 1), skin = R(d); s += Math.hypot(...add(add(MID, d, skin), was, -1)); was = add(MID, d, skin);
    const flat = 0.34 + 0.66 * smooth(0, 34, inside(add(MID, d, skin))) /* close to the head at its edge */, rad = skin + 0.5 * smooth(0, 6, s) + (level * flat * stand(d) + bump * flat * smooth(10, 60, s)) * flatAt(add(MID, d, skin)) * (1 - Math.exp(-s / 30)), near = smooth(0.82, 1, t); out.push(add(MID, d, rad + near * (Math.hypot(...b) - rad)));
  });
  // It arrives at the tie on the side it came from.
  const n = out.length, from = unit(add(out[n - 5], TIE, -1)); out[n - 1] = add(TIE, from, BUNCH - 1.5); out[n - 2] = mix(out[n - 3], out[n - 1], 0.6); return curve(out);
}

/** Turns a smooth line into a loose wave: a flattened corkscrew that opens towards the end. */
function wavy(line: P3[], len: number, size: number, phase: number, start = 0.08): P3[] {
  let u: P3 = unit(cross(unit(add(line[1], line[0], -1)), [0.2, 0.1, 1])), s = 0; const out: P3[] = [];
  for (let i = 0; i < line.length; i++) { const T = unit(add(line[Math.min(i + 1, line.length - 1)], line[Math.max(i - 1, 0)], -1)); u = unit(add(u, T, -dot(u, T))); const v = cross(T, u); if (i) s += Math.hypot(...add(line[i], line[i - 1], -1)); const t = i / (line.length - 1), a = size * smooth(start, start + 0.3, t) * (0.8 + 0.35 * t), f = phase + (2 * Math.PI * s) / len + 1.3 * Math.sin(s / 84 + 5 * phase) /* no two bends alike */; out.push(add(add(line[i], u, a * Math.cos(f)), v, 0.62 * a * Math.sin(f))); }
  return out;
}

/** What hangs closest to her head, dark and deep. */
const INNER: P3[] = [TIE, [2, 170, -58], [1, 163, -74], [0, 147, -90], [0, 124, -103], [2, 96, -110], [5, 58, -112], [9, 6, -107], [12, -44, -102], [14, -94, -104], [15, -140, -113], [16, -190, -126], [17, -240, -134], [17, -286, -138]];
/** Middle line of the tail: up out of the tie, over, and down behind her back. */
const TAIL: P3[] = [TIE, [3, 178, -54], [6, 189, -76], [10, 182, -104], [15, 154, -122], [21, 106, -130], [26, 56, -133], [30, 4, -133], [32, -48, -132], [33, -98, -131], [33, -146, -134], [32, -190, -140], [31, -238, -146], [29, -286, -149], [27, -334, -150], [25, -376, -150]];
/** Shorter layers that spill out of the tie to both sides before they join the rest: a fountain, wider than her head is there. */
const TOP: P3[][] = [
  [TIE, [-8, 178, -42], [-26, 189, -47], [-47, 180, -62], [-62, 152, -86], [-70, 112, -110], [-72, 62, -127], [-65, 14, -136], [-49, -36, -138], [-41, -90, -137], [-34, -146, -138], [-28, -200, -143], [-24, -254, -148], [-20, -304, -150]],
  /* over her left shoulder */ [TIE, [10, 178, -41], [29, 190, -44], [51, 180, -54], [70, 152, -72], [86, 112, -88], [97, 62, -96], [104, 8, -92], [106, -44, -78], [106, -94, -54], [104, -138, -22], [101, -178, 16], [97, -218, 52], [93, -258, 80], [89, -298, 104], [86, -336, 120]],
  [TIE, [-3, 182, -44], [-8, 199, -56], [-15, 196, -84], [-24, 168, -114], [-32, 118, -137], [-36, 62, -149], [-34, 6, -153], [-28, -50, -151], [-22, -102, -147], [-18, -156, -147], [-14, -210, -150], [-10, -264, -153], [-6, -318, -153]],
  [TIE, [5, 181, -42], [15, 197, -50], [31, 194, -72], [46, 168, -98], [58, 120, -118], [68, 66, -130], [76, 10, -136], [84, -44, -136], [90, -94, -118], [94, -138, -84], [96, -166, -40], [96, -190, 6], [94, -226, 46], [91, -264, 76], [87, -304, 100]],
];
/** Short wisps, her left side; the same again on her right with small changes. */
const LOCKS: { line: P3[]; n: number; r: number; share: number }[] = [
  /* nape */ { line: [[40, -44, -52], [44, -54, -52], [47, -66, -50], [49, -80, -49], [50, -92, -50]], n: 7, r: 9, share: 1 },
];

/** The dark inside of the fountain: without it one looks through under the arches and sees the wall. */
const BELOW: P3[][] = [
  [TIE, [-6, 171, -50], [-20, 174, -57], [-36, 165, -70], [-47, 142, -88], [-53, 108, -106], [-54, 60, -117], [-47, 10, -116], [-36, -44, -110], [-29, -96, -112], [-22, -150, -124], [-16, -206, -134]],
  [TIE, [8, 171, -50], [23, 175, -57], [39, 167, -66], [53, 144, -78], [65, 108, -92], [76, 58, -104], [86, 6, -108], [92, -46, -98], [96, -96, -72], [98, -140, -34], [97, -176, 8], [94, -214, 46], [90, -252, 74]],
];

/** How far the guides of one big lock draw together: between the locks one sees into the dark. */ const PULL = 0.80;
/** Threads per guide of the tail: hair that has been out in the wind sticks together in threads half a millimetre wide. */ const THREADS = 15;
export interface Groom { guides: Guide[]; strands: Strand[] }

export function groom(kafa: Pick<Kafa, 'konum' | 'ucgen' | 'bolge'>, seed: number): Groom {
  const r = dice(seed + 4100), bell = (): number => r() + r() + r() - 1.5, R = skull(kafa), P = kafa.konum, U = kafa.ucgen, guides: Guide[] = [], strands: Strand[] = [], EAR = BOLGELER.indexOf('kulak'), BODY = BOLGELER.indexOf('govde'), at = (v: number): P3 => [1e3 * P[3 * v], 1e3 * P[3 * v + 1], 1e3 * P[3 * v + 2]];

  // --- the scalp: triangles inside the hairline, and their area
  const tris: number[] = [], sum: number[] = []; let area = 0;
  for (let i = 0; i < U.length / 3; i++) { const b = kafa.bolge[U[3 * i]]; if (b === EAR || b === BODY) continue; const a = at(U[3 * i]); if (a[1] < -84 || inside(a) < -9) continue; if (a[2] > -30 && Math.abs(a[0]) < 62 && a[1] < 6) continue; const n = cross(add(at(U[3 * i + 1]), a, -1), add(at(U[3 * i + 2]), a, -1)), s = Math.hypot(...n) / 2; area += s; tris.push(i); sum.push(area); }
  /* and once more only the skin on both sides of the parting, where every hair can be seen from its root */ const seamT: number[] = [], seamS: number[] = []; { let s = 0; tris.forEach((i, k) => { const a = at(U[3 * i]), f = inside(a); if (a[2] < 0 || Math.abs(a[0]) > 9 || f < -2 || f > 44) return; s += sum[k] - (k ? sum[k - 1] : 0); seamT.push(i); seamS.push(s); }); }
  const pick = (T = tris, sum_ = sum): { i: number; b: [number, number]; p: P3 } => { const x = r() * sum_[sum_.length - 1]; let lo = 0, hi = sum_.length - 1; while (lo < hi) { const m = (lo + hi) >> 1; if (sum_[m] < x) lo = m + 1; else hi = m; } const i = T[lo]; let u = r(), v = r(); if (u + v > 1) { u = 1 - u; v = 1 - v; } const a = at(U[3 * i]), b = at(U[3 * i + 1]), c = at(U[3 * i + 2]); return { i, b: [u, v], p: [0, 1, 2].map((e) => (1 - u - v) * a[e] + u * b[e] + v * c[e]) as P3 }; };

  // --- crown guides: spread evenly by keeping a distance from the ones already there
  const far = (p: P3, d: number): boolean => guides.every((g) => g.kind !== KIND.crown || Math.hypot(...add(g.root, p, -1)) > d);
  // Guides come in pairs, the same way over the head twice: one lies on the skin, one is the surface of the hair. Strands fill the space between.
  const guide = (p: P3): void => { const bump = 1.3 * bell(); guides.push({ kind: KIND.crown, root: p, p: overSkull(p, R, 1, bump), free: 0 }, { kind: UNDER, root: p, p: overSkull(p, R, 0.42, 0.4 * bump), free: 0 }); };
  /* First two rows of guides right along the parting. A strand that borrows its shape from a guide further round the skull dives under the skin there and comes up again a finger's width away. */
  { const spots = Array.from({ length: 6000 }, () => pick(seamT, seamS).p); for (const off of [1.6, 5.5]) for (const side of [-1, 1]) for (let f = 1; f < 46; f += 5) { let b = spots[0], d0 = 1e9; for (const p of spots) { const g = inside(p), d = Math.hypot(p[0] - 0.7 * Math.sin(0.21 * g) - side * off, g - f); if (d < d0) { d0 = d; b = p; } } if (d0 < 1.5) guide(b); } }
  for (let k = 0; k < 9000 && guides.length < 840; k++) { const q = pick(), f = inside(q.p); if (f < 0 || !far(q.p, f < 12 ? 9 : 12)) continue; guide(q.p); }
  const nCrown = guides.length;
  // --- short hair at the edges (fuzz.ts); its guides keep still like the crown's, so they come before the tail's
  const crownNear = (p: P3): P3 => { let b = guides[0], d0 = 1e9; for (let i = 0; i < nCrown; i += 2) { const d = Math.hypot(...add(guides[i].root, p, -1)); if (d < d0 && guides[i].root[0] * p[0] >= 0) { d0 = d; b = guides[i]; } } return unit(add(b.p[3], b.p[0], -1)); };
  const soft = fuzz(kafa, dice(seed + 7300), nCrown, { inside, combed: crownNear, curve: (k) => curve(k), kind: KIND.baby, darkAt }); guides.push(...soft.guides); strands.push(...soft.strands);

  // --- tail guides: each is one thick strand of hair with its own wave
  // Neighbours wave together: some seventeen big locks, each a handful of guides. If every guide had its own wave the tail would look crimped.
  const locks = Array.from({ length: 19 }, (_, i) => { const a = i * 2.39996, d = Math.sqrt((i + 0.4) / 19); return { cx: Math.cos(a) * d, cz: Math.sin(a) * d, phase: 1.9 * Math.cos(a) * d + 1.3 * Math.sin(a) * d + 0.9 * bell(), wave: HAIR.wave[0] * (1 + 0.16 * bell()), swing: HAIR.wave[1] * (0.25 + 1.0 * r()), tone: 0.62 * bell(), x: 4 * bell(), y: 4 * bell(), z: 3.5 * bell() }; }), bigLock = (x: number, z: number): (typeof locks)[0] => locks.reduce((b, l) => ((l.cx - x) ** 2 + (l.cz - z) ** 2 < (b.cx - x) ** 2 + (b.cz - z) ** 2 ? l : b));
  const tailAt: { i: number; o: P3; share: number }[] = [], lockTone = new Map<number, number>();
  for (const [line, n, wide, deep, share] of [[TAIL, 66, 66, 25, 1], [INNER, 20, 60, 8, 1.1], [TOP[0], 19, 14, 15, 1.05], [TOP[1], 20, 21, 15, 1.45], [TOP[2], 17, 22, 12, 0.85], [TOP[3], 17, 23, 15, 0.8], [BELOW[0], 13, 15, 9, 0.85], [BELOW[1], 13, 13, 9, 0.8]] as [P3[], number, number, number, number][]) for (let j = 0; j < n; j++) {
    const a = j * 2.39996, d = Math.sqrt((j + 0.5) / n), big = bigLock(Math.cos(a) * d, Math.sin(a) * d), o: P3 = [Math.cos(a) * d, 0.35 * Math.sin(3 * a) * d, Math.sin(a) * d], cut = 0.82 + 0.18 * r(), knots = line.map((q, i): P3 => { const t = i / (line.length - 1), w = i === 0 ? 0 : (0.42 + 0.58 * smooth(0.04, 0.42, t)) * (1 - 0.24 * smooth(0.62, 1, t)), pull = PULL * smooth(0.06, 0.42, t), ox = o[0] + pull * (big.cx - o[0]), oz = o[2] + pull * (big.cz - o[2]); return add(i === 0 ? [q[0] + o[0] * BUNCH, q[1], q[2] + o[2] * BUNCH] : [q[0] + ox * wide * w, q[1] + o[1] * wide * w * (1 - pull), q[2] + oz * deep * w], [big.x + bell() * 1.7, big.y + bell() * 1.7, big.z + bell() * 1.7], smooth(0, 0.2, t)); });
    const smoothLine = curve(knots), ph = big.phase + 0.26 * bell(); tailAt.push({ i: guides.length, o, share }); lockTone.set(guides.length, big.tone + (line === INNER || BELOW.includes(line) ? 0.45 : 0)); guides.push({ kind: KIND.tail, root: knots[0], p: wavy(curve(smoothLine.slice(0, Math.ceil(POINTS * cut))), big.wave * (1 + 0.04 * bell()), big.swing * (0.85 + 0.3 * r()), ph), free: 1 });
  }

  /** Keeps a hanging lock off the skin of the face and neck. */
  const outside = (p: P3[], gap: number): P3[] => p.map((q, i) => { const d = add(q, MID, -1), l = Math.hypot(...d), t = i / (p.length - 1), skin = R(unit(d)), need = skin + gap * smooth(0.02, 0.14, t); return q[1] < -118 ? q : t < 0.06 ? add(MID, unit(d), skin + 0.6 + 40 * t) : l >= need ? q : add(MID, unit(d), need); });
  // --- loose locks, both sides
  const lockAt: { i: number; r: number; share: number }[] = [];
  for (const side of [1, -1]) for (const L of LOCKS) { const ph = 6.283 * r(); for (let j = 0; j < L.n; j++) {
    const a = 6.283 * r(), d = L.r * Math.sqrt(r()), grow = 1 + 0.5 * r(), line = L.line.map((q, i): P3 => { const t = i / (L.line.length - 1), w = d * (0.5 + 2.1 * t) * grow; const b = (j / L.n) * 6 /* roots side by side, not all in one spot */; return [side * (q[0] + Math.cos(a) * w + 3 * t * bell()), q[1] + 2 * bell() * t + 0.62 * b, q[2] + Math.sin(a) * w * 0.8 + 3 * t * bell() - 0.78 * b]; }), long = curve(curve(line).slice(0, Math.ceil(POINTS * (0.72 + 0.28 * r()))));
    lockAt.push({ i: guides.length, r: L.r, share: L.share / L.n }); guides.push({ kind: KIND.lock, root: long[0], p: outside(wavy(long, 46 * (1 + 0.16 * bell()), 2.2 * (0.6 + 0.7 * r()), ph + 0.9 * bell(), 0.2), 1.0), free: 1 });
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
  const ragged = (p: P3, f: number): number => { const u = 0.21 * p[0] + 40, i = Math.floor(u), h = (n: number): number => { const v = Math.sin(127.1 * n) * 43758.5; return v - Math.floor(v); }, e = f - 2.2 * (h(i) + smooth(0, 1, u - i) * (h(i + 1) - h(i))) * smooth(10, 40, p[2]); return Math.max(0.22 + 0.78 * smooth(-3, 8 - 4.5 * smooth(20, 45, p[2]), e), smooth(16, 5, Math.abs(p[0])) * smooth(1, 4, f)) * smooth(-3, 1, f); };
  const blend = (g: number[], w: number[], j: number): P3 => [0, 1, 2].map((e) => g.reduce((t, i, k) => t + w[k] * guides[i].p[j][e], 0)) as P3;
  /** 1 for hair that frames the face: it is lighter, and bends more. */ const drop = (p: P3, f: number): number => smooth(-5, 25, p[2]) * smooth(46, 8, f);
  /** On top, and most of all at the sides, lie locks that the sun has turned copper. */ const gold = (p: P3, layer: number, d: number): number => smooth(0.55, 0.80, layer) * (1 - smooth(0.26, 0.42, d)) * (0.40 + 0.60 * smooth(26, 58, Math.abs(p[0])));
  const N = HAIR.count, own = guides.map(() => 0.17 * bell()), /** neighbours share a tone, so locks can be told apart */ tone = (g: number): number => clamp(0.5 + own[g] + 0.32 * bell());
  const lockDice = (n: number): [number, number, number] => { const d = dice(n ^ 0x5bd1e995); d(); return [d(), d(), d()]; };
  for (let k = 0, tries = 0; k < N.crown + N.baby && tries < 400000; tries++) {
    const baby = k >= N.crown, seam = !baby && k % 50 === 0, q = seam ? pick(seamT, seamS) : pick(), f = inside(q.p); if (!baby && q.p[2] > 5 && Math.abs(q.p[0] - 0.7 * Math.sin(0.21 * f)) < (0.55 + 0.35 * smooth(26, 2, f)) * smooth(46, 26, f) * smooth(-1, 3, f) + 0.5 * bell() && r() > 0.09) continue; /* the parting: a pale line of skin, never quite straight, a few hairs grow in it */ const parts = Math.abs(q.p[0]) > 24 && q.p[1] > 62 && q.p[1] < 124 && q.p[2] > -28 && f > 6; /* there her hair divides, half of it up and half around the front: twice as much, or one sees through */ if (baby ? f < -3 || f > 8 : !seam && !(parts && r() < 0.85) && r() > ragged(q.p, f) * (Math.abs(q.p[0]) < 16 && f > 1 && f < 48 ? 1 : 0.62) /* thicker where it parts */ * (1 - 0.6 * smooth(12, 40, f) * (1 - smooth(56, 34, Math.abs(q.p[0])) * smooth(-25, 12, q.p[2]))) * (q.p[2] > 25 ? 1 : 0.62) /* hair from the hairline already covers what is further back */) continue;
    const beside = smooth(20, 9, Math.abs(q.p[0])) * smooth(2, 9, f) * smooth(50, 38, f) * smooth(0, 20, q.p[2]), slip = 6.5 * beside * bell(); /* it follows a guide a little ahead or behind, so neighbours cross instead of lying like a comb */ const n = near(add(q.p, [0, 0.78, -0.62], slip), f < 48 && q.p[2] > 0 ? (q.p[0] < 0 ? -1 : 1) : 0), o = add(q.p, blend(n.g, n.w, 0), -1); if (Math.hypot(...o) > 24) continue;
    const nape = smooth(6, -24, q.p[2]) * smooth(18, 2, f); /* behind the ears and at the neck the edge is fine, loose down */ const lock = Math.floor(q.p[0] / 2.4 + 0.35 * bell()) * 4096 + Math.floor(q.p[2] / 2.4 + 0.35 * bell()) * 64 + Math.floor(q.p[1] / 9), [la, lb, lc] = lockDice(lock), alone = r() < 0.40 + 0.55 * nape, layer = alone ? r() : clamp(0.62 * la + 0.38 * r()), long = 0.09 + 0.16 * r() * r(), a = n.w[0] / (n.w[0] + n.w[1]);
    /* its root is measured from exactly the guides it hangs on, or roots bunch up and leave bare skin between them */ const hang = { g: [n.g[0], n.g[1], n.g[0] + 1] as [number, number, number], w: [layer * a, layer * (1 - a), 1 - layer] as [number, number, number] };
    strands.push(baby ? { kind: KIND.baby, ...n, off: o, from: 0, to: long, thick: 30 + 24 * r(), frizz: 3 + 15 * r() * r(), deep: 0, tri: q.i, bary: q.b, points: 9, dark: darkAt(q.p), tone: tone(n.g[0]) - 0.6 * drop(q.p, f) }
      : { kind: KIND.crown, ...hang, off: add(q.p, blend(hang.g, hang.w, 0), -1), from: 0, to: r() < 0.05 ? 0.45 + 0.5 * r() : 1, thick: HAIR.thick * (0.75 + 0.5 * r()) * (r() < 0.07 ? 1.8 : 1) * (0.6 + 0.4 * smooth(-1, 9, f)) * (1 - 0.2 * nape) * (q.p[2] > 5 ? 1 - 0.25 * smooth(7, 1, Math.abs(q.p[0])) * smooth(44, 28, f) /* fine beside the parting, skin shows between them */ : 1), frizz: r() < 0.06 + 0.10 * nape + 0.30 * beside ? 3 + 6 * r() : (alone ? 0.8 + 4.2 * r() * r() : 1.4 + 6.4 * lb * lb) + 6 * r() * r() * smooth(12, 3, f) * smooth(10, 30, q.p[2]) /* the first ones over the forehead are never quite combed */, lock: alone ? undefined : lock & 0xffff, deep: 1 - layer, tri: q.i, bary: q.b, points: seam || (Math.abs(q.p[0]) < 11 && q.p[2] > 15 && f < 46) ? 15 /* these throw no shadow, pack.ts: the parting stays light */ : drop(q.p, f) > 0.4 ? 16 : layer < 0.4 ? 9 : 12 /* buried ones need less */, dark: darkAt(q.p) + 0.34 * drop(q.p, f) + 0.45 * smooth(28, -6, q.p[2]) * smooth(95, 35, f) /* what the sun never reaches */ - 1.35 * gold(q.p, layer, lc), tone: tone(n.g[0]) - 0.35 * gold(q.p, layer, lc) + (0.8 - 0.2 * drop(q.p, f)) * (lc - 0.5) - (r() < 0.05 ? 0.7 : 0) /* a red strand here and there, on top of the dark */ - 0.30 * drop(q.p, f) * smooth(20, 4, f) }); k++;
  }
  // --- strays: fine hairs that have come out of the combing. They stand a few millimetres off the rest, bend their own way and end in the air
  for (let k = 0, tries = 0; k < N.stray && tries < 40000; tries++) {
    const q = pick(), f = inside(q.p); if (f < 16) continue; const n = near(q.p, 0), out = unit(add(q.p, MID, -1)), up = 2 + 15 * r() * r(), from = 0.05 + 0.5 * r(), a = n.w[0] / (n.w[0] + n.w[1]);
    strands.push({ kind: KIND.crown, g: [n.g[0], n.g[1], n.g[0] + 1], w: [a, 1 - a, 0], off: add([3 * bell(), 3 * bell(), 3 * bell()], out, up), from, to: Math.min(0.86, from + 0.14 + 0.28 * r()), thick: 40 + 22 * r(), frizz: 3 + 8 * r(), deep: 0, tri: q.i, bary: q.b, points: 18, dark: Math.min(0, darkAt(q.p)) - 0.5, tone: 0.05 + 0.3 * bell() }); k++;
  }
  /** Fills guides of their own with strands. `wide`: how far from the guide a strand may sit, mm. */
  const fill = <L extends { i: number; share: number }>(kind: number, list: L[], count: number, points: number, wide: (l: L) => number, mixIn: (l: L) => Pick<Strand, 'g' | 'w'> = (l) => ({ g: [l.i, l.i, l.i], w: [1, 0, 0] })): void => {
    const all = list.reduce((t, l) => t + l.share, 0); let need = 0;
    for (const l of list) for (need += (count * l.share) / all; need >= 1; need--) {
      const m = Math.floor(THREADS * r()), [ma, mb, mc] = lockDice(9000 + THREADS * l.i + m), alone = kind !== KIND.tail || r() < 0.20, a = 6.283 * (alone ? r() : ma), b = Math.sqrt(alone ? r() : (m + 0.5) / THREADS), R0 = wide(l), s = alone ? 0 : 0.30, off: P3 = [Math.cos(a) * b * R0 + s * bell(), (r() - 0.5) * R0, Math.sin(a) * b * R0 + s * bell()];
      strands.push({ kind, ...mixIn(l), off, from: 0, to: 0.72 + 0.28 * Math.sqrt(r()), thick: HAIR.thick * (kind === KIND.tail ? 1.42 : 1) * (0.7 + 0.55 * r()), frizz: r() < (kind === KIND.tail ? 0.20 : 0.05) ? 3 + (kind === KIND.tail ? 13 : 9) * r() * r() : alone ? 0.5 + 1.8 * r() : 1.2 + 2.6 * mb, lock: alone ? undefined : (THREADS * l.i + m) & 0xffff, deep: clamp(1 - b), tri: tris[0], bary: [0.3, 0.3], points, tone: tone(l.i) + (lockTone.get(l.i) ?? 0) + (alone ? 0 : (kind === KIND.tail ? 1.7 : 0.6) * (mc - 0.5)) });
    }
  };
  // A strand of the tail borrows a little from two neighbours, so the bundles melt into each other instead of looking like ropes.
  const pals = new Map(tailAt.map((l) => [l.i, tailAt.filter((t) => t !== l && t.share === l.share).sort((a, b) => Math.hypot(...add(a.o, l.o, -1)) - Math.hypot(...add(b.o, l.o, -1))).slice(0, 2).map((t) => t.i)]));
  fill(KIND.tail, tailAt, N.tail, 34, () => 5.6, (l) => { const a = 0.26 * r() * r() * r(), b = 0.16 * r() * r() * r(), [p, q] = pals.get(l.i)!; return { g: [l.i, p, q], w: [1 - a - b, a, b] }; });
  fill(KIND.lock, lockAt, N.lock, 40, (l) => 0.7 + 0.5 * l.r);
  return { guides, strands };
}
