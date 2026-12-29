/**
 * KAFA ŞABLONU: bütün modüllerin ortak ağı. Köşe sayısı, sırası, üçgenleri ve UV'si hiç değişmez; kişi, yaş, mimik yalnız `konum`u değiştirir.
 * Metre; +x adamın solu (izleyicinin sağı), +y yukarı, +z öne; köken iki kulak deliğinin ortası, Frankfurt düzlemi y = 0.
 */
export const BOLGELER = ['alin', 'kasarasi', 'sakak', 'gozalti', 'kazayagi', 'burunsirti', 'burunucu', 'burunkanadi', 'elmacik', 'yanak', 'oluk', 'ustdudakderisi', 'dudak', 'cene', 'cenealti', 'boyun', 'kulak', 'kafaderisi',
  'kapak', 'kapakici', 'agizici', 'burunici', 'govde'] as const;
export type Bolge = (typeof BOLGELER)[number];
/** Köşe başına 0–1, yumuşak geçişli. */
export type Maske = 'sac' | 'kas_L' | 'kas_R' | 'biyik' | 'cenesakal' | 'yanaksakal' | 'boyunsakal' | 'favori' | 'kulakkil';
export type V3 = [number, number, number];

export interface Kafa {
  /** Çizim ağı (en ince düzey). Dikişte köşe yinelenir; `asil[i]`: aynı yerdeki tek köşenin numarası. */
  konum: Float32Array; uv: Float32Array; ucgen: Uint32Array; asil: Uint32Array;
  /** UV karesinde 1 birim = 0,400 m (yüzde ±%15). */
  bolge: Uint8Array; maske: Record<Maske, Float32Array>;
  /** Deriden kemiğe uzaklık, m (kıkırdakta kıkırdağa). */ kalinlik: Float32Array;
  /** Köşenin alt çeneye bağlılığı: 0 kafatasıyla, 1 alt çeneyle döner; yanakta geçişli. */ cene: Float32Array;
  /** Aynı şablonun kaba düzeyleri: ışın vekili (~40 bin üçgen) ve fizik derisi (~10 bin köşe). `kose`: çizim ağındaki numaraları. */
  vekil: { kose: Uint32Array; ucgen: Uint32Array }; fizik: { kose: Uint32Array; ucgen: Uint32Array };
  /** Adlı nokta → köşe. iki yanda `_L` / `_R` (adamın solu / sağı). */ nokta: Record<string, number>;
  /** Sıralı köşe dizileri: kapak_ust_on_L, kapak_ust_arka_L, kapak_alt_on_L, kapak_alt_arka_L (…_R), dudak_ust_sinir, dudak_alt_sinir, dudak_ust_ic, dudak_alt_ic, kas_L, kas_R, sac_siniri. */ egri: Record<string, Uint32Array>;
  goz: Record<'L' | 'R', { merkez: V3; yaricap: number }>;
  /** HER: her face in her twenties, for what has to be laid out on it directly (lashes). */ young?: { konum: Float32Array; goz: Record<'L' | 'R', { merkez: V3 }> };
  /** HER: scanned movement of each muscle, mm, by the corners of `fizik` (`person/movement.ts`). */ ifade?: Float32Array;
}
/** Dışa aktarılan baş klasörü: konum.npy, ucgen.npy, uv.npy, renk.npy (isteğe bağlı), goz.json {sol, sag}, nokta.json {ad: [x, y, z]}. */
