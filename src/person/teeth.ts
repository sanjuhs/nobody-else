/**
 * HER TEETH. The engine grows a full set from a person's age and a seed; the set it carried was an older man's: worn, crowded, long in the neck. These numbers
 * give her a young, even row. How the enamel takes the light is `herEnamel` in `agiz/agiz.wgsl`.
 */
import type { AgizKisi } from '../agiz/kisi.ts';

/** Wear and gums in mm, turns in degrees, colours from 0 to 1. */
export const TEETH: Partial<AgizKisi> = { olcek: 0.975, asinma: 0.06, duz: 0.12, cekilme: 0.05, ucgen: 0.1, capras: 0.1, donme: 0.5, aralik: 0, sari: 0.03, tas: 0, catlak: 0, dentin: 0, kizar: 0.12 };
/** How much of the seed's own disorder she keeps. */ export const DISORDER = 0.3;
/** Rounding of the corners, against the engine's. */ export const CORNERS = 0.72;
/** How steeply a canine runs to its point, against the engine's: hers are soft, not fangs. */ export const CANINE = 0.5;
/** Upper and lower row, mm: the upper edge as low as in her smile; with the jaw shut the lower edge stands 3 mm above it, close behind, as in a real bite. */ export const ROWS = [-2.6, -5.2] as const;
/** How far her upper lip may rise above the tooth edge, mm: past that the gums would show. */ export const SHOWN = 9.2;
/** Her upper gums against the engine's, mm over the middle of each tooth: her front teeth are 10.4 mm long and 8.4 wide. */ export const CROWN = -0.3;
