/**
 * HER SMILES. Each was fitted to a picture of her: first the 478 points a face finder reads in the photograph and in the render had to move alike, then, once the
 * muscle shapes had been corrected, by eye beside the photograph. Numbers are final muscle pulls, 0 to 1; `lines` turns them into what `huy/isler.ts` writes on the time line.
 */
import { OLCU, type KasAd } from '../huy/kanal.ts';

export type Smile = 'gulumse' | 'gul' | 'kahkaha';
interface Fitted { muscles: Partial<Record<KasAd, number>>; /** degrees */ jaw: number; /** upper and lower lid */ lids: [number, number]; tongue?: number }
const FITTED: Record<Smile, Fitted> = {
  /** lips closed */ gulumse: { muscles: { elmacik_buyuk: 0.42, gulme: 0.07, gamze: 0.05, goz_dis: 0.12 }, jaw: 0, lids: [0, 0.04] },
  /** the teeth show */ gul: { muscles: { elmacik_buyuk: 0.68, gulme: 0.30, gamze: 0.15, dudak_kaldiran: 0.52, altdudak_indiren: 0.36, goz_dis: 0.16 }, jaw: 2.0, lids: [0, 0.08], tongue: -0.4 },
  /** a laugh; the picture's own is wider still, 16 degrees */ kahkaha: { muscles: { elmacik_buyuk: 0.78, gulme: 0.36, gamze: 0.15, dudak_kaldiran: 0.34, altdudak_indiren: 1.0, goz_dis: 0.26 }, jaw: 15, lids: [0.02, 0.14], tongue: -0.5 },
};
/** What her age does to each muscle later on (`huy/yas.ts` KAS_PAYI), and how much of a pull is left after it has been smoothed and held. */
const LATER: Partial<Record<KasAd, number>> = { elmacik_buyuk: 1.3, gulme: 1.2, goz_dis: 0.8, agiz_ic: 0.95, kose_indiren: 1.1 }, HELD = 0.88;
/** delay, rise, fall and share of the weaker side, as in `YUZ` */ const TIME: Partial<Record<KasAd, [number, number, number, number]>> = { elmacik_buyuk: [0.08, 1, 1, 0.96], goz_dis: [0, 1, 1.25, 1], gulme: [0.11, 1.1, 0.95, 0.96], dudak_kaldiran: [0.12, 1.1, 0.95, 1] };
export type Line = [KasAd, number, number, number, number, number];
const lines = (f: Fitted, jawShare: number): { kas: Line[]; cene: number; kapak: [number, number]; dil?: number } => ({ kas: (Object.entries(f.muscles) as [KasAd, number][]).map(([k, v]) => [k, v / (OLCU[k] * (LATER[k] ?? 1) * HELD), ...(TIME[k] ?? [0.1, 1, 1, 1])] as Line), cene: f.jaw / jawShare, kapak: f.lids, ...(f.tongue ? { dil: f.tongue } : {}) });
/** The jaw of a smile is cut to this share at her age (`ceneGul`). */ const JAW = 0.42;
export const SMILES: Partial<Record<string, ReturnType<typeof lines>>> = { gulumse: lines(FITTED.gulumse, 1), gul: lines(FITTED.gul, JAW), kahkaha: lines(FITTED.kahkaha, JAW) };
