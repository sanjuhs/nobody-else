/**
 * YÜZEY KILAVUZU: yakında gezerken kameranın izlediği, burnu ve kulağı yumuşatılmış baş. Gerçek derinin eğimi burnun yanında, dudakta, kulakta sıçrar; kamera ona uysa başını sallardı.
 * Baş ekseninin çevresinde açı × yükseklik ızgarası: derinin yarıçapı ~14° ve 2,2 cm ile bulanıklaşır, normali ondan. Dinlenme duruşunda, 58'in uzayında; başka yaşta `ic58` noktayı oraya çevirir.
 */
import { BOLGELER, type V3 } from '../sozlesme/kafa.ts';
import { devrik, kis, type M3, RAD, uygula, uz } from './hesap_kucuk.ts';

const EKSEN = -0.02, /** açı: ilk, adım (derece), sayı */ A = [-126, 7, 37] as const, /** yükseklik (m) */ Y = [-0.25, 0.01, 41] as const, BULANIK = [2, 2.2] as const, /** omuza tırmanmasın: boyunda en geniş */ OMUZ = 0.11, ATLA = ['kapakici', 'agizici', 'burunici', 'kulak'];
export interface KilavuzYer { /** eksenin çevresinde açı (derece, adamın soluna +) */ aci: number; y: number; /** eksenden uzaklık ve kılavuzun oradaki yarıçapı, m */ r: number; R: number; /** dışarı bakan normal, dünya */ n: V3; /** ona dik bakan kameranın açıları, derece */ yan: number; dik: number }
export class Kilavuz {
  private readonly R = new Float32Array(A[2] * Y[2]); private readonly N: V3[] = []; private readonly G: M3; private readonly M: M3; private readonly ic58: (p: V3) => V3;
  /** `M`: başın açılıştaki duruşu. `ic58`: dinlenme dünyasındaki nokta → 58'inki. */
  constructor(konum: ArrayLike<number>, bolge: ArrayLike<number>, M: M3, ic58: (p: V3) => V3 = (p) => p) {
    this.M = M; this.ic58 = ic58; this.G = devrik(M); const top = new Float64Array(A[2] * Y[2]), say = new Float64Array(A[2] * Y[2]), atla = new Set(ATLA.map((b) => (BOLGELER as readonly string[]).indexOf(b)));
    for (let i = 0; i < bolge.length; i += 5) /* beşte biri yeter: göze ~20 köşe düşer */ { if (atla.has(bolge[i])) continue; const x = konum[3 * i], y = konum[3 * i + 1], z = konum[3 * i + 2] - EKSEN, r = Math.sqrt(x * x + z * z), a = Math.round((Math.atan2(x, z) / RAD - A[0]) / A[1]), b = Math.round((y - Y[0]) / Y[1]); if (a < 0 || a >= A[2] || b < 0 || b >= Y[2]) continue; const k = b * A[2] + a; top[k] += y < -0.1 ? Math.min(r, OMUZ) : r; say[k]++; }
    for (let k = 0; k < top.length; k++) if (say[k]) { top[k] /= say[k]; say[k] = 1; } // her göz eşit: sık örgülü ağız ve burun ağır basmasın
    const bulan = (v: Float64Array): Float64Array => { let o = v; for (const [ek, s] of [[1, BULANIK[0]], [A[2], BULANIK[1]]] as const) { const q = new Float64Array(o.length), n = Math.ceil(3 * s), g = Float64Array.from({ length: 2 * n + 1 }, (_, j) => Math.exp((-(j - n) * (j - n)) / (2 * s * s))); for (let b = 0; b < Y[2]; b++) for (let a = 0; a < A[2]; a++) for (let j = -n; j <= n; j++) { const c = ek === 1 ? a + j : b + j; if (c < 0 || c >= (ek === 1 ? A[2] : Y[2])) continue; q[b * A[2] + a] += g[j + n] * o[b * A[2] + a + j * ek]; } o = q; } return o; }, t = bulan(top), w = bulan(say);
    for (let k = 0; k < t.length; k++) this.R[k] = t[k] / Math.max(w[k], 1e-9);
    for (let b = 0; b < Y[2]; b++) for (let a = 0; a < A[2]; a++) { const at = (p: number, q: number): number => this.R[kis(q, 0, Y[2] - 1) * A[2] + kis(p, 0, A[2] - 1)], r = at(a, b), da = (at(a + 1, b) - at(a - 1, b)) / ((kis(a + 1, 0, A[2] - 1) - kis(a - 1, 0, A[2] - 1)) * A[1] * RAD * r), dy = (at(a, b + 1) - at(a, b - 1)) / ((kis(b + 1, 0, Y[2] - 1) - kis(b - 1, 0, Y[2] - 1)) * Y[1]), h = (A[0] + a * A[1]) * RAD, s = Math.sin(h), c = Math.cos(h), n: V3 = [s - da * c, -dy, c + da * s], L = uz(n); this.N.push([n[0] / L, n[1] / L, n[2] / L]); }
  }
  /** Yüzün baktığı yan (derece): başın önü. */ get on(): number { return Math.atan2(this.M[0][2], this.M[2][2]) / RAD; }
  at(p: V3): KilavuzYer {
    const q = uygula(this.G, this.ic58(p)), z = q[2] - EKSEN, aci = Math.atan2(q[0], z) / RAD, r = Math.hypot(q[0], z), a = kis((aci - A[0]) / A[1], 0, A[2] - 1.001), b = kis((q[1] - Y[0]) / Y[1], 0, Y[2] - 1.001), i = Math.floor(a), j = Math.floor(b), u = a - i, v = b - j; let R = 0; const n: V3 = [0, 0, 0];
    for (const [k, g] of [[0, (1 - u) * (1 - v)], [1, u * (1 - v)], [A[2], (1 - u) * v], [A[2] + 1, u * v]]) { const m = j * A[2] + i + k; R += g * this.R[m]; for (let e = 0; e < 3; e++) n[e] += g * this.N[m][e]; }
    const N = uygula(this.M, n), L = uz(N); return { aci, y: q[1], r, R, n: [N[0] / L, N[1] / L, N[2] / L], yan: Math.atan2(N[0], N[2]) / RAD, dik: Math.atan2(N[1], Math.hypot(N[0], N[2])) / RAD };
  }
  /** Eksen çevresinde (açı, yükseklik, yarıçap) → baş uzayından dünyaya yön: iki yer arasındaki yol. */
  yol(a: readonly [number, number, number], b: readonly [number, number, number]): V3 { const p = ([h, y, r]: readonly [number, number, number]): V3 => [r * Math.sin(h * RAD), y, r * Math.cos(h * RAD)], s = p(a), t = p(b); return uygula(this.M, [t[0] - s[0], t[1] - s[1], t[2] - s[2]]); }
}
