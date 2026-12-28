/**
 * SAYFANIN KART GEÇİŞLERİ (geri okuma yalnız seçimde, birkaç yüz bayt):
 *  1. `Govde`: baş dönünce gövde yerinde kalır, boyun arada bükülür, nefeste omuz ve göğüs kalkar. Baş uzayındaki deriden iki kopya çıkar: `bas` (çizici; başın duruşuyla çarpılır) ve `govde` (tişört; gövde duruyor sayılır).
 *  2. `Secim`: ekrandaki noktanın altındaki deri (çizilen ince ağın kendi üçgeni) ve tutulan derinin bu karedeki yeri. İmleç halkası aynı karede buradan okur; `Dokunma` ~2 kare sonra işlemcide.
 */
import type { Bag, Gpu } from '../ortak/gpu.ts';
import { BOLGELER, type Kafa, type V3 } from '../sozlesme/kafa.ts';
import { type GovdePay, yakasiz } from './boyun.ts';
import { type M3, yum } from './hesap_kucuk.ts';
import type { Hal } from './hal.ts';

const GOVDE = /* wgsl */ `
struct U { /** satırlar: başın dönmesi (dinlenmeye göre) | w: kayma, m */ r0: vec4f, r1: vec4f, r2: vec4f, /** omuz sol, sağ, göğüs (m); w: köşe sayısı */ nef: vec4f, /** x: kumaş vekilinin başı, y: sonu; z: çocuğun payı (f32); w: gövdenin 6 mm'yi aşan kalkışı, eksi (f32, m) */ kum: vec4u }
@group(0) @binding(0) var<uniform> u: U;
@group(0) @binding(1) var<storage, read> gir: array<f32>;
@group(0) @binding(2) var<storage, read_write> bas: array<f32>;
@group(0) @binding(3) var<storage, read_write> govde: array<f32>;
@group(0) @binding(4) var<storage, read> pay: array<u32>; // gövdeye bağlılık, nefes payı (unorm16×2)
@group(0) @binding(5) var<storage, read> pay8: array<u32>; // 8 yaşta gövdeye bağlılık (unorm16, iki köşe bir sayıda)
@group(0) @binding(6) var<storage, read> genis: array<u32>; // omuz kalkışının uzun geçişi (unorm16, iki köşe bir sayıda)
fn ileri(p: vec3f) -> vec3f { return vec3f(dot(u.r0.xyz, p), dot(u.r1.xyz, p), dot(u.r2.xyz, p)) + vec3f(u.r0.w, u.r1.w, u.r2.w); }
fn geri(q: vec3f) -> vec3f { let p = q - vec3f(u.r0.w, u.r1.w, u.r2.w); return p.x * u.r0.xyz + p.y * u.r1.xyz + p.z * u.r2.xyz; }
@compute @workgroup_size(64) fn deri(@builtin(global_invocation_id) id: vec3u) {
  let i = id.x; if (i >= u32(u.nef.w)) { return; } let v = 3u * i; var p = vec3f(gir[v], gir[v + 1u], gir[v + 2u]); var w = unpack2x16unorm(pay[i]); let coc = bitcast<f32>(u.kum.z); if (coc > 0.0) { w.x = mix(w.x, unpack2x16unorm(pay8[i >> 1u])[i & 1u], coc); }
  p.y += w.y * (1.0 - w.y * w.y * w.y * w.y) * mix(u.nef.y, u.nef.x, smoothstep(-0.055, 0.055, p.x)); // iki omuz ayrı kalkar: ortada basamak kalınca boyun önü ve yaka x = 0'da ince, koyu çizgiyle yarılıyordu
  // Omuzun kalkması ve göğsün öne açılması büstün alt kenarında (y −0,24) sıfıra iner: aşağısını tişörtün kendi nefesi açar, arada basamak kalırsa kumaşa gölge düşer.
  p.z += 2.0 * w.y * (1.0 - w.y) * u.nef.z * mix(0.3, 1.0, smoothstep(-0.03, 0.03, p.z)); var g = mix(ileri(p), p, w.x); let kalk = bitcast<f32>(u.kum.w); var ek = 0.0; if (kalk < 0.0) { ek = kalk * (w.x - unpack2x16unorm(genis[i >> 1u])[i & 1u]) * (1.0 - coc); g.y += ek; } var b = p; if (w.x > 0.0 || ek != 0.0) { b = geri(g); } bas[v] = b.x; bas[v + 1u] = b.y; bas[v + 2u] = b.z; govde[v] = g.x; govde[v + 1u] = g.y; govde[v + 2u] = g.z;
}
/** Kumaş vekili gövde uzayında yazılır; çizici her köşeyi başın duruşuyla çarpar: tersi alınır. */
@compute @workgroup_size(64) fn kumas(@builtin(global_invocation_id) id: vec3u) { let i = u.kum.x + id.x; if (i >= u.kum.y) { return; } let v = 3u * i; let b = geri(vec3f(govde[v], govde[v + 1u], govde[v + 2u])); bas[v] = b.x; bas[v + 1u] = b.y; bas[v + 2u] = b.z; }`;

export class Govde {
  /** Çizicinin ve tişörtün konum tamponları (deri + kumaş vekili). */ readonly bas: GPUBuffer; readonly govde: GPUBuffer; /** Tişörtün duruşu: gövde başın ardından gelir (`huy/govde.ts`). */ durus: GPUBuffer | null = null; private readonly u: GPUBuffer; private readonly v = new Float32Array(20); private bg: GPUBindGroup | null = null; private gir: GPUBuffer | null = null; private bk: GPUBindGroup;
  private constructor(private readonly g: Gpu, private readonly nd: number, private readonly n: number, private readonly pay: GPUBuffer, private readonly pay8: GPUBuffer, private readonly genis: GPUBuffer, private readonly bolgeli: Uint8Array, private readonly p: GPUComputePipeline, private readonly pk: GPUComputePipeline, ilk: Float32Array<ArrayBuffer>) {
    this.bas = g.tampon(ilk); this.govde = g.tampon(ilk); this.u = g.duzgun(80); new Uint32Array(this.v.buffer).set([nd, n], 16); this.bk = g.d.createBindGroup({ layout: pk.getBindGroupLayout(0), entries: [[0, this.u], [2, this.bas], [3, this.govde]].map(([binding, buffer]) => ({ binding: binding as number, resource: { buffer: buffer as GPUBuffer } })) });
  }
  /** `kafa`: kumaş vekili sonda; `nd`: deri köşesi. */
  static async kur(g: Gpu, kafa: Kafa, nd: number, bagli: GovdePay = yakasiz): Promise<Govde> {
    const m = await g.modul(GOVDE, 'gövde'), [p, pk] = await Promise.all(['deri', 'kumas'].map((a) => g.boru(m, a))), pay = new Uint16Array(2 * nd), gen = new Uint16Array(nd + (nd & 1)), V = kafa.konum, bol = new Set(['boyun', 'govde', 'cenealti'].map((b) => BOLGELER.indexOf(b as never)));
    for (let i = 0; i < nd; i++) if (bol.has(kafa.bolge[i])) { const y = V[3 * i + 1]; pay[2 * i] = 65535 * bagli(V[3 * i], y, V[3 * i + 2]); gen[i] = bagli.genis ? 65535 * bagli.genis(V[3 * i], y, V[3 * i + 2]) : pay[2 * i]; pay[2 * i + 1] = 65535 * yum(-0.15, -0.24, y); }
    return new Govde(g, nd, V.length / 3, g.tampon(pay), g.tampon(2 * nd + 4), g.tampon(gen), Uint8Array.from({ length: nd }, (_, i) => +bol.has(kafa.bolge[i])), p, pk, V as Float32Array<ArrayBuffer>);
  }
  /** 8 yaşın payı (`cocukPay`), 0–1; 58'de 0: geçiş eskisiyle aynı. */ cocukluk = 0; /** 8'in kendi biçiminde bir noktanın bağlılığı (el). */ bagli8: GovdePay | null = null;
  /** `fark`: 8'in 58'den farkı (m, köşe başına xyz; yaş verisiyle gelir). Boyun köşeleri bir kez, ~10 ms: kare aralarına bölünür. */
  async cocukTak(konum: ArrayLike<number>, fark: ArrayLike<number>, bagli: GovdePay): Promise<void> { let k = 0; const o = new Uint16Array(this.nd + (this.nd & 1)); for (let i = 0; i < this.nd; i++) if (this.bolgeli[i]) { if (++k % 6000 === 0) await new Promise((r) => setTimeout(r, 0)); o[i] = Math.round(65535 * bagli(konum[3 * i] + fark[3 * i], konum[3 * i + 1] + fark[3 * i + 1], konum[3 * i + 2] + fark[3 * i + 2])); } this.g.d.queue.writeBuffer(this.pay8, 0, o); this.bagli8 = bagli; }
  /** `gir`: baş uzayında deri (fizik ve kapak uygulanmış). Baş `x → dR (x − mil) + mil + yer` ile döner. */
  is(e: GPUCommandEncoder, gir: GPUBuffer, dR: M3, mil: V3, yer: V3, { omuz, gogus }: Hal['nefes']): void {
    const { g, v } = this; for (let r = 0; r < 3; r++) { v.set(dR[r], 4 * r); v[4 * r + 3] = mil[r] + yer[r] - dR[r][0] * mil[0] - dR[r][1] * mil[1] - dR[r][2] * mil[2]; } v.set([omuz[0] / 1000, omuz[1] / 1000, gogus / 1000, this.nd], 12); v[18] = this.bagli8 ? this.cocukluk : 0; v[19] = Math.min(0, yer[1] + 0.006); g.d.queue.writeBuffer(this.u, 0, v);
    if (this.gir !== gir || !this.bg) { this.gir = gir; this.bg = g.d.createBindGroup({ layout: this.p.getBindGroupLayout(0), entries: [this.u, gir, this.bas, this.govde, this.pay, this.pay8, this.genis].map((buffer, binding) => ({ binding, resource: { buffer } })) }); }
    const p = e.beginComputePass({ label: 'gövde' }); p.setPipeline(this.p); p.setBindGroup(0, this.bg); p.dispatchWorkgroups(Math.ceil(this.nd / 64)); p.end();
  }
  kumas(e: GPUCommandEncoder): void { const p = e.beginComputePass({ label: 'kumaş yeri' }); p.setPipeline(this.pk); p.setBindGroup(0, this.bk); p.dispatchWorkgroups(Math.ceil((this.n - this.nd) / 64)); p.end(); }
}

/** Yuvalar: 0 işaretçinin altı, 1 ve 2 iki el. */ export const YUVA = 3;
const SECIM = /* wgsl */ `
struct Iste { /** xyz: ışının başı; w: 0 boş, 1 ışınla bul, 2 bilinen üçgeni izle */ o: vec4f, /** w: üçgen */ d: vec4f, pay: vec4f, piksel: vec4f }
/** vr: 1 bulundu, 0 deri yok. */ struct Yer { yer: vec3f, vr: f32, n: vec3f, ucgen: f32, pay: vec3f, _a: f32, /** fiziğin uzayında (baş, dinlenme duruşu) */ ham: vec3f, _b: f32 }
struct Kose { p: vec3f, _a: f32, n: vec3f, _b: f32, tu: vec3f, _c: f32, tv: vec3f, _d: f32 }
@group(0) @binding(0) var<uniform> iste: array<Iste, ${YUVA}>;
@group(0) @binding(1) var no: texture_2d<u32>;
@group(0) @binding(2) var<storage, read> kose: array<Kose>;
@group(0) @binding(3) var<storage, read> ucgen: array<u32>;
@group(0) @binding(4) var<storage, read> ham: array<f32>;
@group(0) @binding(5) var<storage, read_write> cik: array<Yer>;
@group(0) @binding(6) var<storage, read> kabasi: array<u32>; // [0]: kapak yamasının ilk üçgeni; sonra her yama üçgeninin kaba üçgeni
fn h(i: u32) -> vec3f { return vec3f(ham[3u * i], ham[3u * i + 1u], ham[3u * i + 2u]); }
@compute @workgroup_size(1) fn cs(@builtin(global_invocation_id) id: vec3u) {
  let j = id.x; let q = iste[j]; if (q.o.w < 0.5) { cik[j].vr = 0.0; return; } var t = u32(q.d.w); var b = q.pay.xyz;
  if (q.o.w < 1.5) { // pikselin çevresindeki üçgenlerden ışını içine alan; yoksa en az taşan
    let s = vec2i(textureDimensions(no)); let c = vec2i(q.piksel.xy * vec2f(s)); var en = 1e9; t = 0u;
    for (var k = 0; k < 9; k++) {
      let e = clamp(c + vec2i(k % 3 - 1, k / 3 - 1), vec2i(0), s - 1); let u = textureLoad(no, e, 0).x; if (u == 0u) { continue; } let f = 3u * (u - 1u); let A = kose[ucgen[f]].p; let e1 = kose[ucgen[f + 1u]].p - A; let e2 = kose[ucgen[f + 2u]].p - A;
      let p = cross(q.d.xyz, e2); let det = dot(e1, p); if (abs(det) < 1e-16) { continue; } let r = q.o.xyz - A; let x = dot(r, p) / det; let y = dot(q.d.xyz, cross(r, e1)) / det; let tas = max(0.0, max(max(-x, -y), x + y - 1.0)) + select(0.0, 1e-3, k != 4); if (tas < en) { en = tas; t = u; b = vec3f(1.0 - x - y, x, y); }
    }
    if (t == 0u || (en > 0.5 && textureLoad(no, clamp(c, vec2i(0), s - 1), 0).x == 0u)) { cik[j].vr = 0.0; return; } b = max(b, vec3f(0.0)); b /= b.x + b.y + b.z; t -= 1u;
    if (t >= kabasi[0]) { // göz kapağının sık örgüsü: aynı nokta kaba üçgende (fizik ve el onu tanır)
      let f = 3u * t; let P = b.x * kose[ucgen[f]].p + b.y * kose[ucgen[f + 1u]].p + b.z * kose[ucgen[f + 2u]].p; t = kabasi[1u + t - kabasi[0]]; let A = kose[ucgen[3u * t]].p; let u = kose[ucgen[3u * t + 1u]].p - A; let v = kose[ucgen[3u * t + 2u]].p - A; let r = P - A;
      let uu = dot(u, u); let uv = dot(u, v); let vv = dot(v, v); let ru = dot(r, u); let rv = dot(r, v); let D = max(1e-24, uu * vv - uv * uv); let x = (vv * ru - uv * rv) / D; let y = (uu * rv - uv * ru) / D; b = max(vec3f(1.0 - x - y, x, y), vec3f(0.0)); b /= b.x + b.y + b.z;
    }
  }
  let v = vec3u(ucgen[3u * t], ucgen[3u * t + 1u], ucgen[3u * t + 2u]); let A = kose[v.x]; let B = kose[v.y]; let C = kose[v.z]; var n = normalize(b.x * A.n + b.y * B.n + b.z * C.n);
  if (cik[j].vr > 0.5) { n = normalize(mix(cik[j].n, n, 0.3)); } // halka kırışıktan kırışığa zıplamasın
  cik[j] = Yer(b.x * A.p + b.y * B.p + b.z * C.p, 1.0, n, f32(t), b, 0.0, b.x * h(v.x) + b.y * h(v.y) + b.z * h(v.z), 0.0);
}`;
/** Kartın bulduğu yer: dünya ve fizik uzayında; `kose`: en yakın çizim köşesi. */
export interface Bulunan { yer: V3; n: V3; ham: V3; ucgen: number; pay: V3; kose: number }
type Istek = { tur: 'bos' } | { tur: 'isin'; o: V3; d: V3; x: number; y: number } | { tur: 'izle'; ucgen: number; pay: V3 };
export class Secim {
  readonly cik: GPUBuffer; readonly iste: Istek[] = Array.from({ length: YUVA }, () => ({ tur: 'bos' })); private readonly u: GPUBuffer; private readonly v = new Float32Array(16 * YUVA); private readonly bos: GPUBuffer[] = []; private readonly yok: GPUBuffer;
  private constructor(private readonly g: Gpu, private readonly p: GPUComputePipeline, private readonly ucgen: Uint32Array) { this.cik = g.tampon(64 * YUVA); this.u = g.duzgun(64 * YUVA); this.yok = g.tampon(Uint32Array.of(0xffffffff, 0)); }
  static async kur(g: Gpu, ucgen: Uint32Array): Promise<Secim> { return new Secim(g, await g.boru(SECIM, 'cs'), ucgen); }
  /** Bu karenin isteklerini çözer. `dugum` verilirse fiziğin yer değiştirmeleri de okunur. Söz, kart bitirince dolar. */
  is(e: GPUCommandEncoder, k: { no: Bag; kose: GPUBuffer; ucgen: GPUBuffer; ham: GPUBuffer; kabasi?: GPUBuffer }, oku: boolean, dugum?: GPUBuffer): (() => Promise<{ yer: (Bulunan | null)[]; u: Float32Array | null }>) | null {
    const { g, v } = this; v.fill(0); this.iste.forEach((q, i) => { const o = 16 * i; if (q.tur === 'isin') { v.set([...q.o, 1, ...q.d, 0, 0, 0, 0, 0, (q.x + 1) / 2, (1 - q.y) / 2], o); } else if (q.tur === 'izle') { v[o + 3] = 2; v[o + 7] = q.ucgen; v.set(q.pay, o + 8); } }); g.d.queue.writeBuffer(this.u, 0, v);
    g.is(this.p, { 0: this.u, 1: k.no, 2: k.kose, 3: k.ucgen, 4: k.ham, 5: this.cik, 6: k.kabasi ?? this.yok }, YUVA, 1, 1, e); if (!oku) return null;
    const n = 64 * YUVA, say = n + (dugum?.size ?? 0), i = this.bos.findIndex((b) => b.size >= say && (dugum || b.size === n)), r = i >= 0 ? this.bos.splice(i, 1)[0] : g.d.createBuffer({ size: say, usage: GPUBufferUsage.MAP_READ | GPUBufferUsage.COPY_DST }); e.copyBufferToBuffer(this.cik, 0, r, 0, n); if (dugum) e.copyBufferToBuffer(dugum, 0, r, n, dugum.size);
    return async () => {
      await r.mapAsync(GPUMapMode.READ, 0, say); const w = new Float32Array(r.getMappedRange(0, say).slice(0)); r.unmap(); this.bos.push(r); const uc = (a: number): V3 => [w[a], w[a + 1], w[a + 2]];
      return { yer: Array.from({ length: YUVA }, (_, j) => { const o = 16 * j; if (w[o + 3] < 0.5) return null; const pay = uc(o + 8), ucgen = w[o + 7], q = pay[1] > pay[0] && pay[1] >= pay[2] ? 1 : pay[2] > pay[0] ? 2 : 0; return { yer: uc(o), n: uc(o + 4), ham: uc(o + 12), ucgen, pay, kose: this.ucgen[3 * ucgen + q] }; }), u: dugum ? w.subarray(16 * YUVA) : null };
    };
  }
}
