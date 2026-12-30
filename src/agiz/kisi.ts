/** AĞIZ KİŞİSİ: dişleri, diş etini, dili yapan sayılar; hepsi `Kisi`den (yaş, cins, tohum) türer. Uzunluk mm, açı derece. */
import type { Kisi } from '../sozlesme/kisi.ts';
import { TEETH } from '../person/teeth.ts';
export type V3 = [number, number, number];
/** Tohumlu rastgele (mulberry32): r() 0–1, r.n() yaklaşık normal (σ 1, |x| ≤ 2,4). */
export interface Zar { (): number; n(): number }
export function zar(tohum: number): Zar { let a = tohum >>> 0; const r = (() => { a = (a + 0x6D2B79F5) >>> 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }) as Zar; r.n = () => (r() + r() + r() + r() - 2) * 1.2; return r; }
export const yum = (a: number, b: number, x: number): number => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
export const kar = (a: number, b: number, t: number): number => a + (b - a) * t;

export interface AgizKisi {
  tohum: number; /** diş boyu çarpanı */ olcek: number;
  /** kesici kenarda aşınma, mm (boydan düşer); azı tepelerinde düzleşme 0–1 */ asinma: number; duz: number;
  /** diş eti çekilmesi, mm; dişler arasında etin tepesi dişten ne kadar aşağıda (kara üçgen), mm */ cekilme: number; ucgen: number;
  /** çapraşma: alt kesicilerde öne arkaya kayma, mm; dönme, derece */ capras: number; donme: number;
  /** alt orta aralık, mm */ aralik: number;
  /** 0 beyaz – 1 koyu sarı */ sari: number; /** taş ve leke payı 0–1 */ tas: number; /** mine çatlağı sayısı (ağızda) */ catlak: number; /** kesici kenarda görünen dentin çizgisi, mm */ dentin: number;
  /** dil pası 0–1; diş eti kızarıklığı 0–1 */ pas: number; kizar: number;
  /** Işığın gördüğü dudak hizası: üst ve alt orta kesicinin kenarı, dinlenmede (y, mm) */ ustKenar: number; altKenar: number;
}
export function agizKisi(k: Pick<Kisi, 'tohum' | 'yas' | 'erkek'>): AgizKisi {
  const y = Math.max(0, Math.min(1, (k.yas - 25) / 50)), e = k.erkek, r = zar(k.tohum ^ 0xA617);
  return {
    tohum: k.tohum, olcek: kar(0.945, 1, e), asinma: kar(0.1, 1.5, y ** 1.2) * kar(0.8, 1, e), duz: kar(0.1, 0.8, y), cekilme: kar(0.05, 1.7, y ** 1.3) * kar(0.8, 1, e), ucgen: kar(0.2, 1.3, y ** 1.2),
    capras: (0.35 + 1.0 * y) * kar(0.6, 1, e) * kar(0.85, 1.15, r()), donme: kar(2.5, 6.5, y) * kar(0.75, 1, e), aralik: 0.02 + 0.03 * yum(0.4, 0.75, y) * e,
    sari: Math.min(1, kar(0.12, 0.95, y ** 0.9) * kar(0.8, 1, e)), tas: kar(0.02, 0.21, y) * kar(0.6, 1, e), catlak: Math.round(kar(0, 11, y)), dentin: 0.95 * yum(0.35, 0.8, y) * kar(0.8, 1, e), pas: kar(0.3, 0.6, y) * kar(0.8, 1, e), kizar: kar(0.15, 0.5, y) * kar(0.8, 1, e),
    // Yaşla üst dudak iner: üst diş örtülür, alt diş açılır (Vig ve Brundo 1978: 30 altı 3,4 / 0,5; 50–59: 0,5 / 2,4 mm).
ustKenar: -54.3 - kar(3.0, -1.265, y ** 1.1) - 0.3 * (1 - e), altKenar: -54.3 + kar(-1.0, 3.295, y ** 0.6), ...TEETH,
  };
}
