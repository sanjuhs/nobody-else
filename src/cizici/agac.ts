/** Işın ağacı: 16 kutulu SAH, iki çocuk kutusu yan yana 64 bayt. Yaprak ≤ 4 üçgen. Üçgenler yaprak sırasında: 3 × vec4 (xyz; w = köşe no). */
export interface Agac { dugum: Float32Array<ArrayBuffer>; ucgen: Float32Array<ArrayBuffer>; /** düzey → ilk düğüm (derinlik sırasında) */ duzey: number[]; sira: Uint32Array }
export function agacKur(V: Float32Array, F: Uint32Array): Agac {
  const m = F.length / 3, kutu = new Float32Array(m * 6), S = new Uint32Array(m), B = 16, bos = [1e9, 1e9, 1e9, -1e9, -1e9, -1e9];
  for (let i = 0; i < m; i++) { S[i] = i; for (let k = 0; k < 3; k++) { const a = V[3 * F[3 * i] + k], b = V[3 * F[3 * i + 1] + k], c = V[3 * F[3 * i + 2] + k]; kutu[6 * i + k] = Math.min(a, b, c); kutu[6 * i + 3 + k] = Math.max(a, b, c); } }
  const kat = (h: Float64Array, o: number, p: number) => { for (let k = 0; k < 3; k++) { if (kutu[p + k] < h[o + k]) h[o + k] = kutu[p + k]; if (kutu[p + 3 + k] > h[o + 3 + k]) h[o + 3 + k] = kutu[p + 3 + k]; } }, alan = (h: Float64Array, o = 0) => { const x = h[o + 3] - h[o], y = h[o + 4] - h[o + 1], z = h[o + 5] - h[o + 2]; return x < 0 ? 0 : x * y + y * z + z * x; };
  const bk = new Float64Array(B * 6), say = new Int32Array(B), sag = new Float64Array(B), g = new Float64Array(6), bir = (o: number) => { for (let k = 0; k < 3; k++) { g[k] = Math.min(g[k], bk[o + k]); g[k + 3] = Math.max(g[k + 3], bk[o + 3 + k]); } };
  const kutusu = (a: number, b: number) => { const h = new Float64Array(bos); for (let i = a; i < b; i++) kat(h, 0, 6 * S[i]); return h; };
  /** S[a,b)'yi böler; bölünmezse b. */
  const bol = (a: number, b: number): number => {
    const n = b - a; if (n <= 4) return b; const o = [1e9, 1e9, 1e9, -1e9, -1e9, -1e9], mer = (t: number, k: number) => kutu[6 * t + k] + kutu[6 * t + 3 + k]; for (let i = a; i < b; i++) for (let k = 0; k < 3; k++) { const c = mer(S[i], k); if (c < o[k]) o[k] = c; if (c > o[k + 3]) o[k + 3] = c; }
    let en = Infinity, eks = -1, yer = 0; for (let k = 0; k < 3; k++) {
      const q = (B * 0.9999) / (o[k + 3] - o[k]); if (!Number.isFinite(q)) continue; say.fill(0); for (let i = 0; i < B; i++) bk.set(bos, 6 * i); for (let i = a; i < b; i++) { const c = ((mer(S[i], k) - o[k]) * q) | 0; say[c]++; kat(bk, 6 * c, 6 * S[i]); }
      g.set(bos); let c = 0; for (let i = B - 1; i > 0; i--) { bir(6 * i); c += say[i]; sag[i] = alan(g) * c; } g.set(bos); c = 0; for (let i = 0; i < B - 1; i++) { bir(6 * i); c += say[i]; const u = alan(g) * c + sag[i + 1]; if (c && c < n && u < en) { en = u; eks = k; yer = i; } }
    }
    if (eks < 0) return (a + b) >> 1; const q = (B * 0.9999) / (o[eks + 3] - o[eks]); let r = a; for (let i = a; i < b; i++) { const t = S[i]; if ((((mer(t, eks) - o[eks]) * q) | 0) <= yer) { S[i] = S[r]; S[r++] = t; } } return r > a && r < b ? r : (a + b) >> 1;
  };
  // Enine: düğümler kendiliğinden derinlik sırasında olur (sığdırma düzey düzey, tersten).
  const D: number[] = [], U: number[] = [], duzey = [0]; let sira: [number, number][] = [[0, m]], son = 1;
  let adet = 0;
  while (sira.length) { const s2: [number, number][] = []; for (const [a, b] of sira) { const c = bol(a, b); const o = c < b ? c : (a + b) >> 1; for (const [p, q] of [[a, o], [o, b]] as [number, number][]) { const h = kutusu(p, q); D.push(h[0] - 1e-6, h[1] - 1e-6, h[2] - 1e-6, 0, h[3] + 1e-6, h[4] + 1e-6, h[5] + 1e-6, 0); if (q - p <= 4) U.push(p, q - p); else { U.push(son++, 0); s2.push([p, q]); } } adet++; } sira = s2; duzey.push(adet); }
  const dugum = new Float32Array(D), du = new Uint32Array(dugum.buffer), ucgen = new Float32Array(m * 12), uu = new Uint32Array(ucgen.buffer); for (let i = 0; i < U.length / 2; i++) { du[8 * i + 3] = U[2 * i]; du[8 * i + 7] = U[2 * i + 1]; }
  for (let i = 0; i < m; i++) for (let k = 0; k < 3; k++) { const v = F[3 * S[i] + k]; ucgen.set([V[3 * v], V[3 * v + 1], V[3 * v + 2]], 12 * i + 4 * k); uu[12 * i + 4 * k + 3] = v; } return { dugum, ucgen, duzey, sira: S };
}
