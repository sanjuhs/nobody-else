/**
 * THE SHAPE OF HER HAND: soft solids around the bones, melted together, and the skin found where they end. Nothing here comes from a model file.
 * Built once, in the hand finder's worker, when the camera is switched on.
 */
import { add, BACK, BONES, cross, dot, ELBOW, JOINTS, type P3, THICK, unit, UPPER, UPPER_LONG } from './bones.ts';

export interface HandMesh { /** 12 numbers a corner: place, normal (mm), along the finger from its nearest joint, back (+1) or palm (-1), nail across and along, then bones and weights packed four to a word */ corners: Float32Array<ArrayBuffer>; index: Uint32Array<ArrayBuffer> }
const STEP = 1.6, BLOCK = 8, smooth = (a: number, b: number, x: number): number => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const melt = (a: number, b: number, k: number): number => { const h = Math.max(0, k - Math.abs(a - b)) / k; return Math.min(a, b) - (h * h * k) / 4; };
/** A rod from a to b whose thickness changes on the way. */ interface Rod { a: P3; d: P3; l2: number; r0: number; r1: number }
const rod = (a: P3, b: P3, r0: number, r1: number): Rod => { const d = add(b, a, -1); return { a, d, l2: dot(d, d), r0, r1 }; };
const off = (q: Rod, x: number, y: number, z: number): number => { x -= q.a[0]; y -= q.a[1]; z -= q.a[2]; const t = Math.min(1, Math.max(0, (x * q.d[0] + y * q.d[1] + z * q.d[2]) / q.l2)); x -= t * q.d[0]; y -= t * q.d[1]; z -= t * q.d[2]; return Math.sqrt(x * x + y * y + z * z) - q.r0 - t * (q.r1 - q.r0); };
const mid = (a: P3, b: P3, t: number): P3 => add(a, add(b, a, -1), t);

/** Thickness along a finger: knuckle, belly, joint, belly, joint, pad, end. */ const ROUND = [9.3, 8.75, 8.35, 7.95, 7.45, 7.4, 5.8];
/** Every finger as a chain of rods; its bellies hang a little to the palm side. */
const CHAINS: Rod[][] = [0, 1, 2, 3, 4].map((f) => {
  const w = THICK[f], j = [1, 2, 3, 4].map((k) => JOINTS[4 * f + k]), back = [0, 1, 2].map((k) => BACK[2 + 3 * f + k]), R = f ? ROUND : [13.2, 11.6, 9.4, 9.0, 8.5, 8.9, 6.5], o: Rod[] = [];
  for (let k = 0; k < 3; k++) { const last = k === 2, a = j[k], b = last ? add(j[3], unit(add(j[3], j[2], -1)), -5.9 * w) : j[k + 1], m = add(mid(a, b, last ? 0.55 : 0.48), back[k], last ? -1.5 : -0.9); o.push(rod(a, m, R[2 * k] * w, R[2 * k + 1] * w), rod(m, b, R[2 * k + 1] * w, R[2 * k + 2] * w)); } return o;
});
const J = JOINTS, PALM: [Rod, number][] = [
  ...[[9, 24], [2, 3.5], [-6, -15], [-13, -31.5]].map(([x], i): [Rod, number] => { const k = J[5 + 4 * i]; return [rod([x, 10, -1], [k[0] * 0.98, k[1] - 3, k[2] - 1.5], 11.5, 10.4 - 0.5 * i), 9]; }),
  /* the ball of the thumb, the ball of the little finger */ [rod([13, 16, -8], [31, 41, -14], 11.5, 11.5), 14], [rod([-13, 16, -6.5], [-25, 50, -8], 11.5, 9.5), 14],
  /* the fold of skin from thumb to index finger */ [rod([32, 44, -11], [26, 68, -4], 6.5, 6), 16], /* the pads under the fingers */ [rod([20, 76, -7], [-24, 68, -8], 7.5, 7), 10],
  /* knuckles */ ...[0, 1, 2, 3].map((i): [Rod, number] => { const k = J[5 + 4 * i]; return [rod(add(k, [0, -3, 2.6]), add(k, [0, 3, 2.4]), 7.4 - 0.5 * i, 7.2 - 0.5 * i), 6]; }),
];
/** Between two fingers the skin reaches a good way up. */ const WEBS: Rod[] = [1, 2, 3].map((f) => { const a = J[4 * f + 1], b = J[4 * f + 5], at = (p: P3, q: P3): P3 => add(mid(p, q, 0.34), [0, 0, -3.4]); return rod(at(a, J[4 * f + 2]), at(b, J[4 * f + 6]), 5.2, 5); });
/** Half width and half depth of the forearm: distance below the wrist, x, z. */ const ARM = [[-30, 25.5, 16.5], [0, 25, 16.8], [22, 24.4, 17.6], [60, 26.5, 20.5], [110, 31.5, 26], [165, 36.5, 32], [215, 38, 35], [260, 38, 36]];
/** Her sleeve comes down to here, mm below the wrist: a snug cuff, then cloth that bunches a little above it. */ const CUFF = 32, sleeve = (s: number, x: number, z: number): number => { if (s < CUFF - 1) return 0; const a = Math.atan2(z, x), full = smooth(CUFF + 15, CUFF + 34, s), wave = Math.sin(0.21 * s + 1.3 * Math.sin(a + 0.6) + 0.5 * Math.sin(2 * a)) + 0.5 * Math.sin(0.37 * s - 1.7 * Math.sin(a - 0.9)); return 2.1 * smooth(CUFF - 1, CUFF + 0.8, s) + full * (2.8 + 2.2 * wave * (1 - 0.55 * smooth(90, 190, s))); };
function arm(x: number, y: number, z: number): number {
  const s = Math.min(259, Math.max(-29, -y)); let i = 0; while (ARM[i + 1][0] < s) i++; const t = smooth(0, 1, (s - ARM[i][0]) / (ARM[i + 1][0] - ARM[i][0])), tip = Math.sqrt(Math.max(0.02, 1 - Math.max(0, (s - 196) / 54) ** 2)) /* the elbow is round */, a = tip * (ARM[i][1] + t * (ARM[i + 1][1] - ARM[i][1])), b = tip * (ARM[i][2] + t * (ARM[i + 1][2] - ARM[i][2]));
  const u = x / a, v = (z + 1.5) / b, k = Math.sqrt(u * u + v * v), g = Math.sqrt((u / a) ** 2 + (v / b) ** 2) / (k || 1) || 1 / b; const d = Math.max((k - 1) / g - sleeve(s, x, z), -y - 250), over = y - 4; return over > 0 ? Math.hypot(Math.max(0, d + 9), over) - 9 : d;
}
/** Distance to one finger alone. */ const finger = (f: number, x: number, y: number, z: number): number => { let d = 1e9; for (const q of CHAINS[f]) d = Math.min(d, off(q, x, y, z)); return d; }; // no melting here: it would swell every joint
/** Distance to the hand without its fingers. */ function palm(x: number, y: number, z: number): number { let d = off(PALM[0][0], x, y, z); for (const [q, k] of PALM) d = melt(d, off(q, x, y, z), k); d = melt(d, arm(x, y, z), 22); const c = Math.hypot(Math.max(0, Math.abs(x + 2) - 21), Math.max(0, Math.abs(y - 44) - 32), Math.max(0, Math.abs(z + 2.5) - 4)) - 6.5; d = melt(d, c, 8); for (const q of WEBS) d = melt(d, off(q, x, y, z), 5); return d; }
/** Distance to the skin. */
export function hand(x: number, y: number, z: number): number { let d = palm(x, y, z); if (y > -20) for (let f = 0; f < 5; f++) { const q = finger(f, x, y, z); if (q < 14) d = q < d - 7 ? q : melt(d, q, f ? 6 - 4.6 * smooth(6, 26, y - J[4 * f + 1][1]) : 9); } return d; }

/** The nail: across -1 to 1, along 0 (root) to 1 (edge); 9 where there is none. */
function nail(f: number, p: P3): [number, number] {
  const a = J[4 * f + 3], b = J[4 * f + 4], d = unit(add(b, a, -1)), n = BACK[4 + 3 * f], s = cross(d, n), q = add(p, b, -1), w = 5.5 * THICK[f] * (f ? 1 : 1.12), u = dot(q, s) / w, long = (f ? 12.2 : 14) * THICK[f], v = (dot(q, d) + long + 1.2) / long; return dot(q, n) > -1.5 && Math.abs(u) < 1.6 && v > -0.6 && v < 1.6 ? [u, v] : [9, 9];
}
export function handMesh(): HandMesh {
  const lo: P3 = [-52, -246, -46], n: P3 = [Math.ceil(134 / STEP / BLOCK) * BLOCK, Math.ceil(450 / STEP / BLOCK) * BLOCK, Math.ceil(88 / STEP / BLOCK) * BLOCK], [nx, ny, nz] = n, sx = nx + 1, sy = ny + 1, D = new Float32Array(sx * sy * (nz + 1)).fill(9), at = (i: number, j: number, k: number): number => i + sx * (j + sy * k), X = (i: number): number => lo[0] + STEP * i, Y = (j: number): number => lo[1] + STEP * j, Z = (k: number): number => lo[2] + STEP * k;
  const blocks: P3[] = [], reach = (BLOCK * STEP * Math.sqrt(3)) / 2 + 5; for (let k = 0; k < nz; k += BLOCK) for (let j = 0; j < ny; j += BLOCK) for (let i = 0; i < nx; i += BLOCK) if (Math.abs(hand(X(i + BLOCK / 2), Y(j + BLOCK / 2), Z(k + BLOCK / 2))) < reach) blocks.push([i, j, k]);
  for (const [i0, j0, k0] of blocks) for (let k = k0; k <= k0 + BLOCK; k++) for (let j = j0; j <= j0 + BLOCK; j++) for (let i = i0; i <= i0 + BLOCK; i++) { const o = at(i, j, k); if (D[o] === 9) D[o] = hand(X(i), Y(j), Z(k)); }
  const id = new Int32Array(sx * sy * (nz + 1)).fill(-1), P: P3[] = [], index: number[] = [], E = [[0, 0, 0], [1, 0, 0], [0, 1, 0], [1, 1, 0], [0, 0, 1], [1, 0, 1], [0, 1, 1], [1, 1, 1]], EDGE = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]];
  for (const [i0, j0, k0] of blocks) for (let k = k0; k < k0 + BLOCK; k++) for (let j = j0; j < j0 + BLOCK; j++) for (let i = i0; i < i0 + BLOCK; i++) {
    const v = E.map(([a, b, c]) => D[at(i + a, j + b, k + c)]), low = v.some((q) => q < 0); if (!low || v.every((q) => q < 0)) continue; const s: P3 = [0, 0, 0]; let m = 0; for (const [a, b] of EDGE) if (v[a] < 0 !== v[b] < 0) { const t = v[a] / (v[a] - v[b]); for (let c = 0; c < 3; c++) s[c] += E[a][c] + t * (E[b][c] - E[a][c]); m++; } id[at(i, j, k)] = P.length; P.push([X(i + s[0] / m), Y(j + s[1] / m), Z(k + s[2] / m)]);
  }
  const quad = (a: number, b: number, c: number, d: number, turn: boolean): void => { if (a < 0 || b < 0 || c < 0 || d < 0) return; if (turn) index.push(a, c, b, b, c, d); else index.push(a, b, c, b, d, c); };
  for (const [i0, j0, k0] of blocks) for (let k = k0; k < k0 + BLOCK; k++) for (let j = j0; j < j0 + BLOCK; j++) for (let i = i0; i < i0 + BLOCK; i++) { const a = D[at(i, j, k)] < 0; if (i < nx && j && k && a !== D[at(i + 1, j, k)] < 0) quad(id[at(i, j - 1, k - 1)], id[at(i, j, k - 1)], id[at(i, j - 1, k)], id[at(i, j, k)], !a); if (j < ny && i && k && a !== D[at(i, j + 1, k)] < 0) quad(id[at(i - 1, j, k - 1)], id[at(i, j, k - 1)], id[at(i - 1, j, k)], id[at(i, j, k)], a); if (k < nz && i && j && a !== D[at(i, j, k + 1)] < 0) quad(id[at(i - 1, j - 1, k)], id[at(i, j - 1, k)], id[at(i - 1, j, k)], id[at(i, j, k)], !a); }
  // --- corners: on the skin exactly, with their normals, bones and marks
  const corners = new Float32Array(12 * P.length), words = new Uint32Array(corners.buffer), slope = (p: P3, e: number): P3 => unit([hand(p[0] + e, p[1], p[2]) - hand(p[0] - e, p[1], p[2]), hand(p[0], p[1] + e, p[2]) - hand(p[0], p[1] - e, p[2]), hand(p[0], p[1], p[2] + e) - hand(p[0], p[1], p[2] - e)]);
  P.forEach((p0, o) => {
    let p = p0; const n0 = slope(p, 0.4); p = add(p, n0, -Math.max(-1.5, Math.min(1.5, hand(...p)))); const N = slope(p, 0.7), w = new Float64Array(BONES.length); let along = 40, face = Math.sign(N[2]) * Math.min(1, Math.abs(N[2]) * 1.3), nu = 9, nv = 9;
    let f = -1, near = 1e9; if (p[1] > 4) for (let k = 0; k < 5; k++) { const q = finger(k, ...p); if (q < near) { near = q; f = k; } }
    let /* how much of it belongs to the finger */ mine = 0; if (f >= 0) { const a = J[4 * f + 1], d = unit(add(J[4 * f + 2], a, -1)), t = dot(add(p, a, -1), d); mine = f ? smooth(-9, 10, t + 1.5 * BACK[2 + 3 * f][2] * Math.sign(N[2])) * smooth(5, 1, near) : smooth(-6, 26, t) * smooth(14, 2, near);
      /* a point between two fingers follows both */ let other = 1e9, g = -1; for (let k = 0; k < 5; k++) if (k !== f) { const q = finger(k, ...p); if (q < other) { other = q; g = k; } } const share = f && g > 0 ? 0.5 * smooth(5, 0, other - near) * smooth(26, 14, t) : 0;
      for (const [k, part] of [[f, mine * (1 - share)], [g, mine * share]]) { if (part <= 0) continue; let left = part; for (let b = 1; b < 3; b++) { const c = J[4 * k + 1 + b], back = add(c, J[4 * k + b], -1), ahead = add(J[4 * k + 2 + b], c, -1), dir = unit(add(unit(back), unit(ahead))), s = dot(add(p, c, -1), dir), over = smooth(-5.5, 5.5, s); w[2 + 3 * k + b - 1] += left * (1 - over); left *= over; if (k === f && Math.abs(s) < Math.abs(along)) along = s; } w[2 + 3 * k + 2] += left; if (k === f && Math.abs(t) < Math.abs(along)) along = t; }
      [nu, nv] = nail(f, p); const b = 2 + 3 * f + (along > 0 || mine < 0.5 ? 0 : 0); face = Math.max(-1, Math.min(1, 1.3 * dot(N, BACK[b])));
    }
    const wrist = smooth(-20, 14, p[1]); w[1] += (1 - mine) * wrist; w[0] += (1 - mine) * (1 - wrist);
    const best = [...w.keys()].sort((a, b) => w[b] - w[a]).slice(0, 4), sum = best.reduce((t, b) => t + w[b], 0); corners.set([...p, ...N, along, face, nu, nv], 12 * o); let rest = 255, bones = 0, share = 0; best.forEach((b, i) => { const v = i === 3 ? 0 : Math.min(rest, Math.round((255 * w[b]) / sum)); bones |= b << (8 * i); share |= v << (8 * i); rest -= v; }); share += rest; words[12 * o + 10] = bones >>> 0; words[12 * o + 11] = share >>> 0;
  });
  // --- the upper arm: a sleeve with round ends, a few soft folds near the elbow
  const R = 46, C = 40, tube = new Float32Array(12 * (R + 1) * C), bits = new Uint32Array(tube.buffer), first = P.length, place = (i: number, j: number): P3 => { const t = -0.13 + (1.2 * i) / R, a = (2 * Math.PI * j) / C, end = t < 0 ? Math.sqrt(Math.max(0, 1 - (t / 0.13) ** 2)) : t > 1 ? Math.sqrt(Math.max(0, 1 - ((t - 1) / 0.07) ** 2)) : 1, fold = smooth(0.62, 0.05, t) * (1.6 * Math.sin(21 * t + 1.4 * Math.sin(a + 0.4)) + 0.8 * Math.sin(37 * t - 1.6 * Math.sin(a - 1.1))), r = end * (37.5 + 3.5 * Math.max(0, t) + fold); return [r * Math.cos(a), UPPER + UPPER_LONG * t, 0.94 * r * Math.sin(a)]; };
  for (let i = 0; i <= R; i++) for (let j = 0; j < C; j++) { const p = place(i, j), u = add(place(Math.min(R, i + 1), j), place(Math.max(0, i - 1), j), -1), v = add(place(i, j + 1), place(i, j - 1), -1), n = i % R ? unit(cross(u, v)) : ([0, i ? 1 : -1, 0] as P3), o = 12 * (i * C + j), s = i % R && n[0] * p[0] + n[2] * p[2] < 0 ? -1 : 1; tube.set([...p, s * n[0], s * n[1], s * n[2], 40, 0, 9, 9], o); bits[o + 10] = 17; bits[o + 11] = 255; if (i < R) { const a = first + i * C + j, b = first + i * C + ((j + 1) % C); index.push(a, a + C, b, b, a + C, b + C); } }
  const both = new Float32Array(corners.length + tube.length), words2 = new Uint32Array(both.buffer); words2.set(words); words2.set(bits, corners.length);
  return { corners: both, index: new Uint32Array(index) };
}
export { ELBOW };
