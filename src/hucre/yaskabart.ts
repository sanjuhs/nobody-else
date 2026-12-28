/** YAŞ KABARTISININ SON GEÇİŞİ (kart, açılışta arka planda, yaş başına bir kez): doku/yaskatman'ın pişirdiği katmanı yerinde düzeltir. Ne yaptığı yaskabart.wgsl'de, bölge sayıları kubbe.ts YASGOZ'da. */
import { erisilen } from '../cizici/buda.ts';
import gurKisa from '../doku/gurkisa.wgsl?raw';
import ham from './yaskabart.wgsl?raw';
export interface Kabart { /** boru hazır mı; ilk çağrıda arka planda derlemeye başlar */ hazir(): boolean; /** yaş sırası [8, 24, 90], 0 kabartı / 1 boya; her `yield` bir kart işi */ gec(i: number, renk: number): Generator<boolean, void, undefined>; /** ölçü oturumu: metni değiştirip yeniden derler */ metin(kod: string): void }
/** Ölçü oturumu: `ham` iken geçiş yapılmaz, katman yaskatman'ın bıraktığı gibi kalır; `son`: sayfadaki geçiş. */
export const KABART: { ham: boolean; son: Kabart | null } = { ham: false, son: null };
const KARO = 8, AD = ['hcYuk', 'hcRenk'] as const, BICIM = ['r16float', 'rgba8unorm'] as const;
/* AÇILIŞTA ÖNDEN: iki hattın metni de düzeni de baştan belli, ama katman ancak derinin haritaları bitince kuruluyordu; açılışın son 5–7 sn'si bu iki derlemeydi. Sayfa onları perdeyle birlikte ister, `yasKabartKur` aynı metni isteyince hazırını alır (eş düzenin bağı aynı hatta geçer). */
interface Onden { kod: string; L: GPUBindGroupLayout; layout: GPUPipelineLayout; m: GPUShaderModule; p: Promise<GPURenderPipeline>[] }
const ONDEN = new WeakMap<GPUDevice, Onden>();
/** Metin deriKod(0)'dan gelir, onda `gur` uzundur (dört köşe dört kez yazılı); bu iki hat da öteki pişen haritalar gibi kısa gövdeyle derlenir, değer aynı (doku/pisir_sina.ts). */ const kisaGur = (kod: string): string => { const y = kod.replace(/fn gur\([\s\S]*?\n\}\r?\n/, () => gurKisa); if (y === kod) console.warn('yaş kabartısı: `gur` bulunamadı, uzun metin derleniyor'); return y; };
/** Derinin bütün metninden yalnız bu geçişin ulaştığı işlevler (293 → 34 bin harf): kart süreci metni tek ipliğinde okurken görüntü durur, en uzunu buydu. `boy`: derleme süresi değişmedi, sıradaki yeri eski boyuyla kalsın (gpu.ts). */ const modul = (d: GPUDevice, kod: string): GPUShaderModule => d.createShaderModule({ label: 'yaş kabartısı', code: erisilen(kisaGur(kod) + ham, ['hcTam', 'hcYuk', 'hcRenk']), boy: kod.length + ham.length } as GPUShaderModuleDescriptor);
const betimle = (o: Pick<Onden, 'layout' | 'm'>, r: number): GPURenderPipelineDescriptor => ({ label: AD[r], layout: o.layout, vertex: { module: o.m, entryPoint: 'hcTam' }, fragment: { module: o.m, entryPoint: AD[r], targets: [{ format: BICIM[r] }] } });
export function yasKabartOnden(d: GPUDevice, kod: string, duzen: GPUBindGroupLayoutEntry[]): void {
  const L = d.createBindGroupLayout({ entries: duzen }), o = { kod, L, layout: d.createPipelineLayout({ bindGroupLayouts: [L] }), m: modul(d, kod) }, p = [0, 1].map((r) => d.createRenderPipelineAsync(betimle(o, r))); for (const q of p) q.catch(() => {}); ONDEN.set(d, { ...o, p });
}
/** kod: deriKod(0); duzen, bag: derinin kendi bağı; hedef: [yükseklik dizisi, renk dizisi], ilk: ilk yaş katmanının sırası. */
export function yasKabartKur(d: GPUDevice, kod: string, duzen: GPUBindGroupLayoutEntry[], bag: Record<number, GPUBindingResource>, hedef: readonly [GPUTexture, GPUTexture], ilk: readonly [number, number]): Kabart {
  const on = ONDEN.get(d)?.kod === kod ? ONDEN.get(d)! : null, L = on?.L ?? d.createBindGroupLayout({ entries: duzen }), layout = on?.layout ?? d.createPipelineLayout({ bindGroupLayouts: [L] }), K = d.createBindGroup({ layout: L, entries: Object.entries(bag).map(([i, resource]) => ({ binding: Number(i), resource })) }); let m: GPUShaderModule | null = on?.m ?? null, boru: (GPURenderPipeline | undefined)[] = [], basla = false;
  const betim = (r: number): GPURenderPipelineDescriptor => { m ??= modul(d, kod); return betimle({ layout, m }, r); };
  return (KABART.son = {
    hazir() { if (!basla) { basla = true; for (const r of [0, 1]) (on && kod ? on.p[r].catch(() => d.createRenderPipelineAsync(betim(r))) : d.createRenderPipelineAsync(betim(r))).then((p) => { boru[r] ??= p; }, () => {}); } return !!(boru[0] && boru[1]); },
    *gec(i, r) {
      if (KABART.ham) return;
      const p = (boru[r] ??= d.createRenderPipeline(betim(r))), A = hedef[r], S = A.width, q = S / KARO, T = d.createTexture({ label: 'yaş kabartısı', size: [S, S], format: BICIM[r], usage: GPUTextureUsage.RENDER_ATTACHMENT | GPUTextureUsage.COPY_SRC }), v = T.createView();
      for (let c = 0; c < KARO * KARO; c++) { const e = d.createCommandEncoder(), g = e.beginRenderPass({ colorAttachments: [{ view: v, loadOp: c ? 'load' : 'clear', clearValue: [0, 0, 0, 0], storeOp: 'store' }] }); g.setPipeline(p); g.setBindGroup(0, K); g.setScissorRect(q * (c % KARO), q * Math.floor(c / KARO), q, q); g.draw(3, 1, 0, i); g.end(); d.queue.submit([e.finish()]); yield true; }
      const e = d.createCommandEncoder(); e.copyTextureToTexture({ texture: T }, { texture: A, origin: [0, 0, ilk[r] + i] }, [S, S, 1]); d.queue.submit([e.finish()]); T.destroy(); yield true;
    },
    metin(y) { kod = ''; m = d.createShaderModule({ label: 'yaş kabartısı', code: y }); boru = []; } });
}
