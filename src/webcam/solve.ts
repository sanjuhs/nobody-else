/**
 * WHAT THE CAMERA SAW, IN HER MUSCLES. The face finder gives 478 points on your face, 52 named movements, each 0 to 1, and how your head stands. The mouth
 * follows the points (`lips.ts`) in ten movements that cannot fight each other (`moves.ts`); brows, lids, eyes and nose follow the named movements.
 */
import type { PuppetPose } from '../person/puppet.ts';
import type { KasAd } from '../huy/kanal.ts';
import { LipReader, overlay } from './lips.ts';
import { pulls, WAYS, type Way } from './moves.ts';

/** One look at you: the named movements; turn, nod and lean of your head in degrees; the points, in pixels. */
export interface Seen { face: Record<string, number>; head: [number, number, number]; marks: Float64Array }
const clamp = (x: number, a = 0, b = 1): number => Math.max(a, Math.min(b, x)), DEG = 180 / Math.PI, /** 0 up to a, 1 from b on, no corner between */ ease = (x: number, a: number, b: number): number => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); }, at = (w: Way): number => WAYS.indexOf(w);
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

/** A mouth the points cannot explain, in millimetres: from the first on she doubts it, at the second she no longer believes it. A hand is in front of it, mostly. */ const DOUBT = [3.2, 5.5] as const;

export class Solver {
  private rest = new Rest(); private readonly lips = new LipReader(); /** the last mouth she believed */ private readonly kept = new Float64Array(WAYS.length); private trust = 1;
  constructor(/** like a mirror: your left moves the side you see on your left */ public mirror = true) {}
  /** Learn your relaxed face again. */ reset(): void { this.rest = new Rest(); this.lips.reset(); this.kept.fill(0); this.trust = 1; }
  /** `cover`: how far your hands are in front of your mouth, 0 to 1, if anyone knows. */
  solve(s: Seen, cover = 0): PuppetPose | null {
    const r = this.rest; if (!r.look(s) || !r.marks) return null; const { mirror } = this;
    const /** how far a movement has gone from your rest toward `full` */ go = (k: string, full: number, dead = 0.04): number => { const a = Math.min(0.6 * full, r.face[k] ?? 0); return clamp(((s.face[k] ?? 0) - a - dead) / Math.max(0.1, full - a - dead)); };
    /* the mouth: the named movements say which way to lean, the points say where */
    const { hint } = this.lips, round = Math.max(go('mouthPucker', 0.95, 0.1), go('mouthFunnel', 0.6, 0.06)); hint.fill(0); hint[at('jaw')] = 0.55 * go('jawOpen', 0.8, 0.01); hint[at('smile_L')] = 0.8 * go('mouthSmileLeft', 0.92, 0.06) * (1 - round); hint[at('smile_R')] = 0.8 * go('mouthSmileRight', 0.92, 0.06) * (1 - round); hint[at('wide')] = -0.7 * round; hint[at('low')] = 0.85 * (go('mouthLowerDownLeft', 0.5, 0.02) + go('mouthLowerDownRight', 0.5, 0.02)) / 2; hint[at('up')] = 0.12 * (go('mouthUpperUpLeft', 0.8, 0.05) + go('mouthUpperUpRight', 0.8, 0.05)) / 2;
    const x = this.lips.read(s.marks, r.marks, s.head[0] - r.head[0]), sure = (1 - ease(this.lips.off, DOUBT[0], DOUBT[1])) * (1 - ease(cover, 0.25, 0.7)); this.trust += (sure - this.trust) * (sure < this.trust ? 0.75 : 0.25);
    for (let i = 0; i < x.length; i++) this.kept[i] = this.trust * x[i] + (1 - this.trust) * 0.94 * this.kept[i] /* what she no longer sees fades */;
    const way = Float64Array.from(this.kept); if (mirror) { way[at('smile_L')] = this.kept[at('smile_R')]; way[at('smile_R')] = this.kept[at('smile_L')]; way[at('side')] *= -1; }
    const mouth = pulls(way), m = mouth.muscles, lids: [number, number] = [0, 0], squint: [number, number] = [0, 0], down = (go('browDownLeft', 0.6) + go('browDownRight', 0.6)) / 2, brow = (go('browOuterUpLeft', 0.85, 0.06) + go('browOuterUpRight', 0.85, 0.06)) / 2;
    /* the lids: how far each is shut, by the gap between them and by what the finder says, half and half. A lid half lowered (looking down, laughing) stays half lowered; only a blink closes the eye, and that one all the way */
    const shut = ['Left', 'Right'].map((S, side) => { const wide = open(r.marks!, side), gap = clamp((wide - open(s.marks, side)) / Math.max(0.05, wide - 0.055)), half = (gap + go('eyeBlink' + S, 0.72, 0.08)) / 2; return half ** 1.25 + (1 - half ** 1.25) * ease(half, 0.68, 0.9); });
    /* two eyes blink as one; a wink is far enough apart to stay one. Of a face turned away the finder misreads one eye: then both go by what the two say together */ const aside = ease(Math.abs(s.head[0] - r.head[0]), 12, 28), apart = Math.max(0.95 * aside, 0.8 * (1 - ease(Math.abs(shut[0] - shut[1]), 0.45, 0.7))), mean = (shut[0] + shut[1]) / 2; for (const i of [0, 1]) shut[i] += apart * (mean - shut[i]);
    ['Left', 'Right'].forEach((S, side) => {
      const i = mirror ? 1 - side : side, add = (k: KasAd, v: number, most = 1): void => { const q = (m[k] ??= [0, 0]); q[i] = clamp(q[i] + v, 0, most); }, g = (k: string, full: number, dead?: number): number => go(k + S, full, dead), wide = open(r.marks!, side);
      const smile = Math.max(0, way[at(i ? 'smile_R' : 'smile_L')]); add('goz_dis', 0.3 * g('cheekSquint', 0.6) + 0.16 * smile); add('kanat_kaldiran', 0.35 * g('noseSneer', 0.7, 0.08) * (1 - 0.6 * clamp(this.kept[at('up')])) /* a raised lip already lifts the nostrils */);
      add('alin_ic', 1.05 * Math.max(go('browInnerUp', 0.8), 0.6 * brow * (1 - down)), 1.2); add('alin_dis', 0.95 * g('browOuterUp', 0.88, 0.05), 1.2); add('kas_catan', 0.9 * g('browDown', 0.55)); add('inen', 0.7 * down);
      const big = Math.max(g('eyeWide', 0.35, 0.01), 0.7 * clamp((open(s.marks, side) / wide - 1.07) / 0.25)); lids[i] = shut[side] - 0.17 * big * (1 - ease(shut[side], 0, 0.3)); squint[i] = Math.min(0.75, 0.6 * g('eyeSquint', 0.95, 0.08) + 0.26 * smile ** 1.4 /* a smile that stops below the eyes looks false */) * (1 - shut[side]);
    });
    const f = (k: string): number => (s.face[k] ?? 0) - (r.face[k] ?? 0), to = mirror ? -1 : 1, look = (f('eyeLookOutLeft') + f('eyeLookInRight') - f('eyeLookInLeft') - f('eyeLookOutRight')) / 2, high = (f('eyeLookUpLeft') + f('eyeLookUpRight') - f('eyeLookDownLeft') - f('eyeLookDownRight')) / 2;
    /* degrees for one unit: so much that eyes which stay on the screen while the head turns do so on her as well */
    return { toViewer: true, ...mouth, lids, squint, eyes: [to * clamp(38 * look, -32, 32), clamp(35 * high, -22, 20)], head: [to * clamp(s.head[0] - r.head[0], -42, 42), clamp(s.head[1] - r.head[1] - 0.2 * (mouth.jaw ?? 0) /* a dropped jaw looks like a raised chin */, -24, 24), to * clamp(s.head[2] - r.head[2], -24, 24)], puff: 0.8 * go('cheekPuff', 0.6) };
  }
}
