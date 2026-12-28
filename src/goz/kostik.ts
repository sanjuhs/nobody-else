/**
 * Kostik tablosu: saydam tabaka ışığı iriste toplar. Dönel bakışım: ışığın yönü yalnız θ (ışık ekseninden açı), tablo +x'ten gelen ışık içindir.
 * Hücre: [aydınlık (dik gelen ışığın düz yüzeydeki değeri = 1, Fresnel dahil), giriş noktası x, y (mm), 0]. Giriş noktası kapak gölgesi için.
 */
import { OLCU, bir, carp, fresnel, irisZ, kat, kir, nok, top, yum, yuzey, type V3 } from './olcu.ts';
export const KOSTIK = { n: 64, aci: 16, yari: 6.4, enAci: 88 } as const;

export function isinIrise(o: V3, d: V3, rp = 1.65): { p: V3; c: number; g: V3 } | null {
  const t = carp(o, d); if (t < 0) return null; const g = top(o, kat(d, t)); if (g[2] < 0) return null; const n = bir(yuzey(g).g), c = -nok(d, n), e = c > 0 ? kir(d, n, 1 / OLCU.n) : null; if (!e || e[2] >= 0) return null;
  let u = 0; for (let i = 0; i < 4; i++) { const q = top(g, kat(e, u)); u += (irisZ(Math.max(rp, Math.hypot(q[0], q[1])), rp) - q[2]) / e[2]; } return { p: top(g, kat(e, u)), c, g };
}
export function kostikKur(ek: { acilar?: number[]; saydamlik?: boolean } = {}): Float32Array<ArrayBuffer> {
  const { n, aci, yari, enAci } = KOSTIK, liste = ek.acilar ?? Array.from({ length: aci }, (_, i) => enAci * i / (aci - 1)), v = new Float32Array(liste.length * n * n * 4), hucre = 2 * yari / n, M = 300, kap = 8.2, dA = (2 * kap / M) ** 2;
  liste.forEach((a, k) => {
    const s = Math.sin(a * Math.PI / 180), c = Math.cos(a * Math.PI / 180), d: V3 = [-s, 0, -c], X: V3 = [c, 0, -s], h = new Float64Array(n * n * 3);
    // Işığa dik düzlemden atılan düzgün demet; her ışın dA kadar akı taşır.
    for (let j = 0; j < M; j++) for (let i = 0; i < M; i++) {
      const x = ((i + 0.5) / M * 2 - 1) * kap, y = ((j + 0.5) / M * 2 - 1) * kap, or: V3 = [X[0] * x + s * 40, y, X[2] * x + c * 40 + 9], q = isinIrise(or, d); if (!q) continue;
      const rg = Math.hypot(q.g[0], q.g[1] / OLCU.dikey), w = (ek.saydamlik === false ? (rg < 6 ? 1 : 0) : (1 - fresnel(q.c)) * (1 - yum(5.5, 6.3, rg))) * dA; if (w <= 0) continue;
      const u = (q.p[0] + yari) / hucre - 0.5, t = (q.p[1] + yari) / hucre - 0.5, iu = Math.floor(u), it = Math.floor(t);
      for (let b = 0; b < 2; b++) for (let e = 0; e < 2; e++) { const p = iu + e, r = it + b; if (p < 0 || r < 0 || p >= n || r >= n) continue; const g = w * (e ? u - iu : 1 - u + iu) * (b ? t - it : 1 - t + it), o = (r * n + p) * 3; h[o] += g; h[o + 1] += g * q.g[0]; h[o + 2] += g * q.g[1]; }
    }
    // 3×3 üçgen süzgeç; ışıksız hücrede giriş noktası ışığa doğru kaydırılmış nokta.
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
      let A = 0, B = 0, C = 0, W = 0; for (let q = -1; q < 2; q++) for (let p = -1; p < 2; p++) { const I = i + p, J = j + q; if (I < 0 || J < 0 || I >= n || J >= n) continue; const w = (2 - Math.abs(p)) * (2 - Math.abs(q)), o = (J * n + I) * 3; A += h[o] * w; B += h[o + 1] * w; C += h[o + 2] * w; W += w; }
      const o = (k * n * n + j * n + i) * 4, x = (i + 0.5) * hucre - yari, y = (j + 0.5) * hucre - yari; v[o] = A / W / (hucre * hucre); v[o + 1] = A > 1e-6 ? B / A : Math.min(5.9, x + 2.6 * s); v[o + 2] = A > 1e-6 ? C / A : y; v[o + 3] = 1;
    }
  });
  return v;
}
