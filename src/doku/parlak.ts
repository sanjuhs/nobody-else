/**
 * PARILTI VE İNCE KABARTI, bölge bölge: portrelerin parlak ucuna ve ince bandına oturan çarpanlar. 
 * [ayna payı ×, yağ filmi (0–1: mikro çukuru doldurur, lob daralır, ince kabartı söner), ölçülmüş kabartı ×, mozaik derinliği (mm; harita.wgsl `mozaik`)]; adı geçmeyen bölge [1, 0, 1, 0]. Işık sayıları: src/cizici/studyo.ts (`HEYKEL`, `DONUS`).
 */
import type { Ad } from './bolge.ts';
export type Parlak = [ayna: number, film: number, kabarti: number, mozaik: number];
export const PARLAK_ADAM: Partial<Record<Ad, Parlak>> = {
  alin: [0.8, 0.3, 2.0, 0.026],
  kasarasi: [1.05, 0.2, 1.15, 0.018],
  sakak: [0.7, 0.0, 1.9, 0.026],
  gozalti: [2.9, 0.0, 1.0, 0.02],
  kapak: [1.3, 0.0, 1.0, 0.018],
  kazayagi: [1.1, 0.0, 1.2, 0.022],
  burunsirti: [1.4, 0.0, 1.05, 0.026],
  burunucu: [2.1, 0.0, 1.0, 0.038],
  burunkanadi: [0.42, 0.0, 1.35, 0.026],
  elmacik: [1.35, 0.1, 1.5, 0.024],
  yanak: [1.8, 0.0, 1.7, 0.022],
  oluk: [1.0, 0.0, 1.0, 0.013],
  ustdudak: [1.0, 0.0, 1.0, 0.01],
  cene: [1.8, 0.0, 1.1, 0.024],
};
/**
 * SIYIRAN IŞIKTA ıslak parlayan yerler: [x, y, yarıçap (mm), ayna payı × (en çok 8), film, mozaik (mm; 0,03'ten derini kabartı)]. Yalnız ışıkla göz arası geniş açıdayken görünür (src/cizici/yuzey.wgsl `siyirma`): aynı yer ana lambaya dik bakınca tablonun kuru satırı geçer. Kabartı (mozaik) her ışıkta aynıdır; film 0,5'in altında uzun ince kırışık, 0,75'in üstünde kısa hücre (harita.wgsl `ogrH`); derinlik komşusunun en çok 1,5 katı: 0,085–0,13 yakın planda kenarı belli, sürüngen derisi gibi yama oluyordu; 1'den çok film lobu daha da daraltır.
 * 25.12 07:40: şakağın kenarı (x 58–68) 58'in iki bakışında da eksik kalan ince parıltıydı; ayna payı arttı, derinlik 0,045–0,075: ışık yumuşak yama değil, kırışıkla kesik.
 * 25.12 10:35: alın köşesinin parıltısı hedefte dar ve yukarıda; altı (y 58–86) 9–18 L* fazlaydı, ilk üç satır ona göre.
 * Sırayla: alın köşesi (2 satır), şakak, kaş kuyruğundan inen kıvrım (3 satır), elmacığın üstü (yalnız adamın sol yanı); burun sırtı, sırtın altı, uç; sağ göz altı ve burnun sağ yan yüzü (−90° kamera).
 */
export const FILM_YER: [number, number, number, number, number, number][] = [[50, 91, 11, 6.4, 0.55, 0.075], [57, 78, 7, 3.2, 0.5, 0.07], [59, 66, 9, 0.9, 0.45, 0.058], [52, 46, 4, 2.0, 0.3, 0.05], [59, 44, 7, 3.2, 0.45, 0.055], [55, 37, 4, 2.4, 0.4, 0.05], [61, 27, 5, 3.4, 0.6, 0.05], [66.5, 19, 7.5, 3.8, 1.1, 0.06], [66, 4, 8, 2.6, 0.6, 0.045], [3, 13, 5.5, 3.0, 0.6, 0.036], [4.5, -3, 7, 3.9, 0.9, 0.042], [1, -12, 6, 3.8, 0.8, 0.044], [-40, -11, 12, 4.6, 0.85, 0.032], [-16, -8, 7, 2.6, 0.8, 0.036]];
/** Her ışıkta parlayan yerler: [x, y, yarıçap (mm), ayna payı ×]. Burnun sağ yan yüzü, burun ucu, sağ burun kanadı (−90 derecede ana lambanın yuvarlak parıltısı). */
export const KURU_YER: [number, number, number, number][] = [[-11, 2, 8, 2.8], [1, -12, 6, 3.6], [-1.5, 5, 7, 0.6], [-2, -4.5, 4.5, 0.9], [-5, -16.5, 4, 7], [-20, -18, 6, 2.0], [-10, -41, 13, 3.3], [-32, -36, 9, 3.0]];
/** 1 = yüzün önü. Aynı x, y'deki kulak ardı da parlıyordu. */
const onde = (z: number): number => Math.min(1, Math.max(0, (z + 4) / 10));
export const kuruYeri = (x: number, y: number, z: number, ayna: number): number => { const o = onde(z); for (const [a, b, r, A] of KURU_YER) ayna += (A - ayna) * Math.exp(-((x - a) ** 2 + (y - b) ** 2) / (r * r)) * o; return ayna; };
/** Sıyıran ışığın sayıları: tablonun satırı `FILM_YER`e çekilir. */
export const filmYeri = (x: number, y: number, z: number, ayna: number, film: number, moz: number): [ayna: number, film: number, mozaik: number] => { const o = onde(z); for (const [a, b, r, A, F, M] of FILM_YER) { const g = Math.exp(-((x - a) ** 2 + (y - b) ** 2) / (r * r)) * o; ayna += (A - ayna) * g; film += (F - film) * g; moz += (M - moz) * g; } return [ayna, film, moz]; };
