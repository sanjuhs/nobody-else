/** Dudağın yaşı: renk, çizgi, parıltı (dudakboya.wgsl `DudakYas`). Anahtar yaşlar 8 · 24 · 58 · 90; renkler doğrusal, 58'in dudağının saçtığı ışığa (`K0`) göre yazılır ve portrelerdeki dudaktan ölçülür (yalnız sayı). */
import { agirlik, karis } from '../yas/yas.ts';
type Dort = readonly [number, number, number, number];
/** 58'in dudağının saçtığı renk, R = 1. */ const K0 = [1, 0.27, 0.27];
const T: Record<string, Dort> = {
  altR: [1.2, 1.12, 1, 0.88], altG: [0.445, 0.43, K0[1], 0.33], altB: [0.392, 0.445, K0[2], 0.35], altP: [1, 0.8, 1, 0.4],
  ustR: [1.4, 1.25, 1, 0.98], ustG: [0.455, 0.31, K0[1], 0.40], ustB: [0.395, 0.29, K0[2], 0.42], ustP: [0.5, 0.6, 1, 0.4],
  temK: [0.16, 0.12, 0.28, 0.10], temW: [1.25, 2.2, 1.6, 1.6], temU: [0, 0, 0, 0.5], guc: [1, 1, 0, 1],
  cizD: [1.0, 0.78, 0, 0.55], cizA: [0.62, 0.66, 1.4, 1.9], cizB: [4.6, 5, 7, 6], cizE: [0.16, 0.16, 0.16, 0.22],
  sinY: [1.13, 1, 1, 0.72], sinS: [0.42, 0.24, 0.1, 0.42], sinI: [3, 3, 3, 3], sinK: [0.28, 0.25, 0, 0.2],
  tenR: [1.30, 1, 1, 1.46], tenG: [0.56, K0[1], K0[1], 0.73], tenB: [0.35, K0[2], K0[2], 0.585], tenK: [0.45, 0.45, 0, 0.35],
  ustW: [0.45, 0.45, 0.45, 2.4], ustY: [0.06, 0.25, 0, 0], ustA: [0.45, 0.9, 1.4, 0.8], altM: [0, 0, 0.9, 0], /** çocuğun ağız köşesi: kırmızı köşeye varmadan tene karışır, çizgi kısa ve yumuşak */ kosD: [1, 0.35, 0, 0],
  /** yakında dik çizgi ve pul (mm ölçekli) */ ince: [0.85, 1, 1, 1], inceD: [0, 0, 0, 1], /** yakında ıslak pırıltı */ pir: [0.7, 0.35, 0, 0.45], /** üst dudağın kırmızısı tene kaç mm'de geçer: 1 → 1,1 mm (tablonun kendi sıklığı 2,5 mm) */ kes: [0.5, 1, 0, 0], /** köşede çarpanın çizgiye uzaklıktan kurulduğu boy, mm */ kosB: [10, 10, 0, 10], /** ağız köşesi: çukur, çizginin ucu */ kosC: [0.16, 0.34, 0, 0.22], kosU: [0.10, 0.06, 0, 0.18],
  /** açık ağızda dudağın içe dönen kıyısı ne kadar koyulur (hedef kahkahanın kenar kesiti): üst, alt */ icU: [0.30, 0.24, 0.42, 0.30], icA: [0.26, 0.24, 0.15, 0.20], /** gülen çocuğun alt dudağında kızılın köşeye uzanması */ yay: [1, 0, 0, 0], sifir: [0, 0, 0, 0],
};
export const dudakBoya = (yas: number): number[] => { const w = agirlik(yas), q = (...a: string[]) => a.map((k) => karis(w, T[k])); return [...q('altR', 'altG', 'altB', 'altP'), ...q('ustR', 'ustG', 'ustB', 'ustP'), ...q('temK', 'temW', 'temU', 'guc'), ...K0, ...q('kosD'), ...q('cizD', 'cizA', 'cizB', 'cizE'), ...q('sinY', 'sinS', 'sinI', 'sinK'), ...q('tenR', 'tenG', 'tenB', 'tenK'), ...q('ustW', 'ustY', 'ustA', 'altM'), ...q('ince', 'inceD'), w[2], ...q('pir'), ...q('kosC', 'kosU', 'kes', 'kosB'), ...q('icU', 'icA', 'yay', 'sifir')]; };
/** Kırmızının sınırını keskinleştiren pay (dudakboya.wgsl `kos.z`), oturtma da aynı yeri okusun. s: dudağın payı, d: sınırdan dışarı mm. */
export const dudakKeskin = (yas: number, s: number, d: number): number => { const g = karis(agirlik(yas), T.kes), t = Math.max(0, Math.min(1, (d + 0.55) / 1.1)), y = t * t * (3 - 2 * t); return s + g * (Math.min(s, 0.86) * (1 - y) + Math.max(s, 1.38) * y - s); };
/** Sütunun rengini köşenin kesiti mi veriyor (dudakboya.wgsl `ks`)? Oturtma o sütunlara dokunmaz. q: köşeye uzaklık payı (0 orta, 1 köşe). */
export const dudakKosede = (yas: number, q: number): boolean => 26 * (1 - Math.abs(q)) < karis(agirlik(yas), T.kosB) + 1;
