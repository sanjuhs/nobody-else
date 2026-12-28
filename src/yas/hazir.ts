/** YAŞIN HAZIRLIĞI (hesap işçilerinde): ekran kartının fark alanı, göz kapaklarının anahtar yaştaki kayıtları, göz küresi yerleri ve başı 58 uzayına çeviren düzlemsel eşleme.
 * Sayfa işi böler (havuz.ts `yasTopla`): kök (`yasKok`, ~1 sn), sonra göz × yaş altı iş (`yasGoz`, ~0,8 sn), 58'in kaydı `kapak` işlerinden. `yasHazirla` hepsini tek başına yapar: araçlar ve bölünmüş yol tutmazsa sayfa; ikisi bayt bayt aynı (hazir_sina.ts). */
import { kapakBirles, kapakYari, kurguAl, kurguBiri, kurguEs, type KapakTablo, type Kurgu, type Yan } from '../goz/kapak_oynat.ts';
import { yasYuzeyleri } from '../hucre/yuzey824.ts';
import { kafaKur, yasAlan, yasGozler } from '../kafes/kafa.ts';
import type { Kafa, V3 } from '../sozlesme/kafa.ts';
import { ADAM } from '../sozlesme/kisi.ts';
import { dudakIc } from './dudak90.ts';
import { ANAHTAR, SIRA } from './yas.ts';

export interface YasHazir { /** 3 × köşe × xyz, m: 8, 24, 90'nın 58'den farkı */ fark: Float32Array<ArrayBuffer>; /** 8, 24, 90: göz merkezlerinin 58'den farkı, m */ goz: [V3, V3][]; /** kapak kayıtlarının 58'den farkı */ kapak: KapakTablo[]; /** 58 → yaş, yüzün ortalaması: x' = x + A·x + b (satır satır 12 sayı; fark) */ esleme: number[][]; /** aynısı, ağzın içi için (dişler, dil) */ agiz: number[][]; /** 8 ve 24'ün yüzey farkı, derinin ince deseni için (hucre/yuzey824.ts) */ yuzey: Uint32Array<ArrayBuffer> }
/** Göz kapaklarından başka her şey; `merkez`: 8, 24, 90'da göz merkezleri (L, R), m. */ export type YasKok = Omit<YasHazir, 'kapak'> & { merkez: [V3, V3][] };
/** Bir gözün bir yaştaki kaydı. `fark`: o yaşın köşe farkı; `ana`: 58'in kaydı (`kapak` işi). */ export interface YasGozIs { kafa: Pick<Kafa, 'konum' | 'ucgen' | 'asil' | 'egri' | 'goz'>; fark: Float32Array; merkez: V3; yan: Yan; ana: Kurgu; yas: number }
export function yasKok(): YasKok {
  const K = kafaKur(ADAM), n = K.konum.length / 3, fark = yasAlan(), G0 = yasGozler(58), merkez = SIRA.map((s) => yasGozler(ANAHTAR[s])), goz: [V3, V3][] = [], esleme: number[][] = [], agiz: number[][] = []; dudakIc(K, fark.subarray(3 * n * SIRA.findIndex((s) => ANAHTAR[s] === 90)));
  merkez.forEach((G, j) => { const F = fark.subarray(3 * n * j, 3 * n * (j + 1)); goz.push(G.map((m, g) => m.map((v, a) => v - G0[g][a])) as [V3, V3]); esleme.push(uydur(K, F, (p) => p[1] > -0.1 && p[1] < 0.1, 7)); agiz.push(uydur(K, F, (p) => p[1] > -0.08 && p[1] < -0.032 && Math.abs(p[0]) < 0.034 && p[2] > 0.05, 1)); });
  return { fark, goz, merkez, esleme, agiz, yuzey: yasYuzeyleri(K.uv, K.ucgen, K.konum, fark) };
}
/** 58'in başı + o yaşın farkı. */ const yasli = (K: YasGozIs['kafa'], F: Float32Array, G: Partial<Record<Yan, V3>>): Kafa => ({ ...K, konum: Float32Array.from(K.konum, (v, i) => v + F[i]), goz: { L: { ...K.goz.L, merkez: G.L ?? K.goz.L.merkez }, R: { ...K.goz.R, merkez: G.R ?? K.goz.R.merkez } } }) as Kafa;
export const yasGoz = ({ kafa, fark, merkez, yan, ana, yas }: YasGozIs): KapakTablo => kapakYari(kurguBiri(kafa as Kafa, yasli(kafa, fark, { [yan]: merkez }), yan, ana, yas), ana);
export function yasHazirla(): YasHazir {
  const { merkez, ...k } = yasKok(), K = kafaKur(ADAM), n = K.konum.length, ana = kurguAl(K);
  return { ...k, kapak: merkez.map(([L, R], j) => { const q = kurguEs(yasli(K, k.fark.subarray(n * j, n * (j + 1)), { L, R }), ana, ANAHTAR[SIRA[j]]); return kapakBirles({ L: kapakYari(q.L, ana.L), R: kapakYari(q.R, ana.R) }); }) };
}
/** Seçilen köşelerde farkın en küçük karelerle düzlemsel eşlemesi. */
function uydur(K: Kafa, F: Float32Array, sec: (p: number[]) => boolean, adim: number): number[] {
  const A = new Float64Array(16), B = new Float64Array(12); for (let i = 0; i < K.konum.length / 3; i += adim) { const p = [K.konum[3 * i], K.konum[3 * i + 1], K.konum[3 * i + 2], 0.1]; if (!sec(p)) continue; for (let r = 0; r < 4; r++) { for (let c = 0; c < 4; c++) A[4 * r + c] += p[r] * p[c]; for (let a = 0; a < 3; a++) B[3 * r + a] += p[r] * F[3 * i + a]; } }
  for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) if (r !== c) { const f = A[4 * r + c] / A[4 * c + c]; for (let k = 0; k < 4; k++) A[4 * r + k] -= f * A[4 * c + k]; for (let a = 0; a < 3; a++) B[3 * r + a] -= f * B[3 * c + a]; }
  return [0, 1, 2].flatMap((a) => [0, 1, 2, 3].map((c) => (B[3 * c + a] / A[4 * c + c]) * (c === 3 ? 0.1 : 1)));
}
