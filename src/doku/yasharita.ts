/**
 * YAŞLARIN KENDİ BOYASI: tabloların biçimi ve kutuları. Sayılar yaş başına bir dosyada: yasharita08.ts, 24, 90; üretilmiş tablolar, elle değiştirilmez.
 * Kutular UV'de [x0, y0, en, boy]; UV karesi 400 mm. Okuyan: yasboya.ts.
 */
import { YAS08 } from './yasharita08.ts';
import { YAS24 } from './yasharita24.ts';
import { YAS90 } from './yasharita90.ts';
/** [en (hücre), alt sınır, üst sınır, metin]: hücre başına 1 harf (6 bit) ya da 2 harf (12 bit), bir önceki hücreye fark. */
export type YasKanal = [number, number, number, string];
export interface YasTablo {
  /** 52², YAS_KUTU: ln melanin, ln kan, oksijen; MUTLAK (58'e göre fark değil), dudaksız deri */ taban: YasKanal[]; /** 104², YAS_ORTA: tabanın üstüne eklenen orta boy, aynı üç kanal */ orta: YasKanal[];
  /** dudağın 58'in dudağına göre farkı: ln melanin, ln kan, oksijen */ dudak: number[]; /** 58'in ince renk ayrıntısından kalan pay (0–1) */ renk: number;
  /** lekeler, 7 harf: u u v v (YAS_BENEK içinde 12 bit), yarıçap 0,35 + 6,65 (b / 63)² mm, ln melanin ve ln kan (b − 24) / 32 */ leke: string; /** kılcal damarlar, 7 harf: u u v v, yön (b / 64 tur), boy 1,5 + 10 b / 63 mm, güç b / 63 */ damar: string;
}
export const YAS_KUTU = [0, 0.2, 1, 0.7] as const, YAS_ORTA = [0.2, 0.27, 0.6, 0.6] as const, YAS_BENEK = [0.12, 0.22, 0.76, 0.76] as const;
export const YAS_BOYA: Record<8 | 24 | 90, YasTablo> = { 8: YAS08, 24: YAS24, 90: YAS90 };
