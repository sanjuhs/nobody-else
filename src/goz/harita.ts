/** Açılış haritaları, üç bağımsız iş: sol göz, sağ göz, kostik. `isci` verilirse her biri ayrı Web Worker'da (sayfa donmaz). */
import { damarKur, type DamarHarita } from './damar.ts';
import { irisKur, type IrisHarita } from './iris.ts';
import { kostikKur } from './kostik.ts';
import type { Iris } from './kisilik.ts';
export interface GozHarita { iris: IrisHarita; damar: DamarHarita }
export interface Harita { L: GozHarita; R: GozHarita; kostik: Float32Array<ArrayBuffer> }
export type HaritaIs = { ad: 'L' | 'R' | 'kostik'; tohum: number; iris?: Iris; /** yalnız biri: iki işçiye bölünür */ parca?: 'iris' | 'damar' };
/** İki göz ayrı tohum: aynı adam, başka iris. Leke yalnız sağ gözde yoğun. */
export function haritaIsi(s: HaritaIs): GozHarita | Float32Array<ArrayBuffer> { if (s.ad === 'kostik') return kostikKur(); const L = s.ad === 'L', t = s.tohum + (L ? 11 : 23), iris = () => irisKur(t, { lekeli: !L, iris: s.iris }), damar = () => damarKur(t, L ? 1 : -1); return (s.parca === 'iris' ? { iris: iris() } : s.parca === 'damar' ? { damar: damar() } : { iris: iris(), damar: damar() }) as GozHarita; }
export async function haritaKur(tohum: number, isci?: () => Worker, iris?: Iris): Promise<Harita> {
  const bir_ = <T>(ad: HaritaIs['ad']): Promise<T> => (isci ? new Promise((tamam, olmaz) => { const w = isci(); w.onmessage = (e) => { tamam(e.data as T); w.terminate(); }; w.onerror = (e) => olmaz(new Error(`harita ${ad}: ${e.message}`)); w.postMessage({ ad, tohum, iris } satisfies HaritaIs); }) : Promise.resolve(haritaIsi({ ad, tohum, iris }) as T));
  const [L, R, kostik] = await Promise.all([bir_<GozHarita>('L'), bir_<GozHarita>('R'), bir_<Float32Array<ArrayBuffer>>('kostik')]); return { L, R, kostik };
}
