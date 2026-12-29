/** Kıl çizicisi: hesap gölgelendiricisinde yazılım çizimi. TAA'dan sonra, titretmesiz çağrılır; deri renginin üstüne biner. */
import type { Bag, Gpu } from '../ortak/gpu.ts';
import type { Kafa, V3 } from '../sozlesme/kafa.ts';
import type { Kisi } from '../sozlesme/kisi.ts';
import { type KilHazir, kilHazirla } from './hazir.ts';
import { KAPSAMA_WGSL } from './kapsama.ts';
import { KELIME, type Teller } from './kok.ts';
import { Sway, type Jet } from '../person/hair/sway.ts'; import kod from './kil.wgsl?raw'; import STRAND from '../person/hair/strand.wgsl?raw'; import LONGHAIR from '../person/hair/long.wgsl?raw'; import LASH from '../person/lash.wgsl?raw'; import { HEADSCALE as SCALE } from '../person/headscale.ts';
import { yakinPay } from './yakin.ts';
import { onDeri } from './tutam.ts'; import { ardina, deriPay, gencSac, sigdir, PARCA_SON, yasAgirlik, YAS58, YASDERI_WGSL, yasMaske, yasMaskeHazirla, YAS_WGSL } from './yas.ts';

/** `cizici`nin `izdusum` çıktısıyla aynı adlar. tan: görüş yüksekliğinin yarısı / uzaklık. */
export interface KilKamera { goz: V3; sag: V3; ust: V3; ileri: V3; tan: number; /** izdüşüm merkezinin kayması, ndc (titretme + mercek noktası: `izdusum`daki a·sx + jx) */ kay?: [number, number] }
/** `cizici`nin `Isik`ıyla aynı: merkez, yarım kenarlar, ışınım; ortası parlak kutu (0,65 büyük + 0,35 · %55 boyda iç). */
export interface KilIsik { m: V3; u: V3; v: V3; L: V3 }
/** renk: deri (doğrusal, rgba16float); derinlik: kameradan ileri uzaklık, m (r32float; boş yer ≥ 10); cikis: rgba16float, derinlikCikis: r32float (kıl kapladıysa kılın). Hepsi aynı boyda. */
export interface KilHedef { renk: GPUTexture; derinlik: GPUTexture; cikis: GPUTexture; derinlikCikis: GPUTexture; /** true: çıkışların yalnız kıl düşen 8×8 karoları yazılır (`karoCiz` ile geri konur); yoksa bütün kare. */ kismi?: boolean }
/** f32×3, sıkı dizili, `kafa.konum` sırasıyla. */
export interface KilKonum { konum: GPUBuffer; normal: GPUBuffer }
/** sh: ortam ışığı (ışınım, 9 katsayı × rgb, Ramamoorthi sırası 00, 1−1, 10, 11, 2−2, 2−1, 20, 21, 22). deri: yanağın ortalama yansıtması. */
export interface KilOrtam { sh: V3[]; deri: V3 }
export interface KilSecenek { /** `fn gor(isik: u32, p: vec3f, N: vec3f, w: vec3f) -> f32` + varsa @group(1) bağlamaları: başın gölgesi. */ gor?: { wgsl: string; kaynak?: () => Record<number, Bag> }; /** Deri derinliği ters izdüşüm derinliğidir (uzak 0) ve doku depth32float: yakın düzlem, m. Yoksa kameradan doğrusal uzaklık (r32float). derinlikCikis: yakın düzlem verildiyse r32uint (derinliğin bitleri), yoksa r32float. */ yakin?: number }
const AYVA_SON = 24000, /** katmanda piksel başına sözcük */ KAT = 6; // kil.wgsl ile aynı
/** Yüzün kenarındaki ayva tüyünün (58'in tablosu) o yaştaki kalınlık payı. Gençlerin kendi ince tüyü ayrıca çizilir (yas.ts GENCAYVA): ikisi üst üste binince 8 yaşta yanağın kulağa dönen kenarında ak-mavi tırtıklı bir şerit oluyordu. 58'de tam 1. */
const siluetTuyu = (y: number): number => { const A = [[8, 0], [24, 0.12], [YAS58, 1], [90, 0.7]], i = y < 24 ? 0 : y < YAS58 ? 1 : 2, [[a, p], [b, q]] = [A[i], A[i + 1]]; return p + (q - p) * Math.min(1, Math.max(0, (y - a) / (b - a))); };
const GOR = 'fn gor(l: u32, p: vec3f, N: vec3f, w: vec3f) -> f32 { return smoothstep(-0.2, 0.25, dot(N, w)); } fn hairLight(l: u32, p: vec3f, w: vec3f, loss: vec4f, seed: u32) -> vec4f { return vec4f(1.0); }';
const DERIZ = (yakin?: number): string => (yakin ? `@group(0) @binding(12) var deriZ: texture_depth_2d;
@group(0) @binding(22) var cikisZ: texture_storage_2d<r32uint, write>; // sayının bitleri: çizicinin üçgen dokusu kullanılır (ek.ts)
fn zYaz(p: vec2i, z: f32) { textureStore(cikisZ, p, vec4u(bitcast<u32>(z), 0u, 0u, 0u)); }
fn deriz(p: vec2i) -> f32 { return ${yakin} / max(textureLoad(deriZ, p, 0), ${yakin / 100}); }
fn derinCik(z: f32, zd: f32, p: vec2i) -> f32 { return select(${yakin} / z, textureLoad(deriZ, p, 0), z == zd); }` : `@group(0) @binding(12) var deriZ: texture_2d<f32>;
@group(0) @binding(22) var cikisZ: texture_storage_2d<r32float, write>;
fn zYaz(p: vec2i, z: f32) { textureStore(cikisZ, p, vec4f(z, 0.0, 0.0, 0.0)); }
fn deriz(p: vec2i) -> f32 { return textureLoad(deriZ, p, 0).x; }
fn derinCik(z: f32, zd: f32, p: vec2i) -> f32 { return z; }`);
/** Bütün gölgelendirici metni; uzak karoların `birlestir`i yakın eşinden türetilir. */
export const KIL_KOD = (yakin?: number): string => { const y = kod.slice(kod.indexOf('@compute @workgroup_size(8, 8) fn birlestirY')); return `${KAPSAMA_WGSL}\n${kod}\n${LASH}\n${y.replace('fn birlestirY', 'fn birlestir').replace(/\bY_/g, 'U_').replace(/\bYAKIN\b/g, 'false')}\n${DERIZ(yakin)}\n${SCALE}\n${STRAND}\n${LONGHAIR}`; };
const cepheE = (a: number, b: number, d: number): number => { const x = a / d, y = b / d, p = Math.hypot(1, x), q = Math.hypot(1, y); return 2 * ((x / p) * Math.atan(y / p) + (y / q) * Math.atan(x / q)); }, uz = (a: V3): number => Math.hypot(...a);

export class Kil {
  private readonly b: Record<string, GPUBuffer> = {}; private p!: Record<string, GPUComputePipeline>; private katman?: GPUBuffer; private liste!: GPUBuffer; /** Sınama: birleştirme katmanı silmesin. */ sakla = false; /** Ölçüm karesi ekranın kesitiyse bütün ekranın boyu, piksel (yakın biçimin eşiği görünen yüksekliğe bakar). */ tamBoy = 0; /** Canlı kip: uzakta tel sayısı erken azalır (kalanlar kalınlaşır). */ canli = false; private tablo!: GPUTexture; private album!: GPUTexture; private orn!: GPUSampler; readonly kare = new Float32Array(96);
  /** UV'de rgba8: 512² `tau` = saç tabakası (τ̄ / 1,5; ileri albedo; iki boş), 1024² `kok` = sakal gölgesi ve kök karartması çarpanı (rgb), kızarıklık (a). Kullanımı: `KIL_DERI_WGSL`. */
  deri!: { tau: GPUTexture; kok: GPUTexture };
  hazir!: KilHazir;
  private constructor(private readonly g: Gpu, readonly teller: Teller, private readonly s: KilSecenek) {}
  static async kur(g: Gpu, kafa: Kafa, kisi: Kisi, s: KilSecenek = {}, hazir?: KilHazir): Promise<Kil> {
    const Z = hazir ?? (await kilHazirla(kafa, kisi)), k = new Kil(g, Z.teller, s); k.hazir = Z; Z.teller.genc = sigdir(Z.teller.genc, PARCA_SON - 2 * AYVA_SON - Z.teller.parca.length); const T = ardina(Z.teller, Z.teller.genc), n = T.nokta.length; k.sayi = { ...(k.sayi58 = { tel: Z.teller.kok.sayi, parca: Z.teller.parca.length, nokta: Z.teller.nokta.length }) }; k.tam = { tel: T.tel, sayi: T.sayi, parca: T.parca.length, nokta: n, gs: gencSac(Z.teller.genc), uv: kafa.uv, ucgen: kafa.ucgen, konum: kafa.konum }; const hatP = Kil.hatlar(g, s), B = GPUBufferUsage; hatP.catch(() => {});
    if (Z.teller.parca.length + 2 * AYVA_SON > PARCA_SON) throw new Error(`hair: ${Z.teller.parca.length} segments do not fit in 20 bits`);
    k.p = await hatP;
    Object.assign(k.b, { kare: g.duzgun(k.kare.byteLength), tel: g.tampon(T.tel), bilgi: g.tampon(T.nokta), parca: g.tampon(T.parca), ucgen: g.sabit(kafa.ucgen), ...Kil.kareler(g, n, T.sayi), ayva: g.tampon(Z.ayva), dilim: g.tampon(40e6), sayac: g.tampon(16), dolayli: g.tampon(64, B.STORAGE | B.INDIRECT | B.COPY_SRC) });
    k.tablo = g.doku([64, 32, 32], 'rgba16float'); k.album = g.doku([32, 32], 'rgba16float'); k.orn = g.d.createSampler({ magFilter: 'linear', minFilter: 'linear' });
    g.is(k.p.tabloKur, { 23: k.tablo }, 16, 8, 8); g.is(k.p.albumKur, { 13: k.tablo, 24: k.album }, 4, 4);
    const d = (v: Uint8Array<ArrayBuffer>): GPUTexture => { const y = Math.sqrt(v.length / 4), t = g.doku([y, y], 'rgba8unorm'); g.d.queue.writeTexture({ texture: t }, v, { bytesPerRow: y * 4 }, [y, y]); return t; }; k.deri = k.deri58 = { tau: d(Z.tau), kok: d(Z.kok) }; k.onDeriYaz(1); if (Kil.ILKYAS !== YAS58) k.yasla(Kil.ILKYAS); return k;
  }
  /** Kılın bütün hatları. Sayfa bunu teller hesaplanırken çağırır (2,3 sn'lik derleme yüzü ardından bekletmesin); `kur` aynı metni isteyince hazırını alır. Düşen istek saklanmaz. */
  static hatlar(g: Gpu, s: Pick<KilSecenek, 'yakin' | 'gor'> = {}): Promise<Record<string, GPUComputePipeline>> {
    const kod = `${KIL_KOD(s.yakin)}\n${s.gor?.wgsl ?? GOR}`, H = Kil.onden.get(g.d) ?? new Map<string, Promise<Record<string, GPUComputePipeline>>>(); Kil.onden.set(g.d, H); let p = H.get(kod);
    if (!p) { const mP = g.modul(kod, 'kil'); H.set(kod, p = mP.then(async (m) => Object.fromEntries(await Promise.all(['tabloKur', 'albumKur', ...Kil.GECIS].map(async (a) => [a, await g.boru(m, a)] as const))))); p.catch(() => H.delete(kod)); } return p;
  }
  private static onden = new WeakMap<GPUDevice, Map<string, Promise<Record<string, GPUComputePipeline>>>>();
  /** GENÇ TELLER SONRADAN (sayfa, ilk ziyaret): 58 onları çizmez, ama hesapları açılışı ~2,5 sn uzatıyordu. Tablolar genç satırlarla yeniden yazılır; geçen karenin yerleri (`nokta`, `renk`, `telKare`) olduğu gibi taşınır: 58'in numaraları değişmediğinden (sayi58) görüntü bit bit aynı kalır. İlk `yasla` ve `yasHazirla`dan önce, kare arasında çağrılır. */
  async gencTak(genc: Teller, /** adımların arası: canlı yüzde kare çizilsin */ nefes: () => Promise<void> = async () => {}): Promise<void> {
    const { g, b, teller: Z } = this, B = sigdir(genc, PARCA_SON - 2 * AYVA_SON - Z.parca.length); await nefes(); const T = ardina(Z, B), n = T.nokta.length, gs = gencSac(B); await nefes(); const yeni: Record<string, GPUBuffer> = {}; for (const [ad, v] of Object.entries({ tel: T.tel, bilgi: T.nokta, parca: T.parca })) { yeni[ad] = g.tampon(v); await nefes(); } for (const [ad, boy] of Object.entries(Kil.kareBoy(n, T.sayi))) { yeni[ad] = g.tampon(boy); await nefes(); }
    /* buradan sonrası tek parça: iki kare arasında */ Z.genc = B; Object.assign(this.tam, { tel: T.tel, sayi: T.sayi, parca: T.parca.length, nokta: n, gs }); const eski = { ...b }, e = g.d.createCommandEncoder(); for (const ad of ['nokta', 'renk', 'telKare']) e.copyBufferToBuffer(eski[ad], 0, yeni[ad], 0, eski[ad].size);
    g.d.queue.submit([e.finish()]); Object.assign(b, yeni); /* 90 MB açılıp 45 MB aynı karede silinince Windows ekranı 0,8 sn bekletiyordu (27.12 izi) */ for (const ad of Object.keys(yeni)) { await nefes(); eski[ad].destroy(); }
  }
  /** Kartın her karede yazdığı tablolar, bayt. */ private static kareBoy(n: number, tel: number): Record<string, number> { return { nokta: (2 * n + 2 * tel + 3 * AYVA_SON) * 12, renk: (n + 3 * AYVA_SON) * 8, telKare: tel * 16 }; }
  private static kareler(g: Gpu, n: number, tel: number): Record<string, GPUBuffer> { return Object.fromEntries(Object.entries(Kil.kareBoy(n, tel)).map(([ad, boy]) => [ad, g.tampon(boy)])); }
  /** Çizilen tel; parça ve nokta tablolarının boyu (numaraların başı buna göre). Genç teller yalnız 58 dışında sayılır. */ sayi!: { tel: number; parca: number; nokta: number }; private sayi58!: { tel: number; parca: number; nokta: number };
  private tam!: { tel: Uint32Array; sayi: number; parca: number; nokta: number; /** genç saç teli sayısı */ gs: number; uv: Float32Array; ucgen: Uint32Array; konum: Float32Array }; private yasK?: { p: GPUComputePipeline; u: GPUBuffer; konum: GPUBuffer; d: GPUBuffer; orn: GPUSampler; maske: GPUTexture; maske8: GPUTexture; deri: GPUComputePipeline[]; ikiz: { tau: GPUTexture; kok: GPUTexture } }; /** Derinin haritası değişince çağrılır (ek.ts çiziciye tazesini verir). */ deriHaber?: () => void; /** 58'in deri haritaları; `deri` başka yaşta ikizini gösterir. */ private deri58!: { tau: GPUTexture; kok: GPUTexture }; /** Sınama: denenen yaş gölgelendiricisi. */ static YASKOD = YAS_WGSL; /** Sınama: açılıştaki yaş. */ static ILKYAS = YAS58; yas = YAS58;
  /** 58'in haritasında ön saçın altı: 0 asıl hâli (gençler ondan türer), 1 pembe deri (tutam.ts). */ private onDeriYaz(w: number): void { if (w === this.onW) return; this.onW = w; const t = this.deri58.kok, { x, y, en, boy, veri } = onDeri(this.hazir.kok, t.width, w); this.g.d.queue.writeTexture({ texture: t, origin: [x, y] }, veri, { bytesPerRow: 4 * en }, [en, boy]); } private onW = 0;
  /** YAŞ (8–90). Kare dışında ya da başında çağrılır, kendi komutunu yollar; aynı yaşta iş yapmaz. İlk çağrıda geçiş derlenir. 58'de asıl tablo kullanılır. */
  yasla(yas: number): void {
    if (yas === this.yas) return; this.yas = yas; this.onDeriYaz(Math.round(32 * Math.min(1, Math.max(0, (yas - 46) / 12))) / 32); const { g, b, tam } = this, w = yasAgirlik(yas), n58 = this.teller.kok.sayi; if (yas === YAS58) { Object.assign(this.sayi, this.sayi58); const e = g.d.createCommandEncoder(); e.copyBufferToBuffer(this.asil(), 0, b.tel, 0, b.tel.size); g.d.queue.submit([e.finish()]); this.deri = this.deri58; this.deriHaber?.(); return; }
    const y = (this.yasK ??= this.yasKur());
    Object.assign(this.sayi, { tel: tam.sayi, parca: tam.parca, nokta: tam.nokta }); const v = new Float32Array([...w, yas, 0, 0, 0]); new Uint32Array(v.buffer).set([n58, tam.sayi, tam.gs], 5); g.d.queue.writeBuffer(b.tel, b.tel.size - 4 * KELIME, new Float32Array(yakinPay(yas))); g.d.queue.writeBuffer(y.u, 0, v); g.is(y.p, { 0: y.u, 1: this.asil(), 2: b.ucgen, 3: y.konum, 4: b.tel }, Math.ceil(tam.sayi / 64));
    g.d.queue.writeBuffer(y.d, 0, new Float32Array(deriPay(yas))); const D = this.deri = y.ikiz; this.deriHaber?.(); y.deri.forEach((p, i) => { const a = i ? this.deri58.tau : this.deri58.kok, o = { 0: y.d, 3: a.createView(), 4: (i ? D.tau : D.kok).createView() }; g.is(p, { ...o, 1: y.orn, 2: y.maske.createView(), 5: y.maske8.createView() }, a.width / 8, a.height / 8); });
  }
  /** 58'in asıl tablosu kartta yalnız yaş değişirken durur (18 MB): son değişimden 1,5 sn sonra bırakılır, gerekince işlemcideki kopyadan yeniden yazılır. */
  private asil(): GPUBuffer { clearTimeout(this.asilS); this.asilS = setTimeout(() => { this.asilT?.destroy(); this.asilT = undefined; }, 1500); return (this.asilT ??= this.g.tampon(this.tam.tel as Uint32Array<ArrayBuffer>)); }
  private asilT?: GPUBuffer; private asilS: ReturnType<typeof setTimeout> | undefined;
  /** İlk `yasla` takılmasın: yaş maskesini kare aralarında hazırlayan adım (`yasMaskeHazirla`). */ yasHazirla(): (ms: number) => boolean { return yasMaskeHazirla(this.teller, this.tam); }
  /** Yaşın üç hattı kaydırıcı açılmadan arkada derlenir; hazır değilse `yasKur` eşzamanlı ister (ilk çekiliş takılırdı). */ async yasDerle(sira: <T>(f: () => Promise<T>) => Promise<T> = (f) => f()): Promise<void> { const g = this.g; this.yasHat = await (Kil.yasOn.get(g.d)?.catch(() => Kil.yasIste(g, sira)) ?? Kil.yasIste(g, sira)); } private static yasIste = (g: Gpu, sira: <T>(f: () => Promise<T>) => Promise<T>): Promise<GPUComputePipeline[]> => Promise.all([sira(() => g.boru(Kil.YASKOD, 'yasUygula')), sira(() => g.boru(YASDERI_WGSL, 'kokYas')), sira(() => g.boru(YASDERI_WGSL, 'tauYas'))]); private static yasOn = new WeakMap<GPUDevice, Promise<GPUComputePipeline[]>>(); /** Aynı üç hat teller hesaplanırken istenir (açılış): metinleri baştan belli. */ static yasOnden(g: Gpu): void { const p = Kil.yasIste(g, (f) => f()); p.catch(() => {}); Kil.yasOn.set(g.d, p); } private yasHat?: GPUComputePipeline[];
  private yasKur(): NonNullable<Kil['yasK']> {
    const { g, tam } = this, d = g.d, p = (code: string, entryPoint: string): GPUComputePipeline => d.createComputePipeline({ label: entryPoint, layout: 'auto', compute: { module: d.createShaderModule({ code, label: entryPoint }), entryPoint } }), maske = g.doku([128, 128], 'rgba8unorm'), maske8 = g.doku([128, 128], 'rgba8unorm'), M = yasMaske(this.teller, tam), es = (t: GPUTexture): GPUTexture => g.doku([t.width, t.height], 'rgba8unorm');
    [maske, maske8].forEach((texture, i) => d.queue.writeTexture({ texture }, M, { offset: i * 65536, bytesPerRow: 512 }, [128, 128])); const H = this.yasHat, deri = [H?.[1] ?? p(YASDERI_WGSL, 'kokYas'), H?.[2] ?? p(YASDERI_WGSL, 'tauYas')], ikiz = { tau: es(this.deri58.tau), kok: es(this.deri58.kok) };
    return { p: H?.[0] ?? p(Kil.YASKOD, 'yasUygula'), u: g.duzgun(32), konum: g.sabit(tam.konum), d: g.duzgun(48), orn: d.createSampler({ magFilter: 'linear', minFilter: 'linear' }), maske, maske8, deri, ikiz };
  }
  /** Yanak tüyünün gençlik payı, 0–255: 24'e dek tam, 46'da 0 (58 ve 90'da 0). */ tuyGenc(): number { return Math.ceil(255 * Math.min(1, Math.max(0, (46 - this.yas) / 22))); /* yukarı yuvarlanır: 46'nın hemen altında 0 olunca kil.wgsl tabaka kodunu (yas.ts) 58'in ön saç kodu sanıyordu */ } /** Uzaklık (mm/piksel): kamera, boy ve kafa merkezinden. */
  pikselMm(c: KilKamera, h: number): number { return (2000 * c.tan * uz([c.goz[0], c.goz[1], c.goz[2] - 0.05])) / h; }
  ciz(e: GPUCommandEncoder, t: KilHedef, c: KilKamera, isiklar: KilIsik[], ortam: KilOrtam, d: KilKonum): void {
    const { sayi: s } = this, W = t.renk.width, H = t.renk.height, k = this.kare, u = new Uint32Array(k.buffer);
    k.set([...c.goz, H / 2 / c.tan, ...c.sag, W, ...c.ust, H, ...c.ileri, -(c.goz[0] * c.ileri[0] + c.goz[1] * c.ileri[1] + c.goz[2] * c.ileri[2]) - 0.23]); u.set([s.tel, s.parca, s.nokta, Math.min(4, isiklar.length)], 16); k.set([...ortam.deri, this.pikselMm(c, H)], 20); k.set([(W / 2) * (1 + (c.kay?.[0] ?? 0)), (H / 2) * (1 - (c.kay?.[1] ?? 0))], 24); ortam.sh.forEach((q, i) => k.set(q, 28 + 4 * i)); k[63] = this.tamBoy;
    isiklar.slice(0, 4).forEach((q, i) => { const r = uz(q.m), a = uz(q.u), v = uz(q.v), F = 0.65 * cepheE(a, v, r) + 0.35 * cepheE(0.55 * a, 0.55 * v, r); k.set([...q.m, ((2 * a * r) ** 2 + (2 * v * r) ** 2) / 24 / r ** 4, ...q.L.map((x) => x * F), r * r], 64 + 8 * i); });
    k[26] = this.sakla ? 1 : this.yas === YAS58 ? 0 : siluetTuyu(this.yas) - 1; k[27] = this.canli ? 1.25 : 1; if (isiklar.length < 4) k[91] = this.tuyGenc() / 255; /* dördüncü lambanın boş gözü */ this.g.d.queue.writeBuffer(this.b.kare, 0, k); this.gecisler(e, t, d);
  }
  /** Kare tamponu (WGSL `Kare`, 384 bayt) dışarıdan doldurulduysa (ek.ts) yalnız geçişler. */
  gecisler(e: GPUCommandEncoder, t: KilHedef, d: KilKonum): void {
    const { b, g } = this, W = t.renk.width, H = t.renk.height, n = this.sayi.tel, nK = Math.ceil(W / 8) * Math.ceil(H / 8), yer = 4 * (KAT * W * H + nK);
    if (!this.katman || this.katman.size < yer) { for (const x of [this.katman, this.liste]) x?.destroy(); this.katman = g.tampon(yer); this.liste = g.tampon(4 * nK); }
    const K = this.katman, G = this.s.gor?.kaynak?.(), tablo = { 13: this.tablo, 14: this.orn, 15: this.album }; this.sira = 0; e.clearBuffer(b.sayac); if (this.sakla) e.clearBuffer(K);
    if (!t.kismi) { e.copyTextureToTexture({ texture: t.renk }, { texture: t.cikis }, [W, H]); e.copyTextureToTexture({ texture: t.derinlik }, { texture: t.derinlikCikis }, [W, H]); }
    this.gec(e, 'donustur', { 0: b.kare, 1: b.tel, 4: d.konum, 5: d.normal, 6: b.ucgen, 7: b.nokta, 8: b.renk, 25: b.telKare, 9: b.dilim, 10: b.sayac, ...tablo }, [Math.ceil(n / 64)], G);
    this.gec(e, 'ayvaUret', { 0: b.kare, 4: d.konum, 5: d.normal, 6: b.ucgen, 7: b.nokta, 8: b.renk, 9: b.dilim, 10: b.sayac, 28: b.ayva, ...tablo }, [Math.ceil(b.ayva.size / 256)], G); this.gec(e, 'dolayliYaz', { 10: b.sayac, 27: b.dolayli }, [1]);
    const yaz = { 0: b.kare, 1: b.tel, 2: b.bilgi, 3: b.parca, 10: b.sayac, 11: K, 12: t.derinlik, 17: b.nokta, 18: b.renk, 19: b.dilim, 26: b.telKare }; this.gec(e, 'yazInce', yaz, b.dolayli); this.gec(e, 'yazGenis', yaz, b.dolayli, undefined, 48); this.gec(e, 'karola', { 0: b.kare, 10: b.sayac, 11: K, 30: this.liste }, [Math.ceil(nK / 64)]); this.gec(e, 'karoYaz', { 10: b.sayac, 27: b.dolayli }, [1]);
    const bir = { 0: b.kare, 2: b.bilgi, 3: b.parca, 11: K, 12: t.derinlik, 16: t.renk, 17: b.nokta, 18: b.renk, 20: b.dolayli, 21: t.cikis, 22: t.derinlikCikis, 26: b.telKare, 31: this.liste, 1: b.tel }; this.gec(e, 'birlestir', bir, b.dolayli, undefined, 16); this.gec(e, 'birlestirY', { ...bir, ...tablo }, b.dolayli, undefined, 16);
  }
  /** `kismi` çıkışın karolarını çizmek için: köşe başına değil örnek başına bir karo (6 köşe), dolaylı kayıt 32. bayttan. */
  get karolar(): { liste: GPUBuffer; dolayli: GPUBuffer; yer: number } { return { liste: this.liste, dolayli: this.b.dolayli, yer: 32 }; }
  /** Zaman ölçümü (olc.ts): verilirse geçiş i, 2i ve 2i+1 sorgularını yazar. */
  zaman?: GPUQuerySet; private sira = 0; static readonly GECIS = ['donustur', 'ayvaUret', 'dolayliYaz', 'yazInce', 'yazGenis', 'karola', 'karoYaz', 'birlestir', 'birlestirY'] as const;
  private gec(e: GPUCommandEncoder, ad: string, k: Record<number, Bag | GPUSampler>, boy: readonly number[] | GPUBuffer, G?: Record<number, Bag>, yer = 0): void {
    const p = this.p[ad], i = this.sira++, c = e.beginComputePass({ label: `kıl ${ad}`, ...(this.zaman ? { timestampWrites: { querySet: this.zaman, beginningOfPassWriteIndex: 2 * i, endOfPassWriteIndex: 2 * i + 1 } } : {}) }), kume = (j: number, q: Record<number, Bag | GPUSampler>) => c.setBindGroup(j, this.g.d.createBindGroup({ layout: p.getBindGroupLayout(j), entries: Object.entries(q).map(([m, r]) => ({ binding: Number(m), resource: r instanceof GPUBuffer ? { buffer: r } : r instanceof GPUTexture ? r.createView() : (r as GPUBindingResource) })) }));
    c.setPipeline(p); kume(0, k); if (G) kume(1, G); if (boy instanceof GPUBuffer) c.dispatchWorkgroupsIndirect(boy, yer); else c.dispatchWorkgroups(boy[0], boy[1] ?? 1); c.end();
  }
  /** Sınama için iç tamponlar. */
  /** Her loose hair in motion (src/person/hair/sway.ts): new places for its guides, straight into the strand table. */ sway: Sway | null = null;
  swing(dt: number, M: readonly (readonly number[])[], T: ArrayLike<number>, jet: Jet | null): void {
    const Z = this.teller; if (!Z.guides || !Z.free) return; this.sway ??= new Sway(Z.guides, Z.free); if (!this.sway.step(dt, M, T, jet)) return;
    const t = this.tam.tel, base = t[t.length - KELIME + 6] + this.sway.first * (Z.guides.length / Z.free.length / KELIME); this.g.d.queue.writeBuffer(this.b.tel, base * 4 * KELIME, this.sway.now);
  }
  get ic(): { tel: GPUBuffer; ucgen: GPUBuffer; nokta: GPUBuffer; katman?: GPUBuffer; dolayli: GPUBuffer; sayac: GPUBuffer; kare: GPUBuffer; renk: GPUBuffer; tablo: GPUTexture } { return { tel: this.b.tel, ucgen: this.b.ucgen, nokta: this.b.nokta, katman: this.katman, dolayli: this.b.dolayli, sayac: this.b.sayac, kare: this.b.kare, renk: this.b.renk, tablo: this.tablo }; }
}
export { KELIME };
