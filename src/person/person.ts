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
  /** Her skin. `melanin` and `blood` scale the engine's skin at 8, 58 and 90. In her twenties and thirties the skin is her own (complexion.ts): */
  skin: { melanin: 0.63, blood: 0.93, /** depth of pores and fine lines at every age */ relief: 0.66,
    /** volume of melanin, of blood, and its oxygen, before her measured tone is added */ tan: 0.047, flush: 0.022, oxygen: 0.88,
    /** share of the engine's broad folds and bumps, and of its finest cells and pores */ folds: 0.10, grain: 1.15, /** how matt: 0.3 wet, 0.5 powdered */ matt: 0.355, /** shine of forehead, nose and cheekbones */ glow: 1.35 },
  /** Her lips: melanin, blood, oxygen, and how much they shine. */ lips: { tan: 0.042, flush: 0.064, oxygen: 0.80, glow: 1.25 },
  /** Freckles are melanin, so they take light like skin does. */ freckles: { strength: 1.28, size: 0.86 },
  /** Long hair, auburn: brown-black and red pigment, and how much strands differ. Set to null for the engine's short hair. */ hair: { eumelanin: 0.72, pheomelanin: 1.45, spread: 0.80 },
  /** Her studio, solved from four of her pictures (each lamp photographed alone, then the strengths that give the picture's light on her skin): one large soft lamp beside the camera, a white room, little from the side, a trace of rim for the hair (`Oran` in src/cizici/studyo.ts). The white room and the grey wall are in temel.wgsl (ODA, FON). */
  light: { ana: 0.66, yan: -12, yukari: 8, boy: [1.9, 2.0] as [number, number], dolgu: 0.20, kenar: 0.05 },
  /** The T-shirt. */ shirt: [0.0014, 0.0350, 0.0230] as [number, number, number],
  /** How she sits, degrees: chin up (+) or down, and turned. The engine's man lifts his chin by 5; that shows the nostrils and makes any jaw heavy. */ pose: [0, -6] as [number, number],
  /** Shoulders and chest at 24 against the engine's body: x, y, z. */ body: [0.93, 0.95, 0.94] as [number, number, number],
  eyes: {
    iris: { ana: [0.080, 0.075, 0.053], halka: [0.160, 0.064, 0.010], halkaPay: 0.47, halkaBas: 0, icKoyu: 0.30, dis: 0.42, disEn: 1.20, lif: 0.42, benek: 0.22, altin: 0.18, ton: [0.95, 0.88, 0.72], doygun: 1.15,
      yari: [[1.05, 0.84, 0.44], [1.26, 1.18, 0.80], [1.24, 1.30, 1.14], [0.98, 1.05, 1.04], [0.66, 0.70, 0.72]] },
    ak: 0.72, damar: 0.5, limbus: 0.75,
  } satisfies GozKisi as GozKisi,
} as const;
