/**
 * WHO SHE IS, in numbers. The engine reads this file wherever it used to know only one man.
 * Colours are linear reflectances (0 to 1), not screen values. Pigments are volume fractions, see src/cizici/renk.ts.
 */
import type { GozKisi } from '../goz/kisilik.ts';

export const HER = {
  name: 'nobody else',
  /** Everything random about her (hair roots, pores, iris fibres) grows from this one number. */ seed: 26_1228,
  /** The age the page opens at. */ opens: 26,
  /** Switches off every beard, stubble and ear hair at every age, and the shadow they leave in the skin. */ beard: false,
  /** Her skin against the measured skin it starts from: 1 leaves it alone. */ skin: { melanin: 0.63, blood: 0.93, /** depth of pores and fine lines */ relief: 0.66 },
  /** Her lips at 24, added to the measured ones: natural logarithm of melanin and of blood, and oxygen. */ lips: [-0.08, 0.28, 0.02] as [number, number, number],
  /** Freckles are melanin, so they take light like skin does. How strong, and how many of the cells hold one. */ freckles: { strength: 1.9, amount: 0.62 },
  /** Long hair, auburn: brown-black and red pigment, and how much strands differ. Set to null for the engine's short hair. */ hair: { eumelanin: 0.55, pheomelanin: 1.75, spread: 0.5 },
  /** The T-shirt. */ shirt: [0.0052, 0.0610, 0.0310] as [number, number, number],
  /** Shoulders and chest at 24 against the engine's body: x, y, z. */ body: [0.86, 0.95, 0.90] as [number, number, number],
  eyes: {
    iris: { ana: [0.128, 0.158, 0.080], halka: [0.190, 0.118, 0.045], halkaPay: 0.92, halkaBas: 0, icKoyu: 0.30, dis: 0.30, disEn: 1.10, lif: 0.42, benek: 0.22, altin: 0.34, ton: [0.95, 0.88, 0.72], doygun: 1.0,
      yari: [[1.00, 0.86, 0.62], [1.10, 1.16, 0.96], [1.02, 1.32, 1.12], [0.90, 1.02, 0.88], [0.82, 0.82, 0.72]] },
    ak: 1.04, damar: 0.5, limbus: 0.60,
  } satisfies GozKisi as GozKisi,
} as const;
