/**
 * KANALLAR ve ZAMAN: huyun oynattığı her şey (kas, çene, kapak, baş, omuz…) numaralı bir kanaldır. Bir iş, kanallara yazılmış zaman izlerinden oluşur; izler toplanır,
 * en sonda her kanal kendi süzgecinden geçer (kas elektrikten ~50 ms sonra kasılır; baş ağırdır). Böylece hiçbir kanal sıçramaz.
 * Yan: 0 adamın solu (+x), 1 sağı. Baş açıları derece: sapma + soluna, eğim + yukarı, yatma + sol omzuna. Uzunluk mm.
 */
import { gauss, kis } from '../goz/olcu.ts';

/** `src/fizik/kas.ts` KASLAR ile aynı ad, aynı sıra (sınama karşılaştırır): kas no = 2 × sıra + yan. */
export const KAS = ['alin_ic', 'alin_dis', 'kas_catan', 'inen', 'goz_dis', 'goz_kapak', 'kanat_kaldiran', 'dudak_kaldiran', 'elmacik_buyuk', 'gamze', 'kose_indiren', 'altdudak_indiren', 'cene_ucu', 'agiz_dis', 'agiz_ic', 'gulme', 'kanat_acan'] as const;
export type KasAd = (typeof KAS)[number];
/** Kanalın 1'i = bu adamın yüzünde o kasın GÜÇLÜ ama doğal kasılması, kasın yolunun payı olarak. Ölçü: aynı adamın on altı ifadesi (üretilmiş portreler) ile dinlenme karesi arasındaki optik akışa oturan paylar (24.12). Önceden 1 = kasın bütün yolu (köşe 14 mm); gerçek kahkahada köşe 7,5 mm gider. */
export const OLCU: Record<KasAd, number> = { alin_ic: 0.5, alin_dis: 0.5, kas_catan: 0.35, inen: 0.8, goz_dis: 0.55, goz_kapak: 0.5, kanat_kaldiran: 0.6, dudak_kaldiran: 0.7, elmacik_buyuk: 0.65, gamze: 0.5, kose_indiren: 0.4, altdudak_indiren: 0.4, cene_ucu: 0.6, agiz_dis: 0.4, agiz_ic: 0.5, gulme: 0.35, kanat_acan: 0.8 };
export const olcu = KAS.map((k) => OLCU[k]);
const KN = 2 * KAS.length;
export const kasKanal = (ad: KasAd, yan: number): number => 2 * KAS.indexOf(ad) + yan;
/** Kas dışındaki kanallar. ust / alt: mimiğin kapak payı (0 açık, 1 kapalı; kırpma ayrı); omuz mm; girtlak 0–1; dil 0–1 dışarı (eksi: ağzın tabanına çekik, −1 … 0), dilYan −1…1; gogus: gülme / hapşırma sarsıntısı. */
export const C = { cene: KN, ceneYan: KN + 1, basinc: KN + 2, ust: KN + 3, alt: KN + 5, sap: KN + 7, egi: KN + 8, yat: KN + 9, x: KN + 10, y: KN + 11, z: KN + 12, omuz: KN + 13, girtlak: KN + 15, dil: KN + 16, dilYan: KN + 17, gogus: KN + 18, bakX: KN + 19, bakY: KN + 20 } as const;
export const KANAL_N = KN + 21;
/** Kanal sınırları: [en az, en çok, süzgeç hızı ω (1/sn), hız sınırı (birim/sn), ivme sınırı (birim/sn²)]; son ikisi sınama içindir (t). Kas: kasılma gecikmesi 2/ω ≈ 60 ms; 6/sn: hiçbir ifade iki karede sıçramaz. */
export const SINIR: [number, number, number, number, number][] = Array.from({ length: KANAL_N }, () => [0, 1, 32, 6, 400]);
const s = (k: number, a: number, b: number, w: number, v: number, i: number): void => { SINIR[k] = [a, b, w, v, i]; };
s(C.cene, 0, 30, 40, 260, 9000); s(C.ceneYan, -6, 6, 30, 70, 2000); s(C.basinc, 0, 1.2, 40, 14, 700); for (const y of [0, 1]) { s(C.ust + y, -0.5, 1, 60, 20, 1400); /* şaşkınlıkta kaş, güçlü kasılmanın üstüne çıkar */ for (const a of ['alin_ic', 'alin_dis'] as const) s(kasKanal(a, y), 0, 1.6, 32, 7, 480); s(kasKanal('elmacik_buyuk', y), 0, 1, 32, 7, 400); /* gülerken yüzüne vurulunca gülüş 0,1 sn'de söner: 6,6/sn */ s(C.alt + y, 0, 1, 50, 18, 1200); /* kırpmanın tepe hızı 1,5 / 90 ms ≈ 17/sn */ s(C.omuz + y, -8, 24, 24, 220, 5000); }
s(C.sap, -28, 28, 20, 120, 2600); s(C.egi, -22, 18, 20, 120, 2600); s(C.yat, -18, 18, 20, 100, 2600); for (const k of [C.x, C.y, C.z]) s(k, -40, 40, 22, 320, 6000); s(C.girtlak, 0, 1, 40, 10, 500); s(C.dil, -1, 1, 40, 12, 600); s(C.dilYan, -1, 1, 30, 20, 700); s(C.gogus, -6, 6, 40, 220, 9000); s(C.bakX, -40, 40, 60, 900, 60000); s(C.bakY, -30, 30, 60, 900, 60000);

/** En az sarsıntılı geçiş (beşinci derece): başta ve sonda hız, ivme 0. */
export const gecis = (u: number): number => (u <= 0 ? 0 : u >= 1 ? 1 : u * u * u * (10 - 15 * u + 6 * u * u));
/** Zaman izi: [t0, v0, t1, v1, …] noktaları arasında `gecis`. */
export interface Iz { k: number; a: number[] }
export function izDeger(z: Iz, t: number): number {
  const { a } = z, n = a.length; if (t <= a[0] || t >= a[n - 2]) return t <= a[0] ? a[1] : a[n - 1]; let i = 0; while (t > a[i + 2]) i += 2;
  return (a[i + 1] + (a[i + 3] - a[i + 1]) * gecis((t - a[i]) / (a[i + 2] - a[i])));
}
/** Gezinti: rastgele yere kısa sürede gider, rastgele süre orada bekler. Dönemsiz; sürekli salınan baş sarkaç gibi durur, insan yer değiştirir ve durur. */
export class Gez {
  private t = 0; private T = 0; private bek = 0; private a = 0; private b = 0; x = 0; private readonly r: () => number; private readonly g: number; private readonly s: [number, number]; private readonly d: [number, number];
  constructor(r: () => number, g: number, sure: [number, number], dur: [number, number] = [0, 0]) { this.r = r; this.g = g; this.s = sure; this.d = dur; this.a = this.b = this.x = 0; this.bek = r() * dur[1]; }
  adim(h: number): number {
    this.t += h; if (this.t >= this.T + this.bek) { const { r, s, d } = this; this.a = this.b; this.t = 0; this.T = s[0] + (s[1] - s[0]) * r(); this.bek = d[0] + (d[1] - d[0]) * r() ** 2; this.b = this.g * kis(gauss(r), -2.2, 2.2); }
    return (this.x = this.a + (this.b - this.a) * gecis(this.t / this.T));
  }
}
/** Duruş: oturan insan 5–14 sn'de bir, 1–1,5 sn'de, bütün eksenlerde BİRLİKTE yer değiştirir; arada durur. */
export class Durus {
  private t = 0; private T = 1.2; private bek: number; private readonly a: number[]; private readonly b: number[]; private readonly r: () => number; private readonly g: number[]; readonly x: number[]; /** Bu adımda yeni harekete başladı. */ yeni = false;
  constructor(r: () => number, g: number[]) { this.r = r; this.g = g; this.a = g.map(() => 0); this.b = [...this.a]; this.x = [...this.a]; this.bek = 3 + 6 * r(); }
  /** Beklemeyi kısaltır: süren hareket biter, sonra başka duruşa geçer. */ yenile(): void { this.bek = 0; }
  adim(h: number): number[] {
    const { r } = this; this.t += h; this.yeni = false; if (this.t >= this.T + this.bek) { this.t = 0; this.T = 1.4 + 0.7 * r(); this.bek = 5 + 9 * r() - this.T; const k = r() < 0.6 ? 0.5 : 1; this.g.forEach((q, i) => { this.a[i] = this.x[i]; this.b[i] = (1 - k) * this.b[i] + k * q * kis(gauss(r), -1.7, 1.7); }); this.yeni = true; }
    const u = gecis(this.t / this.T); for (let i = 0; i < this.x.length; i++) this.x[i] = this.a[i] + (this.b[i] - this.a[i]) * u; return this.x;
  }
}
/** Bütün kanalların son süzgeci (kritik sönümlü ikinci derece); hız sınırı burada uygulanır: üst üste binen işler hiçbir kası insandan hızlı oynatmaz. */
/* a real laugh pulls the lower lip far lower than any chatter does: only this muscle may go to twice its natural measure */ for (const y of [0, 1]) SINIR[kasKanal('altdudak_indiren', y)][1] = 2;
/** Kanalın üst sınırı. */ export const EN_COK = Float64Array.from(SINIR, (q) => q[1]); const EN_AZ = Float64Array.from(SINIR, (q) => q[0]), W = Float64Array.from(SINIR, (q) => q[2]), HIZ = Float64Array.from(SINIR, (q) => 0.98 * q[3]);
export class Suzgec {
  readonly x = new Float64Array(KANAL_N); readonly v = new Float64Array(KANAL_N);
  /** `basW`: başın süzgeç hızı (boşta ağır, tepkide çevik). */
  adim(h: number, hedef: Float64Array, basW: number): void { const { x, v } = this; for (let k = 0; k < KANAL_N; k++) { const w = k >= C.sap && k <= C.z ? basW : W[k], q = hedef[k], c = q < EN_AZ[k] ? EN_AZ[k] : q > EN_COK[k] ? EN_COK[k] : q; const u = v[k] + h * (w * w * (c - x[k]) - 2 * w * v[k]), z = HIZ[k]; v[k] = u > z ? z : u < -z ? -z : u; x[k] += h * v[k]; } }
}
