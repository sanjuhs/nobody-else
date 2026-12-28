/** ÇOCUKKEN NAZİK: tutan el hafifler, yüz gülümser; acı, korku, öfke yok, yaşlı adamın sesi çıkmaz. 18'den sonra hiçbir şeye dokunmaz. Çocuğun kendi mizacını `huy` yazacak. */
import type { DokunOlay } from '../huy/huy.ts';
import { kasNo } from '../fizik/kas.ts';
import { agirlik, karis, SAYI } from './yas.ts';

/** 1: çocuk (≤ 14), 0: erişkin (≥ 18). */ export const nazikPay = (yas: number): number => { const t = Math.max(0, Math.min(1, (18 - yas) / 4)); return t * t * (3 - 2 * t); };
/** Somurtan, geren, acıyan yüzün kasları; kırpma ayrı yoldan gelir, etkilenmez. */
const SUSAN = ['kas_catan', 'inen', 'kose_indiren', 'kanat_acan', 'kanat_kaldiran', 'dudak_kaldiran', 'altdudak_indiren', 'cene_ucu', 'gulme'] as const, GULEN = [['elmacik_buyuk', 0.5], ['goz_dis', 0.34], ['gamze', 0.14], ['alin_dis', 0.1]] as const;
/** Çocuğun dingin yüzü: 58'in durgunluğu küskün okunuyor, ağız köşesi belli belirsiz kalkık durur. */ const DINGIN = 0.24;
export class Nazik {
  private gul = 0; private t = 0; private pay = 0; private tutus = 1;
  yasla(yas: number): void { this.pay = nazikPay(yas); this.tutus = karis(agirlik(yas), SAYI.tutus); }
  /** Elin çekişinin çarpanı. */ get guc(): number { return this.tutus; } get sessiz(): boolean { return this.pay > 0.5; }
  /** Huya giden dokunuşlar: tutma ve basma okşama sayılır. */ olaylar(o: DokunOlay[], dt: number): DokunOlay[] { this.t += dt; const eller = o.some((q) => q.tur !== 'birak'); this.gul += ((eller ? 1 : 0) - this.gul) * (1 - Math.exp(-dt / (eller ? 0.22 : 0.7))); return this.pay < 0.5 ? o : o.map((q) => (q.tur === 'birak' ? q : { tur: 'oksa', no: q.no, bolge: q.bolge, yan: q.yan, kuvvet: 0.5 * (q.kuvvet ?? 0.5) })); }
  /** Yüzün kasları (0–1, kas numarasıyla): olumsuzlar söner, dokununca gülümser, kıkırdarken titrer. */
  kaslar(kas: Float32Array): Float32Array { const p = this.pay; if (!p) return kas; const y = kas.slice(), k = this.gul * p, titre = 1 + 0.16 * this.gul * Math.sin(29 * this.t) * Math.max(0, Math.sin(2.3 * this.t)); for (const yan of [0, 1] as const) { for (const a of SUSAN) y[kasNo(a, yan)] *= 1 - p; for (const [a, v] of GULEN) { const i = kasNo(a, yan); y[i] = Math.min(1, Math.max(y[i], v * (k * titre + (1 - this.gul) * DINGIN * p))); } } return y; }
}
