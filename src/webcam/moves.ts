/**
 * WHAT A MOUTH CAN DO. She has 21 muscles around the mouth, and many of them pull the same skin: asked one by one they fight, and a mouth whose muscles fight
 * snarls. A person's muscles work in groups. So the camera moves ten things only, and what cannot happen together is one thing with two ends: wide or round,
 * smiling or sad, pressed or flared, lower lip down or up.
 */
import { LIPS, type LipAd, type PuppetPose } from '../person/puppet.ts';
import type { KasAd } from '../huy/kanal.ts';

/** jaw 0 to 1; side -1 to 1; smile per side, below 0 the corner goes down; wide, below 0 round; up: upper lip; low: lower lip, below 0 the chin pushes it up; press, below 0 flared like SH; close: lips brought together over an open jaw; tuck: lower lip under the teeth like F. */
export const WAYS = ['jaw', 'side', 'smile_L', 'smile_R', 'wide', 'up', 'low', 'press', 'close', 'tuck'] as const; export type Way = (typeof WAYS)[number];
/** The two ends of each, as the table of measurements counts them. */
export const ENDS: readonly (readonly [Way, 1 | -1 | 0])[] = [['jaw', 1], ['side', 0], ['smile_L', 1], ['smile_L', -1], ['smile_R', 1], ['smile_R', -1], ['wide', 1], ['wide', -1], ['up', 1], ['low', 1], ['low', -1], ['press', 1], ['press', -1], ['close', 1], ['tuck', 1]];
/** How far each may go: past this her face stops looking like hers. */
export const LEAST: readonly number[] = [0, -0.7, -0.55, -0.55, -1, 0, -0.6, -0.75, 0, 0], MOST: readonly number[] = [0.66, 0.7, 1, 1, 0.85, 0.8, 0.95, 1, 1, 1];
/** The jaw at 1, degrees. */ export const JAW = 26;

type Pair = [number, number];
/** Which muscles do it; cheeks, nostrils and the chin come along as they do in a face. */
export function pulls(x: ArrayLike<number>): Pick<PuppetPose, 'jaw' | 'jawSide' | 'tongue'> & { muscles: Partial<Record<KasAd, Pair>>; lips: Partial<Record<LipAd, Pair>> } {
  const [jaw, side, sl, sr, wide, up, low, press, close, tuck] = Array.from(x), muscles: Partial<Record<KasAd, Pair>> = {}, lips: Partial<Record<LipAd, Pair>> = {}, pos = (v: number): number => Math.max(0, v), both = (v: number): Pair => [v, v];
  const smile: Pair = [pos(sl), pos(sr)], sad: Pair = [pos(-sl), pos(-sr)], spread = pos(wide), round = pos(-wide), each = (f: (s: number) => number): Pair => [Math.min(1, f(0)), Math.min(1, f(1))];
  muscles.elmacik_buyuk = each((s) => 0.74 * smile[s] + 0.10 * spread); muscles.goz_dis = each((s) => 0.26 * smile[s] ** 1.4 + 0.05 * spread); muscles.gamze = each((s) => 0.14 * smile[s] + 0.22 * spread); muscles.gulme = each((s) => 0.12 * smile[s] + 0.66 * spread + 0.05 * sad[s]);
  muscles.dudak_kaldiran = each(() => 0.62 * up + 0.16 * tuck /* F shows the upper teeth on the lower lip */); muscles.kanat_kaldiran = each(() => 0.05 * up); muscles.kose_indiren = each((s) => 0.95 * sad[s]); const fall = Math.min(1, jaw / 0.2), drop = fall * fall * (3 - 2 * fall); /* as the jaw falls the lower lip is held down a little, or it would ride up over the lower teeth */ muscles.altdudak_indiren = both(Math.min(1.2, 0.85 * pos(low) + 0.9 * Math.max(0, low - 0.62) /* gritted: the whole lower row shows */ + 0.5 * drop * (1 - 0.7 * Math.min(1, round)) * (1 - Math.min(1, Math.max(close, tuck))))); muscles.cene_ucu = both(0.8 * pos(-low) + 0.10 * Math.min(1, round)); muscles.agiz_dis = both(round);
  lips.dudak_bastir = both(pos(press)); lips.dudak_huni = both(pos(-press)); lips.dudak_kapa = both(close); lips.dudak_yuvar = both(Math.min(1, round) * Math.min(1, jaw / 0.42) * (1 - Math.min(1, close))) /* OH: round lips over an open jaw leave a ring, and the upper one hangs in front of the teeth */; lips.dudak_ice = both(tuck);
  /* no camera sees a tongue. It lies back when the jaw is down, AH and OH; and rises to the teeth when spread lips part a little, EE, S and T */ const tongue = Math.min(1, Math.max(0, low, up) / 0.4) * (0.4 + 0.6 * Math.min(1, Math.max(spread, smile[0], smile[1]) / 0.4)) * Math.min(1, Math.max(0, 1 - Math.abs(jaw - 0.1) / 0.14)) - 0.75 * Math.min(1, Math.max(0, (jaw - 0.16) / 0.3));
  return { jaw: JAW * jaw, jawSide: 5 * side, tongue, muscles, lips };
}
export { LIPS };
