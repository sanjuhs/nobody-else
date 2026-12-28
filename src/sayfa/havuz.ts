/** Açılışın ağır işlerini (hesap.ts) birkaç işçiye dağıtır. */
import { kapakBirles, type Kurgu, type Yan, YANLAR } from '../goz/kapak_oynat.ts';
import type { YasGozIs, YasHazir, YasKok } from '../yas/hazir.ts';
import { ANAHTAR, SIRA } from '../yas/yas.ts';
import type { IsAdi, IsIleti, Isler, IsSonuc } from './hesap.ts';

export interface Istek { /** Bu adlı iş bitmeden başlamaz ve onu yapan işçi boşsa ona gider (başın temeli o işçide saklı); o işçi doluysa beklemez, başkası alır. */ ardindan?: IsAdi; /** İşçiye verildikten bu kadar ms sonra yanıt yoksa iş düşmüş sayılır; o işçi yanıt verene dek dolu kalır. */ sure?: number }

/** İşçileri sayfa açar, buraya kapıları gelir: işçinin içinden işçi açmak diskten açılan sayfada (file://) yasak. */
export class Havuz {
  private bos: MessagePort[]; private sira: { once: boolean; ek: Istek; i: IsIleti; tamam(v: unknown): void; olmaz(e: Error): void }[] = []; /** işi son yapan işçi */ private yapan = new Map<IsAdi, MessagePort>(); private no = 0; readonly sure: Record<string, number> = {};
  /** işçi sayısı */ readonly adet: number; constructor(kapilar: readonly MessagePort[], /** her yanıt açılmadan önce beklenir (`kareAra`): sonraki ziyarette hesaplar depodan birden gelir, büyük iletiler art arda açılırken adam 0,4–0,5 sn donuyordu */ private readonly ara?: () => Promise<void>) { this.bos = [...kapilar].reverse(); this.adet = kapilar.length; }
  /** Aynı anda en çok bu kadar iş (usul açılış, usul.ts); yükselince bekleyenler hemen dağıtılır. */ sinir(n: number): void { this.enCok = n; this.yurut(); } private enCok = Infinity;
  /** `once`: sıradan işlerin önüne, kendi arasında geliş sırasıyla (açılışın uzun yolundaki işler). */
  is<A extends IsAdi>(ad: A, v: Isler[A][0], once = false, ek: Istek = {}): Promise<Isler[A][1]> {
    if (this.kapandi) return Promise.reject(new Error(`${ad}: hesap işçileri kapandı`)); return new Promise((tamam, olmaz) => { const s = { once, ek, i: { no: this.no++, ad, v }, tamam: tamam as (v: unknown) => void, olmaz }, k = once ? this.sira.findIndex((q) => !q.once) : -1; if (k < 0) this.sira.push(s); else this.sira.splice(k, 0, s); this.yurut(); });
  }
  /** Bütün işler bitti (sırada da yok): işçiler ancak bundan sonra kapatılabilir. */ async bitti(): Promise<void> { do await new Promise((r) => setTimeout(r, 200)); while (this.sira.length || this.bos.length < this.adet); this.kapandi = true; } /** Sayfa işçileri kapatıyor: sonradan gelen iş hemen geri döner, isteyen kendisi yapar. */ private kapandi = false;
  /** Yanıtlar tek tek açılır: her biri öncekinden sonra kendi arasını bekler; hepsi aynı kareyi beklerse o karede art arda açılıyorlardı. */ private zincir: Promise<void> = Promise.resolve();
  private yurut(): void {
    while (this.bos.length && this.adet - this.bos.length < this.enCok) {
      const k = this.sira.findIndex(({ ek: { ardindan: a } }) => !a || this.yapan.has(a)); if (k < 0) return;
      const [s] = this.sira.splice(k, 1), a = s.ek.ardindan, [w] = this.bos.splice(a ? this.bos.indexOf(this.yapan.get(a)!) : -1, 1) /* -1: sondaki */, sustur = s.ek.sure ? uyanik(s.ek.sure, () => s.olmaz(new Error(`${s.i.ad}: işçi yanıt vermedi`))) : () => {}; const al = (e: MessageEvent<IsSonuc>): void => { this.sure[`${s.i.ad}${s.i.no}${e.data.okundu ? '*' : ''}`] = Math.round(e.data.ms); this.bos.push(w); this.yapan.set(s.i.ad, w); if (e.data.hata) s.olmaz(new Error(`${s.i.ad}: ${e.data.hata}`)); else s.tamam(e.data.v); this.yurut(); }; w.onmessage = this.ara ? (e: MessageEvent<IsSonuc>) => { sustur(); this.zincir = this.zincir.then(this.ara).then(() => al(e)).catch((h) => { setTimeout(() => { throw h; }, 0); /* yutulmaz: eskisi gibi işçinin hatası olur, sayfa "yeniden dene" der; yoksa ziyaretçi sonsuza dek siluete bakar */ }); } : (e: MessageEvent<IsSonuc>) => { sustur(); al(e); };
      w.postMessage(s.i); s.i = { no: s.i.no, ad: s.i.ad, v: null }; /* kopyası gitti: girdi (teller, baş) sıradaki iş gelene dek bellekte durmasın */
    }
  }
}

/** Süre uyanık geçen zamanla sayılır, dokuz adımda: telefon uygulamayı, dizüstü kendini uyutunca işçi durur ama saat yürür; tek uzun sayaç dönüşte sağlam işi düşmüş sayardı. Uyku en çok bir adım eder. Dönen işlev sayacı susturur. */
export const uyanik = (sure: number, f: () => void): (() => void) => { let kalan = 9, k: ReturnType<typeof setTimeout>; const adim = (): void => { if (--kalan) k = setTimeout(adim, sure / 9); else f(); }; k = setTimeout(adim, sure / 9); return () => clearTimeout(k); };
/** Bölünmüş yaş işinin parçası bundan geç gelirse işçi düşmüş sayılır, ms (sırada bekleme sayılmaz; boş makinede ~1 sn sürer). */ const YAS_SURE = 45_000;
export const yasKokIs = (h: Havuz, once = false): Promise<YasKok> => h.is('yasKok', null, once, { ardindan: 'kafa', sure: YAS_SURE });
/** YAŞ HESABI, BÖLÜNMÜŞ: kök ile 58'in kapak kayıtları gelince göz × yaş altı iş, sonra tek veri. Hepsi gelmeden hiçbir şey dönmez; biri düşer ya da yanıt vermezse bütün hesap tek iş olarak (`yas`) yeniden istenir, o da olmazsa hata onun hatasıdır.
 * `soluk`: işler arasında beklenir (her birinin girdisi ~9 MB kopyalanır, siluet sürsün). */
export async function yasTopla(h: Havuz, kafa: YasGozIs['kafa'], kapak: Promise<Record<Yan, Kurgu>>, kok: Promise<YasKok>, soluk: () => Promise<unknown>): Promise<YasHazir> {
  try {
    const [{ merkez, ...k }, ana] = await Promise.all([kok, kapak]), n = kafa.konum.length, P: Promise<Isler['yasGoz'][1]>[] = [];
    for (const [j, m] of merkez.entries()) { const fark = k.fark.slice(n * j, n * (j + 1)); for (const [g, yan] of YANLAR.entries()) { const p = h.is('yasGoz', { kafa, fark, merkez: m[g], yan, ana: ana[yan], yas: ANAHTAR[SIRA[j]] }, false, { sure: YAS_SURE }); p.catch(() => {}); P.push(p); await soluk(); } }
    const Y = await Promise.all(P); return { ...k, kapak: merkez.map((_, j) => kapakBirles({ L: Y[2 * j], R: Y[2 * j + 1] })) };
  } catch (e) { console.warn('yaş hesabı bölünerek yapılamadı, tek iş olarak isteniyor', e); return h.is('yas', null); }
}
