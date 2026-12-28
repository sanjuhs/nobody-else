/**
 * GÖZ ÇİZİMİ (WebGPU). Çizici bunu içeri alır:
 *   const goz = await Goz.kur(g, kisi);                         // açılış haritaları (işlemcide ~2–3 sn, iki göz), boru hatları
 *   goz.guncelle('L', { … });  goz.ciz(gecis, 'L');              // opak: küre + pınar, derinlik yazar; deriden sonra
 *   goz.cizSivi(gecis, 'L');                                    // saydam sıvı şeridi: en son (kirpikten sonra)
 * Hedefler: 0 rgba16float doğrusal ışıma (ön çarpımlı), 1 rg16float hareket (uv, şimdiki − önceki), derinlik (küçük = yakın, `less`).
 * Dünya metre, iç hesap yuva uzayında mm. Işık listesi, kapak eğrileri ve bakış dışarıdan gelir; uydurulan yalnız haritalardır.
 */
import type { Gpu } from '../ortak/gpu.ts';
import { ADAM, type Kisi } from '../sozlesme/kisi.ts';
import { gozKisi, yasSayi, type GozKisi } from './kisilik.ts';
import { haritaKur, type Harita } from './harita.ts';
import { egriPaket, PAKET_N, pinarAg, rafAg, siviAg, type Ag, type Egri } from './kapak.ts';
import { KHARITA, kirpikEgim, kirpikHarita, type Kirpik } from './kirpik.ts';
import { KOSTIK } from './kostik.ts';
import { ilkGoz } from './ilk.ts';
import { cik, nok, type V3 } from './olcu.ts';
import { erisilen } from '../cizici/buda.ts';
import kaynak from './goz.wgsl?raw';

export type Yan = 'L' | 'R';
export type Don = [V3, V3, V3];
/** Dikdörtgen ışık, dünya (m): merkez, iki yarım kenar, ortasının ışıması (pozlanmış, doğrusal sRGB). Kenarı 0,65; ortalaması 0,76 katı. */
export interface Isik { merkez: V3; a: V3; b: V3; renk: V3; /** Yansımada kenarın yumuşaklığı (yarım kenarın payı). */ yumusak?: number; /** Yansımadaki payı (dolguda 0,12: göz bebeği siyah kalsın). */ yansi?: number; /** Başın geri kalanının (burun, kaş) gözde bıraktığı görünürlük, 0–1; kapak gölgesi buna girmez, onu göz kendisi hesaplar. */ acik?: number }
export interface GozGirdi {
  /** Küre merkezi (m) ve başın dönmesi (yuva → dünya sütunları). */ merkez: V3; bas?: Don;
  /** Dünya (m) → kırpma uzayı, sütun önce: titretmeli, titretmesiz, önceki kare (önceki baş yeri `merkezOnceki`, `basOnceki`). */ gor: Float32Array; gorDuz?: Float32Array; gorOnceki?: Float32Array; merkezOnceki?: V3; basOnceki?: Don;
  kamera: V3; /** Bir pikselin açısı, radyan. */ pikselAci: number;
  /** Göz uzayı → yuva (bakis.ts `gozDon`), şimdi ve önceki kare. */ don: Don; donOnceki?: Don; /** Göz bebeği yarıçapı, mm. */ rp: number; rpOnceki?: number;
  egri: Egri; kirpik: Kirpik[]; /** 0–1 */ islak?: number; isiklar: Isik[]; ortam: { ust: V3; on: V3; alt: V3 }; /** Kapak derisinin ortalama ışıması. */ deri: V3; /** Göz bebeğinin dibinden dönen çok sönük ışığın çarpanı (1 = stüdyo). */ pozlama?: number; /** Sınama kipi: R = göz bebeği değil, G = ak örtüsü; 2 = akın ışıksız rengi. */ maske?: boolean | 2;
}
type Goz1 = { veri: GPUBuffer; kume: GPUBindGroup; kirpik: GPUTexture; /** haritanın kurulduğu ıslaklık */ islak: number; /** pınarın kurulduğu köşe ve bakış */ iz: number[]; aglar: { sivi: AgT; pinar: AgT; raf: AgT | null } | null };
/** `o`: önceki karedeki yer; `bas`: ilk üçgen numarası. */
export type AgT = { p: GPUBuffer; n: GPUBuffer; e: GPUBuffer; o: GPUBuffer; u: GPUBuffer; bas: number; say: number };
export const gozKod = (kume = 0): string => kaynak.replaceAll('@group(GOZ)', `@group(${kume})`);
export const AG_KOSE: GPUVertexBufferLayout[] = [{ arrayStride: 12, attributes: [{ shaderLocation: 0, offset: 0, format: 'float32x3' }] }, { arrayStride: 12, attributes: [{ shaderLocation: 1, offset: 0, format: 'float32x3' }] }, { arrayStride: 16, attributes: [{ shaderLocation: 2, offset: 0, format: 'float32x4' }] }, { arrayStride: 12, attributes: [{ shaderLocation: 3, offset: 0, format: 'float32x3' }] }];
export const agTampon = (g: Gpu, a: Ag): AgT => { const V = GPUBufferUsage.VERTEX | GPUBufferUsage.COPY_DST; const p = g.tampon(a.konum, V); return { p, n: g.tampon(a.normal, V), e: g.tampon(a.ek, V), o: p, bas: 0, u: g.tampon(a.ucgen, GPUBufferUsage.INDEX | GPUBufferUsage.COPY_DST), say: a.ucgen.length }; };
export const agCiz = (r: GPURenderPassEncoder, a: AgT): void => { r.setVertexBuffer(0, a.p); r.setVertexBuffer(1, a.n); r.setVertexBuffer(2, a.e); r.setVertexBuffer(3, a.o); r.setIndexBuffer(a.u, 'uint32'); r.drawIndexed(a.say, 1, a.bas); };
export const agSil = (a: AgT): void => { for (const b of [a.p, a.n, a.e, a.u]) b.destroy(); };
const DUZ: Don = [[1, 0, 0], [0, 1, 0], [0, 0, 1]];
/** gor(dünya m) · (merkez + bas · yuva mm / 1000), sütun önce. */
export function yuvaGor(gor: Float32Array, m: V3, bas: Don): Float32Array { const k = new Float32Array(16), M = [...bas.map((c) => [c[0] / 1000, c[1] / 1000, c[2] / 1000, 0]), [...m, 1]]; for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) for (let i = 0; i < 4; i++) k[c * 4 + r] += gor[i * 4 + r] * M[c][i]; return k; }

type Sirala = <T>(f: () => Promise<T>) => Promise<T>;
export class Goz {
  private g: Gpu; private boru: Record<'kure' | 'pinar' | 'sivi' | 'raf', GPURenderPipeline> | null; /** Dört çizim hattı gelince çözülür (`hatSonra`); o ana dek göz çizilmez. */ hatlar!: Promise<void>; private goz: Record<Yan, Goz1>;
  private constructor(g: Gpu, boru: Goz['boru'], goz: Goz['goz']) { this.g = g; this.boru = boru; this.goz = goz; }
  static async kur(g: Gpu, kisi: Pick<Kisi, 'tohum'> & Partial<Kisi> & { goz?: Partial<GozKisi> }, bicim: { /** Önceden (işçide) kurulmuş haritalar: `haritaKur`; söz de olur: gölgelendiriciler onu beklemeden derlenir. */ harita?: Harita | Promise<Harita>; renk?: GPUTextureFormat; hareket?: GPUTextureFormat; derinlik?: GPUTextureFormat; /** Ters derinlik (yakın 1). */ ters?: boolean; /** İlk görüntü çabuk derlenen hatlarla (ilk.ts); asılları `tam()` getirir. */ ilk?: boolean; /** Çizim hatlarını beklemeden döner: açılışta sahne onlar derlenirken kurulur, perde `hatlar` çözülmeden açılmaz. */ hatSonra?: boolean } = {}): Promise<Goz> {
    const K = gozKisi({ ...ADAM, ...kisi }), d = g.d, D = GPUTextureUsage.TEXTURE_BINDING | GPUTextureUsage.COPY_DST;
    const yukle = (format: GPUTextureFormat, bayt: number, k: { v: AllowSharedBufferSource; w: number; h: number }[][]): GPUTexture => { const t = d.createTexture({ size: [k[0][0].w, k[0][0].h, k.length], format, usage: D, mipLevelCount: k[0].length }); k.forEach((b, z) => b.forEach((x, l) => d.queue.writeTexture({ texture: t, mipLevel: l, origin: [0, 0, z] }, x.v, { bytesPerRow: x.w * bayt }, [x.w, x.h]))); return t; };
    const S: GPUSamplerDescriptor = { magFilter: 'linear', minFilter: 'linear', mipmapFilter: 'linear', maxAnisotropy: 8 }, sar = d.createSampler({ ...S, addressModeU: 'repeat' }), ken = d.createSampler(S), F = GPUShaderStage.FRAGMENT, doku = (binding: number, viewDimension: GPUTextureViewDimension): GPUBindGroupLayoutEntry => ({ binding, visibility: F, texture: { viewDimension } });
    const duzen = d.createBindGroupLayout({ entries: [{ binding: 0, visibility: F | GPUShaderStage.VERTEX, buffer: {} }, { binding: 1, visibility: F, sampler: {} }, { binding: 2, visibility: F, sampler: {} }, doku(3, '2d-array'), doku(4, '2d-array'), doku(5, '2d-array'), doku(6, '3d'), doku(7, '2d'), doku(8, '2d-array')] }), layout = d.createPipelineLayout({ bindGroupLayouts: [duzen] });
    const hedef = (kar: boolean): GPUColorTargetState[] => [{ format: bicim.renk ?? 'rgba16float', ...(kar ? { blend: { color: { srcFactor: 'one', dstFactor: 'one-minus-src-alpha' }, alpha: { srcFactor: 'one', dstFactor: 'one-minus-src-alpha' } } as GPUBlendState } : {}) }, { format: bicim.hareket ?? 'rg16float', writeMask: kar ? 0 : 15 }];
    const boru = async (modul: (giris: string[]) => Promise<GPUShaderModule>, kose: string, parca: string, agli: boolean, kar = false, yaz = !kar, one = 0): Promise<GPURenderPipeline> => { const m = await modul([kose, parca]); return d.createRenderPipelineAsync({ label: `goz ${parca}`, layout, vertex: { module: m, entryPoint: kose, buffers: agli ? AG_KOSE : [] }, fragment: { module: m, entryPoint: parca, targets: hedef(kar) }, primitive: { topology: 'triangle-list', cullMode: 'none' }, depthStencil: { format: bicim.derinlik ?? 'depth32float', depthCompare: bicim.ters ? 'greater' : 'less', depthWriteEnabled: yaz, depthBias: bicim.ters ? one : -one } }); };
    const borular = (q: Parameters<typeof boru>[0], sirala: Sirala = (f) => f()): Promise<NonNullable<Goz['boru']>> => Promise.all([sirala(() => boru(q, 'gozKose', 'gozParca', false)), sirala(() => boru(q, 'agKose', 'pinarParca', true, true, true)), sirala(() => boru(q, 'agKose', 'siviParca', true, true)), sirala(() => boru(q, 'rafKose', 'rafParca', true, true))]).then(([kure, pinar, sivi, raf]) => ({ kure, pinar, sivi, raf })), asil = (kod = gozKod(0), ad = 'goz', sirala?: Sirala) => { let m: Promise<GPUShaderModule> | undefined; /* metin de sırasında okunur */ return borular(() => (m ??= g.modul(kod, ad)), sirala); }; // raf ağın yuvarlak kenarının önünde sayılır: pay `rafKose`de, yerine göre
    let hafif = false; const boruP = (async () => { if (bicim.ilk) try { const k = ilkGoz(gozKod(0)), B = await borular((giris) => g.modul(erisilen(k, giris), 'goz ilk')); hafif = true; return B; } catch (e) { console.warn('ilk görüntünün göz hatları kurulmadı, asılları bekleniyor', e); } return asil(); })(); boruP.catch(() => {}); const har = await (bicim.harita ?? haritaKur(kisi.tohum, undefined, K.iris)), I = [har.L.iris, har.R.iris], V = [har.L.damar, har.R.damar];
    const renk = yukle('rgba8unorm-srgb', 4, I.map((i) => i.renk)), yuk = yukle('r16float', 2, I.map((i) => i.yukseklik)), damar = yukle('r8unorm', 1, V.map((q) => q.keskin)), damar2 = yukle('rgba8unorm', 4, V.map((q) => q.yumusak)), kos = d.createTexture({ size: [KOSTIK.n, KOSTIK.n, KOSTIK.aci], dimension: '3d', format: 'rgba16float', usage: D });
    d.queue.writeTexture({ texture: kos }, Float16Array.from(har.kostik), { bytesPerRow: KOSTIK.n * 8, rowsPerImage: KOSTIK.n }, [KOSTIK.n, KOSTIK.n, KOSTIK.aci]);
    const B = bicim.hatSonra ? null : await boruP;
    const tek = (): Goz1 => { const veri = g.tampon(VERI * 4, GPUBufferUsage.UNIFORM | GPUBufferUsage.STORAGE | GPUBufferUsage.COPY_DST | GPUBufferUsage.COPY_SRC), kirpik = d.createTexture({ size: [KHARITA.w, KHARITA.h], format: 'rg8unorm', usage: D, mipLevelCount: Math.floor(Math.log2(KHARITA.w)) + 1 }); return { veri, kirpik, islak: NaN, iz: [], aglar: null, kume: d.createBindGroup({ layout: duzen, entries: [{ binding: 0, resource: { buffer: veri } }, { binding: 1, resource: sar }, { binding: 2, resource: ken }, ...[renk, yuk, damar].map((t, i) => ({ binding: 3 + i, resource: t.createView({ dimension: '2d-array' }) })), { binding: 6, resource: kos.createView() }, { binding: 7, resource: kirpik.createView() }, { binding: 8, resource: damar2.createView({ dimension: '2d-array' }) }] }) }; };
    const z = new Goz(g, B, { L: tek(), R: tek() }); z.hatlar = boruP.then((b) => { z.boru ??= b; }); z.hatlar.catch(() => {}); z.tam = async (sirala) => { await boruP; if (!hafif) return () => {}; const A = await asil(undefined, undefined, sirala); return () => { z.boru = A; hafif = false; }; }; z.asil = () => !hafif; z.k = K; z.taze = async (kod) => { z.boru = await asil(kod.replaceAll('@group(GOZ)', '@group(0)'), 'goz taze'); }; z.yasla(kisi.yas ?? ADAM.yas); return z;
  }
  /** Yalnız canlı ölçü oturumu: goz.wgsl diskten yeniden. */ taze?: (kod: string) => Promise<void>;
  /** Hafif hatların asıllarını derler; dönen işlev o an, tek karede yerine koyar. `sirala`: hattı derleyicinin sırasına koyan (`Cizici.sirala`). */ tam!: (sirala?: Sirala) => Promise<() => void>; /** Hafif hatların yerinde asılları var mı (hafifi yalnız 58'i çizer). */ asil!: () => boolean;
  private k!: GozKisi; private kisiV = new Float32Array(20); private kose: Record<Yan, [number, number]> = { L: [-15.5, 12.8], R: [-15.5, 12.8] };
  /** Kişi kaydı + bu gözün iki köşesi (kapak eğrisinin uçları): pınar, zar ve dış köşe renkleri biçimle kayar. */
  private kisiSayi(yan: Yan, egri?: Egri): Float32Array<ArrayBuffer> { if (egri) { const a = egri.ustOn[0][0], b = egri.ustOn[egri.ustOn.length - 1][0], y = a < 0 ? 1 : -1; this.kose[yan] = [a * y, b * y]; } const v = this.kisiV.slice(), k = this.koseKay[yan]; v.set([this.kose[yan][0] + k[0], this.kose[yan][1] + k[1]], 14); return v; }
  /** Canlı yaş: iki köşenin x'inin 58'dekinden farkı, mm (`yasla`dan önce). */ koseKay: Record<Yan, readonly [number, number]> = { L: [0, 0], R: [0, 0] };
  private kisiYaz(yan: Yan, egri?: Egri): void { this.g.d.queue.writeBuffer(this.goz[yan].veri, 4 * (VERI - 20), this.kisiSayi(yan, egri)); }
  /** Yaş kaydırıcısı: ak, damar, arcus, limbus (harita kurulmaz). Göz bebeğini `Bakis.yasla` küçültür. */
  yasla(yas: number): void { this.kisiV.set(yasSayi(this.k, yas)); this.kisiYaz('L'); this.kisiYaz('R'); }
  /** Kapak ya da kirpik değiştiyse `agYenile` true (varsayılan); yalnız kamera / titretme değişince false ver. */
  guncelle(yan: Yan, s: GozGirdi, agYenile = true): void {
    const q = this.goz[yan], v = new Float32Array(VERI), bas = s.bas ?? DUZ, yer = (p: V3): V3 => { const k = cik(p, s.merkez); return [nok(bas[0], k) * 1000, nok(bas[1], k) * 1000, nok(bas[2], k) * 1000]; }, yon = (p: V3): V3 => [nok(bas[0], p) * 1000, nok(bas[1], p) * 1000, nok(bas[2], p) * 1000];
    if (agYenile || !q.aglar) this.ag(yan, s.egri, s.kirpik, s.islak ?? 0, s.don);
    v.set(yuvaGor(s.gor, s.merkez, bas), 0); v.set(yuvaGor(s.gorDuz ?? s.gor, s.merkez, bas), 16); v.set(yuvaGor(s.gorOnceki ?? s.gorDuz ?? s.gor, s.merkezOnceki ?? s.merkez, s.basOnceki ?? bas), 32); v.set([...yer(s.kamera), s.pikselAci], 48);
    s.don.forEach((c, i) => v.set(c, 52 + i * 4)); (s.donOnceki ?? s.don).forEach((c, i) => v.set(c, 64 + i * 4)); v.set([s.rp, s.rpOnceki ?? s.rp, s.islak ?? 0, yan === 'L' ? 0 : 1], 76); v.set(this.egim[yan], 80); v.set([Math.min(4, s.isiklar.length), yan === 'L' ? 1 : -1, s.pozlama ?? 1, Number(s.maske ?? 0)], 84);
    v.set(s.ortam.ust, 88); v.set(s.ortam.on, 92); v.set(s.ortam.alt, 96); v.set(s.deri, 100); s.isiklar.slice(0, 4).forEach((l, i) => { const o = 104 + i * 16; v.set([...yer(l.merkez), 0], o); for (let k = 0; k < 96; k++) v[DIS + 4 * k + i] = l.acik ?? 1; v.set(yon(l.a), o + 4); v[o + 7] = l.yansi ?? 1; v.set(yon(l.b), o + 8); v.set([...l.renk, l.yumusak ?? 0.02], o + 12); }); v.set(egriPaket(s.egri), 168); v.set(this.kisiSayi(yan, s.egri), VERI - 20); this.g.d.queue.writeBuffer(q.veri, 0, v);
  }
  /** Kapağa bağlı parçalar: kirpik perdesi (yansıma ve gölgede), sıvı şeridi, pınar; `raf`: ağın ıslak kenarına örtü (başa takılıyken). */
  ag(yan: Yan, egri: Egri, kirpik: Kirpik[], islak: number, don: Don, raf = false): number[] {
    const q = this.goz[yan], egim = kirpikEgim(kirpik, egri); if (!(Math.abs(q.islak - islak) < 0.04)) { q.islak = islak; kirpikHarita(kirpik, egri).harita.forEach((h, l) => this.g.d.queue.writeTexture({ texture: q.kirpik, mipLevel: l }, h.v, { bytesPerRow: h.w * 2 }, [h.w, h.h])); } this.egim[yan] = egim;
    // Pınar yalnız köşe 0,03 mm ya da göz 0,5° kaydıysa yeniden (2 ms).
    const iz = [...egri.ustOn[0], egri.ustOn[5][2], egri.altOn[5][2], ...don[2].map((v) => v * 3.5)], pinar = q.aglar && iz.every((v, i) => Math.abs(v - q.iz[i]) < 0.03) ? q.aglar.pinar : agTampon(this.g, pinarAg(egri, don)); if (q.aglar?.pinar !== pinar) q.iz = iz;
    if (q.aglar) { agSil(q.aglar.sivi); if (q.aglar.pinar !== pinar) agSil(q.aglar.pinar); if (q.aglar.raf) agSil(q.aglar.raf); } q.aglar = { sivi: agTampon(this.g, siviAg(egri, 0.30 + 0.25 * islak, don)), pinar, raf: raf ? agTampon(this.g, rafAg(egri, don)) : null }; return egim;
  }
  /** Ağları karttan alır (kapak_kart.ts): sahibi odur, burada silinmez. */ agBagla(yan: Yan, a: { sivi: AgT; pinar: AgT; raf: AgT }): void { this.goz[yan].aglar = a; }
  /** Yansıma ve gölgedeki kirpik perdesi: haritası (yalnız ıslaklıkla değişir). */ perde(yan: Yan, egri: Egri, kirpik: Kirpik[]): void { this.kisiYaz(yan, egri); kirpikHarita(kirpik, egri).harita.forEach((h, l) => this.g.d.queue.writeTexture({ texture: this.goz[yan].kirpik, mipLevel: l }, h.v, { bytesPerRow: h.w * 2 }, [h.w, h.h])); }
  /** GzVeri tamponu (düzen: goz.wgsl): başa takılıyken işlemci `veriYaz`, gerisini ekran kartı doldurur (ek.ts). */ veri(yan: Yan): GPUBuffer { return this.goz[yan].veri; }
  private egim: Record<Yan, number[]> = { L: [0, 0, 0, 0], R: [0, 0, 0, 0] };
  ciz(r: GPURenderPassEncoder, yan: Yan): void { const q = this.goz[yan], { boru } = this; if (!boru) return; r.setBindGroup(0, q.kume); r.setPipeline(boru.kure); r.draw(48 * 24 * 6); if (q.aglar) { r.setPipeline(boru.pinar); agCiz(r, q.aglar.pinar); if (q.aglar.raf) { r.setPipeline(boru.raf); agCiz(r, q.aglar.raf); } } }
  cizSivi(r: GPURenderPassEncoder, yan: Yan): void { const q = this.goz[yan]; if (!q.aglar || !this.boru) return; r.setBindGroup(0, q.kume); r.setPipeline(this.boru.sivi); agCiz(r, q.aglar.sivi); }
}
const DIS = 168 + PAKET_N * 8; /** GzVeri, 32 bitlik sözcük sayısı; son 20'si kişi ve yaş (kisilik.ts `yasSayi`). */ export const VERI = DIS + 4 * 96 + 20;
