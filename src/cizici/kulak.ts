/**
 * Kulak kepçesinin ışık geçiren inceliği, köşe başına: 1 − duvar / 12 mm (0: ışık geçmez). Duvar = karşı yüzün (normali ters, arkada) en yakın köşesine uzaklık, ağın kendisinden; biçim değişince kendiliğinden uyar.
 * Heliksin kenarı 3–6 mm, kepçe 6–9 mm; konkanın arkasında karşı yüz yoktur (taban başa yapışık): 0 çıkar, orada kızıl ışıma olmaz (gorus.wgsl).
 */
import { BOLGELER, type Kafa } from '../sozlesme/kafa.ts';
const R = 0.012, H = 0.004;
export function kulakInce(K: Pick<Kafa, 'konum' | 'bolge' | 'ucgen' | 'asil'>): Float32Array { const a = kulakInceAdim(K); for (;;) { const r = a.next(); if (r.done) return r.value; } }
/** Aynı hesap adım adım (~0,15 sn): beklerken arada kare çizilsin. */
export function* kulakInceAdim(K: Pick<Kafa, 'konum' | 'bolge' | 'ucgen' | 'asil'>): Generator<void, Float32Array, void> {
  const P = K.konum, n = K.bolge.length, no = BOLGELER.indexOf('kulak'), F = K.ucgen, as = K.asil, N = new Float32Array(3 * n), T = new Float32Array(n), W = new Float32Array(n) /* sorulan köşe: üçte bir, arasını yumuşatma doldurur */, kenar: number[] = [];
  for (let f = 0; f < F.length; f += 3) {
    const a = as[F[f]], b = as[F[f + 1]], c = as[F[f + 2]]; if (K.bolge[a] !== no) continue; kenar.push(a, b, b, c, c, a); const p = 3 * a, q = 3 * b, r = 3 * c, x = P[q] - P[p], y = P[q + 1] - P[p + 1], z = P[q + 2] - P[p + 2], u = P[r] - P[p], v = P[r + 1] - P[p + 1], w = P[r + 2] - P[p + 2], m = [y * w - z * v, z * u - x * w, x * v - y * u];
    for (const k of [p, q, r]) for (let j = 0; j < 3; j++) N[k + j] += m[j];
  }
  // 4 mm'lik kovalar; arama yakın kovadan uzağa, bulunandan uzağı kalınca durur
  const I: number[] = [], k = Math.ceil(R / H) + 1, U: [number, number, number, number][] = []; for (let x = -k; x <= k; x++) for (let y = -k; y <= k; y++) for (let z = -k; z <= k; z++) { const e = H * Math.hypot(Math.max(0, Math.abs(x) - 1), Math.max(0, Math.abs(y) - 1), Math.max(0, Math.abs(z) - 1)); if (e < R) U.push([x, y, z, e * e]); } U.sort((a, b) => a[3] - b[3]); const Un = U.length, Uy = Int8Array.from(U.flatMap((u) => u.slice(0, 3))), Ue = Float32Array.from(U, (u) => u[3]);
  for (const yan of [-1, 1]) {
    const J: number[] = [], en = [9, 9, 9], ust = [-9, -9, -9]; for (let i = 0; i < n; i++) { const l = Math.hypot(N[3 * i], N[3 * i + 1], N[3 * i + 2]); if (as[i] !== i || l === 0 || P[3 * i] * yan <= 0) continue; J.push(i); for (let j = 0; j < 3; j++) { N[3 * i + j] /= l; en[j] = Math.min(en[j], P[3 * i + j]); ust[j] = Math.max(ust[j], P[3 * i + j]); } } if (!J.length) continue; I.push(...J);
    const [nx, ny, nz] = [0, 1, 2].map((j) => Math.floor((ust[j] - en[j]) / H) + 1), bas = new Int32Array(nx * ny * nz).fill(-1), sira = new Int32Array(n), g = (i: number, j: number): number => Math.floor((P[3 * i + j] - en[j]) / H); for (let q = 0; q < J.length; q++) { const i = J[q], c = (g(i, 0) * ny + g(i, 1)) * nz + g(i, 2); sira[i] = bas[c]; bas[c] = i; }
    for (let q = 0; q < J.length; q += 3) { if (q % 768 === 0) yield;
      const i = J[q], x = P[3 * i], y = P[3 * i + 1], z = P[3 * i + 2], a = N[3 * i], b = N[3 * i + 1], c = N[3 * i + 2], X = g(i, 0), Y = g(i, 1), Z = g(i, 2); let e = R * R;
      for (let t = 0; t < Un && Ue[t] < e; t++) {
        const ux = Uy[3 * t], uy = Uy[3 * t + 1], uz = Uy[3 * t + 2], u = X + ux, v = Y + uy, w = Z + uz; if (u < 0 || v < 0 || w < 0 || u >= nx || v >= ny || w >= nz || ux * a + uy * b + uz * c > 1.8) continue;
        for (let j = bas[(u * ny + v) * nz + w]; j >= 0; j = sira[j]) { const dx = P[3 * j] - x, dy = P[3 * j + 1] - y, dz = P[3 * j + 2] - z, l = dx * dx + dy * dy + dz * dz; if (l >= e || l < 9e-8) continue; const s = dx * a + dy * b + dz * c; if (s < 0 && s * s > 0.56 * l && a * N[3 * j] + b * N[3 * j + 1] + c * N[3 * j + 2] < -0.35) e = l; }
      }
      T[i] = 1 - Math.sqrt(e) / R; W[i] = 1;
    }
  }
  const t = new Float32Array(n), v = new Float32Array(n); for (let tur = 0; tur < 8; tur++) {
    for (const i of I) { t[i] = 4 * T[i]; v[i] = 4 * W[i]; } for (let i = 0; i < kenar.length; i += 2) { const a = kenar[i], b = kenar[i + 1]; t[a] += T[b]; v[a] += W[b]; t[b] += T[a]; v[b] += W[a]; } for (const i of I) { T[i] = t[i] / 16; W[i] = v[i] / 16; }
  }
  for (const i of I) T[i] = W[i] > 1e-6 ? T[i] / W[i] : 0;
  for (let i = 0; i < n; i++) if (as[i] !== i) T[i] = T[as[i]]; return T;
}
