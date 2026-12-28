/**
 * Kaba baş: kulaksız, burunsuz, dudaksız; göz çukuru boş. Üç elipsoit + boyun (kaba örtük biçim g) ve yüzey noktalarında g'yi sıfıra çeken düzgün düzeltme:
 * f = g + Σ w·|p − c|³ + doğrusal. Normal tahmini gerekmez: uzaklık duygusunu g verir. Bakışımlı (x ≥ 0), mm.
 */
import { ADAM } from './adam.ts';
import type { Taban } from './kisi.ts';
import { boru, dogru, elips, kip, smin, type Alan } from './sdf.ts';

/** Kaba örtük biçim. */
function ortuk(v: Taban): Alan {
  const kafa = elips(...v.kafa), yuz = elips(...v.yuz), govde = elips(...v.govde), a = v.parca, boyun = boru(v.boyun, a ?? 3, 1e9), sirt = boru(v.sirt, a ?? 4, 1e9), kovuk = boru(v.kovuk, a ?? 3, 1e9);
  return (x, y, z) => smin(smin(smin(kafa(x, y, z), yuz(x, y, z), 30), boyun(x, y, z), 26), smin(smin(sirt(x, y, z), kovuk(x, y, z), 30), govde(x, y, z), 40), 34);
}

/** Bakışımlı doğrusal dizge: köşegenden eksen seçimli LDLᵀ, yalnız üst üçgen. Kalan satırlar 8 eksende bir güncellenir (bellek trafiği sekizde bire iner). */
function coz(A: Float64Array, b: Float64Array, n: number) {
  const yer = Array.from({ length: n }, (_, i) => i), degis = (T: Float64Array, p: number, q: number) => { const t = T[p]; T[p] = T[q]; T[q] = t; }, D = Float64Array.from({ length: n }, (_, i) => A[i * n + i]);
  for (let i = 0, i0 = 0; i < n; i++) {
    let p = i; for (let j = i + 1; j < n; j++) if (Math.abs(D[j]) > Math.abs(D[p])) p = j;
    if (p !== i) { for (let k = 0; k < i; k++) degis(A, k * n + i, k * n + p); for (let k = i + 1; k < p; k++) degis(A, i * n + k, k * n + p); for (let k = p + 1; k < n; k++) degis(A, i * n + k, p * n + k); degis(A, i * n + i, p * n + p); degis(D, i, p); degis(b, i, p); const u = yer[i]; yer[i] = yer[p]; yer[p] = u; }
    const S = A.subarray(i * n, i * n + n); for (let q = i0; q < i; q++) { const T = A.subarray(q * n, q * n + n), f = T[i] / T[q]; for (let k = i; k < n; k++) S[k] -= f * T[k]; }
    const d = 1 / S[i]; for (let j = i + 1; j < n; j++) { const f = S[j] * d; D[j] -= f * S[j]; b[j] -= f * b[i]; }
    if (i - i0 < 7) continue;
    const [T0, T1, T2, T3, T4, T5, T6, T7] = [0, 1, 2, 3, 4, 5, 6, 7].map((q) => A.subarray((i0 + q) * n, (i0 + q + 1) * n));
    for (let j = i + 1; j < n; j++) {
      const f0 = T0[j] / T0[i0], f1 = T1[j] / T1[i0 + 1], f2 = T2[j] / T2[i0 + 2], f3 = T3[j] / T3[i0 + 3], f4 = T4[j] / T4[i0 + 4], f5 = T5[j] / T5[i0 + 5], f6 = T6[j] / T6[i0 + 6], f7 = T7[j] / T7[i0 + 7], R = A.subarray(j * n, j * n + n);
      for (let k = j; k < n; k++) R[k] -= f0 * T0[k] + f1 * T1[k] + f2 * T2[k] + f3 * T3[k] + f4 * T4[k] + f5 * T5[k] + f6 * T6[k] + f7 * T7[k];
    }
    i0 = i + 1;
  }
  for (let i = n - 1; i >= 0; i--) { let s = b[i]; for (let k = i + 1; k < n; k++) s -= A[i * n + k] * b[k]; b[i] = s / A[i * n + i]; }
  const x = b.slice(); for (let i = 0; i < n; i++) b[yer[i]] = x[i]; return b;
}

const U = 1 / 50;
/** |r|³ + doğrusal düzeltmenin katsayıları: P noktalarında `deger`; yumusak: köşegen (büyükse noktayı daha gevşek tutar); ayna: x'e göre bakışımlı çekirdek. */
function katsayi(P: number[][], deger: number[], yumusak: number[], ayna: boolean): Float64Array {
  const n = P.length, N = n + (ayna ? 3 : 4), A = new Float64Array(N * N), b = new Float64Array(N);
  const cek = (p: number[], c: number[]) => { const y = (p[1] - c[1]) ** 2 + (p[2] - c[2]) ** 2, a = (p[0] - c[0]) ** 2 + y, e = (p[0] + c[0]) ** 2 + y; return U ** 3 * (a * Math.sqrt(a) + (ayna ? e * Math.sqrt(e) : 0)); };
  for (let i = 0; i < n; i++) {
    for (let j = i; j < n; j++) A[i * N + j] = cek(P[i], P[j]); A[i * N + i] += yumusak[i]; b[i] = deger[i];
    A[i * N + n] = 1; A[i * N + n + 1] = P[i][1] * U; A[i * N + n + 2] = P[i][2] * U; if (!ayna) A[i * N + n + 3] = P[i][0] * U;
  }
  return coz(A, b, N);
}
/** Dağınık noktalardan düzgün alan. */
export function uydur(P: number[][], deger: number[], yumusak: number[], ayna = true): Alan {
  const n = P.length, C = Float64Array.from(P.flat()), b = katsayi(P, deger, yumusak, ayna);
  return (x, y, z) => {
    const s = b[n] + b[n + 1] * y * U + b[n + 2] * z * U + (ayna ? 0 : b[n + 3] * x * U); let t = 0;
    for (let i = 0, k = 0; i < n; i++, k += 3) { const v = (y - C[k + 1]) ** 2 + (z - C[k + 2]) ** 2, a = (x - C[k]) ** 2 + v; t += b[i] * a * Math.sqrt(a); if (ayna) { const e = (x + C[k]) ** 2 + v; t += b[i] * e * Math.sqrt(e); } }
    return s + t * U * U * U;
  };
}
/** Aynasız üçlü: noktalardan düzgün kayma alanı. */
export function uydurUc(P: number[][], deger: number[][], yumusak: number): (x: number, y: number, z: number) => [number, number, number] {
  const n = P.length, C = Float64Array.from(P.flat()), [a, b, c] = [0, 1, 2].map((k) => katsayi(P, deger.map((d) => d[k]), P.map(() => yumusak), false));
  return (x, y, z) => {
    let s = 0, t = 0, u = 0; for (let i = 0, k = 0; i < n; i++, k += 3) { const r = (x - C[k]) ** 2 + (y - C[k + 1]) ** 2 + (z - C[k + 2]) ** 2, q = r * Math.sqrt(r); s += a[i] * q; t += b[i] * q; u += c[i] * q; }
    const q = U * U * U; x *= U; y *= U; z *= U; return [s * q + a[n] + a[n + 1] * y + a[n + 2] * z + a[n + 3] * x, t * q + b[n] + b[n + 1] * y + b[n + 2] * z + b[n + 3] * x, u * q + c[n] + c[n + 1] * y + c[n + 2] * z + c[n + 3] * x];
  };
}

export function tabanNoktalari(v: Taban = ADAM.taban): { P: number[][]; gevsek: number[] } {
  const P: number[][] = [], gevsek: number[] = [];
  for (const q of v.nokta.trim().split(/\s+/)) { const p = q.split(',').map(Number); P.push(p); gevsek.push(p[1] > 60 || (p[2] < 20 && p[0] + 60 > p[1]) ? 0.2 : 0.0015); }
  for (const [y, s] of v.kesit) for (const q of s.split(' ')) { const [x, z] = q.split(',').map(Number), p = [x, y, z]; if (P.some((o) => Math.hypot(o[0] - x, o[1] - y, o[2] - z) < 6)) continue; P.push(p); gevsek.push(y > 60 || z < 40 ? 0.4 : 0.008); }
  return { P, gevsek };
}

/** Düzeltilmiş kaba baş + `kat` (yavaş değişen ekler: boyun), `h` mm ızgarada örneklenmiş, üçüncü derece B-eğrisiyle okunur (C²). */
export function tabanKur(kat: (x: number, y: number, z: number, d: number) => number = (_x, _y, _z, d) => d, h = 4, v = ADAM.taban): Alan {
  const { P, gevsek } = tabanNoktalari(v), g = ortuk(v);
  // Omuz ve göğüste düzeltme sıfıra insin.
  for (const x of [0, 40, 80, 120, 160, 200]) for (const y of [-255, -215, -180]) for (const z of [-110, -60, -20, 30, 70]) if (y < -190 || x > 100 || z < -100) { P.push([x, y, z]); gevsek.push(-1); }
  for (const [x, y, z] of v.sifir) { P.push([x, y, z]); gevsek.push(-1); }
  // Düzeltme yüzeye dik yönde değişmesin: her noktanın 14 mm dışına ve içine aynı değer.
  const deger = P.map((p, i) => (gevsek[i] < 0 ? 0 : -g(p[0], p[1], p[2]))), yum = gevsek.map((w) => (w < 0 ? 0.05 : w)), n0 = P.length;
  for (let i = 0; i < n0; i++) {
    if (gevsek[i] < 0) continue; const [x, y, z] = P[i], e = 2, d = [g(x + e, y, z) - g(Math.abs(x - e), y, z), g(x, y + e, z) - g(x, y - e, z), g(x, y, z + e) - g(x, y, z - e)], l = Math.hypot(...d);
    for (const t of [14, -14]) { const q = [Math.max(0, x + t * d[0] / l), y + t * d[1] / l, z + t * d[2] / l]; if (P.some((o) => Math.hypot(o[0] - q[0], o[1] - q[1], o[2] - q[2]) < 9)) continue; P.push(q); deger.push(deger[i]); yum.push(0.3); }
  }
  const s = uydur(P, deger, yum);
  // Düzeltme pürüzsüzdür: 8 mm ızgarada hesaplanır, B-eğrisiyle okunur; yüzeyden uzakta gerekmez.
  const kaba = izgara([-24, -276, -136], [30, 53, 36], 8, (x, y, z) => { const a = g(x, y, z); return Math.abs(a) > 45 ? 0 : s(x, y, z); }, () => NaN);
  return izgara([-3 * h, -268, -128], [Math.ceil(215 / h) + 4, Math.ceil(412 / h) + 1, Math.ceil(276 / h) + 1], h, (x, y, z) => { const a = g(x, y, z); return Math.abs(a) > 34 ? a : kat(x, y, z, a + kaba(x, y, z)); }, (x, y, z) => { const a = g(x, y, z); return Math.abs(a) > 48 ? a : NaN; });
}

/** Alanı (x'e göre bakışımlı) ızgarada örnekler; üçüncü derece B-eğrisi okuyucu verir. `uzak`: 4³ düğümlük bloğun ortasında sorulur, sayı verirse blok o değerle dolar. */
function izgara(o: number[], n: number[], h: number, f: Alan, uzak: Alan): Alan {
  const [nx, ny, nz] = n, V = new Float64Array(nx * ny * nz), orta = Math.round(-o[0] / h), B = 4, m = 1.5 * h;
  for (let K = 0; K < nz; K += B) for (let J = 0; J < ny; J += B) for (let I = orta; I < nx; I += B) {
    const sabit = uzak(o[0] + I * h + m, o[1] + J * h + m, o[2] + K * h + m);
    for (let k = K; k < Math.min(nz, K + B); k++) for (let j = J; j < Math.min(ny, J + B); j++) for (let i = I; i < Math.min(nx, I + B); i++) V[(k * ny + j) * nx + i] = sabit === sabit ? sabit : f(o[0] + i * h, o[1] + j * h, o[2] + k * h);
  }
  for (let q = 0; q < V.length; q += nx) for (let i = 0; i < orta; i++) V[q + i] = V[q + 2 * orta - i];
  // B-eğrisi katsayıları: her eksende (1 4 1)/6 dizgesi.
  const sira = (bas: number, adim: number, m: number) => { const c = new Float64Array(m); for (let i = 1; i < m - 1; i++) { const w = 4 - c[i - 1]; c[i] = 1 / w; V[bas + i * adim] = (6 * V[bas + i * adim] - V[bas + (i - 1) * adim]) / w; } for (let i = m - 2; i > 0; i--) V[bas + i * adim] -= c[i] * V[bas + (i + 1) * adim]; };
  for (let k = 0; k < nz; k++) for (let j = 0; j < ny; j++) sira((k * ny + j) * nx, 1, nx);
  for (let k = 0; k < nz; k++) for (let i = 0; i < nx; i++) sira(k * ny * nx + i, nx, ny);
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) sira(j * nx + i, nx * ny, nz);
  const w = new Float64Array(24), u = 1 / h, S = new Float64Array(7);
  const agirlik = (t: number, k: number) => { const a = 1 - t; w[k] = a * a * a / 6; w[k + 1] = (3 * t * t * t - 6 * t * t + 4) / 6; w[k + 2] = (3 * a * a * a - 6 * a * a + 4) / 6; w[k + 3] = t * t * t / 6; if (kip) { w[k + 12] = -a * a / 2 * u; w[k + 13] = (1.5 * t * t - 2 * t) * u; w[k + 14] = (2 * a - 1.5 * a * a) * u; w[k + 15] = t * t / 2 * u; } };
  return (x, y, z) => {
    if (kip === 2) return dogru(S, x, y, z);
    const a = (x - o[0]) * u, b = (y - o[1]) * u, c = (z - o[2]) * u, i = Math.min(nx - 3, Math.max(1, a | 0)), j = Math.min(ny - 3, Math.max(1, b | 0)), k = Math.min(nz - 3, Math.max(1, c | 0)); agirlik(a - i, 0); agirlik(b - j, 4); agirlik(c - k, 8); let t = 0;
    if (!kip) { for (let r = 0; r < 4; r++) { let p = 0; for (let q = 0; q < 4; q++) { const e = ((k + r - 1) * ny + j + q - 1) * nx + i - 1; p += w[4 + q] * (V[e] * w[0] + V[e + 1] * w[1] + V[e + 2] * w[2] + V[e + 3] * w[3]); } t += w[8 + r] * p; } return t; }
    let gx = 0, gy = 0, gz = 0;
    for (let r = 0; r < 4; r++) { let p = 0, px = 0, py = 0; for (let q = 0; q < 4; q++) { const e = ((k + r - 1) * ny + j + q - 1) * nx + i - 1, v = V[e] * w[0] + V[e + 1] * w[1] + V[e + 2] * w[2] + V[e + 3] * w[3]; p += w[4 + q] * v; py += w[16 + q] * v; px += w[4 + q] * (V[e] * w[12] + V[e + 1] * w[13] + V[e + 2] * w[14] + V[e + 3] * w[15]); } t += w[8 + r] * p; gx += w[8 + r] * px; gy += w[8 + r] * py; gz += w[20 + r] * p; }
    S[0] = x; S[1] = y; S[2] = z; S[3] = t; S[4] = gx; S[5] = gy; S[6] = gz; return t;
  };
}
