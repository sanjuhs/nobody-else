/** Draws her hands and forearms, while the camera sees yours. The shape comes from the hand finder's worker (shape.ts), the pose from arm.ts. */
import { Cizim, type Kaynaklar } from '../../cizici/boru.ts';
import type { Ek } from '../../cizici/cizici.ts';
import type { Gpu } from '../../ortak/gpu.ts';
import { Arm, type HandSeen } from './arm.ts';
import { ALL_BONES } from './bones.ts';
import type { HandMesh } from './shape.ts';
import CODE from './hands.wgsl?raw';

const BONE = ALL_BONES * 12, SHAPE = CODE.slice(0, CODE.indexOf('fn handLit(')).replace('@bag var atlas: texture_depth_2d;', '');
export class Hands {
  readonly arms = [new Arm(0), new Arm(1)] as const; readonly solid: Ek; readonly depth: Ek; private n = 0; private first = 0; private count = 0; private readonly B = new Float32Array(4 * BONE); private readonly shown = [false, false]; private lines: Cizim[] | null = null; private mine: Kaynaklar = {}; private all: Kaynaklar | null = null; private index: GPUBuffer | null = null; private coming: Promise<void> | null = null;
  constructor(private readonly g: Gpu, private readonly scene: string, /** how her body stands */ private readonly body: GPUBuffer) {
    const draw = (e: GPUCommandEncoder, c: Cizim | undefined, S: GPUBuffer, kay: Kaynaklar, d: GPURenderPassDescriptor): void => { if (!c || !this.count) return; const p = e.beginRenderPass(d); c.kullan(p, { ...kay, ...this.mine, S }); p.setIndexBuffer(this.index!, 'uint32'); p.drawIndexed(this.n, this.count); p.end(); };
    this.solid = { sirasi: 'opak', ad: 'hands', oynuyor: () => this.count > 0, lampsBefore: (_, kay) => { this.all = kay; }, lampsDraw: (p, view, S) => { if (!this.lines || !this.count || !this.all) return; this.lines[2].kullan(p, { ...this.all, ...this.mine, S }); p.setIndexBuffer(this.index!, 'uint32'); p.drawIndexed(this.n, this.count, 0, 0, 2 * view + this.first); },
      ciz: (e, h, S, kay) => draw(e, this.lines?.[0], S, kay, { label: 'hands', colorAttachments: [h.renk, h.hareket].map((view) => ({ view, loadOp: 'load', storeOp: 'store' })), depthStencilAttachment: { view: h.derinlik, depthLoadOp: 'load', depthStoreOp: 'store' } }) };
    this.depth = { sirasi: 'ust', ad: 'handsDepth', ciz: (e, h, S, kay) => draw(e, this.lines?.[1], S, kay, { label: 'handsDepth', colorAttachments: [], depthStencilAttachment: { view: h.derinlik, depthLoadOp: 'load', depthStoreOp: 'store' } }) };
  }
  /** Her hands arrive: nothing of this is made before the camera is on. */
  bring(m: HandMesh): Promise<void> {
    return (this.coming ??= (async () => {
      const { g } = this, z: GPUDepthStencilState = { format: 'depth32float', depthCompare: 'greater', depthWriteEnabled: true }, code = this.scene + '\n' + CODE; this.index = g.d.createBuffer({ size: m.index.byteLength, usage: GPUBufferUsage.INDEX | GPUBufferUsage.COPY_DST, label: 'hands index' }); g.d.queue.writeBuffer(this.index, 0, m.index);
      this.mine = { corner: g.tampon(m.corners), bone: g.tampon(this.B), handU: g.duzgun(new Float32Array(4)), durus: this.body }; const L = await Promise.all([Cizim.kur(g, 'hands', code, { hedef: ['rgba16float', 'rg16float'], derinlik: z }), Cizim.kur(g, 'handsDepth', code, { hedef: [], fs: null, derinlik: z }), Cizim.kur(g, 'handsLamp', this.scene + '\n' + SHAPE, { hedef: [], fs: null, vs: 'lampVs', derinlik: { format: 'depth16unorm', depthCompare: 'less', depthWriteEnabled: true } })]); this.n = m.index.length; this.lines = L;
    })());
  }
  see(h: readonly [HandSeen | null, HandSeen | null] | null, hold = false): void { this.arms.forEach((a, i) => { a.hold = hold; a.see(h?.[i] ?? null); }); }
  /** Once a picture, before anything is drawn. */
  step(dt: number): void {
    if (!this.lines) return; const { B } = this, on = this.arms.map((a, i) => { const live = a.step(dt), o = 2 * BONE * i; if (live) { B.copyWithin(o + BONE, o, o + BONE); a.bones(B, o); if (!this.shown[i]) B.copyWithin(o + BONE, o, o + BONE); } this.shown[i] = live; return live; });
    this.first = on[0] ? 0 : 1; this.count = +on[0] + +on[1]; if (this.count) { this.g.d.queue.writeBuffer(this.mine.bone as GPUBuffer, 0, B); this.g.d.queue.writeBuffer(this.mine.handU as GPUBuffer, 0, new Float32Array([this.first, this.count, 0, 0])); }
  }
}
