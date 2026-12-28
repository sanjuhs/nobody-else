/** Uzaklık alanını ağa çevirir: boyu yere göre değişen küpler, küp başına bir köşe (ikili ağ), köşeler alanın sıfırına oturtulur. Alan x'e göre bakışımlı olmalı. */
import type { Alan } from './sdf.ts';
export interface Ag { konum: Float64Array; ucgen: Uint32Array }

/** Tam sayı üçlüsü → sayı (açık adresli çizelge). */
class Cizelge {
  n = 0; anahtar: Float64Array; deger: Float64Array; ust: number;
  constructor(b = 20) { this.ust = (1 << b) - 1; this.anahtar = new Float64Array(1 << b).fill(-1); this.deger = new Float64Array(1 << b); }
  yer(k: number) { let i = (Math.imul(k % 4294967291, 0x9e3779b1) ^ Math.imul((k / 65536) | 0, 0x85ebca6b)) >>> 0; i = (i ^ (i >>> 15)) & this.ust; while (this.anahtar[i] !== -1 && this.anahtar[i] !== k) i = (i + 1) & this.ust; return i; }
  oku(k: number) { const i = this.yer(k); return this.anahtar[i] === -1 ? NaN : this.deger[i]; }
  yaz(k: number, v: number) {
    if (this.n * 2 > this.ust) { const a = this.anahtar, d = this.deger, m = 2 * (this.ust + 1); this.ust = m - 1; this.n = 0; this.anahtar = new Float64Array(m).fill(-1); this.deger = new Float64Array(m); for (let i = 0; i < a.length; i++) if (a[i] !== -1) this.yaz(a[i], d[i]); }
    const i = this.yer(k); if (this.anahtar[i] === -1) { this.anahtar[i] = k; this.n++; } this.deger[i] = v;
  }
}

/**
 * h: en küçük küp (mm). duzey(x,y,z): oradaki küpün boyu 2^duzey · h. alt / ust: kutu (mm; x için ±ust[0]). K: alanın en büyük eğimi.
 */
export function agKur(f: Alan, h: number, duzey: (x: number, y: number, z: number) => number, alt: number[], ust: number[], enUst = 4, K = 1.35): Ag {
  const B = 1 << enUst, blok = B * h, m = [Math.ceil(ust[0] / blok), 0, 0], y0 = alt[1], z0 = alt[2], nb = [2 * m[0], Math.ceil((ust[1] - y0) / blok), Math.ceil((ust[2] - z0) / blok)], x0 = -m[0] * blok;
  const NX = nb[0] * B + 1, NY = nb[1] * B + 1, orta = m[0] * B, kose = new Cizelge(21);
  const no = (i: number, j: number, k: number) => (k * NY + j) * NX + i;
  const deger = (i: number, j: number, k: number) => { if (i < orta) i = 2 * orta - i; const q = no(i, j, k); let v = kose.oku(q); if (v !== v) { v = f(x0 + i * h, y0 + j * h, z0 + k * h); kose.yaz(q, v); } return v; };
  // Ağaç: cocuk[d] > 0 ilk çocuk; yaprakta -1.
  let cap = 1 << 20, cocuk = new Int32Array(cap).fill(-1), kx = new Uint16Array(cap), ky = new Uint16Array(cap), kz = new Uint16Array(cap), by = new Uint16Array(cap), dolu = new Uint8Array(cap), n = nb[0] * nb[1] * nb[2];
  const buyut = () => { cap *= 2; const yeni = <T extends Int32Array | Uint16Array | Uint8Array>(a: T, d = 0) => { const b = new (a.constructor as { new (n: number): T })(cap); if (d) b.fill(d); b.set(a); return b; }; cocuk = yeni(cocuk, -1); kx = yeni(kx); ky = yeni(ky); kz = yeni(kz); by = yeni(by); dolu = yeni(dolu); };
  const bol = (d: number) => {
    const s = by[d], x = x0 + (kx[d] + s / 2) * h, y = y0 + (ky[d] + s / 2) * h, z = z0 + (kz[d] + s / 2) * h, v = f(Math.abs(x), y, z);
    if (Math.abs(v) > K * 0.866 * s * h) return; if (s <= 1 << Math.min(enUst, Math.max(0, duzey(Math.abs(x), y, z)))) { dolu[d] = 1; return; }
    if (n + 8 > cap) buyut(); const c = n, t = s >> 1; n += 8; cocuk[d] = c;
    for (let i = 0; i < 8; i++) { kx[c + i] = kx[d] + (i & 1) * t; ky[c + i] = ky[d] + (i >> 1 & 1) * t; kz[c + i] = kz[d] + (i >> 2) * t; by[c + i] = t; }
    for (let i = 0; i < 8; i++) bol(c + i);
  };
  const kokler = n; for (let k = 0, q = 0; k < nb[2]; k++) for (let j = 0; j < nb[1]; j++) for (let i = 0; i < nb[0]; i++, q++) { kx[q] = i * B; ky[q] = j * B; kz[q] = k * B; by[q] = B; }
  for (let q = 0; q < kokler; q++) bol(q);
  /** (i, j, k) en küçük küpünü içeren yaprak. */
  const bul = (i: number, j: number, k: number) => { if (i < 0 || j < 0 || k < 0 || i >= NX - 1 || j >= NY - 1 || k >= nb[2] * B) return -1; let d = ((k / B | 0) * nb[1] + (j / B | 0)) * nb[0] + (i / B | 0); while (cocuk[d] >= 0) { const t = by[d] >> 1; d = cocuk[d] + (i - kx[d] >= t ? 1 : 0) + (j - ky[d] >= t ? 2 : 0) + (k - kz[d] >= t ? 4 : 0); } return d; };
  const kno = new Int32Array(n).fill(-1), top: number[] = [], say: number[] = [], sahip: number[] = [], uc: number[] = [], gorulen = new Cizelge(20);
  const E = [[1, 0, 0], [0, 1, 0], [0, 0, 1]];
  for (let d = 0; d < n; d++) {
    if (!dolu[d]) continue; const s = by[d];
    for (let e = 0; e < 12; e++) {
      const ek = e >> 2, a = (ek + 1) % 3, b = (ek + 2) % 3, p = [kx[d], ky[d], kz[d]]; p[a] += (e & 1) * s; p[b] += (e >> 1 & 1) * s; const q = [p[0] + E[ek][0] * s, p[1] + E[ek][1] * s, p[2] + E[ek][2] * s];
      const v0 = deger(p[0], p[1], p[2]), v1 = deger(q[0], q[1], q[2]); if ((v0 < 0) === (v1 < 0)) continue;
      const anahtar = no(p[0], p[1], p[2]) * 3 + ek; if (gorulen.oku(anahtar) >= s) continue;
      const c: number[] = []; let ince = false;
      for (const [u, w] of [[-1, -1], [0, -1], [0, 0], [-1, 0]]) { const r = [p[0], p[1], p[2]]; r[a] += u; r[b] += w; const l = bul(r[0], r[1], r[2]); if (l < 0) { ince = true; break; } if (by[l] < s) { ince = true; break; } if (c[c.length - 1] !== l && c[0] !== l) c.push(l); }
      if (ince) continue; gorulen.yaz(anahtar, s);
      const t = v0 / (v0 - v1), x = x0 + (p[0] + t * (q[0] - p[0])) * h, y = y0 + (p[1] + t * (q[1] - p[1])) * h, z = z0 + (p[2] + t * (q[2] - p[2])) * h;
      const id = c.map((l) => { if (kno[l] < 0) { kno[l] = say.length; say.push(0); sahip.push(l); top.push(0, 0, 0); } const i = kno[l]; say[i]++; top[3 * i] += x; top[3 * i + 1] += y; top[3 * i + 2] += z; return i; });
      if (id.length < 3) continue; if (v0 >= 0) id.reverse(); uc.push(id.length, ...id);
    }
  }
  const N = say.length, V = new Float64Array(3 * N), e = 0.12 * h, taraf = (i: number) => kx[sahip[i]] + by[sahip[i]] / 2 >= orta;
  const otur = (i: number) => {
    const l = sahip[i], s = by[l] * h, bx = x0 + (kx[l] + by[l] / 2) * h, b_ = y0 + (ky[l] + by[l] / 2) * h, bz = z0 + (kz[l] + by[l] / 2) * h; let x = top[3 * i] / say[i], y = top[3 * i + 1] / say[i], z = top[3 * i + 2] / say[i];
    for (let t = 0; t < 2; t++) {
      const X = Math.abs(x), v = f(X, y, z); if (Math.abs(v) < 0.01) break; const gx = (f(X + e, y, z) - v) / e * (x < 0 ? -1 : 1), gy = (f(X, y + e, z) - v) / e, gz = (f(X, y, z + e) - v) / e, q = v / Math.max(0.25, gx * gx + gy * gy + gz * gz);
      const w = 0.62 * s, kis = (p: number, m: number) => Math.min(m + w, Math.max(m - w, p)); x = kis(x - q * gx, bx); y = kis(y - q * gy, b_); z = kis(z - q * gz, bz);
    }
    V[3 * i] = x; V[3 * i + 1] = y; V[3 * i + 2] = z;
  };
  for (let i = 0; i < N; i++) if (taraf(i)) otur(i);
  const es = new Int32Array(N).fill(-1);
  for (let i = 0; i < N; i++) if (!taraf(i)) { const l = sahip[i], a = bul(2 * orta - kx[l] - by[l], ky[l], kz[l]), k = a < 0 ? -1 : kno[a]; if (k < 0 || by[a] !== by[l] || !taraf(k)) { otur(i); continue; } es[i] = k; V[3 * i] = -V[3 * k]; V[3 * i + 1] = V[3 * k + 1]; V[3 * i + 2] = V[3 * k + 2]; }
  // Yüzey boyunca gevşetme: köşe, komşularının ortasına kayar, sonra alana geri oturur.
  const G = new Float64Array(3 * N), say2 = new Float64Array(N);
  for (let tur = 0; tur < 2; tur++) {
    G.fill(0); say2.fill(0); for (let i = 0; i < uc.length; i += uc[i] + 1) { const m = uc[i]; for (let j = 0; j < m; j++) { const a = uc[i + 1 + j], b = uc[i + 1 + (j + 1) % m]; for (let k = 0; k < 3; k++) { G[3 * a + k] += V[3 * b + k]; G[3 * b + k] += V[3 * a + k]; } say2[a]++; say2[b]++; } }
    for (let i = 0; i < N; i++) {
      if (!say2[i] || es[i] >= 0) continue; const x = V[3 * i], y = V[3 * i + 1], z = V[3 * i + 2], X = Math.abs(x), v0 = f(X, y, z); let gx = (f(X + e, y, z) - v0) * (x < 0 ? -1 : 1), gy = f(X, y + e, z) - v0, gz = f(X, y, z + e) - v0; const l = Math.hypot(gx, gy, gz) || 1; gx /= l; gy /= l; gz /= l;
      let dx = 0.7 * (G[3 * i] / say2[i] - x), dy = 0.7 * (G[3 * i + 1] / say2[i] - y), dz = 0.7 * (G[3 * i + 2] / say2[i] - z); const t = dx * gx + dy * gy + dz * gz; dx -= t * gx; dy -= t * gy; dz -= t * gz;
      const v = f(Math.abs(x + dx), y + dy, z + dz) / Math.max(0.5, l / e), w = Math.max(-0.4 * h, Math.min(0.4 * h, v)); V[3 * i] = x + dx - w * gx; V[3 * i + 1] = y + dy - w * gy; V[3 * i + 2] = z + dz - w * gz;
    }
    for (let i = 0; i < N; i++) if (es[i] >= 0) { const k = es[i]; V[3 * i] = -V[3 * k]; V[3 * i + 1] = V[3 * k + 1]; V[3 * i + 2] = V[3 * k + 2]; }
  }
  // Dörtgenler kısa köşegenden bölünür.
  const F: number[] = [], u2 = (a: number, b: number) => (V[3 * a] - V[3 * b]) ** 2 + (V[3 * a + 1] - V[3 * b + 1]) ** 2 + (V[3 * a + 2] - V[3 * b + 2]) ** 2;
  for (let i = 0; i < uc.length; i += uc[i] + 1) { const [a, b, c, d] = uc.slice(i + 1, i + 5); if (uc[i] === 3) F.push(a, b, c); else if (u2(a, c) <= u2(b, d)) F.push(a, b, c, a, c, d); else F.push(a, b, d, b, c, d); }
  return onar(V, F);
}

/** Tek köşede birleşen iki yaprağı ayırır, ters dönmüş üçgenleri düzeltir. */
function onar(V0: Float64Array, F: number[]): Ag {
  const kenar = new Map<number, number[]>(), M0 = V0.length / 3, no = (a: number, b: number) => (a < b ? a * M0 + b : b * M0 + a);
  for (let i = 0; i < F.length; i++) { const k = no(F[i], F[i - i % 3 + (i + 1) % 3]), l = kenar.get(k); if (l) l.push(i / 3 | 0); else kenar.set(k, [i / 3 | 0]); }
  const supheli = new Set<number>(), ek: number[] = []; for (const [k, l] of kenar) if (l.length > 2) { supheli.add(Math.floor(k / M0)); supheli.add(k % M0); }
  // Köşeler sırayla ayrılır: bir ucu ayrılan kenar öteki uçta yeniden bölünmesin.
  const cevre = new Map<number, number[]>(); if (supheli.size) for (let i = 0; i < F.length; i++) if (supheli.has(F[i])) { const l = cevre.get(F[i]); if (l) l.push(i / 3 | 0); else cevre.set(F[i], [i / 3 | 0]); }
  for (const [k, uc] of cevre) {
    const komsu = new Map<number, number[]>(); for (const t of uc) for (let j = 0; j < 3; j++) { const b = F[3 * t + j]; if (b === k) continue; const l = komsu.get(b); if (l) l.push(t); else komsu.set(b, [t]); }
    if (![...komsu.values()].some((l) => l.length > 2)) continue; const kalan = new Set(uc); let ilk = true;
    while (kalan.size) {
      const yigin = [kalan.values().next().value!], parca: number[] = []; kalan.delete(yigin[0]);
      while (yigin.length) { const t = yigin.pop()!; parca.push(t); for (let j = 0; j < 3; j++) { const l = F[3 * t + j] === k ? [] : komsu.get(F[3 * t + j])!; if (l.length === 2) for (const u of l) if (kalan.delete(u)) yigin.push(u); } }
      if (!ilk) { const n = M0 + ek.length / 3; ek.push(V0[3 * k], V0[3 * k + 1], V0[3 * k + 2]); for (const t of parca) for (let j = 0; j < 3; j++) if (F[3 * t + j] === k) F[3 * t + j] = n; } ilk = false;
    }
  }
  const V = new Float64Array(V0.length + ek.length), N = V.length / 3, G = new Float64Array(3 * N), say2 = new Float64Array(N); V.set(V0); V.set(ek, V0.length);
  // Ters dönmüş üçgenlerin köşeleri komşu ortasına çekilir (yalnız o köşeler).
  for (let tur = 0; tur < 8; tur++) {
    const M = normaller(V, Uint32Array.from(F)), kotu = new Uint8Array(N); let say3 = 0;
    for (let i = 0; i < F.length; i += 3) {
      const [a, b, c] = [3 * F[i], 3 * F[i + 1], 3 * F[i + 2]], ux = V[b] - V[a], uy = V[b + 1] - V[a + 1], uz = V[b + 2] - V[a + 2], vx = V[c] - V[a], vy = V[c + 1] - V[a + 1], vz = V[c + 2] - V[a + 2], nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx, l = Math.hypot(nx, ny, nz) || 1e-9;
      const en = Math.min(...[a, b, c].map((k) => (M[k] * nx + M[k + 1] * ny + M[k + 2] * nz) / l)); if (en < 0.25) { say3++; for (const k of [a, b, c]) kotu[k / 3] = 1; }
    }
    if (!say3) break; G.fill(0); say2.fill(0);
    for (let i = 0; i < F.length; i += 3) for (let j = 0; j < 3; j++) { const a = F[i + j], b = F[i + (j + 1) % 3]; if (kotu[a]) { for (let k = 0; k < 3; k++) G[3 * a + k] += V[3 * b + k]; say2[a]++; } if (kotu[b]) { for (let k = 0; k < 3; k++) G[3 * b + k] += V[3 * a + k]; say2[b]++; } }
    for (let i = 0; i < N; i++) if (kotu[i] && say2[i]) for (let k = 0; k < 3; k++) V[3 * i + k] += 0.8 * (G[3 * i + k] / say2[i] - V[3 * i + k]);
  }
  return { konum: V, ucgen: Uint32Array.from(F) };
}

/** Açı ağırlıksız (alan ağırlıklı) köşe normalleri. */
export function normaller(V: ArrayLike<number>, F: Uint32Array): Float64Array {
  const N = new Float64Array(V.length);
  for (let i = 0; i < F.length; i += 3) {
    const a = 3 * F[i], b = 3 * F[i + 1], c = 3 * F[i + 2], ux = V[b] - V[a], uy = V[b + 1] - V[a + 1], uz = V[b + 2] - V[a + 2], vx = V[c] - V[a], vy = V[c + 1] - V[a + 1], vz = V[c + 2] - V[a + 2], x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx;
    for (const k of [a, b, c]) { N[k] += x; N[k + 1] += y; N[k + 2] += z; }
  }
  for (let i = 0; i < N.length; i += 3) { const l = Math.hypot(N[i], N[i + 1], N[i + 2]) || 1; N[i] /= l; N[i + 1] /= l; N[i + 2] /= l; }
  return N;
}
