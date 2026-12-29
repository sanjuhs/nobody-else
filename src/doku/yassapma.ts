/**
 * YAŞIN NORMAL SAPMASI (8 ve 24): portrelerle bizim kare arasında kalan IŞIK lekesi (yüzeyin geniş eğimi: yanağın ortası, göz dış köşesi, alın kenarı). Boya değil: ışık haritaları, saçılma ve parıltı hep bu normali okur.
 * Köşe geçişinde (cizici/kose.wgsl) ağın normaline, derinin kendi u ve v yönünde (∂P/∂u, ∂P/∂v) eklenir; deriyle birlikte gider. 58'de ve 58 ile 90 arasında geçiş aynı kalır (bit bit).
 * Tablo: SAPMA_KUTU üstünde 6 bitlik ızgara (yasogrenci.ts biçimi). Kartta yeri: renk dizisinin 1. katmanında, yaş boyasının altındaki boş satırlar (yeni bellek yok).
 */
import { katsayi, ornekle } from './yasogrenci.ts';
import { SAPMA_TABLO } from './yassapmaharita.ts';
/** UV'de [x0, y0, en, boy] */ export const SAPMA_KUTU = [0.1, 0.2, 0.8, 0.7] as const;
/** kartın gözü; en çok eğim (tan 12°) */ export const SAPMA_N = 96, SAPMA_EN = 0.2126; /** karonun köşesi, yaş karosunun (q) köşesine göre */ export const SAPMA_YER = [64, 128] as const;
/** Ölçü: bütün yüzde sabit sapma (u, v); türev karesi için. */ export const SAPMA_DENE: { v: readonly [number, number] | null } = { v: null };
/** HER: at 24 this table bends the light the way his cheeks and chin do. Not hers. */ const HIS = 0;
let ac: Float32Array[] | null = null;
/** O yaşın karosu, rgba8 (r: u, g: v; 128 = sıfır). `w`: 8 ve 24'ün ağırlığı. */
export function sapmaKaro(w8: number, w24: number): Uint8Array<ArrayBuffer> {
  ac ??= SAPMA_TABLO.map((t) => ornekle(katsayi(t), t[0], SAPMA_N, SAPMA_N)); const o = new Uint8Array(4 * SAPMA_N * SAPMA_N), d = SAPMA_DENE.v;
  for (let i = 0; i < SAPMA_N * SAPMA_N; i++) for (let k = 0; k < 2; k++) o[4 * i + k] = Math.max(1, Math.min(255, Math.round(128 + (127 / SAPMA_EN) * (w8 * ac[k][i] + HIS * w24 * ac[2 + k][i] + (d ? (w8 + w24) * d[k] : 0))))); return o;
}
/** Köşe geçişinin kodu (cizici/kose.wgsl), derinin dokusunu okuyan bölümüyle. */
export const sapmaKose = (kod: string): string => SAPMA_WGSL + kod.replace('normalize(n + vec3f(0.0, 0.0, 1e-20))', (x) => `sapma(uvler[i], ${x}, tu, tv)`);
const SAPMA_WGSL = `
@bag var<uniform> dA: array<vec4f, 9>; @bag var dRenk: texture_2d_array<f32>; @bag var dOrn: sampler; // dA[7]: yaş ağırlıkları 8, 24, 58, 90 (doku/deri.wgsl DeriAyar)
fn sapma(uv: vec2f, n: vec3f, tu: vec3f, tv: vec3f) -> vec3f {
  let p = (uv - vec2f(${SAPMA_KUTU[0]}, ${SAPMA_KUTU[1]})) / vec2f(${SAPMA_KUTU[2]}, ${SAPMA_KUTU[3]}); if (dA[7].x + dA[7].y < 0.004 || any(p < vec2f(0.0)) || any(p > vec2f(1.0))) { return n; }
  let en = f32(textureDimensions(dRenk).x); let k = round(textureSampleLevel(dRenk, dOrn, (vec2f(0.25, 0.5) * en + vec2f(${SAPMA_YER[0]}.0, ${SAPMA_YER[1]}.0) + clamp(p * ${SAPMA_N}.0, vec2f(0.5), vec2f(${SAPMA_N}.0 - 0.5))) / en, 1, 0.0).xy * 25500.0) / 100.0;
  let e = (k - 128.0) * ${(SAPMA_EN / 127).toFixed(7)}; let a = tu - n * dot(n, tu); let b = tv - n * dot(n, tv); return normalize(n + e.x * a / max(length(a), 1e-9) + e.y * b / max(length(b), 1e-9));
}
`;
