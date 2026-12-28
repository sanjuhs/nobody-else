/**
 * Bir telin bir pikseli örten payı: şeridin (yarıçap r, eksene uzaklık d) birim piksel karesiyle kesişim alanı. Titremeyen tek yol.
 * Karenin eksene dik izdüşümü yamuktur (genişlik c ve s olan iki kutunun evrişimi); F onun birikimlisi. Kutu c, sütun adımına eşit olduğundan sütun toplamı her konumda tam 2r/c çıkar.
 * Uçta pay, ana eksendeki pikselin (sütunun) ne kadarının telin içinde kaldığıdır: art arda gelen iki parça birbirini tam tamamlar, telin toplam alanı 2·r·boy olur.
 */
export function kaplama(d: number, r: number, cx: number, cy: number): number {
  const c = Math.max(Math.abs(cx), Math.abs(cy)), s = Math.min(Math.abs(cx), Math.abs(cy)), A = (c + s) / 2, B = (c - s) / 2;
  const F = (x: number): number => { const u = Math.abs(x), g = u < B ? u / c : u < A ? 0.5 - (A - u) ** 2 / (2 * c * s) : 0.5; return x < 0 ? -g : g; }; return F(d + r) - F(d - r);
}
export const KAPSAMA_WGSL = /* wgsl */ `
fn kF(x: f32, c: f32, s: f32) -> f32 { let u = abs(x); let A = 0.5 * (c + s); let B = 0.5 * (c - s); let k = max(A - u, 0.0); return sign(x) * select(0.5 - k * k / max(2.0 * c * s, 1e-9), u / c, u < B); }
fn kaplama(d: f32, r: f32, y: vec2f) -> f32 { let a = abs(y); let c = max(a.x, a.y); let s = min(a.x, a.y); return kF(d + r, c, s) - kF(d - r, c, s); }
/** Ana eksende [p - 0,5; p + 0,5] sütununun [a, b] ile örtüşen payı. */
fn ucPayi(p: f32, a: f32, b: f32) -> f32 { return clamp(min(p + 0.5, max(a, b)) - max(p - 0.5, min(a, b)), 0.0, 1.0); }`;

/** Tek parça (x0,y0)-(x1,y1), yarıçap r → w×h kapsama resmi (sınama; WGSL'in aynısı). */
export function telCiz(w: number, h: number, x0: number, y0: number, x1: number, y1: number, r: number, v = new Float64Array(w * h)): Float64Array {
  const L = Math.hypot(x1 - x0, y1 - y0), cx = (x1 - x0) / L, cy = (y1 - y0) / L, yatay = Math.abs(cx) >= Math.abs(cy), [a, b] = yatay ? [Math.min(x0, x1), Math.max(x0, x1)] : [Math.min(y0, y1), Math.max(y0, y1)];
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const X = i + 0.5, Y = j + 0.5, d = (X - x0) * cy - (Y - y0) * cx, p = yatay ? X : Y, u = Math.min(1, Math.max(0, Math.min(p + 0.5, b) - Math.max(p - 0.5, a))); if (u > 0) v[j * w + i] += u * kaplama(d, r, cx, cy); }
  return v;
}
