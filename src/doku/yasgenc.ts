/**
 * GENÇ DERİ. 24 anahtarı portresinden ölçülmüştü, portredeki adam 30–31 okunuyor; bizde 34'tü ve 16–19 yaş da onun payıyla 22–35 çıkıyordu. Burada 24'ün pişmiş katmanı ve geniş boyası portreden genç tutulur:
 * alında yatay uzun iz yok, koyu benek ve kabartı yarıya, 1–3 cm'lik kahve / kızıl lekeler komşusuna yaklaşır. Portre uzaklığındaki eşi: gozag.wgsl gaGenc. 58 ve 90 buradan geçmez.
 * ŞAKAK CEBİ (8 ve 24, bakana göre sol): saçın örttüğü yerde boya ve doku ölçülmemişti; saç açılınca turuncu, düz bir yama kalıyordu. Boyası alından sürer, dokusu alnın aynasıdır (x → 320 − x).
 */
type Dizi = Float32Array<ArrayBuffer>;
const yum = (a: number, b: number, t: number): number => { const q = Math.min(1, Math.max(0, (t - a) / (b - a))); return q * q * (3 - 2 * q); };
/** Alın ve şakak (UV mm): kaşın üstü, kaş arası, kaş kuyruğunun arkası. */
export const alinPay = (x: number, y: number): number => { const d = Math.abs(x - 200); return Math.max(yum(308, 318, y), yum(284, 296, y) * Math.max(yum(14, 9, d), yum(74, 82, d))); };
/** Göz altı: torba ve ince kırışık. */ const gozAlti = (x: number, y: number): number => Math.exp(-(((Math.abs(x - 200) - 43) / 24) ** 4) - ((y - 264) / 13) ** 4);
/** Göz altının gençte açılması: ln melanin, ln kan, oksijen (gri-mor torba beş yıl ekliyordu). */ const GOZ_ALTI = [-0.10, -0.03, 0.07];
/** 24'ün pişmiş atomunun payı. a: yönü (0…π), ib: boy sırası, koyu: kaç L* koyulttuğu. */
export const gencAtom = (x: number, y: number, a: number, renk: number, ib: number, koyu: number): number => {
  const al = alinPay(x, y), ga = gozAlti(x, y), yat = 1 - yum(0.35, 0.65, Math.abs(Math.sin(a)));
  const d = Math.abs(x - 200), ya = yum(20, 32, d) * yum(100, 88, d) * yum(186, 200, y) * yum(268, 254, y) * (1 - al); /* yanak: hedefin 1,15–1,2 katı kabaydı */
  if (!renk) return (0.96 + (0.94 - 0.96) * al - 0.12 * ya) * (1 - 0.7 * al * yat) * (1 - 0.6 * ga); /* kabartı portredeki gibi: 0,5'te alın pudralı, mum gibi duruyordu (ince bant 0,55; aynı karenin 22 yaşında 0,9–1,0) */
  const k = koyu > 0 ? (ib ? 0.75 + (0.45 - 0.75) * al : 0.92 + (0.85 - 0.92) * al - 0.17 * ya) : 1 - 0.15 * al; return k * (ib ? 1 - 0.8 * al * yat : 1) * (1 - 0.6 * ga);
};
/** Alında ince ve kaba tanenin payı (24). */ export const gencTane = (x: number, y: number): number => 1 - 0.5 * alinPay(x, y);
/** 24'ün 3–8 mm'lik alacasının payı. */ export const gencAlaca = (x: number, y: number): number => 0.55 - 0.2 * alinPay(x, y);
/** Şakak cebinin ağırlığı (UV mm). */ export const cepPay = (x: number, y: number): number => Math.max(1 - yum(0.72, 1.12, Math.hypot((x - 121) / 42, (y - 332) / 33)), 0.75 * (1 - yum(0.6, 1.2, Math.hypot((x - 103) / 20, (y - 308) / 20))));
/** Cebin boyası [8, 24]: aynı yaşın alnı (ln melanin, ln kan, oksijen). */ const CEP = [[-3.33, -3.42, 0.46], [-3.45, -3.06, 0.69]] as const;
/** Geniş boyada [8, 24]: cep alnın rengine; 24'te alın, şakak ve yanağın 1–3 cm'lik lekesi komşu ortalamasına yaklaşır. `o`: karo (4 kanal, 0–255), kutu: UV kutusu, ar: 8 bitin aralığı. */
export function* gencYay(yas: number, o: Float32Array, n: number, m: number, kutu: readonly number[], ar: readonly (readonly [number, number])[]): Generator<undefined, void, undefined> {
  const X = (i: number): number => (kutu[0] + ((i + 0.5) / n) * kutu[2]) * 400, Y = (j: number): number => (kutu[1] + ((j + 0.5) / m) * kutu[3]) * 400;
  if (yas === 1) {
    const w = new Float32Array(n * m); for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) { const x = X(i), y = Y(j), d = Math.abs(x - 200); w[j * n + i] = Math.max(alinPay(x, y) * yum(366, 358, y) * yum(104, 94, d), 0.6 * yum(204, 214, y) * yum(262, 252, y) * yum(34, 42, d) * yum(98, 88, d)); }
    const s = 7, R = 16, g = Array.from({ length: 2 * R + 1 }, (_, q) => Math.exp(-0.5 * ((q - R) / s) ** 2));
    for (let c = 0; c < 3; c++) { let a = Float32Array.from(w, (v, i) => v * o[4 * i + c]), b = w.slice(); for (const [dx, dy] of [[1, 0], [0, 1]]) { const A = new Float32Array(n * m), B = new Float32Array(n * m); for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) { let p = 0, r = 0; for (let q = -R; q <= R; q++) { const x = i + q * dx, y = j + q * dy; if (x < 0 || y < 0 || x >= n || y >= m) continue; const k = y * n + x; p += g[q + R] * a[k]; r += g[q + R] * b[k]; } A[j * n + i] = p; B[j * n + i] = r; } a = A; b = B; yield; }
      for (let i = 0; i < n * m; i++) if (w[i] > 0.004 && b[i] > 1e-4) o[4 * i + c] += 0.82 * w[i] * (a[i] / b[i] - o[4 * i + c]); }
    for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) { const g = gozAlti(X(i), Y(j)); if (g > 0.004) GOZ_ALTI.forEach((d, c) => { o[4 * (j * n + i) + c] += (g * d * 255) / (ar[c][1] - ar[c][0]); }); }
  }
  for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) { const w = cepPay(X(i), Y(j)); if (w > 0.004) for (let c = 0; c < 3; c++) { const [l, u] = ar[c], q = 4 * (j * n + i) + c; o[q] += w * (((CEP[yas][c] - l) / (u - l)) * 255 - o[q]); } }
}
/** Cebin parıltısı [8, 24]: ln ayna, ln sıyıran, ln pürüz. Saçın örttüğü yer mat ölçülmüştü (alından 1–2,5 ln az): aynasız ten doygun, turuncu okunuyordu. */ const CEP_ISIK = [[0.05, 0.5, 0.03], [0.25, 0.9, 0.05]] as const;
export function cepIsik(yas: number, o: Float32Array, n: number, m: number, kutu: readonly number[], ar: readonly (readonly [number, number])[]): void {
  for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) { const w = cepPay((kutu[0] + ((i + 0.5) / n) * kutu[2]) * 400, (kutu[1] + ((j + 0.5) / m) * kutu[3]) * 400); if (w > 0.004) for (let c = 0; c < 3; c++) { const [l, u] = ar[c], q = 4 * (j * n + i) + c; o[q] += w * (((CEP_ISIK[yas][c] - l) / (u - l)) * 255 - o[q]); } }
}
/** Cebin dokusu: ölçülmemiş payı kadar alnın aynasından. Izgarayı yerinde değiştirir; dönen işlev atomların kopyasını ekler (`tohum`: hangisi kalsın). */
export function cepDoku(izgara: Float32Array, G: number): (o: Dizi) => Dizi {
  const W = new Float32Array(G * G), es = (x: number): number => Math.min(G - 1, Math.max(0, Math.floor(((320 - x) / 400) * G))), ham = izgara.slice();
  for (let j = 0; j < G; j++) for (let i = 0; i < G; i++) { const x = ((i + 0.5) / G) * 400, y = ((j + 0.5) / G) * 400, k = j * G + i, w = x < 160 ? cepPay(x, y) * (1 - Math.min(1, Math.max(0, ham[(2 * G * G + k) * 4]))) : 0; W[k] = w; if (w < 0.01) continue; const e = j * G + es(x); for (let kat = 0; kat < 3; kat++) for (let c = kat ? 0 : 1; c < (kat === 2 ? 3 : 4); c++) { const q = (kat * G * G + k) * 4 + c; izgara[q] += w * (ham[(kat * G * G + e) * 4 + c] - izgara[q]); } }
  return (o) => { const e: number[] = []; for (let i = 0; i < o.length; i += 8) { const x = 320 - o[i], y = o[i + 1]; if (x < 104 || x >= 160 || y < 292 || y > 368) continue; const w = W[Math.floor((y / 400) * G) * G + Math.floor((x / 400) * G)]; if (w > 0.02) e.push(x, y, -o[i + 2], o[i + 3], o[i + 4], o[i + 5], w * o[i + 6], w * o[i + 7]); } const c = new Float32Array(o.length + e.length); c.set(o); c.set(e, o.length); return c; };
}
