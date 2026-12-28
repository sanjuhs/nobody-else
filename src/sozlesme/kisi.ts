import { HER } from '../person/person.ts';
/** KİŞİ: bir insanı yapan sayılar. Bütün modüller buradan okur; aynı şablon, başka sayı = başka insan, başka yaş. */
export interface Kisi {
  ad: string; /** Her rastgelelik bundan türer. */ tohum: number; /** yıl, 25–75 */ yas: number; /** 1 erkek, 0 kadın */ erkek: number;
  /** Epidermiste melanin ve dermiste kan payı (yanakta, dinlenmede; deri rengi formülünün etkin değerleri), oksijen doygunluğu. */ melanin: number; kan: number; oksijen: number;
}
/** The engine calls its one person ADAM (man), so the name stays; the person in it is ours: src/person/person.ts. */
export const ADAM: Kisi & { goz: typeof HER.eyes } = { ad: HER.name, tohum: HER.seed, yas: 58, erkek: 0, melanin: 0.020, kan: 0.023, oksijen: 0.75, goz: HER.eyes };
