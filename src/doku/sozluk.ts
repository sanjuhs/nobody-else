/**
 * ÇİZGİ SÖZLÜĞÜ: ince kırışık ağı, birkaç yüz UZUN, süren, birbirine değince birleşen sığ oluktan. Veri `cizgisozluk.ts` (fotoğraftan yalnız çizginin yolu ve derinliği), çizen harita.wgsl `sozluk`.
 * Yer şablon UV'sinde: biçim değişse de çizgi aynı deri noktasında kalır. 64'lük harfler, çizgi başına 7: x 2, y 2 (400 mm / 4096), ilk yön (2π / 64), nokta sayısı, derinlik × 4 + iki ucun birleşik olup olmadığı (2 bit);
 * sonra her noktaya bir harf: dönüş (16 basamak, 4°) × 4 + derinlik payı (4 basamak). Adım 1,5 mm.
 */
const HARF = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/', ADIM = 1.5, PAY = [0.3, 0.6, 0.9, 1.25];
/** → parça başına 8 sayı: ax ay bx by (UV karesinde mm), uçlardaki derinlik (mm), en (mm, yarı yükseklikte), 0. `en`: sığ çizgininki; derin olan daha geniş. */
export function sozlukAc(t: string, mm: number, guc = 1, en = 0.35): Float32Array<ArrayBuffer> {
  const o: number[] = [], h = (i: number) => HARF.indexOf(t[i]), g = mm / 400;
  for (let i = 0; i + 7 < t.length;) {
    let x = ((h(i) * 64 + h(i + 1) + 0.5) / 4096) * 400, y = ((h(i + 2) * 64 + h(i + 3) + 0.5) / 4096) * 400, a = (h(i + 4) / 32) * Math.PI; const n = h(i + 5), k = h(i + 6), D = guc * 0.006 * 16 ** ((k >> 2) / 15); i += 7; const p: number[][] = [];
    for (let j = 0; j <= n; j++) { const c = h(i++); if (j) { x += ADIM * Math.cos(a); y += ADIM * Math.sin(a); } if (j && j < n) a += (((c >> 2) - 7.5) * 4 * Math.PI) / 180; p.push([x, y, PAY[c & 3]]); }
    // Uçta sönüş: boyun %40'ı boyunca, yalnız gerçek uçta (başka çizgiye değen uç derin kalır). Ara noktalar Catmull–Rom: köşe görünmez.
    const N = 2 * n, q = (s: number, m: number) => { const j = Math.min(n - 1, Math.floor(s)), f = s - j, P = (e: number) => (e < 0 ? 2 * p[0][m] - p[1][m] : e > n ? 2 * p[n][m] - p[n - 1][m] : p[e][m]), [A, B, C, E] = [P(j - 1), P(j), P(j + 1), P(j + 2)]; return 0.5 * (2 * B + (C - A) * f + (2 * A - 5 * B + 4 * C - E) * f * f + (3 * B - A - 3 * C + E) * f * f * f); };
    let son: number[] | null = null; const w = en * (1 + Math.min(1, D / 0.08));
    for (let j = 0; j <= N; j++) { const s = j / N, u = Math.min(k & 2 ? 1 : s / 0.4, k & 1 ? 1 : (1 - s) / 0.4, 1), v = [q(j / 2, 0) * g, q(j / 2, 1) * g, D * Math.max(0.15, q(j / 2, 2)) * u * u * (3 - 2 * u)]; if (son) o.push(son[0], son[1], v[0], v[1], son[2], v[2], w, 0); son = v; }
  }
  return new Float32Array(o);
}
