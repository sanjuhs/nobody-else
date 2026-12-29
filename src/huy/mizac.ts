/** MİZAÇ: kişiliğin sayıları. Aynı kod, başka tablo = başka huy. Hepsi (t): gözle ayarlandı, ölçülmedi; kaynaklı olanlar yanında yazılı. */
import type { KasAd } from './kanal.ts';

/** Boş dururken yapılan küçük işler (isler.ts). */
export const IS_AD = ['yanakIsir', 'burunKiristir', 'burunCek', 'tekKas', 'ceneKaydir', 'omuzDuzelt', 'icCek', 'hatirlaGul', 'etrafaBak', 'esnemeYut', 'dudakBuz', 'boyunGer', 'yutkun', 'gozKis', 'kasKaldir', 'mirildan', 'gozDevir', 'kasinti', 'agizYogur', 'ofla', 'basEgip', 'uyukla'] as const;
export type IsAd = (typeof IS_AD)[number];
/** Sabrı taşınca verdiği şakacı karşılıklar. */
export const KARSILIK_AD = ['yanakSisirUfle', 'kizipGul', 'silkin', 'isirSaka', 'homurdan', 'kus'] as const;
export type KarsilikAd = (typeof KARSILIK_AD)[number];

export interface Mizac {
  ad: string; /** Çocuğun ifade tablosuyla oynar (`yas.ts`). */ cocuk?: boolean; /** Yaşın hareket hızı (`YAS_HUY.hiz`): yaşla değişmeyen ritim (gülme vuruşu) bununla geri çarpılır. */ hiz?: number; /** Gülüşte çenenin payı (`yas.ts` ceneGul). */ ceneGul?: number; /** Gülüşte gözün ağızdan sonra başlaması, sn (`yas.ts` gulGoz). */ gulGoz?: number; /** 0–1: olgun yüzün gülüşü (`yas.ts` olgun; yoksa 1). */ olgun?: number; /** 0–1: yalnız 24’ün gülüşü (`yas.ts` genc; yoksa 0). */ genc?: number; /** Gülümsemede göz halkasının ek payı (`yas.ts`; yoksa 0). */ gulGozDis?: number; /** Kahkahadan kalan gülümsemenin gücü, gecikmesi (`yas.ts`; yoksa 1 ve 0). */ kahSon?: number; kahGec?: number; /** Yüzün son vuruşla bırakması, sn (yoksa 0). */ kahBirak?: number; /** Bilerek kapanan kapağın ek yolu (`yas.ts`; yoksa 0). */ siki?: number; /** Dinlenme yüzü: sürekli küçük kasılmalar. */ durus: Partial<Record<KasAd, number>>;
  /** Sıkıntı artışının çarpanı; dokunulmayınca saniyede azalma (tarif: 1,5). */ sabir: number; sogu: number;
  /** 0–1: gülmeye yatkınlık, merak, mimiğin genliği (1 olağan), duruş oynaması (1 olağan). */ guler: number; merak: number; mimik: number; hareket: number;
  /** İki boş iş arası: ortanca sn, log-normal σ. */ aralik: [number, number];
  /** Al, ver, ara (sn): 14/dk; nabız (vuru/dk). */ nefes: [number, number, number]; nabiz: number;
  /** Baskın yan (tek kaş, çarpık gülüş): 0 sol, 1 sağ; öteki yanın payı. */ yan: 0 | 1; oteki: number; /** Utanınca / kızınca kızarma çarpanı. */ kizar: number;
  isler: Record<IsAd, number>; karsilik: Record<KarsilikAd, number>;
}
/** Huysuz ama iyi kalpli, 58: ağız köşesi aşağıda, kaşı hafif çatık; ağır ve az oynar, içini çeker, homurdanır. Gülünce sonradan güler. */
export const HUYSUZ: Mizac = {
  ad: 'adam', durus: { inen: 0.05, kas_catan: 0.03, kose_indiren: 0.10, cene_ucu: 0.06, agiz_ic: 0.05, goz_kapak: 0.05 }, sabir: 1, sogu: 1.5, guler: 0.4, merak: 0.6, mimik: 1, hareket: 1, aralik: [9, 0.22], nefes: [1.6, 2.2, 0.5], nabiz: 64, yan: 0, oteki: 0.72, kizar: 1,
  isler: { yanakIsir: 0.3, burunKiristir: 0.4, burunCek: 0.5, tekKas: 0.6, ceneKaydir: 0.35, omuzDuzelt: 0.8, icCek: 1.0, hatirlaGul: 0.9, etrafaBak: 0.8, esnemeYut: 0.3, dudakBuz: 0.5, boyunGer: 0.5, yutkun: 3.4, gozKis: 0.6, kasKaldir: 0.7, mirildan: 0.3, gozDevir: 0.08, kasinti: 0.3, agizYogur: 0.25, ofla: 0.5, basEgip: 0.8, uyukla: 0.3 },
  karsilik: { yanakSisirUfle: 1, kizipGul: 1.2, silkin: 0.8, isirSaka: 0.6, homurdan: 1, kus: 0.7 },
};
/** Meraklı, şakacı, çabuk güler, 34: kaşları canlı, başını yana eğer, gözünü devirir. */
export const MERAKLI: Mizac = {
  ad: 'kadin', durus: { alin_dis: 0.05, elmacik_buyuk: 0.07, goz_dis: 0.04, agiz_ic: 0.03 }, sabir: 0.75, sogu: 2.2, guler: 0.85, merak: 1, mimik: 1.08, hareket: 1.45, aralik: [9, 0.22], nefes: [1.5, 1.9, 0.4], nabiz: 70, yan: 1, oteki: 0.66, kizar: 1.3,
  isler: { yanakIsir: 1.0, burunKiristir: 1.0, burunCek: 0.4, tekKas: 1.0, ceneKaydir: 0.3, omuzDuzelt: 0.7, icCek: 0.6, hatirlaGul: 1.3, etrafaBak: 1.1, esnemeYut: 0.3, dudakBuz: 1.1, boyunGer: 0.6, yutkun: 2, gozKis: 0.6, kasKaldir: 1.0, mirildan: 0.25, gozDevir: 0.7, kasinti: 0.5, agizYogur: 0.6, ofla: 0.4, basEgip: 1.1, uyukla: 0.35 },
  karsilik: { yanakSisirUfle: 1.1, kizipGul: 1.6, silkin: 1.1, isirSaka: 0.9, homurdan: 0.2, kus: 0.8 },
};
/** Sekiz yaşında: meraklı, neşeli, kıpır kıpır; çabuk güler. Acı, korku, öfke, küskünlük işi yok. */
export const COCUK: Mizac = {
  ad: 'cocuk', durus: { elmacik_buyuk: 0.12, goz_dis: 0.04, alin_ic: 0.1 }, sabir: 0.2, sogu: 6, guler: 1, merak: 1, mimik: 1.05, hareket: 1.5, aralik: [6, 0.25], nefes: [1.15, 1.5, 0.3], nabiz: 90, yan: 0, oteki: 0.9, kizar: 0.3,
  isler: { yanakIsir: 0, burunKiristir: 0.8, burunCek: 0.2, tekKas: 0.7, ceneKaydir: 0.5, omuzDuzelt: 0.8, icCek: 0, hatirlaGul: 2.6, etrafaBak: 2.2, esnemeYut: 0, dudakBuz: 1.4, boyunGer: 0.3, yutkun: 0.8, gozKis: 0, kasKaldir: 1.4, mirildan: 0, gozDevir: 0, kasinti: 0, agizYogur: 0.5, ofla: 0, basEgip: 2, uyukla: 0 },
  karsilik: { yanakSisirUfle: 0, kizipGul: 0, silkin: 0, isirSaka: 0, homurdan: 0, kus: 0 },
};
/** Yirmi dört: diri, rahat, gülmeye hazır. */
export const GENC: Mizac = {
  ad: 'genc', durus: { elmacik_buyuk: 0.03, alin_dis: 0.03, agiz_ic: 0.03 }, sabir: 0.85, sogu: 2.2, guler: 0.8, merak: 0.9, mimik: 1.05, hareket: 1.25, aralik: [8, 0.22], nefes: [1.5, 2, 0.45], nabiz: 66, yan: 0, oteki: 0.76, kizar: 1.1,
  isler: { yanakIsir: 0.7, burunKiristir: 0.5, burunCek: 0.4, tekKas: 1, ceneKaydir: 0.4, omuzDuzelt: 0.8, icCek: 0.6, hatirlaGul: 1.4, etrafaBak: 1, esnemeYut: 0.3, dudakBuz: 0.6, boyunGer: 0.6, yutkun: 2.6, gozKis: 0.5, kasKaldir: 1, mirildan: 0.2, gozDevir: 0.3, kasinti: 0.3, agizYogur: 0.3, ofla: 0.3, basEgip: 1, uyukla: 0.2 },
  karsilik: { yanakSisirUfle: 1.2, kizipGul: 1.6, silkin: 1, isirSaka: 0.8, homurdan: 0.3, kus: 0.4 },
};
/** Doksan: ağır, dalgın, sabırlı; sık yutkunur, dudağını yoklar, içini çeker, uyuklar. */
export const YASLI: Mizac = {
  ad: 'yasli', /* 20 sn'lik filmde hiç mimik yapmıyor, asık okunuyordu (26.12): kaş ve köşe gevşek, ağızda bir gülümseme payı */ durus: { inen: 0.03, kas_catan: 0, kose_indiren: 0.02, cene_ucu: 0.05, agiz_ic: 0.05, goz_kapak: 0.05, elmacik_buyuk: 0.04, alin_ic: 0.03 }, sabir: 0.7, sogu: 1.2, guler: 0.65, merak: 0.5, mimik: 0.95, hareket: 0.8, aralik: [10, 0.22], nefes: [1.8, 2.5, 0.8], nabiz: 70, yan: 0, oteki: 0.72, kizar: 0.7,
  isler: { yanakIsir: 0.2, burunKiristir: 0.2, burunCek: 0.6, tekKas: 0.4, ceneKaydir: 0.6, omuzDuzelt: 0.4, icCek: 1, hatirlaGul: 1.6, etrafaBak: 0.6, esnemeYut: 0.5, dudakBuz: 0.4, boyunGer: 0.2, yutkun: 7, gozKis: 0.8, kasKaldir: 0.7, mirildan: 0.6, gozDevir: 0, kasinti: 0.2, agizYogur: 1, ofla: 0.3, basEgip: 0.8, uyukla: 0.9 },
  karsilik: { yanakSisirUfle: 0.7, kizipGul: 1.4, silkin: 0.2, isirSaka: 0.2, homurdan: 1.2, kus: 0.6 },
};
/**
 * YAŞA GÖRE HUY: aynı adam, sütunlar 8 · 24 · 58 · 90; arası `yas/yas.ts` ağırlıklarıyla sürekli karışır (`yas.ts` huyYas). 58 sütunu bugünkü huyu değiştirmez (1 ya da 0).
 * 8 kıpır kıpır, meraklı, gözü çabuk gezer, çabuk güler; 24 rahat; 90 yavaş, seyrek ve ağır kırpar, başı hafifçe önde, soluğu görünür, geç toparlanır.
 */
export type Dort = readonly [number, number, number, number];
export const YAS_HUY = {
  /** Mimiğin oynama hızı; iki iş arasındaki bekleyiş. */ hiz: [1.3, 1.12, 1, 0.68], ara: [0.3, 0.85, 1, 0.75],
  /** Başın boştaki oynaması: genliği, hızı; süzgeci (rad/sn). */ hareket: [2.1, 1.15, 1, 0.8], gez: [1.9, 1.15, 1, 0.75], basW: [6, 5.5, 5, 3.6],
  /** 90'ın başındaki ağır salınım (0,2–0,3 Hz; titreme değil). */ salin: [0, 0, 0, 1],
  /** Başın duruşu: öne kayma (mm), öne düşme (derece). */ basOn: [0, 0, 0, 7], basDus: [0, 0, 0, 2.4],
  /** Gözün bir noktada duruşu; bir yere ilgisinin süresi; sıçramanın gecikmesi (çarpan). */ gozDur: [0.62, 0.92, 1, 1.5], gozIlgi: [0.5, 0.75, 1, 1], gozGec: [0.75, 0.9, 1, 1.35],
  /** Bir şeyi izlerken arada başka yere kısa bakışın sıklığı (çarpan). */ kacamak: [1.6, 1.1, 1, 0.55],
  /** Kırpmalar arası (çarpan), kırpmanın ağırlığı (süre çarpanı), sonunda kapağın kalkışına ek (sn). */ kirpAra: [1, 0.98, 1, 2.16], kirpAgir: [1, 1, 1, 1.15] /* 1,3 iken 90'ın kapanması 174 ms ölçüldü; istenen 100–150 ms, ağırlık kalkışta (kapakSon) */, kapakSon: [0, 0, 0, 0.18],
  /** Soluğun omuzda, göğüste, başta görünen payı. */ nefesGor: [1, 1, 1, 1.8],
  /** Bırakılınca çekilen yanını sakınması (τ, sn); keyfin sönmesi (τ, sn). */ toparla: [1.5, 2.8, 3.5, 6.5], keyifSon: [4, 10, 14, 14],
  /** Yutkununca gırtlağın kalkması (çocukta âdemelması yok). */ girtlak: [0.15, 1, 1, 1],
  /** İlk izlenimde tanıyan kaşın kasılması: her yaşta ~1 mm (aynı tohumla iki film, optik akış). */ taniKas: [0.5, 0.24, 0.72, 0.4],
} as const satisfies Record<string, Dort>;
export const mizacBul = (erkek: number): Mizac => (erkek >= 0.5 ? HUYSUZ : MERAKLI);
