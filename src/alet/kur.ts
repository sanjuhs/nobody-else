/**
 * ALET YÖNETİCİSİ: parçaları bulur, kurar, gerekince açar, etkisi bitince kapatır; ortak kart kaynaklarını, sıcaklığı, stüdyonun loşluğunu yürütür. Yalnız `?alet=1`de kurulur.
 * Parça: `./<ad>/parca.ts` `export default`. Olmayan parça, kol, yama, metin yok sayılır; patlayan parça tek başına kapanır.
 *   kapalı → `ac()` (gerek doğunca) → her kare `adim` → gerek bitip `etkin` de düşünce: kukla geri, kart işini bitirince `birak()`.
 *   `adim`, gerek sürerken `etkin` olmasa da çağrılır: parça etkin olacağını orada görür. `golge` ve `ekler` yalnız `etkin` iken.
 * Parça nesnesine ayrıca `golgeEk(p, i, karo)` koyarsa ışık atlasına çizer (`Cizici.golgeEk`). `Ortam`da ek tek alan: `kis` (0–3, bellek dar; `ac`ta okunur).
 */
import type { Bag, Gpu } from '../ortak/gpu.ts';
import type { Kaynaklar } from '../cizici/boru.ts';
import { SAAT } from '../cizici/boru.ts';
import type { Cizici, Ek } from '../cizici/cizici.ts';
import { isikRengi } from '../cizici/renk.ts';
import type { Isik } from '../cizici/studyo.ts';
import type { Fizik } from '../fizik/kur.ts';
import type { GiysiEk, Secenek } from '../giysi/ek.ts';
import type { Kafa } from '../sozlesme/kafa.ts';
import type { Kisi } from '../sozlesme/kisi.ts';
import { SesHaber } from '../ses/haber.ts';
import { type AletAd, type AletGelen, type AletGoren, type AletHal, type AletKare, type AletKolu, type AletMetin, type AracGirdi, cocukPay, type Isi, type IsiHal, type KilYama, type Ortam, type Parca, type ParcaAd, type ParcaKur, type PaylasAd } from './tur.ts';
import { kapsamli } from './yama.ts';

const PARCALAR = import.meta.glob<{ default: ParcaKur }>('./*/parca.ts', { eager: true }), ISI = import.meta.glob<{ isiKur(): Isi }>('./isi/isi.ts', { eager: true }), KOL = import.meta.glob<{ aletKoluKur(boyPx?: () => number, yalnizBasinca?: boolean): AletKolu }>('./kol.ts', { eager: true });
const YAMALAR = import.meta.glob<{ KIL?: (m: AletMetin) => KilYama | null; yel?: (m: AletMetin) => Secenek['yel'] | null }>('./yama/*.ts', { eager: true }), WGSL = import.meta.glob<string>(['./fener/fener.wgsl', './hava/hava.wgsl'], { eager: true, query: '?raw', import: 'default' });
/** Parçalar arası ortak metin; dosyası yoksa alanı boş, o özellik kapalı. */ export const METIN: AletMetin = { fener: WGSL['./fener/fener.wgsl'], hava: WGSL['./hava/hava.wgsl'] };
const dene = <T>(ne: string, is: () => T): T | null => { try { return is(); } catch (h) { console.warn(`alet kapalı: ${ne}`, h); return null; } };
export const kilYamalari = (): KilYama[] => Object.entries(YAMALAR).flatMap(([yol, m]) => (m.KIL && dene(yol, () => m.KIL!(METIN))) ?? []);

/** Kare sırası. Fener öne alındı: ışığının kaydını ötekiler aynı karede okur; tüy sonda. */ const SIRA: ParcaAd[] = ['isi', 'fener', 'hava', 'ter', 'kar', 'su', 'bugu', 'tuy'];
/** Hazırlanma sırası: önce kaydırıcının işi, sonra tepsi; beklerken istenen alet öne geçer. */ const KUR_SIRA: ParcaAd[] = ['isi', 'fener', 'su', 'hava', 'bugu', 'ter', 'kar', 'tuy'];
/** Hafif kipte olmayanlar: su ve ter 1024'lük ışık haritası ister, orada harita 512'dir (büyütmek dokunmayana da dört kat ışık işi yükler). Kalanlar haritayı oranla okur. */ const HAFIF_YOK: ParcaAd[] = ['su', 'ter'];
/** Aletin asıl parçası. */ const ANA: Record<AletAd, ParcaAd> = { fener: 'fener', su: 'su', fon: 'hava', tuy: 'tuy' };
/** Sayılmış yer (2560×1440), MB: [olağan, kısma 1, 2, 3]; ter ve karda ortak listeler (`ORTAK`) dahil. Kısma: 1 su dokuları %62 boy, 2 ve sonrası %60. Yetmeyeni çizim açar (`dar`). */ const YER: Record<ParcaAd, readonly number[]> = { isi: [1], fener: [9], hava: [14], ter: [14], kar: [6], su: [117, 99, 97], bugu: [5], tuy: [2] }, /** su yalnız teri yürütürken */ DERI_MB = 25, /** sınır 1250; −15 °C'de art arda değiştirince 1240 ile 1252'ye çıkıyordu */ EN_COK_MB = 1230;
const kis = (x: number, a = 0, b = 1): number => Math.max(a, Math.min(b, x)), kar = (a: number, b: number, t: number): number => a + (b - a) * t, yum = (t: number): number => t * t * (3 - 2 * t);
/** Yazanı birden çok olan listeler: yazanlardan biri açıkken burada durur, parça kendisi ayırmaz (`q.k.kumasEk`e yazar). [boy, bayt; yazanlar] */ const ORTAK: Partial<Record<PaylasAd, [number, ParcaAd[]]>> = { kumasEk: [16 * 4096, ['su', 'ter', 'kar']], damlaEk: [16 * 4096, ['ter', 'kar']], suEk: [4 * 1024 ** 2, ['ter', 'kar']] };
const SIFIR: IsiHal = { C: 21, sure: 0, konfor: 0, al: 0, nem: 0, ter: 0, soluk: 0, sol: 0, burun: 0, tuy: 0, bugu: 0, titre: 0, kar: 0, gozyasi: 0, ilik: 0 };
const isiVar = (h: IsiHal): boolean => h.C !== 21 || Object.entries(h).some(([a, v]) => a !== 'C' && a !== 'sure' && v !== 0);

/** Kuklalar: 1×1 sıfır; okuyan hat hep bağlı kalır, alet açılınca yerine gerçeği geçer. Listeler (sayaç + kayıt) 64 bayt: WGSL'de boyu verilmemiş dizi olmalı. Bir kare içinde yazılmazlar. */
export function kuklaKur(g: Gpu): Record<PaylasAd | 'fenerO' | 'havaO', Bag> {
  const T = GPUTextureUsage, t = (f: GPUTextureFormat, boy: [number, number] | [number, number, number] = [1, 1], usage = T.TEXTURE_BINDING | T.COPY_DST) => g.doku(boy, f, { usage, label: 'kukla' }), liste = (): GPUBuffer => g.tampon(64), l = 'linear' as const;
  return { fenerU: g.duzgun(112), fenerG: t('depth16unorm', [1, 1], T.TEXTURE_BINDING | T.RENDER_ATTACHMENT), havaU: g.duzgun(96), havaH: t('rgba16float', [1, 1, 1]), isiH: t('rgba8unorm'), terH: t('r32uint', [1, 1], T.TEXTURE_BINDING | T.STORAGE_BINDING | T.COPY_DST), suEk: liste(), damlaEk: liste(), damlaNo: liste(), kumasEk: liste(), islakV: t('r8unorm', [1, 1, 1]),
    fenerO: g.d.createSampler({ compare: 'less-equal', magFilter: l, minFilter: l }), havaO: g.d.createSampler({ magFilter: l, minFilter: l }) };
}
/** Tişörtün rüzgârı ve feneri: `giysiTak` seçeneklerine eklenir. */
export function giysiSecenek(kukla: Kaynaklar): Partial<Secenek> { const y = Object.entries(YAMALAR).map(([yol, m]) => m.yel && dene(yol, () => m.yel!(METIN))).find(Boolean); return { ...(y ? { yel: { ...y, kaynak: { ...kukla, ...y.kaynak } } } : {}), ...{ alet: METIN } }; }

/** Pikselin baytı, biçimin adından. */ const bayt = (f: string): number => ((/^(rgb|bgr)a/.test(f) ? 4 : /^rg/.test(f) ? 2 : 1) * Number(/\d+/.exec(f)?.[0] ?? 32)) / 8;
/** Kartta ayrılan yer: tarayıcı söylemez, ayırma ve silme sayılır (açılışın başından, yalnız alet kipinde). Çöp toplayıcının bıraktığı kaynak sayılı kalır: üstten kestirim. */
export function bellekSay(d: GPUDevice): () => number {
  let n = 0; const say = <T extends { destroy(): void }>(x: T, b: number): T => { n += b; let var_ = true; const sil = x.destroy.bind(x); x.destroy = () => { if (var_) { var_ = false; n -= b; } sil(); }; return x; }, T = d.createBuffer.bind(d), D = d.createTexture.bind(d);
  d.createBuffer = (q) => say(T(q), q.size);
  d.createTexture = (q) => { const t = D(q); return say(t, t.width * t.height * t.depthOrArrayLayers * bayt(t.format) * (q.sampleCount ?? 1) * ((q.mipLevelCount ?? 1) > 1 ? 4 / 3 : 1)); };
  return () => n / 1e6;
}

/** Derleme sırası: aletlerin hatları yüz canlıyken derlenir. Aynı anda en çok `en()` hat, aralarda kısa soluk: metnin okunması kart sürecinin çizimle ortak ipliğinde. Yer, o metnin hattı bitince boşalır; sıradaki, istenen aletin (`istenen`) hattıdır, yoksa `KUR_SIRA`da önde olanın. */
function derlemeSirasi(g: Gpu, en: () => number, istenen: () => ParcaAd | null): (ad: ParcaAd, m: Gpu['modul']) => Gpu['modul'] {
  let n = 0; const sira: { ad: ParcaAd; al(): void }[] = [], ilki = (): { al(): void } => { const o = istenen(), puan = (q: { ad: ParcaAd }): number => (q.ad === o ? -1 : KUR_SIRA.indexOf(q.ad)); let k = 0; for (let i = 1; i < sira.length; i++) if (puan(sira[i]) < puan(sira[k])) k = i; return sira.splice(k, 1)[0]; }, cikis = new WeakMap<GPUShaderModule, () => void>(), birak = (): void => { n--; setTimeout(() => { while (n < en() && sira.length) ilki().al(); }, 4); }, gir = (ad: ParcaAd): Promise<void> => new Promise((r) => { const al = (): void => { n++; r(); }; if (n < en()) al(); else sira.push({ ad, al }); });
  const d = g.d as unknown as Record<string, (q: { compute?: { module: GPUShaderModule }; vertex?: { module: GPUShaderModule } }) => Promise<unknown>>; for (const ad of ['createComputePipelineAsync', 'createRenderPipelineAsync']) { const f = d[ad].bind(g.d); d[ad] = (q) => { const p = f(q), m = (q.compute ?? q.vertex)?.module, b = m && cikis.get(m); if (b) p.then(b, b); return p; }; }
  return (parca, modul) => async (kod, ad) => { await gir(parca); let acik = true; const b = (): void => { if (acik) { acik = false; birak(); } }; try { const m = await modul(kod, ad); cikis.set(m, b); setTimeout(b, 4000); return m; } catch (h) { b(); throw h; } };
}

interface Yuva { ad: ParcaAd; p: Parca; hal: 'kapali' | 'aciliyor' | 'acik' | 'birakiliyor' | 'bozuk'; pay: Set<PaylasAd>; o: Ortam & { kis: number }; soz: Promise<void>; /** kaçıncı açılış: büyük olan sonra açıldı */ no: number; /** çizerken patladı: sonraki karenin başında kapanır */ hata?: unknown; /** yerini verip baştan açılacak */ yeniden?: boolean; /** çiziciye verilen ekler */ ekler: { ek: Ek; sira: 'opak' | 'ust' | 'son' }[] }
type GolgeEk = (p: GPURenderPassEncoder, i: number, karo: unknown) => void;
/** Parçaların isteğe bağlı kancaları: gelince çağrılır. */
type ZKanca = { aletHatKur?(m: AletMetin): Promise<void>; alet?: { fener: boolean; ter: boolean; oynar?: boolean }; golgeEk?: GolgeEk | null }; type FKanca = { isiTak?(b: Bag | null): void; isi?: IsiHal | null }; type GKanca = { islatKart?(b: Bag | null): void; cocuk?(pay: number): void };
export interface AletOrtam { g: Gpu; z: Cizici; giysi: GiysiEk; kafa: Kafa; kisi: Kisi; TEMEL: string; aralik: Ortam['aralik']; kukla: Record<string, Bag>; mb: () => number; /** çizimin aletlere açtığı yer, MB (`dar`ın uygulananı) */ acilan(): number; /** çizicinin ek listesi: 'opak' ve 'ust' ekler buraya girip çıkar */ gecis: Ek[]; haber(m: AletGelen): void; /** beklerken istenen alet hazır: ele al */ ele(ad: AletAd): void; /** hafif kip: `HAFIF_YOK` parçaları kurulmaz */ hafif?: boolean; /** tuvalin boyu, CSS pikseli */ boyPx(): number; /** `?kayit=1` */ kayit?: boolean; /** Yüz daha karanlıkta ve makine güçlü: küçük hatlar on ikişer istenir. Dörder istenince her adımda gidiş dönüş bekleniyor, açılışın sonunda derleme havuzu boş duruyordu (~3,4 sn). Işık yanınca olağan sayıya döner. */ karanlik?(): boolean; /** Yüzün tam hatları yerinde: su onu bekler, hafif deride su filmi yok (ıslanan yer matlaşırdı). */ tamYuz?: Promise<unknown> }
export type KareGirdi = Omit<AletKare, 'e' | 'kol' | 'isi' | 'cocuk' | 'los' | 'k' | 'giysi'>;

export class Aletler {
  readonly kol: AletKolu | null; private readonly isi: Isi | null = Object.values(ISI)[0]?.isiKur() ?? null; private readonly yuvalar: Yuva[] = []; private f: Fizik | null = null;
  /** Elde olan (kol kapanıp çıkana dek `hal` sürer). */ secili: AletAd | null = null; /** Kaydırıcı, °C. */ hedefC = 21; /** Bu karenin aleti. */ hal: AletHal | null = null; isiHal: IsiHal = { ...SIFIR }; /** Parçaların önceki karede söyledikleri. */ arac: AracGirdi | null = null; /** Bellek kısması. */ kis = 0; /** Kısma da yetmiyor: çizimin kendisinden açılacak yer, MB; aletler kapanınca 0. */ dar = 0;
  /** 0 tam stüdyo, 1 loş. */ get los(): number { return yum(this.losX); } private losX = 0; private cocuk = -1; private calisiyor = false; private renk = { C: 21, sicak: [1, 1, 1], kenar: [1, 1, 1], soguk: [1, 1, 1] };
  constructor(private readonly o: AletOrtam) { this.kol = Object.values(KOL)[0]?.aletKoluKur(o.boyPx, o.kayit) ?? null; const { z, giysi, kukla } = o; for (const [ad, b] of Object.entries(kukla)) { z.k[ad] ??= b; giysi.ic[ad] ??= b; } if (o.hafif) for (const q of HAFIF_YOK) this.bekleyen.delete(q); const ad = this.umut; o.haber({ t: 'aletVar', ad, bekler: ad }); }
  /** Kart belleği yetmezse WebGPU susar, geçersiz kaynak verir: son açılan parça sonraki karede kapanır (düğmesi solar), öteki açıklar yerini verip baştan açılır; yüz sürer. `false`: açık parça yok, hata aletlerin değil. Doğrulama hataları buraya girmez. */
  bellekYetmedi(h: GPUError): boolean { const L = h instanceof GPUOutOfMemoryError ? this.yuvalar.filter((y) => y.hal === 'acik' || y.hal === 'aciliyor') : []; if (L.length) { const son = L.reduce((a, b) => (b.no > a.no ? b : a)); son.hata ??= h; for (const y of L) if (y !== son) y.yeniden = true; } return L.length > 0; } private sayac = 0;
  /** Konsola kapanış başına tek uyarı: aynı anda kapananlar (bellek, ortak deri hattı) bir satırda. */ private kapanan: string[] = [];
  private uyar(ad: string, h: unknown): void { if (this.kapanan.push(ad) === 1) setTimeout(() => { console.warn(`alet kapandı: ${this.kapanan.splice(0).join(', ')}`, h); }, 0); }

  /** Hatları daha derlenen parçalar. */ private readonly bekleyen = new Set<ParcaAd>(SIRA.filter((ad) => PARCALAR[`./${ad}/parca.ts`])); /** Beklerken basılan alet. */ private istek: AletAd | null = null;
  /** Kurulanlar ve kurulacaklar. */ private get umut(): AletAd[] { return this.kol ? (Object.keys(ANA) as AletAd[]).filter((a) => this.bekleyen.has(ANA[a]) || this.yuva(ANA[a])) : []; }
  /** Ziyaretçi bir alete ya da sıcaklığa dokundu: derleme beklemez. */ dokun!: () => void; readonly dokunuldu = new Promise<void>((r) => { this.dokun = r; });
  /** Hatlar derleniyor, elde alet yok: karelerin süresi çözünürlüğü belirlemez. */ get derler(): boolean { return this.derliyor && !this.secili; } private derliyor = false;
  /** Parçaların hatları: arkada, tek tek; biten hemen kullanılır. İlk dakika yüzündür: `bos` (sayfanın pişen işi bitti) ya da ilk dokunuş beklenir. Kurulamayan parça yalnız kendisi kapanır. `an`: ölçü (`alet su`). */
  async kur(an: (ad: string) => void = () => {}, bos: Promise<unknown> = Promise.resolve()): Promise<void> {
    await Promise.race([bos, this.dokunuldu]); this.derliyor = true;
    const z = this.o.z as unknown as ZKanca, soluk = (): Promise<void> => new Promise((r) => setTimeout(r, 20)), az = kis(Math.floor((navigator.hardwareConcurrency || 4) / 4), 3, 5), sira = derlemeSirasi(this.o.g, () => (this.o.karanlik?.() ? 12 : az), () => (this.istek ? ANA[this.istek] : null)), isler: Promise<void>[] = []; await soluk();
    // Fener ve terin deri hattı en uzun iş: ötekilerle yan yana başlar, sırayı bekletmez.
    const hat = z.aletHatKur ? Promise.resolve(z.aletHatKur(METIN)).then(() => (an('alet deri hattı'), true), (h) => (this.uyar('fener ve ter (deri hattı)', h), false)) : Promise.resolve(true);
    for (const ad of KUR_SIRA.filter((q) => this.bekleyen.has(q))) { await soluk(); isler.push(Promise.all([this.parcaKur(ad, sira), ad === 'fener' || ad === 'ter' ? hat : ad === 'su' ? Promise.resolve(this.o.tamYuz).then(() => true) : true]).then(([y, t]) => { this.tak(ad, t ? y : null); an(`alet ${ad}`); })); }
    await Promise.all(isler); this.derliyor = false; this.hazir = true;
  }
  private async parcaKur(ad: ParcaAd, sira: ReturnType<typeof derlemeSirasi>): Promise<Yuva | null> {
    const y = { ad, no: 0, hal: 'kapali', pay: new Set(), soz: Promise.resolve(), ekler: [] } as unknown as Yuva, { kafa, kisi, TEMEL, aralik } = this.o, g = Object.create(this.o.g, { modul: { value: sira(ad, kapsamli(this.o.g)) } }) as Gpu;
    y.o = { g, kafa, kisi, k: this.o.z.k, TEMEL, metin: METIN, aralik, kis: 0, paylas: (a, b) => this.paylas(y, a, b), parca: (a) => this.yuvalar.find((q) => q.ad === a)?.p };
    // Suyun ~50 hattı ilk ele alınışta derleniyordu (seçince saniyeler): burada biter, `ac()` aynı sözü bekler.
    try { y.p = await PARCALAR[`./${ad}/parca.ts`].default(y.o); const su = (y.p as unknown as { su?: { derlendi?: Promise<void> | null; derle?(): Promise<void> } }).su; if (su?.derle) await (su.derlendi ??= su.derle()); return y; } catch (h) { this.uyar(ad, h); return null; }
  }
  /** Parça hazır (ya da olmadı): yerine, `SIRA`daki sırasına girer; beklerken istenmişse ele gelir. */
  private tak(ad: ParcaAd, y: Yuva | null): void {
    this.bekleyen.delete(ad); if (y) { this.yuvalar.push(y); this.yuvalar.sort((a, b) => SIRA.indexOf(a.ad) - SIRA.indexOf(b.ad)); }
    for (const a of Object.keys(ANA) as AletAd[]) if (ANA[a] === ad && this.kol) { this.o.haber({ t: y ? 'aletKuruldu' : 'aletOlmadi', ad: a }); if (this.istek === a) { this.istek = null; if (y) this.o.ele(a); } } this.yonet();
  }
  /** Parçaların kurulumu bitti. */ hazir = false; isiSec(C: number): void { this.hedefC = kis(C, -15, 45); if (C !== 21) this.dokun(); this.yonet(); }
  private yuva(ad: ParcaAd): Yuva | undefined { return this.yuvalar.find((y) => y.ad === ad && y.hal !== 'bozuk'); }
  /** Seçilebilen aletler. */ get var_(): AletAd[] { return this.kol ? (Object.keys(ANA) as AletAd[]).filter((a) => this.yuva(ANA[a])) : []; }
  /** Hatları derlenmemiş alet sıraya yazılır, eldeki yerine konur. */
  sec(ad: AletAd | null, hemen = false): boolean { this.istek = null; if (ad) this.dokun(); if (ad && this.umut.includes(ad) && this.bekleyen.has(ANA[ad])) { this.istek = ad; if (!this.secili) return false; ad = null; } if (ad && !this.var_.includes(ad)) { this.o.haber({ t: 'aletOlmadi', ad }); return false; } this.secili = ad; this.kol?.sec(ad, hemen); this.yonet(); const y = ad && this.yuva(ANA[ad]); if (ad && y && y.hal === 'acik') { this.butce(y); this.o.haber({ t: 'aletHazir', ad }); } return true; }
  fizikTak(f: Fizik): void { this.f = f; const y = this.yuvalar.find((q) => q.pay.has('isiH')); if (y) (f as unknown as FKanca).isiTak?.(this.o.z.k.isiH); }

  // --- yaşam
  private paylas(y: Yuva, ad: PaylasAd, b: Bag | null): void { if (b) y.pay.add(ad); else y.pay.delete(ad); this.koy(ad, b ?? this.ortak.get(ad) ?? null); }
  private readonly ortak = new Map<PaylasAd, GPUBuffer>();
  private ortakla(): void {
    for (const [a, [boy, yazan]] of Object.entries(ORTAK)) { const ad = a as PaylasAd, var_ = this.ortak.get(ad), g = this.yuvalar.some((y) => yazan.includes(y.ad) && (y.hal === 'acik' || y.hal === 'aciliyor')); if (g && !var_) { const b = this.o.g.tampon(boy); this.ortak.set(ad, b); this.koy(ad, b); } else if (!g && var_) { this.ortak.delete(ad); this.koy(ad, null); void this.o.g.d.queue.onSubmittedWorkDone().then(() => var_.destroy()); } }
  }
  private koy(ad: PaylasAd, b: Bag | null): void {
    const v = b ?? this.o.kukla[ad], { z, giysi } = this.o; z.k[ad] = v; giysi.ic[ad] = v;
    if (ad === 'kumasEk') (giysi as unknown as GKanca).islatKart?.(b); if (ad === 'isiH') (this.f as unknown as FKanca | null)?.isiTak?.(b);
  }
  private gerek(ad: ParcaAd): boolean {
    const h = this.isiHal, s = this.secili; switch (ad) { case 'isi': return this.hedefC !== 21 || isiVar(h); case 'ter': return h.ter > 0 || h.nem > 0; case 'kar': return h.kar > 0; case 'bugu': return h.bugu > 0; case 'su': return s === 'su' || (h.ter > 0 && !!this.yuva('ter')) || (h.kar > 0 && !!this.yuva('kar')); /* ter ve karın damlasını su yürütür */ default: return !!s && ANA[s] === ad; }
  }
  private boz(y: Yuva, h: unknown): void {
    this.uyar(y.ad, h); y.hal = 'bozuk'; for (const a of [...y.pay]) this.paylas(y, a, null); this.ekle(y, []); void this.o.g.d.queue.onSubmittedWorkDone().then(() => { try { y.p.birak(); } catch { /* yarım açılmıştı */ } });
    for (const a of Object.keys(ANA) as AletAd[]) if (ANA[a] === y.ad) { this.o.haber({ t: 'aletOlmadi', ad: a }); if (this.secili === a) { this.secili = null; this.kol?.sec(null, true); } }
  }
  /** Açılacakları açar, işi bitenleri kapatır. Karenin başında; seçimde ve kaydırıcıda da hemen. */
  private yonet(): void {
    for (const y of this.yuvalar) {
      if (y.hata) { const h = y.hata; y.hata = undefined; this.boz(y, h); }
      const g = y.hal === 'kapali' || y.hal === 'acik' ? this.gerek(y.ad) : false;
      if (y.hal === 'kapali' && g) { y.hal = 'aciliyor'; y.no = ++this.sayac; y.soz = this.ac(y).catch((h) => this.boz(y, h)); }
      else if (y.hal === 'acik' && (y.yeniden || (!g && !y.p.etkin))) { y.yeniden = false; y.hal = 'birakiliyor'; for (const a of [...y.pay]) this.paylas(y, a, null); this.ekle(y, []); y.soz = this.o.g.d.queue.onSubmittedWorkDone().then(() => { y.p.birak(); y.hal = 'kapali'; if (this.dar) this.dar = Math.max(0, Math.min(this.dar, Math.ceil(this.o.mb() + this.o.acilan() - EN_COK_MB))); }).catch((h) => this.boz(y, h)); }
    }
    this.ortakla(); if (this.dar && this.yuvalar.every((y) => y.hal === 'kapali' || y.hal === 'bozuk')) this.dar = 0;
  }
  private async ac(y: Yuva): Promise<void> {
    // Bırakılan yer dönmeden yenisi açılmaz.
    await Promise.all(this.yuvalar.filter((q) => q.hal === 'birakiliyor').map((q) => q.soz)); this.butce(y); await y.p.ac(); if (y.hal !== 'aciliyor') return; y.hal = 'acik'; const a = (Object.keys(ANA) as AletAd[]).find((q) => ANA[q] === y.ad); if (a && a === this.secili) this.o.haber({ t: 'aletHazir', ad: a });
  }
  /** Ölçülen taban + aynı anda açılanlar + istenen sınırı aşarsa kısma. `su` deri kipinden tam kipe geçerken yeniden sorulur. */
  private butce(y: Yuva): void {
    const iste = (ad: ParcaAd, k: number): number => (ad === 'su' && this.secili !== 'su' ? DERI_MB : YER[ad][Math.min(k, YER[ad].length - 1)]), taban = this.o.mb() - y.p.mb() + this.yuvalar.reduce((t, q) => t + (q !== y && q.hal === 'aciliyor' ? iste(q.ad, 0) : 0), 0);
    let k = 0; while (k < 3 && taban + iste(y.ad, k) > EN_COK_MB) k++; this.kis = y.o.kis = k; this.dar = Math.max(0, Math.ceil(taban + this.o.acilan() + iste(y.ad, k) - EN_COK_MB));
  }
  /** Süren açma ve kapamalar (araç kolu bekler). */ async bekle(): Promise<void> { for (let i = 0; i < 6; i++) { const L = this.yuvalar.filter((y) => y.hal === 'aciliyor' || y.hal === 'birakiliyor'); if (!L.length) return; await Promise.all(L.map((y) => y.soz)); } }
  private korun(y: Yuva, is: () => void): void { try { is(); } catch (h) { this.boz(y, h); } }
  private readonly sarili = new WeakSet<Ek>();
  /** Çizicinin listesine girer, çıkar. Aletler hep sonda: kıldan sonra. Ekin hatası yüzü durdurmaz. */
  private ekle(y: Yuva, yeni: Yuva['ekler']): void {
    if (yeni.length === y.ekler.length && yeni.every((q, i) => q.ek === y.ekler[i].ek)) return; const G = this.o.gecis; for (const { ek, sira } of y.ekler) if (sira !== 'son') { const i = G.indexOf(ek); if (i >= 0) G.splice(i, 1); }
    for (const { ek } of yeni) if (!this.sarili.has(ek)) { this.sarili.add(ek); const { ciz, kare } = ek; ek.ciz = (...q) => { try { ciz.apply(ek, q); } catch (h) { y.hata ??= h; } }; if (kare) ek.kare = (b) => { try { kare.call(ek, b); } catch (h) { y.hata ??= h; } }; }
    y.ekler = yeni.slice(); for (const { ek, sira } of this.yuvalar.flatMap((q) => q.ekler)) if (sira !== 'son') { const i = G.indexOf(ek); if (i >= 0) G.splice(i, 1); G.push(Object.assign(ek, { sirasi: sira })); } // hepsi yeniden sona: sıra `SIRA`dan
  }

  // --- kare
  /** Adım 1: kol, sıcaklık, loşluk. `g`: önceki karenin başı, bu karenin kamerası. */
  once(dt: number, g: AletGoren): void {
    this.hal = this.kol?.adim(dt, g) ?? null; const a = this.arac, h = this.hal; if (!this.duyar && !this.secili && this.hedefC === 21) { /* dokunulmadı: hep 21 °C, bütün sinyaller 0 */ } else if (this.isi) this.isiHal = this.isi.adim(dt, this.hedefC, g.yas, { su: kis(a?.akis ?? a?.islak ?? 0), fon: kis(a?.fon?.siddet ?? 0) });
    else { const C = this.isiHal.C, y = this.hedefC + (C - this.hedefC) * Math.exp(-dt / 1.5); this.isiHal = { ...SIFIR, C: Math.abs(y - this.hedefC) < 0.02 ? this.hedefC : y }; }
    if (this.f) (this.f as unknown as FKanca).isi = this.yuva('isi')?.hal === 'acik' ? this.isiHal : null; // fizik bu karede, parçalardan önce okur
    this.losX = kis(this.losX + (this.secili === 'fener' ? dt : -dt) / 0.8); const p = cocukPay(g.yas); if (p !== this.cocuk) { this.cocuk = p; (this.o.giysi as unknown as GKanca).cocuk?.(p); }
    this.islat(dt); this.sesler(dt, g); { const n = h?.ad === 'fener' ? [...h.agiz, ...h.yon, h.guc] : [], o = this.onceFener; this.oynar = n.length !== o.length || n.some((v, i) => Math.abs(v - o[i]) > 2e-4); this.onceFener = n; }
    const c = !!h && h.elde > 0 && h.guc > 0.02; if (c !== this.calisiyor) { this.calisiyor = c; this.o.haber({ t: 'aletCalisiyor', acik: c }); }
  }
  /** Gözün gördüğü akı; tek kaynağı burası. */ private get F(): number { const x = this.arac?.isik?.lux; return 6e4 * kar(1, 0.12, this.los) + (x ? (3283 * (x[0] + x[1])) / 2 : 0); }
  /** İlk alet ya da sıcaklık geldi: ondan önce huy aletsiz sayfanınkidir, sayısı sayısına (girdi verilince göz bebeği ve çocuğun kasları azıcık kayıyordu). */ private duyar = false;
  /** Huya (adım 2): önceki karenin duyusu, sıcaklık, akı. Atış ve çarpma bir kez verilir (çizilmeyen adım tekrarlamasın). */
  huya(): { arac?: AracGirdi | null; isi?: IsiHal; F?: number } { if (!(this.duyar ||= !!this.secili || this.hedefC !== 21 || isiVar(this.isiHal))) return {}; const { arac, F } = this; if (arac) this.arac = { ...arac, atis: undefined, carpti: undefined }; return { arac, isi: this.isiHal, F }; }
  /** Stüdyo: [ana, dolgu, kenar] lambası; loş, soğuk ve sıcak pay. 21 °C'de ve feneri yokken aynı dizi geri döner. */
  isikla(L: Isik[]): Isik[] {
    const { C } = this.isiHal, l = this.los; if (C === 21 && !l) return L; const s = kis((21 - C) / 36), h = kis((C - 21) / 24), r = this.renk;
    if (C !== r.C) { const oran = (a: number, b: number): number[] => { const q = isikRengi(a); return isikRengi(b).map((v, i) => v / q[i]); }; this.renk = { C, sicak: h ? oran(5600, 5600 - 350 * h) : [1, 1, 1], kenar: h ? oran(5450, 5450 - 275 * h) : [1, 1, 1], soguk: s ? oran(5600, 5600 + 1400 * s) : [1, 1, 1] }; }
    const { sicak, kenar, soguk } = this.renk, pay = [kar(1, 0.12, l), kar(1, 0.12, l) * (1 + 0.15 * s), kar(1, 0.15, l) * (1 + 0.25 * s) * (1 + 0.2 * h)], renk = [sicak, soguk, kenar]; return L.map((q, i) => ({ ...q, L: q.L.map((v, j) => v * pay[i] * renk[i][j]) as Isik['L'] }));
  }
  get fon(): number { return kar(1, 0.25, this.los) * (1 + 0.15 * kis((21 - this.isiHal.C) / 36)); }
  /** Eldeki aletin ve açık parçaların en ağır anı, ms: kademe buna göre önceden iner. */ get tepe(): number { return this.yuvalar.reduce((t, y) => t + (y.hal !== 'bozuk' && (y.p.etkin || this.gerek(y.ad)) ? y.p.tepeMs : 0), 0); }
  /** Alet çalışıyor, su uçuyor. */ get atista(): boolean { return this.calisiyor || (this.arac?.akis ?? 0) > 0.02; }
  /** Fön çalışırken kumaş durulma saymasın. */ get esiyor(): boolean { return !!this.yuva('hava')?.p.etkin; }
  /** Sesler (`aletSes`): fön, düğme, atılan ve dökülen su, kopan damla, sıcaklık (src/ses/haber.ts). */ private readonly sesHaber = new SesHaber((m) => this.o.haber(m));
  private sesler(dt: number, g: AletGoren): void { this.sesHaber.adim(dt, this.hal, this.arac, this.isiHal, (this.yuva('su')?.p as { su?: { son?: { damlayan: number } | null } } | undefined)?.su?.son?.damlayan ?? 0, g.bas, g.sag); }
  /** Gözün ıslaklığı, 0–1, dört basamak (kirpikler her değişimde yeniden kurulur: sn'de en çok iki). Göze gelen su 6 sn'de çekilir; soğukta yaşarır. */ gozIslak = 0; private suGoz = 0; private islakT = 9;
  private islat(dt: number): void { const g = this.arac?.carpti?.goz; this.suGoz = Math.max(this.suGoz * Math.exp(-dt / 6), g ? kis(1.5 * Math.max(...g)) : 0); this.islakT += dt; const v = Math.max(this.suGoz, 0.7 * this.isiHal.gozyasi), y = Math.round(3 * v) / 3; if (this.islakT > 0.5 && Math.abs(v - this.gozIslak) > 0.2) { this.gozIslak = y; this.islakT = 0; } }
  /** Fener bu karede kıpırdadı ya da yanıyor, sönüyor: çizici geçmişi kısa tutar. */ private oynar = false; private onceFener: number[] = [];
  /** Adım 5: parçalar, tek kodlayıcıda. */
  ciz(q: KareGirdi): void {
    this.yonet(); const { g, z, giysi } = this.o, A = this.yuvalar.filter((y) => y.hal === 'acik'); this.kancala(); if (!A.length) return;
    const e = g.d.createCommandEncoder(), kare: AletKare = { ...q, e, kol: this.hal && this.hal.elde > 0 ? this.hal : null, isi: this.isiHal, cocuk: this.cocuk, los: this.los, k: z.k, giysi };
    for (const y of A) { const s = SAAT.ara(e, `alet ${y.ad}`); this.korun(y, () => y.p.adim(kare)); s(); if (y.hal === 'acik') this.ekle(y, y.p.etkin ? y.p.ekler : []); } g.d.queue.submit([e.finish()]);
    this.kancala();
  }
  /** Açık ve etkin parçalar. */ private get canli(): Yuva[] { return this.yuvalar.filter((y) => y.hal === 'acik' && y.p.etkin); }
  private kancala(): void { const L = this.canli, z = this.o.z as unknown as ZKanca, v = (a: ParcaAd): boolean => L.some((y) => y.ad === a), G = L.flatMap((y) => (y.p as { golgeEk?: GolgeEk }).golgeEk?.bind(y.p) ?? []); z.alet = { fener: v('fener'), ter: v('ter'), oynar: this.oynar }; z.golgeEk = G.length ? (...q) => G.forEach((f) => f(...q)) : null; }
  /** `kopru.ts`: köşeler yazıldı, `isikla` başlamadı. */ readonly golge = (e: GPUCommandEncoder, k: Kaynaklar): void => { for (const y of this.canli) if (y.p.golge) { const s = SAAT.ara(e, `alet ${y.ad} gölge`); this.korun(y, () => y.p.golge!(e, k)); s(); } };
  /** Alan derinliğinden sonra, kameradan önce çizenler. */ readonly son = (): Ek[] => this.yuvalar.flatMap((y) => y.ekler).filter((q) => q.sira === 'son').map((q) => q.ek);
  /** Adım 7: parçaların söylediği birleşir; sonraki karede huya gider. */
  topla(): void {
    const o: Record<string, unknown> = {}, guc = (v: unknown): number => (typeof v === 'number' ? v : ((v as { miktar?: number })?.miktar ?? (v as { siddet?: number })?.siddet ?? 0)); let var_ = false; // aynı şeyi iki parça söylerse güçlüsü
    for (const y of this.canli) this.korun(y, () => { for (const [a, v] of Object.entries(y.p.duyu?.() ?? {})) if (v != null && (o[a] == null || guc(v) > guc(o[a]))) { o[a] = v; var_ = true; } }); this.arac = var_ ? (o as AracGirdi) : null;
  }
  /** Araç kolu. */ parca(ad: ParcaAd): Parca | undefined { return this.yuva(ad)?.p; }
  get durum(): unknown { return { var: this.var_, secili: this.secili, hal: this.hal, isi: this.isiHal, arac: this.arac, los: this.los, F: this.F, kis: this.kis, dar: this.dar, mb: +this.o.mb().toFixed(1), parca: Object.fromEntries(this.yuvalar.map((y) => [y.ad, { hal: y.hal, etkin: y.p.etkin, mb: y.p.mb(), tepeMs: y.p.tepeMs }])) }; }
}
