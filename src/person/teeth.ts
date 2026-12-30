/**
 * HER TEETH. The engine grows a full set from a person's age and a seed; the set it carried was an older man's: worn, crowded, long in the neck. These numbers
 * give her a young, even row. How the enamel takes the light is `herEnamel` in `agiz/agiz.wgsl`.
 */
import type { AgizKisi } from '../agiz/kisi.ts';

/** Wear and gums in mm, turns in degrees, colours from 0 to 1. */
export const TEETH: Partial<AgizKisi> = { olcek: 0.975, asinma: 0.06, duz: 0.12, cekilme: 0.05, ucgen: 0.1, capras: 0.1, donme: 0.5, aralik: 0, sari: 0.03, tas: 0, catlak: 0, dentin: 0, kizar: 0.12 };
/** How much of the seed's own disorder she keeps. */ export const DISORDER = 0.3;
/** Rounding of the corners, against the engine's. */ export const CORNERS = 0.72;
/** Upper and lower row, mm: with the jaw shut the lower edges stand a little higher than the upper ones, close behind them, as in a real bite; in speech both rows show. */ export const ROWS = [-3.9, -1.0] as const;
/** How far her upper lip may rise above the tooth edge, mm (about 10 seen from the front): past that the gums would show. */ export const SHOWN = 14.8;
/** Her upper gums stand this much higher over the middle of each tooth, mm, so the whole crown shows; between the teeth they still come down to where the teeth touch. */ export const CROWN = 2.8;
