/** 90'IN İNCE KABARTISI: ağın taşıyamadığı 1–5 mm'lik çatlak, kırışık ağı ve pütür (kil resimlerinin gölgesinden çözülmüştür). Tablo açılıştan sonra parça parça açılır, leke dokusunun boş duran 4. kanalına yazılır; 58'de ve gençte okunmaz. */
import { baytlar } from '../kafes/dizi.ts';
import { kodOku } from '../kafes/kod.ts';
export const BAGLAM = 16, KG = 32; /** kanaldaki 1 bayt kaç mm (128 = 0). */ export const KAB_MM = 0.003;
export interface KabTablo { readonly n: number; readonly adim: number; readonly kap: string; readonly kod: string }
/** Satır satır, komşudan tahminle: `sayi(bağlam, tahmin, sıra)` farkı verir (okurken koddan, yazarken hedeften). */
function* sirali(n: number, sayi: (c: number, t: number, i: number) => number): Generator<undefined, Int32Array, undefined> {
  const Q = new Int32Array(n * n); for (let j = 0; j < n; j++) { for (let i = 0; i < n; i++) { const o = j * n + i, w = i ? Q[o - 1] : 0, k = j ? Q[o - n] : 0, kw = i && j ? Q[o - n - 1] : 0, ke = j && i < n - 1 ? Q[o - n + 1] : 0, w2 = i > 1 ? Q[o - 2] : 0, b = Math.abs(w) + Math.abs(k) + 0.5 * (Math.abs(kw) + Math.abs(ke) + Math.abs(w2)), t = Math.round(0.95 * w + 0.8 * k - 0.6 * kw - 0.2 * w2), c = b < 0.4 ? 0 : b < 1.1 ? 1 : b < 2.1 ? 2 : b < 3.6 ? 3 : b < 6 ? 4 : b < 10 ? 5 : b < 18 ? 6 : 7; Q[o] = t + sayi(c + (t ? 8 : 0), t, o); } if ((j & 7) === 7) yield; } return Q;
}
/** Yazan araç için bir kerede. */ export const sira = (n: number, sayi: (c: number, t: number, i: number) => number): Int32Array => { const g = sirali(n, sayi); let r; do r = g.next(); while (!r.done); return r.value; };
/** Yükseklik, mm (n × n). */
export function* kabAc(k: KabTablo): Generator<undefined, Float32Array, undefined> { const oku = kodOku(baytlar(k.kod), BAGLAM), Q = yield* sirali(k.n, (c) => oku(c)); const o = new Float32Array(Q.length); /* `from(dizi, işlev)` 40 ms sürüyordu */ for (let i = 0; i < o.length; i++) { o[i] = Q[i] * k.adim; if ((i & 65535) === 65535) yield; } return o; }
/** Kaplama 0–1: kutudaki (x, y) 0–1 yerde kendi kabartısı ölçülmüş mü. */
export const kaplama = (k: KabTablo) => { const v = Uint8Array.from(k.kap, (c) => 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/'.indexOf(c)); return (x: number, y: number): number => { const X = Math.max(0, Math.min(KG - 1.001, x * KG - 0.5)), Y = Math.max(0, Math.min(KG - 1.001, y * KG - 0.5)), i = Math.floor(X), j = Math.floor(Y), f = X - i, g = Y - j, o = j * KG + i; return ((v[o] * (1 - f) + v[o + 1] * f) * (1 - g) + (v[o + KG] * (1 - f) + v[o + KG + 1] * f) * g) / 63; }; };
/** Yönsüz pütür: yaşlı derinin çakıl gibi kubbecikleri (sarsılmış kafes, en yakın iki ortanın farkı), mm; ortası sıfır. `t`: teksel / mm. Kil yakın çekiminde 0,8–1,4 mm. */
export const PUTUR = { boy: 1.0, guc: 0.016 };
function* puturler(boy: number, t: number): Generator<undefined, Float32Array, undefined> {
  const L = PUTUR.boy * t, m = Math.ceil(boy / L) + 3, X = new Float32Array(m * m), Y = new Float32Array(m * m), r = (i: number, k: number): number => { const s = Math.sin(i * 12.9898 + k * 78.233) * 43758.5453; return s - Math.floor(s); }, o = new Float32Array(boy * boy); for (let i = 0; i < m * m; i++) { X[i] = ((i % m) - 1 + r(i, 1)) * L; Y[i] = (Math.floor(i / m) - 1 + r(i, 2)) * L; }
  for (let j = 0; j < boy; j++) { const b = Math.floor(j / L) + 1; for (let i = 0; i < boy; i++) { const a = Math.floor(i / L) + 1; let d1 = 1e9, d2 = 1e9; for (let q = b - 1; q <= b + 1; q++) for (let p = a - 1; p <= a + 1; p++) { const k = q * m + p, u = X[k] - i, v = Y[k] - j, d = u * u + v * v; if (d < d1) { d2 = d1; d1 = d; } else if (d < d2) d2 = d; } const f = (Math.sqrt(d2) - Math.sqrt(d1)) / L; o[j * boy + i] = PUTUR.guc * (f < 0.5 ? 2 * f - 2 * f * f - 0.32 : 0.18); } if ((j & 7) === 7) yield; } return o;
}
/** n² → boy²: kübik (Catmull–Rom), pütürle birlikte 4. kanala bayt olarak. `kap`: kaplama, `t`: teksel / mm. */
export function* kabYaz(H: Float32Array, n: number, K: Uint8Array, boy: number, t: number): Generator<undefined, void, undefined> {
  const P = yield* puturler(boy, t);
  const kat = n / boy, I = new Int32Array(4 * boy), W = new Float32Array(4 * boy); for (let i = 0; i < boy; i++) { const x = (i + 0.5) * kat - 0.5, a = Math.floor(x), t = x - a; [-1, 0, 1, 2].forEach((d, e) => { I[4 * i + e] = Math.max(0, Math.min(n - 1, a + d)); }); W.set([(-t + 2 * t * t - t ** 3) / 2, (2 - 5 * t * t + 3 * t ** 3) / 2, (t + 4 * t * t - 3 * t ** 3) / 2, (t ** 3 - t * t) / 2], 4 * i); }
  const A = new Float32Array(boy * n); for (let j = 0; j < n; j++) { const o = j * n; for (let i = 0; i < boy; i++) { const e = 4 * i; A[j * boy + i] = W[e] * H[o + I[e]] + W[e + 1] * H[o + I[e + 1]] + W[e + 2] * H[o + I[e + 2]] + W[e + 3] * H[o + I[e + 3]]; } if ((j & 63) === 63) yield; }
  for (let j = 0; j < boy; j++) { const e = 4 * j, a = I[e] * boy, b = I[e + 1] * boy, c = I[e + 2] * boy, d = I[e + 3] * boy; for (let i = 0; i < boy; i++) { const v = 128.5 + (P[j * boy + i] + W[e] * A[a + i] + W[e + 1] * A[b + i] + W[e + 2] * A[c + i] + W[e + 3] * A[d + i]) / KAB_MM; K[4 * (j * boy + i) + 3] = v < 1 ? 1 : v > 255 ? 255 : v; } if ((j & 63) === 63) yield; }
}
