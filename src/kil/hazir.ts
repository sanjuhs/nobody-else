/**
 * Açılış hesabı (teller, ayva tablosu, deri haritaları) iki yarıda: saç | sakal, kaş, kirpik, kulak. `ISCI.ac` verilirse iki Web Worker'da aynı anda koşar, ana iş parçacığı yalnız iletir ve birleştirir;
 * verilmezse ana iş parçacığında (Node sınamaları, işçi açılamayan ortam). Sonuç iki yolda da bit bit aynıdır.
 *   Vite sunucusu / deneme:  ISCI.ac = () => new Worker(new URL('../kil/isci.ts', import.meta.url), { type: 'module' });
 *   Tek dosyalık site:       import kod from '../kil/isci.ts?kod';  ISCI.ac = () => new Worker(URL.createObjectURL(new Blob([kod], { type: 'text/javascript' })), { type: 'module' });
 */
import type { Kafa } from '../sozlesme/kafa.ts';
import type { Kisi } from '../sozlesme/kisi.ts';
import { deriHaritasi } from './deri.ts';
import { ayvaTablo, birlestir, kilYari, type Teller, type Yari } from './kok.ts';
import { gencTeller } from './yas.ts'; import { HER } from '../person/person.ts'; import { longHair, scalpShade } from '../person/hair/pack.ts';
import { SACAYAR } from './yon.ts';

export const ISCI: { ac?: () => Worker } = {};
type Agsiz = Pick<Kafa, 'konum' | 'uv' | 'ucgen' | 'asil' | 'bolge' | 'maske' | 'egri' | 'goz' | 'young'>;
export interface KilIs { kafa: Agsiz; kisi: Kisi; yari: Yari; ayar: typeof SACAYAR; /** genç teller bu işte üretilmez: sayfa onları yüzden sonra ayrı işte ister (`Kil.gencTak`) */ gencsiz?: boolean }
export interface KilYari { teller: Teller; ayva?: Uint32Array<ArrayBuffer>; harita: Uint8Array<ArrayBuffer>; ms: number }
export interface KilHazir { teller: Teller; ayva: Uint32Array<ArrayBuffer>; tau: Uint8Array<ArrayBuffer>; kok: Uint8Array<ArrayBuffer>; /** Ana iş parçacığında geçen ve toplam süre. */ ms: { ana: number; toplam: number; yari: number[] } }
export function kilIsi({ kafa, kisi, yari, ayar, gencsiz }: KilIs): KilYari {
  const t0 = performance.now(); Object.assign(SACAYAR, ayar); const k = kafa as Kafa, teller = yari === 'sac' && HER.hair ? longHair(k, kisi.tohum) : kilYari(k, kisi, yari), h = yari === 'sac' && HER.hair ? { tau: scalpShade(k, 512), kok: new Uint8Array(0) } : deriHaritasi(k, teller, yari === 'sac' ? 'tau' : 'kok'); if (!gencsiz) teller.genc = gencTeller(k, kisi, teller, yari);
  return { teller, ...(yari === 'oteki' ? { ayva: ayvaTablo(k) } : {}), harita: yari === 'sac' ? h.tau : h.kok, ms: performance.now() - t0 };
}
export async function kilHazirla(k: Kafa, kisi: Kisi): Promise<KilHazir> {
  const t0 = performance.now(); let ana = 0; const kafa: Agsiz = { konum: k.konum, uv: k.uv, ucgen: k.ucgen, asil: k.asil, bolge: k.bolge, maske: k.maske, egri: k.egri, goz: k.goz, young: k.young }, is = (yari: Yari): KilIs => ({ kafa, kisi, yari, ayar: SACAYAR });
  const kos = (yari: Yari): Promise<KilYari> => { const ac = ISCI.ac, t = performance.now(); if (!ac) { const s = kilIsi(is(yari)); ana += performance.now() - t; return Promise.resolve(s); }
    return new Promise((tamam, olmaz) => { const w = ac(); w.onmessage = (e) => { tamam(e.data as KilYari); w.terminate(); }; w.onerror = (e) => { olmaz(new Error(`kıl işçisi (${yari}): ${e.message}`)); w.terminate(); }; w.postMessage(is(yari)); ana += performance.now() - t; }); };
  const [a, b] = await Promise.all([kos('sac'), kos('oteki')]), t = performance.now(), teller = birlestir(a.teller, b.teller); ana += performance.now() - t; return { teller, ayva: b.ayva!, tau: a.harita, kok: b.harita, ms: { ana, toplam: performance.now() - t0, yari: [a.ms, b.ms] } };
}
