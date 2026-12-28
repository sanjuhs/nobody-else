/**
 * HER SHAPE. The engine knows one head at four ages. She is that template pushed into another person by a short list of clay strokes.
 *
 * A stroke is a soft ellipsoid: where it is, how far it reaches and which way it pushes, all in millimetres.
 *   +x her left, +y up, +z towards you. The origin is midway between the ear holes.
 * Strokes are mirrored, so only the left side is written down. They are all measured on the untouched head and then added up,
 * which means their order does not matter and any one of them can be changed on its own.
 *
 * The same function runs on all four ages. The age slider, the soft body and the hair roots therefore keep agreeing with each other.
 */
export type Vec3 = readonly [number, number, number];
export interface Stroke { name: string; at: Vec3; reach: Vec3; push: Vec3 }

export const STROKES: readonly Stroke[] = [
  // Forehead and brow: the ridge over the eyes goes back, the forehead becomes rounder and more upright.
  { name: 'glabella', at: [0, 40, 105], reach: [15, 13, 22], push: [0, 0, -4.6] },
  { name: 'brow ridge', at: [29, 39, 96], reach: [18, 10, 20], push: [0, 1.6, -4.6] },
  { name: 'outer brow', at: [51, 33, 79], reach: [13, 11, 18], push: [-3, 1.6, -2.2] },
  { name: 'forehead', at: [0, 70, 96], reach: [30, 22, 30], push: [0, 0, 3.4] },
  { name: 'forehead corner', at: [46, 66, 66], reach: [18, 20, 26], push: [-3, 0, -2] },
  { name: 'temple', at: [62, 34, 52], reach: [18, 26, 28], push: [-2.2, 0, 0] },

  // Nose: lower bridge, shorter and slightly raised tip, narrower wings.
  { name: 'nose bridge', at: [0, 2, 111], reach: [12, 16, 18], push: [0, 0, -3.2] },
  { name: 'nose bridge width', at: [10, 4, 99], reach: [8, 18, 14], push: [-2.2, 0, -0.4] },
  { name: 'nose tip', at: [0, -19, 124], reach: [13, 11, 16], push: [0, 2.4, -5] },
  { name: 'nose tip width', at: [10, -19, 116], reach: [8, 10, 14], push: [-3.6, 0.6, 0] },
  { name: 'nose wing', at: [18, -22, 98], reach: [9, 12, 16], push: [-6, 2.2, -0.8] },
  { name: 'nose base', at: [0, -30, 109], reach: [13, 7, 13], push: [0, 3.4, -1.2] },

  // Mouth: shorter upper lip, fuller lips, narrower mouth.
  { name: 'mouth', at: [0, -52, 100], reach: [36, 17, 34], push: [0, 2.6, 0] },
  { name: 'upper lip', at: [0, -47, 107], reach: [18, 5.5, 14], push: [0, 2.9, 2.4] },
  { name: 'cupid bow', at: [6, -44, 108], reach: [5, 4, 12], push: [0, 0.8, 0.7] },
  { name: 'lower lip', at: [0, -59.5, 104], reach: [17, 5.5, 14], push: [0, -2.2, 3.2] },
  { name: 'mouth corner', at: [28, -55, 88], reach: [9, 10, 15], push: [-2.6, 0.9, 0.9] },
  { name: 'under the lower lip', at: [0, -70, 101], reach: [16, 5, 14], push: [0, 0, -1.4] },

  // Chin: a little shorter and further back. The jaw is not done with strokes, see TAPER.
  { name: 'chin', at: [0, -90, 101], reach: [20, 15, 24], push: [0, 3.4, -3] },

  // Cheeks: height over the cheekbone, softness in front, less width at the arch and below it.
  { name: 'cheekbone', at: [47, -4, 82], reach: [15, 12, 18], push: [0.4, 1.8, 2.4] },
  { name: 'cheek', at: [35, -24, 92], reach: [14, 14, 18], push: [0, 1, 1.8] },
  { name: 'cheek hollow', at: [52, -38, 66], reach: [13, 16, 22], push: [-3.6, 0, -1] },
  { name: 'cheek arch', at: [72, -5, 34], reach: [16, 20, 26], push: [-5, 0, 0] },
  { name: 'eye bag', at: [28, 1, 92], reach: [14, 5, 12], push: [0, 0, 0.9] },

  // Neck: slimmer, no Adam's apple. It fades out before the collar.
  { name: 'larynx', at: [0, -128, 50], reach: [18, 17, 20], push: [0, 0, -6] },
  { name: 'neck back', at: [0, -84, -68], reach: [40, 24, 24], push: [0, 0, 6] },
];

/** Her ears are smaller and lie closer to the head: scaled around the ear hole. */
export const EAR = { hole: [70, -2, 0] as Vec3, scale: 0.9, flat: 0.84 };
/** The eyeballs do not move, so the lids that slide on them must not move either: [centre, full protection, faded out], mm. */
const EYE = { at: [31, 16, 82] as Vec3, rim: [17, 6.5, 14] as Vec3, fade: 1.75 };
/**
 * The jaw as one movement instead of many strokes, so that it cannot crease: below the cheeks everything comes closer to the middle line,
 * and the edge of the jaw rises as it runs back from the chin. Heights in mm; `narrow` is a share of the width, `rise` is mm.
 */
export const TAPER = { from: -8, to: -92, narrow: 0.135, rise: 8.5, side: [7, 36] as const, front: [-40, 25] as const };
/** The strokes fade out between these heights, because the T-shirt is cut to the untouched neck. */
const COLLAR = { top: -112, bottom: -142 };

const smooth = (a: number, b: number, x: number): number => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

/** Moves every vertex of a head (mm, xyz in a row) in place. `isEar` says how much of a vertex belongs to the ear, 0 to 1. */
export function shapeHer<T extends Float32Array | Float64Array>(points: T, isEar?: (vertex: number) => number): T {
  for (let i = 0; i < points.length; i += 3) {
    const x = points[i], y = points[i + 1], z = points[i + 2], side = x < 0 ? -1 : 1, ax = Math.abs(x);
    const collar = smooth(COLLAR.bottom, COLLAR.top, y);
    if (collar === 0) continue;
    const eye = Math.hypot((ax - EYE.at[0]) / EYE.rim[0], (y - EYE.at[1]) / EYE.rim[1], (z - EYE.at[2]) / EYE.rim[2]);
    const free = collar * smooth(1, EYE.fade, eye);
    let dx = 0, dy = 0, dz = 0;
    if (free > 0) for (const s of STROKES) {
      const u = (ax - s.at[0]) / s.reach[0], v = (y - s.at[1]) / s.reach[1], w = (z - s.at[2]) / s.reach[2], q = u * u + v * v + w * w;
      if (q > 6) continue;
      // The mirrored half of the same stroke matters near the middle line; without it the nose and chin would get a crease.
      const m = (ax + s.at[0]) / s.reach[0], qm = m * m + v * v + w * w, a = Math.exp(-q), b = s.at[0] ? Math.exp(-qm) : 0;
      dx += (a - b) * s.push[0]; dy += (a + b) * s.push[1]; dz += (a + b) * s.push[2];
    }
    {
      const down = 1 - smooth(TAPER.to, TAPER.from, y), front = 0.45 + 0.55 * smooth(TAPER.front[0], TAPER.front[1], z);
      dx -= TAPER.narrow * ax * down * front;
      dy += TAPER.rise * smooth(TAPER.side[0], TAPER.side[1], ax) * (1 - smooth(-90, -48, y)) * front;
    }
    const ear = isEar ? isEar(i / 3) : 0;
    if (ear > 0) {
      dx += ear * (EAR.flat - 1) * Math.max(0, ax - EAR.hole[0]); dy += ear * (EAR.scale - 1) * (y - EAR.hole[1]); dz += ear * (EAR.scale - 1) * (z - EAR.hole[2]);
    }
    points[i] = x + side * free * dx; points[i + 1] = y + free * dy; points[i + 2] = z + free * dz;
  }
  return points;
}
