/**
 * HER COMPLEXION. The engine's skin map holds three numbers for every 2 mm of face: how much melanin, how much blood and how much oxygen in that blood.
 * It was measured on portraits of a man, beard shadow included. At 24 it is replaced by her own tone and freckles, measured on her portraits (complexion.ts). At 8 and 90 this paints a plain, even skin over most of it, then puts colour back
 * where blood really comes close to the surface: cheeks, nose, lips' edge, chin, lids and ears.
 *
 * Places are millimetres on the unrolled face (400 x 400, middle line at 200, eyes at 270, mouth at 196, chin at 150). Values are natural logarithms.
 */
import { FRECKLES, GRID, LIPS, TONE } from './complexion.ts';
import { HER } from './person.ts';

const LETTERS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/', CODE = /* @__PURE__ */ (() => { const c = new Uint8Array(128); for (let i = 0; i < 64; i++) c[LETTERS.charCodeAt(i)] = i; return c; })();
const smooth = (a: number, b: number, x: number): number => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
/** Her measured tone at a place on the unrolled skin (mm): what to add to the logarithm of melanin and of blood. */
export function toneAt(x: number, y: number): [number, number] {
  const { nx, ny, y0, step, limit } = GRID, a = Math.min(nx - 1.001, Math.abs(x - 200) / step), b = Math.max(0, Math.min(ny - 1.001, (y - y0) / step)), i = Math.floor(a), j = Math.floor(b), u = a - i, v = b - j;
  const at = (p: number, q: number, c: number): number => (CODE[TONE.charCodeAt(2 * (q * nx + p) + c)] / 63) * 2 * limit - limit;
  return [0, 1].map((c) => (at(i, j, c) * (1 - u) + at(i + 1, j, c) * u) * (1 - v) + (at(i, j + 1, c) * (1 - u) + at(i + 1, j + 1, c) * u) * v) as [number, number];
}
/** Height of the edge of the lips, mm on the unrolled skin, `x` mm from the middle. */
const lipEdge = (t: readonly number[], x: number): number => { const p = Math.min(t.length - 1.001, (x / LIPS.half) * (t.length - 1)), i = Math.floor(p); return t[i] + (t[i + 1] - t[i]) * (p - i); };
/** Her own tile, n x n over `box` of the unrolled skin: melanin and blood of the freckles (128 = none, 100 steps per unit of logarithm) and, in the last channel, the red of the lips. `metric`: how the unrolled skin is stretched, so that a freckle stays round on the face. */
export function* drawHer(tile: Uint8Array, n: number, box: readonly number[], metric: Uint8Array, m: number): Generator<undefined, void, undefined> {
  new Uint32Array(tile.buffer).fill(0x00808080); const k = n / (400 * box[2]), code = (i: number): number => CODE[FRECKLES.charCodeAt(i)];
  for (let i = 0; i + 4 < FRECKLES.length; i += 5) {
    const x = ((code(i) * 64 + code(i + 1)) / 4095) * n, y = ((code(i + 2) * 64 + code(i + 3)) / 4095) * n, q = code(i + 4), r = (0.36 + 0.2 * (q >> 3)) * HER.freckles.size, strength = (0.08 + 0.074 * (q & 7)) * HER.freckles.strength;
    const o = 4 * (Math.min(m - 1, Math.floor((box[1] + (y / n) * box[3]) * m)) * m + Math.min(m - 1, Math.floor((box[0] + (x / n) * box[2]) * m))), a = (metric[o] / 255) * 3 || 1, b = (metric[o + 1] / 255) * 3 - 1.5, c = (metric[o + 2] / 255) * 3 || 1, R = Math.min(5 * r, (1.7 * r) / Math.max(0.3, Math.min(a, c) - Math.abs(b))) * k;
    for (let v = Math.max(0, Math.floor(y - R)); v <= Math.min(n - 1, y + R); v++) for (let u = Math.max(0, Math.floor(x - R)); u <= Math.min(n - 1, x + R); u++) {
      const X = (u + 0.5 - x) / k, Y = (v + 0.5 - y) / k, p = a * X + b * Y, h = b * X + c * Y, turn = Math.atan2(h, p), d = (Math.hypot(p, h) / r) * (1 + 0.13 * Math.sin(2 * turn + i) + 0.13 * Math.sin(3 * turn + 2.3 * i)) /* no freckle is a round dot */, w = strength * (1 - smooth(0.35, 1.6, d)); if (w < 0.004) continue;
      const t = 4 * (v * n + u); tile[t] = Math.min(255, tile[t] + 100 * w * 0.82); tile[t + 1] = Math.min(255, tile[t + 1] + 100 * w * 1.70);
    }
    if (i % 1000 === 0) yield;
  }
  for (let v = 0; v < n; v++) { const y = 400 * (box[1] + ((v + 0.5) / n) * box[3]); if (y < 160 || y > 220) continue; for (let u = 0; u < n; u++) { const x = Math.abs(400 * (box[0] + ((u + 0.5) / n) * box[2]) - 200); if (x > LIPS.half + 3) continue; tile[4 * (v * n + u) + 3] = Math.round(255 * smooth(-0.85, 0.45, lipEdge(LIPS.top, x) - y) * smooth(-0.95, 0.6, y - lipEdge(LIPS.bottom, x)) * smooth(-1.3, 0.9, LIPS.half - x)); } if (!(v & 31)) yield; }
}

type Range = readonly (readonly [number, number])[];
interface Dab { name: string; at: readonly [number, number]; reach: readonly [number, number]; melanin?: number; blood?: number; oxygen?: number }

/** Skin without any dabs. */ const PLAIN = [-3.86, -3.24, 0.64] as const;
/** How much of the measured map is painted over at 8, 24 and 90, and how much of its fine mottling stays. */ const COVER = [0.75, 0.94, 0.5] as const, MOTTLE = 0.3;
export const DABS: readonly Dab[] = [
  { name: 'cheek', at: [55, 228], reach: [26, 20], blood: 0.42, oxygen: 0.06 },
  { name: 'cheek, low', at: [66, 206], reach: [26, 20], blood: 0.16 },
  { name: 'nose', at: [0, 236], reach: [13, 14], blood: 0.30 },
  { name: 'nose wing', at: [23, 226], reach: [8, 10], blood: 0.26 },
  { name: 'around the mouth', at: [16, 206], reach: [16, 7], blood: 0.12 },
  { name: 'chin', at: [0, 160], reach: [18, 12], blood: 0.18 },
  { name: 'lid', at: [40, 280], reach: [15, 6], melanin: 0.10, blood: 0.20 },
  { name: 'under the eye', at: [38, 257], reach: [13, 5], blood: 0.08, oxygen: -0.10 },
  { name: 'forehead', at: [0, 330], reach: [50, 26], melanin: 0.06, blood: 0.06 },
  { name: 'ear', at: [145, 252], reach: [16, 30], blood: 0.34 },
];

/** `map`: four numbers per cell, scaled to 0–255 over `range`; `box`: the part of the unrolled face it covers. */
export function* paintHer(age: 0 | 1 | 2, map: Float32Array, nx: number, ny: number, box: readonly number[], range: Range): Generator<undefined, void, undefined> {
  if (age === 1) { for (let j = 0; j < ny; j++) { for (let i = 0; i < nx; i++) { const t = toneAt((box[0] + ((i + 0.5) / nx) * box[2]) * 400, (box[1] + ((j + 0.5) / ny) * box[3]) * 400), v = [Math.log(HER.skin.tan) + t[0], Math.log(HER.skin.flush) + t[1], HER.skin.oxygen]; for (let c = 0; c < 3; c++) map[4 * (j * nx + i) + c] = Math.max(0, Math.min(255, ((v[c] - range[c][0]) / (range[c][1] - range[c][0])) * 255)); } if (!(j & 15)) yield; } return; }
  const n = nx * ny, cover = COVER[age];
  for (let c = 0; c < 3; c++) {
    const [lo, hi] = range[c], unit = 255 / (hi - lo), key = (['melanin', 'blood', 'oxygen'] as const)[c];
    // The mottling is what is left of the measured map after its broad patches are taken out.
    let soft = Float32Array.from({ length: n }, (_, i) => map[4 * i + c]);
    for (const [dx, dy] of [[1, 0], [0, 1]]) { const out = new Float32Array(n); for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { let s = 0, w = 0; for (let q = -6; q <= 6; q++) { const x = i + q * dx, y = j + q * dy; if (x < 0 || y < 0 || x >= nx || y >= ny) continue; const g = Math.exp(-0.5 * (q / 2.6) ** 2); s += g * soft[y * nx + x]; w += g; } out[j * nx + i] = s / w; } soft = out; yield; }
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
      const x = Math.abs((box[0] + ((i + 0.5) / nx) * box[2]) * 400 - 200), y = (box[1] + ((j + 0.5) / ny) * box[3]) * 400, k = 4 * (j * nx + i) + c;
      let v: number = PLAIN[c]; for (const d of DABS) { const a = d[key]; if (a) v += a * Math.exp(-(((x - d.at[0]) / d.reach[0]) ** 2) - ((y - d.at[1]) / d.reach[1]) ** 2); }
      const grain = Math.max(-0.3, Math.min(0.3, (map[k] - soft[j * nx + i]) / unit));
      map[k] += cover * ((v - lo + (c < 2 ? MOTTLE * grain : 0)) * unit - map[k]);
    }
    yield;
  }
}
