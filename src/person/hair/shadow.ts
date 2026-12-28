/** Draws her hair into the lamps' shadow maps, so that it darkens itself, her neck and her forehead. */
import type { Bag, Gpu } from '../../ortak/gpu.ts';
import type { Kil } from '../../kil/kil.ts';
import { shadowStrands } from './pack.ts';
import SHADOW from './shadow.wgsl?raw';
import STRAND from './strand.wgsl?raw'; import { HEADSCALE as SCALE } from '../headscale.ts';

const STEPS = 17; // points per strand, as in shadow.wgsl
const VERTEX = (records: string): string => /* wgsl */ `
${records}
@group(0) @binding(0) var<uniform> S: cSahne;
@group(0) @binding(1) var<storage, read> points: array<vec4f>;
@vertex fn vs(@builtin(vertex_index) v: u32, @builtin(instance_index) o: u32) -> @builtin(position) vec4f {
  let g = S.g[o >> 16u]; let q = points[(o & 0xffffu) * ${STEPS}u + (v >> 1u) + (v & 1u)].xyz - g.s; let w = dot(q, g.f); return vec4f(dot(q, g.x), dot(q, g.y), (w - g.yakin) / g.boy * w, w);
}`;

/** `records`: the WGSL records of the scene (src/kil/ek.ts `YAPI`). */
export async function hairShadow(g: Gpu, records: string, kil: Kil): Promise<{ lampsBefore(e: GPUCommandEncoder, k: Record<string, Bag>): void; lampsDraw(p: GPURenderPassEncoder, view: number, sahne: GPUBuffer): void }> {
  const chosen = shadowStrands(kil.teller.tel, kil.teller.kok.sayi), n = chosen.length; if (!n) return { lampsBefore() {}, lampsDraw() {} };
  const [place, module] = await Promise.all([g.modul(SHADOW + SCALE + STRAND, 'hair shadow').then((m) => g.boru(m, 'place')), g.modul(VERTEX(records), 'hair in shadow map')]);
  const draw = await g.d.createRenderPipelineAsync({ layout: 'auto', vertex: { module }, primitive: { topology: 'line-list' }, depthStencil: { format: 'depth16unorm', depthCompare: 'less', depthWriteEnabled: true } });
  const list = g.sabit(chosen), points = g.tampon(16 * STEPS * n);
  return {
    lampsBefore(e, k) { g.is(place, { 0: kil.ic.tel, 1: list, 2: k.durus, 3: points }, Math.ceil(n / 64), 1, 1, e); },
    lampsDraw(p, view, sahne) { if (view === 0) { p.setPipeline(draw); p.setBindGroup(0, g.d.createBindGroup({ layout: draw.getBindGroupLayout(0), entries: [sahne, points].map((buffer, binding) => ({ binding, resource: { buffer } })) })); } p.draw(2 * (STEPS - 1), n, 0, view << 16); },
  };
}
