/**
 * YÜZ HAREKET KODLARI (Ekman ve Friesen 1978, "AU"): her kod kas kanallarına (`kas.ts`), çeneye, kapağa, ağız içi basıncına dağılır; 0–1, sol ve sağ ayrı. 1 = o kodun tam kasılması (FACS E).
 * Hazır ifadeler kodların karışımıdır. Yalnız tablo: süzgeç ve kayıt `denetim.ts`.
 */
export interface AuTanim { ad: string; /** kas kanalı → pay */ kas?: Record<string, number>; /** çene açılması, derece */ cene?: number; /** çene yana, mm (sol + ) */ yana?: number; /** kapak: üst, alt (0 açık, 1 kapalı) */ kapak?: [number, number]; /** ağız içi, Pa */ basinc?: number }
export const AU = {
  1: { ad: 'kaş içi kalkar', kas: { alin_ic: 1 } }, 2: { ad: 'kaş dışı kalkar', kas: { alin_dis: 1 } }, 4: { ad: 'kaş çatılır', kas: { kas_catan: 0.35, inen: 0.9 }, kapak: [0.05, 0] }, 5: { ad: 'üst kapak kalkar', kapak: [-0.3, -0.1] },
  6: { ad: 'yanak kalkar', kas: { goz_dis: 1, goz_kapak: 0.35 }, kapak: [0.2, 0.55] }, 7: { ad: 'kapak gerilir', kas: { goz_kapak: 1 }, kapak: [0.2, 0.45] }, 9: { ad: 'burun kırışır', kas: { kanat_kaldiran: 1, inen: 0.55, kas_catan: 0.2, goz_kapak: 0.3 }, kapak: [0.08, 0.2] }, 10: { ad: 'üst dudak kalkar', kas: { dudak_kaldiran: 0.6 } },
  12: { ad: 'köşe çekilir', kas: { elmacik_buyuk: 1, goz_dis: 0.25 }, kapak: [0.03, 0.12] }, 14: { ad: 'gamze', kas: { gamze: 1 } }, 15: { ad: 'köşe iner', kas: { kose_indiren: 1 } }, 16: { ad: 'alt dudak iner', kas: { altdudak_indiren: 1 } }, 17: { ad: 'çene derisi kalkar', kas: { cene_ucu: 1 } },
  18: { ad: 'dudak büzülür', kas: { agiz_dis: 1 } }, 20: { ad: 'dudak yana gerilir', kas: { gulme: 1, boyun: 0.2 } }, 21: { ad: 'boyun gerilir', kas: { boyun: 1 } }, 22: { ad: 'dudak huni', kas: { dudak_huni: 1 } }, 23: { ad: 'dudak sıkılır', kas: { agiz_ic: 1 } }, 24: { ad: 'dudak bastırılır', kas: { dudak_bastir: 1 } },
  25: { ad: 'dudak aralanır', kas: { altdudak_indiren: 0.4, dudak_kaldiran: 0.09 }, cene: 2 }, 26: { ad: 'çene düşer', cene: 11 }, 27: { ad: 'ağız gerilir', cene: 25 }, 28: { ad: 'alt dudak içeri', kas: { dudak_ice: 1 }, cene: 2 }, 30: { ad: 'çene yana', yana: 7 }, 32: { ad: 'dudak ısırılır', kas: { dudak_ice: 0.85, cene_ucu: 0.3 }, cene: 3.5 },
  33: { ad: 'üfleme', kas: { dudak_huni: 0.3, yanak_sisir: 0.95 }, basinc: 1500 }, 34: { ad: 'yanak şişer', kas: { agiz_ic: 0.5, dudak_bastir: 0.4, yanak_sisir: 1 }, basinc: 3000 }, 38: { ad: 'kanat açılır', kas: { kanat_acan: 1 } },
  43: { ad: 'göz kapanır', kas: { goz_kapak: 0.3 }, kapak: [1, 1] }, 45: { ad: 'kırpma', kas: { goz_kapak: 0.3 }, kapak: [1, 1] }, 46: { ad: 'göz kırpma (tek)', kas: { goz_kapak: 0.8, goz_dis: 0.7, elmacik_buyuk: 0.12 }, kapak: [1, 1] }, 80: { ad: 'yutkunma', kas: { girtlak: 1, cene_ucu: 0.2, dudak_bastir: 0.25 } },
} satisfies Record<number, AuTanim>;
export type AuNo = keyof typeof AU;
/** Kod → pay; sayı: iki yan (sağ biraz geri ve zayıf), [sol, sağ]: tam verilen. */
export type AuPay = Partial<Record<AuNo, number | [number, number]>>;
/** Hazır ifadeler; e = 1 hedef resimdeki ifade (Gemini portreleri): paylar optik akışa oturtuldu, 20 noktada ortanca sapma 0,2–1,5 mm. Dişi üst dudak gösterir (10), alt dudak çeneyle iner; 25 yalnız dudakları ayırır. Eski paylar iki üç kat fazlaydı (köşe 14 mm kayıyordu, yüz yapma duruyordu). */
export const MIMIK = {
  gulumse: { 12: 0.31, 6: 0.08, 4: 0.2 }, icten: { 6: 0.28, 12: 0.57, 26: 0.32, 10: 0.65, 9: 0.2 }, genisgul: { 6: 0.42, 12: 0.65, 26: 0.5, 10: 0.7, 9: 0.2 }, kahkaha: { 6: 0.5, 12: 0.73, 26: 0.72, 10: 0.65, 9: 0.25, 43: 0.15 }, alayci: { 12: [0, 0.5], 14: [0.1, 0.45], 10: [0, 0.2], 2: [0, 0.55], 1: [0, 0.2], 7: 0.3, 4: [0.4, 0], 6: [0, 0.25] },
  saskin: { 1: 0.38, 2: 0.43, 5: 1, 26: 0.2, 25: 0.2 }, korku: { 1: 0.5, 2: 0.35, 4: 0.35, 5: 1, 7: 0.2, 20: 0.35, 21: 0.4, 25: 0.4, 26: 0.35 }, ofke: { 4: 1, 5: 0.75, 7: 0.4, 23: 0.5, 24: 0.4, 17: 0.25, 38: 0.7, 9: 0.12 }, tiksin: { 9: 0.62, 10: 0.22, 17: 0.15, 4: 0.5, 7: 0.2, 6: 0.15 }, uzgun: { 1: 0.16, 4: 0.12, 15: 0.1, 17: 0.65, 43: 0.05 },
  aci: { 4: 1, 6: 0.55, 7: 0.8, 9: 0.5, 10: 0.4, 43: 0.8, 20: 0.25, 25: 0.3, 26: 0.2 }, esne: { 27: 1, 25: 0.2, 43: 0.95, 1: 0.25, 2: 0.2, 4: 0.3, 7: 0.3, 21: 0.12 }, ufle: { 33: 0.6, 18: 0.3, 22: 0.25, 25: 0.2 }, opucuk: { 18: 0.45, 24: 0.1, 43: 0.3 }, dudakisir: { 32: 0.8, 12: [0.12, 0.05], 4: 0.15, 1: 0.15 },
  kaskaldir: { 1: 0.45, 2: 0.55, 5: 0.4 }, kascat: { 4: 0.85, 23: 0.25, 24: 0.2, 15: 0.1 }, gozkis: { 6: 0.22, 7: 0.4, 4: 0.85, 12: 0.12 }, gozkapa: { 43: 1 }, gozkirp: { 46: [1, 0] }, buz: { 18: 0.32, 26: 0.16 }, agizac: { 26: 1, 27: 0.24 }, yanaksisir: { 34: 0.45 }, yutkun: { 80: 1 },
} satisfies Record<string, AuPay>;
export type MimikAd = keyof typeof MIMIK;
export type Mimik = Partial<Record<MimikAd, number>>;
