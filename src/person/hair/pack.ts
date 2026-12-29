/** Writes a groom into the engine's strand table (src/kil/kok.ts `Teller`), so that the engine draws her hair with the machinery it already has. */
import { KELIME, TUR, type Teller } from '../../kil/kok.ts';
import { BOLGELER, type Kafa } from '../../sozlesme/kafa.ts';
import { HER } from '../person.ts';
import { groom, inside, KIND, POINTS } from './groom.ts';

/** The type number long strands carry in the table; 0 to 5 are the engine's own. */ export const LONG = 6;
const clamp = (x: number, a: number, b: number): number => Math.min(b, Math.max(a, x));

export function longHair(kafa: Pick<Kafa, 'konum' | 'uv' | 'ucgen' | 'bolge'>, seed: number): Teller {
  const G = groom(kafa, seed), order = [KIND.crown, KIND.baby, KIND.tail, KIND.lock], S = order.flatMap((k) => G.strands.filter((s) => s.kind === k)), n = S.length, nodes = S.reduce((t, s) => t + s.points, 0);
  const tel = new Uint32Array(n * KELIME), half = new Float16Array(tel.buffer), nokta = new Uint32Array(nodes), parca = new Uint32Array(nodes - n), U = kafa.ucgen, uv = kafa.uv, un = (a: number, b: number): number => (Math.round(clamp(a, 0, 1) * 65535) | (Math.round(clamp(b, 0, 1) * 65535) << 16)) >>> 0;
  const kok = { sayi: n, uv: new Float32Array(2 * n), tur: new Uint8Array(n), cap: new Uint8Array(n), ak: new Uint8Array(n), ucgen: new Uint32Array(n), agirlik: new Float32Array(2 * n) };
  let state = (seed + 99) >>> 0; const dice = (): number => { state = (Math.imul(state, 1664525) + 1013904223) >>> 0; return state / 4294967296; }, { eumelanin, pheomelanin, spread } = HER.hair;
  let at = 0, seg = 0; S.forEach((s, i) => {
    const o = i * KELIME, f = 2 * o, t = 1 + spread * (2 * s.tone - 1); tel[o] = s.tri; tel[o + 1] = un(s.w[1], s.w[2]); tel[o + 2] = (s.g[0] | (s.g[1] << 16)) >>> 0; tel[o + 3] = (s.g[2] | (s.kind << 16) | (Math.round(clamp(s.deep, 0, 1) * 255) << 24)) >>> 0;
    half[f + 8] = s.to; half[f + 9] = s.thick / 2; half[f + 10] = s.off[0]; half[f + 11] = s.off[1]; half[f + 12] = Math.max(0.14, eumelanin * t * Math.exp((s.dark ?? 0) * ((s.dark ?? 0) > 0 ? 1.80 : 1))); half[f + 13] = pheomelanin * (0.75 + 0.5 * dice()) * (1 + 1.4 * clamp(0.35 - s.tone, 0, 1)) * Math.exp(-0.5 * Math.min(0, s.dark ?? 0) - 0.8 * Math.max(0, s.dark ?? 0)); tel[o + 7] = (LONG | (s.points << 8) | (Math.floor(dice() * 65536) << 16)) >>> 0; tel[o + 8] = at;
    half[f + 18] = s.off[2]; half[f + 19] = s.frizz; tel[o + 10] = Math.floor(dice() * 65535); half[f + 22] = s.from; half[f + 23] = 0; if (s.lock !== undefined) tel[o + 11] = ((tel[o + 11] & 0xffff) | ((1 + (s.lock % 65535)) << 16)) >>> 0; /* strands of one lock share their dice */
    for (let e = 0; e < s.points; e++) { if (e < s.points - 1) parca[seg++] = at; nokta[at++] = (i | (e << 20) | (s.points << 26)) >>> 0; }
    const [b1, b2] = s.bary, onHead = s.kind === KIND.crown; for (let e = 0; e < 2; e++) kok.uv[2 * i + e] = (1 - b1 - b2) * uv[2 * U[3 * s.tri] + e] + b1 * uv[2 * U[3 * s.tri + 1] + e] + b2 * uv[2 * U[3 * s.tri + 2] + e];
    kok.tur[i] = onHead ? TUR.sac : 7; kok.cap[i] = Math.min(255, Math.round(s.thick)); kok.ucgen[i] = s.tri; kok.agirlik[2 * i] = b1; kok.agirlik[2 * i + 1] = b2;
  });
  const guides = new Float32Array(G.guides.length * POINTS * 3); G.guides.forEach((g, i) => g.p.forEach((p, j) => guides.set([p[0] * 1e-3, p[1] * 1e-3, p[2] * 1e-3], 3 * (i * POINTS + j))));
  return { kok, tel, nokta, parca, guides: new Uint32Array(guides.buffer), free: Uint8Array.from(G.guides, (g) => g.free) };
}
/** How much hair lies over the scalp, as the skin shader wants it (src/kil/deri.ts `tau`): none at the hairline, all light gone a finger's width behind it. */
export function scalpShade(kafa: Pick<Kafa, 'konum' | 'uv' | 'ucgen' | 'bolge'>, size: number): Uint8Array<ArrayBuffer> {
  const map = new Uint8Array(4 * size * size), P = kafa.konum, U = kafa.ucgen, uv = kafa.uv, skip = new Set([BOLGELER.indexOf('kulak'), BOLGELER.indexOf('govde')]); for (let i = 0; i < map.length; i += 4) { map[i + 1] = 153; map[i + 2] = map[i + 3] = 128; }
  const shade = Float32Array.from({ length: P.length / 3 }, (_, v) => { const p: [number, number, number] = [1e3 * P[3 * v], 1e3 * P[3 * v + 1], 1e3 * P[3 * v + 2]], f = p[1] < -88 ? -1 : inside(p); return skip.has(kafa.bolge[v]) ? 0 : clamp((f - 4) / 13 + 0.24 * clamp((-22 - p[2]) / 12, 0, 1) * clamp((f + 22) / 22, 0, 1) ** 1.5 /* the nape darkens long before it is covered */, 0, 1); });
  /** The parting stays light: a line two millimetres wide, finer than the mesh, so it is worked out for every point of the map. */ const parting = (x: number, y: number, z: number): number => { if (Math.abs(x) > 14 || z < 0) return 1; const f = inside([x, y, z]); return clamp((Math.abs(x - 0.7 * Math.sin(0.21 * f)) - 1.5 + Math.max(0, 14 - z) * 0.2 + Math.max(0, f - 32) * 0.16) / 10, 0, 1); };
  const mm = (v: number, w: number, a: number, b: number, c: number, e: number): number => 1e3 * ((1 - v - w) * P[3 * a + e] + v * P[3 * b + e] + w * P[3 * c + e]);
  for (let t = 0; t < U.length; t += 3) { const [a, b, c] = [U[t], U[t + 1], U[t + 2]]; if (shade[a] + shade[b] + shade[c] <= 0) continue; const [ax, ay, bx, by, cx, cy] = [a, b, c].flatMap((v) => [uv[2 * v] * size - 0.5, uv[2 * v + 1] * size - 0.5]), A = (bx - ax) * (cy - ay) - (cx - ax) * (by - ay); if (Math.abs(A) < 1e-9) continue;
    for (let y = Math.max(0, Math.ceil(Math.min(ay, by, cy) - 0.5)); y <= Math.min(size - 1, Math.max(ay, by, cy) + 0.5); y++) for (let x = Math.max(0, Math.ceil(Math.min(ax, bx, cx) - 0.5)); x <= Math.min(size - 1, Math.max(ax, bx, cx) + 0.5); x++) { const v = ((x - ax) * (cy - ay) - (cx - ax) * (y - ay)) / A, w = ((bx - ax) * (y - ay) - (x - ax) * (by - ay)) / A; if (v < -0.3 || w < -0.3 || v + w > 1.3) continue; const px = mm(v, w, a, b, c, 0), py = mm(v, w, a, b, c, 1), pz = mm(v, w, a, b, c, 2), open = parting(px, py, pz), s = (pz > 20 ? /* over the forehead the mesh is too coarse for it, too */ clamp((inside([px, py, pz]) - 3.5) / 13, 0, 1) : clamp((1 - v - w) * shade[a] + v * shade[b] + w * shade[c], 0, 1)) * open, o = 4 * (y * size + x); map[o] = Math.max(map[o], Math.round(255 * s * s * (3 - 2 * s))); map[o + 1] = Math.round(153 - 143 * open); /* how much light reaches the skin: hardly any under hair, all of it on the parting */ } }
  return map;
}
/** Rows of the strands that stand in for all of them in the shadow maps. */
export function shadowStrands(tel: Uint32Array, n: number): Uint32Array<ArrayBuffer> {
  /** The extra hairs along the parting (15 points each, groom.ts) throw no shadow of their own: every strand here stands for forty. */ const casts = (i: number): boolean => (tel[i * KELIME + 7] & 255) === LONG && ((tel[i * KELIME + 7] >>> 8) & 255) !== 15;
  const want = [950, 1050, 400, 0], have = [0, 0, 0, 0], out: number[] = []; for (let i = 0; i < n; i++) if (casts(i)) { const k = (tel[i * KELIME + 3] >>> 16) & 255; have[k]++; }
  const step = want.map((w, k) => Math.max(1, have[k] / Math.max(w, 1))), next = [0, 0, 0, 0], seen = [0, 0, 0, 0]; for (let i = 0; i < n; i++) if (casts(i)) { const k = (tel[i * KELIME + 3] >>> 16) & 255; if (want[k] && seen[k] >= next[k]) { out.push(i); next[k] += step[k]; } seen[k]++; }
  return new Uint32Array(out);
}
