/** KILIN AÇILIŞ HESABI, sayfanın kendi havuzunda: iki yarı aynı anda (`kil/hazir.ts`teki `kilHazirla` işçiyi kendisi açar; işçinin içinden işçi açmak diskten açılan sayfada yasak). */
import { acikKayma, halBul, kaymaUygula } from '../goz/kapak_oynat.ts';
import { kilIsi, type KilHazir, type KilYari } from '../kil/hazir.ts';
import { birlestir, type Teller, type Yari } from '../kil/kok.ts';
import { gencTeller } from '../kil/yas.ts';
import { SACAYAR } from '../kil/yon.ts';
import type { Kafa } from '../sozlesme/kafa.ts';
import type { Kisi } from '../sozlesme/kisi.ts';

/** `bakis`: ilk bakışta iki gözün ışık ekseni (derece): kirpik kökü oturmuş kapakta olsun. Göz başına dinlenme payı (kapak_oynat PAYI) burada yok: üçgen alanları değişince kaşın bütün telleri yeniden dağılıyordu; kök her karede güncel kapaktan okunur. */
export interface KilIs { kafa: Kafa; kisi: Kisi; bakis: Record<'L' | 'R', [number, number]>; yari: Yari }
const bakista = ({ kafa, bakis }: KilIs): Kafa => { const konum = kafa.konum.slice(); kaymaUygula(konum, acikKayma(kafa, { L: halBul(1, bakis.L), R: halBul(1, bakis.R) })); return { ...kafa, konum }; };
/** 58'in telleri. Saç göz kapağından uzaktır: o yarı kapağı oynatmadan ekilir, sonuç bit bit aynı. */
export const kilIs = (v: KilIs): KilYari => kilIsi({ kafa: v.yari === 'sac' ? v.kafa : bakista(v), kisi: v.kisi, yari: v.yari, ayar: SACAYAR, gencsiz: true });
/** Yalnız gençken olan teller (58'de çizilmez): yüz göründükten sonra, o yarının tellerinden. */
export interface GencIs extends KilIs { teller: Teller }
export const gencIs = (v: GencIs): Teller => gencTeller(bakista(v), v.kisi, v.teller, v.yari);
/** `Kil.kur`un beklediği hazır hesap; `genc`: genç tellerin hesabını o an başlatır (`Kil.gencTak`a verilir). */
export async function kilTopla(is: (yari: Yari) => Promise<KilYari>, gencIste: (yari: Yari, teller: Teller) => Promise<Teller>): Promise<KilHazir & { genc: () => Promise<Teller> }> {
  const [a, b] = await Promise.all([is('sac'), is('oteki')]); let yarim: [Teller, Teller] | null = [a.teller, b.teller]; /* birleşince gereksiz (19 MB): gençler istenince bırakılır */ return { teller: birlestir(a.teller, b.teller), ayva: b.ayva!, tau: a.harita, kok: b.harita, ms: { ana: 0, toplam: 0, yari: [a.ms, b.ms] }, genc: async () => { const [p, q] = yarim!; yarim = null; const [x, y] = await Promise.all([gencIste('sac', p), gencIste('oteki', q)]); return birlestir(x, y); } };
}
