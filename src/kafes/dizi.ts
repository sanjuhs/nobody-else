/** Küçük sayı tabloları: base64 içinde dörtlük (4 bit) akışı. 0–14 tek dörtlük; 15 → iki dörtlük (8 bit); o da 255 ise dört dörtlük (16 bit). */
export const baytlar = (s: string): Uint8Array => { const b = atob(s), y = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) y[i] = b.charCodeAt(i); return y; };
/** Sıradaki işaretsiz sayı. */
export function okur(B: Uint8Array): () => number { let p = 0; const d = () => { const v = B[p >> 1]; return p++ & 1 ? v >> 4 : v & 15; }; return () => { let u = d(); if (u < 15) return u; u = d() << 4; u |= d(); if (u < 255) return u + 15; u = d() << 12; u |= d() << 8; u |= d() << 4; return u | d(); }; }
/** Geliştirme anı: sayıları akışa yazar. */
export function yazar(l: Iterable<number>): Uint8Array { const d: number[] = []; for (const u of l) { if (u < 15) d.push(u); else if (u < 270) d.push(15, (u - 15) >> 4, (u - 15) & 15); else { if (u > 65535) throw new Error('dizi: sayı 16 bite sığmadı'); d.push(15, 15, 15, u >> 12, (u >> 8) & 15, (u >> 4) & 15, u & 15); } } const B = new Uint8Array(Math.ceil(d.length / 2)); d.forEach((v, i) => { B[i >> 1] |= i & 1 ? v << 4 : v; }); return B; }
export const isaretsiz = (r: number) => (r < 0 ? -2 * r - 1 : 2 * r);
export const isaretli = (u: number) => (u & 1 ? -((u + 1) >> 1) : u >> 1);
