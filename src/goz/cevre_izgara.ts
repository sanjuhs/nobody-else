/** Göz çevresinin gerçek yer ızgarası (mm; iki göz × 48 × 32, ~1,5 mm arayla): `cevre.wgsl` hücreleri UV'de değil yüzeyde kurar. Baş yüzeyini bilen tarafta (derinin işçisi) hesaplanır; tablo burada değil, pakete iki kez girmesin. */
export const GX = 48, GY = 32;
/** UV kutuları: sol üst köşe (adamın sağı, solu), boy. `cevre_yer.wgsl` CVK, CVB ile aynı. */
const KUTU = [[0.3105, 0.606], [0.5085, 0.601]], EN = 0.178, BOY = 0.12;
export function cevreIzgara(yer: (u: number, v: number) => [number, number, number]): Float32Array {
  const son = new Float32Array(2 * GX * GY * 3);
  KUTU.forEach(([u0, v0], g) => {
    const ek = new Float32Array(GX * GY), h = 1 / 1024, ayri = (a: number[], b: number[]): boolean => Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]) + Math.abs(a[2] - b[2]) > 0.02; // ada dışında `yer` kenarın noktasını yineler: orada ölçü yok
    let P: (number[] | null)[] = []; for (let j = 0; j < GY; j++) for (let i = 0; i < GX; i++) { const o = [0, 0, 0]; let n = 0; for (let q = 0; q < 9; q++) { const u = u0 + ((i + (0.5 + (q % 3)) / 3) / GX) * EN, v = v0 + ((j + (0.5 + Math.floor(q / 3)) / 3) / GY) * BOY, p = yer(u, v); if (p[2] > 40 && ayri(p, yer(u + h, v)) && ayri(p, yer(u, v + h)) && ayri(p, yer(u - h, v)) && ayri(p, yer(u, v - h))) { for (let e = 0; e < 3; e++) o[e] += p[e]; n++; } } P.push(n > 7 ? o.map((v) => v / n) : null); }
    let top = 0, say = 0; P.forEach((p, q) => { const i = q % GX, j = Math.floor(q / GX); if (!p && i > 0.3 * GX && i < 0.7 * GX && j > 0.35 * GY && j < 0.8 * GY) { top += j; say++; } }); const orta = Math.round(say > 6 ? top / say : 0.6 * GY); // kapak açıklığının ortası: katlanan deri bunun üstünde (v büyüdükçe kaşa)
    const al = (i: number, j: number): number[] | null => (i < 0 || j < 0 || i >= GX || j >= GY ? null : P[j * GX + i]);
    for (let tur = 0; tur < GX && P.some((p) => !p); tur++) P = P.map((p, q) => { if (p) return p; const i = q % GX, j = Math.floor(q / GX), o = [0, 0, 0]; let n = 0; for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const r = al(i + a, j + b), s = al(i + 2 * a, j + 2 * b); if (r && s) { for (let e = 0; e < 3; e++) o[e] += 2 * r[e] - s[e]; n++; } } return n ? o.map((v) => v / n) : null; }); // kapak açıklığındaki boş düğüm komşudan doğrusal uzar
    // Kapak derisi kıvrımın altında katlanır: düz çizgi gerçek yoldan kısadır, hücreler dikine uzardı. Aradaki fark dik bir eksene (z) eklenir, komşu uzaklık gerçek yolun boyu olur.
    for (let i = 0; i < GX; i++) {
      let fazla = 0; const u = u0 + ((i + 0.5) / GX) * EN;
      for (let j = orta; j < GY; j++) {
        const a = P[(j - 1) * GX + i], b = P[j * GX + i]; let yol = 0, o = yer(u, v0 + ((j - 0.5) / GY) * BOY);
        for (let k = 1; k <= 4; k++) { const p = yer(u, v0 + ((j - 0.5 + k / 4) / GY) * BOY), d = Math.hypot(p[0] - o[0], p[1] - o[1], p[2] - o[2]); yol += d > 4 ? 0 : d; o = p; }
        const duz = a && b ? Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]) : 1e9; if (yol > 1.25 * duz) fazla += Math.sqrt(yol * yol - duz * duz); ek[j * GX + i] = fazla;
      }
    }
    for (let t = 0; t < 2; t++) { const e0 = ek.slice(); for (let q = 0; q < ek.length; q++) { const i = q % GX; ek[q] = (e0[i ? q - 1 : q] + 2 * e0[q] + e0[i < GX - 1 ? q + 1 : q]) / 4; } } // sütunlar arasında basamak olmasın: hücreyi yana sıkıştırıyordu
    P.forEach((p, q) => son.set(p ? [p[0], p[1], p[2] + ek[q]] : [((q % GX) + 0.5) * 1.5, (Math.floor(q / GX) + 0.5) * 1.5, 0], 3 * (g * GX * GY + q)));
  });
  return son;
}
