/**
 * Dörtyüzlü ağ: şablonun kaba düzeyi (`kafa.fizik`) deridir; her düğümden içeri bir çizgi iner.
 * Çizgi boyu = min(doku kalınlığı, dokunun içine sığan en büyük topun yarıçapı). İnce yerde (kulak, dudak, kapak, burun kanadı, yanak–ağız arası)
 * top öbür yüze değer: çizgi orta yüzeyde biter ve karşı yüzün çizgilerine `es` (dikiş) ile bağlanır; kalan yerde kemiğe yayla bağlanır. Birim: m, N, Pa.
 */
import { BOLGELER, type Bolge, type Kafa } from '../sozlesme/kafa.ts';
import { sablonda } from './sablon.ts';

/** Malzeme: E (Pa), ν, yoğunluk (kg/m³), sönüm η (Pa·s); yağ 2,5 kPa; η 2,5: yanak bırakılınca 3 görünür salınımda söner (1,5'te 4). */
export const MAL = {
  yag: [2500, 0.45, 930, 2.5], kas: [6000, 0.45, 1050, 2], cigneme: [12000, 0.45, 1060, 8], alin: [6000, 0.45, 1000, 5], kapak: [3500, 0.45, 1000, 3], boyun: [4000, 0.45, 1000, 5],
  burun: [11000, 0.43, 1050, 4], kanat: [22000, 0.42, 1100, 12], kulak: [70000, 0.40, 1100, 32], meme: [2000, 0.45, 1000, 10], dudak: [6000, 0.45, 1000, 3], cene: [5500, 0.45, 1000, 5],
} as const;
export const KULAK_ASIRI = 1.6;
/** 1: yaşla gevşeyen et (yağ, kas, deri); 0: kıkırdak ve meme (sönümünden tanınır). */ export const gevsekPay = (eta: number): 0 | 1 => ([MAL.kulak, MAL.meme, MAL.kanat, MAL.burun].some((m) => m[3] === Math.round(eta)) ? 0 : 1);
export type MalAd = keyof typeof MAL; export const MALAD = Object.keys(MAL) as MalAd[];
/** Enerji katsayıları: μ = E/2(1+ν), λ = Eν/((1+ν)(1−2ν)) + μ. */
export const lame = (E: number, nu: number): [number, number] => { const mu = E / 2 / (1 + nu); return [mu, E * nu / ((1 + nu) * (1 - 2 * nu)) + mu]; };

export interface Ag {
  n: number; X: Float64Array; kutle: Float64Array;
  /** 4 köşe; gradyanın 1–3'ü (0'ıncı = −toplam); hacim; [μ, λ, η]. */ m: number; tet: Uint32Array; G: Float64Array; V: Float64Array; mal: Float64Array;
  /** Kas payı: dörtyüzlü başına 3 yer: kas no (−1 boş), lif yönü, w·k (Pa). */ kasNo: Int16Array; kasA: Float64Array; kasK: Float64Array;
  /** Deri zarı: kenar yayları. */ kenar: Uint32Array; L0: Float64Array; K: Float64Array;
  /** Kemik bağı: normal ve teğet sertlik (N/m), yön, alt çene payı. */ kn: Float64Array; kt: Float64Array; yon: Float64Array; cene: Float64Array;
  /** Orta yüzey dikişi: u[a] − Σ b·u[1..3] → 0. */ es: Uint32Array; esB: Float64Array; esK: Float64Array;
  /** Renk başları (düğümler renge göre sıralı, renk = bitişik aralık). */ renk: number[]; /** Her rengin başındaki kaç düğüm dudak ya da kapakta: dokunulmayan yüzde yalnız bunlar tam taranır (`kur.ts` turSakin). */ hassas?: number[];
  /** Bir adımda en çok yol (0,3 × en kısa kenar). */ adim: Float64Array;
  /** Taramada aşırı gevşetme ω: kulak kıkırdağı eğilirken 4 tarama yetmiyor (sertlik, kütle sıklığı değiştirmiyor). */ asiri: Float64Array;
}
export interface YuzAg extends Ag {
  /** `kafa.fizik` köşesi → düğüm (−1: oynamaz). */ deri: Int32Array; /** düğüm → `kafa.fizik` köşesi (içerideyse −1). */ deriNo: Int32Array; /** düğümün geldiği `kafa.fizik` köşesi, katmanı (0 deri … son). */ kok: Int32Array; kat: Uint8Array;
  /** düğümün şablon uzayındaki yeri, mm (kas yolları ve bölge sınırları orada yazılı: `sablon.ts`) */ XR: Float64Array; bolge: Uint8Array; /** deri düğümüne düşen alan, m² */ alan: Float64Array; normal: Float64Array; olcu: Record<string, number | string>;
}
export const cap = (a: ArrayLike<number>, b: ArrayLike<number>): [number, number, number] => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const ic = (a: ArrayLike<number>, b: ArrayLike<number>): number => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const P = (X: ArrayLike<number>, i: number): [number, number, number] => [X[3 * i], X[3 * i + 1], X[3 * i + 2]], cik = (a: ArrayLike<number>, b: ArrayLike<number>): [number, number, number] => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
/** Gradyanlar ve hacim; dönüş: işaretli hacim. */
export function tetKur(X: ArrayLike<number>, t: ArrayLike<number>, o: number, G?: Float64Array, g = 0): number {
  if (!G) { const a = 3 * t[o], b = 3 * t[o + 1], c = 3 * t[o + 2], d = 3 * t[o + 3], x = X[a], y = X[a + 1], z = X[a + 2], ux = X[b] - x, uy = X[b + 1] - y, uz = X[b + 2] - z, vx = X[c] - x, vy = X[c + 1] - y, vz = X[c + 2] - z, wx = X[d] - x, wy = X[d + 1] - y, wz = X[d + 2] - z; return (ux * (vy * wz - vz * wy) + uy * (vz * wx - vx * wz) + uz * (vx * wy - vy * wx)) / 6; }
  const a = P(X, t[o]), e1 = cik(P(X, t[o + 1]), a), e2 = cik(P(X, t[o + 2]), a), e3 = cik(P(X, t[o + 3]), a), c1 = cap(e2, e3), d = ic(e1, c1); if (G) { const c2 = cap(e3, e1), c3 = cap(e1, e2); for (let k = 0; k < 3; k++) { G[g + k] = c1[k] / d; G[g + 3 + k] = c2[k] / d; G[g + 6 + k] = c3[k] / d; } } return d / 6;
}
/** En küçük iki yüzlü açı, derece. */
export function enAci(X: ArrayLike<number>, t: ArrayLike<number>, o: number): number {
  const a = 3 * t[o], b = 3 * t[o + 1], c = 3 * t[o + 2], d = 3 * t[o + 3], ux = X[b] - X[a], uy = X[b + 1] - X[a + 1], uz = X[b + 2] - X[a + 2], vx = X[c] - X[a], vy = X[c + 1] - X[a + 1], vz = X[c + 2] - X[a + 2], wx = X[d] - X[a], wy = X[d + 1] - X[a + 1], wz = X[d + 2] - X[a + 2];
  // Yüz normalleri (hepsi dışa ya da hepsi içe): v×w, w×u, u×v ve toplamlarının tersi; en küçük açı = en ters bakan iki normal.
  let px = vy * wz - vz * wy, py = vz * wx - vx * wz, pz = vx * wy - vy * wx, qx = wy * uz - wz * uy, qy = wz * ux - wx * uz, qz = wx * uy - wy * ux, rx = uy * vz - uz * vy, ry = uz * vx - ux * vz, rz = ux * vy - uy * vx, sx = -px - qx - rx, sy = -py - qy - ry, sz = -pz - qz - rz;
  const P = 1 / (Math.sqrt(px * px + py * py + pz * pz) || 1e-30), Q = 1 / (Math.sqrt(qx * qx + qy * qy + qz * qz) || 1e-30), R = 1 / (Math.sqrt(rx * rx + ry * ry + rz * rz) || 1e-30), S = 1 / (Math.sqrt(sx * sx + sy * sy + sz * sz) || 1e-30); px *= P; py *= P; pz *= P; qx *= Q; qy *= Q; qz *= Q; rx *= R; ry *= R; rz *= R; sx *= S; sy *= S; sz *= S;
  const n = Math.min(px * qx + py * qy + pz * qz, px * rx + py * ry + pz * rz, px * sx + py * sy + pz * sz, qx * rx + qy * ry + qz * rz, qx * sx + qy * sy + qz * sz, rx * sx + ry * sy + rz * sz);
  return 180 - Math.acos(Math.max(-1, Math.min(1, n))) * 180 / Math.PI;
}
/** Açgözlü boyama (büyük dereceli önce), sonra renk azaltma: fazlalık düğüm en az çatışan rengi alır, çatıştığı komşular sıraya döner (kısa yasakla). 10 → 7; kartta her renk ~10 µs. */
export function boya(n: number, komsu: Set<number>[], anahtar?: ArrayLike<number>): { sira: Uint32Array; renk: number[] } {
  let r = new Int32Array(n).fill(-1); const s = Array.from({ length: n }, (_, i) => i).sort((a, b) => komsu[b].size - komsu[a].size); let en = 0; for (const v of s) { let dolu = 0; for (const k of komsu[v]) if (r[k] >= 0) dolu |= 1 << r[k]; let c = 0; while (dolu & (1 << c)) c++; r[v] = c; en = Math.max(en, c + 1); }
  for (let k = en - 1; k > 3; k--) {
    const q = Int32Array.from(r), yasak = new Int32Array(n * k), kuy: number[] = [], pay = new Int32Array(k); for (let i = 0; i < n; i++) if (q[i] >= k) { q[i] = -1; kuy.push(i); } let z = 1; const ras = () => (z = (z * 48271) % 2147483647) / 2147483647;
    for (let it = 0; kuy.length && it < 100000; it++) {
      const j = Math.floor(ras() * kuy.length), v = kuy[j]; pay.fill(0); for (const w of komsu[v]) if (q[w] >= 0) pay[q[w]]++; let iyi = 1e9, c = 0; for (let a = 0; a < k; a++) { const x = pay[a] + (pay[a] && yasak[v * k + a] > it ? 100 : 0) + 0.5 * ras(); if (x < iyi) { iyi = x; c = a; } }
      kuy[j] = kuy[kuy.length - 1]; kuy.pop(); if (pay[c]) for (const w of komsu[v]) if (q[w] === c) { q[w] = -1; yasak[w * k + c] = it + 10 + 0.6 * kuy.length + 10 * ras(); kuy.push(w); } q[v] = c;
    } if (kuy.length) break; r = q; en = k;
  }
  const say = new Array<number>(en).fill(0); for (const c of r) say[c]++; const sira = Array.from({ length: n }, (_, i) => i).sort((a, b) => r[a] - r[b] || (anahtar ? anahtar[a] - anahtar[b] : 0) || a - b), renk = [0]; for (const c of say) renk.push(renk[renk.length - 1] + c); return { sira: Uint32Array.from(sira), renk };
}
export function komsuKur(n: number, tet: ArrayLike<number>, es: ArrayLike<number>): Set<number>[] { const k = Array.from({ length: n }, () => new Set<number>()); for (const l of [tet, es]) for (let t = 0; t < l.length; t += 4) for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) if (l[t + i] !== l[t + j]) k[l[t + i]].add(l[t + j]); return k; }
/** Uzamsal sıra (Morton, 2 mm): bellek yakınlığı için. */
export function morton(x: number, y: number, z: number): number { let k = 0; const [a, b, c] = [x, y, z].map((q) => Math.max(0, Math.min(255, Math.floor((q + 0.256) / 0.002)))); for (let i = 7; i >= 0; i--) k = k * 8 + ((a >> i) & 1) * 4 + ((b >> i) & 1) * 2 + ((c >> i) & 1); return k; }
export const yum = (a: number, b: number, x: number): number => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

/** Bölge → [çizginin en çok boyu mm, deri zarı E·kalınlık N/m, malzeme]. Deri 60 kPa × 1,2–2 mm; kapakta 0,5 mm, dudakta 0,8 mm. */
const BOL: Record<Bolge, [number, number, MalAd]> = {
  alin: [6.5, 110, 'alin'], kasarasi: [6.5, 100, 'alin'], sakak: [9, 90, 'alin'], gozalti: [9, 45, 'yag'], kazayagi: [9, 55, 'yag'], burunsirti: [6.5, 90, 'burun'], burunucu: [5, 110, 'burun'], burunkanadi: [5, 90, 'kanat'], elmacik: [16, 90, 'yag'], yanak: [22, 60, 'yag'], oluk: [16, 65, 'yag'],
  ustdudakderisi: [12, 80, 'dudak'], dudak: [12, 45, 'dudak'], cene: [12, 100, 'cene'], cenealti: [13, 85, 'yag'], boyun: [13, 80, 'boyun'], kulak: [6, 40, 'kulak'], kafaderisi: [6.5, 120, 'alin'], kapak: [6, 26, 'kapak'], kapakici: [1.6, 20, 'kapak'], agizici: [10, 30, 'dudak'], burunici: [2, 30, 'kanat'], govde: [10, 80, 'boyun'],
};
/** Üst ve alt dudağın dokusu birbirine bağlı değildir: biçimde dudaklar değiyor ya da hafifçe iç içe geçiyorsa karşı dudağın yüzü kalınlık ölçümüne ve dikişe girmez (yoksa ağız açılınca ortası yapışık kalır). */
const HASSAS: Set<Bolge> = new Set(['dudak', 'agizici', 'ustdudakderisi', 'kapak', 'kapakici']);
const AGIZDA: Set<Bolge> = new Set(['dudak', 'agizici', 'ustdudakderisi', 'cene']);
export interface AgAyar { /** Oynamayan düğüm: true dönerse deri düğümü ağa girmez. */ sabit?: (b: Bolge, p: [number, number, number], n: [number, number, number]) => boolean }
/** Diş yayının içi (dil, damak) ve dışa bakan yüzü (diş, diş eti): kemiğe katı. Dudağın ve yanağın içi dişe bakar, yumuşak kalır; ağız köşesinin (|x| > 17, dudak hizası) içi de. Yay: denetim.ts `DIS`, mm. */
const disMi = (x: number, y: number, z: number, n: number[]): boolean => { const p = x / 36, q = Math.max(0, z - 48) / 43.5, r = Math.hypot(p, q), a = p / 36, b = q / 43.5, l = Math.hypot(a, b) || 1; return r < 0.8 || (r < 1.03 && (Math.abs(x) < 17 || Math.abs(y + 55) > 7) && (n[0] * a + n[2] * b) / l > (r < 0.92 ? -0.2 : 0.2)); };
/** Oynamaz: gövde, ense, tepe ve arka saçlı deri, ağız torbasının dibi, diş ve dil. mm. */
export const SABIT = (b: Bolge, [x, y, z]: [number, number, number], n: [number, number, number]): boolean => b === 'govde' || y < -152 || (b === 'kafaderisi' && (z < -34 || (y > 104) || (y > 45 && z < 8))) || (b === 'boyun' && z < -34 + 0.1 * Math.abs(x)) || (b === 'agizici' && (z < 38 || disMi(x, y, z, n)));

export function agKur(kafa: Kafa, { sabit = SABIT }: AgAyar = {}): YuzAg {
  const { kose, ucgen } = kafa.fizik, ns = kose.length, olcu: Record<string, number | string> = {}, S = new Float64Array(3 * ns), bol = new Uint8Array(ns); for (let i = 0; i < ns; i++) { for (let k = 0; k < 3; k++) S[3 * i + k] = kafa.konum[3 * kose[i] + k]; bol[i] = kafa.bolge[kose[i]]; }
  const B = (i: number): Bolge => BOLGELER[bol[i]], N = new Float64Array(3 * ns), alan = new Float64Array(ns), kom: Set<number>[] = Array.from({ length: ns }, () => new Set());
  for (let t = 0; t < ucgen.length; t += 3) { const [a, b, c] = [ucgen[t], ucgen[t + 1], ucgen[t + 2]], v = cap(cik(P(S, b), P(S, a)), cik(P(S, c), P(S, a))), A = Math.hypot(...v) / 6; for (const i of [a, b, c]) { alan[i] += A; for (let k = 0; k < 3; k++) N[3 * i + k] += v[k]; for (const j of [a, b, c]) if (i !== j) kom[i].add(j); } }
  for (let i = 0; i < ns; i++) { const l = Math.hypot(...P(N, i)); for (let k = 0; k < 3; k++) N[3 * i + k] /= l; }
  const RS = sablonda(kafa, S), etkin = new Uint8Array(ns); for (let i = 0; i < ns; i++) etkin[i] = sabit(B(i), P(RS, i) as [number, number, number], P(N, i) as [number, number, number]) ? 0 : 1;
  // Derin kıvrımda (kanat oluğu, dudak ve göz köşesi) deri üçgenleri birbirine bakar, hiçbir iç nokta hepsinin altına sığmaz. Fizik derisinin dinlenme yeri orada, normal bütün komşu üçgenlerle aynı yana bakana dek gevşer (en çok 2,5, inatçı kıvrımda 4,5 mm). Çözüm yer değiştirme tabanlı; çizim ağı etkilenmez.
  const S0 = S.slice(), uc: number[][] = Array.from({ length: ns }, () => []); for (let t = 0; t < ucgen.length; t++) uc[ucgen[t]].push(t - t % 3); const un = (t: number): [number, number, number] => { const [a, b, c] = [ucgen[t], ucgen[t + 1], ucgen[t + 2]]; return cap(cik(P(S, b), P(S, a)), cik(P(S, c), P(S, a))); };
  const gevset = (kis: Iterable<number>, enCok = 0.0025): void => {
    const l = [...new Set([...kis].flatMap((i) => [i, ...kom[i]]))].filter((i) => etkin[i]), Y = l.map((i) => { const k = [...kom[i]].filter((j) => etkin[j]); if (k.length < 4) return P(S, i); const y = [0, 1, 2].map((a) => S[3 * i + a] + 0.4 * (k.reduce((s, j) => s + S[3 * j + a], 0) / k.length - S[3 * i + a]) - S0[3 * i + a]), d = Math.hypot(...y), o = d > enCok ? enCok / d : 1; return y.map((q, a) => S0[3 * i + a] + o * q); });
    l.forEach((i, j) => S.set(Y[j], 3 * i)); for (const i of l) { const v = [0, 0, 0]; for (const t of uc[i]) { const q = un(t), L = Math.hypot(...q) || 1; for (let a = 0; a < 3; a++) v[a] += q[a] / L; } const L = Math.hypot(...v) || 1; for (let a = 0; a < 3; a++) N[3 * i + a] = v[a] / L; }
  };
  let kivrim = 0; for (let tur = 0, bak: Iterable<number> = Array.from({ length: ns }, (_, i) => i); tur < 60; tur++) { // sonraki turlarda yalnız oynayan yerin çevresi
    const kis: number[] = []; for (const i of bak) if (etkin[i]) { const nx = N[3 * i], ny = N[3 * i + 1], nz = N[3 * i + 2]; for (const t of uc[i]) { const a = 3 * ucgen[t], b = 3 * ucgen[t + 1], c = 3 * ucgen[t + 2], ux = S[b] - S[a], uy = S[b + 1] - S[a + 1], uz = S[b + 2] - S[a + 2], vx = S[c] - S[a], vy = S[c + 1] - S[a + 1], vz = S[c + 2] - S[a + 2], x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx; if (x * nx + y * ny + z * nz < 0.17 * Math.sqrt(x * x + y * y + z * z)) { kis.push(i); break; } } }
    kivrim = kis.length; if (!kivrim) break; kis.sort((a, b) => a - b); gevset(kis, tur < 40 ? 0.0025 : 0.0045); const y = new Set<number>(); for (const i of kis) for (const j of kom[i]) { y.add(j); for (const k of kom[j]) { y.add(k); for (const q of kom[k]) y.add(q); } } bak = y; }
  // İçe sığan en büyük top: r = min |x−q|²/(2 n·(x−q)); yakın komşunun eğriliği sayılmaz (açı < 60°). Karşı yüz noktaları ince vekilden.
  const KK = kafa.konum, V = kafa.vekil.kose, HB = 0.01, h = new Map<number, number[]>(), hk = (x: number, y: number, z: number): number => (Math.floor(x / HB) + 64) * 16384 + (Math.floor(y / HB) + 64) * 128 + Math.floor(z / HB) + 64;
  for (const v of V) { const k = hk(...P(kafa.konum, v)); (h.get(k) ?? h.set(k, []).get(k)!).push(v); }
  const HUC: number[] = []; { const l: number[][] = [], D = 7, u = (a: number) => Math.max(0, Math.abs(a) - 1) * HB; for (let a = -D; a <= D; a++) for (let b = -D; b <= D; b++) for (let c = -D; c <= D; c++) l.push([a, b, c, Math.hypot(u(a), u(b), u(c))]); l.sort((a, b) => a[3] - b[3]); for (const q of l) HUC.push(...q); } // hücreler yakından uzağa: 2r dışındaki nokta topa giremez
  const boy = new Float64Array(ns), tip = new Uint8Array(ns); // tip 1: kemiğe, 2: orta yüzeye
  for (let i = 0; i < ns; i++) if (etkin[i]) {
    const kal = Math.min(BOL[B(i)][0] / 1000, B(i) === 'kulak' ? 1 : kafa.kalinlik[kose[i]]), [x, y, z] = P(S, i), n = P(N, i), ci = kafa.cene[kose[i]], dudakta = AGIZDA.has(B(i)); let r = kal / 0.94; const cx = Math.floor(x / HB), cy = Math.floor(y / HB), cz = Math.floor(z / HB); let kars = false;
    for (let o = 0; o < HUC.length && HUC[o + 3] < 2 * r; o += 4) { const l = h.get((cx + HUC[o] + 64) * 16384 + (cy + HUC[o + 1] + 64) * 128 + cz + HUC[o + 2] + 64); if (l) for (const v of l) { if (dudakta && Math.abs(kafa.cene[v] - ci) > 0.6) continue; const e0 = x - KK[3 * v], e1 = y - KK[3 * v + 1], e2 = z - KK[3 * v + 2], p = e0 * n[0] + e1 * n[1] + e2 * n[2]; if (p < 1e-5) continue; const q = e0 * e0 + e1 * e1 + e2 * e2, R = q / 2 / p; if (R < r && q > R * R) { r = R; kars = true; } } }
    boy[i] = Math.max(0.0004, 0.94 * r); tip[i] = kars ? 2 : 1;
  }
  // Çizgi: yumuşatılmış içe yön × boy.
  let C = new Float64Array(3 * ns); for (let i = 0; i < ns; i++) for (let k = 0; k < 3; k++) C[3 * i + k] = -N[3 * i + k] * boy[i];
  for (let tur = 0; tur < 6; tur++) { const Y = C.slice(); for (let i = 0; i < ns; i++) if (etkin[i]) { const l = [...kom[i]].filter((j) => etkin[j] && tip[j] === tip[i]); if (l.length < 3) continue; for (let k = 0; k < 3; k++) { let s = 0; for (const j of l) s += C[3 * j + k]; Y[3 * i + k] = 0.5 * C[3 * i + k] + 0.5 * s / l.length; } } C = Y; }
  const katman = new Uint8Array(ns); const katBul = (): void => { for (let i = 0; i < ns; i++) { const L = Math.hypot(...P(C, i)); katman[i] = !etkin[i] ? 0 : L < 0.0068 ? 1 : L < 0.0145 ? 2 : 3; } }; katBul();
  // Düğümler: deri + katmanlar. Etkin olmayan komşu (sınır) çizgisiz: tek, kıpırdamaz düğüm değil; o üçgenler atılır, sınır düğümü bağla tutulur.
  const ORAN = [[1], [0.4, 1], [0.2, 0.55, 1]], ilk = new Int32Array(ns).fill(-1); let n = 0; for (let i = 0; i < ns; i++) if (etkin[i]) { ilk[i] = n; n += 1 + katman[i]; }
  const X = new Float64Array(3 * n), kok = new Int32Array(n), kat = new Uint8Array(n), yerles = (): void => { for (let i = 0; i < ns; i++) if (etkin[i]) for (let k = 0; k <= katman[i]; k++) { const v = ilk[i] + k, o = k ? ORAN[katman[i] - 1][k - 1] : 0; kok[v] = i; kat[v] = k; for (let a = 0; a < 3; a++) X[3 * v + a] = S[3 * i + a] + o * C[3 * i + a]; } }; yerles();
  const tl: number[] = [], at = (i: number, k: number): number => ilk[i] + Math.min(k, katman[i]);
  for (let t = 0; t < ucgen.length; t += 3) { const u = [ucgen[t], ucgen[t + 1], ucgen[t + 2]]; if (u.some((i) => !etkin[i])) continue; const s = u.slice().sort((a, b) => a - b), tek = (u[0] === s[0] && u[1] === s[1]) || (u[1] === s[0] && u[2] === s[1]) || (u[2] === s[0] && u[0] === s[1]), Lm = Math.max(...s.map((i) => katman[i]));
    for (let k = 0; k < Lm; k++) { const U = s.map((i) => at(i, k)), D = s.map((i) => at(i, k + 1)); [[U[0], U[1], U[2], D[2]], [U[0], U[1], D[1], D[2]], [U[0], D[0], D[1], D[2]]].forEach((q, j) => { if (new Set(q).size === 4) { tl.push(...(tek === (j !== 1) ? [q[0], q[2], q[1], q[3]] : q)); } }); } }
  const m = tl.length / 4, ms = Array.from({ length: m }, (_, t) => [t, morton(...([0, 1, 2].map((a) => [0, 1, 2, 3].reduce((q, j) => q + X[3 * tl[4 * t + j] + a], 0) / 4) as [number, number, number]))]).sort((a, b) => a[1] - b[1]), tet = Uint32Array.from(ms.flatMap(([t]) => tl.slice(4 * t, 4 * t + 4)));
  let tur = 0, kotu = 0; const taban = new Float64Array(ns).fill(1);
  for (; tur < 25; tur++) { kotu = 0; const kis = new Set<number>(); for (let t = 0; t < m; t++) { const v = tetKur(X, tet, 4 * t); if (v > 1e-14) continue; kotu++; for (let k = 0; k < 4; k++) kis.add(kok[tet[4 * t + k]]); } if (!kotu) break;
    for (const i of kis) if (taban[i] > 0.12) { taban[i] *= 0.88; let s = [0, 0, 0], w = 0; for (const j of kom[i]) if (etkin[j]) { const L = Math.hypot(...P(C, j)) || 1; s = s.map((q, a) => q + C[3 * j + a] / L); w++; } const L = 0.88 * Math.hypot(...P(C, i)), y = P(C, i).map((q, a) => q / (L / 0.88) + 0.35 * s[a] / (w || 1)), l = Math.hypot(...y); for (let a = 0; a < 3; a++) C[3 * i + a] = L * y[a] / l; } if (tur > 8 && tur % 3 === 0) { gevset(kis, 0.0045); for (const i of kis) { const L = Math.hypot(...P(C, i)); for (let a = 0; a < 3; a++) C[3 * i + a] = 0.5 * C[3 * i + a] - 0.5 * L * N[3 * i + a]; } } yerles(); }
  // Dar dörtyüzlü: iç düğümü, çevresinin en küçük açısı büyüyecek yere iter (deri düğümü oynamaz).
  const cev: number[][] = Array.from({ length: n }, () => []); for (let i = 0; i < 4 * m; i++) cev[tet[i]].push(i >> 2); let z = 1; const ras = (): number => (z = (z * 48271) % 2147483647) / 1073741823.5 - 1;
  const en = (v: number): number => { let a = 180; for (const t of cev[v]) { if (tetKur(X, tet, 4 * t) <= 1e-14) return -1; a = Math.min(a, enAci(X, tet, 4 * t)); } return a; };
  // Ters dörtyüzlüyü şansa bırakmadan açar: düğüm, karşısındaki yüzlerin en gerisinde kaldığına dik yürür (gevşetme yöntemi); hepsinin önünde bir yer varsa bulur, en iyi açılı yerde bırakır.
  const ac = (v: number): void => { let e = en(v), iyi = P(X, v); const L = Math.hypot(...cik(P(X, v), P(S, kok[v]))) || 1e-3; for (let k = 0; k < 40; k++) { let h = 1e9, n: number[] | null = null; for (const t of cev[v]) { const y = tet.subarray(4 * t, 4 * t + 4), o = P(X, y[0]), e1 = cik(P(X, y[1]), o), e2 = cik(P(X, y[2]), o), e3 = cik(P(X, y[3]), o), c = [cap(e2, e3), cap(e3, e1), cap(e1, e2)], j = y.indexOf(v), g = j ? c[j - 1] : [0, 1, 2].map((a) => -c[0][a] - c[1][a] - c[2][a]), A = Math.hypot(...g) || 1e-20, H = ic(e1, c[0]) / A; if (H < h) { h = H; n = g.map((q) => q / A); } }
      const adim = Math.max(0.02 * L, 0.2 * L - h) * (k < 20 ? 1 : 0.4); for (let a = 0; a < 3; a++) X[3 * v + a] += adim * n![a]; const q = en(v); if (q > e) { e = q; iyi = P(X, v); } } for (let a = 0; a < 3; a++) X[3 * v + a] = iyi[a]; };
  let duzelt = 0; for (let tur2 = 0; tur2 < 40; tur2++) { const d = new Set<number>(), ters = new Set<number>(); for (let t = 0; t < m; t++) { const k_ = tetKur(X, tet, 4 * t) <= 1e-14; if (k_) for (let k = 0; k < 4; k++) ters.add(kok[tet[4 * t + k]]); if (k_ || (tur2 < 6 && enAci(X, tet, 4 * t) < 10)) for (let k = 0; k < 4; k++) if (kat[tet[4 * t + k]]) d.add(tet[4 * t + k]); } if (!d.size || (tur2 >= 6 && !ters.size)) break; duzelt = tur2 + 1;
    if (tur2 > 6 && tur2 % 4 === 3) { const once = S.slice(); gevset(ters, 0.0045 + 0.0001 * tur2); for (let v = 0; v < n; v++) for (let a = 0, i = 3 * kok[v]; a < 3; a++) X[3 * v + a] += S[i + a] - once[i + a]; } // inatçı kıvrım: deri de biraz daha açılır
    for (const v of d) { z = 1 + ((kok[v] * 7919 + kat[v] * 104729 + tur2 * 1299709) % 2147483645); ras(); /* her düğümün kendi dizisi: bir yerdeki biçim değişikliği öbür yerlerin ağını kaydırmasın */ if (en(v) < 0) ac(v); let e = en(v); const L = Math.hypot(...cik(P(X, v), P(S, kok[v]))); for (let k = 0; k < 14; k++) { const o = P(X, v), y = 0.45 * L * (0.25 + 0.75 * Math.abs(ras())); for (let a = 0; a < 3; a++) X[3 * v + a] += y * ras(); const q = en(v); if (q > e) e = q; else for (let a = 0; a < 3; a++) X[3 * v + a] = o[a]; } } }
  const say = [0, 0], acilar: number[] = []; for (let t = 0; t < m; t++) { const v = tetKur(X, tet, 4 * t), a = enAci(X, tet, 4 * t); acilar.push(a); if (v <= 1e-14) say[0]++; else if (a <= 8) say[1]++; } acilar.sort((a, b) => a - b); Object.assign(olcu, { tur, donguTers: kotu, duzelt, ters: say[0], dar: say[1], aciEnAz: +acilar[0].toFixed(1), aciYuzde1: +acilar[(m / 100) | 0].toFixed(1), kisalan: taban.filter((q) => q < 0.5).length, kivrim, gevseyen: S.reduce((s, q, i) => s + (i % 3 === 0 && Math.hypot(q - S0[i], S[i + 1] - S0[i + 1], S[i + 2] - S0[i + 2]) > 1e-5 ? 1 : 0), 0) });

  // Malzeme, kütle, kemik bağı, dikiş.
  const G = new Float64Array(9 * m), V_ = new Float64Array(m), mal = new Float64Array(3 * m), kutle = new Float64Array(n), mm = (v: number): [number, number, number] => P(X, v).map((q) => q * 1000) as [number, number, number];
  let kucuk = 0; for (let t = 0; t < m; t++) {
    V_[t] = tetKur(X, tet, 4 * t, G, 9 * t); const k = [0, 1, 2, 3].map((j) => kok[tet[4 * t + j]]), b = B(k[0]), [x, y, z] = [0, 1, 2].map((a) => 250 * [0, 1, 2, 3].reduce((s, j) => s + X[3 * tet[4 * t + j] + a], 0) + RS[3 * k[0] + a] - 1000 * S0[3 * k[0] + a]), ax = Math.abs(x); let ad: MalAd = BOL[b][2];
    // Çiğneme kası: elmacık yayından çene köşesine, derinin 6 mm altında. Kulak memesi: y < −16 (kıkırdak yok).
    if (['yanak', 'elmacik'].includes(b) && ax > 48 && z < 50 && Math.max(...[0, 1, 2, 3].map((j) => kat[tet[4 * t + j]])) > 1) ad = 'cigneme'; if (b === 'kulak' && y < -17 && z > -14) ad = 'meme'; if (b === 'burunsirti' && y < 4) ad = 'burun'; if (b === 'burunsirti' && y >= 4) ad = 'alin';
    const [E, nu, ro, eta] = MAL[ad], kat_ = V_[t] < KUCUK && ['dudak', 'kapak', 'yag', 'cene'].includes(ad) ? (ad !== 'kapak' && Math.hypot(Math.abs(X[3 * tet[4 * t]]) - 0.027, X[3 * tet[4 * t] + 1] + 0.055) < 0.03 ? 4 : 20) : 1, [mu, la] = lame(E * kat_, nu); if (kat_ > 1) kucuk++; mal.set([mu, la, eta], 3 * t); /* köşe kuvveti boyla (E·h) gider: kırıntı dörtyüzlü komşusuna direnemez, ters döner. Ağızda 20 kat, dört taramada çözülemiyor, köşeyi yapışkan gibi tutuyordu: dönüş 240 ms, 16 taramada 75; 4 katla ~130. Yalnız ağız köşesinin 30 mm çevresinde: çene altında 4 kat, esnerken kırıntıyı ters çeviriyordu */ for (let j = 0; j < 4; j++) kutle[tet[4 * t + j]] += ro * V_[t] / 4;
  }
  const kn = new Float64Array(n), kt = new Float64Array(n), yon = new Float64Array(3 * n), cene = new Float64Array(n), sinirda = new Uint8Array(ns), GOZ = [kafa.goz.L.merkez, kafa.goz.R.merkez].map((q) => q.map((r) => r * 1000)); for (let i = 0; i < ns; i++) if (etkin[i] && [...kom[i]].some((j) => !etkin[j])) sinirda[i] = 1;
  const esU: number[] = [], esB: number[] = [], esK: number[] = []; let bagsiz = 0;
  // Orta yüzey üçgenleri: `tip` 2 çizgilerin uçları.
  const TU = new Float64Array(7 * ucgen.length / 3); // üçgen başına [orta, yarıçap, normal toplamı]
  const son = (i: number): number => ilk[i] + katman[i], ucM = new Map<number, number[]>(); for (let t = 0; t < ucgen.length; t += 3) { const u = [ucgen[t], ucgen[t + 1], ucgen[t + 2]]; if (u.some((i) => !etkin[i])) continue; const o = [0, 1, 2].map((a) => u.reduce((s, i) => s + X[3 * son(i) + a], 0) / 3), k = hk(o[0], o[1], o[2]); TU.set([o[0], o[1], o[2], Math.max(...u.map((i) => Math.hypot(...cik(P(X, son(i)), o)))) + 1e-9, ...[0, 1, 2].map((a) => N[3 * u[0] + a] + N[3 * u[1] + a] + N[3 * u[2] + a])], 7 * t / 3); (ucM.get(k) ?? ucM.set(k, []).get(k)!).push(t); }
  // Kulak yalnız kökünden (kafa derisine 3 halka) kemiğe bağlı; ötesi kıkırdak, ön ve arka yüzü orta yüzeyde dikili.
  const kulakta = Array.from({ length: ns }, (_, i) => B(i) === 'kulak'), kokte = new Uint8Array(ns); for (let i = 0; i < ns; i++) if (!kulakta[i]) kokte[i] = 1; for (let tur = 0; tur < 3; tur++) { const y = kokte.slice(); for (let i = 0; i < ns; i++) if (!kokte[i] && [...kom[i]].some((j) => kokte[j])) y[i] = 1; kokte.set(y); }
  // Çene payı: çene altı ve gırtlak çeneyle bütünüyle gitmez (esnemede çene boyna dayanır, et arada kalır); kemik kenarından boyna yumuşak iner.
  let CP = Float64Array.from(kose, (v) => kafa.cene[v]); { const yum_: number[] = []; for (let i = 0; i < ns; i++) { const b = B(i), y = RS[3 * i + 1], z = RS[3 * i + 2]; if (b === 'boyun' || b === 'cenealti') { const q = Math.max(0, Math.min(1, (y + 152) / 42)); CP[i] = (0.45 + 0.55 * Math.max(0, Math.min(1, (z - 52) / 33))) * (0.5 * q + 0.5 * yum(0, 1, q)) * yum(-14, 30, z); if (etkin[i]) yum_.push(i); } else if (b === 'yanak' && y < -58 && etkin[i]) yum_.push(i); }
    for (let t = 0; t < 12; t++) { const y = CP.slice(); for (const i of yum_) { let s = 0; for (const j of kom[i]) s += CP[j]; y[i] = 0.4 * CP[i] + 0.6 * s / kom[i].size; } CP = y; } }
  for (let i = 0; i < ns; i++) if (etkin[i]) {
    const v = son(i), p = mm(v), pr = p.map((q, a) => q + RS[3 * i + a] - 1000 * S0[3 * i + a]), b = B(i), nI = P(N, i), A = alan[i] * 1e6; cene[v] = CP[i] ; for (let k = 0; k <= katman[i]; k++) { cene[ilk[i] + k] = cene[v]; for (let a = 0; a < 3; a++) yon[3 * (ilk[i] + k) + a] = nI[a]; }
    const goz = GOZ.some((g) => Math.hypot(p[0] - g[0], p[1] - g[1]) < 16.5 && p[2] > 66);
    if (tip[i] === 2) { // karşı yüzün en yakın orta üçgeni
      const c = P(X, v), [gx, gy, gz] = c.map((q) => Math.floor(q / HB)); let en = (0.0012 + (kulakta[i] ? 1.6 : 0.9) * boy[i]) ** 2, sec: [number, number[]] | null = null;
      for (let x = -1; x <= 1; x++) for (let y = -1; y <= 1; y++) for (let z = -1; z <= 1; z++) for (const t of ucM.get((gx + x + 64) * 16384 + (gy + y + 64) * 128 + gz + z + 64) ?? []) {
        const T = 7 * t / 3, d0 = c[0] - TU[T], d1 = c[1] - TU[T + 1], d2 = c[2] - TU[T + 2], sy = Math.sqrt(en) + TU[T + 3]; if (d0 * d0 + d1 * d1 + d2 * d2 > sy * sy || nI[0] * TU[T + 4] + nI[1] * TU[T + 5] + nI[2] * TU[T + 6] > (kulakta[i] ? 1.2 : 0.3)) continue;
        const u = [ucgen[t], ucgen[t + 1], ucgen[t + 2]]; if (u.includes(i) || u.some((j) => kom[i].has(j)) || (AGIZDA.has(b) && u.some((j) => Math.abs(kafa.cene[kose[j]] - kafa.cene[kose[i]]) > 0.6))) continue;
        const w = enYakin(c, P(X, son(u[0])), P(X, son(u[1])), P(X, son(u[2]))), d = [0, 1, 2].map((a) => c[a] - u.reduce((s, j, q) => s + w[q] * X[3 * son(j) + a], 0)), l = ic(d, d); if (l < en) { en = l; sec = [t, w]; } }
      if (sec) { const u = [0, 1, 2].map((q) => son(ucgen[sec![0] + q])), E = MAL[BOL[b][2]][0]; esU.push(v, ...u); esB.push(...sec[1]); esK.push(Math.min(600, (kulakta[i] ? 1.5 : 0.2) * E * alan[i] / Math.max(0.0008, boy[i]))); continue; }
    }
    // Kemik: normalde 400, teğette 1,5–8 N/m (ilk tasarımdaki 15 / 8 mimiği tutuyordu: alın derisi ve yanak kemiğin üstünde gevşek dokuyla kayar); düğüm alanına göre (30 mm² = 1). Burun kıkırdağı ve göz çukuru yağı yaylı taban; elmacık ve çene bağları teğette 200.
    const o = A / 14; if (goz) { kn[v] = 25 * o; kt[v] = 6 * o; } else if (['burunucu', 'burunkanadi', 'burunici'].includes(b)) { kn[v] = (b === 'burunucu' ? 16 : 30) * o; kt[v] = 8 * o; } else if (b === 'burunsirti') { const kik = yum(8, 0, pr[1]); /* kıkırdak: kemikten aşağısı yaylanır */ kn[v] = (400 - 280 * kik) * o; kt[v] = (60 - 35 * kik) * o; } else if (['kapak', 'kapakici', 'kulak'].includes(b)) { if (b === 'kulak' && kokte[i]) { kn[v] = 200 * o; kt[v] = 60 * o; } else bagsiz++; }
    else if (b === 'boyun' || b === 'cenealti') { kn[v] = 45 * o; kt[v] = 8 * o; } else { kn[v] = (b === 'yanak' ? 60 : 400) * o; kt[v] = (['alin', 'kasarasi', 'kafaderisi', 'sakak'].includes(b) ? 1.5 : b === 'elmacik' ? 9 : 7) * o; for (const [x, y, z] of BAG) if (Math.hypot(Math.abs(pr[0]) - x, pr[1] - y, pr[2] - z) < 7) kt[v] = 200 * o; }
    { const r = Math.hypot(Math.abs(pr[0]) - 27, pr[1] + 55, pr[2] - 88); const q = 0.3 + 0.7 * (b === 'dudak' ? 0 : yum(5, 11, r)); kn[v] *= q; kt[v] *= q; } // dudak ve ağız köşesi kemiğe gevşek bağlı (dişe temasla durur): oradaki ince dörtyüzlüler (0,03 mm³) yayla ters dönüyordu
  }
  for (let i = 0; i < ns; i++) if (sinirda[i]) for (let k = 0; k <= katman[i]; k++) { kn[ilk[i] + k] = 4000; kt[ilk[i] + k] = 4000; } // oynamayan bölgenin sınırı
  // Deri zarı: küçük gerinimde 30 kPa (gerçek 15, levhadaki 60 mimiği ve ağız köşesini tutuyor), λ > 1,25'te sertleşir (basvuru.ts).
  const ke: number[] = [], kl: number[] = [], kk: number[] = [], pay = new Map<number, number>(); for (let t = 0; t < ucgen.length; t += 3) for (let j = 0; j < 3; j++) { const a = ucgen[t + j], b = ucgen[t + (j + 1) % 3]; if (etkin[a] && etkin[b]) { const k = Math.min(a, b) * 65536 + Math.max(a, b); pay.set(k, (pay.get(k) ?? 0) + 0.5); } }
  for (const [k, w] of pay) { const a = Math.floor(k / 65536), b = k % 65536; ke.push(ilk[a], ilk[b]); kl.push(Math.hypot(...cik(P(S, a), P(S, b)))); kk.push(0.6 * 0.5 * w * (BOL[B(a)][1] + BOL[B(b)][1]) / 2); }
  // Boya, renge göre yeniden sırala.
  const hassasMi = (i: number): boolean => { const b = B(kok[i]); return HASSAS.has(b) || (b === 'cene' && RS[3 * kok[i] + 1] > -70); }, { sira, renk } = boya(n, komsuKur(n, tet, esU), Array.from({ length: n }, (_, i) => morton(...P(X, i)) + (hassasMi(i) ? 0 : 2 ** 25))), hassas = renk.slice(1).map((r, c) => { let k = renk[c]; while (k < r && hassasMi(sira[k])) k++; return k - renk[c]; }), yeni = new Uint32Array(n); sira.forEach((v, i) => { yeni[v] = i; }); const dz = (A: Float64Array, d: number): Float64Array => { const Y = new Float64Array(A.length); for (let i = 0; i < n; i++) for (let a = 0; a < d; a++) Y[d * i + a] = A[d * sira[i] + a]; return Y; };
  const adim = new Float64Array(n).fill(1); for (let e = 0; e < 4 * m; e += 4) for (let i = 0; i < 4; i++) for (let j = 0; j < i; j++) { const a = tet[e + i], b = tet[e + j], x = X[3 * a] - X[3 * b], y = X[3 * a + 1] - X[3 * b + 1], z = X[3 * a + 2] - X[3 * b + 2], l = 0.3 * Math.sqrt(x * x + y * y + z * z); if (l < adim[a]) adim[a] = l; if (l < adim[b]) adim[b] = l; }
  const deri = new Int32Array(ns).fill(-1), deriNo = new Int32Array(n).fill(-1); for (let i = 0; i < ns; i++) if (etkin[i]) { deri[i] = yeni[ilk[i]]; deriNo[deri[i]] = i; }
  Object.assign(olcu, { dugum: n, deriDugum: etkin.reduce((s, q) => s + q, 0), dortyuzlu: m, dikis: esK.length, bagsiz, kucuk, renk: renk.length - 1, renkBoy: renk.slice(1).map((r, i) => r - renk[i]).join(' '), kutleGram: +(1000 * kutle.reduce((s, q) => s + q, 0)).toFixed(0) });
  const XR = Float64Array.from({ length: 3 * n }, (_, q) => { const v = sira[(q / 3) | 0], a = q % 3; return RS[3 * kok[v] + a] + 1000 * (X[3 * v + a] - S0[3 * kok[v] + a]); });
  return { n, XR, X: dz(X, 3), kutle: dz(kutle, 1), m, tet: tet.map((v) => yeni[v]), G, V: V_, mal, kasNo: new Int16Array(3 * m).fill(-1), kasA: new Float64Array(9 * m), kasK: new Float64Array(3 * m), kenar: Uint32Array.from(ke, (v) => yeni[v]), L0: Float64Array.from(kl), K: Float64Array.from(kk), kn: dz(kn, 1), kt: dz(kt, 1), yon: dz(yon, 3), cene: dz(cene, 1),
    es: Uint32Array.from(esU, (v) => yeni[v]), esB: Float64Array.from(esB), esK: Float64Array.from(esK), renk, hassas, adim: dz(adim, 1), asiri: Float64Array.from(sira, (v) => (kulakta[kok[v]] && RS[3 * kok[v] + 1] > -15 ? KULAK_ASIRI : 1)), deri, deriNo, kok: Int32Array.from(sira, (v) => kok[v]), kat: Uint8Array.from(sira, (v) => kat[v]), bolge: bol, alan, normal: N, olcu };
}
/** Bağ dokusu kökleri (adamın solu; sağı ayna), mm: elmacık (zygomatik) ve alt çene (mandibular) bağları; yerleri şablonun nokta tablosundan (t). */
/** Bundan küçük dörtyüzlü (ağız ve göz köşesinde ~0,3 mm) sert sayılır, m³. */
const KUCUK = 0.3e-9;
const BAG = [[52, -8, 66], [60, -8, 54], [36, -84, 62], [31, -72, 72]];
/** p'nin üçgendeki en yakın noktası: ağırlıklar (Ericson, Real-Time Collision Detection §5.1.5). */
function enYakin(p: number[], a: number[], b: number[], c: number[]): [number, number, number] {
  const ab = cik(b, a), ac = cik(c, a), ap = cik(p, a), d1 = ic(ab, ap), d2 = ic(ac, ap); if (d1 <= 0 && d2 <= 0) return [1, 0, 0]; const bp = cik(p, b), d3 = ic(ab, bp), d4 = ic(ac, bp); if (d3 >= 0 && d4 <= d3) return [0, 1, 0]; const vc = d1 * d4 - d3 * d2; if (vc <= 0 && d1 >= 0 && d3 <= 0) { const v = d1 / (d1 - d3); return [1 - v, v, 0]; }
  const cp = cik(p, c), d5 = ic(ab, cp), d6 = ic(ac, cp); if (d6 >= 0 && d5 <= d6) return [0, 0, 1]; const vb = d5 * d2 - d1 * d6; if (vb <= 0 && d2 >= 0 && d6 <= 0) { const w = d2 / (d2 - d6); return [1 - w, 0, w]; } const va = d3 * d6 - d5 * d4; if (va <= 0 && d4 - d3 >= 0 && d5 - d6 >= 0) { const w = (d4 - d3) / (d4 - d3 + d5 - d6); return [0, 1 - w, w]; } const q = 1 / (va + vb + vc); return [1 - (vb + vc) * q, vb * q, vc * q];
}
