/** OTURTMA: kalıp bedene örtülür, kısa bir kumaş benzetimiyle (PBD, sabit adım) düşer ve yerleşir. Saf işlemci, tohumlu: sonuç hep aynı. mm. */
import { type Beden, yokla } from './beden.ts';
import { A, type Kalip, kalipKur, type Kumas, N, NF, R, YK, zar } from './kalip.ts';
/** Omuz tepesi çizgisi: HPS'den dışa yol → (x, y, z). */
const OMUZ: [number, number, number][] = [[40, -140, -46], [95, -148, -47], [135, -163, -42], [170, -176, -38], [205, -188, -34], [236, -214, -32], [252, -262, -30], [262, -480, -22]];
/** Kumaşın bırakıldığı yer: omuz çizgisi ve gövde ölçeği (58: 1). */ export interface Aski { OMUZ: [number, number, number][]; s: number; /** yerçekimi çarpanı */ agir?: number }
function omuz(s: number, { OMUZ, s: q }: Aski): [number, number, number] { if (s < 0) return [Math.max(0, OMUZ[1][0] + s), OMUZ[1][1] + 4 * q, OMUZ[1][2] - 0.35 * Math.min(-s, 60 * q)]; for (let k = 1; k < OMUZ.length - 1; k++) { const a = OMUZ[k], b = OMUZ[k + 1], l = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]); if (s <= l || k === OMUZ.length - 2) { const t = s / l; return [a[0] + t * (b[0] - a[0]), a[1] + t * (b[1] - a[1]), a[2] + t * (b[2] - a[2])]; } s -= l; } return OMUZ[7]; }
export function ilkYer(K: Kumas, L: Kalip, aski: Aski = { OMUZ, s: 1 }): Float32Array {
  const P = new Float32Array(3 * N), eg = (K.omuzEgim * Math.PI) / 180, ce = Math.cos(eg), se = Math.sin(eg);
  for (let j = YK; j < R; j++) for (let i = 0; i < A; i++) {
    const on = i <= NF, [x, y] = L.yer(i, j, on), ax = Math.abs(x) - K.yaka.yari, s = ax * ce + y * se, t = Math.max(0, y * ce - ax * se), o = omuz(ax < 0 ? ax : s, aski), yt = ax < 0 ? y : t;
    // Omuz çizgisinden öne (arkaya) ve aşağı: önce derinlik kadar yatay, sonra dik.
    const kol = Math.min(1, Math.max(0, (Math.abs(o[0]) - 90 * aski.s) / (100 * aski.s))), der = (on ? 88 - 48 * kol : 46 - 6 * kol) * aski.s, eg2 = on ? 0.62 : 0.3, l1 = der * Math.hypot(1, eg2), u = Math.min(1, yt / l1), q = Math.max(0, yt - l1), v = 3 * (i + j * A);
    const ense = on || ax >= 0 ? 0 : 30 * aski.s * (1 - (x / K.yaka.yari) ** 2); // sırtta yaka, omuz ucundan yüksekte (7. boyun omuru)
    P[v] = Math.sign(x) * o[0]; P[v + 1] = o[1] + ense - u * der * eg2 - q; P[v + 2] = o[2] + (on ? 1 : -1) * (u * der + 0.08 * q);
  }
  for (let j = YK - 1; j >= 0; j--) for (let i = 0; i < A; i++) { const v = 3 * (i + j * A), a = v + 3 * A, b = a + 3 * A; const d = Math.hypot(P[a] - P[b], P[a + 1] - P[b + 1], P[a + 2] - P[b + 2]) || 1, k = K.yaka.bant / YK / d; for (let c = 0; c < 3; c++) P[v + c] = P[a + c] + k * (P[a + c] - P[b + c]); }
  return P;
}
export interface Oturmus { P: Float32Array; ms: number }
/** Kabadan inceye: [ızgara aralığı, adım, yerçekimi payı, giyilme esnemesi, sürtünme]. Kumaş neredeyse uzamaz; tam ağırlık az turda gerilme gibi görünürdü, bu yüzden pay < 1. Esneme kumaş yerleştikten sonra gelir: fazlalığı sürtünme tutar, kıvrım olur. */
const DUZEY: [number, number, number, number, number][] = [[4, 120, 0.3, 0, 0.6], [4, 80, 0.1, 0, 0.6], [2, 60, 0.07, 0, 0.6], [2, 90, 0.05, 1, 2.5], [1, 55, 0.05, 1, 2.5]];
export function oturt(K: Kumas, B: Beden, L = kalipKur(K), duzey = DUZEY, aski?: Aski): Oturmus {
  const t0 = performance.now(), s = new Float64Array(4), r = zar(K.tohum), T = ilkYer(K, L, aski);
  // Önce giyen adamın bıraktığı hâl: biraz kaymış, buruşmuş; sonra yerçekimi ve sürtünme.
  const fz = Array.from({ length: 10 }, () => [r() * 6.283, (r() - 0.5) * 0.2, (r() - 0.5) * 0.12, (r() - 0.5) * 0.12, r() < 0.5 ? 1 : 0.6]);
  const cd = Math.cos((K.don * Math.PI) / 180), sd = Math.sin((K.don * Math.PI) / 180); for (let v = 0; v < 3 * N; v += 3) { const x = T[v], z = T[v + 2] + 30; T[v] = cd * x + sd * z; T[v + 2] = cd * z - sd * x - 30; }
  for (let v = 0; v < 3 * N; v += 3) { const w = Math.min(1, Math.max(0, (v / 3 / A - YK) / 5)); let q = 0; for (const [f, a, b, c, g] of fz) q += g * Math.sin(f + a * T[v] + b * T[v + 1] + c * T[v + 2]); yokla(B, T[v] += K.kay[0], T[v + 1] += K.kay[1], T[v + 2] += K.kay[2], s); const d = Math.max(0, 3 - s[0]) + w * K.burus * (1 + 0.5 * q); for (let c = 0; c < 3; c++) T[v + c] += d * s[c + 1]; }
  let st = duzey[0][0], P: Float32Array = new Float32Array(3 * (A / st) * ((R - 1) / st + 1)); for (let j = 0, o = 0; j < R; j += st) for (let i = 0; i < A; i += st, o += 3) for (let c = 0; c < 3; c++) P[o + c] = T[3 * (i + j * A) + c];
  duzey.forEach(([sd, adim, pay, es, mu], d) => { while (st > sd) { P = incelt(P, A / st, (R - 1) / st + 1); st /= 2; } if (es && !duzey[d - 1][3]) burustur(P, B, r, A / st, YK / st, K.burus); coz(P, L, B, K, st, adim, pay * (aski?.agir ?? 1), es, mu, d === duzey.length - 1); });
  return { P, ms: performance.now() - t0 };
}
/** İki kat sık ızgara: ara köşeler dört noktalı ara değerle (sütun döngülü). */
function incelt(P: Float32Array, a: number, r: number): Float32Array {
  const a2 = 2 * a, r2 = 2 * r - 1, H = new Float32Array(3 * a2 * r), Q = new Float32Array(3 * a2 * r2);
  for (let j = 0; j < r; j++) for (let i = 0; i < a; i++) for (let c = 0; c < 3; c++) { const p = (k: number) => P[3 * (((i + k + a) % a) + j * a) + c]; H[3 * (2 * i + j * a2) + c] = p(0); H[3 * (2 * i + 1 + j * a2) + c] = 0.5625 * (p(0) + p(1)) - 0.0625 * (p(-1) + p(2)); }
  for (let j = 0; j < r2; j++) for (let i = 0; i < 3 * a2; i++) { const h = (k: number) => H[i + 3 * a2 * Math.min(r - 1, Math.max(0, k))], k = j >> 1; Q[i + 3 * a2 * j] = j & 1 ? (k === 0 || k === r - 2 ? 0.5 * (h(k) + h(k + 1)) : 0.5625 * (h(k) + h(k + 1)) - 0.0625 * (h(k - 1) + h(k + 2))) : h(k); }
  return Q;
}
/** Kıvrımın hangi yana açılacağını küçük kabarıklıklar belirler (mm'nin altı–birkaç mm, dışa). */
function burustur(P: Float32Array, B: Beden, r: () => number, a: number, y: number, h: number): void { const s = new Float64Array(4), f = Array.from({ length: 12 }, () => [(r() - 0.5) * 0.28, (r() - 0.5) * 0.09, (r() - 0.5) * 0.14, r() * 6.283]); for (let v = 3 * a * (y + 1); v < P.length; v += 3) { let q = 0; for (const [x, b, c, o] of f) q += Math.sin(o + x * P[v] + b * P[v + 1] + c * P[v + 2]); yokla(B, P[v], P[v + 1], P[v + 2], s); q = Math.max(0, q) * 0.22 * h; for (let c = 0; c < 3; c++) P[v + c] += q * s[c + 1]; } }
function coz(P: Float32Array, L: Kalip, B: Beden, K: Kumas, st: number, adim: number, pay: number, es: number, mu: number, son: boolean): void {
  const n = P.length, O = P.slice(), s = new Float64Array(4), { ij, boy, k, kb } = L.kisit(st, es), M = boy.length, a = A / st, kY = K.yaka.kalin / 2 + 0.25, kG = K.kalin + 0.15, g = pay * 9810 / 240 ** 2, sinir = 3 * a * (YK / st + 1), Q = new Float32Array(n), bos = new Float32Array(n / 3); /* Q, bos: son yoklanan yer ve oradaki boşluk; boşluğun yarısı kadar oynamayan köşe değmiş olamaz */
  for (let t = 0; t < adim; t++) {
    const sonum = son && t > 0.4 * adim ? 0.9 : 0.98; for (let v = 0; v < n; v++) { const x = P[v]; let d = (x - O[v]) * sonum; if (d > 3) d = 3; else if (d < -3) d = -3; O[v] = x; P[v] = x + d; } for (let v = 1; v < n; v += 3) P[v] -= g;
    for (let q0 = 0; q0 < M; q0++) {
      const q = t & 1 ? M - 1 - q0 : q0, i = 3 * ij[2 * q], j = 3 * ij[2 * q + 1], x = P[j] - P[i], y = P[j + 1] - P[i + 1], z = P[j + 2] - P[i + 2], l = Math.sqrt(x * x + y * y + z * z), f = l - boy[q], w = (0.5 * f * (f > 0 ? k[q] : kb[q])) / l; if (w === 0) continue;
      P[i] += w * x; P[i + 1] += w * y; P[i + 2] += w * z; P[j] -= w * x; P[j + 1] -= w * y; P[j + 2] -= w * z;
    }
    for (let v = 0; v < n; v += 3) { // temas + sürtünme
      const b0 = bos[v / 3]; if (b0 > 0) { const x = P[v] - Q[v], y = P[v + 1] - Q[v + 1], z = P[v + 2] - Q[v + 2]; if (x * x + y * y + z * z < 0.25 * b0 * b0) continue; }
      yokla(B, P[v], P[v + 1], P[v + 2], s); const e = (v < sinir ? kY : kG) - s[0]; bos[v / 3] = -e; if (e <= 0) { Q[v] = P[v]; Q[v + 1] = P[v + 1]; Q[v + 2] = P[v + 2]; continue; } P[v] += e * s[1]; P[v + 1] += e * s[2]; P[v + 2] += e * s[3];
      const x = P[v] - O[v], y = P[v + 1] - O[v + 1], z = P[v + 2] - O[v + 2], m0 = x * s[1] + y * s[2] + z * s[3], tx = x - m0 * s[1], ty = y - m0 * s[2], tz = z - m0 * s[3], tl = Math.sqrt(tx * tx + ty * ty + tz * tz), m = Math.min(1, (mu * e) / (tl + 1e-9)); P[v] -= m * tx; P[v + 1] -= m * ty; P[v + 2] -= m * tz;
    }
  }
}
