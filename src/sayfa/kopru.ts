/**
 * KÖPRÜ: çizicinin (`src/cizici/cizici.ts`) dışarıya açmadığı üç şey; onun dosyasına dokunmadan, tek yerden:
 *  1. borular baş ağını beklemeden derlenir (`new Cizen` → `kaynakla` → `kur`),  2. ışın ağacı işçide kurulur (özgünü açılışta sahne işçisinde ~0,3 sn),  3. baş kare kare döner ve kayar (`poz`; özgünü yalnız iki açı alır).
 * Fizikten bir şey: `hizliDizi` (hesap_kucuk.ts).
 * Çizici bunları kendi arayüzünde verince bu dosya silinir.
 */
import type { Agac } from '../cizici/agac.ts';
import { type Kaynaklar, SAAT } from '../cizici/boru.ts';
import type { AletMetin } from '../alet/tur.ts';
import { type Ayar, Cizici, type Ek, type KareBilgi, onMetinIs } from '../cizici/cizici.ts';
import { deriKod } from '../doku/deri.ts';
import { TISORT } from '../giysi/kalip.ts';
import { satirlar, vekilKur } from '../giysi/yuzey.ts';
import { type KilEk, kilEki, kilOnden } from '../kil/ek.ts';
import { kapsamli, type KilSarma } from '../alet/yama.ts';
import type { KilHazir } from '../kil/hazir.ts';
import { Kil } from '../kil/kil.ts';
import type { Bag, Gpu } from '../ortak/gpu.ts';
import type { Kafa } from '../sozlesme/kafa.ts';
import type { Kisi } from '../sozlesme/kisi.ts';

type M3 = number[][];
interface Ic { kirli: boolean; konumDis: GPUBuffer | null; kafa: Kafa; bas: M3; duzey: number[]; durusSon: string; gecis: Ek[]; kaynaklar(k: Kisi): Promise<void>; borular(): Promise<void>; uvCiz(e: GPUCommandEncoder, boru: string, h0: string, h1: string): void; isikla(e: GPUCommandEncoder, uv?: boolean, ince?: boolean): void; bitir(e: GPUCommandEncoder, gir: Bag): void; sahneDuz: GPUBuffer; /** göz küresinin dizin sayısı */ ng: number; /** gölge ve ışın için iki göz küresi (sol, sağ), m */ kureCpu: Float32Array }
/** Baş ağının köşesi: borular derlenirken ister, ağ daha gelmemiştir. */ const KOSE = 165855; /** Kumaş vekilinin köşesi. */ export const KUMAS_KOSE = vekilKur(satirlar(TISORT)).no.length;

/** Bu çizicinin iki ağır metni, kurulmadan önce hesap işçisine verilecek hâlde. */ export const cizenMetin = (m: AletMetin): ReturnType<typeof onMetinIs> => onMetinIs(m, deriKod(1));

export class Cizen {
  readonly z: Cizici; private readonly ic: Ic; private boru: Promise<void>;
  /** Gölgelendiriciler hemen derlenmeye başlar. */
  constructor(readonly g: Gpu, ayar: Partial<Ayar>) {
    const yok: Ek[] = [{ sirasi: 'opak', ciz() {} }, { sirasi: 'ust', ciz() {} }], a: Ayar = { boy: [32, 32], uv: 1024, sekme: 512, karo: 1024, adim: 1, gecirgen: true, inceGolge: false, birik: false, ...ayar, ekler: { deri: deriKod(1), kilK: {} as GPUTexture, gecis: yok, yama: true } };
    this.z = new (Cizici as unknown as new (g: Gpu, k: Kafa, a: Ayar) => Cizici)(g, { konum: { length: 3 * (KOSE + KUMAS_KOSE) } } as Kafa, a); this.ic = this.z as unknown as Ic; this.ic.gecis = yok; this.boru = this.derle();
  }
  private derle(): Promise<void> { const asil = this.ic.uvCiz; this.ic.uvCiz = () => {}; const p = this.ic.borular().then(() => { this.ic.uvCiz = asil; }); p.catch(() => {}); return p; }
  /** Ağ hazır (kumaş vekili sonda): tamponlar, haritalar. Sonra `ag()` işçiye gidip ağaç olur. */
  async kaynakla(kafa: Kafa, kisi: Kisi): Promise<{ konum: Float32Array; ucgen: Uint32Array }> {
    this.ic.kafa = kafa; if (kafa.konum.length !== 3 * (KOSE + KUMAS_KOSE)) { console.warn(`köprü: ağ ${kafa.konum.length / 3 - KUMAS_KOSE} köşe; kopru.ts KOSE güncellensin (borular iki kez derlendi)`); await this.boru; this.boru = this.derle(); }
    this.z.a.ekler!.kumas = { ilk: kafa.konum.length / 3 - KUMAS_KOSE, ucgen: new Uint32Array(0) }; /* üçgenleri yalnız portrenin ince gölgesi ister */ await this.ic.kaynaklar(kisi); this.ic.bas = [[1, 0, 0], [0, 1, 0], [0, 0, 1]]; return { konum: this.z.ag().konum, ucgen: this.z.vekilAg() };
  }
  /** Hatların hepsi derlendi mi (düşerse yüz açılamaz). */ get borular(): Promise<void> { return this.boru; }
  /** Son parçalar takılır, ilk duruş yazılır; bundan sonra `z.kare` çağrılabilir. */
  async kur(ek: { deri: Record<number, Bag>; kilT: GPUTexture; kilK: GPUTexture; gecis: Ek[] }, agac: Agac, poz: [number, number], M: M3): Promise<void> { await this.boru; this.takil(ek, agac, poz, M); await this.bitir(); }
  /** `kur`un hatları beklemeyen yarısı: canlı sayfa sahneyi derleme sürerken kurar. */
  takil(ek: Parameters<Cizen['kur']>[0], agac: Agac, poz: [number, number], M: M3): void {
    const { ic, z, g } = this; Object.assign(z.k, adla(z.a.ekler!.deri!, ek.deri), { kilT: ek.kilT, kilK: ek.kilK }); ic.gecis = ek.gecis;
    ic.durusSon = poz.join(); ic.duzey = agac.duzey; z.k.agacD = g.tampon(agac.dugum); z.k.agacU = g.tampon(agac.ucgen); this.poz(M);
  }
  /** Kalan yarısı: hatlar gelince ilk ten haritası. */ async bitir(): Promise<void> { await this.boru; this.tenYenile(); }
  /** Derinin dokuları değişti (hafif kipte ilk yaş): sonraki kare yenisini bağlar. */
  deriBagla(b: Record<number, Bag>): void { Object.assign(this.z.k, adla(this.z.a.ekler!.deri!, b)); }
  /** Sıçrayan ışığın okuduğu ten haritası yeniden (yaş kaydırıcısı durunca: deri yaşını kendi hesabından verir). */
  tenYenile(): void { const e = this.g.d.createCommandEncoder(); this.ic.uvCiz(e, 'ten', 'tenH', 'yagH'); this.g.d.queue.submit([e.finish()]); }
  /** Çizilecek ağ: deri ve kumaş vekili birlikte, her karede kartta yazılan tampon (`bagla` kumaşlı başta yalnız deriyi kopyalar; burada kumaş da oynar). */
  konum(b: GPUBuffer): void { this.z.k.konum = b; this.ic.konumDis = null; this.ic.kirli = true; }
  /** Alet kancaları, yalnız `?alet=1`de: `golge` köşeler yazıldıktan sonra, ışık görünümlerinden önce; `son` ekler alan derinliğinden sonra, kameradan önce, aynı doğrusal görüntüye (titreşimsiz kayıt; derinlikte kıl da var). Karenin işlemci bilgisi (`Ek.kare`) ilk ekin çağrısından alınır. */
  aletTak(golge: (e: GPUCommandEncoder, k: Kaynaklar) => void, son: () => Ek[]): void {
    const { ic, z } = this, isikla = ic.isikla, bitir = ic.bitir, ilk = ic.gecis[0], kare = ilk.kare; let bilgi: KareBilgi | null = null; ilk.kare = (b) => { bilgi = b; kare?.call(ilk, b); };
    ic.isikla = (e, uv, ince) => { golge(e, z.k); isikla.call(ic, e, uv, ince); };
    ic.bitir = (e, gir) => { const L = son(); if (L.length && gir instanceof GPUTexture) { const v = (ad: string) => (z.k[ad] as GPUTexture).createView(); for (const x of L) { if (bilgi) x.kare?.(bilgi); const s = SAAT.ara(e, `${x.ad ?? 'son'}*`); x.ciz(e, { renk: gir.createView(), hareket: v('hareketH'), derinlik: v('derinlikH'), boy: z.ic }, ic.sahneDuz, z.k); s(); } } bitir.call(ic, e, gir); };
  }
  /** Çizicinin dizin tamponunda göz (deriden sonra gelir). */ get gozDizin(): number { return this.ic.ng; }
  private kure: readonly (readonly number[])[] | null = null;
  /** Baş duruşu: x → M x + T (satır düzeninde dönüş, m). */
  poz(M: M3, T: readonly number[] = [0, 0, 0], /** göz küresi merkezlerinin yaşla kayması, m */ gozKay?: readonly (readonly number[])[]): void {
    if (gozKay && gozKay !== this.kure) { this.kure = gozKay; const o = this.ic.kureCpu, y = o.length / 2; this.g.d.queue.writeBuffer(this.z.k.konumG as GPUBuffer, 0, Float32Array.from(o, (v, i) => v + gozKay[i < y ? 0 : 1][i % 3])); }
    const { ic, z, g } = this; ic.bas = M; ic.kirli = true; g.d.queue.writeBuffer(z.k.durus as GPUBuffer, 0, durusSayi(M, T));
    g.d.queue.writeBuffer(z.k.gozler as GPUBuffer, 0, new Float32Array([ic.kafa.goz.L, ic.kafa.goz.R].flatMap((q, s) => { const k = gozKay?.[s], c = k ? q.merkez.map((v, a) => v + k[a]) : q.merkez; return [...M.map((r, i) => r[0] * c[0] + r[1] * c[1] + r[2] * c[2] + T[i]), q.yaricap, M[0][2], M[1][2], M[2][2], 0]; })));
  }
}
/** Dönüş ve kayma, `mat4x4f` (sütun) düzeninde. */
export const durusSayi = (M: M3, T: readonly number[] = [0, 0, 0]): Float32Array<ArrayBuffer> => new Float32Array([0, 1, 2].flatMap((j) => [M[0][j], M[1][j], M[2][j], 0]).concat(T[0], T[1], T[2], 1));
/** `@group(n) @binding(i) var ad` → ad: bag[i]. */
const adla = (kod: string, bag: Record<number, Bag>): Kaynaklar => Object.fromEntries([...kod.matchAll(/@group\(\d+\)\s*@binding\((\d+)\)\s*var\s*(?:<[^>]*>)?\s*(\w+)/g)].flatMap((m) => (bag[Number(m[1])] ? [[m[2], bag[Number(m[1])]]] : [])));
/** Çağrı eşzamanlı başlar ('kil' metni ilk `await`ten önce derlenmeye verilir): yamalar yalnız o an durur. */
const yamali = <T>(g: Gpu, y: KilSarma | undefined, is: () => T): T => { if (!y) return is(); const G = g as { modul?: Gpu['modul'] }, modul = kapsamli(g); G.modul = (kod, ad) => modul(ad === 'kil' ? y.kod(kod) : kod, ad); try { return is(); } finally { delete G.modul; } };
/** Kılın hatlarını teller hesaplanırken derletir; `yama`: sonra `kilTak`a verilecek olanın kendisi. Düşerse `kilTak` baştan dener. */
export const kilIsit = (g: Gpu, temel: string, yama?: KilSarma): void => { yamali(g, yama?.acik ? yama : undefined, () => kilOnden(g, temel)).catch(() => {}); };
/** Kıl eki, işçide hazırlanmış hesapla (`kilEki` onu almıyor; `Kil.kur` alıyor). */
export async function kilTak(g: Gpu, kafa: Kafa, kisi: Kisi, temel: string, h: KilHazir, /** aletlerin kıl yaması */ yama?: KilSarma): Promise<KilEk> {
  const kur = (y?: KilSarma): Promise<KilEk> => {
    const asil = Kil.kur; Kil.kur = (g2, k, i, s) => asil.call(Kil, g2, k, i, y && s?.gor ? { ...s, gor: { ...s.gor, kaynak: () => ({ ...s.gor!.kaynak?.(), ...y.kaynak() }) } } : s, h);
    try { return yamali(g, y, () => kilEki(g, kafa, kisi, temel)); } finally { Kil.kur = asil; }
  };
  const ek = await (yama?.acik ? kur(yama).catch((e) => { yama.kapat(e); return kur(); }) : kur()), b = (ek.kil as unknown as { b: { ayva: GPUBuffer } }).b, tel = b.ayva, bos = g.tampon(256); // uzakta (piksel > 0,21 mm) ayva teli siluete ak nokta diziyor; orada tüyü deri tabakası taşır
  return Object.assign(ek, { kare: ({ sahne: q, boy }: Parameters<NonNullable<Ek['kare']>>[0]) => { b.ayva = (1000 * q.kamera.yukseklik) / boy[1] > 0.21 ? bos : tel; } });
}
