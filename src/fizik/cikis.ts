/** Düğüm yer değiştirmesinden çizim yüzeyi (işlemci başvurusu; kartta `cikis.wgsl`): konum, normal, gerinim (UV tabanında Green), alan uzaması. */
import { BOLGELER, type Bolge, type Kafa } from '../sozlesme/kafa.ts';
import { yum, type YuzAg } from './ag.ts';
import type { Alt } from './alt.ts';
import { KARE, TUT } from './denetim.ts';

/** Fizik köşelerinde u: ağ dışındakiler (ağız dibi, ense…) kafatası ya da çeneyle gider. */
export function kabaU(kafa: Kafa, ag: YuzAg, u: ArrayLike<number>, kare?: ArrayLike<number>): Float64Array {
  const { kose } = kafa.fizik, ns = kose.length, Y = new Float64Array(3 * ns), C = KARE.cene; for (let i = 0; i < ns; i++) { const v = ag.deri[i]; if (v >= 0) for (let a = 0; a < 3; a++) Y[3 * i + a] = u[3 * v + a]; else if (kare) { const w = kafa.cene[kose[i]], k = 3 * kose[i], p = kafa.konum; if (w > 0) for (let a = 0; a < 3; a++) Y[3 * i + a] = w * (kare[C + 4 * a] * p[k] + kare[C + 4 * a + 1] * p[k + 1] + kare[C + 4 * a + 2] * p[k + 2] + kare[C + 4 * a + 3] - p[k + a]); } } return Y;
}
/** Fizik köşesinde deri şekil değiştirmesi F (3×3, satır): çevre üçgenlerinin alan ağırlıklı ortalaması; normal yönü eğilmeyle döner. */
export function kabaF(kafa: Kafa, U: Float64Array): Float64Array {
  const { kose, ucgen } = kafa.fizik, ns = kose.length, F = new Float64Array(9 * ns), W = new Float64Array(ns), p = kafa.konum;
  for (let t = 0; t < ucgen.length; t += 3) {
    const [a, b, c] = [ucgen[t], ucgen[t + 1], ucgen[t + 2]], e = [0, 1, 2].map((k) => p[3 * kose[b] + k] - p[3 * kose[a] + k]), f = [0, 1, 2].map((k) => p[3 * kose[c] + k] - p[3 * kose[a] + k]), E = e.map((q, k) => q + U[3 * b + k] - U[3 * a + k]), G = f.map((q, k) => q + U[3 * c + k] - U[3 * a + k]), N = cr(e, f), n = cr(E, G), L = Math.hypot(...N), l = Math.hypot(...n); if (!(L > 0) || !(l > 0)) continue;
    // F = [E G n̂]·[e f N̂]⁻¹
    const Nh = N.map((q) => q / L), nh = n.map((q) => q / l), r0 = cr(f, Nh), r1 = cr(Nh, e), d = e[0] * r0[0] + e[1] * r0[1] + e[2] * r0[2]; for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) { const q = (E[i] * r0[j] + G[i] * r1[j]) / d + nh[i] * Nh[j]; for (const v of [a, b, c]) F[9 * v + 3 * i + j] += L * q; } for (const v of [a, b, c]) W[v] += L;
  }
  for (let v = 0; v < ns; v++) for (let k = 0; k < 9; k++) F[9 * v + k] = W[v] > 0 ? F[9 * v + k] / W[v] : k % 4 === 0 ? 1 : 0; return F;
}
/** İtilen etin yumuşatması: kaba ağda (3,8 mm) her düğümün yer değiştirmesi deri boyunca `sigma`lık çevresinin ortalamasıyla değişir; kat yarıçapı alttan sınırlanır. Doğrusal alanı bozmaz (ağırlıklar çevrenin ağırlık merkezini düğüme getirir); üst ve alt dudak birbirine karışmaz (uzaklık ağ üstünden). */
export const YUMUSAK = { sigma: 0.0055, R: 0.0115, /** tutulan yerden bu uzaklıkta (m) tam, bu uzaklıkta sıfır */ yakin: 0.035, uzak: 0.06 };
export interface YumTablo { bas: Uint32Array; kol: Uint32Array; deg: Float32Array } const YT = new WeakMap<Kafa, YumTablo>();
/** `hazir`: işçide hesaplanmış tablo (aynı baş); verilirse saklanır. */
export function yumTablo(kafa: Kafa, hazir?: YumTablo): YumTablo {
  let r = YT.get(kafa) ?? hazir; if (r) { YT.set(kafa, r); return r; } const { kose, ucgen } = kafa.fizik, ns = kose.length, p = kafa.konum, kom: Map<number, number>[] = Array.from({ length: ns }, () => new Map()), X = (i: number, a: number): number => p[3 * kose[i] + a], N = new Float64Array(3 * ns), A = new Float64Array(ns);
  for (let t = 0; t < ucgen.length; t += 3) { const q = [ucgen[t], ucgen[t + 1], ucgen[t + 2]], n = cr([0, 1, 2].map((a) => X(q[1], a) - X(q[0], a)), [0, 1, 2].map((a) => X(q[2], a) - X(q[0], a))), l = Math.hypot(...n); for (let j = 0; j < 3; j++) { const a = q[j], b = q[(j + 1) % 3], d = Math.hypot(X(a, 0) - X(b, 0), X(a, 1) - X(b, 1), X(a, 2) - X(b, 2)); kom[a].set(b, d); kom[b].set(a, d); A[a] += l / 6; for (let c = 0; c < 3; c++) N[3 * a + c] += n[c]; } }
  const bas = new Uint32Array(ns + 1), kol: number[] = [], deg: number[] = [], uz = new Float64Array(ns).fill(9); for (let i = 0; i < ns; i++) {
    const l = [i], s2 = YUMUSAK.sigma ** 2; uz[i] = 0; for (let k = 0; k < l.length; k++) { const a = l[k]; for (const [b, d] of kom[a]) { const u = uz[a] + d; if (u < YUMUSAK.R && u < uz[b]) { if (uz[b] === 9 || !l.includes(b, k + 1)) l.push(b); uz[b] = u; } } } const c = [...new Set(l)], nl = Math.hypot(N[3 * i], N[3 * i + 1], N[3 * i + 2]) || 1, n = [N[3 * i] / nl, N[3 * i + 1] / nl, N[3 * i + 2] / nl], e = Math.abs(n[0]) < 0.8 ? [1, 0, 0] : [0, 1, 0], t1 = cr(n, e), tl = Math.hypot(...t1), T1 = t1.map((x) => x / tl), T2 = cr(n, T1);
    let xx = 0, xy = 0, yy = 0, sx = 0, sy = 0; const w = c.map((j) => (A[j] + 1e-9) * Math.exp(-uz[j] * uz[j] / s2)), q = c.map((j) => { const v = [X(j, 0) - X(i, 0), X(j, 1) - X(i, 1), X(j, 2) - X(i, 2)]; return [v[0] * T1[0] + v[1] * T1[1] + v[2] * T1[2], v[0] * T2[0] + v[1] * T2[1] + v[2] * T2[2]]; }); q.forEach(([x, z], k) => { xx += w[k] * x * x; xy += w[k] * x * z; yy += w[k] * z * z; sx += w[k] * x; sy += w[k] * z; });
    const D = xx * yy - xy * xy, a = D > 1e-30 ? -(sx * yy - sy * xy) / D : 0, b = D > 1e-30 ? -(sy * xx - sx * xy) / D : 0, v = w.map((x, k) => x * Math.min(3, Math.max(0, 1 + a * q[k][0] + b * q[k][1]))), T = v.reduce((x, z) => x + z, 0) || 1; c.forEach((j, k) => { uz[j] = 9; if (v[k] / T > 1e-4) { kol.push(j); deg.push(v[k] / T); } }); bas[i + 1] = kol.length;
  } r = { bas, kol: Uint32Array.from(kol), deg: Float32Array.from(deg) }; YT.set(kafa, r); return r;
}
/** Tutuşların yumuşatma payı: `merkez` tutulan yerin dinlenmedeki yeri. */
const yumPay = (X: ArrayLike<number>, o: number, M: readonly (readonly number[])[]): number => { let b = 0; for (const m of M) if (m[3] > 0) b = Math.max(b, m[3] * (1 - yum(YUMUSAK.yakin, YUMUSAK.uzak, Math.hypot(X[o] - m[0], X[o + 1] - m[1], X[o + 2] - m[2])))); return b; };
/** Tutuşun çevresinde yaşın katları `ger` payıyla açılır (kartta `kabaY`). */
export function gerAc(kafa: Kafa, U: Float64Array, yas: YasYuzey, M: readonly (readonly number[])[]): Float64Array {
  if (!yas.ger?.some((g) => g > 0)) return U; const { kose } = kafa.fizik, R = acKur(kafa, yas.kafa), r = U.slice(), G = M.map((m, t) => [m[0], m[1], m[2], yas.ger![t]]); for (let i = 0; i < kose.length; i++) { const b = yumPay(kafa.konum, 3 * kose[i], G); if (b > 0) for (let a = 0; a < 3; a++) r[3 * i + a] += b * R[3 * i + a]; } return r;
}
export function yumusat(kafa: Kafa, U: Float64Array, M: readonly (readonly number[])[]): Float64Array {
  if (!M.some((m) => m[3] > 0)) return U; const { bas, kol, deg } = yumTablo(kafa), { kose } = kafa.fizik, r = U.slice(); for (let i = 0; i < kose.length; i++) { const b = yumPay(kafa.konum, 3 * kose[i], M); if (b <= 0) continue; const s = [0, 0, 0]; let T = 0; for (let q = bas[i]; q < bas[i + 1]; q++) { T += deg[q]; for (let a = 0; a < 3; a++) s[a] += deg[q] * U[3 * kol[q] + a]; } for (let a = 0; a < 3; a++) r[3 * i + a] += b * (s[a] / T - r[3 * i + a]); } return r;
}
const cr = (a: number[], b: number[]): number[] => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
/** Kabartı X − ΣwX (satır başına), m: bir kez hesaplanır. */
const KAB = new WeakMap<Alt, Float32Array>();
export function kabarti(kafa: Kafa, alt: Alt): Float32Array { let K = KAB.get(alt); if (!K) KAB.set(alt, K = kabartiAl(kafa, alt)); return K; }
export function kabartiAl(kafa: Kafa, alt: Alt): Float32Array { const { M, satir } = alt, X = new Float64Array(3 * M.n), { kose } = kafa.fizik; satir.forEach((s, i) => { for (let a = 0; a < 3; a++) X[3 * s + a] = kafa.konum[3 * i + a]; }); const K = new Float32Array(3 * M.n); for (let i = 0; i < M.n; i++) for (let a = 0; a < 3; a++) { let s = 0; for (let k = M.bas[i]; k < M.bas[i + 1]; k++) s += M.deg[k] * kafa.konum[3 * kose[M.kol[k]] + a]; K[3 * i + a] = X[3 * i + a] - s; } return K; }
/** Dinamik kırışık (geometri): A = derinin alan oranı (det F). Deri büzülünce şablonun oluğu (alın çizgisi, kaş arası, kaz ayağı, nazolabial) derinleşir, gerilince açılır; w bölge payı. İnce kırışık `gerinimH`den `doku`nun. */
export const KIR = 7; /** `cek`: yakındaki çekişin payı (0–1): tek yöne gerilen derinin alanı da küçülür ama çizgisi derinleşmez, açılır (çene altı çekilince 14,9°'lik keskin çizgi buradandı). */
export const CEK_AC = 0.6; export const kirisik = (A: number, w: number, cek = 0): number => 1 + w * (KIR * (1 - cek) * Math.min(0.3, Math.max(0, 0.97 - A)) - 1.6 * Math.min(0.35, Math.max(0, A - 1.03)) - CEK_AC * cek);
/** Çekişin kırışığa etkisi: tutulan yere uzaklıkla (m) söner. */ export const CEK_YER = { yakin: 0.03, uzak: 0.055 };
const KIR_YER: Partial<Record<Bolge, number>> = { alin: 1, kasarasi: 1, kazayagi: 1, gozalti: 0.6, oluk: 0.7, elmacik: 0.4, sakak: 0.5, burunsirti: 0.4, cene: 0.4, cenealti: 0.6, boyun: 0.5, yanak: 0.4 }, KW = new WeakMap<Alt, Float32Array>();
/** Satır başına kırışık payı: bölgeden, iki kez yumuşatılmış. */
export function kirisikPay(kafa: Kafa, alt: Alt): Float32Array { let K = KW.get(alt); if (K) return K; const { kose, ucgen } = kafa.fizik, ns = kose.length; let w = Float64Array.from(kose, (v) => KIR_YER[BOLGELER[kafa.bolge[v]]] ?? 0); for (let t = 0; t < 2; t++) { const s = w.slice(), n = new Float64Array(ns).fill(1); for (let i = 0; i < ucgen.length; i++) { const a = ucgen[i], b = ucgen[i - (i % 3) + ((i + 1) % 3)]; s[a] += w[b]; s[b] += w[a]; n[a]++; n[b]++; } w = s.map((x, i) => x / n[i]); } K = new Float32Array(alt.M.n); for (let i = 0; i < alt.M.n; i++) { let s = 0; for (let k = alt.M.bas[i]; k < alt.M.bas[i + 1]; k++) s += alt.M.deg[k] * w[alt.M.kol[k]]; K[i] = Math.max(0, s); } KW.set(alt, K); return K; }
/** Parmak ucunun yarıçapı, m (kıyısı 10 mm yumuşak): kabartı yalnız onun altında düzleşir. */ export const PARMAK = 0.004;
/** Parmak arasında gerilen deride kabartı (çizgi, çukur) bu payla düzleşir. */
export const DUZ = { pay: 0.6 };
/** Satır başına çekiş payı (kartta `cikis.wgsl` cekPay); çekiş yoksa null. */
function cekPay(kafa: Kafa, alt: Alt, kare?: ArrayLike<number>): Float32Array | null {
  if (!kare) return null; let r: Float32Array | null = null; for (const q of [KARE.tut, KARE.tut + 16]) { if (!(kare[q + 3] > 0) || !(kare[q + 11] > 0) || kare[q + 7] < 0) continue; const L = Math.hypot(kare[q + 4], kare[q + 5], kare[q + 6]), g = yum(0.002, 0.008, L); if (g <= 0) continue; r ??= new Float32Array(alt.M.n); alt.satir.forEach((s, i) => { const d = Math.hypot(...[0, 1, 2].map((a) => kafa.konum[3 * i + a] - kare[q + a])); r![s] = Math.max(r![s], g * (1 - yum(CEK_YER.yakin, CEK_YER.uzak, d))); }); } return r;
}
/** Çizim yüzeyinin bağlı olduğu yaş: `kafa` o yaşın dinlenmedeki derisi (köşe sırası aynı), `boy` başın boyu. Kaba yer değiştirme 58 uzayından gelir; kabartı, F ve kırışık o yaşın kendi derisinden okunur: 58'inki okununca 90'ın yanağında 58'in oluğu dönüp derinleşiyor, imlecin altında keskin sırt ve yarık bırakıyordu. */
export interface YasYuzey { kafa: Kafa; boy: number; /** 58'in ağırlığı: 1'de her şey asıl hâli */ w58: number; /** tutuş başına yaşın katlarının açılma payı (`Denetim.gerPay`) */ ger?: number[] }
/** Yaşın kendi katının (kese, oluk: kaba ağdan büyük kıvrım) gerilince açılma yönü, kaba köşe başına, m: yumuşatılmış yüzey − yüzey. Dudak, kapak, burun ve kulak açılmaz. */
const AC_YOK = new Set<Bolge>(['dudak', 'agizici', 'kapak', 'kapakici', 'burunici', 'burunkanadi', 'burunucu', 'burunsirti', 'kulak']);
export function acAgirlik(kafa: Kafa): Float32Array { const { kose, ucgen } = kafa.fizik, ns = kose.length; let w = Float64Array.from(kose, (v) => (AC_YOK.has(BOLGELER[kafa.bolge[v]]) ? 0 : 1)); for (let t = 0; t < 2; t++) { const s = w.slice(), n = new Float64Array(ns).fill(1); for (let i = 0; i < ucgen.length; i++) { const a = ucgen[i], b = ucgen[i - (i % 3) + ((i + 1) % 3)]; s[a] += w[b]; s[b] += w[a]; n[a]++; n[b]++; } w = s.map((x, i) => (w[i] ? x / n[i] : 0)); } return Float32Array.from(w); }
/** Açılma tekrarı (her biri σ 3,9 mm; 6'sı 9,5 mm'lik katı düzler) ve ince kabartının sönme payı. */ export const AC = { tekrar: 6, ince: 0.7 };
/** Kaba köşe başına açılma yolu, m (`yas`ın dinlenmesinde; kartta `yasAc`). */
export function acKur(kafa: Kafa, Y: Kafa): Float32Array {
  const { bas, kol, deg } = yumTablo(kafa), { kose } = kafa.fizik, ns = kose.length, W = acAgirlik(kafa), X0 = Float32Array.from({ length: 3 * ns }, (_, i) => Y.konum[3 * kose[(i / 3) | 0] + (i % 3)]); let X = X0.slice(); for (let t = 0; t < AC.tekrar; t++) { const Z = X.slice(); for (let i = 0; i < ns; i++) { if (!W[i]) continue; const s = [0, 0, 0]; let T = 0; for (let q = bas[i]; q < bas[i + 1]; q++) { T += deg[q]; for (let a = 0; a < 3; a++) s[a] += deg[q] * X[3 * kol[q] + a]; } for (let a = 0; a < 3; a++) Z[3 * i + a] += W[i] * (s[a] / T - X[3 * i + a]); } X = Z; } return X.map((v, i) => v - X0[i]);
}
/** Yaşın kabartısı derinse kırışık çarpanı onu en çok bu kadar (m) büyütür. */ export const KIR_COK = 0.0008;
export const kirYas = (kir: number, kab: number, w58: number): number => kir + (1 - w58) * (Math.min(kir, KIR_COK / (0.3 * KIR * Math.max(kab, 1e-6))) - kir);
/** tut: düğüm başına tutma [u*, k] (`Basvuru.tutH`). */
export function yuzeyGeom(kafa: Kafa, ag: YuzAg, alt: Alt, u: ArrayLike<number>, kare?: ArrayLike<number>, tut?: ArrayLike<number>, merkez?: readonly (readonly number[])[], yas?: YasYuzey): { konum: Float32Array; F: Float64Array } {
  const Uh = yumusat(kafa, kabaU(kafa, ag, u, kare), merkez ?? []), Y = yas?.kafa ?? kafa, U = yas ? gerAc(kafa, Uh.map((v) => v * yas.boy), yas, merkez ?? []) : Uh, F = kabaF(Y, U), { M, satir } = alt, K = yas ? kabartiAl(Y, alt) : kabarti(kafa, alt), S = new Float64Array(3 * M.n), KP0 = kirisikPay(kafa, alt), KP = yas ? KP0.map((w, i) => kirYas(w, Math.hypot(K[3 * i], K[3 * i + 1], K[3 * i + 2]), yas.w58)) : KP0, CP = cekPay(kafa, alt, kare), G = new Float64Array(9), TP = tut ? Float64Array.from(ag.deri, (v, i) => (v >= 0 && tut[4 * v + 3] > 0 ? Math.min(1, tut[4 * v + 3] / TUT.k) * (merkez ? Math.max(...merkez.map((m) => 1 - yum(PARMAK, PARMAK + 0.01, Math.hypot(kafa.konum[3 * kafa.fizik.kose[i]] - m[0], kafa.konum[3 * kafa.fizik.kose[i] + 1] - m[1], kafa.konum[3 * kafa.fizik.kose[i] + 2] - m[2])))) : 1) : 0)) : null;
  const ince = yas?.ger?.some((g) => g > 0) ? new Float32Array(M.n) : null; if (ince) { const G = (merkez ?? []).map((m, t) => [m[0], m[1], m[2], yas!.ger![t]]), W = acAgirlik(kafa); satir.forEach((s, i) => { ince[s] = yumPay(kafa.konum, 3 * i, G); }); for (let i = 0; i < M.n; i++) { let w = 0; for (let k = M.bas[i]; k < M.bas[i + 1]; k++) w += M.deg[k] * W[M.kol[k]]; ince[i] *= AC.ince * Math.max(0, Math.min(1, w)); } }
  for (let i = 0; i < M.n; i++) { let kx = K[3 * i], ky = K[3 * i + 1], kz = K[3 * i + 2]; let x = -kx, y = -ky, z = -kz; if (ince && ince[i] > 0) { const c = 1 - ince[i]; kx *= c; ky *= c; kz *= c; } if (KP[i] > 0) { G.fill(0); for (let k = M.bas[i]; k < M.bas[i + 1]; k++) for (let a = 0, f = 9 * M.kol[k]; a < 9; a++) G[a] += M.deg[k] * F[f + a]; const c = kirisik(G[0] * (G[4] * G[8] - G[5] * G[7]) - G[1] * (G[3] * G[8] - G[5] * G[6]) + G[2] * (G[3] * G[7] - G[4] * G[6]), KP[i], CP?.[i] ?? 0); kx *= c; ky *= c; kz *= c; } if (TP) { let t = 0; for (let k = M.bas[i]; k < M.bas[i + 1]; k++) t += M.deg[k] * TP[M.kol[k]]; if (t > 0) { const c = 1 - DUZ.pay * Math.min(1, t); kx *= c; ky *= c; kz *= c; } } for (let k = M.bas[i]; k < M.bas[i + 1]; k++) { const w = M.deg[k], j = 3 * M.kol[k], f = 3 * j; x += w * (U[j] + F[f] * kx + F[f + 1] * ky + F[f + 2] * kz); y += w * (U[j + 1] + F[f + 3] * kx + F[f + 4] * ky + F[f + 5] * kz); z += w * (U[j + 2] + F[f + 6] * kx + F[f + 7] * ky + F[f + 8] * kz); } S[3 * i] = x; S[3 * i + 1] = y; S[3 * i + 2] = z; }
  const konum = new Float32Array(kafa.konum.length); satir.forEach((s, i) => { for (let a = 0; a < 3; a++) konum[3 * i + a] = Y.konum[3 * i + a] + S[3 * s + a]; }); return { konum, F };
}

/** FÖNÜN KOŞAN YAYLARI (`cikis.wgsl` fonSirt ile aynı): X dinlenme, m; f `Denetim.fon`. Döner: dışa yükseklik, m.
 * Dört yay, art arda ama düzensiz aralıkla (her an 2–3'ü görünür), vuruştan havanın estiği yöne koşar; her birinin boyu (en çok 4 cm), eğimi, bükümü, eni, gücü ve ömrü ayrı, her doğuşta yeniden çekilir. Hiçbiri vuruşu çevrelemez: uçları açık, yan yana iki yay birleşmez. Kesiti yumuşak: dar sırt, iki yanında iki kat geniş yarı oluk (ortalaması 0). */
export const YAY = { hiz: 0.28, bas: 0.008, yol: 0.064, ara: 0.0045, en: [0.0052, 0.0078], boy: [0.020, 0.036], yan: 0.018, egik: 0.38, guc: 5 } as const;
/** 0–1, tam sayıyla: kart ve işlemci aynı yayı çizer. */ const yayRas = (a: number, b: number): number => { let h = (Math.imul(a, 1664525) + Math.imul(b, 1013904223) + 3) >>> 0; h = Math.imul(h ^ (h >>> 16), 2654435769) >>> 0; h = (h ^ (h >>> 15)) >>> 0; return (h >>> 8) / 16777216; };
export function fonSirt(X: readonly number[], f: ArrayLike<number>): number {
  const e = [X[0] - f[0], X[1] - f[1], X[2] - f[2]], y = (a: number, b: number, x: number): number => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); }; if (!f[3] || e[0] ** 2 + e[1] ** 2 + e[2] ** 2 > 0.01) return 0; const d = e[0] * f[4] + e[1] * f[5] + e[2] * f[6], t = e.map((v, i) => v - d * f[4 + i]), p = [Math.abs(X[0]) * 1000, X[1] * 1000, X[2] * 1000];
  const w = (1 - y(-10, 4, p[1])) * y(-118, -92, p[1]) * y(0, 16, p[2]) * y(28, 40, p[0]); if (w <= 0) return 0;
  const c = [f[5] * f[10] - f[6] * f[9], f[6] * f[8] - f[4] * f[10], f[4] * f[9] - f[5] * f[8]], yan = c[0] * t[0] + c[1] * t[1] + c[2] * t[2], duz = t[0] * f[8] + t[1] * f[9] + t[2] * f[10], boy = duz + 0.7 * Math.max(d, 0) * y(0, 0.012, duz); /* yanak öne dönerken yol yüzey boyunca ölçülür */ let h = 0;
  for (let j = 0; j < 4; j++) { const q = (f[11] / (2 * Math.PI)) * YAY.hiz + 0.25 * j, n = Math.floor(q), o = q - n, R = (k: number): number => yayRas(n + 1, 9 * j + k), a = YAY.egik * (2 * R(0) - 1), v0 = YAY.yan * (2 * R(1) - 1), v = Math.cos(a) * (yan - v0) - Math.sin(a) * boy, u = Math.cos(a) * boy + Math.sin(a) * (yan - v0), L = YAY.boy[0] + (YAY.boy[1] - YAY.boy[0]) * R(2), en = (YAY.en[0] + (YAY.en[1] - YAY.en[0]) * R(3)) * (1 + 0.25 * Math.sin(150 * v + 6 * R(4))), s = (u - YAY.bas - YAY.yol * o - YAY.ara * (2 * R(8) - 1) + (4 + 14 * R(5)) * v * v + 0.0018 * Math.sin(210 * v + 6.3 * R(6))) / en;
    h += (0.45 + 0.55 * R(7)) * y(0, 0.3, o) * (1 - y(0.62, 1, o)) * (1 - y(0.15, 1, Math.abs(v) / L)) * (Math.exp(-0.5 * s * s) - 0.5 * Math.exp(-0.125 * s * s)); }
  return YAY.guc * f[3] * w * h;
}
