/**
 * Bölge sayıları: yüz düzleminde (x sağ, y yukarı, mm) nerede hangi deri var.
 * Baş ağı gelince `Yuz.agirlik` biçimin bölge haritasından okunur; yoksa aşağıdaki Gauss lekeleri kullanılır.
 */

/** UV karesi ↔ yüz düzlemi. Kare `mm` kenarlı; bütün başta 400. Baş için `basta.ts: yuzKur` bütün alanları doldurur; düz deneme parçası (`duzYuz`) yalnız ilk üçünü. */
export interface Yuz {
  mm: number; konum(u: number, v: number): [number, number]; uv(x: number, y: number): [number, number]; /** `ADLAR` sırasında */ agirlik?(u: number, v: number): number[];
  /** √metrik (a11, a12, a22): UV'de 1 mm'lik adım → gerçek mm */ olcek?(u: number, v: number): [number, number, number]; /** oluk yönü (cos2θ, sin2θ), √metrik çerçevesinde */ yonu?(u: number, v: number): [number, number]; sakal?(u: number, v: number): number; /** deri noktasının yeri, mm (ada dışında en yakın kenar) */ yer?(u: number, v: number): [number, number, number]; /** kırmızı kenara uzaklık, mm, + içeride */ dudak?(u: number, v: number): number; /** ağız içine geçiş çizgisine uzaklık, mm */ islak?(u: number, v: number): number; /** göz kapağı içi ve ağız içi zarı, 0–1 */ ic?(u: number, v: number): number; /** > 0,05: hücre kaydı tutulur; < 0: ada dışı */ oncelik?(u: number, v: number): number;
}

/** n: bütün ağızlar, nG: gözle görülen (adet/cm²); d mm; Dg µm; uz: uzama; L mm; D µm; a: yönlülük; yag 0–1; mel, kan: ADAM'a göre çarpan (yanak = 1); ok: oksijen; sakal 0–1. */
export interface Bolge { n: number; nG: number; d: number; Dg: number; uz: number; L: number; D: number; a: number; yag: number; mel: number; kan: number; ok: number; sakal: number }
const B = (n: number, nG: number, d: number, Dg: number, uz: number, L: number, D: number, a: number, yag: number, mel: number, kan: number, ok = 0.75, sakal = 0): Bolge => ({ n, nG, d, Dg, uz, L, D, a, yag, mel, kan, ok, sakal });
export const BOLGE = {
  alin: B(290, 45, 0.3, 85, 1.2, 0.45, 14, 1.4, 0.7, 1.84, 1.35, 0.84, 0), kasarasi: B(250, 60, 0.3, 90, 1.2, 0.45, 15, 1.3, 0.75, 1.67, 1.53, 0.82, 0),
  sakak: B(200, 42, 0.29, 85, 1.3, 0.5, 20, 1.5, 0.32, 1.75, 1.5, 0.86, 0), gozalti: B(100, 0, 0.1, 15, 1, 0.48, 16, 1.8, 0.35, 1.7, 1.7, 0.8, 0),
  kazayagi: B(120, 28, 0.27, 62, 1.4, 0.5, 19, 1.9, 0.32, 1.65, 1.6, 0.84, 0), burunsirti: B(220, 50, 0.29, 80, 1.1, 0.42, 7, 1.1, 0.88, 1.77, 1.95, 0.82, 0),
  burunucu: B(200, 75, 0.33, 90, 1.05, 0.4, 5.5, 1, 0.92, 1.57, 3.1, 0.85, 0), burunkanadi: B(200, 80, 0.36, 105, 1.2, 0.4, 6, 1.1, 0.92, 1.4, 3.2, 0.85, 0),
  elmacik: B(220, 60, 0.33, 92, 1.4, 0.5, 15, 1.3, 0.5, 1.44, 2.6, 0.87, 0), yanak: B(200, 45, 0.34, 95, 1.6, 0.5, 15, 1.3, 0.45, 1.44, 2.15, 0.87, 0.3),
  oluk: B(200, 70, 0.35, 120, 1.5, 0.48, 14, 1.5, 0.65, 1.44, 1.82, 0.8, 0.25), ustdudak: B(200, 35, 0.26, 60, 1.2, 0.45, 15, 1.4, 0.5, 1.44, 1.95, 0.8, 0.9),
  dudak: B(0, 0, 0.1, 10, 1, 0.5, 14, 1.25, 0.6, 1.08, 4.7, 0.62, 0), cene: B(220, 60, 0.32, 90, 1.1, 0.45, 15, 1.1, 0.65, 1.44, 2.0, 0.8, 0.85),
  cenealti: B(150, 20, 0.27, 50, 1.3, 0.52, 18, 1.4, 0.35, 1.42, 1.23, 0.8, 0.7), boyun: B(120, 15, 0.28, 50, 1.3, 0.55, 22, 1.7, 0.25, 1.61, 1.76, 0.82, 0.4),
  kulak: B(100, 26, 0.27, 75, 1, 0.5, 13, 1, 0.4, 1, 2.31, 0.85, 0), kapak: B(100, 0, 0.1, 12, 1, 0.44, 8, 1.6, 0.35, 1.7, 1.7, 0.76, 0), kafa: B(250, 30, 0.2, 70, 1, 0.6, 14, 1, 0.6, 1.61, 1.12, 0.82, 0),
} satisfies Record<string, Bolge>;
export type Ad = keyof typeof BOLGE;
/** hücre ağının en az gücü (mm): ölçülen bundan düşükse (gölge) bu */
export const AG_TABAN: [Ad, number][] = [['kazayagi', 0.011], ['elmacik', 0.014], ['sakak', 0.014], ['yanak', 0.013], ['alin', 0.013], ['cene', 0.008], ['oluk', 0.008]];
/** dağınık kızarıklığın payı (harita.wgsl `kizarik`): burunda çok, yanakta bulut bulut, alında seyrek */
export const KIZARIK: [Ad, number][] = [['burunucu', 1.1], ['burunkanadi', 1.2], ['burunsirti', 0.9], ['elmacik', 1.15], ['yanak', 1.25], ['alin', 0.8], ['kasarasi', 0.5], ['cene', 0.45], ['oluk', 0.5], ['kazayagi', 0.45], ['sakak', 0.75], ['ustdudak', 0.3], ['boyun', 0.35], ['kulak', 0.4]];
/** Çil yoğunluğu ve kızarıklık alacasının genliği, 0–1. */
export const CIL: Partial<Record<Ad, number>> = { alin: 0.6, kasarasi: 0.5, sakak: 0.55, burunsirti: 1, burunucu: 0.6, burunkanadi: 0.45, elmacik: 1, gozalti: 0.6, kapak: 0.1, kazayagi: 0.6, yanak: 0.45, ustdudak: 0.25, cene: 0.15, boyun: 0.2, kulak: 0.35, kafa: 0.3 };
/** Kubbe kabartısının bölge payı (ten.ts `kubbe` × bu): göz altı ve alın en belirgin. */
export const KUBBE: Partial<Record<Ad, number>> = { alin: 0.9, kasarasi: 1, sakak: 0.9, gozalti: 1.1, kapak: 0.7, kazayagi: 1, burunsirti: 1.25, burunucu: 0.9, burunkanadi: 0.6, elmacik: 0.9, yanak: 0.8, oluk: 0.8, ustdudak: 0.7, dudak: 0, cene: 0.8, cenealti: 0.7, boyun: 0.9, kulak: 0.4, kafa: 0.9 /* saç sınırının altındaki açık deri düz bant gibi kalmasın */ };
export const ALACA: Partial<Record<Ad, number>> = { alin: 0.2, kasarasi: 0.6, sakak: 0.65, kazayagi: 0.5, burunsirti: 0.9, burunucu: 1, burunkanadi: 1, elmacik: 0.95, yanak: 0.85, oluk: 0.8, cene: 0.75, ustdudak: 0.6, dudak: 0.5, kulak: 1.1, boyun: 0.8, cenealti: 0.7 };
export const ADLAR = Object.keys(BOLGE) as Ad[];

/** Merkez ve yarıçap (mm, +x yanı; aynası kendiliğinden). İşaret noktaları varsayılanlar. */
const YER: [Ad, number, number, number][] = [['alin', 0, 76, 20], ['alin', 34, 74, 18], ['kasarasi', 0, 38, 8], ['sakak', 64, 46, 14], ['gozalti', 30, 6, 7], ['kazayagi', 57, 17, 9], ['burunsirti', 0, 10, 9], ['burunucu', 0, -18, 8],
  ['burunkanadi', 17, -24, 5], ['elmacik', 48, -8, 12], ['yanak', 52, -40, 17], ['oluk', 31, -40, 4], ['ustdudak', 0, -44, 6], ['ustdudak', 15, -46, 6], ['cene', 0, -84, 12], ['cene', 20, -84, 13], ['cenealti', 25, -108, 12], ['boyun', 0, -140, 25], ['boyun', 40, -140, 25]];
/** Kırmızı dudak: ağız çizgisi y = -56, köşe ±27; üst 7 mm (ortada çentik), alt 10 mm. 0–1. */
export const dudakMi = (x: number, y: number): number => {
  const t = Math.min(1, Math.abs(x) / 27), s = Math.sqrt(Math.max(0, 1 - t * t)), ust = -56 + 7.2 * s * (1 - 0.13 * Math.exp(-((x / 3.4) ** 2))) * (1 - 0.35 * t), alt = -56 - 10 * s, k = 1;
  const f = (e: number) => 1 / (1 + Math.exp(-e / (k / 4))); return s > 0 ? f(ust - y) * f(y - alt) : 0;
};
export function agirlik(x: number, y: number, dudakla = true): number[] {
  const w = ADLAR.map(() => 0); for (const [ad, cx, cy, r] of YER) for (const s of cx ? [1, -1] : [1]) w[ADLAR.indexOf(ad)] += Math.exp(-((x - s * cx) ** 2 + (y - cy) ** 2) / (2 * r * r)) ** 1.5 + 1e-12;
  const t = w.reduce((a, b) => a + b), d = dudakla ? dudakMi(x, y) : 0, i = ADLAR.indexOf('dudak'); return w.map((v, k) => (v / t) * (1 - d) + (k === i ? d : 0));
}

/** Langer / gevşek deri çizgileri: çıpa (x, y mm, açı derece). -x yanı aynalanır (180 - açı). */
const YON: [number, number, number][] = [[0, 60, 0], [0, 75, 0], [0, 92, 0], [22, 58, 4], [25, 75, 2], [45, 62, 8], [48, 80, 0], [0, 38, 90], [9, 36, 82], [0, 24, 5], [58, 24, 20], [60, 17, -4], [56, 8, -28], [64, 34, 38], [66, 48, 50], [30, 5, 12], [20, 4, 155], [42, 5, 25], [20, 25, 22], [30, 24, 2], [41, 24, -14], [22, 32, 14], [32, 32, 0], [44, 31, -12], [0, 8, 0], [5, 0, -8], [0, -16, 0],
  [17, -22, 105], [24, -30, 114], [32, -42, 112], [36, -56, 98], [45, -10, 128], [55, -12, 120], [48, -30, 116], [58, -40, 112], [50, -58, 102], [62, -60, 100], [0, -45, 90], [10, -46, 88], [20, -48, 80], [0, -56, 90], [12, -56, 90], [22, -56, 90], [0, -74, 0], [0, -92, 0], [18, -80, 22], [30, -88, 40], [34, -70, 95], [30, -112, 10], [0, -118, 0], [0, -150, 0], [45, -140, 6]];
/** cos2θ, sin2θ: 180° belirsizliği olduğu için açı değil çift açı ortalanır. */
export function yon(x: number, y: number): [number, number] {
  let c = 1e-9, s = 0; for (const [ax, ay, d] of YON) for (const k of ax ? [1, -1] : [1]) { const w = Math.exp(-((x - k * ax) ** 2 + (y - ay) ** 2) / 128) + 1e-7 / (1 + (x - k * ax) ** 2 + (y - ay) ** 2), t = ((k > 0 ? d : 180 - d) * Math.PI) / 90; c += w * Math.cos(t); s += w * Math.sin(t); }
  const l = Math.hypot(c, s) || 1; return [c / l, s / l];
}

/** 8 / 25 / 40 / 58 / 75 / 90 yaş çarpanları, arada doğrusal. leke: bu değerin altında kalan leke görünmez; mel, kan, ok: ten solar, sararır. */
const YASLAR = [8, 25, 40, 58, 75, 90], SON = { gozenek: 0.85, uzama: 1.7, L: 1.2, D: 1.2, ikincil: 0.5, a: 1.4, D0: 1.9, D1: 1.35, ince: 1, leke: 0, damar: 1.6, mel: 1.12, kan: 0.88, ok: 0.93, yag: 0.65, ak: 1 } /* 90 yaş */, ILK = { gozenek: 0.15, uzama: 0.1, L: 0.75, D: 0.5, ikincil: 1.8, a: 0.3, D0: 0, D1: 0.35, ince: 0, leke: 1, damar: 0, mel: 0.93, kan: 1.03, ok: 1.03, yag: 0.6, ak: 0 } /* 8 yaş */, YT = { gozenek: [0.65, 0.85, 1, 1], uzama: [0.15, 0.55, 1, 1.5], L: [0.8, 0.88, 1, 1.12], D: [0.7, 0.85, 1, 1.15], ikincil: [1.6, 1.3, 1, 0.6], a: [0.4, 0.7, 1, 1.3], D0: [0.03, 0.35, 1, 1.6], D1: [0.45, 0.75, 1, 1.2], ince: [0.05, 0.25, 0.6, 0.9], leke: [1, 0.86, 0.42, 0], damar: [0.1, 0.4, 1, 1.4], mel: [0.93, 0.97, 1, 1.1], kan: [1.03, 1.02, 1, 0.9], ok: [1.03, 1.01, 1, 0.95], yag: [1.15, 1.1, 1, 0.8], ak: [0, 0.08, 0.6, 0.97] };
export type YasCarpan = Record<keyof typeof YT, number>;
export function yasCarpan(k: { yas: number }): YasCarpan {
  const y = Math.min(90, Math.max(8, k.yas)), i = Math.min(4, YASLAR.findIndex((_, j) => y <= YASLAR[j + 1])), t = (y - YASLAR[i]) / (YASLAR[i + 1] - YASLAR[i]);
  return Object.fromEntries(Object.entries(YT).map(([ad, q]) => { const v = [ILK[ad as keyof typeof YT], ...q, SON[ad as keyof typeof YT]]; return [ad, v[i] + (v[i + 1] - v[i]) * t]; })) as YasCarpan;
}
