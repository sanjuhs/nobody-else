/** TEPKİ TABLOLARI: yüzün hangi yerine ne yapılınca ne olur. Hepsi (t). Zaman çizelgesi: refleks kırpma 50 ms, baş 180–250 ms, yüz 300–500 ms, huy ~1 sn. */
import type { Bolge, V3 } from '../sozlesme/kafa.ts';
import type { AnlikAd, ToparlaAd } from './isler.ts';
import type { KasAd } from './kanal.ts';
import type { IsAd } from './mizac.ts';

export type Grup = 'yanak' | 'kulak' | 'burun' | 'goz' | 'cenealti' | 'cene' | 'dudak' | 'alin' | 'tepe';
const G: Partial<Record<Bolge, Grup>> = { yanak: 'yanak', oluk: 'yanak', elmacik: 'yanak', kulak: 'kulak', burunsirti: 'burun', burunucu: 'burun', burunkanadi: 'burun', burunici: 'burun', kapak: 'goz', kapakici: 'goz', gozalti: 'goz', kazayagi: 'goz', kasarasi: 'goz', cenealti: 'cenealti', boyun: 'cenealti', cene: 'cene', dudak: 'dudak', ustdudakderisi: 'dudak', agizici: 'dudak', alin: 'alin' };
export const grupBul = (b: Bolge): Grup => G[b] ?? 'tepe';

type Kaslar = Partial<Record<KasAd, number>>;
export interface Tutulus {
  /** Yaklaşık yeri (sol yan, m) ve başın çekişe uyması (derece / (mm·m): çekme × kaldıraç kolu); en çok çekme mm. */ yer: V3; uy: number; enCok: number;
  /** Tutulan yanın ve öteki yanın kasları, kapakları [üst, alt]; çene (derece). */ ayni: Kaslar; oteki: Kaslar; kapakA: [number, number]; kapakO: [number, number]; cene: number;
  /** Burun tutulunca ağızdan nefes. */ agizdan?: boolean; /** Refleks kırpma olasılığı. */ kirp: number;
  /** Tutulurken ara ara yaptıkları; bırakılınca toparlanma zincirleri. */ ara: (IsAd | AnlikAd)[]; toparla: (ToparlaAd | IsAd)[][];
}
export const TUTULUS: Record<Grup, Tutulus> = {
  // Dudağı kayar, konuşamaz; öteki kaşı kalkar.
  yanak: { yer: [0.052, -0.045, 0.07], uy: 7.5, enCok: 22, ayni: { goz_dis: 0.7, goz_kapak: 0.6, dudak_kaldiran: 0.24, inen: 0.25, gulme: 0.5 }, oteki: { gamze: 0.5, alin_dis: 0.62, alin_ic: 0.42, agiz_ic: 0.2 }, kapakA: [0.24, 0.55], kapakO: [0, 0.08], cene: 2.6, kirp: 0.6, ara: ['mmf', 'mmf', 'cekis', 'tekKas'], toparla: [['ceneAcKapa'], ['agizYogur', 'omuzDuzelt'], ['ceneAcKapa', 'burunKiristir'], ['agizYogur', 'yutkun']] },
  // Baş o yana gelir, yüzün o yanı buruşur.
  kulak: { yer: [0.082, 0.004, -0.006], uy: 7.5, enCok: 18, ayni: { goz_dis: 0.8, goz_kapak: 0.5, dudak_kaldiran: 0.36, kanat_kaldiran: 0.34, gulme: 0.6, elmacik_buyuk: 0.3, inen: 0.3 }, oteki: { alin_ic: 0.5, alin_dis: 0.5, gamze: 0.25 }, kapakA: [0.42, 0.5], kapakO: [0, 0.1], cene: 2.4, kirp: 0.55, ara: ['cekis', 'mmf', 'tekKas', 'mirildan'], toparla: [['basSilk', 'burunKiristir'], ['kulakOynat', 'ofla'], ['kulakOynat', 'boyunGer'], ['basSilk']] },
  // Ağızdan nefes alır, gözleri burnuna kayar.
  burun: { yer: [0, -0.012, 0.118], uy: 9, enCok: 6, ayni: { alin_ic: 0.6, alin_dis: 0.4, kas_catan: 0.25, altdudak_indiren: 0.2 }, oteki: { alin_ic: 0.55, alin_dis: 0.5, kas_catan: 0.2, altdudak_indiren: 0.2 }, kapakA: [0.08, 0.1], kapakO: [0.06, 0.1], cene: 6, agizdan: true, kirp: 0.8, ara: ['mmf', 'cekis', 'mmf', 'ofla'], toparla: [['burunOynat'], ['burunOynat', 'burunCek'], ['burunCek', 'burunKiristir']] },
  goz: { yer: [0.034, 0.012, 0.085], uy: 4, enCok: 5, ayni: { goz_dis: 0.75, goz_kapak: 0.9, inen: 0.42 }, oteki: { goz_dis: 0.4, goz_kapak: 0.45, inen: 0.25 }, kapakA: [1, 0.85], kapakO: [0.35, 0.35], cene: 0.8, kirp: 1, ara: ['cekis', 'mirildan'], toparla: [['gozSik'], ['gozSik', 'burunKiristir']] },
  cenealti: { yer: [0.02, -0.105, 0.045], uy: 3, enCok: 25, ayni: { cene_ucu: 0.35, agiz_ic: 0.3, alin_dis: 0.3 }, oteki: { cene_ucu: 0.35, agiz_ic: 0.3, alin_dis: 0.35 }, kapakA: [0.12, 0], kapakO: [0.12, 0], cene: 0, kirp: 0.3, ara: ['yutkun', 'mmf', 'tekKas'], toparla: [['yutkun', 'boyunGer'], ['ceneAcKapa', 'yutkun']] },
  cene: { yer: [0.008, -0.085, 0.092], uy: 6, enCok: 10, ayni: { kose_indiren: 0.3, alin_dis: 0.4, agiz_ic: 0.25 }, oteki: { kose_indiren: 0.25, alin_dis: 0.42, agiz_ic: 0.25 }, kapakA: [0.12, 0.05], kapakO: [0.12, 0.05], cene: 2, kirp: 0.4, ara: ['mmf', 'cekis', 'tekKas'], toparla: [['ceneAcKapa'], ['ceneKaydir', 'dudakBuz']] },
  dudak: { yer: [0.012, -0.055, 0.105], uy: 6.5, enCok: 14, ayni: { alin_ic: 0.4, alin_dis: 0.45, goz_kapak: 0.2 }, oteki: { alin_ic: 0.42, alin_dis: 0.5, goz_kapak: 0.2, gamze: 0.3 }, kapakA: [0.06, 0.1], kapakO: [0.04, 0.1], cene: 3.4, kirp: 0.6, ara: ['mmf', 'mmf', 'cekis'], toparla: [['dudakBuz'], ['agizYogur', 'burunKiristir'], ['dudakBuz', 'yutkun']] },
  alin: { yer: [0.015, 0.062, 0.088], uy: 4, enCok: 4, ayni: { alin_ic: 0.55, alin_dis: 0.5, goz_kapak: 0.2 }, oteki: { alin_ic: 0.55, alin_dis: 0.5, goz_kapak: 0.2 }, kapakA: [0.05, 0.15], kapakO: [0.05, 0.15], cene: 1, kirp: 0.8, ara: ['cekis', 'tekKas', 'ofla'], toparla: [['kasKaldir', 'burunKiristir'], ['gozSik', 'kasKaldir']] },
  tepe: { yer: [0.03, 0.115, 0.01], uy: 3.5, enCok: 4, ayni: { inen: 0.35, goz_kapak: 0.45, agiz_ic: 0.25 }, oteki: { inen: 0.35, goz_kapak: 0.4, agiz_ic: 0.25 }, kapakA: [0.25, 0.2], kapakO: [0.25, 0.2], cene: 0, kirp: 0.6, ara: ['mirildan', 'cekis', 'icCek'], toparla: [['basSilk'], ['kasKaldir', 'basSilk']] },
};
/** Sabır durumlarının yüzü (sürekli kasılma) ve başı (egi derece, z mm). sabır EB 24; sinir EB 4 + 7 + 23, baş geri. */
export type Durum = 'merak' | 'sabir' | 'sinir' | 'karsilik';
export const TAVIR: Record<Durum, { kas: Kaslar; ust: number; alt: number; egi: number; z: number }> = {
  merak: { kas: { alin_ic: 0.10, alin_dis: 0.12 }, ust: 0, alt: 0, egi: 0, z: 2 },
  sabir: { kas: { agiz_ic: 0.30, inen: 0.18, gamze: 0.14, goz_kapak: 0.12 }, ust: 0.02, alt: 0.05, egi: -0.6, z: -1 },
  sinir: { kas: { kas_catan: 0.5, inen: 0.66, goz_kapak: 0.38, agiz_ic: 0.4, kanat_acan: 0.4, cene_ucu: 0.28, kose_indiren: 0.2 }, ust: 0.03, alt: 0.12, egi: -2.4, z: -7 },
  karsilik: { kas: { inen: 0.2 }, ust: 0, alt: 0.05, egi: 0, z: 0 },
};
