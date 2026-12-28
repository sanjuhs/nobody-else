/**
 * WebGPU'nun ince sarmalı. Kural: tek gönderim (dispatch) 30 ms'yi geçmesin; masaüstü aynı kartla çiziliyor, 2 saniyeyi geçen
 * gönderimde Windows kartı sıfırlar. Büyük işi satır / dilim olarak böl, her parçada `await g.bitti()`.
 */
import { ARKA } from './arka.ts';
import { HATSIRA, OKUMA } from './hatsira.ts';
export type Bag = GPUBindingResource | GPUBuffer | GPUTexture;
const kaynak = (b: Bag): GPUBindingResource => (b instanceof GPUBuffer ? { buffer: b } : b instanceof GPUTexture ? b.createView() : b);

/** Sayfanın açılışta kurduğu hatların istediği en az kart (gölgelendirici başına). Depo tamponu 9: kılın `donustur` geçişi. Öteki ikisi WebGPU'nun her kartta söz verdiği. Yeni hat bunu aşarsa sayfa sınaması KALDI der: ya hattı küçült ya burayı büyüt (o kartlar sayfayı kaybeder). */
export const EN_AZ = { maxStorageBuffersPerShaderStage: 9, maxSampledTexturesPerShaderStage: 16, maxStorageTexturesPerShaderStage: 4 } as const;

export class Gpu {
  /** Kayıp ya da yakalanmamış hata: sıradaki `bitti()` bunu fırlatır. */
  private hata: string | null = null;
  private constructor(readonly d: GPUDevice, readonly bilgi: string) {
    d.addEventListener('uncapturederror', (e) => { this.hata ??= (e as GPUUncapturedErrorEvent).error.message; });
    /* derleme sayacı ve sırası: bütün hatlar buradan geçer */ const D = d as unknown as Record<string, (q: { label?: string; vertex?: { module: object }; compute?: { module: object } }) => Promise<unknown>>, BOY = new WeakMap<object, [boy: number, ad: string]>(), M = d.createShaderModule?.bind(d); if (M) d.createShaderModule = (q) => { const m = M(q); BOY.set(m, [(q as { boy?: number }).boy /* budanmış metin: ağırlığı eskisi */ ?? q.code.length, q.label ?? '']); return m; }; for (const ad of ['createRenderPipelineAsync', 'createComputePipelineAsync']) { const f = D[ad]?.bind(d); if (f) D[ad] = (q) => { const [boy, modul] = BOY.get((q.compute ?? q.vertex)?.module ?? q) ?? [0, '']; return ARKA.derle(HATSIRA.iste(boy, () => f(q), modul, q.label)); }; }
    void d.lost.then((e) => { if (e.reason !== 'destroyed') this.hata = `CİHAZ KAYBI: ${e.message}`; });
  }
  static async ac(): Promise<Gpu> {
    const ad = await navigator.gpu?.requestAdapter({ powerPreference: 'high-performance' }); if (!ad) throw new Error('WebGPU yok');
    const L = ad.limits, iste = ['maxBufferSize', 'maxStorageBufferBindingSize', 'maxStorageBuffersPerShaderStage', 'maxTextureDimension3D', 'maxTextureDimension2D', 'maxSampledTexturesPerShaderStage',
      'maxStorageTexturesPerShaderStage', 'maxComputeWorkgroupStorageSize', 'maxComputeInvocationsPerWorkgroup', 'maxComputeWorkgroupSizeX', 'maxComputeWorkgroupSizeY', 'maxComputeWorkgroupSizeZ', 'maxBindingsPerBindGroup', 'maxColorAttachmentBytesPerSample'] as const;
    const ozellik = (['timestamp-query', 'float32-filterable', 'shader-f16', 'subgroups', 'texture-formats-tier1', 'texture-formats-tier2'] as GPUFeatureName[]).filter((f) => ad.features.has(f));
    const d = await ad.requestDevice({ requiredFeatures: ozellik, requiredLimits: Object.fromEntries(iste.map((k) => [k, L[k]])) });
    return new Gpu(d, `${ad.info.vendor} ${ad.info.architecture} ${ad.info.description} [${ozellik.join(' ')}]`);
  }
  kapat(): void { this.d.destroy(); }
  /** Kartın `EN_AZ`'a yetmeyen sınırı; yetiyorsa null. */
  eksik(): string | null { const k = (Object.keys(EN_AZ) as (keyof typeof EN_AZ)[]).find((k) => this.d.limits[k] < EN_AZ[k]); return k ? `${k}: ${this.d.limits[k]}, en az ${EN_AZ[k]}` : null; }

  /** Derleme hatasını satırıyla birlikte fırlatır. */
  async modul(kod: string, ad = 'wgsl'): Promise<GPUShaderModule> {
    /* hata burada satırıyla fırlatılır; kapsam olmazsa `hata`ya da yazılır, seçmeli bir parçanın reddi sonraki `bitti`de bütün yüzü düşürürdü */ await OKUMA.okut(kod.length, ad); this.d.pushErrorScope('validation'); const m = this.d.createShaderModule({ code: kod, label: ad }); void this.d.popErrorScope().catch(() => null); const h = (await m.getCompilationInfo()).messages.filter((x) => x.type === 'error');
    if (h.length) { const s = kod.split('\n'); throw new Error(`${ad}:\n${h.slice(0, 8).map((x) => `  ${x.lineNum}:${x.linePos} ${x.message}\n    ${(s[x.lineNum - 1] ?? '').trim().slice(0, 200)}`).join('\n')}`); }
    return m;
  }
  async boru(kod: string | GPUShaderModule, giris: string, sabit?: Record<string, number>, duzen: GPUPipelineLayout | 'auto' = 'auto'): Promise<GPUComputePipeline> {
    const module = typeof kod === 'string' ? await this.modul(kod, giris) : kod;
    return this.d.createComputePipelineAsync({ label: giris, layout: duzen, compute: { module, entryPoint: giris, ...(sabit ? { constants: sabit } : {}) } });
  }
  tampon(v: number | AllowSharedBufferSource, kullanim = GPUBufferUsage.STORAGE | GPUBufferUsage.COPY_DST | GPUBufferUsage.COPY_SRC, ad = ''): GPUBuffer {
    const n = typeof v === 'number' ? v : v.byteLength, b = this.d.createBuffer({ size: Math.ceil(n / 16) * 16, usage: kullanim, label: ad });
    if (typeof v !== 'number') this.d.queue.writeBuffer(b, 0, v); return b;
  }
  private sabitler = new WeakMap<object, GPUBuffer>();
  /** Hiç değişmeyen dizi (başın üçgenleri, UV'si, dinlenme yeri): aynı diziyi isteyen parçalar tek tamponu paylaşır. Üstüne YAZILMAZ, silinmez. */
  sabit(v: Float32Array | Uint32Array): GPUBuffer { let b = this.sabitler.get(v); if (!b) this.sabitler.set(v, b = this.tampon(v as Float32Array<ArrayBuffer>, GPUBufferUsage.STORAGE | GPUBufferUsage.INDEX | GPUBufferUsage.VERTEX | GPUBufferUsage.COPY_SRC | GPUBufferUsage.COPY_DST)); return b; }
  duzgun(v: number | AllowSharedBufferSource): GPUBuffer { return this.tampon(v, GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST); }
  doku(boy: [number, number] | [number, number, number], format: GPUTextureFormat, ek: Partial<GPUTextureDescriptor> = {}): GPUTexture {
    return this.d.createTexture({ size: boy, dimension: boy.length === 3 ? '3d' : '2d', format, usage: GPUTextureUsage.TEXTURE_BINDING | GPUTextureUsage.STORAGE_BINDING | GPUTextureUsage.COPY_DST | GPUTextureUsage.COPY_SRC, ...ek });
  }
  /** Tek küme (group 0) kısayolu: sıra numarası = binding. Birden çok küme için `kumeler`. */
  is(p: GPUComputePipeline, b: Record<number, Bag>, x: number, y = 1, z = 1, e?: GPUCommandEncoder): void { this.kumeler(p, [b], x, y, z, e); }
  kumeler(p: GPUComputePipeline, k: (Record<number, Bag> | GPUBindGroup)[], x: number, y = 1, z = 1, e?: GPUCommandEncoder): void {
    const c = e ?? this.d.createCommandEncoder(), g = c.beginComputePass(); g.setPipeline(p);
    k.forEach((b, i) => g.setBindGroup(i, b instanceof GPUBindGroup ? b : this.d.createBindGroup({ layout: p.getBindGroupLayout(i), entries: Object.entries(b).map(([n, r]) => ({ binding: Number(n), resource: kaynak(r) })) })));
    g.dispatchWorkgroups(x, y, z); g.end(); if (!e) this.d.queue.submit([c.finish()]);
  }
  /** Sıradaki iş bitene dek bekler, hatayı fırlatır, masaüstüne `nefes` ms verir. */
  async bitti(nefes = 1): Promise<void> {
    await this.d.queue.onSubmittedWorkDone(); if (nefes > 0) await new Promise((r) => setTimeout(r, nefes)); if (this.hata) throw new Error(this.hata);
  }
  async oku(b: GPUBuffer, bas = 0, boy = b.size - bas): Promise<ArrayBuffer> {
    const r = this.d.createBuffer({ size: boy, usage: GPUBufferUsage.MAP_READ | GPUBufferUsage.COPY_DST }), e = this.d.createCommandEncoder(); e.copyBufferToBuffer(b, bas, r, 0, boy); this.d.queue.submit([e.finish()]);
    await r.mapAsync(GPUMapMode.READ); const v = r.getMappedRange().slice(0); r.destroy(); if (this.hata) throw new Error(this.hata); return v;
  }
  /** Doku → sıkı dizilmiş baytlar (satır doldurması ayıklanır). `bayt` = piksel başına. */
  async dokuOku(t: GPUTexture, bayt: number): Promise<ArrayBuffer> {
    const { width: w, height: h, depthOrArrayLayers: n } = t, satir = Math.ceil((w * bayt) / 256) * 256, r = this.d.createBuffer({ size: satir * h * n, usage: GPUBufferUsage.MAP_READ | GPUBufferUsage.COPY_DST }), e = this.d.createCommandEncoder();
    e.copyTextureToBuffer({ texture: t }, { buffer: r, bytesPerRow: satir, rowsPerImage: h }, [w, h, n]); this.d.queue.submit([e.finish()]); await r.mapAsync(GPUMapMode.READ);
    const k = new Uint8Array(r.getMappedRange()), v = new Uint8Array(w * bayt * h * n); for (let i = 0; i < h * n; i++) v.set(k.subarray(i * satir, i * satir + w * bayt), i * w * bayt); r.destroy(); return v.buffer;
  }
}
