/**
 * HER BROWS. The engine plants brow hairs from a table of densities: for four ages and two sides, how many hairs per square centimetre
 * at each place along the brow (s: 0 at the nose, 1 at the temple) and across it (v: mm above its axis).
 * At her own age the table was fitted (MEASURED, and FINE on top of it): render her, compare how much skin the hairs hide with the front picture, correct, repeat.
 * At the other ages it is written by three short curves: where the middle of the brow runs, how wide it is, how full.
 */
const at = (T: readonly (readonly [number, number])[], s: number): number => { let i = 0; while (i < T.length - 2 && T[i + 1][0] < s) i++; const t = Math.min(1, Math.max(0, (s - T[i][0]) / (T[i + 1][0] - T[i][0]))), k = t * t * (3 - 2 * t); return T[i][1] + k * (T[i + 1][1] - T[i][1]); };

/** Where the middle of her brow lies on average, mm above the axis: the direction and the length of the hairs are looked up from there. */ export const BROW_MID = 3.2;
export const BROW = {
  /** middle of the brow, mm above the engine's axis: low at the nose, an arch two thirds of the way out */ middle: [[-0.1, 2.7], [0.05, 2.5], [0.18, 1.8], [0.35, 1.2], [0.55, 1.9], [0.75, 3.2], [0.88, 3.7], [0.97, 3.9], [1.08, 3.9]],
  /** half its height, mm */ half: [[0, 3.7], [0.12, 3.8], [0.35, 2.9], [0.55, 2.7], [0.75, 2.1], [0.95, 1.1], [1.08, 0.8]],
  /** hairs per square centimetre */ full: [[-0.05, 130], [0.05, 220], [0.18, 220], [0.4, 190], [0.6, 170], [0.8, 165], [0.92, 130], [1.02, 40], [1.08, 0]],
  /** against 24 */ ages: { 8: 0.5, 24: 1, 58: 1.15, 90: 0.7 },
} as const;

/** At 24 the table is measured, not drawn: how much of the skin her brow covers at each place in the front picture, turned into hairs. Left brow, right brow. */
export const MEASURED = '000000000000000000000000000000000000067620000000uyzzzzib0000yzzzzzzzz0007zzyyyyzzzk1glcccwwwwyyg382000eeeyyy000000000euu000000000000000000000000000000000000012100000000zuzuzz100000yyzzzzzzy000azzyyyyyzz81xwnccwwwwyygo81000eeeyyy000000000euu';

/**
 * The engine's cells are 2 mm high, too coarse for a crisp edge. On top of them lies this finer sheet, fitted the same way (hers against the photograph, step by step):
 * how many of the planted hairs stay, 0 to 1.5. Left brow, right brow × 16 rows of 1 mm from v = -6 × 24 steps of s from -0.1.
 */
export const FINE = '41106649201132221112433330107kkzzz222213223232631021ejuzzzzz69aen7a433221034ppwzzzzzwuwyzzzd432210bmzzzzzzzzzzzzzzzzb41111hqzzzzzzzzzzzzzzzzn91114nvzzzzutuvyzzzzzzzzf113jtzzzyxqlopppjouuzyth21yvyzzzvoljkkkddfhfajld10zzzzzzm6645c5273179aaa11zzzzzz6221113112396bd810zzzzzz212212310311223710zzzzza42233212122acl2510zzzzn3545g622100icea1410zzzzb15cezn421100xnl7321zzzzc16cezz421100xnl7321434794a483123666443436aaa445bae21001276665444489c3154dk335124ee42a842367h1055gwa5899zzzk34982245x913jszznfllzzzn32je6345zmljwzzzzonwzzzzyhpz6637zoxvzzzzzvrvzzzzugzzm5ddzzzzzzzzzzqpwzzshenzw445zzzzzzzzzpljmnsqd7fjzb8ezzzzzzzswnhcfe87105dfj41zzzzzzsdmeed5333203a5c15zzzzzza35863131010118531zzzzzw121361010001080642zzzzza123571010001641762zzzzz225bce1011001043222zzzzz229ccf1011001043222', FINE_ROWS = 16, FINE_STEPS = 24;
/** The sheet for the shader, four cells to a word. */
export const fineSheet = (): string => Array.from({ length: FINE.length / 4 }, (_, k) => { let t = 0; for (let y = 0; y < 4; y++) t += parseInt(FINE[4 * k + y], 36) * 7 * 2 ** (8 * y); return `${t}u`; }).join();

/** The table as the engine stores it: one character per cell, tens of hairs in base 36; 8, 24, 58, 90 × left, right × 10 rows of 2 mm × 12 steps. */
export function browTable(): string {
  let out = ''; for (const share of [BROW.ages[8], 0, BROW.ages[58], BROW.ages[90]]) if (!share) out += MEASURED; else for (let side = 0; side < 2; side++) for (let j = 0; j < 10; j++) for (let i = 0; i < 12; i++) {
    const s = -0.05 + 0.1 * i, v = -9 + 2 * j, q = Math.abs(v - at(BROW.middle, s)) / at(BROW.half, s), n = share * at(BROW.full, s) * Math.exp(-(q ** 3)); out += Math.min(35, Math.round(n / 10)).toString(36);
  }
  return out;
}
