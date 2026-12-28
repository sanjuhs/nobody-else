/** 8 VE 24'ÜN KENDİ YÜZEYİ: 58'inkinden farkı (mm), yüzün önündeki UV penceresinde. İnce desen (kubbe, tane) bununla o yaşın gerçek milimetresinde üretilir: 58'in yüzeyinde üretilince burun yanında ve göz altında 2–5 kat uzayıp life dönüyordu.
 * 90'ınki tablodan gelir (yuzey90.ts); bunlar sayfaya yazılmaz: yaş farkı (src/yas/hazir.ts `fark`) zaten açılışta hesaplanıyor, ızgaraya burada dökülür. Okuyan kubbe.wgsl `cgYas`. */
/** Pencere: düğüm (x0 + i) / N. Dışında kenardaki fark sürer (desen kırılmaz). Kart: yaş başına EN × BOY söz (3 × 10 bit, 0,05 mm). */
export const YP = { N: 400, X0: 104, Y0: 146, EN: 200, BOY: 216 } as const;
export const YPSOZ = 2 * YP.EN * YP.BOY;
/** Köşe alanı (3 bileşen) → pencerenin düğümleri; ağın kenarı dışında kalan düğüm komşudan dolar. */
export function pencere(uv: ArrayLike<number>, ucgen: ArrayLike<number>, V: ArrayLike<number>, kat = 1, p: { N: number; X0: number; Y0: number; EN: number; BOY: number } = YP): Float32Array {
  const { N, X0, Y0, EN, BOY } = p, O = new Float32Array(3 * EN * BOY); const D = new Uint8Array(EN * BOY);
  for (let t = 0; t < ucgen.length; t += 3) {
    const i = ucgen[t], j = ucgen[t + 1], k = ucgen[t + 2], ax = uv[2 * i] * N - X0, ay = uv[2 * i + 1] * N - Y0, bx = uv[2 * j] * N - X0, by = uv[2 * j + 1] * N - Y0, cx = uv[2 * k] * N - X0, cy = uv[2 * k + 1] * N - Y0;
    const x0 = Math.max(0, Math.ceil(Math.min(ax, bx, cx))), x1 = Math.min(EN - 1, Math.floor(Math.max(ax, bx, cx))), y0 = Math.max(0, Math.ceil(Math.min(ay, by, cy))), y1 = Math.min(BOY - 1, Math.floor(Math.max(ay, by, cy))); if (x0 > x1 || y0 > y1) continue; const A = (bx - ax) * (cy - ay) - (cx - ax) * (by - ay); if (Math.abs(A) < 1e-9) continue;
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) { const u = ((x - ax) * (cy - ay) - (cx - ax) * (y - ay)) / A, v = ((bx - ax) * (y - ay) - (x - ax) * (by - ay)) / A, w = 1 - u - v; if (u < -1e-6 || v < -1e-6 || w < -1e-6) continue; const q = y * EN + x; for (let e = 0; e < 3; e++) O[3 * q + e] = kat * (w * V[3 * i + e] + u * V[3 * j + e] + v * V[3 * k + e]); D[q] = 1; }
  }
  let bos: number[] = []; for (let q = 0; q < D.length; q++) if (!D[q]) bos.push(q); for (let tur = 0; tur < 12 && bos.length; tur++) { const dol: number[] = [], kal: number[] = []; for (const q of bos) { const x = q % EN, y = (q - x) / EN; let n = 0, a = 0, b = 0, c = 0; for (const r of [x + 1 < EN ? q + 1 : -1, x ? q - 1 : -1, y + 1 < BOY ? q + EN : -1, y ? q - EN : -1]) { if (r < 0 || !D[r]) continue; n++; a += O[3 * r]; b += O[3 * r + 1]; c += O[3 * r + 2]; } if (n) dol.push(q, a / n, b / n, c / n); else kal.push(q); } for (let i = 0; i < dol.length; i += 4) { const q = dol[i]; O[3 * q] = dol[i + 1]; O[3 * q + 1] = dol[i + 2]; O[3 * q + 2] = dol[i + 3]; D[q] = 1; } bos = kal; }
  return O;
}
/** Kartın iki penceresi (8, 24): o yaşın yeri − 58'in kubbe tablosu (kubbe.ts; 256 düğüm, (i + 0,625) / 256) aynı düğümde: tablonun kendi hatası da farka girer. `konum` 58'in köşeleri, `fark` 8 ve 24'ün farkı (art arda; m). */
export function yasYuzeyleri(uv: ArrayLike<number>, ucgen: ArrayLike<number>, konum: Float32Array, fark: Float32Array): Uint32Array<ArrayBuffer> {
  const { N, X0, Y0, EN, BOY } = YP, M = 256, T = pencere(uv, ucgen, konum, 1000, { N: M, X0: 0.625, Y0: 0.625, EN: M, BOY: M }), o = new Uint32Array(YPSOZ), n = konum.length, K = new Float32Array(n);
  for (let j = 0; j < 2; j++) { for (let i = 0; i < n; i++) K[i] = konum[i] + fark[n * j + i]; const O = pencere(uv, ucgen, K, 1000);
    for (let y = 0; y < BOY; y++) for (let x = 0; x < EN; x++) { const gx = Math.min(M - 1.001, ((X0 + x) / N) * M - 0.625), gy = Math.min(M - 1.001, ((Y0 + y) / N) * M - 0.625), a = Math.floor(gx), b = Math.floor(gy), fx = gx - a, fy = gy - b, q = 3 * (b * M + a), r = y * EN + x; let z = 0;
      for (let e = 0; e < 3; e++) { const t = (T[q + e] * (1 - fx) + T[q + 3 + e] * fx) * (1 - fy) + (T[q + 3 * M + e] * (1 - fx) + T[q + 3 * M + 3 + e] * fx) * fy; z |= (Math.min(511, Math.max(-512, Math.round((O[3 * r + e] - t) / 0.05))) + 512) << (10 * e); } o[j * EN * BOY + r] = z; } }
  return o;
}
/** Yaş hazırlığı (YasCanli.kur) farkı verir, deri (doku/deri.ts) kendi tamponuna yazar; hangisi önce kurulursa kurulsun. */
export const YUZEY = { veri: null as Uint32Array<ArrayBuffer> | null, yaz: null as ((v: Uint32Array<ArrayBuffer>) => void) | null, ver(v: Uint32Array<ArrayBuffer>): void { this.veri = v; this.yaz?.(v); }, bagla(f: (v: Uint32Array<ArrayBuffer>) => void): void { this.yaz = f; if (this.veri) f(this.veri); } };
