/**
 * YUMUŞAK DOKU: diş eti (dört şerit: üst / alt × dudak / dil yanı), damak, yumuşak damak ve küçük dil, ağız tabanı, boğaz. Mm, baş uzayı; w = çene payı.
 * Diş eti, dişlerin gerçek ağından okunan zarfın üstüne giyilir: dönme, çapraşma, boşluk kendiliğinden işler.
 */
import { CROWN } from '../person/teeth.ts';
import { degme, type Dis, TUR, Yigin, type Yay } from './dis.ts';
import { kar, yum, zar, type AgizKisi, type V3 } from './kisi.ts';

const DS = 0.3, DH = 0.3, SN = 400, HN = 46, S0 = -(SN / 2) * DS; // zarf ızgarası: s × h (kenardan köke)
/** Dişlerin dışa (dudak) ve içe (dil) uzanımı, değme çizgisine göre; −99: orada diş yok. Aynı ızgarada diş kenarının yeri `occ`. */
function zarf(Y: Yigin, dis: Dis[], y: Yay): { B: Float32Array; D: Float32Array } {
  const V = Y.v, U = Y.u, B = new Float32Array(SN * HN).fill(-99), D = new Float32Array(SN * HN).fill(-99), no = new Set(dis.map((d) => d.no)), nk = Y.n, S = new Float32Array(nk), H = new Float32Array(nk), O = new Float32Array(nk), var_ = new Uint8Array(nk), yer = new Map(dis.map((d) => [d.no, d]));
  for (let i = 0; i < nk; i++) { const o = 16 * i; if (V[o + 7] !== TUR.dis || !no.has(V[o + 10])) continue; const d = yer.get(V[o + 10])!; if (V[o + 9] < 1.5) continue; const [s, q] = y.iz(V[o], V[o + 2], d.yan * d.s); var_[i] = 1; S[i] = s; O[i] = q; H[i] = (V[o + 1] - y.occ(V[o + 2])) * (y.ust ? 1 : -1); }
  for (let t = 0; t < U.length; t += 3) { const [a, b, c] = [U[t], U[t + 1], U[t + 2]]; if (!var_[a] || !var_[b] || !var_[c]) continue; const x = [a, b, c].map((v) => (S[v] - S0) / DS), h = [a, b, c].map((v) => H[v] / DH), al = (x[1] - x[0]) * (h[2] - h[0]) - (x[2] - x[0]) * (h[1] - h[0]); if (Math.abs(al) < 1e-6) continue;
    for (let i = Math.max(0, Math.ceil(Math.min(...x))); i <= Math.min(SN - 1, Math.max(...x)); i++) for (let j = Math.max(0, Math.ceil(Math.min(...h))); j <= Math.min(HN - 1, Math.max(...h)); j++) { const u = ((x[1] - i) * (h[2] - j) - (x[2] - i) * (h[1] - j)) / al, v = ((x[2] - i) * (h[0] - j) - (x[0] - i) * (h[2] - j)) / al, w = 1 - u - v; if (u < -1e-4 || v < -1e-4 || w < -1e-4) continue; const q = u * O[a] + v * O[b] + w * O[c], k = j * SN + i; if (q > 0.3) B[k] = Math.max(B[k], q); if (q < -0.3) D[k] = Math.max(D[k], -q); } }
  return { B, D };
}
/** Boşlukları (diş arası, kökün altı) doldurur, yumuşatır. Dönüş: [ham doldurulmuş, yumuşak, çok yumuşak]. */
function giydir(E: Float32Array): [Float32Array, Float32Array, Float32Array] {
  const G = E.slice(); let ilk = SN, son = 0; for (let k = 0; k < G.length; k++) if (G[k] > -50) { ilk = Math.min(ilk, k % SN); son = Math.max(son, k % SN); }
  for (let j = 0; j < HN; j++) { // dişin bittiği satırdan sonra bir öncekini sürdür (kök içeri çekilir)
    if (j) for (let i = 0; i < SN; i++) if (G[j * SN + i] < -50 && G[(j - 1) * SN + i] > -50 && j > 20) G[j * SN + i] = G[(j - 1) * SN + i] - 0.02;
    let a = -1; for (let i = 0; i < SN; i++) { if (G[j * SN + i] < -50) continue; if (a >= 0 && i - a > 1) { const p = G[j * SN + a], q = G[j * SN + i], n = i - a; for (let m = 1; m < n; m++) { const u = m / n; G[j * SN + a + m] = kar(p, q, u) - Math.min(1.4, 0.5 * n * DS) * 4 * u * (1 - u); } } a = i; }
    for (let i = 0; i < SN; i++) if (G[j * SN + i] < -50) { const c = i < ilk ? ilk : son, v = G[j * SN + c]; G[j * SN + i] = (v > -50 ? v : 2) - 0.22 * Math.abs(i - c) * DS; } }
  const bul = (X: Float32Array, dx: number, sg: number): Float32Array => { // tek yön Gauss; kenar yinelenir
    const n = Math.ceil(2.5 * sg), w = new Float64Array(2 * n + 1); let W = 0; for (let i = 0; i <= 2 * n; i++) W += w[i] = Math.exp(-((i - n) ** 2) / 2 / sg / sg); const R = new Float32Array(X.length), en = dx ? SN - 1 : HN - 1;
    for (let j = 0; j < HN; j++) for (let i = 0; i < SN; i++) { let t = 0; const c = dx ? i : j; for (let q = -n; q <= n; q++) { const k = c + q < 0 ? 0 : c + q > en ? en : c + q; t += w[q + n] * (dx ? X[j * SN + k] : X[k * SN + i]); } R[j * SN + i] = t / W; } return R; };
  const y = bul(bul(G, 1, 0.8 / DS), 0, 0.5 / DH); return [G, y, bul(bul(y, 1, 2.6 / DS), 0, 1.5 / DH)];
}
const oku = (X: Float32Array, s: number, h: number): number => { const a = Math.max(0, Math.min(SN - 1.001, (s - S0) / DS)), b = Math.max(0, Math.min(HN - 1.001, h / DH)), i = Math.floor(a), j = Math.floor(b), u = a - i, v = b - j, k = j * SN + i; return kar(kar(X[k], X[k + 1], u), kar(X[k + SN], X[k + SN + 1], u), v); };

export interface Sirt { /** şeridin son sırası (dil yanı): [x, y, z] sütun başına; damak ve taban buraya dikilir */ uc: V3[]; s: number[]; son: number }
const SUT = 300;
/** Bir çenenin iki diş eti şeridi. Dil yanının ucunu döndürür. */
export function disEti(Y: Yigin, dis: Dis[], y: Yay, k: AgizKisi): Sirt {
  const { B, D } = zarf(Y, dis, y), r = zar(k.tohum + (y.ust ? 41 : 43)), sirali = [...dis].sort((a, b) => a.yan * a.s - b.yan * b.s), S = sirali.map((d) => d.yan * d.s), sonS = Math.max(...S) + 5.2, up = y.ust ? 1 : -1;
  // Kenar: diş ortasında en çekik, arada papil. sinir[i]: i. ile i+1. diş arasının yeri ve papil tepesi (h).
  const ara = sirali.slice(1).map((d, i) => { const c = sirali[i], a = (S[i] * d.tur.W + S[i + 1] * c.tur.W) / (c.tur.W + d.tur.W), g = (c.gorunen + d.gorunen) / 2, on = Math.max(c.sira, d.sira) < 3, son = (q: Dis) => ((q.tur.hc[0] + q.tur.hc[1]) / 2 + degme(q)) * q.tur.L * q.olc - q.asin, deg = Math.min(son(c), son(d)); return { s: a, h: Math.min(g + (up > 0 ? CROWN : 0) - 0.9, deg - (up > 0 ? 0.5 : 0) /* hers fill the spaces between the teeth */ + 0.1 + k.ucgen * (0.15 + 0.5 * r()) * (on ? 0.62 : 0.8)) }; });
  const kenar = (s: number, ic: boolean): number => { let i = 0; while (i < S.length - 1 && s > ara[i].s) i++; const d = sirali[i], sag = s > S[i], a = sag ? ara[i] : ara[i - 1], z = d.gorunen + (up > 0 ? CROWN : 0) + (ic ? 0.2 : 0); if (!a) { const u = Math.min(1, Math.abs(s - S[i]) / (d.tur.W * 0.55)); return kar(z, z - 3.4, yum(0.5, 1.15, u)); } const u = Math.min(1, Math.abs(s - S[i]) / Math.abs(a.s - S[i])); return kar(z, ic ? kar(a.h, z, 0.25) : a.h, u ** 2.6 - 0.09 * Math.exp(-(((1 - u) / 0.12) ** 2))); /* papilin tepesi yuvarlak */ };
  const sira = [-9, -0.25, 0, 0.1, 0.24, 0.45, 0.8, 1.3, 2, 2.9, 4, 5.4, 7, 9, 11.5], uc: V3[] = [], us: number[] = [];
  for (const ic of [false, true]) {
    const [G, M, C] = giydir(ic ? D : B), son = ic ? (y.ust ? 11 : 13) : sira.length, sg = ic ? -1 : 1, dal = zar(k.tohum + 77 + (ic ? 1 : 0)), f0 = [0, 1, 2, 3].map(() => 6.28 * dal());
    Y.izgara(son, SUT + 1, false, (i, j) => {
      const s = -sonS + 2 * sonS * j / SUT, m = kenar(s, ic), d0 = sira[i], bitis = yum(sonS, sonS - 4, Math.abs(s)), d = Math.max(d0, 0), arada = Math.min(...ara.map((a) => Math.abs(a.s - s)));
      const h = d0 < -5 ? m + 0.35 : m + d0, zarfta = Math.max(oku(G, s, h), 0.25), yumusak = Math.max(kar(oku(M, s, h), oku(C, s, h), 0.75 * yum(1.5, 5.5, d)), 0.25), kalin = 0.07 + 0.5 * (1 - Math.exp(-d / 0.32)) + 0.45 * (1 - Math.exp(-d / 2.4));
      let o = d0 < -5 ? 0 : d0 < 0 ? zarfta - 0.45 : Math.max(kar(zarfta, yumusak, yum(0.25, 1.8, d)), zarfta - 1.8 * yum(1.5, 5, d)) + kalin; if (d0 >= 0) { o += 0.12 * Math.sin(0.9 * s + f0[0]) * yum(1, 4, d) + 0.05 * Math.sin(2.3 * s + f0[1] + d) + (ic ? -0.22 : 0.16) * Math.exp(-((arada / 0.75) ** 2)) * yum(0.25, 0.9, d) * (1 - yum(1.8, 3.4, d)); if (!ic) { /* dişe sarılan et: serbest kenarın dolgun halkası, her kökün üstünde tümsek, aralarında oluk */ const kok = Math.exp(-((Math.min(...S.map((v, q) => Math.abs(s - v) / sirali[q].tur.W)) / 0.30) ** 2)); o += 0.24 * Math.exp(-(((d - 0.95) / 0.55) ** 2)) * (1 - Math.exp(-((arada / 0.9) ** 2))) + (0.55 * kok - 0.30 * Math.exp(-((arada / 0.9) ** 2))) * yum(1.6, 3.6, d) * (1 - yum(8, 11, d)); } }
      if (ic && d0 > 0) o += y.ust ? 0.10 * d + 0.075 * d * d : -0.02 * d; if (!ic && d0 > 0) o += 2.6 * yum(6.5, 12, d) - 0.3 * yum(2, 5, d); o *= d0 < 0 ? 1 : kar(0.35, 1, bitis); // dudak yanında dibe doğru oluğa açılır
      const [x, z, , , nx, nz] = y.yer(s), hy = d0 >= 0 && ic && y.ust ? m + d * (1 - 0.35 * yum(1, 6, d)) : h, p: V3 = [x + sg * o * nx, y.occ(z) + up * hy, z + sg * o * nz]; if (i === son - 1 && ic) { uc.push(p); us.push(s); }
      return { p, w: y.ust ? 0 : 1, e: [s, d0 < 0 ? 0 : d, ic ? 1 : 0, d0 < 0 ? 0.25 : kar(0.8, 1, yum(0, 0.9, d)) * kar(1, kar(0.75, 1, yum(0, 1.6, arada)), 1 - yum(1, 3, d))], f: [arada, m, 0, 0] };
    }, TUR.et, ic !== y.ust);
  } return { uc, s: us, son: sonS };
}

/** Damak: dil yanı diş etinin iki ucu arasında kaburgalar; arkada yumuşak damak, küçük dilli kemer, sonra boğaz duvarı. */
export function damak(Y: Yigin, a: Sirt, k: AgizKisi): void {
  const N = 57, orta = SUT / 2, sut: number[] = []; for (let i = orta + 2; i <= SUT - 9; i += i < orta + 40 ? 2 : 3) sut.push(i); const r = zar(k.tohum + 91), kay = 0.5 * r.n(), fz = 6 * r();
  const cati = (z: number): number => { const T: [number, number][] = [[30, -45], [40, -39.5], [50, -37.2], [60, -36.6], [70, -38], [78, -41.2], [84, -44.2], [90, -45]]; let i = 0; while (i < T.length - 2 && z > T[i + 1][0]) i++; const u = yum(T[i][0], T[i + 1][0], z); return kar(T[i][1], T[i + 1][1], kar(u, (z - T[i][0]) / (T[i + 1][0] - T[i][0]), 0.6)); };
  const sert: V3[][] = sut.map((c) => { const R = a.uc[c], L = a.uc[SUT - c], z0 = (R[2] + L[2]) / 2, y0 = (R[1] + L[1]) / 2, ytop = Math.max(y0 + 0.6, cati(z0)); return Array.from({ length: N }, (_, j) => { const q = 2 * j / (N - 1) - 1, t = (q + 1) / 2, kub = 1 - Math.abs(q) ** 2.7, z = kar(L[2], R[2], t) - 1.2 * kub * yum(70, 84, z0), x = kar(L[0], R[0], t); let y = kar(L[1], R[1], t) + (ytop - y0) * kub;
    // Damak kırışığı (ruga): önde, ortadan yanlara dalgalı; orta dikiş; kesici papil.
    const ax = Math.abs(x - kay), rg = Math.sin((z + 0.22 * ax + 1.1 * Math.sin(0.45 * x + fz)) * 1.45), on = yum(66, 70, z) * yum(85, 82, z) * yum(1.2, 3, ax) * yum(15, 10, ax); y -= 0.8 * on * Math.max(0, rg) ** 1.5 * kub; y -= 0.35 * Math.exp(-((x - kay) ** 2) / 1.2) * yum(82, 78, z) * kub; y -= 1.1 * Math.exp(-((x - kay) ** 2) / 3 - ((z - 82.3) ** 2) / 7); return [x, y, z] as V3; }); });
  const son = sert[sert.length - 1], zs = son[0][2], M = 20, hepsi: { p: V3; w: number }[][] = sert.map((l) => l.map((p) => ({ p, w: 0 })));
  // Yumuşak damak: kemerin bacakları dile iner (alt uçları çeneyle gider).
  // q: −1 sağ bacağın dili tutan ucu … 0 tepe … +1 sol. Bacaklar aşağı indikçe dışa ve öne kıvrılır (dil–damak kemeri).
  const kemer = (q: number, z: number, W: number, ust: number, alt: number): V3 => { const a = Math.abs(q), f = Math.min(1, a / 0.6) * Math.PI / 2, t = Math.max(0, (a - 0.6) / 0.4), x = W * (Math.sin(f) + 0.30 * t * t), y = a < 0.6 ? ust - (ust + 55) * (1 - Math.cos(f)) ** 1.05 : -55 + (alt + 55) * t; return [Math.sign(q) * x + 0.4 * kay, y, z + 9 * t * t - 1.2 * Math.sin(f)]; };
  for (let i = 1; i <= M; i++) { const u = i / M, z = kar(zs, 30.5, u), W = kar(25.5, 13.6, yum(0, 1, u)), ust = kar(-37.6, -44.8, u ** 1.7), kr = yum(0, 0.42, u); hepsi.push(Array.from({ length: N }, (_, j) => { const q = 2 * j / (N - 1) - 1, A = son[j], B = kemer(q, z, W, ust, -70); let p = [kar(A[0], B[0], kr), kar(A[1] - 1.5 * u, B[1], kr), kar(z, B[2], kr)] as V3; const uv = Math.exp(-((p[0] - 0.6) ** 2) / 9) * yum(0.75, 1, u); p = [p[0], p[1] - 2.6 * uv, p[2]]; return { p, w: yum(-50, -64, p[1]) * kr }; })); }
  const kb = hepsi[hepsi.length - 1]; for (const [dz, ac] of [[-0.5, 0.1], [-1.6, 0.45], [-3.4, 1.5], [-5.5, 4], [-9, 8]]) hepsi.push(kb.map((q, j) => { const t = 2 * j / (N - 1) - 1; return { p: [q.p[0] * (1 + 0.035 * ac), q.p[1] + ac * (1 - Math.abs(t)), q.p[2] + dz] as V3, w: q.w }; }));
  Y.izgara(hepsi.length, N, false, (i, j) => { const { p, w } = hepsi[i][j]; return { p, w, e: [p[0], p[2], yum(sert.length - 3, sert.length + 7, i), 1], f: [0, 0, 0, 0] }; }, TUR.damak);
  // Küçük dil: damağın ucundan sarkan yuvarlak damla.
  Y.izgara(17, 20, true, (i, j) => { const t = Math.sin(i / 16 * Math.PI / 2) ** 0.9, f = 2 * Math.PI * j / 20, R = kar(3.4, 2.7, yum(0, 0.5, t)) * Math.sqrt(Math.max(0.0004, 1 - Math.max(0, (t - 0.55) / 0.45) ** 2)), p: V3 = [0.6 + 0.9 * t * t + R * Math.cos(f), -46 - 11.4 * t, 29.6 + 1.6 * t * t + 0.85 * R * Math.sin(f)]; return { p, w: 0, e: [p[0], p[2], 1, 1], f: [0, 0, 0, 0] }; }, TUR.damak, true);
  // Boğazın arka duvarı.
  Y.izgara(16, 25, false, (i, j) => { const q = 2 * j / 24 - 1, y = kar(-34, -80, i / 15), p: V3 = [23 * (1 - 0.3 * yum(-52, -80, y)) * Math.sin(q * 1.35), y, /* alçak ve geniş köşeleri çocuğun boynunu deliyordu */ 12.5 + 15 * (1 - Math.cos(q * 1.35)) + 0.4 * Math.sin(y * 0.6 + 5 * q)]; return { p, w: 0.55 * yum(-50, -75, y), e: [p[0], y, 0, 1], f: [0, 0, 0, 0] }; }, TUR.bogaz);
}
/** Azı ardı kıvrımı: son azının arkasında yanaktan yumuşak damak ayağına giden perde (şablonun sırtı silinince orada yüzey kalmaz). Üstü kafayla, altı çeneyle; açılınca gerilir, ortasında bağ (rafe) belirir. */
export function perde(Y: Yigin): void {
  const yol = [[32.6, 60], [32.2, 53], [31.6, 46], [29.4, 41], [25.2, 37.6], [20.6, 35], [16.5, 31], [13.5, 27]], N = 22, M = 18; for (const yan of [1, -1]) Y.izgara(M, N, false, (i, j) => { const t = j / (N - 1) * (yol.length - 1), a = Math.min(yol.length - 2, Math.floor(t)), u = t - a, y = kar(-37, -71, i / (M - 1)), c = (y + 54) / 17, rafe = 1.5 * Math.exp(-((t - 3.7) ** 2) / 0.35) * (1 - 0.4 * c * c); let x = kar(yol[a][0], yol[a + 1][0], u), z = kar(yol[a][1], yol[a + 1][1], u); z += rafe + 0.25 * Math.sin(0.9 * y + 2 * t); x -= 0.5 * rafe + 1.6 * c * c * yum(4, 1, t); return { p: [yan * x, y, z], w: yum(-47, -60, y), e: [x, z, 1, kar(1, 0.6, yum(2.4, 4, t) * yum(6.5, 4.5, t))], f: [0, 0, 0, 0] }; }, TUR.damak, yan > 0);
}
/** Ağız tabanı: alt dil yanı diş etinin uçları arasında çukur; ortada dil bağı sırtı, iki yanında tükürük kabarığı. */
export function taban(Y: Yigin, a: Sirt): void {
  const N = 33, orta = SUT / 2, sut: number[] = []; for (let i = orta + 2; i <= SUT - 6; i += 4) sut.push(i); const m = sut.length;
  Y.izgara(m + 6, N, false, (i, j) => { const c = sut[Math.min(i, m - 1)], R = a.uc[c], L = a.uc[SUT - c], q = 2 * j / (N - 1) - 1, t = (q + 1) / 2, e = Math.max(0, i - m + 1), kub = 1 - Math.abs(q) ** 2.2, x = kar(L[0], R[0], t), z = kar(L[2], R[2], t) - 4.5 * e, y = kar(L[1], R[1], t) - kub * 3 * yum(0, 5, i) - 1.2 * e + 1.6 * Math.exp(-(x * x) / 1.6) * yum(62, 76, z) + 0.9 * Math.exp(-((Math.abs(x) - 4) ** 2) / 4) * yum(68, 76, z) * yum(84, 80, z); return { p: [x, y, z], w: 1, e: [x, z, 0, 1], f: [0, 0, 0, 0] }; }, TUR.taban);
}
