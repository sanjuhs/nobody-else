/**
 * GÖVDENİN YERİ: huyun gövde payı (`HuyCikti.govde`: başın ~0,4 sn ardından, az) → sayfanın kart geçişleri. Gövde tek parça döner (tişört, omuz, göğüs), boyun arada bükülür.
 * Kartta gövde kendi uzayında durur; baş ona göre döner (`R`, `yer`: `Govde.is`), tişörtün duruşu her kare yazılır (`M`, `T`). `bicim.ts` `dunya` ile aynı yer.
 */
import { carp, devrik, donus, ekle, type M3, uygula } from '../sayfa/hesap_kucuk.ts';
import type { V3 } from '../sozlesme/kafa.ts';
import type { HuyCikti } from './huy.ts';

/** Gövdenin döndüğü yer, baş uzayı, m: göğsün ortası, kadrajın altı. */ const BEL: V3 = [0, -0.35, 0];
export interface GovdeYer { /** Başın gövdeye göre dönmesi ve kayması (`x → R (x − mil) + mil + yer`). */ R: M3; yer: V3; /** Gövdenin dünyadaki duruşu. */ M: M3; T: V3; /** Dinlenmedeki gövde noktası → baş uzayının dünyasında (M0 öncesi). */ git(P: V3): V3 }
export function govdeYer(M0: M3, dR: M3, mil: V3, yer: V3, g: HuyCikti['govde']): GovdeYer {
  const B = donus(g.sapma, 0, -g.yatma) /* huyda yatmanın yönü `donus`un tersi */, c = ekle(BEL, [g.x / 1000, g.y / 1000, g.z / 1000]), t = ekle(c, uygula(B, BEL), -1), Bt = devrik(B);
  return { R: carp(Bt, dR), yer: ekle(ekle(uygula(Bt, ekle(ekle(mil, yer), c, -1)), BEL), mil, -1), M: carp(M0, B), T: uygula(M0, t), git: (P) => ekle(uygula(B, P), t) };
}
