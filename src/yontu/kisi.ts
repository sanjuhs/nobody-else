/** Bir başın bütün sayıları. Biçimi kuran kod ortaktır (`taban`, `alan`, `kulak`, `darbe`); kişi yalnız veridir (`adam.ts`). mm; x ≥ 0 yarı baş. */
import type { Darbe } from './darbe.ts';

/** Elipsoit: merkez, yarıçaplar, dönüş (derece). */
export type Elips = [number[], number[], number[]?];
/** Sıralı noktalar: eğride [x, y], boruda [x, y, z, r]. */
export type Dizi = number[][];

export interface Taban { kafa: Elips; yuz: Elips; govde: Elips; /** gövde borularında aralık başına parça (yoksa 3–4) */ parca?: number; boyun: Dizi; sirt: Dizi; kovuk: Dizi; /** yükseklik → yarım çevre "x,z …" (önden arkaya) */ kesit: [number, string][]; /** serpme yüzey noktaları "x,y,z …" */ nokta: string; /** düzeltmenin sıfır tutulduğu yerler */ sifir: Dizi }
export interface Burun { /** sırt çizgisi y → z, yarı eni y → x */ sirt: Dizi; en: Dizi; /** sırtın bittiği y */ dip: number; uc: Elips; kubbe: Elips; alt: Elips; kol: Dizi; kanat: Dizi; kenar: Dizi; delik: Elips; ic: Elips; dolgu: Dizi; /** kanat uca z'nin bu aralığında yumuşak karışır */ on: [number, number]; /** birleşim yumuşaklığı çarpanı */ kat: number }
export interface Goz { merkez: number[]; /** kapak kabuğunun saydam tabaka üstündeki tümseği [x, y, z, r] */ tumsek: number[]; ust: Dizi; alt: Dizi; kivrim: Dizi; /** üst kapağın alta binen dış ucu */ kenar: Dizi; torba: Dizi; /** yarığın dibi x → z */ dibi: Dizi; pinar: number; /** kapak borularında aralık başına parça (yoksa 8) */ parca?: number; /** kıvrımın şakağa karıştığı x aralığı */ dis: [number, number] }
export interface Agiz { /** üst ve alt dudak, x boyunca: orta yükseklik, yarı yükseklik, ön yüz */ uy: Dizi; ur: Dizi; uz: Dizi; ay: Dizi; ar: Dizi; az: Dizi; /** derinlik / yükseklik: üst, alt */ der: [number, number]; egim: number; /** deriyle birleşme yumuşaklığı: ortada, köşeye doğru artış (yoksa 3,2 ve 2,6) */ yum?: [number, number]; /** köşenin başladığı x */ son: number; /** x üst, y alt, y üst, z alt */ kutu: number[] }
export interface Kulak { O: number[]; /** kulağın yukarı yönü; geriye (ve dışarı) yönü: x payı büyüdükçe kulak açılır */ V: number[]; geri: number[]; olcek: number; elips: Record<'kaba' | 'levha' | 'sirt' | 'tragusKok' | 'antit' | 'meme' | 'kok' | 'konka' | 'simba' | 'birles' | 'agiz' | 'ucgen' | 'centik', Elips>; boru: Record<'heliks' | 'arka' | 'koku' | 'anti' | 'bacak' | 'tragus' | 'delik' | 'skafa', Dizi> }
export interface Boyun { scm: Dizi; kopru: Dizi; elma: Elips; soluk: Dizi; /** gövdenin kesildiği y ve x */ kesim: [number, number] }
/** Darbelerin söndüğü yerler: [merkez, yarıçap]; uç ve pınar bütün darbelere, ötekiler yalnız doğal dalgaya. */
export type Maske = Record<'uc' | 'pinar' | 'goz' | 'dudak' | 'kulak', [number[], number[]]>;

export interface Kisi {
  ad: string; taban: Taban; burun: Burun; goz: Goz; agiz: Agiz; kulak: Kulak; boyun: Boyun; maske: Maske;
  darbeler: Darbe[][]; /** bakışımsızlık: [bakışımlı yer, sapma] */ sapma: [number[], number[]][];
  /** darbelerin yaşı ve o yaştan sonra çıkan izler (`yas.ts`); adamın yaşını `kafes` kendi listesiyle yürütür */ yas?: { kendi: number; sonra: Darbe[] };
  /** adlı noktalar (iki yanda _L / _R) */ nokta: Record<string, number[]>;
}
/** `kur`u kişi başına bir kez çağırır; aynı kişi yeniden sorulunca hemen verir. */
export function kisiBasina<T>(kur: (k: Kisi) => T): (k: Kisi) => T {
  const M = new Map<Kisi, T>(); let son: Kisi | undefined, v: T;
  return (k) => { if (k !== son) { if (!M.has(k)) M.set(k, kur(k)); v = M.get(k)!; son = k; } return v; };
}
