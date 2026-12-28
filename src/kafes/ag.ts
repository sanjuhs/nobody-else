/**
 * Kafes: dörtgen topoloji. Baş çevresinde sütun × sıra ızgarası; göz, ağız, burun, kulak yerinde blok çıkarılır, aynı çevre sayısıyla eş merkezli halkalar konur.
 * Köşeler adla bulunur: ızgara `g/sütun/sıra`, halka `goz/F/3`; yanda `/L` ya da `/R` eki, orta çizgide ek yok.
 */
export const N = 23, A = 8, R = 31;
export interface Cok { n: number; q: number[]; /** kenar → sertlik (0–1 karışık, ≥ 1 o kadar düzey sert) */ sert: Map<number, number> }
export interface Kafes extends Cok { ad: Map<string, number>; adlar: string[]; /** dörtgenin parçası */ parca: string[] }
export const kk = (a: number, b: number) => (a < b ? a * 0x200000 + b : b * 0x200000 + a);

/** Halka sıraları içten dışa; son halka ızgaranın kendisi. */
export const HALKA = {
  goz: ['I2', 'I1', 'B', 'F', 'P', 'C', 'H', 'S'], agiz: ['b2', 'b1', 'g4', 'g3', 'g2', 'g1', 'i3', 'i2', 'i1', 'C', 'M', 'V', 'D1', 'D2', 'D3'], burun: ['N0', 'N1'], delik: ['d3', 'd2', 'd1'], kulak: ['K7', 'K6', 'K5', 'K4', 'K3', 'K2', 'K1'],
} as const;
type Ij = [number, number];
/** Blok çevresi, dıştan bakınca saat yönünde: tam blokta iç kenarın ortasından, yarım blokta (orta çizgi) üstten başlar. */
function cevre(c0: number, c1: number, r0: number, r1: number, yarim: boolean): Ij[] {
  const p: Ij[] = [], m = (r0 + r1) / 2;
  if (!yarim) for (let j = m; j > r0; j--) p.push([c0, j]);
  for (let i = c0; i < c1; i++) p.push([i, r0]); for (let j = r0; j < r1; j++) p.push([c1, j]); for (let i = c1; i > c0; i--) p.push([i, r1]);
  if (yarim) p.push([c0, r1]); else for (let j = r1; j > m; j--) p.push([c0, j]);
  return p;
}
export const CEVRE = { goz: cevre(3, 8, 5, 9, false), agiz: cevre(0, 5, 12, 18, true), burun: cevre(0, 3, 8, 12, true), delik: cevre(1, 3, 2, 4, false), kulak: cevre(13, 15, 6, 12, false) };

export function kafesKur(): Kafes {
  const ad = new Map<string, number>(), adlar: string[] = [], q: number[] = [], parca: string[] = [], sert = new Map<number, number>();
  const id = (a: string) => { let v = ad.get(a); if (v === undefined) { v = adlar.length; ad.set(a, v); adlar.push(a); } return v; };
  for (const yan of [1, -1]) {
    const E = yan > 0 ? '/L' : '/R', kat = (p: string, a: number, b: number, c: number, d: number) => { yan > 0 ? q.push(a, b, c, d) : q.push(a, d, c, b); parca.push(p); };
    const g = (i: number, j: number) => id(`g/${i}/${j}${i === 0 || i === N ? '' : E}`);
    const izgara = (p: string, at: (i: number, j: number) => number, c0: number, c1: number, r0: number, r1: number, atla?: (i: number, j: number) => boolean) => {
      for (let j = r0; j < r1; j++) for (let i = c0; i < c1; i++) if (!atla?.(i, j)) kat(p, at(i, j), at(i, j + 1), at(i + 1, j + 1), at(i + 1, j));
    };
    const ic = (i: number, j: number, c0: number, c1: number, r0: number, r1: number) => i >= c0 && i < c1 && j >= r0 && j < r1;
    izgara('g', g, 0, N, 0, R, (i, j) => ic(i, j, 3, 8, 5, 9) || ic(i, j, 0, 5, 12, 18) || ic(i, j, 0, 3, 8, 12) || ic(i, j, 13, 15, 6, 12));
    // Tepe: ön sütunlar başın üstünden arka sütunlara gider.
    const t = (i: number, k: number) => (k === 0 ? g(i, 0) : k === N - 2 * A ? g(N - i, 0) : i === A ? g(A + k, 0) : id(`t/${i}/${k}${i ? E : ''}`)); izgara('t', (i, j) => t(i, N - 2 * A - j), 0, A, 0, N - 2 * A);
    const halkalar = (blok: keyof typeof HALKA, at: (i: number, j: number) => number, yarim: boolean) => {
      const c = CEVRE[blok], m = c.length, dis = c.map(([i, j]) => at(i, j)), hepsi = HALKA[blok].map((h) => c.map((_, k) => id(`${blok}/${h}/${k}${yarim && (k === 0 || k === m - 1) ? '' : E}`)));
      hepsi.push(dis); for (let h = hepsi.length - 1; h > 0; h--) for (let k = 0; k < (yarim ? m - 1 : m); k++) { const l = (k + 1) % m, d = hepsi[h], n = hepsi[h - 1]; kat(`${blok}/${HALKA[blok][h - 1]}`, d[k], n[k], n[l], d[l]); }
      return hepsi;
    };
    /** Halkanın içini ızgarayla kapatır. */
    const kapak = (blok: keyof typeof HALKA, halka: number[], c0: number, c1: number, r0: number, r1: number, yarim: boolean, atla?: (i: number, j: number) => boolean) => {
      const m = new Map(CEVRE[blok].map(([i, j], k) => [i * 100 + j, halka[k]])), at = (i: number, j: number) => m.get(i * 100 + j) ?? id(`${blok}/ic/${i}/${j}${yarim && i === c0 ? '' : E}`); izgara(`${blok}/ic`, at, c0, c1, r0, r1, atla); return at;
    };
    halkalar('goz', g, false);
    const agiz = halkalar('agiz', g, true); kapak('agiz', agiz[0], 0, 5, 12, 18, true);
    const burun = halkalar('burun', g, true), b0 = new Map(CEVRE.burun.map(([i, j], k) => [i * 100 + j - 8, burun[0][k]])), bat = (i: number, j: number) => b0.get(i * 100 + j) ?? id(`burun/ic/${i}/${j}${i ? E : ''}`);
    izgara('burun/ic', bat, 0, 3, 0, 4, (i, j) => ic(i, j, 1, 3, 2, 4)); const delik = halkalar('delik', bat, false); kapak('delik', delik[0], 1, 3, 2, 4, false);
    const kulak = halkalar('kulak', g, false); kapak('kulak', kulak[0], 13, 15, 6, 12, false);
  }
  // Keskin kenarlar: kapak rafı, üst kapak kıvrımı, dudak sınırı, kanat dibi, burun deliği ağzı.
  const hat = (a: string[], s: number) => { for (let i = 0; i + 1 < a.length; i++) sert.set(kk(ad.get(a[i])!, ad.get(a[i + 1])!), s); };
  for (const e of ['/L', '/R']) {
    const r = (b: string, h: string, a: number, z: number, m = 99) => Array.from({ length: z - a + 1 }, (_, i) => { const v = `${b}/${h}/${(a + i) % m}`; return ad.has(v) ? v : v + e; }), iz = (b: keyof typeof CEVRE, a: number, z: number) => CEVRE[b].slice(a, z + 1).map(([i, j]) => `g/${i}/${j}${i ? e : ''}`);
    hat(r('goz', 'F', 0, 18, 18), 1); hat(r('goz', 'B', 0, 18, 18), 1); hat(r('goz', 'C', 1, 9, 18), 0.9); hat(r('agiz', 'V', 0, 16), 0.35); hat(iz('burun', 4, 7), 0.6); hat(r('delik', 'd1', 0, 8, 8), 0.4);
  }
  return { n: adlar.length, q, sert, ad, adlar, parca };
}

/** Seyrek matris (satır satır). */
export interface Seyrek { n: number; m: number; bas: Uint32Array; kol: Uint32Array; deg: Float64Array }
export function carp(S: Seyrek, x: ArrayLike<number>, d = 3, y = new Float64Array(S.n * d)): Float64Array {
  y.fill(0); if (d === 3) { const { bas, kol, deg } = S; for (let i = 0, k = 0; i < S.n; i++) { let a = 0, b = 0, c = 0; for (const e = bas[i + 1]; k < e; k++) { const w = deg[k], j = 3 * kol[k]; a += w * x[j]; b += w * x[j + 1]; c += w * x[j + 2]; } y[3 * i] = a; y[3 * i + 1] = b; y[3 * i + 2] = c; } return y; }
  for (let i = 0; i < S.n; i++) for (let k = S.bas[i]; k < S.bas[i + 1]; k++) { const w = S.deg[k], c = S.kol[k] * d; for (let a = 0; a < d; a++) y[i * d + a] += w * x[c + a]; }
  return y;
}
export class SatirYaz {
  bas = [0]; kol: number[] = []; deg: number[] = [];
  ekle(k: number, w: number) { this.kol.push(k); this.deg.push(w); } bitir() { this.bas.push(this.kol.length); }
  son(m: number): Seyrek { return { n: this.bas.length - 1, m, bas: Uint32Array.from(this.bas), kol: Uint32Array.from(this.kol), deg: Float64Array.from(this.deg) }; }
}
export interface Komsu { /** köşe → kenar komşuları */ kenar: number[][]; /** köşe → çapraz komşular */ capraz: number[][]; acik: Uint8Array; kenarlar: Map<number, { a: number; b: number; f: number[] }> }
export function komsular({ n, q }: Cok): Komsu {
  const kenar: number[][] = Array.from({ length: n }, () => []), capraz: number[][] = Array.from({ length: n }, () => []), kenarlar: Komsu['kenarlar'] = new Map(), acik = new Uint8Array(n);
  for (let f = 0; f < q.length / 4; f++) for (let k = 0; k < 4; k++) {
    const a = q[4 * f + k], b = q[4 * f + (k + 1) % 4], e = kk(a, b); capraz[a].push(q[4 * f + (k + 2) % 4]); let r = kenarlar.get(e); if (!r) { kenarlar.set(e, r = { a: Math.min(a, b), b: Math.max(a, b), f: [] }); kenar[a].push(b); kenar[b].push(a); } r.f.push(f);
  }
  for (const r of kenarlar.values()) if (r.f.length === 1) acik[r.a] = acik[r.b] = 1;
  return { kenar, capraz, acik, kenarlar };
}
/** Catmull-Clark: bir düzey ince ağ + ağırlık matrisi. Yeni köşe sırası: eskiler, kenarlar, yüzler. */
export function bol(c: Cok, K = komsular(c)): Cok & { M: Seyrek; kenarNo: Map<number, number> } {
  const { n, q } = c, S = new SatirYaz(), s = (a: number, b: number) => { const e = kk(a, b); return K.kenarlar.get(e)!.f.length === 1 ? 9 : c.sert.get(e) ?? 0; };
  for (let v = 0; v < n; v++) {
    const e = K.kenar[v], m = e.length, S_ = e.map((b) => s(v, b)), se = e.filter((_, i) => S_[i] > 0), t = se.length >= 2 ? Math.min(1, se.reduce((x, b) => x + s(v, b), 0) / se.length) : 0;
    if (t < 1) { const w = 1 - t; S.ekle(v, w * (1 - 7 / (4 * m))); for (const b of e) S.ekle(b, w * 1.5 / (m * m)); for (const b of K.capraz[v]) S.ekle(b, w * 0.25 / (m * m)); }
    if (t > 0) { if (se.length === 2) { S.ekle(v, 0.75 * t); for (const b of se) S.ekle(b, 0.125 * t); } else S.ekle(v, t); }
    S.bitir();
  }
  const kenarNo = new Map<number, number>(), sert = new Map<number, number>(); let no = n;
  for (const [e, r] of K.kenarlar) {
    const t = Math.min(1, s(r.a, r.b)); S.ekle(r.a, 0.375 + 0.125 * t); S.ekle(r.b, 0.375 + 0.125 * t);
    if (t < 1) for (const f of r.f) for (let k = 0; k < 4; k++) { const v = q[4 * f + k]; if (v !== r.a && v !== r.b) S.ekle(v, (1 - t) / 16); }
    S.bitir(); const z = s(r.a, r.b) - 1; if (z > 0 && r.f.length > 1) { sert.set(kk(r.a, no), z); sert.set(kk(r.b, no), z); } kenarNo.set(e, no++);
  }
  const nq: number[] = []; for (let f = 0; f < q.length / 4; f++) {
    const [a, b, d, e] = [0, 1, 2, 3].map((k) => q[4 * f + k]), E = (x: number, y: number) => kenarNo.get(kk(x, y))!, m = no + f; for (const v of [a, b, d, e]) S.ekle(v, 0.25); S.bitir();
    nq.push(a, E(a, b), m, E(e, a), E(a, b), b, E(b, d), m, m, E(b, d), d, E(d, e), E(e, a), m, E(d, e), e);
  }
  return { n: no + q.length / 4, q: nq, sert, M: S.son(n), kenarNo };
}
/** Sınır yüzeyi: köşenin sonsuz bölmede varacağı yer. */
export function sinir(c: Cok, K = komsular(c)): Seyrek {
  const S = new SatirYaz(); for (let v = 0; v < c.n; v++) {
    const e = K.kenar[v], m = e.length, se = e.filter((b) => K.kenarlar.get(kk(v, b))!.f.length === 1 || (c.sert.get(kk(v, b)) ?? 0) >= 1);
    if (se.length === 2) { S.ekle(v, 2 / 3); for (const b of se) S.ekle(b, 1 / 6); } else if (se.length > 2) S.ekle(v, 1);
    else { const t = 1 / (m * (m + 5)); S.ekle(v, m * m * t); for (const b of e) S.ekle(b, 4 * t); for (const b of K.capraz[v]) S.ekle(b, t); } S.bitir();
  }
  return S.son(c.n);
}
export function normaller(n: number, q: ArrayLike<number>, x: ArrayLike<number>): Float64Array {
  const N = new Float64Array(3 * n); for (let f = 0; f < q.length; f += 4) {
    const a = 3 * q[f], b = 3 * q[f + 1], c = 3 * q[f + 2], d = 3 * q[f + 3], ux = x[c] - x[a], uy = x[c + 1] - x[a + 1], uz = x[c + 2] - x[a + 2], vx = x[d] - x[b], vy = x[d + 1] - x[b + 1], vz = x[d + 2] - x[b + 2], nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
    N[a] += nx; N[a + 1] += ny; N[a + 2] += nz; N[b] += nx; N[b + 1] += ny; N[b + 2] += nz; N[c] += nx; N[c + 1] += ny; N[c + 2] += nz; N[d] += nx; N[d + 1] += ny; N[d + 2] += nz;
  }
  for (let i = 0; i < 3 * n; i += 3) { const l = Math.sqrt(N[i] * N[i] + N[i + 1] * N[i + 1] + N[i + 2] * N[i + 2]) || 1; N[i] /= l; N[i + 1] /= l; N[i + 2] /= l; } return N;
}
