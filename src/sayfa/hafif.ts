/** HAFİF KİP: telefon ve küçük kart için az bellekli kurulum. Seçim açılışta bir kez yapılır, sürerken değişmez; tam kipte hiçbir boy ve hiçbir gölgelendirici değişmez.
 * Karar sırası: `?hafif=1|0` > dokunmatik ve küçük ekran > kartın kendisi (tümleşik, eski, telefon kartı ya da 1 GB'lık tampon veremeyen) > az bellekli aygıt. */
import type { GozHarita } from '../goz/harita.ts';
import type { Gpu } from '../ortak/gpu.ts';

/** Sayfa tarafı: adres ya da ekran karar verdiyse sonuç, yoksa `null` (karta bakılır). */
export function sayfaHafif(arama: URLSearchParams, dokunmatik: boolean, /** ekranın kısa kenarı, CSS pikseli */ kisa: number, /** `navigator.deviceMemory`, GB */ bellek?: number): boolean | null {
  const h = arama.get('hafif'); if (h === '1' || h === '0') return h === '1'; if (dokunmatik && kisa <= 900) return true; return bellek !== undefined && bellek <= 4 ? true : null;
}
/** Kartın kendisi küçük mü. Yazılım kartı (SwiftShader) sayılmaz: sınama araçları tam kipi ölçer. */
export function kartHafif(vendor: string, mimari: string, aciklama: string, enBuyukTampon: number): boolean {
  const v = vendor.toLowerCase(), m = mimari.toLowerCase(); if (/swiftshader|google/.test(`${v} ${m} ${aciklama}`.toLowerCase())) return false;
  if (/^(arm|qualcomm|img-tec|imagination|samsung|broadcom)/.test(v)) return true; if (v === 'intel') return !/^xe-(2|3)?hpg|^gen-12hp/.test(m); /* Arc dışındaki bütün Intel kartları tümleşik */
  if (v === 'nvidia' && /^(fermi|kepler|maxwell)/.test(m)) return true; if (/radeon(\(tm\))? (vega )?(\d+ )?graphics/i.test(aciklama)) return true; return enBuyukTampon < 2 ** 30;
}
export const hafifMi = (sayfa: boolean | null, g: Gpu): boolean => { if (sayfa !== null) return sayfa; const i = g.d.adapterInfo; return kartHafif(i?.vendor ?? '', i?.architecture ?? '', i?.description ?? g.bilgi, g.d.limits.maxBufferSize); };

/** Adından tanınan zayıf kartlar: AMD tümleşikleri ve küçükleri, NVIDIA'nın 2 GB'lıkları. Mimari adı ayıramaz: gcn-5 hem Vega 3 hem Vega 64 demek. */
const ZAYIF_AD = /radeon ?(\(tm\))?( (rx )?vega)?( (r\d|\d+))? graphics|radeon ?(\(tm\))? (hd \d{4}|5[2-5][05]x?|6[123][05])\b|\b(610|660|740|760|840|860)m\b|\brx ?(5[45]0x?|6[34]0)\b|\br[57] (m\d{3}|2\d0)\b|\bradeon pro (4[56][05]|5[56][05]x?)\b|vangogh|custom gpu 04|\bgt 10[13]0\b|\bgtx 1050\b(?! ti)|\bmx ?\d{3}\b|\bquadro p[4-6]\d0\b/i;
/** Chrome WebGPU'da kartın adını boş bırakır, Firefox satıcısını da; WebGL söyler (ilk kez ~0,2 sn). Yalnız mimarisi hem güçlü hem zayıf kart olabilene sorulur; okunamazsa ''. */
export function kartAdi(vendor: string, mimari: string): string {
  if (vendor && !/^(amd (gcn|rdna-[23])|nvidia pascal)/i.test(`${vendor} ${mimari}`)) return '';
  try { const g = new OffscreenCanvas(1, 1).getContext('webgl'); if (!g) return ''; const ad = g.getParameter(g.getExtension('WEBGL_debug_renderer_info')?.UNMASKED_RENDERER_WEBGL ?? g.RENDERER); g.getExtension('WEBGL_lose_context')?.loseContext(); return String(ad ?? ''); } catch { return ''; }
}
/** ZAYIF KART (usul açılış, usul.ts): hafif sürüm alan kartlar ile adından tanınan küçükler. Sürümün seçimine karışmaz: tam sürümü gören kart onu görmeyi sürdürür, yalnız açılışı yavaş yavaş yüklenir. */
export function zayifMi(vendor: string, mimari: string, ad: string, enBuyukTampon: number): boolean {
  if (/swiftshader|google/i.test(`${vendor} ${mimari} ${ad}`)) return false; return kartHafif(vendor, mimari, ad, enBuyukTampon) || ZAYIF_AD.test(ad) || (!vendor && /intel/i.test(ad) && !/arc\b.*\b[ab]\d{2,3}\b/i.test(ad)) /* satıcısını söylemeyen tarayıcı; Arc dışındaki Intel kartları tümleşik */;
}
export const kartZayif = (g: Gpu): boolean => { const i = g.d.adapterInfo, v = i?.vendor ?? '', m = i?.architecture ?? ''; return zayifMi(v, m, i?.description || kartAdi(v, m) || g.bilgi, g.d.limits.maxBufferSize); };

/** Kurulumun boyları. */
export interface Kip { hafif: boolean; /** UV ışık haritası, sekme, ana ışığın gölge karosu; dikiş haritaları [uv, uv/2, uv/4] */ uv: number; sekme: number; karo: number; dikis: [number, number, number]; /** iç çözünürlüğün üst sınırı, piksel */ enCok(en: number, boy: number, oran: number): number; /** başka yaşların saçından kalan pay (parça sayısı) */ genc: number }
export const TAM: Kip = { hafif: false, uv: 1024, sekme: 512, karo: 1024, dikis: [1024, 512, 256], enCok: () => 2560 * 1440, genc: 1 };
/** Aletlerden su ve ter UV haritalarını 1024 varsayar: hafif kipte onlar yok (`src/alet/kur.ts` `HAFIF_YOK`), haritalar küçük kalır. */
export const kipi = (hafif: boolean): Kip => (!hafif ? TAM : { uv: 512, sekme: 256, dikis: [512, 256, 128] as [number, number, number], hafif: true, karo: 512, genc: 0.85, /* telefonda CSS pikseli başına 1,4 × 1,4: 390 × 844'te 546 × 1182 */ enCok: (en: number, boy: number, oran: number) => Math.min(1280 * 800, (1.96 * en * boy) / Math.max(1, oran) ** 2) });
/** rgba8 kare harita, yarı boy (2 × 2 ortalaması). */
export const yarila = (v: Uint8Array<ArrayBuffer>): Uint8Array<ArrayBuffer> => { const n = Math.sqrt(v.length / 4), h = n / 2, o = new Uint8Array(4 * h * h); for (let y = 0; y < h; y++) for (let x = 0; x < h; x++) for (let c = 0; c < 4; c++) { const i = 4 * (2 * y * n + 2 * x) + c; o[4 * (y * h + x) + c] = (v[i] + v[i + 4] + v[i + 4 * n] + v[i + 4 * n + 4] + 2) >> 2; } return o; };
/** Göz haritalarının en büyük basamağı atılır: iris 1024 × 256, damar 1024². */
export const gozKucult = ({ iris: i, damar: d }: GozHarita): GozHarita => { const az = <T extends { w: number }>(v: T[]): T[] => (v.length > 1 && v[0].w >= 2048 ? v.slice(1) : v); return { iris: { renk: az(i.renk), yukseklik: az(i.yukseklik) }, damar: { keskin: az(d.keskin), yumusak: d.yumusak } }; };
