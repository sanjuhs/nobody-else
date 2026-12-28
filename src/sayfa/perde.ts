/**
 * PERDE: ekrana son adım, ve yüz hazır olana dek görünen SİLÜET (yalnız kenar ışığı; baş ağı biter bitmez, dokusuz). Çizicinin görüntüsü gelince ikisi karışarak yer değiştirir.
 * Çizici ekrandan küçük çiziyorsa (4K ekran) burada Catmull-Rom ile büyütülür. İmleç halkası da burada: derinin üstünde, normaline yatık; yerini kartta `Secim`den okur, yani deriyle aynı karede gider.
 */
import type { Gpu } from '../ortak/gpu.ts';
import type { Bakan } from './kamera.ts';
/** Işıklar yanmadan önceki fon (sRGB): çizicinin 0,35 fonuyla aynı ton, geçişte kararma olmasın. */ const FON = [0.035, 0.037, 0.04] as const;
const SILUET = /* wgsl */ `
struct U { vp: mat4x4f, bas: mat4x4f, goz: vec4f, /** lambanın yeri | gücü (stüdyonunki 1) */ isik: vec4f, /** satırlar: başın dönmesi (dinlenmeye göre) | w: kayma, m (gecis.ts GOVDE ile aynı) */ r0: vec4f, r1: vec4f, r2: vec4f, /** omuz sol, sağ, göğüs, m | bir pikselin 1 m uzaktaki boyu */ nef: vec4f, /** gözlerin ıslak parıltısı: yer (dünya) | güç */ par: array<vec4f, 2> }
@group(0) @binding(0) var<uniform> u: U;
/** centroid: yandan görünen kapak kıyısında değerler üçgenin dışına taşıp maskeyi deliyordu (tek tek parlak nokta) */ struct V { @builtin(position) p: vec4f, @location(0) @interpolate(perspective, centroid) n: vec3f, @location(1) @interpolate(perspective, centroid) d: vec3f, @location(2) @interpolate(perspective, centroid) ham: vec3f, @location(3) @interpolate(perspective, centroid) sac: f32, @location(4) @interpolate(perspective, centroid) nz: f32 }
@vertex fn vs(@location(0) p: vec3f, @location(1) n: vec3f, @location(2) sac: f32) -> V {
  let w = 1.0 - smoothstep(-0.215, -0.088, p.y + 0.35 * p.z); let y = 1.0 - smoothstep(-0.24, -0.15, p.y); var q = p; q.y += y * (1.0 - y * y * y * y) * select(u.nef.y, u.nef.x, p.x > 0.0); q.z += 2.0 * y * (1.0 - y) * u.nef.z * select(0.3, 1.0, p.z > 0.0);
  let R = mat3x3f(u.r0.xyz, u.r1.xyz, u.r2.xyz); let d = (u.bas * vec4f(mix(q * R + vec3f(u.r0.w, u.r1.w, u.r2.w), q, w), 1.0)).xyz; /* lamba yoldayken saçın biçimi biraz düzleşir: ağın küçük girintisi sıyıran ışıkta çukur gibi duruyordu; evde (güç 1) hiç etkisi yok */ let duz = normalize((p - vec3f(0.0, 0.03, -0.02)) / vec3f(0.0062, 0.0115, 0.0095)); let n1 = mix(n, duz, 0.5 * (u.isik.w - 1.0) * clamp(sac, 0.0, 1.0)); return V(u.vp * vec4f(d, 1.0), (u.bas * vec4f(mix(n1 * R, n1, w), 0.0)).xyz, d, p, sac, n.z);
}
fn kar(p: vec3u) -> f32 { var h = p.x * 374761393u + p.y * 668265263u + p.z * 2147483647u; h = (h ^ (h >> 13u)) * 1274126177u; return f32((h ^ (h >> 16u)) & 0xffffu) / 65535.0; }
/** Parıltı: ışınla noktanın arası. Önünde burun ya da kaş kemiği varsa görünmez; uzakta bir pikselden küçülüp titremez. */
fn parla(d: vec3f, G: vec4f) -> f32 {
  if (G.w <= 0.0) { return 0.0; } let b = d - u.goz.xyz; let r = normalize(b); let g = G.xyz - u.goz.xyz; let t = dot(g, r); let R = max(0.0005, 0.8 * u.nef.w * t); let q = dot(g - r * t, g - r * t) / (R * R);
  return G.w * (exp(-q) + 0.03 * exp(-q / 9.0)) * smoothstep(-0.012, -0.007, length(b) - t);
}
@fragment fn fs(v: V, @builtin(front_facing) on: bool) -> @location(0) vec4f {
  // Lamba arkada, yanda: yalnız sıyıran deri parlar. Yüzün önü başın kendi gölgesinde (derinliğiyle söner), göz ve ağız boşluğundan görünen arka yüz de karanlık. Omuz karanlığa karışır: tişört daha yok, büstün kesik ucu görünmesin.
  let n = normalize(v.n); let w = normalize(u.goz.xyz - v.d); let l = normalize(u.isik.xyz - v.d); let e = max(dot(n, l), 0.0); let siy = 1.0 - max(dot(n, w), 0.0); let kenar = pow(siy, 5.5); /* ince: yalnız kenar çizilir, boynun ve şakağın biçimi seçilmez */ let h = normalize(l + w); let f = pow(1.0 - max(dot(w, h), 0.0), 5.0);
  /* yüzün önü üç ölçüyle söner: dünyadaki derinlik; başın kendi önü (alın, göz, yanak: yalnız birincisiyle, baş dönünce göz pınarı ve kırışıkları lambaya çıkıyordu); göz çukuru (içindeki kara küre dahil: hesap.ts). */ let cukur = smoothstep(0.019, 0.03, length(vec2f(abs(v.ham.x) - 0.034, v.ham.y - 0.016))); let k = cukur * select(0.0, 1.0 - smoothstep(0.03, 0.07, v.d.z), on) * (1.0 - smoothstep(0.035, 0.06, v.ham.z) * smoothstep(-0.105, -0.085, v.ham.y) * (1.0 - clamp(2.0 * (u.isik.w - 1.0), 0.0, 1.0) * smoothstep(0.4, 0.9, v.sac))); let asagi = smoothstep(-0.165, -0.105, v.ham.y); let kulak = 1.0 - smoothstep(0.071, 0.077, abs(v.ham.x)) * (1.0 - clamp(4.0 * v.sac, 0.0, 1.0)) * asagi * smoothstep(-0.5, 0.0, v.nz); // kepçenin içi kendi gölgesinde
  // Kısa saç: ışığı uçları tutar, kıl kıl.
  let c = vec3u(vec3i(floor(v.ham * vec3f(2600.0, 900.0, 1500.0))) + 4096); let tel = 0.25 + 1.5 * pow(kar(c), 3.0); let ten = vec3f(0.42, 0.25, 0.17) * e * (0.01 + 0.95 * kenar) + vec3f(1.0, 0.95, 0.9) * f * pow(max(dot(n, h), 0.0), 14.0) * smoothstep(0.0, 0.15, e) * 0.9 * kenar;
  let y = mix(ten, vec3f(0.42, 0.37, 0.31) * smoothstep(0.0, 0.5, e) * (0.006 + 0.95 * kenar) * tel, clamp(v.sac, 0.0, 1.0)) * (u.isik.w * k * asagi * kulak * (1.0 - clamp(2.0 * (u.isik.w - 1.0), 0.0, 1.0) * smoothstep(0.0, 0.02, v.ham.z) * (1.0 - smoothstep(-0.095, -0.085, v.ham.y))) /* lamba yoldayken başın içinden boğaza düşüyordu */) + pow(siy, 7.0) * k * asagi * (vec3f(0.012, 0.013, 0.015) + 5.0 * (u.isik.w - 1.0) * kulak * mix(vec3f(0.0193, 0.0115, 0.0078), vec3f(0.023, 0.0203, 0.017) * tel, clamp(v.sac, 0.0, 1.0))) /* lamba arkadayken kenar iki yandan da okunsun; evde 1 */ /* öbür yanda belli belirsiz dönüş: başın sınırı kapansın */ + vec3f(0.62, 0.66, 0.7) * (parla(v.d, u.par[0]) + parla(v.d, u.par[1])); let g = pow(clamp(y / (1.0 + 0.35 * y), vec3f(0.0), vec3f(1.0)), vec3f(1.0 / 2.2));
  let fon = vec3f(${FON.join(', ')}); /* alfa: burnun yeri (ucu ve kanatları tam, kıyısı yumuşak): perde orayı ışık yanana dek kısar */ let burun = smoothstep(0.06, 0.085, v.ham.z) * (1.0 - smoothstep(0.024, 0.036, abs(v.ham.x))) * smoothstep(-0.06, -0.045, v.ham.y) * (1.0 - smoothstep(0.0, 0.02, v.ham.y)); return vec4f(mix(fon, fon * 0.55, asagi) + g, 1.0 - burun);
}`;
const PERDE = /* wgsl */ `
struct P { /** x: silüet payı, y: açıklık, zw: ekran boyu */ a: vec4f, /** kamera: yer, sağ, üst, ileri | w: tan · oran, tan, bir pikselin 1 m uzaktaki boyu, burnun en çok parlaklığı (0: sınırsız) */ goz: vec4f, sag: vec4f, ust: vec4f, ileri: vec4f, /** halka: yarıçap (piksel), kalınlık (piksel), parlaklık, dolgu */ h: array<vec4f, 3> }
struct Yer { yer: vec3f, vr: f32, n: vec3f, ucgen: f32, pay: vec3f, _a: f32, ham: vec3f, _b: f32 }
@group(0) @binding(4) var<storage, read> yer: array<Yer, 3>;
@group(0) @binding(0) var<uniform> P0: P; @group(0) @binding(1) var yuz: texture_2d<f32>; @group(0) @binding(2) var sil: texture_2d<f32>; @group(0) @binding(3) var orn: sampler;
@vertex fn vs(@builtin(vertex_index) i: u32) -> @builtin(position) vec4f { return vec4f(f32(i & 1u) * 4.0 - 1.0, f32(i >> 1u) * 4.0 - 1.0, 0.0, 1.0); }
fn buyut(uv: vec2f) -> vec3f { // Catmull-Rom, 9 doğrusal okuma
  let b = vec2f(textureDimensions(yuz)); let p = uv * b; let c = floor(p - 0.5) + 0.5; let f = p - c; let w0 = f * (-0.5 + f * (1.0 - 0.5 * f)); let w1 = 1.0 + f * f * (-2.5 + 1.5 * f); let w2 = f * (0.5 + f * (2.0 - 1.5 * f)); let w3 = f * f * (-0.5 + 0.5 * f); let w = w1 + w2; var x = array<vec2f, 3>((c - 1.0) / b, (c + w2 / w) / b, (c + 2.0) / b); var g = array<vec2f, 3>(w0, w, w3); var t = vec3f(0.0);
  for (var j = 0; j < 3; j++) { for (var i = 0; i < 3; i++) { t += textureSampleLevel(yuz, orn, vec2f(x[i].x, x[j].y), 0.0).rgb * g[i].x * g[j].y; } } return t;
}
@fragment fn fs(@builtin(position) p: vec4f) -> @location(0) vec4f {
  let b = P0.a.zw; let uv = p.xy / b; let ayni = all(vec2f(textureDimensions(yuz)) == b); var c = vec3f(0.0); if (P0.a.x < 1.0) { if (ayni) { c = textureLoad(yuz, vec2i(p.xy), 0).rgb; } else { c = buyut(uv); } }
  if (P0.a.x > 0.0 || P0.ileri.w > 0.0) { let s = textureSampleLevel(sil, orn, uv, 0.0);
    // Burun, ana ışığın o an yanağa verdiğinden parlak olamaz (sınırın rengi yanağın o loşluktaki rengi, dizi yumuşak). Karanlık piksel değişmez: maskenin kıyısı görünmez.
    if (P0.ileri.w > 0.0) { let q = c / (P0.ileri.w * vec3f(1.8, 0.79, 0.62)); let q2 = q * q; c = mix(c, c / sqrt(sqrt(1.0 + q2 * q2)), 1.0 - s.a); } c = mix(c, s.rgb, P0.a.x); } c *= P0.a.y;
  let e = vec2f(2.0 * uv.x - 1.0, 1.0 - 2.0 * uv.y); let d = P0.ileri.xyz + e.x * P0.goz.w * P0.sag.xyz + e.y * P0.sag.w * P0.ust.xyz;
  for (var i = 0; i < 3; i++) { let h = P0.h[i]; let y = yer[i]; if (h.z <= 0.0 || y.ucgen < 0.0) { continue; }
    // Halkanın düzlemi deriye yatar; sıyıran açıda kameraya biraz döner ki çizgiye inmesin.
    let g = y.yer - P0.goz.xyz; let uz = dot(g, P0.ileri.xyz); let bir = P0.ust.w * uz; let n = normalize(y.n - 0.45 * normalize(g)); let t = dot(g, n) / dot(d, n); let r = length(d * t - g) / bir; if (t <= 0.0 || r > h.x + 14.0) { continue; }
    let x = abs(r - h.x); let cizgi = 1.0 - smoothstep(0.5 * h.y - 0.6, 0.5 * h.y + 0.6, x); let golge = exp(-x * x / (2.6 * h.y * h.y)); let ic = h.w * (1.0 - smoothstep(0.0, h.x, r)); c = mix(c * (1.0 - 0.3 * golge * h.z), vec3f(1.0, 0.97, 0.93), clamp((cizgi + ic) * h.z, 0.0, 1.0)); }
  return vec4f(c, 1.0);
}`;
/** Silüetin en çok pikseli: 4 örnekli çizilir, 4K ekranda tuval boyunda 300 MB tutuyordu (4 GB'lik kart). Loş, yumuşak bir görüntü: büyütülünce belli olmaz. */ const SIL_EN_COK = 1920 * 1200;
export class Perde {
  private sil!: GPUTexture; private ms!: GPUTexture; private dz!: GPUTexture; private bos: GPUTexture; private readonly u: GPUBuffer; private readonly p0: GPUBuffer; private readonly orn: GPUSampler; private ag: { v: GPUBuffer; n: GPUBuffer; s: GPUBuffer; f: GPUBuffer; say: number } | null = null; /** Silüet daha bırakılmadı. */ get silVar(): boolean { return !!this.ag; } private pv = new Float32Array(32); private bitti = false; private en = 0; private boy = 0; /** `Secim.cik` */ yer: GPUBuffer; /** araç: ekranın kopyası (halka dahil) okunabilsin */ kopya: GPUTexture | null = null; cek = false;
  private constructor(private readonly g: Gpu, private readonly tuval: OffscreenCanvas, private readonly c: GPUCanvasContext, private readonly bs: GPURenderPipeline, private readonly bp: GPURenderPipeline) {
    this.u = g.duzgun(256); this.p0 = g.duzgun(128); this.yer = g.tampon(192); this.orn = g.d.createSampler({ magFilter: 'linear', minFilter: 'linear' }); this.bos = g.doku([1, 1], 'rgba8unorm');
  }
  static async kur(g: Gpu, tuval: OffscreenCanvas): Promise<Perde> {
    const c = tuval.getContext('webgpu') as GPUCanvasContext, format = navigator.gpu.getPreferredCanvasFormat(); c.configure({ device: g.d, format, alphaMode: 'opaque' });
    const [ms, mp] = await Promise.all([g.modul(SILUET, 'silüet'), g.modul(PERDE, 'perde')]), yer: GPUVertexBufferLayout[] = [0, 1, 2].map((shaderLocation) => ({ arrayStride: shaderLocation < 2 ? 12 : 4, attributes: [{ shaderLocation, offset: 0, format: shaderLocation < 2 ? 'float32x3' : 'float32' }] }));
    const [bs, bp] = await Promise.all([g.d.createRenderPipelineAsync({ layout: 'auto', vertex: { module: ms, buffers: yer }, fragment: { module: ms, targets: [{ format: 'rgba8unorm' }] }, primitive: { cullMode: 'none' }, multisample: { count: 4 }, depthStencil: { format: 'depth32float', depthCompare: 'greater', depthWriteEnabled: true } }), g.d.createRenderPipelineAsync({ layout: 'auto', vertex: { module: mp }, fragment: { module: mp, targets: [{ format }] } })]);
    return new Perde(g, tuval, c, bs, bp);
  }
  boyutla(en: number, boy: number): void {
    const U = GPUTextureUsage, d = this.g.d; if (this.en === en && this.boy === boy) return; this.en = en; this.boy = boy; for (const t of [this.sil, this.ms, this.dz]) t?.destroy(); this.tuval.width = en; this.tuval.height = boy; const k = this.bitti ? 0 : Math.min(1, Math.sqrt(SIL_EN_COK / (en * boy))); en = Math.max(1, Math.round(en * k)); boy = Math.max(1, Math.round(boy * k));
    this.sil = d.createTexture({ size: [en, boy], format: 'rgba8unorm', usage: U.RENDER_ATTACHMENT | U.TEXTURE_BINDING }); if (this.bitti) return; this.ms = d.createTexture({ size: [en, boy], format: 'rgba8unorm', sampleCount: 4, usage: U.RENDER_ATTACHMENT }); this.dz = d.createTexture({ size: [en, boy], format: 'depth32float', sampleCount: 4, usage: U.RENDER_ATTACHMENT });
  }
  agVer({ konum, normal, sac, ucgen }: { konum: Float32Array<ArrayBuffer>; normal: Float32Array<ArrayBuffer>; /** saçlı derinin payı */ sac: Float32Array<ArrayBuffer>; ucgen: Uint32Array<ArrayBuffer> }): void { const { g } = this, V = GPUBufferUsage.VERTEX | GPUBufferUsage.COPY_DST; this.ag = { v: g.tampon(konum, V), n: g.tampon(normal, V), s: g.tampon(sac, V), f: g.tampon(ucgen, GPUBufferUsage.INDEX | GPUBufferUsage.COPY_DST), say: ucgen.length }; }
  /** Silüeti kendi dokusuna çizer. Baş `x → dR (x − mil) + mil + yer` ile döner, boyun arada bükülür, omuz nefesle kalkar (`Govde` ile aynı hesap). */
  siluet(vp: Float32Array, bas: number[][], dR: number[][], mil: readonly number[], yer: readonly number[], nefes: { omuz: readonly number[]; gogus: number }, goz: readonly number[], /** [x, y, z, güç]; güç verilmezse 1 */ isik: readonly number[], /** gözlerin parıltısı (`parilti`) */ par?: number[][], /** bir pikselin 1 m uzaktaki boyu */ piksel = 0): void {
    const { g, ag } = this; if (!ag) return; const v = new Float32Array(64); if (par) v.set(par.flat(), 56); v.set(vp); for (let r = 0; r < 3; r++) v.set([...dR[r], mil[r] + yer[r] - dR[r][0] * mil[0] - dR[r][1] * mil[1] - dR[r][2] * mil[2]], 40 + 4 * r); v.set([nefes.omuz[0] / 1000, nefes.omuz[1] / 1000, nefes.gogus / 1000, piksel], 52); [0, 1, 2, 3].forEach((j) => v.set([bas[0][j] ?? 0, bas[1][j] ?? 0, bas[2][j] ?? 0, 0], 16 + 4 * j)); /* 4. sütun: gövdenin kayması */ v[31] = 1; v.set(goz, 32); v.set(isik, 36); v[39] = isik[3] ?? 1; g.d.queue.writeBuffer(this.u, 0, v);
    const e = g.d.createCommandEncoder(), p = e.beginRenderPass({ colorAttachments: [{ view: this.ms.createView(), resolveTarget: this.sil.createView(), loadOp: 'clear', storeOp: 'discard', clearValue: [...FON, 1] }], depthStencilAttachment: { view: this.dz.createView(), depthClearValue: 0, depthLoadOp: 'clear', depthStoreOp: 'discard' } });
    p.setPipeline(this.bs); p.setBindGroup(0, g.d.createBindGroup({ layout: this.bs.getBindGroupLayout(0), entries: [{ binding: 0, resource: { buffer: this.u } }] })); p.setVertexBuffer(0, ag.v); p.setVertexBuffer(1, ag.n); p.setVertexBuffer(2, ag.s); p.setIndexBuffer(ag.f, 'uint32'); p.drawIndexed(ag.say); p.end(); g.d.queue.submit([e.finish()]);
  }
  /** Ekrana: `pay` 1 silüet, 0 yüz; `burun`: burnun en çok parlaklığı (0–1 ekran değeri), 0 sınırsız. */
  goster(yuz: GPUTexture | null, pay: number, burun = 0, halka?: { b: Bakan; /** el başına [yarıçap, kalınlık (piksel), parlaklık, dolgu] */ h: number[][] }): void {
    const { g, pv } = this; pv.fill(0); pv.set([yuz ? pay : 1, 1, this.en, this.boy]); if (halka) { const { b, h } = halka; pv.set([...b.goz, b.tan * b.oran, ...b.sag, b.tan, ...b.ust, (2 * b.tan) / this.boy, ...b.ileri, 0, ...h.flat()], 4); } pv[19] = burun;
    const hedef = [this.c.getCurrentTexture()]; if (this.cek) { if (this.kopya?.width !== this.en || this.kopya.height !== this.boy) { this.kopya?.destroy(); this.kopya = g.d.createTexture({ size: [this.en, this.boy], format: hedef[0].format, usage: GPUTextureUsage.RENDER_ATTACHMENT | GPUTextureUsage.COPY_SRC }); } hedef.push(this.kopya); }
    g.d.queue.writeBuffer(this.p0, 0, pv); const e = g.d.createCommandEncoder(), kume = g.d.createBindGroup({ layout: this.bp.getBindGroupLayout(0), entries: [{ binding: 0, resource: { buffer: this.p0 } }, { binding: 1, resource: (yuz ?? this.bos).createView() }, { binding: 2, resource: this.sil.createView() }, { binding: 3, resource: this.orn }, { binding: 4, resource: { buffer: this.yer } }] }); for (const t of hedef) { const p = e.beginRenderPass({ colorAttachments: [{ view: t.createView(), loadOp: 'clear', storeOp: 'store' }] }); p.setPipeline(this.bp); p.setBindGroup(0, kume); p.draw(3); p.end(); } g.d.queue.submit([e.finish()]);
  }
  /** Silüet bir daha gerekmez: bellek geri. */
  siluetBirak(): void { if (!this.ag) return; for (const b of [this.ag.v, this.ag.n, this.ag.s, this.ag.f, this.ms, this.dz, this.sil]) b.destroy(); this.sil = this.g.doku([1, 1], 'rgba8unorm'); this.ag = null; this.bitti = true; }
}
