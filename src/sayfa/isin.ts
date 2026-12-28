/** İŞARETÇİ IŞINI: ışın vekilinin ağacında (cizici/agac.ts) en yakın üçgen → köşe, bölge, yer. Dokunmanın (`isinTut`) girişi. Ağaç açılıştaki duruşta (B0) kurulur; baş dönünce ışın ters döndürülür. */
import type { Agac } from '../cizici/agac.ts';
import { BOLGELER, type Bolge, type Kafa, type V3 } from '../sozlesme/kafa.ts';
import { carp, devrik, ekle, type M3, uygula, uz } from './hesap_kucuk.ts';

export interface Isabet { /** dünya, m */ yer: V3; /** ışın boyunca, m */ uzak: number; /** çizim ağındaki en yakın köşe; gözde −1 */ kose: number; bolge: Bolge | 'goz'; /** üçgenin köşeleri ve payları (fizik `isinTut`) */ ucgen: [number, number, number]; pay: V3; /** adamın solu +1 */ yan: 1 | -1 }

export class Isin {
  private readonly a: Agac; private readonly kafa: Kafa; private readonly B0: M3; private readonly du: Uint32Array; private readonly uu: Uint32Array; private readonly yigin = new Int32Array(64);
  constructor(a: Agac, kafa: Kafa, B0: M3) { this.a = a; this.kafa = kafa; this.B0 = B0; this.du = new Uint32Array(a.dugum.buffer, a.dugum.byteOffset, a.dugum.length); this.uu = new Uint32Array(a.ucgen.buffer, a.ucgen.byteOffset, a.ucgen.length); }
  /** Ağacın ömrü boyunca aynı kalan dizilerde, tek ışın ~µs. `M`, `T`: başın şimdiki duruşu (x → M x + T). */
  at(o: V3, d: V3, M: M3, T: V3 = [0, 0, 0]): Isabet | null {
    const G = carp(this.B0, devrik(M)), O = uygula(G, [o[0] - T[0], o[1] - T[1], o[2] - T[2]]), D = uygula(G, d), I = D.map((v) => 1 / (Math.abs(v) < 1e-12 ? 1e-12 : v)), { dugum: n, ucgen: U } = this.a, { du, uu, yigin } = this; let s = 0, en = 1e9, iyi = -1, bu = 0, bv = 0; yigin[s++] = 0;
    while (s) {
      const p = 16 * yigin[--s]; for (let c = 0; c < 2; c++) {
        const q = p + 8 * c; let a = 0, b = en; for (let k = 0; k < 3; k++) { const x = (n[q + k] - O[k]) * I[k], y = (n[q + 4 + k] - O[k]) * I[k]; a = Math.max(a, Math.min(x, y)); b = Math.min(b, Math.max(x, y)); } if (a > b) continue;
        const ilk = du[q + 3], adet = du[q + 7]; if (!adet) { yigin[s++] = ilk; continue; }
        for (let t = ilk; t < ilk + adet; t++) { // Möller–Trumbore
          const w = 12 * t, e1x = U[w + 4] - U[w], e1y = U[w + 5] - U[w + 1], e1z = U[w + 6] - U[w + 2], e2x = U[w + 8] - U[w], e2y = U[w + 9] - U[w + 1], e2z = U[w + 10] - U[w + 2], px = D[1] * e2z - D[2] * e2y, py = D[2] * e2x - D[0] * e2z, pz = D[0] * e2y - D[1] * e2x, det = e1x * px + e1y * py + e1z * pz; if (det < 1e-14) continue; // yalnız ön yüz
          const tx = O[0] - U[w], ty = O[1] - U[w + 1], tz = O[2] - U[w + 2], u = (tx * px + ty * py + tz * pz) / det; if (u < 0 || u > 1) continue; const qx = ty * e1z - tz * e1y, qy = tz * e1x - tx * e1z, qz = tx * e1y - ty * e1x, v = (D[0] * qx + D[1] * qy + D[2] * qz) / det; if (v < 0 || u + v > 1) continue;
          const h = (e2x * qx + e2y * qy + e2z * qz) / det; if (h > 0 && h < en) { en = h; iyi = w; bu = u; bv = v; }
        }
      }
    }
    if (iyi < 0) return null; const k: [number, number, number] = [uu[iyi + 3], uu[iyi + 7], uu[iyi + 11]], pay: V3 = [1 - bu - bv, bu, bv], nd = this.kafa.bolge.length, kose = k[pay[1] > pay[0] && pay[1] >= pay[2] ? 1 : pay[2] > pay[0] ? 2 : 0], goz = kose >= nd;
    return { yer: [o[0] + en * d[0], o[1] + en * d[1], o[2] + en * d[2]], uzak: en, kose: goz ? -1 : kose, bolge: goz ? 'goz' : BOLGELER[this.kafa.bolge[kose]], ucgen: k, pay, yan: O[0] + en * D[0] >= 0 ? 1 : -1 };
  }
}
/** Derinin eğimi: noktanın 4 mm sağından, solundan, üstünden, altından geçen dört kamera ışını; izleyiciye bakan birim yön. Komşusu boşa ya da arkadaki parçaya düşerse noktanın kendisi sayılır. */
export function egim(P: V3, b: { goz: V3; sag: V3; ust: V3 }, at: (o: V3, d: V3) => V3 | undefined): V3 {
  const g = ekle(P, b.goz, -1), u = uz(g), n = (e: V3, s: number): V3 => { const d = ekle(g, e, s), l = uz(d), q = at(b.goz, [d[0] / l, d[1] / l, d[2] / l]); return q && uz(ekle(q, P, -1)) < 0.015 ? q : P; }, [x, y] = [b.sag, b.ust].map((e) => ekle(n(e, 0.004), n(e, -0.004), -1)), N: V3 = [x[1] * y[2] - x[2] * y[1], x[2] * y[0] - x[0] * y[2], x[0] * y[1] - x[1] * y[0]], l = uz(N);
  return l > 1e-9 ? [N[0] / l, N[1] / l, N[2] / l] : [-g[0] / u, -g[1] / u, -g[2] / u];
}
