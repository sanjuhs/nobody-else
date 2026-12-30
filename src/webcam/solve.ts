/**
 * WHAT THE CAMERA SAW, IN HER MUSCLES. The face finder gives 478 points on your face, 52 named movements, each 0 to 1, and how your head stands. The mouth
 * follows the points (`lips.ts`); brows, lids, eyes and nose follow the named movements, with sizes taken from her pictures: a photograph and her render had to
 * read the same to the face finder.
 */
import { LIPS, type LipAd, type PuppetPose } from '../person/puppet.ts';
import type { KasAd } from '../huy/kanal.ts';
import { LipReader, overlay } from './lips.ts';
import { CONTROLS } from './liptable.ts';

/** One look at you: the named movements; turn, nod and lean of your head in degrees; the points, in pixels. */
export interface Seen { face: Record<string, number>; head: [number, number, number]; marks: Float64Array }
const clamp = (x: number, a = 0, b = 1): number => Math.max(a, Math.min(b, x)), DEG = 180 / Math.PI;
/** The face finder's matrix (column by column, y up, z toward the camera) as turn to your left, nod up, lean to your left shoulder. */
export const headOf = (m: ArrayLike<number>): [number, number, number] => [Math.atan2(m[8], m[10]) * DEG, Math.atan2(m[9], Math.hypot(m[8], m[10])) * DEG, -Math.atan2(m[1], m[5]) * DEG];

/** How far your left (0) or right eye is open: the gap between the lids over the length of the eye. */
const EYES = [[386, 374, 362, 263], [159, 145, 33, 133]], open = (m: Float64Array, side: number): number => { const [a, b, c, d] = EYES[side], far = (i: number, j: number): number => Math.hypot(m[3 * i] - m[3 * j], m[3 * i + 1] - m[3 * j + 1], m[3 * i + 2] - m[3 * j + 2]); return far(a, b) / far(c, d); };

/**
 * YOUR FACE AT REST, which everything is measured from. Nobody sits still on command, so she keeps the calmest looks of all: enough to begin after a third of a
 * second of a relaxed mouth, or of the best there was after two seconds; and whenever a calmer one comes along later, it takes the place of the worst.
 */
class Rest {
  private readonly pool: { calm: number; seen: Seen; n: number }[] = []; private seenN = 0; marks: Float64Array | null = null; face: Record<string, number> = {}; head: [number, number, number] = [0, 0, 0];
  private static stir(s: Seen): number { const f = (k: string): number => s.face[k] ?? 0, two = (k: string): number => f(k + 'Left') + f(k + 'Right'); return f('jawOpen') + 0.7 * (two('mouthSmile') + two('mouthUpperUp') + two('mouthLowerDown')) + f('mouthPucker') + f('mouthFunnel') + f('mouthShrugLower') + f('mouthRollLower') + f('mouthRollUpper') + f('mouthLeft') + f('mouthRight') + two('mouthStretch') / 2 + two('mouthDimple') / 2 + two('eyeBlink') * 0.25 + 0.02 * Math.abs(s.head[0]) + 0.01 * Math.abs(s.head[1]); }
  look(s: Seen): boolean {
    const calm = Rest.stir(s), p = this.pool, n = ++this.seenN, full = p.length >= 16; if (!full || calm < p[p.length - 1].calm - 0.02) { if (full) p.pop(); p.push({ calm, n, seen: { ...s, marks: Float64Array.from(s.marks) } }); p.sort((a, b) => a.calm - b.calm); if (this.marks) this.settle(0.25); }
    if (!this.marks) { const good = p.filter((q) => q.calm < 0.5).length; if (good < 9 && n < 60) return false; this.settle(1); } return true;
  }
  private settle(share: number): void {
    const best = this.pool.slice(0, 10), base = this.marks ?? best[0].seen.marks, sum = new Float64Array(base.length), laid = new Float64Array(base.length); for (const q of best) { overlay(q.seen.marks, base, laid); for (let i = 0; i < sum.length; i++) sum[i] += laid[i] / best.length; }
    const face: Record<string, number> = {}; for (const q of best) for (const k in q.seen.face) face[k] = (face[k] ?? 0) + q.seen.face[k] / best.length;
    if (this.marks) { for (let i = 0; i < sum.length; i++) this.marks[i] += share * (sum[i] - this.marks[i]); for (const k in face) this.face[k] += share * (face[k] - this.face[k]); } else { this.marks = sum; this.face = face; }
    /* who starts with a turned head does not mean "straight ahead" */ for (const i of [0, 1, 2]) { const most = [9, 16, 5][i], to = clamp(best.reduce((t, q) => t + q.seen.head[i] / best.length, 0), -most, most); this.head[i] += share * (to - this.head[i]); }
  }
}

export class Solver {
  private rest = new Rest(); private readonly lips = new LipReader();
  constructor(/** like a mirror: your left moves the side you see on your left */ public mirror = true) {}
  /** Learn your relaxed face again. */ reset(): void { this.rest = new Rest(); this.lips.reset(); }
  solve(s: Seen): PuppetPose | null {
    const r = this.rest; if (!r.look(s) || !r.marks) return null;
    const /** how far a movement has gone from your rest toward `full` */ go = (k: string, full: number, dead = 0.04): number => { const a = Math.min(0.6 * full, r.face[k] ?? 0); return clamp(((s.face[k] ?? 0) - a - dead) / Math.max(0.1, full - a - dead)); };
    const m: Partial<Record<KasAd, [number, number]>> = {}, lips: Partial<Record<LipAd, [number, number]>> = {}; ['Left', 'Right'].forEach((S) => { this.lips.hint[CONTROLS.indexOf('altdudak_indiren_' + S[0])] = go('mouthLowerDown' + S, 0.45, 0.02); });
    const lids = [0, 0], squint = [0, 0], down = go('browDownLeft', 0.6) + go('browDownRight', 0.6), x = this.lips.read(s.marks, r.marks, s.head[0] - r.head[0]);
    /* the mouth */ let jaw = 0, side = 0; CONTROLS.forEach((c, i) => { if (c === 'jaw') jaw = 26 * x[i]; else if (c === 'side') side = 5 * x[i] * (this.mirror ? -1 : 1); else { const one = /^(.*)_([LR])$/.exec(c), name = one ? one[1] : c, to = ((LIPS as readonly string[]).includes(name) ? lips : m) as Record<string, [number, number]>, q = (to[name] ??= [0, 0]); if (one) q[(one[2] === 'R') !== this.mirror ? 1 : 0] = x[i]; else q[0] = q[1] = x[i]; } });
    ['Left', 'Right'].forEach((S, sideNo) => {
      const i = this.mirror ? 1 - sideNo : sideNo, put = (k: KasAd, v: number): void => { (m[k] ??= [0, 0])[i] = clamp(v); }, g = (k: string, full: number, dead?: number): number => go(k + S, full, dead);
      const smile = g('mouthSmile', 0.88), sneer = g('noseSneer', 0.6), tight = clamp((s.face['eyeSquint' + S] ?? 0) * 4 - 1.6), wide = open(r.marks!, sideNo), shut = clamp((wide - open(s.marks, sideNo)) / Math.max(0.05, wide - 0.055)), blink = Math.min(g('eyeBlink', 0.55, 0.1), 1 - tight * (1 - clamp(0.68 * shut + 0.6 * clamp(6 * shut - 4.6)))); /* screwed up is not shut: then the gap itself is measured */
      put('goz_dis', 0.18 * smile + 0.25 * g('cheekSquint', 0.6)); put('kanat_kaldiran', 0.45 * sneer);
      put('alin_ic', 0.6 * Math.max(go('browInnerUp', 0.75), 0.75 * (go('browOuterUpLeft', 0.85, 0.06) + go('browOuterUpRight', 0.85, 0.06)) / 2 * (1 - down / 2))); put('alin_dis', 0.5 * g('browOuterUp', 0.85, 0.06)); put('kas_catan', 0.35 * go('browDown' + S, 0.55)); put('inen', 0.3 * down * 0.5);
      lids[i] = blink > 0.02 ? blink : -0.05 * g('eyeWide', 0.5); squint[i] = 0.35 * g('eyeSquint', 0.95, 0.08) * (1 - blink);
    });
    const f = (k: string): number => (s.face[k] ?? 0) - (r.face[k] ?? 0), way = this.mirror ? -1 : 1, look = (f('eyeLookOutLeft') + f('eyeLookInRight') - f('eyeLookInLeft') - f('eyeLookOutRight')) / 2, high = (f('eyeLookUpLeft') + f('eyeLookUpRight') - f('eyeLookDownLeft') - f('eyeLookDownRight')) / 2;
    return { toViewer: true, muscles: m, lips, jaw, jawSide: side, lids: lids as [number, number], squint: squint as [number, number], eyes: [way * clamp(32 * look, -28, 28), clamp(24 * high, -18, 16)], head: [way * clamp(s.head[0] - r.head[0], -42, 42), clamp(s.head[1] - r.head[1] - 0.2 * jaw /* a dropped jaw looks like a raised chin */, -24, 24), way * clamp(s.head[2] - r.head[2], -24, 24)], puff: 0.8 * go('cheekPuff', 0.6) };
  }
}
