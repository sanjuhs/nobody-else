/**
 * HER BROWS. The engine plants brow hairs from a table of densities: for four ages and two sides, how many hairs per square centimetre
 * at each place along the brow (s: 0 at the nose, 1 at the temple) and across it (v: mm above its axis). Here that table is written by
 * three short curves, so a brow can be drawn like one draws it with a pencil: where its middle runs, how wide it is, how full.
 */
const at = (T: readonly (readonly [number, number])[], s: number): number => { let i = 0; while (i < T.length - 2 && T[i + 1][0] < s) i++; const t = Math.min(1, Math.max(0, (s - T[i][0]) / (T[i + 1][0] - T[i][0]))), k = t * t * (3 - 2 * t); return T[i][1] + k * (T[i + 1][1] - T[i][1]); };

export const BROW = {
  /** middle of the brow, mm: rises to an arch two thirds of the way out, then falls */ middle: [[0, -4.4], [0.2, -3.4], [0.45, -1.8], [0.64, -0.9], [0.82, -1.3], [1, -2.6]],
  /** half its height, mm */ half: [[0, 2.3], [0.2, 2.5], [0.45, 2.0], [0.64, 1.6], [0.82, 1.35], [1, 1.1]],
  /** hairs per square centimetre */ full: [[-0.05, 10], [0.05, 40], [0.18, 68], [0.4, 58], [0.6, 34], [0.8, 36], [0.95, 60], [1.1, 40]],
  /** against 24 */ ages: { 8: 0.5, 24: 1, 58: 1.15, 90: 0.7 },
} as const;

/** The table as the engine stores it: one character per cell, tens of hairs in base 36; 8, 24, 58, 90 × left, right × 10 rows of 2 mm × 12 steps. */
export function browTable(): string {
  let out = ''; for (const share of [BROW.ages[8], BROW.ages[24], BROW.ages[58], BROW.ages[90]]) for (let side = 0; side < 2; side++) for (let j = 0; j < 10; j++) for (let i = 0; i < 12; i++) {
    const s = -0.05 + 0.1 * i, v = -9 + 2 * j, q = Math.abs(v - at(BROW.middle, s)) / at(BROW.half, s), n = share * at(BROW.full, s) * Math.exp(-(q ** 3)); out += Math.min(35, Math.round(n / 10)).toString(36);
  }
  return out;
}
