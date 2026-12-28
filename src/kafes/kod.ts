/** Uyarlanan ikili aralık kodu (LZMA'daki gibi) + üstel sınıflı işaretli sayı: `hedef_tablo.ts` bununla sıkışır. Okuma ve yazma aynı bağlam sırasını izler. */
type Olasilik = Uint16Array;
/** Bağlam başına: 16 sınıf biti, sonra sınıfın ilk üç alt biti (8 × 16). */
const BOY = 16 + 128, ac = (n: number) => new Uint16Array(n * BOY).fill(1024);
function sayi(bit: (P: Olasilik, i: number, b?: number) => number, P: Olasilik, c: number, v?: number): number {
  const o = c * BOY, u = v === undefined ? 0 : (v < 0 ? -2 * v - 1 : 2 * v) + 1; let k = 0; while (bit(P, o + k, v === undefined ? undefined : +(u >> (k + 1) > 0))) k++;
  let y = 1; for (let i = k - 1; i >= 0; i--) { const d = k - 1 - i; y = 2 * y + bit(P, o + 16 + (d < 3 ? 8 * k + (y & 7) % (1 << d) + (1 << d) - 1 : 8 * k + 7), v === undefined ? undefined : (u >> i) & 1); }
  y--; return y & 1 ? -((y + 1) >> 1) : y >> 1;
}
/** (bağlam) → sıradaki işaretli sayı. */
export function kodOku(B: Uint8Array, baglam: number): (c: number) => number {
  let p = 5, ar = 0xffffffff, kod = ((B[1] << 24) | (B[2] << 16) | (B[3] << 8) | B[4]) >>> 0; const P = ac(baglam);
  const bit = (P: Olasilik, i: number) => { const s = (ar >>> 11) * P[i]; let b = 0; if (kod < s) { ar = s; P[i] += (2048 - P[i]) >> 4; } else { b = 1; kod = (kod - s) >>> 0; ar -= s; P[i] -= P[i] >> 4; } while (ar < 0x1000000) { ar = (ar << 8) >>> 0; kod = ((kod << 8) | (B[p++] ?? 0)) >>> 0; } return b; };
  return (c) => sayi(bit, P, c);
}
/** Geliştirme anı: yaz(bağlam, sayı); son() → baytlar. */
export function kodYaz(baglam: number): { yaz: (c: number, v: number) => void; boy: () => number; son: () => Uint8Array } {
  const o: number[] = []; let alt = 0, ar = 0xffffffff; const P = ac(baglam), tasi = () => { const b = Math.floor(alt / 0x1000000); if (b > 255) { let i = o.length - 1; while (o[i] === 255) o[i--] = 0; o[i]++; } o.push(b & 255); alt = (alt % 0x1000000) * 256; };
  const bit = (P: Olasilik, i: number, b = 0) => { const s = (ar >>> 11) * P[i]; if (!b) { ar = s; P[i] += (2048 - P[i]) >> 4; } else { alt += s; ar -= s; P[i] -= P[i] >> 4; } while (ar < 0x1000000) { tasi(); ar = (ar << 8) >>> 0; } return b; };
  o.push(0); return { yaz: (c, v) => { sayi(bit, P, c, v); }, boy: () => o.length, son: () => { for (let i = 0; i < 5; i++) tasi(); return Uint8Array.from(o); } };
}
