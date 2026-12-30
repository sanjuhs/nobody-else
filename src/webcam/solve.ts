/**
 * WHAT THE CAMERA SAW, IN HER MUSCLES. The face finder gives 478 points on your face, 52 named movements, each 0 to 1, and how your head stands. The mouth
 * follows the points (`lips.ts`) in ten movements that cannot fight each other (`moves.ts`); brows, lids, eyes and nose follow the named movements.
 */
import type { PuppetPose } from '../person/puppet.ts';
import type { KasAd } from '../huy/kanal.ts';
import { LipReader, overlay } from './lips.ts';
import { pulls, WAYS, type Way } from './moves.ts';

/** One look at you: the named movements; turn, nod and lean of your head in degrees; the points, in pixels. */
export interface Seen { face: Record<string, number>; head: [number, number, number]; marks: Float64Array; /** millimetres between your two rows of teeth, if both are to be seen (`rows.ts`) */ rows?: number | null }
const clamp = (x: number, a = 0, b = 1): number => Math.max(a, Math.min(b, x)), DEG = 180 / Math.PI, /** 0 up to a, 1 from b on, no corner between */ ease = (x: number, a: number, b: number): number => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); }, at = (w: Way): number => WAYS.indexOf(w);
/** The face finder's matrix (column by column, y up, z toward the camera) as turn to your left, nod up, lean to your left shoulder. */
export const headOf = (m: ArrayLike<number>): [number, number, number] => [Math.atan2(m[8], m[10]) * DEG, Math.atan2(m[9], Math.hypot(m[8], m[10])) * DEG, -Math.atan2(m[1], m[5]) * DEG];

/** How far your left (0) or right eye is open: the gap between the lids over the length of the eye. */
const EYES = [[386, 374, 362, 263], [159, 145, 33, 133]], open = (m: Float64Array, side: number): number => { const [a, b, c, d] = EYES[side], far = (i: number, j: number): number => Math.hypot(m[3 * i] - m[3 * j], m[3 * i + 1] - m[3 * j + 1], m[3 * i + 2] - m[3 * j + 2]); return far(a, b) / far(c, d); };

/**
 * YOUR FACE AT REST, which everything is measured from. Nobody sits still on command, so she keeps the calmest looks of all: enough to begin after a third of a
 * second of a relaxed mouth, or of the best there was after two seconds; and whenever a calmer one comes along later, it takes the place of the worst.
 * Old looks count for less and less, so when the lamp or your chair has moved, fresh ones as calm as they were replace them within a few minutes.
 */
class Rest {
  private readonly pool: { calm: number; seen: Seen; n: number }[] = []; private seenN = 0; marks: Float64Array | null = null; face: Record<string, number> = {}; head: [number, number, number] = [0, 0, 0];
  /** what a look loses with every picture that passes, thirty a second */ private static readonly AGE = 1 / 12000;
  private static stir(s: Seen): number { const f = (k: string): number => s.face[k] ?? 0, two = (k: string): number => f(k + 'Left') + f(k + 'Right'); return f('jawOpen') + 0.7 * (two('mouthSmile') + two('mouthUpperUp') + two('mouthLowerDown')) + f('mouthPucker') + f('mouthFunnel') + f('mouthShrugLower') + f('mouthRollLower') + f('mouthRollUpper') + f('mouthLeft') + f('mouthRight') + two('mouthStretch') / 2 + two('mouthDimple') / 2 + two('eyeBlink') * 0.25 + 0.8 * f('browInnerUp') + 0.3 * two('browOuterUp') + 0.5 * two('browDown') + 0.02 * Math.abs(s.head[0]) + 0.01 * Math.abs(s.head[1]); }
  look(s: Seen): boolean {
    const calm = Rest.stir(s), p = this.pool, n = ++this.seenN, full = p.length >= 16, worth = (q: { calm: number; n: number }): number => q.calm + Rest.AGE * (n - q.n); if (full) p.sort((a, b) => worth(a) - worth(b)); if (!full || calm < worth(p[p.length - 1]) - 0.02) { if (full) p.pop(); p.push({ calm, n, seen: { ...s, marks: Float64Array.from(s.marks) } }); p.sort((a, b) => worth(a) - worth(b)); if (this.marks) this.settle(0.25); }
    if (!this.marks) { const good = p.filter((q) => q.calm < 0.5).length; if (good < 9 && n < 60) return false; this.settle(1); } return true;
  }
  private settle(share: number): void {
    const top = this.pool.slice(0, 10), best = top.filter((q, i) => i < 3 || q.calm < top[0].calm + 0.35) /* you may have been talking when she first looked: as soon as calm looks come, those no longer count */, base = this.marks ?? best[0].seen.marks, sum = new Float64Array(base.length), laid = new Float64Array(base.length); for (const q of best) { overlay(q.seen.marks, base, laid); for (let i = 0; i < sum.length; i++) sum[i] += laid[i] / best.length; }
    const face: Record<string, number> = {}; for (const q of best) for (const k in q.seen.face) face[k] = (face[k] ?? 0) + q.seen.face[k] / best.length;
    if (this.marks) { for (let i = 0; i < sum.length; i++) this.marks[i] += share * (sum[i] - this.marks[i]); for (const k in face) this.face[k] += share * (face[k] - this.face[k]); } else { this.marks = sum; this.face = face; }
    /* who starts with a turned head does not mean "straight ahead" */ for (const i of [0, 1, 2]) { const most = [9, 16, 5][i], to = clamp(best.reduce((t, q) => t + q.seen.head[i] / best.length, 0), -most, most); this.head[i] += share * (to - this.head[i]); }
  }
}

/** A mouth the points cannot explain, in millimetres: from the first on she doubts it, at the second she no longer believes it. A hand is in front of it, mostly. */ const DOUBT = [4.2, 6.2] as const;

/** Her brows: the points at the inner end of each and those further out, yours left and right; and how far yours go, in millimetres of her face, for one full pull of her muscle (her skin holds on: it moves her brow 4 mm, not the 8 of the shape). */
const BROWS = [[[285, 336, 295], [300, 293, 334]], [[55, 107, 65], [70, 63, 105]]], RISE = [3.9, 4.3], DROP = 3;
/** What the upper face does, yours left and right: inner and outer end of the brow up, brow down, lid shut, lids narrowed, eye wide, cheek up. */ const UPPER = 14;

export class Solver {
  private rest = new Rest(); private readonly lips = new LipReader(); /** the last mouth she believed */ private readonly kept = new Float64Array(WAYS.length); private readonly before = new Float64Array(WAYS.length); private trust = 1;
  /** the last brows and lids she believed */ private readonly keptUp = new Float64Array(UPPER); private trustUp = 1; /** how far your lids were shut in the last pictures; 1 while both are on their way in a blink; 1 while only one eye is narrowed */ private lidsWere: [number, number][] = []; private blink = 0; private lone = 0; /** how firmly your teeth are set on each other */ private clench = 0; /** millimetres between your two rows of teeth when they were last seen, and how sure that still is */ private apart = 0; private sureRows = 0;
  constructor(/** like a mirror: your left moves the side you see on your left */ public mirror = true) { this.lips.sulk = 0.25; }
  /** Learn your relaxed face again. */ reset(): void { this.rest = new Rest(); this.lips.reset(); this.lips.sulk = 0.25; for (const a of [this.kept, this.before, this.keptUp]) a.fill(0); this.trust = this.trustUp = 1; this.lidsWere = []; this.blink = this.lone = this.clench = this.sureRows = 0; }
  /** The last mouth made little sense: is there a hand? */ get puzzled(): boolean { return this.lips.off > 3.8; }
  /** `cover`, `coverUp`: how far your hands are in front of your mouth and of your eyes, 0 to 1, if anyone knows. */
  solve(s: Seen, cover = 0, coverUp = 0): PuppetPose | null {
    const r = this.rest; if (!r.look(s) || !r.marks) return null; const { mirror, lips } = this, rest = r.marks, turn = s.head[0] - r.head[0], laid = lips.lay(s.marks, rest);
    const raw = (k: string): number => s.face[k] ?? 0, two = (k: string): number => (raw(k + 'Left') + raw(k + 'Right')) / 2, /** how far a movement has gone from your rest toward `full` */ go = (k: string, full: number, dead = 0.04): number => { const a = Math.min(0.6 * full, r.face[k] ?? 0); return clamp((raw(k) - a - dead) / Math.max(0.1, full - a - dead)); };
    /* the mouth: the named movements say which way to lean, the points say where */
    const mm = 88 / Math.hypot(rest[99] - rest[789], rest[100] - rest[790], rest[101] - rest[791]), high = (m: ArrayLike<number>, up: number, down: number): number => m[3 * down + 1] - m[3 * up + 1], thin = (up: number, down: number): number => 1 - high(laid, up, down) / Math.max(1e-3, high(rest, up, down)), gap = mm * high(laid, 13, 14), upper = thin(0, 13), lower = thin(14, 17);
    const flare = go('mouthFunnel', 0.6, 0.06), round = (lips.flare = flare, Math.max(go('mouthPucker', 0.95, 0.1), flare)), teeth = (go('mouthUpperUpLeft', 0.8, 0.05) + go('mouthUpperUpRight', 0.8, 0.05)) / 2, bared = (go('mouthLowerDownLeft', 0.5, 0.02) + go('mouthLowerDownRight', 0.5, 0.02)) / 2, smiles = [go('mouthSmileLeft', 0.92, 0.06), go('mouthSmileRight', 0.92, 0.06)], rolled = raw('mouthRollLower');
    /* teeth that show while the jaw is shut are clenched */ const chin = mm * (laid[457] - rest[457]), named = ease(two('mouthUpperUp'), 0.45, 0.7) * (1 - ease(raw('jawOpen'), 0.09, 0.26)), guess = Math.max(named, /* and so are lips apart over a chin that has not dropped: EE, S, SH, a smile */ ease(gap - 2.6 * Math.max(0, chin), 5.5, 10.5) * (1 - ease(raw('jawOpen'), 0.26, 0.46))); /* a jaw is open no further than its chin has gone down: 10 mm for 0.6 */ const byChin = Math.min(0.01 + 0.65 * (1 - guess) ** 2, Math.max(0.01, 0.06 * (chin + 1.5), 0.7 * (raw('jawOpen') - 0.15)));
    /* but all that is guessing; where both rows of your teeth are in the picture it is seen. Hers are 2 mm apart when her jaw hangs at 0 and 34 more when it is all the way open */ if (s.rows == null) this.sureRows *= 0.7; else { this.apart += (this.sureRows < 0.2 ? 1 : 0.65) * (s.rows - this.apart); this.sureRows += 0.6 * (1 - this.sureRows); }
    const sight = ease(this.sureRows, 0.2, 0.6), meet = 1 - ease(this.apart, 0.9, 2.4), clenched = guess + sight * (meet - guess); lips.jaw = byChin + sight * (0.01 + (1 - meet) * (Math.max(0, this.apart - 2) / 34 + 0.03) - byChin); lips.jawLeast = sight * Math.max(0, (this.apart - 2) / 34 - 0.03);
    /* F: the lower lip has slipped under the upper teeth, so of its red much less is to be seen than of the upper lip's, and the mouth is a slit. M: both go thin and touch. In plain talk the finder has a word for neither */
    const slit = ease(gap, 0.6, 2) * (1 - ease(gap, 7, 11)) * (1 - ease(raw('jawOpen'), 0.12, 0.3)), tuck = Math.max(ease(lower - 0.35 * Math.max(0, upper), 0.13, 0.3), ease(rolled, 0.15, 0.45)) * slit * (1 - round) * (1 - ease(bared, 0.15, 0.5)) * (1 - 0.8 * Math.max(...smiles)), touch = 1 - ease(gap, 0.8, 2.2), press = Math.max(ease(Math.min(lower, upper), 0.12, 0.4), ease(two('mouthPress') + rolled, 0.1, 0.4)) * touch * (1 - round);
    const { hint } = lips; hint.fill(0); hint[at('jaw')] = 0.55 * go('jawOpen', 0.8, 0.01) * (1 - clenched); hint[at('smile_L')] = 0.8 * smiles[0] * (1 - round); hint[at('smile_R')] = 0.8 * smiles[1] * (1 - round); hint[at('wide')] = -0.7 * round; hint[at('low')] = Math.max(0.85 * bared, 0.8 * clenched * bared ** 0.5) * (1 - tuck); hint[at('up')] = (0.12 + 0.3 * ease(two('mouthUpperUp'), 0.55, 0.85) * (1 - round)) * teeth + 0.25 * tuck; hint[at('press')] = 0.8 * press - 0.55 * flare * (1 - 0.5 * go('mouthPucker', 0.95, 0.1)); hint[at('close')] = press * Math.min(1, 1.6 * raw('jawOpen') + 2 * raw('mouthClose')); hint[at('tuck')] = 0.95 * tuck;
    const x = lips.read(rest, turn), sure = (1 - ease(lips.off, DOUBT[0], DOUBT[1])) * (1 - ease(cover, 0.25, 0.7)); this.trust += (sure - this.trust) * (sure < this.trust ? 0.75 : 0.25);
    /* lips pressed for a B look like a sulk for a moment; a real one lasts */ { const low = Math.min(x[at('smile_L')], x[at('smile_R')]), want = Math.max(ease(two('mouthFrown'), 0.05, 0.25), low < -0.55 * lips.sulk + 0.03 ? 1 : low < -0.06 ? lips.sulk : 0.25); lips.sulk += (want - lips.sulk) * (want > lips.sulk ? 0.07 : 0.14); }
    for (let i = 0; i < x.length; i++) { this.before[i] = this.kept[i]; this.kept[i] = this.trust * x[i] + (1 - this.trust) * 0.94 * this.kept[i] /* what she no longer sees fades */; }
    const way = Float64Array.from(this.kept); /* half a picture ahead, where her lips would come late for a B or a P */ for (const w of ['jaw', 'close'] as const) { const i = at(w); way[i] = clamp(way[i] + clamp(0.5 * this.trust * (this.kept[i] - this.before[i]), -0.06, 0.06), 0, w === 'jaw' ? lips.jaw : 1); }
    if (mirror) { const l = way[at('smile_L')]; way[at('smile_L')] = way[at('smile_R')]; way[at('smile_R')] = l; way[at('side')] *= -1; }

    /* brows: the finder's words for them are late and even on both sides; the points show each end of each brow */
    const up = new Float64Array(UPPER), rise = (side: number, end: number): number => { let d = 0; for (const p of BROWS[side][end]) d -= (laid[3 * p + 1] - rest[3 * p + 1]) / BROWS[side][end].length; return mm * d; };
    const slits = [0, 0]; ['Left', 'Right'].forEach((S, side) => {
      const g = (k: string, full: number, dead?: number): number => go(k + S, full, dead), inner = rise(side, 0), outer = rise(side, 1), pi = clamp((inner - 1.2) / RISE[0], 0, 1.4), po = clamp((outer - 1.4) / RISE[1], 0, 1.4), ni = go('browInnerUp', 0.8), no = g('browOuterUp', 0.88, 0.05), pd = clamp((-inner - 1.2) / DROP), nd = g('browDown', 0.55);
      up[side] = Math.max(pi, 0.5 * (pi + ni), 0.6 * no * pi ** 0.5); up[2 + side] = Math.max(no, 0.9 * po); up[4 + side] = Math.max(nd, pd * (1 - 0.7 * ni));
      const wide = open(rest, side), now = open(s.marks, side); up[8 + side] = g('eyeSquint', 0.95, 0.08); up[10 + side] = Math.max(g('eyeWide', 0.35, 0.01), 0.7 * clamp((now / wide - 1.07) / 0.25)); up[12 + side] = g('cheekSquint', 0.6);
      /* the lids: how far each is shut, by the gap between them and by what the finder says, half and half. A lid half lowered (looking down, laughing) stays half lowered; only a blink closes the eye, and that one all the way */
      const slitEye = (slits[side] = clamp((wide - now) / Math.max(0.05, wide - 0.055))), half = (slitEye + g('eyeBlink', 0.72, 0.08)) / 2, screwed = ease(raw('eyeSquint' + S), 0.5, 0.68) * (1 - ease(raw('eyeBlink' + S), 0.6, 0.76)) /* eyes screwed up are slits, but one still looks out */; up[6 + side] = (half ** 1.25 + (1 - half ** 1.25) * ease(half, 0.68, 0.9)) * (1 - 0.4 * screwed);
    });
    /* TWO EYES. A blink takes both, and fast: then they go as one. One eye narrowed for longer than a blink is meant, if gap and words agree on which; of a face turned away the finder misreads the far eye, and the near one is believed */
    { const l = up[6], q = up[7], was = this.lidsWere[0] ?? [l, q]; this.lidsWere.push([l, q]); if (this.lidsWere.length > 4) this.lidsWere.shift(); this.blink = Math.min(l - was[0], q - was[1]) > 0.16 && Math.max(l, q) > 0.4 ? 1 : this.blink * (Math.max(l, q) > 0.6 ? 0.93 : 0.75);
      const dw = raw('eyeBlinkLeft') - raw('eyeBlinkRight') + raw('eyeSquintLeft') - raw('eyeSquintRight') - ((r.face.eyeSquintLeft ?? 0) - (r.face.eyeSquintRight ?? 0)), agree = (l - q) * dw > 0 ? ease(Math.abs(dw), 0.08, 0.28) * ease(Math.abs(l - q), 0.06, 0.2) : 0; this.lone += (agree * (1 - this.blink) - this.lone) * 0.3;
      const aside = ease(Math.abs(turn), 12, 28), wink = ease(Math.abs(l - q), 0.4, 0.65), near = turn > 0 ? 1 : 0, w = 0.5 + 0.45 * aside, both = near ? w * q + (1 - w) * l : w * l + (1 - w) * q, apart = Math.max(0.9 * this.blink * (1 - wink), (0.9 - 0.75 * this.lone) * (1 - wink), 0.95 * aside * (1 - this.lone)); up[6] += apart * (both - l); up[7] += apart * (both - q);
/* and an eye narrowed on purpose stays as far open as yours is; only a wink closes it */ const i = l > q ? 0 : 1, m = this.lone * (1 - aside) * (1 - ease(slits[i], 0.84, 0.96)); up[6 + i] += m * (0.76 * slits[i] - up[6 + i]); }
    { const sureUp = 1 - ease(coverUp, 0.25, 0.7); this.trustUp += (sureUp - this.trustUp) * (sureUp < this.trustUp ? 0.75 : 0.2); for (let i = 0; i < UPPER; i++) up[i] = this.keptUp[i] = this.trustUp * up[i] + (1 - this.trustUp) * (i === 6 || i === 7 ? 0.8 : 0.97) * this.keptUp[i] /* a hand before your eyes: her brows stay, her eyes stay open */; }

    this.clench += (clenched * ease(gap, 3, 8) * (1 - tuck) * this.trust - this.clench) * 0.5; const mouth = pulls(way), m = mouth.muscles, lids: [number, number] = [0, 0], squint: [number, number] = [0, 0], frown = (up[4] + up[5]) / 2, bare = clamp(this.kept[at('up')]);
    mouth.jaw = (mouth.jaw ?? 0) - 1.4 * this.clench; /* and now her teeth meet */
    for (const side of [0, 1]) {
      const i = mirror ? 1 - side : side, add = (k: KasAd, v: number, most = 1): void => { const q = (m[k] ??= [0, 0]); q[i] = clamp(q[i] + v, 0, most); }, down = 0.75 * up[4 + side] + 0.25 * up[5 - side], shut = up[6 + side], narrow = up[8 + side];
      const smile = Math.max(0, way[at(i ? 'smile_R' : 'smile_L')]); add('goz_dis', 0.3 * up[12 + side] + 0.16 * smile + 0.25 * narrow * (0.4 + 0.6 * down)); /* nose and upper lip go up together in a snarl; the finder never says so */ add('kanat_kaldiran', (0.35 * go(side ? 'noseSneerRight' : 'noseSneerLeft', 0.7, 0.08) + 0.4 * frown * bare) * (1 - 0.4 * bare));
      add('alin_ic', 1.05 * up[side] * (1 - 0.8 * down), 1.5); add('alin_dis', 1.05 * up[2 + side] * (1 - 0.5 * down), 1.5); add('kas_catan', 1.35 * down, 1.5); add('inen', 1.0 * down, 1.2);
      lids[i] = shut - 0.17 * up[10 + side] * (1 - ease(shut, 0, 0.3)); squint[i] = Math.min(0.75, 0.6 * narrow + 0.26 * smile ** 1.4 /* a smile that stops below the eyes looks false */) * (1 - shut);
    }
    const f = (k: string): number => (s.face[k] ?? 0) - (r.face[k] ?? 0), to = mirror ? -1 : 1, look = (f('eyeLookOutLeft') + f('eyeLookInRight') - f('eyeLookInLeft') - f('eyeLookOutRight')) / 2, tall = (f('eyeLookUpLeft') + f('eyeLookUpRight') - f('eyeLookDownLeft') - f('eyeLookDownRight')) / 2;
    /* degrees for one unit: so much that eyes which stay on the screen while the head turns do so on her as well */
    return { toViewer: true, ...mouth, lids, squint, eyes: [to * clamp(38 * look, -32, 32), clamp(35 * tall, -22, 20)], head: [to * clamp(s.head[0] - r.head[0], -42, 42), clamp(s.head[1] - r.head[1] - 0.2 * (mouth.jaw ?? 0) /* a dropped jaw looks like a raised chin */, -24, 24), to * clamp(s.head[2] - r.head[2], -24, 24)], puff: 0.8 * go('cheekPuff', 0.6) };
  }
}
