/**
 * DERLEME SIRASI (açılış): bütün hatlar birden istenince birbirinin işlemcisini yer, en uzunu en geç biter. Sırada en önde, ışığa kalan yolu en uzun olan hat durur: kendi derlemesi ve ardında onu bekleyen her şey (`PUAN`).
 * Güçlü bilgisayarda tek kuyruk, aynı anda en çok on uzun hat; yanlarında kısalar (`UZUN` dışındakiler, 0,3 sn'den az) dörder akar. Onlar da kuyruktayken on uzunun ardında kalıyor, sahnenin, kılın ve dokunmanın kurulumu 13. saniyeye sarkıyordu. Usul açılışta ağır ve hafif hatların ayrı sınırı sürer (bellek); ağırların sırası puanla, hafiflerinki geliş sırasıyla.
 * Saf: kartı bilmez. `Gpu` cihazın iki derleme işlevini buradan geçirir; kural verilmedikçe hiçbir şey bekletilmez (araçlar, ışıktan sonrası, hatları çizen iplikte derleyen tarayıcılar).
 */
export interface HatKural { /** metni bundan uzun olan ağır sayılır, harf */ agir: number; /** ağır hat sürer ya da beklenirken aynı anda en çok bu kadar hafif hat */ yan: number; /** aynı anda en çok bu kadar ağır hat (uzun olan önce) */ enAgir: number; /** istenecek ağır hat sayısı: onlar başlayana dek hafifler sınırlı gider */ beklenen: number; /** adı buna uyan ağır hat, metni kısa da olsa ötekilerden önce (yer azken) */ once?: RegExp; /** sıra metnin boyuyla değil kalan yolla (`PUAN`); ayrı şeritlerde yalnız ağırlarınki */ puanla?: boolean; /** kısa hatların kendi yeri: öteki sınırlara sayılmaz, aynı anda en çok bu kadar */ kisa?: number }
/** Tek kuyruk: ağır / hafif ayrımı yok, kalan yolu en uzun olan önce, aynı anda en çok `en` uzun ve `kisa` kısa hat. */ export const tekKuyruk = (en: number, kisa = 4): HatKural => ({ agir: Infinity, yan: en, enAgir: 0, beklenen: Infinity, puanla: true, kisa });
/** Hattın etiketi → ışığa kalan yolu, sn. Elle yazılmadı: bir ilk ziyaretin derleme izinden ölçüldü. Tabloda olmayan ad bozmaz: 0,8 + metnin boyu / 1e6. */
export const PUAN: Record<string, number> = { deriB: 25.7, deriD: 21.2, deriC: 20.8, deriA: 19.4, donustur: 16.3, agiz: 15.9, yasUygula: 15.4, uvB: 12.2, renk: 11, uvA: 10.6, kabarti: 9.9, cikis: 9.6, giysi: 9, cevreT: 9, cevreH: 8.8, hazirla: 8.7, birlestirY: 8.7, coz: 8.7, kabaU: 8.7, kan: 8.6, kabaF: 8.6, kabaY: 8.5, basla: 8.5, alanYaz: 8.5, et: 8.5, hizlan: 8.5, ogrH: 7.7, kapakH: 7.2, ayvaUret: 7.2, giysiYuzey: 7.2, ogrR: 7.2, giysiSekme: 7.1, uvC: 7.1, yazGenis: 7, giysiCik: 7, giysiHavCiz: 7, giysiTemas: 6.9, giysiHarita: 6.8, giysiBasla: 6.8, giysiGor: 6.8, giysiCoz: 6.8, giysiHav: 6.8, giysiVekil: 6.8, giysiDeri: 6.8, giysiHavSon: 6.7, giysiDerin: 6.7, kirisik: 6.7, goz: 6.7, hucre: 6.6, cizgi: 6.6, moment: 6.6, gozenek: 6.4, 'kapak kolon': 6.4, olukM: 6.4, sozluk: 6.4, cevreR: 6.4, atomH: 6.4, gabriel: 6.4, atomR: 6.3, mip8: 6.3, mip: 6.3, serp: 6.3, ekle: 6.3, birlestir: 6.3, gozyaz: 6.3, yazInce: 6.2, 'kapak ag': 6.2, 'kapak paket': 6.1, gozHazir: 6.1, tabloKur: 6.1, albumKur: 6.1, dolayliYaz: 6, karola: 6, karoYaz: 6, 'kapak kayma': 5.9, 'goz gozParca': 5.9, 'kapak egri': 5.9, kareYaz: 5.8, koseYaz: 5.8, 'kapak gerinim': 5.8, 'goz pinarParca': 5.1, 'goz rafParca': 5, hcYuk: 4.6, agizZar: 3.9, tahmin: 3.6, hareket: 3.4, hcRenk: 3.3, yerlestir: 3.2, kiltaa: 3, fenerGoz: 3, cs: 2.9, fenerTutam: 2.7, izgara: 2.7, yukari: 2.6, 'yaş yasH': 2.6, sutun: 2.6, disDamla: 2.5, komsu: 2.5, bitir: 2.4, golgele: 2.4, kayitD: 2.4, taa: 2.4, akis: 2.4, serpSay: 2.3, fenerHarita: 2.3, fonKenar: 2.3, dTasi: 2.3, gorus: 2.2, izEkle: 2.2, tasi: 2.2, buguIsin: 2.2, dogur: 2.1, karo: 2.1, sahip: 2.1, itis: 2.1, karoSec0: 2.1, ekleSay: 2.1, dKova: 2, asagi: 2, sirala: 2, topla: 2, sec: 2, karoSec: 2, kayit: 2, yuzey: 2, kopar: 1.9, bardak: 1.9, tepe: 1.9, cevir: 1.8, karYuru: 1.8, agizHazir: 1.8, yut: 1.8, dogurSay: 1.8, hedef: 1.8, filmle: 1.8, koparSay: 1.8, agizBuyut: 1.8, karCiz: 1.8, 'yaş atomR': 1.8, basinc: 1.7, 'yaş yasR': 1.7, fon: 1.7, camSuz: 1.7, kumasEm: 1.6, dudakBoya1: 1.6, 'hava alan': 1.6, 'yaş mip8': 1.6, cagri: 1.6, islakSer: 1.6, disSay: 1.6, kumasDm: 1.5, islakYaz: 1.5, izSay: 1.5, uvSon: 1.5, 'goz siviParca': 1.5, dogumSay: 1.5, buguParca: 1.5, kumasSer: 1.4, 'yaş atomH': 1.4, agizOn: 1.3, 'hava kabuk': 1.3, buguGurultu: 1.3, ter_adim: 1.3, dogum: 1.3, 'hava topla': 1.3, karo2: 1.3, karSac: 1.2, ter_birles: 1.2, su_duz: 1.2, deri: 1.1, fonGolge: 1.1, buguBuhar: 1.1, kumas: 1.1, 'yaş mip': 1.1, karBicim: 1.1, suz: 1.1 };
/** Kendi derlemesi 0,3 sn'yi aşan hatlar (aynı izden). */
export const UZUN: ReadonlySet<string> = new Set(['agiz', 'agizBuyut', 'agizHazir', 'agizOn', 'agizZar', 'ayvaUret', 'bardak', 'birlestir', 'birlestirY', 'bitir', 'buguGurultu', 'buguIsin', 'cevreH', 'cevreT', 'cikis', 'deriA', 'deriB', 'deriC', 'deriD', 'donustur', 'dudakBoya1', 'fon', 'fonKenar', 'giysi', 'giysiSekme', 'giysiYuzey', 'golgele', 'gorus', 'goz', 'goz gozParca', 'goz pinarParca', 'goz rafParca', 'goz siviParca', 'hareket', 'hcRenk', 'hcYuk', 'kabarti', 'kapak ag', 'kapak kolon', 'kapakH', 'karCiz', 'karYuru', 'kayitD', 'kiltaa', 'kirisik', 'moment', 'ogrH', 'ogrR', 'renk', 'su_duz', 'tahmin', 'uvA', 'uvB', 'uvC', 'uvSon', 'yasUygula', 'yazGenis', 'yaş yasH']);
/** Adı kendisini ele vermeyen hatlar: etiketi hiç yok ya da başka küçük bir hattınkiyle aynı ('deri'); gölgelendiricinin adıyla bilinirler. İz bunları göremez. Sahne, tişört, kıl ve mimik alanları bunları bekler; puansızken kuyruğun sonuna düşüyorlardı. Her biri aynı adımı bekleten bir hattın puanını alır. */
const ELLE: Record<string, string> = { 'örgü': 'giysiVekil', 'kıl geri': 'kareYaz', 'kirpik gölgesi': 'kareYaz', 'gövde': 'kareYaz', 'fizik bekçi': 'kan', 'fizik harita': 'kan' };
/** Parçalanamamış bütün hat (kart ya da sürücü parçaları almadı): yarım dakikayı bulan tek derleme, en önde. Aynı adı taşıyan küçük hatlardan metninin boyuyla ayrılır. */ const butun = (etiket: string, boy: number): boolean => etiket === 'uvtek' || (etiket === 'deri' && boy > 80_000);
/** Kısa hat: `UZUN`da yok; tablo tanımıyorsa metni de çok uzun değil (yeni bir ağır hat kısaların yolunu tıkamasın). Metnin boyu tek başına ölçü değil: kılın 90 bin harflik metninden çıkan altı hat 0,1'er sn sürer. */ export const kisaMi = (etiket: string, boy: number, ad = ''): boolean => ad in ELLE || !UZUN.has(etiket) && !butun(etiket, boy) && (etiket in PUAN || boy <= 80_000);
/** Etiketi olmayan ya da tabloda bulunmayan hat metninin boyundan kestirilir. */ export const hatPuani = (etiket: string, boy: number, ad = ''): number => (butun(etiket, boy) ? 99 : PUAN[ELLE[ad] ?? etiket] ?? 0.8 + boy / 1e6);
interface Bekleyen { boy: number; ad: string; puan: number; kisa: boolean; basla(): void }
export class HatSira {
  private kural: HatKural | null = null; private bekleyen: Bekleyen[] = []; private readonly kosan = new Set<Bekleyen>(); /** biten ağır hat */ private biten = 0;
  /** Kuralı koyar; `null`: bekleyenlerin hepsi başlar, sonra gelen beklemez. */
  koy(k: HatKural | null): void { this.kural = k; this.dagit(); }
  iste<T>(boy: number, f: () => Promise<T>, /** gölgelendiricinin adı */ ad = '', /** hattın kendi etiketi: aynı metinden çıkan hatların süresi çok ayrı (gözün dördü, kılın on ikisi) */ etiket = ad): Promise<T> {
    if (!this.kural) return f();
    return new Promise<T>((tamam, olmaz) => { const q: Bekleyen = { boy, ad, puan: hatPuani(etiket, boy, ad), kisa: kisaMi(etiket, boy, ad), basla: () => { this.kosan.add(q); const b = (): void => { this.kosan.delete(q); if (this.kural && boy > this.kural.agir) this.biten++; this.dagit(); }; let p: Promise<T>; try { p = f(); } catch (e) { b(); olmaz(e); return; } p.then((v) => { b(); tamam(v); }, (e) => { b(); olmaz(e); }); } }; this.bekleyen.push(q); this.dagit(); });
  }
  private dagit(): void {
    for (;;) {
      const k = this.kural, B = this.bekleyen; if (!B.length) return; let i = 0;
      if (k) {
        let agir = 0, hafif = 0, kisa = 0; for (const q of this.kosan) if (k.kisa && q.kisa) kisa++; else if (q.boy > k.agir) agir++; else hafif++; /* o anki kurala göre sayılır: kural yarıda değişebilir */
        /** şeridin en yüksek puanlısı; eşitlikte önce gelen */ const sec = (a: boolean, puan: (b: Bekleyen) => number): number => { let s = -1; for (let j = 0; j < B.length; j++) if (!(k.kisa && B[j].kisa) && B[j].boy > k.agir === a && (s < 0 || puan(B[j]) > puan(B[s]))) s = j; return s; };
        i = -1; if (kisa < (k.kisa ?? 0)) for (let j = 0; j < B.length; j++) if (B[j].kisa && (i < 0 || B[j].puan > B[i].puan)) i = j;
        if (i < 0) i = agir < k.enAgir ? sec(true, (b) => (k.puanla ? b.puan : b.boy) + (k.once?.test(b.ad) ? 1e7 : 0)) : -1;
        if (i < 0 && hafif < (agir > 0 || this.biten < k.beklenen ? k.yan : Infinity)) i = sec(false, (b) => (k.puanla && !k.enAgir ? b.puan : 0)); /* tek kuyrukta kalan yolla. Ayrı şeritte (usul) geliş sırasıyla: puanla gidince çizicinin puansız kısa hatları sona kalıyor, süre dolunca ışık onları bekliyordu; boyla sıralamak da denendi: derinin kısa pişirme hatları sona kaldı, deri 18 → 35. sn */
        if (i < 0) return;
      }
      B.splice(i, 1)[0].basla();
    }
  }
}
/** Sahne işçisinin tek sırası. */ export const HATSIRA = new HatSira();
/**
 * OKUMA KAPISI (açılış): kart süreci gölgelendirici metinlerini tek ipliğinde okur; okurken hiçbir kare gösterilemez. Altmış metin birden verilince ekran ~1,4 sn donuyordu. Kapı metinleri paket paket verir, her paketin ardından kartın okuduğu ve bir karenin çizildiği beklenir (`bekle`).
 * Önce yüzü bekleten uzun derlemelerin metinleri (`ONCE`), sonra kısalar geliş sırasıyla, en son öteki uzunlar. Kural konmadıkça açıktır (araçlar, metni ve hattı aynı iplikte derleyen tarayıcılar, ışıktan sonrası).
 */
interface Metin { boy: number; sira: number; ver(): void }
export class OkumaKapisi {
  /** bir pakette en çok, harf; daha uzunu tek başına */ static readonly PAKET = 40_000; private static readonly ONCE = ['uvtek', 'uvB', 'uvA', 'uvC', 'deriA', 'deriB', 'deriC', 'deriD', 'goz', 'kil'];
  private bekle: (() => Promise<unknown>) | null = null; private metinler: Metin[] = []; private yurur = false; /** verilen paket, metin (ölçüm) */ paket = 0; metin = 0;
  /** Kapıyı kurar. `bekle`: verilen paket okundu, araya bir kare girdi. */ kur(bekle: () => Promise<unknown>): void { this.bekle = bekle; }
  /** Kalıcı açılır: bekleyen herkes geçer. */ ac(): void { this.bekle = null; for (const q of this.metinler.splice(0)) q.ver(); }
  /** Metin karta verilmeden hemen önce beklenir. */ okut(boy: number, ad: string): Promise<void> {
    if (!this.bekle) return Promise.resolve(); const i = ad === 'goz' && boy <= OkumaKapisi.PAKET ? -1 /* çizicinin ve derinin aynı adlı kısa hatları */ : OkumaKapisi.ONCE.indexOf(ad); return new Promise((ver) => { this.metinler.push({ boy, sira: i >= 0 ? i : boy <= OkumaKapisi.PAKET ? 10 : 20, ver }); if (!this.yurur) { this.yurur = true; void this.yuru(); } });
  }
  private async yuru(): Promise<void> {
    await Promise.resolve(); /* aynı anda istenenler birlikte sıralansın */ while (this.bekle && this.metinler.length) {
      const M = this.metinler.sort((a, b) => a.sira - b.sira) /* kararlı: eşitlerde geliş sırası */, P = [M.shift()!]; for (let top = P[0].boy, i = 0; P[0].sira === 10 && i < M.length;) if (M[i].sira === 10 && top + M[i].boy <= OkumaKapisi.PAKET) { top += M[i].boy; P.push(...M.splice(i, 1)); } else i++;
      this.paket++; this.metin += P.length; for (const q of P) q.ver(); try { await this.bekle(); } catch { this.ac(); /* kart gitti: hatayı asıl isteyen söyler */ }
    } this.yurur = false;
  }
}
/** Sahne işçisinin tek kapısı. */ export const OKUMA = new OkumaKapisi();
