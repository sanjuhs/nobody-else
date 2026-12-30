/**
 * THE PUPPET: someone else moves her face. The webcam (src/webcam) sends what it sees about thirty times a second; here it is smoothed and laid over what she
 * would do on her own. Her breathing, her small eye movements and the physics of her skin go on underneath, so she never turns into a mask.
 */
import { KAS, kasKanal, type KasAd } from '../huy/kanal.ts';

/** One picture's worth: muscles left and right (0 to 1, her left first), jaw in degrees, lids 0 open to 1 shut, eyes in the head and head on the neck in degrees. */
export interface PuppetPose { muscles?: Partial<Record<KasAd, [number, number]>>; jaw?: number; jawSide?: number; lids?: [number, number]; /** lower lids, 0 to 1 */ squint?: [number, number]; eyes?: [number, number]; /** turn to her left, nod up, lean to her left shoulder */ head?: [number, number, number]; puff?: number; /** angles count from the viewer, not from straight ahead */ toViewer?: boolean }
const N = 2 * KAS.length, JAW = N, SIDE = N + 1, LID = N + 2, SQ = N + 4, EYE = N + 6, HEAD = N + 8, PUFF = N + 11, ALL = N + 12;
export class Puppet {
  /** 0: she is herself, 1: the puppet leads. */ share = 0; private wanted = 0; readonly x = new Float64Array(ALL); private readonly v = new Float64Array(ALL); private readonly aim = new Float64Array(ALL); private quiet = 0;
  /** null lets go. */ pose(p: PuppetPose | null): void {
    this.wanted = p ? 1 : 0; this.quiet = 0; if (!p) return; const a = this.aim; a.fill(0); for (const k in p.muscles) for (const s of [0, 1]) a[kasKanal(k as KasAd, s)] = Math.min(1, Math.max(0, p.muscles[k as KasAd]![s]));
    a[JAW] = p.jaw ?? 0; a[SIDE] = p.jawSide ?? 0; for (const s of [0, 1]) { a[LID + s] = p.lids?.[s] ?? 0; a[SQ + s] = p.squint?.[s] ?? 0; a[EYE + s] = p.eyes?.[s] ?? 0; } for (const i of [0, 1, 2]) a[HEAD + i] = p.head?.[i] ?? 0; a[PUFF] = p.puff ?? 0;
  }
  /** One step of 1/120 s. A picture that stays away for a second lets go by itself. */ step(h: number): boolean {
    this.quiet += h; const on = this.wanted && (this.quiet < 1 || this.hold) ? 1 : 0; this.share += (on - this.share) * (1 - Math.exp(-h / 0.18)); if (this.share < 1e-3) { this.share = 0; if (!on) return false; }
    for (let i = 0; i < ALL; i++) { const w = i >= LID && i < SQ ? 60 : i >= HEAD && i < PUFF ? 16 : 30, a = w * w * (this.aim[i] - this.x[i]) - 2 * w * this.v[i]; this.v[i] += h * a; this.x[i] += h * this.v[i]; } return true;
  }
  /** Keep the last pose for ever (pictures, tests). */ hold = false;
  mix(own: number, i: number): number { return own + this.share * (this.x[i] - own); }
  get jaw(): number { return JAW; } get side(): number { return SIDE; } get lid(): number { return LID; } get squint(): number { return SQ; } get eye(): number { return EYE; } get head(): number { return HEAD; } get puff(): number { return PUFF; }
}
