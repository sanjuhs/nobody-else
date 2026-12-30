/**
 * Kaslar: her biri çok parçalı çizgi; ağa Gauss ağırlıkla yayılır. Yollar adamın soluna göre (mm, nokta tablosuna yaslı), sağ yan ayna.
 * Bütün konumlar ŞABLON uzayında (`sablon.ts`): biçim değişince kendiliğinden yeni yüze taşınır.
 * Yol noktası [x, y, z, derinlik]: en yakın deri düğümüne oturtulur, oradan içeri `derinlik` mm iner. 
 */
import { BOLGELER, type Kafa } from '../sozlesme/kafa.ts';
import { yum, type YuzAg } from './ag.ts';
import { SCANNED, herMove } from '../person/movement.ts';

export interface KasTanim { ad: string; eb: string; yol: number[][]; /** kapalı halka: her yan kendi yarısı */ halka?: boolean; /** mm */ sigma: number; /** Pa, lif sertliği (kasılı kas lif boyunca 110 kPa) */ k: number; /** ilk c (en büyük kısalma) */ c: number; /** izlenen nokta ve hedef yol, mm (sol yan; dışa +x) */ iz: string; hedef: [number, number, number]; /** Yapışma çekişi (sol yan; sağ ayna): [x, y, z, yarıçap, dx, dy, dz mm, yay N/m, yalnız dudak +1 üst / −1 alt]. Lif gerilmesi tek başına köşeyi 8 mm götürüyor; gerçek yol (12–16) derinin tutunduğu yere konan bu yaylarla bulunur, aradaki et fiziğindir. */ cek?: number[][] }
const TEMEL: KasTanim[] = [
  { ad: 'alin_ic', eb: '1', yol: [[15, 96, 80, 3], [14, 72, 92, 3], [13, 50, 98, 3], [12, 36, 99, 2.5]], sigma: 8.1, k: 81e3, c: 0.57, iz: 'kas_ic', hedef: [0.5, 8, 0] },
  { ad: 'alin_dis', eb: '2', yol: [[42, 92, 66, 3], [45, 66, 82, 3], [46, 50, 86, 3], [47, 40, 85, 2.5]], sigma: 8.8, k: 81e3, c: 0.47, iz: 'kas_tepe', hedef: [0, 9, 0] },
  { ad: 'kas_catan', eb: '4', yol: [[5, 30, 96, 5], [14, 35, 98, 4], [28, 41, 96, 2.5]], sigma: 5.4, k: 183e3, c: 0.6, iz: 'kas_ic', hedef: [-4, -3, 0] },
  { ad: 'inen', eb: '4', yol: [[4, 20, 98, 3], [6, 33, 98, 3], [9, 46, 98, 2.5]], sigma: 4.7, k: 90e3, c: 0.6, iz: 'kas_ic', hedef: [0, -5, 0] },
  { ad: 'goz_dis', eb: '6', halka: true, yol: [[8, 18, 90, 3], [12, 34, 95, 3], [30, 42, 95, 3], [50, 36, 80, 3], [59, 18, 67, 3], [52, -2, 74, 3], [34, -9, 86, 3], [16, -2, 90, 3], [8, 18, 90, 3]], sigma: 6.1, k: 72e3, c: 0.33, iz: 'elmacik', hedef: [-2, 5, 2] },
  { ad: 'goz_kapak', eb: '7', halka: true, yol: [[15, 15, 82, 1], [20, 27, 88, 1], [33, 30, 90, 1], [47, 24, 80, 1], [49, 15, 74, 1], [43, 7, 82, 1], [32, 4, 87, 1], [20, 7, 85, 1], [15, 15, 82, 1]], sigma: 4.1, k: 72e3, c: 0.6, iz: 'torba', hedef: [0, 2, 0] },
  { ad: 'kanat_kaldiran', eb: '9', yol: [[13, 12, 91, 3], [16, -4, 94, 3], [19, -17, 99, 2.5], [17, -36, 100, 4]], sigma: 5.0, k: 183e3, c: 0.6, iz: 'al', hedef: [0, 5, 0] },
  { ad: 'dudak_kaldiran', eb: '10', yol: [[31, -1, 86, 5], [24, -24, 92, 5], [17, -38, 98, 5], [13, -46, 102, 4]], sigma: 5.4, k: 108e3, c: 0.5, iz: 'ust_dudak_orta', hedef: [1, 6, 1] },
  { ad: 'elmacik_buyuk', eb: '12', yol: [[60, -7, 58, 6], [50, -22, 73, 8], [40, -39, 82, 7], [31, -52, 87, 6]], sigma: 6.3, k: 108e3, c: 0.56, iz: 'ch', hedef: [10, 11, -6] },
  { ad: 'gamze', eb: '14', yol: [[56, -48, 55, 12], [45, -51, 77, 9], [35, -53, 84, 7]], sigma: 5.4, k: 90e3, c: 0.6, iz: 'ch', hedef: [5, 0.5, -4] },
  { ad: 'kose_indiren', eb: '15', yol: [[33, -88, 68, 6], [34, -70, 80, 5], [31, -56, 86, 4]], sigma: 6.2, k: 120e3, c: 0.56, iz: 'ch', hedef: [1, -8, -1] },
  { ad: 'altdudak_indiren', eb: '16', yol: [[23, -88, 82, 6], [15, -74, 92, 6], [10, -62, 100, 4]], sigma: 5.4, k: 90e3, c: 0.3, iz: 'alt_dudak_orta', hedef: [1.5, -7, 0] },
  { ad: 'cene_ucu', eb: '17', yol: [[5, -71, 94, 10], [8, -79, 97, 6], [9, -87, 95, 2]], sigma: 6.1, k: 153e3, c: 0.6, iz: 'cene_yumru', hedef: [0, 6, 0] },
  { ad: 'agiz_dis', eb: '18', halka: true, yol: [[0, -41, 104, 5], [14, -42, 101, 5], [27, -47, 90, 5], [32, -56, 86, 5], [26, -66, 88, 5], [13, -70, 95, 5], [0, -71, 95, 5]], sigma: 6.1, k: 108e3, c: 0.48, iz: 'ch', hedef: [-10.5, 0, 6] },
  { ad: 'agiz_ic', eb: '23', halka: true, yol: [[0, -47, 104, 3.5], [13, -48, 101, 3.5], [27, -54.5, 88, 3.5], [14, -61, 99, 3.5], [0, -62, 101, 3.5]], sigma: 3.8, k: 108e3, c: 0.46, iz: 'ch', hedef: [-3.5, 0, 0] },
  { ad: 'gulme', eb: '20', yol: [[62, -52, 36, 5], [50, -56, 69, 6], [36, -55, 83, 5]], sigma: 6.1, k: 90e3, c: 0.6, iz: 'ch', hedef: [11, -2, -6] },
  { ad: 'kanat_acan', eb: '38', yol: [[33, -24, 88, 4], [26, -22, 93, 2], [19, -21, 101, 1.5]], sigma: 5.0, k: 183e3, c: 0.6, iz: 'al', hedef: [1.5, 0, 0] },
];
/** Lifi ağa yazılmayan (yalnız çekiş) kaslar: `huy` ilk 17'nin sırasına bağlı, yenisi SONA eklenir. */
const EK: KasTanim[] = ([['dudak_huni', '22', 'ust_dudak_orta', [0, 1, 6]], ['dudak_bastir', '24', 'ust_dudak_orta', [0, -1, -3]], ['dudak_ice', '28', 'alt_dudak_orta', [0, 2, -9]], ['boyun', '21', 'gerdan', [3, -7, 4]], ['girtlak', '80', 'tiroid', [0, 14, 0]], ['yanak_sisir', '34', 'yanak_alt', [9, 0, 6]], /* HER: lips brought together over an open jaw */ ['dudak_kapa', '8', 'ust_dudak_orta', [0, -3, 0]], /* HER: round lips over an open jaw, OH */ ['dudak_yuvar', '18', 'ust_dudak_orta', [0, -3, 1]]] as const).map(([ad, eb, iz, hedef]) => ({ ad, eb, yol: [], sigma: 1, k: 0, c: 0, iz, hedef: [...hedef] }));
export const KASLAR: KasTanim[] = [...TEMEL, ...EK];
const CEK: Record<string, number[][]> = {
  alin_ic: [[13, 35, 99, 13, 2, 10.5, 0, 22], [14, 56, 97, 15, 0.6, 6, 0, 10], [0, 36, 99, 9, 0, 6.4, 0, 10]],
  alin_dis: [[42, 41, 89, 13, 0.3, 12.9, 0, 22], [57, 33, 74, 10, -0.4, 7, 0, 14], [42, 60, 85, 15, 0.3, 6.4, 0, 10]],
  kas_catan: [[13, 34, 99, 11, -5.9, -3, 2.5, 24], [29, 40, 97, 12, -5.2, -5.7, 2, 18], [46, 41, 87, 11, -1.7, -1.4, 0.5, 8]],
  inen: [[11, 34, 99, 12, -0.9, -7.8, 2, 30], [30, 39, 97, 13, 0.8, -7.1, 1.5, 24], [0, 30, 98, 9, 0, -6.9, 2.5, 16], [49, 38, 85, 12, 1.5, -7, 1, 14], [18, 54, 97, 13, -2.7, -5.3, 0, 8]],
  goz_dis: [[45, -7, 83, 16, 5.2, 7.7, 2.5, 14], [32, -5, 86, 10, 0.8, 7.8, 1.5, 12], [55, 17, 72, 9, 1.2, -1.6, 1, 14], [56, 33, 74, 9, -0.5, -2.9, 0, 12]],
  goz_kapak: [[31, 4, 88, 8, 0, 3, 0.5, 14], [54, 16, 72, 7, -1, 0, 0.5, 12]],
  kanat_kaldiran: [[19, -22, 100, 8, 3, 3.1, -1, 24], [14, 0, 94, 10, -2, 6.6, 3, 18], [22, -25, 94, 9, 1.6, 7.7, 3, 16], [10, -44, 104, 9, 2, 3, 0, 10, 1]],
  dudak_kaldiran: [[27, -34, 92, 11, 1.4, 4.6, 3, 16]],
  elmacik_buyuk: [[27, -55, 88, 11, 9.4, 10.3, -6, 30], [38, -42, 85, 11, 9.8, 9.2, 0.5, 14], [43, -23, 88, 15, 6.4, 3, 4, 12], [27, -35, 92, 6.5, 6.2, 2.4, -2.5, 10], [23, -13, 95, 8, 3.8, 2.2, 1.5, 10], [16, -4, 93, 7, 1.7, 2.9, 1, 8], [42, -5, 83.5, 12, 0.8, 3.6, 1.5, 12], [51, 4, 77, 8, 0, 2, 1.5, 8], [60, -6, 66, 13, 1.4, 3.5, 1, 8], [52, -48, 72, 14, 6.4, 7.5, 1, 8], [50, -66, 70, 15, 2, 6, 1, 8]],
  gamze: [[27, -55, 88, 10, 5, 0.5, -4, 30], [34, -54, 85, 8, 3, 0, -4, 20]],
  kose_indiren: [[27, -55, 88, 10, 1, -8, -1, 30], [32, -66, 82, 11, 0.5, -7, 0, 14]],
  altdudak_indiren: [[5, -61, 102, 9, -0, -9.5, 0.5, 20, -1], [15, -61, 99, 8, -3, -5.6, 0, 20, -1]],
  cene_ucu: [[9, -86, 96, 13, 0, 6, 2, 16], [7, -62, 101, 9, 0, 4, 2.5, 14, -1]],
  agiz_dis: [[27, -55, 88, 10, -10.5, 0, 7, 12]],
  agiz_ic: [[27, -55, 88, 9, -3.5, 0, 0, 20], [10, -48, 104, 7, -0.5, -1.2, -2, 16, 1], [9, -61, 101, 7, -0.5, 1.2, -2, 16, -1]],
  gulme: [[27, -55, 88, 11, 11, -2, -6, 30], [38, -66, 78, 13, 6, -5, -2, 12]],
  kanat_acan: [[20, -22, 101, 6.5, 2.6, 0.5, 0, 24]],
  dudak_huni: [[27, -55, 88, 10, -6, 0, 4, 8]],
  dudak_bastir: [[27, -55, 88, 9, 1, 0, -1.5, 16], [10, -48, 104, 8, 0, -1.5, -3.5, 20, 1], [9, -61, 101, 8, 0, 1.5, -3.5, 20, -1]],
  dudak_ice: [[6, -60, 102, 8, 0, 3, -10, 26, -1], [16, -60, 98, 7, -1, 2.5, -8, 20, -1], [8, -80, 95, 12, 0, 3, -1, 8]],
  boyun: [[39, -92, 59, 17, 5, -9, 4, 14], [45, -112, 30, 20, 7, -8, 8, 14], [33, -66, 81, 11, 4, -5, -1, 10]],
  yanak_sisir: [[46, -50, 76, 23, 10, 0, 7, 10], [58, -40, 56, 18, 8, 0, 2, 8], [34, -62, 82, 13, 4, -1, 6, 10], [30, -42, 90, 12, 3, 1, 6, 10], [8, -42, 103, 9, 0, 0, 4, 10, 1], [8, -67, 97, 9, 0, 0, 4, 10, -1]], // ağız torbasının ağı yalnız dudak hizasında: iç basınç yanağı kaldırmaya yetmez
  girtlak: [[0, -131, 52, 16, 0, 24, 1, 30], [0, -147, 44, 9, 0, 16, 0, 12]],
};
/** Dudağı bütünüyle süren çekişler (|x|, y, z mm; ust: üst dudağa pay 0–1) → [dx, dy, dz mm, k]: parça parça çekilince büzülen dudak yumru yumru oluyordu. */
const agizYeri = (x: number, y: number, z: number): number => { const q = 1 - (x / 33) ** 2 - ((y + 55) / 15) ** 2; return q <= 0 || z < 74 ? 0 : q * q * (3 - 2 * q); };
const YAYIK: Record<string, (x: number, y: number, z: number, ust: number) => [number, number, number, number]> = {
  /** Diş gösteren gülüş: üst dudağın kırmızısı bir bütün kalkar (bıyık altı az), alt dudak alt dişin üstüne gerilir. */
  dudak_kaldiran: (x, y, z, ust) => { const q = Math.max(0, 1 - (x / 31) ** 2 - ((y + 54.5) / 10) ** 2), e = Math.max(0, 1 - (x / 28) ** 2), ic = 0.65 + 0.35 * yum(-48.5, -53, y); /* kırmızının alt kenarı çizgisinden çok kalkar: dudak dişe gerilir, incelir */ return [0.03 * x, ust * 15 * e * ic + (1 - ust) * 4 * e, 0.8 - 2.2 * ust * yum(-49, -53, y), z < 74 ? 0 : 26 * q * q * (3 - 2 * q)]; },
  /** Gülüşte dudak çizgisi tek eğri: ortası durur, köşeye doğru gittikçe çok kalkar (iki ayrı noktadan çekilince dalgalanıyor, köşede cep açılıyordu). */
  elmacik_buyuk: (x, y, z, ust) => { const q = Math.max(0, 1 - (x / 33) ** 2 - ((y + 54.5) / 10) ** 2), u = Math.min(1.05, x / 27); return [9.4 * u ** 1.3, 13.5 * u ** 1.9 + (1 - ust) * 3 * yum(0.2, 0.75, u), -3.5 * u, z < 74 ? 0 : 22 * q * q * (3 - 2 * q)]; },
  /** Büzme: köşe içeri, dudak öne; alt dudak dışa döner (iç kenarı kapanır, dış kenarı iner). */
  agiz_dis: (x, y, z, ust) => { const w = agizYeri(x, y, z), a = Math.max(0, 1 - (x / 27) ** 2), alt = Math.max(-11, Math.min(3, 3 + 1.9 * (y + 54.5))); return [-0.42 * x, (ust * (4 * yum(-51, -47, y) - 1.5 * Math.max(0, Math.min(1, (-51 - y) / 3.5))) + (1 - ust) * alt) * a - 0.12 * (y + 55) * (1 - a), 13 - 5 * (x / 27) ** 2, 22 * w]; },
  dudak_huni: (x, y, z, ust) => { const w = agizYeri(x, y, z), a = Math.max(0, 1 - (x / 27) ** 2); return [-0.23 * x, (ust * 2.8 - (1 - ust) * 3.2) * a, 6.5 - 2 * (x / 27) ** 2, 20 * w]; },
};
for (const K of KASLAR) { K.cek = CEK[K.ad]; if (SCANNED.includes(K.ad)) { if (K.k) K.k = 1; K.c = 0; } /* HER: the scanned movement does all of it, the fibres stay slack */ if (K.k) K.c *= K.ad === 'goz_kapak' ? 0.5 : 0.75; } // yolun çoğu artık çekişte; lif yalnız eti toplar (tam c'de dörtyüzlü eziliyordu)
/** Kas no = 2 × tanım + yan (0 sol, 1 sağ). */
export const kasNo = (ad: string, yan: 0 | 1): number => { const i = KASLAR.findIndex((k) => k.ad === ad); if (i < 0) throw new Error(`kas yok: ${ad}`); return 2 * i + yan; };

/** Kas paylarını ağa yazar; köken çevresindeki kemik bağını sıkılaştırır. */
export function kasKur(ag: YuzAg, kafa: Kafa): void {
  const { m, tet, X, XR, normal, deri } = ag, fk = kafa.fizik.kose, ns = fk.length, mm = 1000; ag.kasNo.fill(-1); const enW = new Float64Array(3 * m);
  const otur = ([x, y, z, d]: number[], yan: number): [number, number, number] => { let en = 1e9, s = 0; const px = yan ? -x : x; for (let i = 0; i < ns; i++) if (deri[i] >= 0 && ag.bolge[i] < 17) { const v = 3 * deri[i], q = (XR[v] - px) ** 2 + (XR[v + 1] - y) ** 2 + (XR[v + 2] - z) ** 2; if (q < en) { en = q; s = i; } } return [0, 1, 2].map((a) => kafa.konum[3 * fk[s] + a] * mm - d * normal[3 * s + a]) as [number, number, number]; };
  const kose = [0, 1].map((y) => otur([27, -54.8, 88, 3], y)); // ağız yarığının ucu: yük orada toplanırsa dörtyüzlü ezilir
  const M = new Float64Array(3 * m); for (let t = 0; t < m; t++) for (let a = 0; a < 3; a++) M[3 * t + a] = 250 * X[3 * tet[4 * t] + a] + 250 * X[3 * tet[4 * t + 1] + a] + 250 * X[3 * tet[4 * t + 2] + a] + 250 * X[3 * tet[4 * t + 3] + a]; // ağırlık merkezi, mm
  KASLAR.forEach((K, ki) => { if (K.yol.length) for (const yan of [0, 1] as const) {
    const Y = K.yol.map((p) => otur(p, yan)); if (K.halka && K.yol[0][0] === 0) for (const u of [0, Y.length - 1]) { Y[u][0] = 0; if (u) Y.push([yan ? 8 : -8, Y[u][1], Y[u][2]]); else Y.unshift([yan ? 8 : -8, Y[0][1], Y[0][2]]); } const no = 2 * ki + yan, s2 = 2 * K.sigma ** 2;
    const kutu = [0, 1, 2].map((a) => [Math.min(...Y.map((p) => p[a])) - 2.2 * K.sigma, Math.max(...Y.map((p) => p[a])) + 2.2 * K.sigma]); // 2,15 σ'dan ötede ağırlık sıfır
    for (let t = 0; t < m; t++) {
      if (M[3 * t] < kutu[0][0] || M[3 * t] > kutu[0][1] || M[3 * t + 1] < kutu[1][0] || M[3 * t + 1] > kutu[1][1] || M[3 * t + 2] < kutu[2][0] || M[3 * t + 2] > kutu[2][1]) continue; const c = [M[3 * t], M[3 * t + 1], M[3 * t + 2]], orta = K.halka && K.yol[0][0] === 0 ? yum(-4, 4, yan ? -c[0] : c[0]) : 1; if (orta <= 0) continue;
      let en = 1e9; const yon = [0, 0, 0]; for (let i = 0; i + 1 < Y.length; i++) { const p = Y[i], r = Y[i + 1], d0 = r[0] - p[0], d1 = r[1] - p[1], d2 = r[2] - p[2], l2 = d0 * d0 + d1 * d1 + d2 * d2, x = c[0] - p[0], y = c[1] - p[1], z = c[2] - p[2], q = Math.max(0, Math.min(1, (d0 * x + d1 * y + d2 * z) / l2)), e = (x - q * d0) ** 2 + (y - q * d1) ** 2 + (z - q * d2) ** 2, w = Math.exp(-e / s2) / Math.sqrt(l2); if (e < en) en = e; yon[0] += w * d0; yon[1] += w * d1; yon[2] += w * d2; } // yön komşu parçalar arasında yumuşak döner
      const l = Math.hypot(...yon) || 1, w = orta * yum(1.5, 7, Math.hypot(...kose[yan].map((q, a) => q - c[a]))) * Math.max(0, (Math.exp(-en / s2) - 0.1) / 0.9); if (w <= 0) continue; let y = -1; for (let j = 0; j < 3; j++) if (ag.kasNo[3 * t + j] < 0) { y = j; break; } if (y < 0) { y = 0; for (let j = 1; j < 3; j++) if (enW[3 * t + j] < enW[3 * t + y]) y = j; if (enW[3 * t + y] >= w) continue; } ag.kasNo[3 * t + y] = no; enW[3 * t + y] = w; ag.kasK[3 * t + y] = w * K.k; ag.kasA.set(yon.map((q) => q / l), 9 * t + 3 * y);
    }
    if (!K.halka) { const o = Y[0]; for (let i = 0; i < ag.n; i++) if (ag.kn[i] > 0 && Math.hypot(X[3 * i] * mm - o[0], X[3 * i + 1] * mm - o[1], X[3 * i + 2] * mm - o[2]) < 8) ag.kt[i] = Math.max(ag.kt[i], 260); }
  } });
}
/** Yapışma çekişleri: düğüm başına [dx, dy, dz (m), k (N/m)], iki yan birlikte. */
/** `o`, `i0`, `i1`: yalnız o düğümler, verilen diziye (canlı yüz dururken parça parça). */
export function cekKur(ag: YuzAg, K: KasTanim, o = new Float32Array(4 * ag.n), i0 = 0, i1 = ag.n, kafa?: Kafa): Float32Array {
  const her = kafa?.ifade ? SCANNED.indexOf(K.ad) : -1; if (kafa?.ifade && her >= 0) { const N = kafa.ifade.length / SCANNED.length; for (let i = i0; i < i1; i++) { const b = ag.bolge[ag.kok[i]]; if (ag.deriNo[i] >= 0 && b !== KULAK) herMove(kafa.ifade, her * N + 3 * ag.kok[i], KAPAK.includes(b) ? 0.4 : 1, o, 4 * i); } return o; }
  const { XR: X, cene } = ag, T = new Float64Array(3); for (let i = i0; i < i1; i++) { let k = 0; T.fill(0); const x = X[3 * i], y = X[3 * i + 1], z = X[3 * i + 2], b = ag.bolge[ag.kok[i]]; if (b === KULAK) continue;
    for (const [cx, cy, cz, r, dx, dy, dz, kk, ud = 0] of K.cek ?? []) { const pay = ud ? yum(0.5, 0.95, ud < 0 ? cene[i] : 1 - cene[i]) : 1; if (pay <= 0) continue; /* köşede iki dudak ortak: çekiş oraya sönerek varır */ for (const s of [1, -1]) { const q = 1 - ((x - s * cx) ** 2 + (y - cy) ** 2 + (z - cz) ** 2) / (r * r); if (q <= 0) continue; const w = kk * pay * q * q; k += w; T[0] += w * s * dx; T[1] += w * dy; T[2] += w * dz; } }
    const yy = YAYIK[K.ad]; if (yy) { const [dx, dy, dz, w] = yy(Math.abs(x), y, z, 1 - yum(0.08, 0.92, cene[i])); if (w > 0) { k += w; T[0] += w * Math.sign(x) * dx; T[1] += w * dy; T[2] += w * dz; } }
    if (k > 0) o.set([T[0] / k / 1000, T[1] / k / 1000, T[2] / k / 1000, k], 4 * i); } return o;
}
const KULAK = BOLGELER.indexOf('kulak'), /** the lids have their own drive (`goz`) */ KAPAK = [BOLGELER.indexOf('kapak'), BOLGELER.indexOf('kapakici')];
/** Çene açılınca dudak kenarı yatık elips çizer (hedef: Gemini `agizAc`, 24.12): köşe içeri az, çenenin üçte biri kadar iner; üst dudak düz durur, alt dudak çeneyle gider; yanak çeneden geri kalır, içeri çöker. `ag` düğümleri için [d (m), k]; `R`: ceneMat. */
export function agizCek(ag: YuzAg, R: ArrayLike<number>, der: number): Float32Array {
  const { n, XR: X, cene } = ag, o = new Float32Array(4 * n), git = (x: number, y: number, z: number, w: number): number[] => [0, 1, 2].map((a) => { const p = [x, y, z]; return w * (R[4 * a] * x + R[4 * a + 1] * y + R[4 * a + 2] * z + 1000 * R[4 * a + 3] - p[a]); }), al = git(0, -58, 100, 1), ko = git(27, -55, 88, AGIZ.kose), t = der / 25, f = Math.min(1, t * 1.6);
  for (let i = 0; i < n; i++) { const x = X[3 * i], y = X[3 * i + 1], z = X[3 * i + 2], ax = Math.abs(x), q = 1 - ((y + 54.5) / 9) ** 2 - (Math.max(0, ax - 24) / 9) ** 2; if (z < 40 || ag.kn[i] > 1000) continue;
    if (q > 0 && z > 72) { const a = Math.min(1, ax / 27) * Math.PI / 2, yay = (27 * Math.sin(a) - ax) * 0.7 * f, alt = yum(0.08, 0.92, cene[i]), kx = -AGIZ.ice * t * Math.sin(a), C = Math.max(0, 1 - ((ax + yay) / (22.5 + 4.9 * Math.min(1, 2.2 * f))) ** 2) /* az açılınca köşeler kapalı kalır */ ** (0.8 - 0.38 * f) /* hedef agizAc: elipse yakın, köşesi az sivri */, us = f * (AGIZ.ust - AGIZ.orta * Math.exp(-((ax / 7) ** 2))) /* orta çıkıntı gerilince düzleşir */, or = [0, us + (al[1] + AGIZ.alt * f - us) * alt, -0.5 * t + (al[2] + 0.5 * t) * alt]; // orta ↔ köşe
      const d = [Math.sign(x) * (kx + yay), ko[1] + (or[1] - ko[1]) * C, ko[2] + (or[2] - ko[2]) * C - 1.5 * t]; o.set([d[0] / 1000, d[1] / 1000, d[2] / 1000, 16 * q * q], 4 * i); continue; }
    const yp = 1 - ((ax - 46) / 22) ** 2 - ((y + 68) / 30) ** 2, gp = 1 - (ax / 42) ** 2 - ((y + 119) / 15) ** 2, p = Math.max(yp, gp); if (p <= 0) continue; const g = git(ax, y, z, cene[i] * (yp > gp ? AGIZ.yanak : AGIZ.gerdan)), cukur = yp > gp ? AGIZ.cukur * t : 0; o.set([Math.sign(x) * (g[0] - cukur) / 1000, g[1] / 1000, (g[2] - cukur) / 1000, (yp > gp ? 18 : 7) * p * p], 4 * i); } return o;
}
/** Ağız açılışının ölçüleri: köşenin çene payı, köşe içeri / üst dudak yukarı / orta çıkıntı aşağı / alt dudak çeneden geri (mm), yanağın çene payı ve çöküşü (mm), gerdanın çene payı. */
const AGIZ = { kose: 0.15, ice: 4, ust: 1.3, orta: 0.7, alt: 3, yanak: 0.25, cukur: 2.5, gerdan: 0.7 };
