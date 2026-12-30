/** HOW LONG ONE PICTURE OF HERS TAKES ON THE GRAPHICS CARD, by the card's own clock.
 * Timed from outside, until the browser says "done", a picture also takes as long as a busy processor needs to pass that word on: with the webcam on, two face finders and a video keep it busy, she was thought too heavy and drawn with fewer pixels although the card had time to spare.
 * Two marks around everything the picture sends to the card; null where the card has no clock. */
interface Slot { set: GPUQuerySet; raw: GPUBuffer; read: GPUBuffer; free: boolean }
export class GpuClock {
  private readonly slots: Slot[] = []; private now: Slot | null = null;
  /** An empty mark is stamped 0 on Apple's chips: each does one addition. */ private work: { pipe: GPUComputePipeline; group: GPUBindGroup } | null = null;
  constructor(private readonly d: GPUDevice) {
    if (!d.features.has('timestamp-query')) return; const pipe = d.createComputePipeline({ label: 'clock', layout: 'auto', compute: { module: d.createShaderModule({ code: '@group(0) @binding(0) var<storage, read_write> n: array<u32>; @compute @workgroup_size(1) fn cs() { n[0] += 1u; }' }) } });
    this.work = { pipe, group: d.createBindGroup({ layout: pipe.getBindGroupLayout(0), entries: [{ binding: 0, resource: { buffer: d.createBuffer({ size: 16, usage: GPUBufferUsage.STORAGE }) } }] }) };
    for (let i = 0; i < 4; i++) this.slots.push({ set: d.createQuerySet({ type: 'timestamp', count: 2 }), raw: d.createBuffer({ size: 16, usage: GPUBufferUsage.QUERY_RESOLVE | GPUBufferUsage.COPY_SRC }), read: d.createBuffer({ size: 16, usage: GPUBufferUsage.COPY_DST | GPUBufferUsage.MAP_READ }), free: true });
  }
  private mark(e: GPUCommandEncoder, querySet: GPUQuerySet, at: { beginningOfPassWriteIndex: 0 } | { endOfPassWriteIndex: 1 }): void { const p = e.beginComputePass({ timestampWrites: { querySet, ...at } }), w = this.work!; p.setPipeline(w.pipe); p.setBindGroup(0, w.group); p.dispatchWorkgroups(1); p.end(); }
  start(): void { const s = (this.now = this.slots.find((q) => q.free) ?? null); if (!s) return; s.free = false; const e = this.d.createCommandEncoder(); this.mark(e, s.set, { beginningOfPassWriteIndex: 0 }); this.d.queue.submit([e.finish()]); }
  /** Milliseconds between the marks, once the card is through. */ async stop(): Promise<number | null> {
    const s = this.now; this.now = null; if (!s) return null; const e = this.d.createCommandEncoder(); this.mark(e, s.set, { endOfPassWriteIndex: 1 }); e.resolveQuerySet(s.set, 0, 2, s.raw, 0); e.copyBufferToBuffer(s.raw, 0, s.read, 0, 16); this.d.queue.submit([e.finish()]);
    try { await s.read.mapAsync(GPUMapMode.READ); const [a, b] = new BigUint64Array(s.read.getMappedRange()); s.read.unmap(); s.free = true; const ms = Number(b - a) / 1e6; return ms > 0 && ms < 1000 ? ms : null; } catch { return null; }
  }
}
