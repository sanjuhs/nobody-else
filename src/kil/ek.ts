/**
 * `cizici`ye takılan kıl geçişi (onun `Ek` arayüzü, 'ust': TAA'dan sonra; portre kipinde her birikim karesinde, aynı titretme ve mercek noktasıyla).
 *   const ek = await kilEki(g, kafa, kisi, TEMEL);  // TEMEL: src/cizici/temel.wgsl?raw — Sahne / Isik / Gorunum kayıtları oradan okunur
 *   Cizici.kur(g, kafa, kisi, { ekler: { gecis: [ek], kilT: ek.kil.deri.tau, kilK: ek.kil.deri.kok } });
 * Kamera ve ışıklar kartta `Sahne` tamponundan alınır; başın gölgesi ışık görünümü atlasından.
 */
import LASH from '../person/lash.wgsl?raw';
import type { Bag, Gpu } from '../ortak/gpu.ts';
import type { Kafa } from '../sozlesme/kafa.ts';
import type { Kisi } from '../sozlesme/kisi.ts';
import { YUK } from '../ortak/yuk.ts';
import { Kil } from './kil.ts';
import KILW from './kil.wgsl?raw';
import { TUR } from './kok.ts'; import { hairShadow } from '../person/hair/shadow.ts';

const YAKIN = 0.05; // cizici izdusum(): ters derinlik, yakın düzlem
const HAZIR = (yapi: string) => /* wgsl */ `
${yapi}
struct Kose { p: vec3f, _a: f32, n: vec3f, _b: f32, tu: vec3f, _c: f32, tv: vec3f, _d: f32 }
@group(0) @binding(0) var<uniform> S: cSahne;
@group(0) @binding(1) var<storage, read_write> K: array<vec4f, 24>;
@group(0) @binding(4) var<storage, read> kose: array<Kose>;
@group(0) @binding(5) var<storage, read_write> konum: array<f32>;
@group(0) @binding(6) var<storage, read_write> normal: array<f32>;
@group(0) @binding(7) var<uniform> sayi: vec4u; // tel, parça, nokta, köşe
@group(0) @binding(8) var<uniform> durus: mat4x4f;
fn cephe(a: f32, b: f32, d: f32) -> f32 { let x = a / d; let y = b / d; let p = sqrt(1.0 + x * x); let q = sqrt(1.0 + y * y); return 2.0 * ((x / p) * atan(y / p) + (y / q) * atan(x / q)); }
@compute @workgroup_size(1) fn kareYaz() {
  let X = vec3f(S.vp[0].x, S.vp[1].x, S.vp[2].x); let Y = vec3f(S.vp[0].y, S.vp[1].y, S.vp[2].y); let W = S.ekran.x; let H = S.ekran.y; let a = dot(X, S.sag); let odak = 0.5 * W * a;
  K[0] = vec4f(S.goz, odak); K[1] = vec4f(S.sag, W); K[2] = vec4f(S.ust, H); K[3] = vec4f(S.ileri, -dot(S.goz, S.ileri) - 0.23); K[4] = bitcast<vec4f>(vec4u(sayi.xyz, 3u)); K[5] = vec4f(0.381, 0.22, 0.159, 1000.0 * length(S.goz) / odak);
  K[6] = vec4f(0.5 * W * (1.0 + dot(X, S.ileri)), 0.5 * H * (1.0 - dot(Y, S.ileri)), 0.4 * f32(sayi.w >> 24u) / 255.0 /* tüyün gençlik payı, fener yanarken (o zaman isiklar[3] fenerin) */, select(1.25, 1.0, S.portre > 0.5)); for (var i = 7; i < 16; i++) { K[i] = vec4f(0.0); } K[7] = vec4f(3.5449 * S.fon * vec3f(0.0235, 0.02355, 0.02385), 0.0); K[9] = vec4f(S.fon / 0.488603 * -vec3f(0.0066, 0.0077, 0.0098), 0.0); // cizici oda()nın ilk iki basamağı: ön yarı ılık ve koyu, arka (fon) yarı serin ve aydınlık
  for (var i = 0; i < 3; i++) { let l = S.isik[i]; let r = length(l.m); let u = length(l.u); let v = length(l.v); K[16 + 2 * i] = vec4f(l.m, (u * u + v * v) / (6.0 * r * r)); K[17 + 2 * i] = vec4f(l.L * (0.65 * cephe(u, v, r) + 0.35 * cephe(0.55 * u, 0.55 * v, r)), r * r); }
  for (var i = 0; i < 9; i++) { K[7 + i].w = durus[i / 3][i % 3]; } K[22] = vec4f(durus[3].xyz, f32(sayi.w >> 24u) / 255.0); // başın duruşu: kil.wgsl durus(); w: gençlik (yanak tüyü bal rengi, kısa). K[7..15].w duruşundur, oraya yazılan silinir
}
@compute @workgroup_size(64) fn koseYaz(@builtin(global_invocation_id) g: vec3u) { let i = g.x; if (i >= (sayi.w & 0xffffffu)) { return; } let k = kose[i]; for (var a = 0u; a < 3u; a++) { konum[3u * i + a] = k.p[a]; normal[3u * i + a] = k.n[a]; } }`;
/** Kıl düşen 8×8 karolar çizicinin renk ve derinlik dokularına geri konur (alan derinliği kılı görsün). */
const GERI = /* wgsl */ `
@group(0) @binding(0) var renk: texture_2d<f32>; @group(0) @binding(1) var dz: texture_2d<u32>; @group(0) @binding(2) var<storage, read> liste: array<u32>;
@vertex fn vs(@builtin(vertex_index) i: u32, @builtin(instance_index) k: u32) -> @builtin(position) vec4f { let b = vec2f(textureDimensions(renk)); let en = (textureDimensions(renk).x + 7u) / 8u; let n = liste[k] & 0x7fffffffu; let c = vec2u(select(0u, 1u, i == 1u || i == 3u || i == 5u), select(0u, 1u, i == 2u || i == 4u || i == 5u)); let p = min(8.0 * vec2f(vec2u(n % en, n / en) + c), b) / b; return vec4f(2.0 * p.x - 1.0, 1.0 - 2.0 * p.y, 0.5, 1.0); }
struct Cik { @location(0) c: vec4f, @builtin(frag_depth) z: f32 }
@fragment fn fs(@builtin(position) p: vec4f) -> Cik { let q = vec2i(p.xy); return Cik(textureLoad(renk, q, 0), bitcast<f32>(textureLoad(dz, q, 0).x)); }`;
/** Işık karesinin en çok 8 noktasından görünürlük; tel kökün 0,8 mm üstünde sayılır. */
const GOR = (yapi: string) => /* wgsl */ `
${yapi}
@group(1) @binding(0) var<uniform> cS: cSahne;
@group(1) @binding(1) var cAtlas: texture_depth_2d;
@group(1) @binding(2) var cOrnK: sampler_comparison;
fn gor(l: u32, p: vec3f, N: vec3f, w: vec3f) -> f32 {
  let c = dot(N, w); if (c < -0.45) { return 0.0; } let n = u32(cS.isik[l].adet); let b = u32(cS.isik[l].ilk); let ad = max(n / 8u, 1u); var t = 0.0; var s = 0.0; let P = p + N * 8e-4;
  for (var i = 0u; i < n; i += ad) { let g = cS.g[b + i]; let q = P - g.s; let z = dot(q, g.f); let e = vec2f(dot(q, g.x), dot(q, g.y)) / z; let u = g.karo.xy + g.karo.zw * (vec2f(e.x, -e.y) * 0.5 + 0.5); t += textureSampleCompareLevel(cAtlas, cOrnK, u, (z - g.yakin) / g.boy - 0.0005 / g.boy); s += 1.0; } return t / s;
}
/** Long hair: how much of lamp l arrives at p. The shadow map holds the first strand (or skin) the lamp meets; what lies between that and p dims it, see long.wgsl LONG_LOSS. */
fn hairLight(l: u32, p: vec3f, w: vec3f, loss: vec4f, seed: u32) -> vec4f {
  let n = u32(cS.isik[l].adet); let b = u32(cS.isik[l].ilk); let ad = max(n / 6u, 1u); var t = vec4f(0.0); var s = 0.0; let size = vec2f(textureDimensions(cAtlas));
  for (var i = seed % ad; i < n; i += ad) { let g = cS.g[b + i]; let q = p - g.s; let z = dot(q, g.f); let e = vec2f(dot(q, g.x), dot(q, g.y)) / z; s += 1.0; if (any(abs(e) > vec2f(0.99))) { t += vec4f(1.0); continue; }
    let u = g.karo.xy + g.karo.zw * (vec2f(e.x, -e.y) * 0.5 + 0.5); let d = ((z - g.yakin) / g.boy - textureLoad(cAtlas, vec2i(u * size), 0)) * g.boy * 1000.0; t += exp(-loss * max(d - 0.8, 0.0)); }
  return t / s;
}`;

/** KİRPİK GÖLGESİ: üst ve alt kirpik, çizicinin ışık görünümü atlasına ince şerit olarak yazılır; deri çizildikten sonra, gözden önce ('opak' sırasının başı). Deri kirpik gölgesini zaten `yaz` izinden alır: iki kez sayılmaz.
 * Bütün görünümler tek çizimde: örnek = görünüm × kirpik. Kirpik (0,07 mm) atlas gözünden (~0,5 mm) incedir: göz merkezini kapsadığı kadar düşer, 16 kayan görünümün ortalaması doğru payı verir. */
/** Kirpiğin yönü gölgede de aynı işlevden. */ const KIRPIKYON = [/fn rast\(.*/, /fn kirpikYon\([\s\S]*?\n\}/].map((r) => r.exec(KILW)![0]).join('\n') + '\n' + LASH;
const ATLAS = (yapi: string) => /* wgsl */ `
${yapi}
struct Kose { p: vec3f, _a: f32, n: vec3f, _b: f32, tu: vec3f, _c: f32, tv: vec3f, _d: f32 }
struct Tel { ucgen: u32, agirlik: u32, yon: u32, aci: u32, boy: u32, egri: u32, pigment: u32, tur: u32, ilk: u32, alan: u32, sira: u32, kume: u32 }
@group(0) @binding(0) var<uniform> S: cSahne;
@group(0) @binding(1) var<storage, read> kose: array<Kose>;
@group(0) @binding(2) var<storage, read> teller: array<Tel>;
@group(0) @binding(3) var<storage, read> ucgen: array<u32>;
@group(0) @binding(4) var<uniform> sayi: vec4u; // ilk kirpik, kirpik sayısı
@group(0) @binding(5) var<uniform> durus: mat4x4f;
${KIRPIKYON}
const PARCA = 6u;
@vertex fn vs(@builtin(vertex_index) v: u32, @builtin(instance_index) o: u32) -> @builtin(position) vec4f {
  let gn = o / sayi.y; if (gn >= u32(S.isik[2].ilk + S.isik[2].adet)) { return vec4f(0, 0, 0, 1); } let g = S.g[gn]; let q = teller[sayi.x + o % sayi.y]; let A = kose[ucgen[3u * q.ucgen]]; let B = kose[ucgen[3u * q.ucgen + 1u]]; let C = kose[ucgen[3u * q.ucgen + 2u]];
  let b = unpack2x16unorm(q.agirlik); let e1 = B.p - A.p; let e2 = C.p - A.p; let N = normalize((1.0 - b.x - b.y) * A.n + b.x * B.n + b.y * C.n); let y = unpack2x16snorm(q.yon); var h = y.x * e1 + y.y * e2; h = normalize(h - dot(h, N) * N); let kok = A.p + b.x * e1 + b.y * e2;
  let a = unpack2x16float(q.aci).x; let BR = unpack2x16float(q.boy); let E = unpack2x16float(q.egri); var T0 = cos(a) * h + sin(a) * N; var KK = E.x * (-sin(a) * h + cos(a) * N) + E.y * cross(N, h); { let S = unpack2x16float(q.alan); if (S.x < 0.0) { let q_ = kirpikYon(-S.x, durus, kok, (q.tur & 255u) == 4u, sayi.x + o % sayi.y, max(BR.x * 1e-3, 1e-3), T0, KK, S.y); T0 = q_[0]; KK = q_[1]; } } let k = max(length(KK), 1e-3); let U = KK / k;
  let j = v % 6u; let t = f32(v / 6u + select(0u, 1u, j == 1u || j == 3u || j == 5u)) / f32(PARCA); let yan = select(-1.0, 1.0, j == 2u || j == 4u || j == 5u); let s = BR.x * 1e-3 * t; let P = kok + sin(k * s) / k * T0 + (1.0 - cos(k * s)) / k * U; let T = cos(k * s) * T0 + sin(k * s) * U; let r = BR.y * 1e-6 * (1.0 - 0.82 * pow(t, 1.8));
  let d = P + yan * r * normalize(cross(T, g.s - P)) - g.s; let z = dot(d, g.f); let e = vec2f(dot(d, g.x), dot(d, g.y)) / z; let u = g.karo.xy + g.karo.zw * (vec2f(e.x, -e.y) * 0.5 + 0.5); return vec4f(2.0 * u.x - 1.0, 1.0 - 2.0 * u.y, (z - g.yakin) / g.boy, 1.0);
}`;
/** `cizici`deki `Ek` ile yapısal olarak aynı. */
export interface KilEk { sirasi: 'ust'; kil: Kil; takildi(z: { k: Record<string, Bag> }): void; /** Kirpiği gölge atlasına yazan ikinci ek: `gecis` listesinde gözden ÖNCE durur. Göz takılı değilken eklenmez ('opak' ek varsa çizici kendi yedek gözünü çizmez). */ golge: { sirasi: 'opak'; ciz(e: GPUCommandEncoder, h: unknown, sahne: GPUBuffer, kaynak: Record<string, Bag>): void }; /** Long hair in the lamps' shadow maps, see `Ek` in cizici.ts. */ lampsBefore(e: GPUCommandEncoder, k: Record<string, Bag>): void; lampsDraw(p: GPURenderPassEncoder, view: number, sahne: GPUBuffer): void; ciz(e: GPUCommandEncoder, h: { boy: [number, number] }, sahne: GPUBuffer, kaynak: Record<string, Bag>): void }
const YAPI = (temel: string): string => { const y = [...temel.matchAll(/struct (Isik|Gorunum|Sahne) \{[^}]*\}/g)].map((m) => m[0]).join('\n').replace(/\b(Isik|Gorunum|Sahne)\b/g, 'c$1'); if (!/cSahne \{/.test(y)) throw new Error('kilEki: temel.wgsl içinde Sahne yok'); return y; };
/** Kılın hatları teller beklenmeden derlenmeye başlar (`kilEki` aynılarını hazır bulur). */ export const kilOnden = (g: Gpu, temel: string): Promise<unknown> => Kil.hatlar(g, { yakin: YAKIN, gor: { wgsl: GOR(YAPI(temel)) } });
export async function kilEki(g: Gpu, kafa: Kafa, kisi: Kisi, temel: string): Promise<KilEk> {
  const yapi = YAPI(temel);
  let sahne: GPUBuffer | null = null, kay: Record<string, Bag> = {}; const kil = await Kil.kur(g, kafa, kisi, { yakin: YAKIN, gor: { wgsl: GOR(yapi), kaynak: () => ({ 0: sahne!, 1: kay.atlas, 2: kay.ornK }) } });
  const m = await g.modul(HAZIR(yapi), 'kıl hazır'), [kareYaz, koseYaz] = await Promise.all(['kareYaz', 'koseYaz'].map((a) => g.boru(m, a))), mg = await g.modul(GERI, 'kıl geri'), nd = kafa.konum.length / 3, T = kil.teller;
  const geri = await g.d.createRenderPipelineAsync({ layout: 'auto', vertex: { module: mg }, fragment: { module: mg, targets: [{ format: 'rgba16float' }] }, depthStencil: { format: 'depth32float', depthCompare: 'always', depthWriteEnabled: true } });
  const kare = g.tampon(384), konum = g.tampon(12 * nd), normal = g.tampon(12 * nd), sayiV = new Uint32Array([kil.sayi.tel, kil.sayi.parca, kil.sayi.nokta, nd]), sayi = g.duzgun(sayiV), U = GPUTextureUsage; let d: { cikis?: GPUTexture; z2?: GPUTexture } | null = null;
  const kirpikler = [...T.kok.tur.keys()].filter((i) => T.kok.tur[i] === TUR.kirpikUst || T.kok.tur[i] === TUR.kirpikAlt), nKir = kirpikler.length, ma = await g.modul(ATLAS(yapi), 'kirpik gölgesi'), kirSayi = g.duzgun(new Uint32Array([kirpikler[0] ?? 0, Math.max(1, nKir), 0, 0]));
  const atlasP = await g.d.createRenderPipelineAsync({ layout: 'auto', vertex: { module: ma }, depthStencil: { format: 'depth16unorm', depthCompare: 'less', depthWriteEnabled: true } });
  const golge: KilEk['golge'] = { sirasi: 'opak', ciz(e, _h, s, k) {
    if (!nKir) return; const p = e.beginRenderPass({ label: 'kirpik gölgesi', colorAttachments: [], depthStencilAttachment: { view: (k.atlas as GPUTexture).createView(), depthLoadOp: 'load', depthStoreOp: 'store' } }); p.setPipeline(atlasP);
    p.setBindGroup(0, g.d.createBindGroup({ layout: atlasP.getBindGroupLayout(0), entries: [s, k.kose as GPUBuffer, kil.ic.tel, kil.ic.ucgen, kirSayi, k.durus as GPUBuffer].map((buffer, binding) => ({ binding, resource: { buffer } })) })); p.draw(36, 32 * nKir); p.end();
  } };
  const shade = await hairShadow(g, yapi, kil);
  let seyrekB: GPUBuffer | null = null, seyrekV = 0; /* zayıf kart (`YUK.kil`): Kare._a.y, bayt 108, `kareYaz`dan sonra üstüne */ let ck: Record<string, Bag> | null = null; kil.deriHaber = () => { if (ck) { ck.kilK = kil.deri.kok; ck.kilT = kil.deri.tau.createView(); } }; /* Çizici haritayı ancak nesnesi değişince yeniden birleştirir: içeriği değişen dokunun taze görünümü verilir. Boyu kilK'den okur. */
  return { sirasi: 'ust', kil, golge, ...shade, takildi(z) { ck = z.k; kil.deriHaber!(); }, ciz(e, { boy: [W, H] }, s, k) {
    sahne = s; kay = k; if (ck !== k) { ck = k; kil.deriHaber!(); } /* canlı sayfa ekleri sonradan takar, `takildi`yi çağırmaz: saç altındaki deri 58'in haritasında kalıyor, 8 ve 24'ün tepesi seyrek görünüyordu */ const uy = (t: GPUTexture | undefined, f: GPUTextureFormat): GPUTexture | null => (t && t.width === W && t.height === H && t.format === f && t.usage & U.STORAGE_BINDING ? t : null), dis = uy(k.kilAra as GPUTexture | undefined, 'rgba16float'), disZ = uy(k.ucgenH as GPUTexture | undefined, 'r32uint'); /* çizicinin o an boş dokuları (renk: boştaki geçmiş, derinlik: işi biten üçgen numaraları): 1440p'de 44 MB ayrıca açılmasın */ if (!(dis ?? uy(d?.cikis, 'rgba16float')) || !(disZ ?? uy(d?.z2, 'r32uint'))) { if (d) for (const t of Object.values(d)) t?.destroy(); const y = (f: GPUTextureFormat) => g.doku([W, H], f, { usage: U.STORAGE_BINDING | U.TEXTURE_BINDING | U.COPY_SRC }); d = { ...(dis ? {} : { cikis: y('rgba16float') }), ...(disZ ? {} : { z2: y('r32uint') }) }; } const cikis = (dis ?? d!.cikis)!, z2 = (disZ ?? d!.z2)!;
    const gy = (nd | (kil.tuyGenc() << 24)) >>> 0; if (sayiV[0] !== kil.sayi.tel || sayiV[3] !== gy) { sayiV.set([kil.sayi.tel, kil.sayi.parca, kil.sayi.nokta, gy]); g.d.queue.writeBuffer(sayi, 0, sayiV); } /* yaş değişince genç teller girer, çıkar */ const renk = k.ham as GPUTexture, der = k.derinlikH as GPUTexture; g.is(kareYaz, { 0: s, 1: kare, 7: sayi, 8: k.durus }, 1, 1, 1, e); e.copyBufferToBuffer(kare, 0, kil.ic.kare, 0, 384); if (YUK.kil !== 1) { seyrekB ??= g.tampon(16); if (seyrekV !== YUK.kil) { seyrekV = YUK.kil; g.d.queue.writeBuffer(seyrekB, 0, new Float32Array([1.25 * seyrekV])); } e.copyBufferToBuffer(seyrekB, 0, kil.ic.kare, 108, 4); } g.is(koseYaz, { 4: k.kose, 5: konum, 6: normal, 7: sayi }, Math.ceil(nd / 64), 1, 1, e);
    kil.gecisler(e, { renk, derinlik: der, cikis, derinlikCikis: z2, kismi: true }, { konum, normal });
    const K = kil.karolar, p = e.beginRenderPass({ colorAttachments: [{ view: renk.createView(), loadOp: 'load', storeOp: 'store' }], depthStencilAttachment: { view: der.createView(), depthLoadOp: 'load', depthStoreOp: 'store' } }); p.setPipeline(geri); p.setBindGroup(0, g.d.createBindGroup({ layout: geri.getBindGroupLayout(0), entries: [{ binding: 0, resource: cikis.createView() }, { binding: 1, resource: z2.createView() }, { binding: 2, resource: { buffer: K.liste } }] })); p.drawIndirect(K.dolayli, K.yer); p.end();
  } };
}
