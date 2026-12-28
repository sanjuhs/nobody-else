/**
 * Adla bağlama: WGSL'de `@bag var atlas: texture_depth_2d;` yazılır; numara, düzen ve küme koddan çıkarılır, kaynak adıyla bulunur.
 * Kodda kullanılmayan bildirimler düşer: ortak dosyalar her geçişe olduğu gibi eklenebilir. `@group(n) @binding(m)` yazan yabancı parçalar da okunur (doku, göz).
 */
import { OKUMA } from '../ortak/hatsira.ts';
import { type Bag, Gpu } from '../ortak/gpu.ts';
type Tur = Omit<GPUBindGroupLayoutEntry, 'binding' | 'visibility'>; interface Yer { ad: string; g: number; b: number; tur: Tur }
export type Kaynaklar = Record<string, Bag>;

function turu(uzay: string, tip: string, suz: boolean): Tur {
  if (/uniform/.test(uzay)) return { buffer: { type: 'uniform' } }; if (/storage/.test(uzay)) return { buffer: { type: /read_write/.test(uzay) ? 'storage' : 'read-only-storage' } };
  if (tip === 'sampler') return { sampler: { type: 'filtering' } }; if (tip === 'sampler_comparison') return { sampler: { type: 'comparison' } };
  const m = /^texture_(storage_|depth_)?(?:multisampled_)?(2d_array|2d|3d|cube)(?:<\s*([\w]+)\s*(?:,\s*(\w+)\s*)?>)?$/.exec(tip); if (!m) throw new Error(`bağlama türü: ${tip}`); const viewDimension = m[2].replace('_', '-') as GPUTextureViewDimension;
  if (m[1] === 'storage_') return { storageTexture: { format: m[3] as GPUTextureFormat, access: { write: 'write-only', read: 'read-only', read_write: 'read-write' }[m[4]] as GPUStorageTextureAccess, viewDimension } };
  const multisampled = /multisampled/.test(tip); if (m[1] === 'depth_') return { texture: { sampleType: 'depth', viewDimension, multisampled } };
  return { texture: { sampleType: m[3] === 'u32' ? 'uint' : m[3] === 'i32' ? 'sint' : suz && !multisampled ? 'float' : 'unfilterable-float', viewDimension, multisampled } };
}
/** `suzulmez`: süzülemeyen (rgba32float) dokuların adları. */
function coz(kod: string, suzulmez: string[]): { kod: string; yer: Yer[] } {
  const yer: Yer[] = []; let b = 0; const say = (ad: string) => kod.match(new RegExp(`\\b${ad}\\b`, 'g'))!.length;
  kod = kod.replace(/(@bag|@group\((\d+)\)\s*@binding\((\d+)\))\s*var\s*(<[^>]*>)?\s*(\w+)\s*:\s*([^;]+);/g, (_, on: string, g: string | undefined, n: string | undefined, uzay: string | undefined, ad: string, tip: string) => {
    if (say(ad) < 2) return ''; const y = { ad, g: Number(g ?? 0), b: on === '@bag' ? b++ : Number(n), tur: turu(uzay ?? '', tip.trim(), !suzulmez.includes(ad)) }; yer.push(y); return `@group(${y.g}) @binding(${y.b}) var${uzay ?? ''} ${ad}: ${tip};`;
  }); return { kod, yer };
}
abstract class Boru {
  protected kumeler: GPUBindGroupLayout[] = []; protected duzen!: GPUPipelineLayout;
  protected constructor(protected readonly g: Gpu, readonly ad: string, protected readonly yer: Yer[], gorunur: (t: Tur) => number) {
    const n = Math.max(0, ...yer.map((y) => y.g + 1)); for (let i = 0; i < n; i++) this.kumeler.push(g.d.createBindGroupLayout({ label: `${ad}.${i}`, entries: yer.filter((y) => y.g === i).map((y) => ({ binding: y.b, visibility: gorunur(y.tur), ...y.tur })) }));
    this.duzen = g.d.createPipelineLayout({ bindGroupLayouts: this.kumeler });
  }
  bagla(p: GPUComputePassEncoder | GPURenderPassEncoder, k: Kaynaklar): void { this.kume(k).forEach((b, i) => p.setBindGroup(i, b)); }
  kume(k: Kaynaklar): GPUBindGroup[] {
    return this.kumeler.map((layout, i) => this.g.d.createBindGroup({ label: this.ad, layout, entries: this.yer.filter((y) => y.g === i).map((y) => {
      const r = k[y.ad]; if (!r) throw new Error(`${this.ad}: kaynak yok: ${y.ad}`); return { binding: y.b, resource: r instanceof GPUBuffer ? { buffer: r } : r instanceof GPUTexture ? r.createView() : r }; }) }));
  }
}
/** Geçiş süreleri (timestamp-query): `SAAT.ac(g)` … `await SAAT.oku()` → ad → ms toplamı. Kapalıyken bedava. */
export const SAAT = {
  /** yalnız bütün kareyi ölç: geçiş işaretleri kartı her geçişte boşaltır, toplamı ~%5 şişirir */ yalniz: false, s: null as GPUQuerySet | null, g: null as Gpu | null, ad: [] as string[], /** ölçülen TAM kare sayısı: toplamlar buna bölünür (karede 34–38 kayıt var; defter dolunca yeni kare hiç başlamaz) */ n: 0, dolu: false, /** geçiş → kareler içinde alt %10'luk ms: kart başka işlerle paylaşılırken kesintisiz süreye en yakın değer */ alt: {} as Record<string, number>,
  ac(g: Gpu): void { if (g.d.features.has('timestamp-query')) { this.g = g; this.ad = []; this.n = 0; this.dolu = false; this.s = g.d.createQuerySet({ type: 'timestamp', count: 4096 }); } },
  yer(ad: string): { timestampWrites?: { querySet: GPUQuerySet; beginningOfPassWriteIndex: number; endOfPassWriteIndex: number } } { if (!this.s || (this.yalniz && ad !== 'KARE')) return {}; if (ad === 'KARE') { if (this.ad.length > 1920) this.dolu = true; else this.n++; } if (this.dolu || this.ad.length >= 2048) return {}; const i = 2 * (this.ad.push(ad) - 1); return { timestampWrites: { querySet: this.s, beginningOfPassWriteIndex: i, endOfPassWriteIndex: i + 1 } }; },
  /** Yabancı geçişlerin (göz, kıl) ya da bütün karenin süresi: önüne ve ardına boş işaret geçişi. Dönen işlev bitirir. */
  ara(e: GPUCommandEncoder, ad: string): () => void {
    const q = this.yer(ad).timestampWrites; if (!q) return () => {}; e.beginComputePass({ timestampWrites: { querySet: q.querySet, beginningOfPassWriteIndex: q.beginningOfPassWriteIndex } }).end(); return () => e.beginComputePass({ timestampWrites: { querySet: q.querySet, endOfPassWriteIndex: q.endOfPassWriteIndex } }).end();
  },
  async oku(): Promise<Record<string, number>> {
    const { g, s, ad } = this; if (!g || !s || !ad.length) return {}; const n = 2 * ad.length, b = g.d.createBuffer({ size: 8 * n, usage: GPUBufferUsage.QUERY_RESOLVE | GPUBufferUsage.COPY_SRC }), e = g.d.createCommandEncoder(); e.resolveQuerySet(s, 0, n, b, 0); g.d.queue.submit([e.finish()]);
    const v = new BigUint64Array(await g.oku(b)), o: Record<string, number> = {}, K: Record<string, number>[] = []; ad.forEach((a, i) => { const ms = Number(v[2 * i + 1] - v[2 * i]) / 1e6; o[a] = (o[a] ?? 0) + ms; if (a === 'KARE' || !K.length) K.push({}); const k = K[K.length - 1]; k[a] = (k[a] ?? 0) + ms; });
    this.alt = Object.fromEntries(Object.keys(o).map((a) => { const l = K.map((k) => k[a]).filter((x) => x !== undefined).sort((x, y) => x - y); return [a, l[Math.floor(0.1 * l.length)]]; })); s.destroy(); b.destroy(); this.s = null; this.ad = []; return o;
  },
};
/** Yalnız kodda geçen sabitler; iki kez tanımlı `const PI` (yabancı parça) teke iner. */
const SABIT = (o: Record<string, number | string> = {}) => Object.entries(o).map(([k, v]) => `const ${k} = ${v};`).join('\n') + '\n', tekPi = (s: string) => { let n = 0; return s.replace(/const PI\s*=\s*[\d.]+;/g, (m) => (n++ ? '' : m)); };
/** Metnin gerçekten bağladığı örneklenen dokular (kart sınırı: `maxSampledTexturesPerShaderStage`). */
export const dokular = (kod: string, sabit?: Record<string, number | string>): string[] => coz(tekPi(SABIT(sabit) + kod), []).yer.filter((y) => y.tur.texture).map((y) => y.ad);
/** Hat, kodun denetim yanıtı beklenmeden istenir: o yanıtı okuyacak iş parçacığı açılışta saniyelerce başka hesapta olabiliyor, yüzü bekleten en ağır hattın derlenmesi o kadar geç başlıyordu. Kod bozuksa hata yine satırıyla fırlatılır. */
const hatla = async <T>(g: Gpu, kod: string, ad: string, iste: (m: GPUShaderModule) => Promise<T>, /** sıradaki ağırlığı, harf (gpu.ts) */ boy?: number): Promise<T> => {
  if (g.modul !== Gpu.prototype.modul) return iste(await g.modul(kod, ad)); /* yamalı kart (aletler): kararı onun denetimi verir */ await OKUMA.okut(kod.length, ad); g.d.pushErrorScope('validation'); const m = g.d.createShaderModule({ code: kod, label: ad, ...(boy ? { boy } : {}) }); void g.d.popErrorScope().catch(() => null); try { return await iste(m); } catch (e) { await g.modul(kod, ad); throw e; }
};
export class Hesap extends Boru {
  private p!: GPUComputePipeline;
  static async kur(g: Gpu, ad: string, kod: string, sabit?: Record<string, number | string>, giris = 'cs', suzulmez: string[] = [], boy?: number): Promise<Hesap> {
    const c = coz(tekPi(SABIT(sabit) + kod), suzulmez), h = new Hesap(g, ad, c.yer, () => GPUShaderStage.COMPUTE); h.p = await hatla(g, c.kod, ad, (module) => g.d.createComputePipelineAsync({ label: ad, layout: h.duzen, compute: { module, entryPoint: giris } }), boy); return h;
  }
  is(e: GPUCommandEncoder, k: Kaynaklar, x: number, y = 1, z = 1): void { const p = e.beginComputePass({ label: this.ad, ...SAAT.yer(this.ad) }); p.setPipeline(this.p); this.bagla(p, k); p.dispatchWorkgroups(Math.ceil(x), Math.ceil(y), z); p.end(); }
  /** Açık geçişte bir dağıtım. */ gonder(p: GPUComputePassEncoder, k: Kaynaklar, x: number, y: number): void { p.setPipeline(this.p); this.bagla(p, k); p.dispatchWorkgroups(x, y); }
  /** Aynı borunun art arda işleri tek geçişte (aralarında bellek engeli kendiliğinden). */
  dizi(e: GPUCommandEncoder, L: [Kaynaklar, number][]): void { const p = e.beginComputePass({ label: this.ad, ...SAAT.yer(this.ad) }); p.setPipeline(this.p); for (const [k, x] of L) { this.bagla(p, k); p.dispatchWorkgroups(Math.ceil(x)); } p.end(); }
}
/** IŞINIM + ÇIKIŞ, DÖRT PARÇA (kisalt.ts `uvBol`): tek hattın (`uvtek`) yerine geçer, aynı çağrılarla. Harita 128 satırlık bantlarla yürür; her bantta uvA, uvB, uvC ara dokulara, uvSon haritaya yazar. Ara dokular üç tane, U × 128, 32 bit (ikincisi tek kanal): tam sürümde 4,7 MB, hafifte 2,4 (256'lık bantta 12,6 idi; 1440p'de su ile ter birlikteyken çizimin boyundan yiyordu). Daha dar bant her karede daha çok bağlama kümesi ister. */
export class UvBolum extends Hesap {
  static readonly BANT = 128; /** yaş tam 58: uvA öbür yaşların yüz izlerini hesaplar, uvB o yaşta onları okumaz; gönderilmez. Yaşını bildirmeyen araçlarda hep gönderilir. */ elli8 = false; private hat: Hesap[] = []; private ara: GPUTexture[] = []; private en = 0; private readonly yerU = new Map<number, GPUBuffer>();
  /** `boy`: tek hattın metni; parçalar sırada ağır sayılsın (usul açılışta aynı anda az ağır hat). */
  static async bol(g: Gpu, P: readonly string[], sabit: Record<string, number | string>, suzulmez: string[], boy: number): Promise<UvBolum> { const z = new UvBolum(g, 'uvtek', [], () => 0); z.hat = await Promise.all(P.map((k, i) => Hesap.kur(g, ['uvA', 'uvB', 'uvC', 'uvSon'][i], k, sabit, 'cs', [...suzulmez, 'araA0', 'araA1', 'araB0', 'renkUv'], i < 3 ? boy : undefined))); return z; }
  override is(e: GPUCommandEncoder, k: Kaynaklar, x: number): void {
    const { g, hat: [A, B, C, son] } = this, n = 8 * x, cik = k.uvIs === k.uvIs1; if (!cik && k.uvIs !== k.uvIs0) throw new Error('uvtek: hangi harita, belli değil');
    if (n > this.en) { for (const t of this.ara) t.destroy(); this.en = n; this.ara = [0, 1, 2].map((i) => g.doku([n, UvBolum.BANT], i === 1 ? 'r32float' : 'rgba32float', { usage: GPUTextureUsage.STORAGE_BINDING | GPUTextureUsage.TEXTURE_BINDING, label: `uv ara ${i}` })); }
    const [a0, a1, b0] = this.ara, p = e.beginComputePass({ label: this.ad, ...SAAT.yer(this.ad) });
    for (let y = 0; y < n; y += UvBolum.BANT) { const no = 2 * y + +cik; let u = this.yerU.get(no); if (!u) this.yerU.set(no, u = g.duzgun(new Float32Array([+cik, y, 0, 0]))); const q = { ...k, uvIs: u }, Y = Math.ceil(Math.min(UvBolum.BANT, n - y) / 8), X = Math.ceil(x);
      if (!this.elli8) A.gonder(p, { ...q, yaz: a0, yaz2: a1 }, X, Y); B.gonder(p, { ...q, araA0: a0, araA1: a1, yaz: b0 }, X, Y); C.gonder(p, { ...q, araB0: b0, yaz: a0 /* uvB okudu, yeri boş */ }, X, Y); son.gonder(p, { ...q, renkUv: a0 }, X, Y); }
    p.end();
  }
}
export interface CizimAyar { hedef: GPUTextureFormat[]; derinlik?: GPUDepthStencilState; ornek?: number; yuz?: GPUCullMode; tur?: GPUPrimitiveTopology; karisim?: GPUBlendState; vs?: string; fs?: string | null; suzulmez?: string[] }
export class Cizim extends Boru {
  p!: GPURenderPipeline;
  static async kur(g: Gpu, ad: string, kod: string, a: CizimAyar, sabit?: Record<string, number | string>): Promise<Cizim> {
    const c = coz(tekPi(SABIT(sabit) + kod), a.suzulmez ?? []), h = new Cizim(g, ad, c.yer, (t) => (t.storageTexture || t.buffer?.type === 'storage' ? 0 : GPUShaderStage.VERTEX) | GPUShaderStage.FRAGMENT);
    h.p = await hatla(g, c.kod, ad, (module) => g.d.createRenderPipelineAsync({ label: ad, layout: h.duzen, vertex: { module, entryPoint: a.vs ?? 'vs' }, ...(a.fs === null ? {} : { fragment: { module, entryPoint: a.fs ?? 'fs', targets: a.hedef.map((format) => ({ format, ...(a.karisim ? { blend: a.karisim } : {}) })) } }),
      primitive: { topology: a.tur ?? 'triangle-list', cullMode: a.yuz ?? 'none' }, multisample: { count: a.ornek ?? 1 }, ...(a.derinlik ? { depthStencil: a.derinlik } : {}) })); return h;
  }
  kullan(p: GPURenderPassEncoder, k: Kaynaklar): void { p.setPipeline(this.p); this.bagla(p, k); }
  /** Yalnız çok geçişle çizen hatta (parcali.ts `deriParcali`): bütün çizim bu işlevde; `ac` asıl hedefin geçişini açar (`yukle`: öncekinin üstüne, `son`: bir daha açılmayacak). */ ciz?: (e: GPUCommandEncoder, k: Kaynaklar, boy: readonly [number, number], yari: boolean, ac: (yukle: boolean, son: boolean) => GPURenderPassEncoder, damga?: GPURenderPassTimestampWrites) => void; /** ara dokularını siler; `ciz` yeniden kurar */ birak?: () => void;
}
