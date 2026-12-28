/** KİŞİNİN TENİ: motor aynı, sayılar başka. Kimlik (tohum, yaş, melanin, kan, oksijen) `Kisi`de; burada yalnız derinin kendi ayrıntısı. Yeni insan = yeni satır. */
import type { Kisi } from '../sozlesme/kisi.ts';
import type { Ad } from './bolge.ts';
import { OKSIJEN_ADAM } from './oksijenharita.ts';
import { RENK2_ADAM } from './renkharita2.ts';
import { SOZLUK_ADAM } from './cizgisozluk.ts';
import { YON2_ADAM } from './dokuharita.ts';
import { RENK_ADAM, RENK_N } from './renkharita.ts';
import { PARLAK_ADAM, type Parlak } from './parlak.ts';

/** Yüz düzleminde mm (x kişinin solu +); r yarıçap mm; mel, kan çarpan; h mm. `nokta`: ağdaki işaret noktasından fark. */
export interface Nokta { x: number; y: number; r: number; kenar: number; mel: number; kan: number; h: number }
export interface Ten {
  /** çil: yoğunluk 0–1 ve koyuluk (melanin × 1 + koyu) */ cil: number; cilKoyu: number;
  /** bölge bölge kan çarpanı (pembelik) */ kan?: Partial<Record<Ad, number>>; /** bölge bölge melanin çarpanı */ mel?: Partial<Record<Ad, number>>;
  /** alacanın genliği (kızarıklık, damar ağı) */ alaca: number; /** dudakta kuru pul 0–1 */ kuru: number; /** dudağın kan ve melanin çarpanı, oksijeni (yaşla morarır, solar) */ dudak: [number, number, number];
  /** gözenek derinliği çarpanı (portrede eş aralı koyu nokta gibi durmasın) */ gozenek: number; /** ince çizgi ağının arasındaki 0,5–1 mm'lik tümseklerin boyu, mm (yağlı, yaşlı derinin portrede tek tek parlayan yüzü) */ kubbe: number; /** tümseğin arasındaki olukta pigmentin koyulaşması, tepesinde yağın birikmesi (ln, tümsek boyu başına) */ kubRenk: number; kubYag: number; /** kızıl alacanın kahverengiyle birlikte gitmesi, 0–1,4 (0: ayrı ayrı, pembe / sarı ayrışır) */ ortak: number;
  /** hücre kuralında geniş dalganın kısılma payı (yoksa 0,3) */ hucreSuz?: number; /** 1: sakalın altında eski doku, 0: yeni */ hucreSakal?: number; /** 3 mm'den ince pigment ve kan oynamasının payı (fotoğrafta renk yavaş, ayrıntı kabartıdan) */ benek: number; /** > 0: küçük tümsekler çizgiye çapraz ve daha uzun (ağ görünüşü) */ capraz: number; /** yağın 1–3 mm'lik lekesi (ln) */ yagInce: number; /** 2–4 mm'lik yumuşak kızıl-kahve leke (ln) */ leke2: number; /** üst göz kapağı: melanin ×, kan ×, yağ */ kapak: [number, number, number];
  /** parıltı ve ince kabartı çarpanları (parlak.ts) */ parlak?: Partial<Record<Ad, Parlak>>; /** bölge yağı çarpanı */ yag?: Partial<Record<Ad, number>>; /** 48 × 48 × 2 renk çarpanı (renkharita.ts) */ renk?: string; /** ikinci düzeltme: öğrenciye de uygulanır (renkharita2.ts) */ renk2?: string; /** kanın oksijenine çarpan (oksijenharita.ts) */ oksijen?: string; /** ince doku hücre kuralından (src/hucre): kabartının katı; 0 ya da yok: eskisi */ hucre?: number; /** ince kırışık ağı (cizgisozluk.ts) ve derinlik çarpanı */ sozluk?: string; sozlukGuc?: number; /** ölçülmüş cilt, sayılardan (ogrencikur.ts): 1 açık */ ogrenci?: number; /** ince dokunun ölçülmüş yönü (48 × 48 × 2) */ yonler?: string; /** kulağın kendi renk haritası (kulakharita.ts): 1 açık */ kulak?: number;
  /** ben, sivilce, iz */ nokta: Nokta[]; /** yaşlılık lekesi, sivilce izi sayısı çarpanı */ leke: number; iz: number; /** sol kaşta eski yara */ yara: boolean; /** şakakta kabaran atardamar, mm */ sakakDamari: number;
}
const BEN = (x: number, y: number, r: number, mel: number, h: number): Nokta => ({ x, y, r, kenar: 0.4 * r, mel, kan: 1.1, h });
const TEN: Record<string, Ten> = {
  adam: { ogrenci: 1, hucre: 1, kulak: 1, parlak: PARLAK_ADAM, renk: RENK_ADAM, renk2: RENK2_ADAM, oksijen: OKSIJEN_ADAM, sozluk: SOZLUK_ADAM, sozlukGuc: 2, yonler: YON2_ADAM, cil: 0, cilKoyu: 1.4, alaca: 1.1, ortak: 0.8, benek: 0.1, capraz: 0.7, yagInce: 0.65, leke2: 0.6, kapak: [1.1, 1.4, 0.65], kuru: 0.45, gozenek: 0.8, kubbe: 0.06, kubRenk: 0.02, kubYag: 3, yag: { burunkanadi: 0.4, alin: 1.05, gozalti: 1.2, kazayagi: 1.25, elmacik: 1.3, yanak: 1.2, sakak: 1.2 }, dudak: [1.25, 1.55, 0.88], nokta: [], leke: 1, iz: 0, yara: true, sakakDamari: 0.15 },
  // Açık ten, burun–elmacık–alında çil, yanakta hafif pembelik, çenede geçmekte olan küçük sivilce, boyunda iki küçük ben; dudak üstünde ben YOK.
  kadin: { cil: 0.95, cilKoyu: 3.6, kan: { yanak: 1.22, elmacik: 1.25, burunucu: 1.05, gozalti: 0.9 }, alaca: 0.4, ortak: 0, benek: 1, capraz: 0, yagInce: 0.8, leke2: 0, kapak: [1, 1, 0.35], kuru: 0.55, gozenek: 1, kubbe: 0.015, kubRenk: 0.05, kubYag: 0.1, dudak: [1.42, 0.73, 0.8],
    nokta: [{ x: 9.5, y: -83, r: 1.3, kenar: 1.2, mel: 1.1, kan: 4.5, h: 0.2 }, { x: 9.7, y: -83.2, r: 0.4, kenar: 0.35, mel: 1.3, kan: 0.5, h: 0.08 }, BEN(-24, -128, 1.15, 6, 0.2), BEN(17, -139, 0.85, 5, 0.08)], leke: 0.5, iz: 0.4, yara: false, sakakDamari: 0 },
};
export const ten = (k: Kisi): Ten => TEN[k.ad] ?? { ...TEN.adam, nokta: [], yara: false };


/** UV → [melanin, kan] çarpanı (`yon`: cos 2θ, sin 2θ); hücre merkezleri arasında kübik yumuşatmalı doğrusal. */
export function renkHarita(t: string, yon = false): (u: number, v: number) => [number, number] {
  const N = RENK_N, P = new Int32Array(2 * N * N), H = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/'; for (let k = 0, s = 0; k < 2; k++) for (let j = 0; j < N; j++) for (let i = 0; i < N; i++, s++) { const o = (y: number, x: number) => (y < 0 || x < 0 ? 0 : P[2 * (y * N + x) + k]); P[2 * (j * N + i) + k] = H.indexOf(t[s]) - 32 + o(j - 1, i) + o(j, i - 1) - o(j - 1, i - 1); } const L = Float32Array.from(P, (v) => (yon ? v / 40 : (v * 4 * Math.log(4)) / 127)), U = yon ? (x: number) => x : Math.exp; return (u, v) => { const X = Math.min(N - 1.001, Math.max(0, u * N - 0.5)), Y = Math.min(N - 1.001, Math.max(0, v * N - 0.5)), i = Math.floor(X), j = Math.floor(Y), f = X - i, g = Y - j, q = (k: number) => U((L[2 * (j * N + i) + k] * (1 - f) + L[2 * (j * N + i + 1) + k] * f) * (1 - g) + (L[2 * ((j + 1) * N + i) + k] * (1 - f) + L[2 * ((j + 1) * N + i + 1) + k] * f) * g); return [q(0), q(1)]; };
}
