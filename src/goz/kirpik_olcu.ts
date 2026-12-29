/**
 * KİRPİK SAYILARI: biçimin tek kaynağı. `goz` bunlarla gözdeki gölge ve yansıma perdesini kurar, `kil` aynı sayılarla teli çizer.
 * Uzunluk mm, açı derece. Yatay açılar göz merkezinden dışa, dikey açılar ufka göre; + yukarı. `u`: iç köşe 0, dış köşe 1; `yay` = yatay yer / 13,5 (−1 burun, +1 şakak).
 * Tel = ikinci derece eğri: kökten `kok` açısıyla boyun yarısı, sonra `uc` açısıyla öbür yarısı. Kapak dönünce açılar da `KIRPIK_DURUS`a göre döner.
 */
export interface KirpikOlcu {
  sayi: number; /** 58'de çizilen tel [sol göz, sağ göz]: adaylardan seçilir, eksik yerler öbek öbek. Değişirse sonraki tellerin numarası kayar. */ adet: [number, number]; /** Köklerin iç–dış aralığı (u). */ aralik: [number, number]; /** Kökün ön kenardan rafa doğru yeri: raf genişliğinin payı. */ rafPay: [number, number]; /** Kök sırasının dikey dağılımı (mm): taban + genlik·r². */ sira: [number, number];
  /** Kök ve uç açısı: ortalama, σ. */ kok: [number, number]; uc: [number, number]; /** Islanınca ucun inişi. */ islakUc: number;
  /** Boy: burun yanı → şakak yanı; tel başına çarpan aralığı. */ boy: [number, number]; boyPay: [number, number]; /** İç köşeye doğru kısalma. */ icKisa: number;
  /** Yana yelpaze: yay çarpanı, σ, sabit (teğet birimi). */ yelpaze: [number, number, number]; /** Yana kıvrılma: σ, yay çarpanı (boyun yarısına oran). */ yanKivrim: [number, number];
  /** Kök çapı, mm (tel başına ×0,8–1,2). */ cap: number;
}
export const KIRPIK: { ust: KirpikOlcu; alt: KirpikOlcu } = {
  ust: { sayi: 124, adet: [93, 95], aralik: [0.19, 0.965], rafPay: [0.0, 0.22], sira: [0.0, 0.45], kok: [-6, 4], uc: [74, 6], islakUc: -15, boy: [7.0, 8.6], boyPay: [0.72, 1.08], icKisa: 0.45, yelpaze: [0.66, 0.09, 0.10], yanKivrim: [0.06, 0], cap: 0.078 },
  alt: { sayi: 54, adet: [41, 37], aralik: [0.23, 0.965], rafPay: [-0.05, 0.18], sira: [0.0, -0.35], kok: [-46, 10], uc: [-14, 15], islakUc: 0, boy: [4.6, 5.6], boyPay: [0.50, 1.1], icKisa: 0, yelpaze: [0.62, 0.14, 0.05], yanKivrim: [0.12, 0.16], cap: 0.062 },
};
/** Kişiye göre boy, çap, adet çarpanı. Sayılar artık doğrudan hedef adamın yakın planından: 58 yaşında erkek, kısa, ince, seyrek. `kil` sürdürür; teli çizen de gözdeki gölge perdesi de bunu okur. */
export const HEDEF = { ust: { boy: 1.48 /* hers */, cap: 1.12, pay: 1 }, alt: { boy: 1.12, cap: 1, pay: 0.8 } } as const;
/** Büyümekte olan kısa teller: payı, boyu (×), çapı (×). */ export const KISA = { pay: 0.20, boy: [0.40, 0.75], cap: 0.7 } as const;
/** Ak tel payı ve aklığı; kalan teller 0–0,12 ağarmış. */ export const AK = { pay: 0, ton: [0.35, 0.6], kalan: 0.12 } as const;
/** Öbek: komşu teller uçta birleşir. Kuru: %60 olasılıkla 2–4 tel; ıslak: %92 olasılıkla 2–6 tel. `cek`: ucun öbek ucuna yaklaşma payı, öbekten öbeğe [en az, en çok]: kimi yalnız eğilir, kimi yapışır. */
export const OBEK = { kuru: { pay: 0.45, en: 3 }, islak: { pay: 0.92, en: 5 }, cek: [0.25, 0.65], islakKisalma: 0.1 } as const;
/** Yarıçap uca doğru: cap/2 · (1 − 0,92·t^1,25); kil.wgsl `yaricapi` aynısını çizer. */ export const INCELME = { pay: 0.92, us: 1.25 } as const;
/** Açıların verildiği duruş: kapak kenarı ortasının göz merkezinden yüksekliği (derece). Kapak indikçe teller farkı kadar döner. */ export const KIRPIK_DURUS = { ust: 14.8, alt: -25.5 } as const;
/** Üst kirpiğin ikinci sırası (yalnız kıl çizer): dış yarıda kısa, ince, gözün üstüne inen teller; yandan (aG60) kapak kenarı çıplak çizgi gibi duruyordu. asagi: ilk sıradan kaç derece aşağı, kökte ve uçta (ilk sıra bu kapakta kökte yatay, uçta yukarı bakar). */
export const EKSIRA = { sayi: 0, aralik: [0.45, 0.92], boy: 0.5, asagi: [50, 88], cap: 0.85 };
