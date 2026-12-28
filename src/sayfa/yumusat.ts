/**
 * KÖPRÜ: `src/cizici/cizici.ts` içindeki `yumusat`ın (bölge değerlerini ağ üstünde yayar, ~0,5–0,8 sn) aynı sonucu veren hâli. Hesap işçide önceden yapılır; çizici çağırdığında girdisi beklenenle
 * bit bit aynıysa hazır sonuç konur, değilse (çizici formülünü değiştirmişse) burada hesaplanır. Derlemede yerine geçirilir: vite.config.ts `kopru`.
 */
import { SIZAR, TEN } from '../cizici/renk.ts';
import { BOLGELER, type Kafa } from '../sozlesme/kafa.ts';
import type { Kisi } from '../sozlesme/kisi.ts';
export interface TenSonuc { girdi: Float32Array<ArrayBuffer>; cikti: Float32Array<ArrayBuffer> }
let hazir: TenSonuc | null = null; export const tenVer = (t: TenSonuc): void => { hazir = t; };
type Ag = Pick<Kafa, 'konum' | 'ucgen' | 'asil' | 'bolge' | 'maske'>;
/** İşçide: çizicinin `kaynaklar`daki `ten` dizisi ve yayılmışı. Derinin ardından kumaş vekili (gövde değerleri, yayılmaz), en sonda göz küresi köşeleri (0). */
export function tenKur(K: Ag, kisi: Kisi, kumasKose: number, gozKose: number): TenSonuc {
  const nd = K.konum.length / 3, ten = new Float32Array(8 * (nd + kumasKose + gozKose)), or = kisi.melanin / 0.02, ok = kisi.kan / 0.023, M = K.maske, T = BOLGELER.map((b) => { const t = TEN[b] ?? TEN.yanak; return { v: [Math.log(t.ten[0] * or), Math.log(t.ten[1] * ok), t.ten[2] + kisi.oksijen - 0.75], yag: t.yag, ince: SIZAR.test(b) ? (b === 'burunkanadi' ? -0.75 : -1) : 0 }; });
  for (let i = 0; i < nd; i++) { const t = T[K.bolge[i]]; ten.set([...t.v, t.ince || 0.6 * Math.max(M.cenesakal[i], M.biyik[i], M.yanaksakal[i], M.boyunsakal[i] * 0.7, M.favori[i]), ...t.yag], 8 * i); }
  { const t = T[BOLGELER.indexOf('govde')]; for (let i = nd; i < nd + kumasKose; i++) ten.set([...t.v, 0, ...t.yag], 8 * i); }
  const cikti = ten.slice(); yay(cikti, 8, K.konum, K.ucgen, K.asil, nd, 0.003); return { girdi: ten, cikti };
}
export function yumusat(D: Float32Array, m: number, V: Float32Array, F: Uint32Array, asil: Uint32Array, n: number, sigma: number): void {
  const h = hazir; if (h && h.girdi.length === D.length && sigma === 0.003) { let k = 0; while (k < D.length && D[k] === h.girdi[k]) k++; if (k === D.length) { D.set(h.cikti); return; } console.debug('köprü: ten girdisi değişmiş, yerinde hesaplanıyor'); } yay(D, m, V, F, asil, n, sigma);
}
function yay(D: Float32Array, m: number, V: Float32Array, F: Uint32Array, asil: Uint32Array, n: number, sigma: number): void {
  const E = new Uint32Array(2 * F.length); let e = 0, l2 = 0; for (let i = 0; i < F.length; i += 3) for (let j = 0; j < 3; j++) { const a = asil[F[i + j]], b = asil[F[i + ((j + 1) % 3)]]; if (a < b) { E[e++] = a; E[e++] = b; l2 += (V[3 * a] - V[3 * b]) ** 2 + (V[3 * a + 1] - V[3 * b + 1]) ** 2 + (V[3 * a + 2] - V[3 * b + 2]) ** 2; } }
  const say = new Float32Array(n), t = new Float32Array(D.length), K = Math.min(60, Math.ceil((4 * sigma * sigma) / (l2 / (e / 2)))); for (let i = 0; i < e; i++) say[E[i]]++;
  for (let r = 0; r < K; r++) { t.fill(0); for (let i = 0; i < e; i += 2) { const a = m * E[i], b = m * E[i + 1]; for (let k = 0; k < m; k++) { t[a + k] += D[b + k]; t[b + k] += D[a + k]; } } for (let i = 0; i < n; i++) if (say[i]) for (let k = 0; k < m; k++) D[m * i + k] = 0.5 * D[m * i + k] + (0.5 * t[m * i + k]) / say[i]; }
  for (let i = 0; i < n; i++) if (asil[i] !== i) for (let k = 0; k < m; k++) D[m * i + k] = D[m * asil[i] + k];
}
