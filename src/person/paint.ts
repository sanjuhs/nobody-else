/**
 * HER COMPLEXION. The engine's skin map holds three numbers for every 2 mm of face: how much melanin, how much blood and how much oxygen in that blood.
 * It was measured on portraits of a man, beard shadow included. This paints a plain, even skin over most of it, then puts colour back
 * where blood really comes close to the surface: cheeks, nose, lips' edge, chin, lids and ears.
 *
 * Places are millimetres on the unrolled face (400 x 400, middle line at 200, eyes at 270, mouth at 196, chin at 150). Values are natural logarithms.
 */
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
