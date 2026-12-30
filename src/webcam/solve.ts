/**
 * WHAT THE CAMERA SAW, IN HER MUSCLES. The face finder gives 52 named movements of your face, each 0 to 1, and how your head stands. Here they become pulls on her
 * own muscles. The sizes come from her pictures: a photograph and her render had to read the same to the face finder (0.84 of a smile in both, for example).
 */
import type { PuppetPose } from '../person/puppet.ts';
import type { KasAd } from '../huy/kanal.ts';

/** One look at you: the named movements, and turn, nod and lean of your head in degrees. */
export interface Seen { face: Record<string, number>; head: [number, number, number] }
const clamp = (x: number, a = 0, b = 1): number => Math.max(a, Math.min(b, x)), DEG = 180 / Math.PI;
/** The face finder's matrix (column by column, y up, z toward the camera) as turn to your left, nod up, lean to your left shoulder. */
export const headOf = (m: ArrayLike<number>): [number, number, number] => [Math.atan2(m[8], m[10]) * DEG, Math.atan2(m[9], Math.hypot(m[8], m[10])) * DEG, -Math.atan2(m[1], m[5]) * DEG];

export class Solver {
  private rest: Seen | null = null; private sum: Record<string, number> = {}; private head = [0, 0, 0]; private n = 0;
  /** Pictures of your relaxed face to average before she follows. */ constructor(private readonly need = 18, /** like a mirror: your left moves the side you see on your left */ public mirror = true) {}
  /** Learn your relaxed face again. */ reset(): void { this.rest = null; this.sum = {}; this.head = [0, 0, 0]; this.n = 0; }
  get ready(): boolean { return this.rest !== null; }
  solve(s: Seen): PuppetPose | null {
    if (!this.rest) { /* a smile or an open mouth is nobody's rest: wait it out, but not for ever */ const calm = (s.face.jawOpen ?? 0) < 0.12 && (s.face.mouthSmileLeft ?? 0) < 0.45 && (s.face.eyeBlinkLeft ?? 0) < 0.45; if (!calm && this.n > -60) { if (this.n <= 0) this.n--; return null; } if (this.n < 0) this.n = 0; for (const k in s.face) this.sum[k] = (this.sum[k] ?? 0) + s.face[k]; for (const i of [0, 1, 2]) this.head[i] += s.head[i]; if (++this.n < this.need) return null; const n = this.n; this.rest = { face: Object.fromEntries(Object.entries(this.sum).map(([k, v]) => [k, v / n])), head: this.head.map((v) => v / n) as Seen['head'] }; }
    const r = this.rest, /** how far a movement has gone from your rest toward `full` */ go = (k: string, full: number, dead = 0.04): number => { const a = Math.min(0.6 * full, r.face[k] ?? 0); return clamp(((s.face[k] ?? 0) - a - dead) / Math.max(0.1, full - a - dead)); };
    let teeth = 0; const jaw = 27 * go('jawOpen', 1, 0.03), open = clamp(jaw / 6), m: Partial<Record<KasAd, [number, number]>> = {}, lids = [0, 0], squint = [0, 0], down = go('browDownLeft', 0.6) + go('browDownRight', 0.6);
    ['Left', 'Right'].forEach((S, side) => {
      const i = this.mirror ? 1 - side : side, put = (k: KasAd, v: number): void => { (m[k] ??= [0, 0])[i] = clamp(v); }, g = (k: string, full: number, dead?: number): number => go(k + S, full, dead);
      const smile = g('mouthSmile', 0.88), up = g('mouthUpperUp', 0.6), sneer = g('noseSneer', 0.6), blink = g('eyeBlink', 0.55, 0.1), pucker = go('mouthPucker', 0.97, 0.25) * (1 - smile), funnel = go('mouthFunnel', 0.6), press = g('mouthPress', 0.6), roll = (go('mouthRollLower', 0.6) + go('mouthRollUpper', 0.6)) / 2;
      put('elmacik_buyuk', smile * (0.82 - 0.17 * smile)); put('gulme', 0.55 * Math.max(0, smile - 0.45) + 0.1 * smile * open); put('gamze', 0.35 * g('mouthDimple', 0.6) + 0.25 * g('mouthStretch', 0.6)); put('goz_dis', 0.16 * smile + 0.1 * smile * open + 0.2 * g('cheekSquint', 0.6));
      teeth = Math.max(teeth, Math.min(1, 2 * up) * smile); put('dudak_kaldiran', 0.72 * up * (1 - 0.45 * open) + 0.15 * sneer); put('kanat_kaldiran', 0.45 * sneer); put('kose_indiren', 0.55 * g('mouthFrown', 0.45, 0.02) * (1 - smile)); put('altdudak_indiren', 0.4 * g('mouthLowerDown', 0.7, 0.08));
      put('cene_ucu', 0.5 * go('mouthShrugLower', 0.7)); put('agiz_dis', 0.42 * pucker + 0.22 * funnel); put('agiz_ic', 0.12 * smile * up + 0.45 * Math.max(press * 0.7, roll) * (1 - open));
      put('alin_ic', 0.6 * Math.max(go('browInnerUp', 0.75), 0.75 * (go('browOuterUpLeft', 0.85, 0.06) + go('browOuterUpRight', 0.85, 0.06)) / 2 * (1 - down / 2))); put('alin_dis', 0.5 * g('browOuterUp', 0.85, 0.06)); put('kas_catan', 0.35 * go('browDown' + S, 0.55)); put('inen', 0.3 * down * 0.5);
      lids[i] = blink > 0.02 ? blink : -0.05 * g('eyeWide', 0.5); squint[i] = 0.35 * g('eyeSquint', 0.95, 0.08) * (1 - blink);
    });
    const f = (k: string): number => (s.face[k] ?? 0) - (r.face[k] ?? 0), way = this.mirror ? -1 : 1, look = (f('eyeLookOutLeft') + f('eyeLookInRight') - f('eyeLookInLeft') - f('eyeLookOutRight')) / 2, high = (f('eyeLookUpLeft') + f('eyeLookUpRight') - f('eyeLookDownLeft') - f('eyeLookDownRight')) / 2;
    return { toViewer: true, muscles: m, jaw: jaw + 1.5 * teeth * (1 - open) /* teeth part a little when they show */, jawSide: way * 3 * (f('jawLeft') - f('jawRight')), lids: lids as [number, number], squint: squint as [number, number], eyes: [way * clamp(32 * look, -28, 28), clamp(24 * high, -18, 16)], head: [way * clamp(s.head[0] - r.head[0], -42, 42), clamp(s.head[1] - r.head[1] - 0.25 * jaw /* a dropped jaw looks like a raised chin */, -24, 24), way * clamp(s.head[2] - r.head[2], -24, 24)], puff: 0.8 * go('cheekPuff', 0.6) };
  }
}
