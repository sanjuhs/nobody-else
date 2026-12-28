/**
 * YAŞ, EKRAN KARTINDA. Fizik hep 58 uzayında çözer; sonucu her karede yaşa taşınır: yer = 58 + Σ ağırlık · fark + boy · (fizik − 58). 58'de geçiş hiç çalışmaz, girdi olduğu gibi döner (bit bit aynı).
 *   const y = await YasKart.kur(g, konum58, hazir.fark);  y.yasla(yas);  const deri = y.is(e, fizik?.konum);   // deri: çizim köşeleri, m; `y.dinlen`: o yaşın dinlenmesi
 */
import type { Gpu } from '../ortak/gpu.ts';
import { ADAM_YAS, agirlik, karis, SAYI, type Agirlik } from './yas.ts';

const KOD = /* wgsl */ `
struct U { /** 8, 24, 90'nın ağırlığı | başın boyu */ w: vec4f, n: vec4u }
@group(0) @binding(0) var<uniform> u: U;
@group(0) @binding(1) var<storage, read> ana: array<f32>;
@group(0) @binding(2) var<storage, read> fark: array<f32>;
@group(0) @binding(3) var<storage, read> gir: array<f32>;
@group(0) @binding(4) var<storage, read_write> cik: array<f32>;
@compute @workgroup_size(64) fn cs(@builtin(global_invocation_id) id: vec3u) {
  let i = id.x; let n = u.n.x; if (i >= n) { return; } let a = 3u * i; let b = a + 3u * n; let c = b + 3u * n;
  for (var k = 0u; k < 3u; k++) { let p = ana[a + k]; cik[a + k] = p + u.w.x * fark[a + k] + u.w.y * fark[b + k] + u.w.z * fark[c + k] + u.w.w * (gir[a + k] - p); }
}`;
export class YasKart {
  /** O yaşın dinlenmedeki derisi (58'de asıl konum). */ dinlen: GPUBuffer; w: Agirlik = [0, 0, 1, 0]; yas = ADAM_YAS; private readonly ana: GPUBuffer; private readonly bos: GPUBuffer; private readonly cik: GPUBuffer; private readonly u: GPUBuffer; private readonly bg = new Map<GPUBuffer, GPUBindGroup>(); private taze = false;
  private constructor(private readonly g: Gpu, private readonly p: GPUComputePipeline, konum: Float32Array<ArrayBuffer>, readonly fark: GPUBuffer, private readonly n: number) { const D = GPUBufferUsage.STORAGE | GPUBufferUsage.COPY_DST | GPUBufferUsage.COPY_SRC; this.ana = this.dinlen = g.sabit(konum); this.bos = g.tampon(konum, D); this.cik = g.tampon(konum, D); this.u = g.duzgun(32); }
  static async kur(g: Gpu, konum: Float32Array<ArrayBuffer>, fark: Float32Array<ArrayBuffer>): Promise<YasKart> { return new YasKart(g, await g.boru(KOD, 'cs'), konum, g.tampon(fark), konum.length / 3); }
  yasla(yas: number): void { this.yas = yas; const w = this.w = agirlik(yas); this.dinlen = yas === ADAM_YAS ? this.ana : this.bos; this.taze = yas !== ADAM_YAS; const v = new ArrayBuffer(32); new Float32Array(v).set([w[0], w[1], w[3], karis(w, SAYI.boy)]); new Uint32Array(v)[4] = this.n; this.g.d.queue.writeBuffer(this.u, 0, v); }
  private gec(p: GPUComputePassEncoder, gir: GPUBuffer, cik: GPUBuffer): void { let b = this.bg.get(gir); if (!b) this.bg.set(gir, b = this.g.d.createBindGroup({ layout: this.p.getBindGroupLayout(0), entries: [this.u, this.ana, this.fark, gir, cik].map((buffer, binding) => ({ binding, resource: { buffer } })) })); p.setBindGroup(0, b); p.dispatchWorkgroups(Math.ceil(this.n / 64)); }
  /** `gir`: fiziğin konumu (58 uzayı); yoksa dinlenme. */
  is(e: GPUCommandEncoder, gir?: GPUBuffer): GPUBuffer | undefined { if (this.yas === ADAM_YAS) return gir; const p = e.beginComputePass({ label: 'yaş' }); p.setPipeline(this.p); if (this.taze) { this.gec(p, this.ana, this.bos); this.taze = false; } if (gir) this.gec(p, gir, this.cik); p.end(); return gir ? this.cik : undefined; }
}
