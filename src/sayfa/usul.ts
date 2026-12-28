/**
 * USUL AÇILIŞ (saf): zayıf bilgisayarda açılışın yükü zamana yayılır. İşler, hatlar ve görüntü aynıdır; aynı anda daha azı yürür.
 * Neden: açılış ilk saniyede bütün çekirdekleri dolduruyor; eskimiş pilli ya da az bellekli dizüstü bunu kaldıramayıp kapandı, dondu.
 * Düzey 0'da (güçlü bilgisayar, telefon, araçlar) hiçbir sınır konmaz.
 */
export interface Usul { /** 0 olağan · 1 zayıf bilgisayar · 2 önceki açılış yarıda kaldı */ seviye: 0 | 1 | 2; /** kararı ne verdi; '' ise kart da sorulur (`usulKart`) */ neden: string }
export interface Aygit { /** `?usul=0|1|2` */ adres: string | null; /** araç kolu (`?elle`) */ elle: boolean; /** art arda yarıda kalan açılış (iz.ts) */ kez: number; telefon: boolean; /** `navigator.deviceMemory`, GB */ bellek?: number; /** Chromium sürümü; başka tarayıcıda 0 */ chromium: number; /** işlemci izi; bilinmiyorsa 0 */ cekirdek: number; pilde: boolean }
export function usulSec(a: Aygit): Usul {
  if (a.elle) return { seviye: 0, neden: 'araç' }; if (a.adres && /^[012]$/.test(a.adres)) return { seviye: Number(a.adres) as Usul['seviye'], neden: 'adres' };
  if (a.kez > 0) return { seviye: 2, neden: 'yarıda kaldı' }; if (a.telefon) return { seviye: 0, neden: 'telefon' }; /* orada açılış iki kata uzayabilir, ölçülmedi */
  /* 147'den eski Chromium 8 GB'tan çoğunu da 8 diye bildirir */ if (a.bellek !== undefined && (a.bellek < 8 || (a.bellek === 8 && a.chromium >= 147))) return { seviye: 1, neden: 'bellek' };
  if (a.cekirdek > 0 && a.cekirdek <= 4) return { seviye: 1, neden: 'çekirdek' }; return a.pilde ? { seviye: 1, neden: 'pil' } : { seviye: 0, neden: '' };
}
/** Uzun ilk işler (yaş, göz) kart tanınmadan istensin mi. Güçlü bilgisayarda açılış eskisiyle aynı anda başlar; kartı beklemek ona 0,2–0,5 sn kaybettiriyordu. Az izli işlemcide beklenir: kart zayıf çıkarsa altı iş birden başlamış olmasın. */
export const hemenIste = (u: Usul, cekirdek: number): boolean => !u.seviye && (!!u.neden || cekirdek > 8);
/** Kart tanındı: zayıf kart bilgisayarı da zayıf sayar (hafif.ts `kartZayif`). Karar verilmişse sorulmaz. */
export const usulKart = (u: Usul, zayif: () => boolean): Usul => (!u.seviye && !u.neden && zayif() ? { seviye: 1, neden: 'kart' } : u);

/** Aynı anda en çok: hesap işi, ağır hat, yanında hafif hat. */ export interface Duzen { is: number; agir: number; yan: number }
/** Çok çekirdekli dizüstü yalnız pilde ya da kartı küçük diye usul açılıyorsa zayıf değildir: ona yalnız baştaki sıçrama ve tam yük fazla. Belleği az olan dar düzende kalır. */
const rahat = (u: Usul, cekirdek: number): boolean => u.seviye === 1 && cekirdek > 8 && (u.neden === 'pil' || u.neden === 'kart');
/** Yaş hesabı (en uzun iş, tek çekirdekte ~15 sn) baştan yürüsün mü. Sona kalınca açılışı o bitiriyor (4 sn geç), başta yürüyünce en yüksek bellek 0,2–0,5 GB artıyor: az bellekli ve az izli bilgisayarda sırasını bekler. */
export const yasBasta = (u: Usul, cekirdek: number): boolean => !u.seviye || rahat(u, cekirdek);
/** İlk 10 sn: makine boştan tam yüke birden çıkmasın. */ export const BASTA_SN = 10, BASTA: Duzen = { is: 1, agir: 1, yan: 1 };
/** Sonrası; ışık yandıktan sonra gelen hatlar için de. */
export const sonraki = (u: Usul, cekirdek: number): Duzen => (rahat(u, cekirdek) ? { is: 5, agir: 5, yan: 3 } : u.seviye === 1 && cekirdek >= 8 ? { is: 3, agir: 3, yan: 2 } : { is: 2, agir: 2, yan: 2 });
