/**
 * FENER KILDA: kıl kaydının (`src/kil/kil.wgsl` `Kare`, 384 bayt) dördüncü ışığı ve saçın fener haritasındaki kaba tutamları. `src/kil`e dokunmaz.
 *   Sayfa bir kez: `kilSar(kilEki)`.  Parça her karede `kilFenerYaz`.  Gölgelendirici yarısı `src/alet/yama/fener.ts`.
 * Kayıtta dördüncü ışığın ilk satırını başın yeri tutuyor. Fener yanarken yer, dönüşün üçüncü sütununun durduğu üç boş w'ye geçer (sütun öbür ikisinden çıkar) ve ışık sayısı 4 olur;
 * sönükken hiçbir şey kopyalanmaz, kayıt `kil/ek.ts`in yazdığı gibidir. Dolgu lambası yerinde kalır.
 */
import { Cizim, type Kaynaklar } from '../../cizici/boru.ts';
import type { KilEk } from '../../kil/ek.ts';
import type { Kil } from '../../kil/kil.ts';
import type { Gpu } from '../../ortak/gpu.ts';
import type { V3 } from '../../sozlesme/kafa.ts';
import { yonPaket } from './yon.ts';
import TUTAM from './tutam.wgsl?raw';

/** [kaynak, hedef, boy], bayt: ışık (yer, paketli yön, E, d²) · sh[6..8].w ← başın yeri · ışık sayısı. */
const KOPYA = [[0, 352, 32], [32, 220, 4], [36, 236, 4], [40, 252, 4], [44, 76, 4]] as const;
let kayit: GPUBuffer | null = null, acik = false, kil: Kil | null = null;
/** E: eksende 0,35 m'de ışınım (renkli, W/m²); T: başın yer değiştirmesi (`BasHareketi.T`). null: fener sönük. */
export function kilFenerYaz(g: Gpu, f: { yer: V3; yon: V3; E: V3; T: V3 } | null): void {
  acik = !!f; if (!f) return; kayit ??= g.tampon(48); const v = new Float32Array([...f.yer, yonPaket(f.yon), ...f.E, 0.1225, ...f.T, 0]); new Uint32Array(v.buffer)[11] = 4; g.d.queue.writeBuffer(kayit, 0, v);
}
export function kilBirak(): void { acik = false; kayit?.destroy(); kayit = null; }
/** Kıl ekini saran tek çağrı; aynı eki döndürür. */
export function kilSar<T extends Pick<KilEk, 'kil'>>(ek: T): T {
  const k = (kil = ek.kil), asil = k.gecisler; k.gecisler = (e, t, d) => { if (acik && kayit) for (const [a, b, n] of KOPYA) e.copyBufferToBuffer(kayit, a, k.ic.kare, b, n); asil.call(k, e, t, d); }; return ek;
}
/** Saçın haritadaki tutamları: kurulan çizim, fener haritasının geçişinde deriden sonra. */
export async function tutamKur(g: Gpu): Promise<(p: GPURenderPassEncoder, k: Kaynaklar) => void> {
  const hat = await Cizim.kur(g, 'fenerTutam', TUTAM, { hedef: [], fs: null, derinlik: { format: 'depth16unorm', depthCompare: 'less', depthWriteEnabled: true } }), sayi = g.duzgun(16); let son = -1;
  return (p, k) => { if (!kil) return; const n = kil.sayi.tel; if (n !== son) { son = n; g.d.queue.writeBuffer(sayi, 0, new Uint32Array([n, ADIM, 0, 0])); } hat.kullan(p, { ...k, kilTel: kil.ic.tel, kilUcgen: kil.ic.ucgen, tutam: sayi }); p.draw(6 * PARCA, Math.floor(n / ADIM)); };
}
/** Kaç telden biri; tutamda kaç parça (tutam.wgsl ile aynı). */ const ADIM = 5, PARCA = 4;
