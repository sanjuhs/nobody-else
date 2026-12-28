/**
 * Fizik derisi (şablonun 1. düzeyi) → çizim ağı (3. düzey): Catmull-Clark ağırlıkları. x = X + Σ wⱼuⱼ + (F − I)·kabartı; kabartı = X − Σ wⱼXⱼ (ince biçim deriyle döner).
 * Kafesin topolojisi değişmez: ağırlıklar biçim çözülmeden, yalnız `kafesKur` + `bol`dan çıkar.
 */
import { bol, kafesKur, type Cok, type Seyrek } from '../kafes/ag.ts';
import type { Kafa } from '../sozlesme/kafa.ts';

export interface Alt { /** satır = asıl çizim köşesi (tek); sütun = `kafa.fizik` köşesi */ M: Seyrek; /** çizim köşesi → satır */ satir: Uint32Array; /** 3. düzey dörtgenler, satır numarasıyla */ dortgen: Uint32Array }
const carpS = (A: Seyrek, B: Seyrek): Seyrek => { const bas = new Uint32Array(A.n + 1), kol: number[] = [], deg: number[] = [], yer = new Int32Array(B.m).fill(-1); for (let i = 0; i < A.n; i++) { const ilk = kol.length; for (let p = A.bas[i]; p < A.bas[i + 1]; p++) { const w = A.deg[p], j = A.kol[p]; for (let q = B.bas[j]; q < B.bas[j + 1]; q++) { const k = B.kol[q]; if (yer[k] < ilk) { yer[k] = kol.length; kol.push(k); deg.push(0); } deg[yer[k]] += w * B.deg[q]; } } bas[i + 1] = kol.length; } return { n: A.n, m: B.m, bas, kol: Uint32Array.from(kol), deg: Float64Array.from(deg) }; };
export function altKur(kafa: Kafa): Alt {
  const k = kafesKur(), d1 = bol(k), d2 = bol(d1), d3 = bol(d2), F = d3.q.length / 4; if (F * 6 !== kafa.ucgen.length) throw new Error(`alt bölme: ${F} dörtgen, çizim ağı ${kafa.ucgen.length / 6}`);
  // `kafa.fizik.kose` sırası: 1. düzey köşeleri, üçgen listesinde ilk görüldükleri sırayla (kafes/kafa.ts `duzgun`).
  const no = new Int32Array(d1.n).fill(-1); let s = 0; const q1 = (d1 as Cok).q; for (let f = 0; f < q1.length; f += 4) for (const j of [0, 1, 2, 0, 2, 3]) if (no[q1[f + j]] < 0) no[q1[f + j]] = s++; if (s !== kafa.fizik.kose.length) throw new Error('fizik köşe sayısı tutmuyor');
  const M = carpS(d3.M, d2.M); for (let i = 0; i < M.kol.length; i++) M.kol[i] = no[M.kol[i]];
  // Çizim köşesi → 3. düzey köşe: üçgenlerin 0, 1, 4, 5. yeri p, q, r, s (kafes/kafa.ts).
  const satir = new Uint32Array(kafa.konum.length / 3); for (let f = 0; f < F; f++) [0, 1, 4, 5].forEach((j, a) => { satir[kafa.ucgen[6 * f + j]] = d3.q[4 * f + a]; }); return { M, satir, dortgen: Uint32Array.from(d3.q) };
}
