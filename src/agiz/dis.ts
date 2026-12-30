/**
 * DİŞLER: 28 diş, her biri kesit halkalarından örülmüş ayrı bir katı (mm, baş uzayı; alt dişler çene kapalıyken).
 * Diş uzayı: x orta çizgiden uzağa (+ uzak yan), o dışa (dudak, yanak), h kökten yana (0 = kesici kenar / tepe). Yay: `yayKur`; yer, dönme, çapraşma: `disler`.
 */
import { kar, yum, zar, type AgizKisi, type V3 } from './kisi.ts';
import { CANINE, CORNERS, DISORDER as W } from '../person/teeth.ts';

/** Değme çizgisi (dişlerin yan yana değdiği eğri, üstten bakış): |x/A|ⁿ + |(z − Z)/B|ⁿ = 1, arkada düz sürer. */
export interface Yay { ust: boolean; A: number; B: number; Z: number; n: number; boy: number; /** yay boyu s (işaretli; + adamın solu) → [x, z, tx, tz, nx, nz] (teğet +s'ye, normal dışa) */ yer(s: number): number[]; /** noktaya en yakın s ve dışa uzaklık */ iz(x: number, z: number, s0: number): [number, number]; /** ısırma düzleminin yüksekliği */ occ(z: number): number }
export const YAY = { ust: { A: 24.6, B: 43.2, Z: 45.53, n: 2.35 }, alt: { A: 22.4, B: 40.1, Z: 44.97, n: 2.35 } } as const;
export function yayKur(ust: boolean, k: AgizKisi): Yay {
  const q = ust ? YAY.ust : YAY.alt, o = k.olcek, A = q.A * o, B = q.B * (0.5 + 0.5 * o), Z = q.Z + q.B - B, n = q.n, P: number[][] = [[0, Z + B]], D = 0.1, N = 720; let x0 = 0, z0 = Z + B, l = 0, son = 0;
  for (let i = 1; i <= 6000; i++) { const t = i / 6000 * Math.PI / 2, x = A * Math.sin(t) ** (2 / n), z = i === 6000 ? Z : Z + B * Math.cos(t) ** (2 / n), d = Math.hypot(x - x0, z - z0); while (son + D <= l + d) { son += D; const u = (son - l) / d; P.push([kar(x0, x, u), kar(z0, z, u)]); } l += d; x0 = x; z0 = z; }
  while (P.length < N) { const p = P[P.length - 1]; P.push([p[0] - 0.006, p[1] - D]); }
  const ham = (s: number): [number, number] => { const a = Math.min(N - 1.001, Math.abs(s) / D), i = Math.floor(a), u = a - i; return [Math.sign(s) * kar(P[i][0], P[i + 1][0], u), kar(P[i][1], P[i + 1][1], u)]; };
  const yer = (s: number): number[] => { const [x, z] = ham(s), a = ham(s - 0.9), b = ham(s + 0.9), tx = b[0] - a[0], tz = b[1] - a[1], L = Math.hypot(tx, tz) || 1; return [x, z, tx / L, tz / L, -tz / L, tx / L]; };
  const zF = Z + B, y0 = ust ? k.ustKenar : k.altKenar;
  return { ust, A, B, Z, n, boy: 60, yer, iz(x, z, s0) { let s = s0; for (let i = 0; i < 6; i++) { const p = yer(s), d = (x - p[0]) * p[2] + (z - p[1]) * p[3]; s += d; if (Math.abs(d) < 1e-3) break; } const p = yer(s); return [s, (x - p[0]) * p[4] + (z - p[1]) * p[5]]; },
    // Isırma düzlemi Frankfurt'a göre ~8° öne eğik; Spee çukuru 1,2 mm. Alt azılar dinlenmede üsttekinin 1,6 mm altında.
    occ(z) { const q = Math.max(0, Math.min(1.1, (zF - z) / 45)), u = 6.3 * q - 1.2 * 4 * q * (1 - q); return ust ? y0 + u : kar(y0, k.ustKenar - 1.7, yum(0.10, 0.23, q)) + u; } };
}

/** Diş türü: genişlik, boy (aşınmamış, taç), dudak–dil derinlikleri (h/boy: 0, .3, .6, .85, 1, 1.4), boyunda genişlik payı. */
interface Tur { W: number; L: number; oB: number[]; oL: number[]; Wc: number; /** değme yüksekliği: yakın, uzak (boy payı) */ hc: [number, number]; /** kenar köşesi yuvarlaklığı: yakın, uzak, mm */ r: [number, number]; /** kesit üssü: kenarda, boyunda */ n: [number, number]; /** tepeler: [x, o] (yarım genişlik / derinlik payı), h mm */ tepe?: [number, number, number][]; egim?: number; /** köpek dişi sırtı */ sivri?: number; /** eğim: kökü geri (−) / öne, derece; uzağa yatma */ tork: number; yat: number }
const az = (BL: number): Pick<Tur, 'oB' | 'oL'> => ({ oB: [0.74, 0.92, 1, 0.97, 0.9, 0.74].map((x) => x * BL / 2), oL: [0.7, 0.95, 1, 0.95, 0.88, 0.72].map((x) => x * BL / 2) });
const UST: Tur[] = [
  { W: 8.9, L: 9.6, oB: [0.8, 1.85, 2.6, 2.95, 2.8, 2.2], oL: [0.8, 1.25, 2.2, 3.7, 3.8, 3.3], Wc: 0.79, hc: [0.24, 0.32], r: [0.6, 0.95], n: [4.6, 2.9], tork: 11, yat: 3 },
  { W: 6.8, L: 8.5, oB: [0.7, 1.65, 2.3, 2.6, 2.45, 1.9], oL: [0.7, 1.15, 2.0, 3.3, 3.4, 2.9], Wc: 0.77, hc: [0.28, 0.4], r: [0.8, 1.3], n: [3.9, 2.5], tork: 9, yat: 6 },
  { W: 8.0, L: 9.7, oB: [1.1, 2.5, 3.35, 3.7, 3.5, 2.9], oL: [1.1, 2.0, 3.2, 4.2, 4.2, 3.7], Wc: 0.77, hc: [0.32, 0.44], r: [0.9, 1.3], n: [2.5, 2.15], sivri: 0.92, tork: 2, yat: 8 },
  { W: 7.1, L: 7.6, ...az(9.2), Wc: 0.72, hc: [0.3, 0.34], r: [0, 0], n: [2.2, 2.2], tepe: [[0, 0.62, 0], [-0.1, -0.6, 0.9]], egim: 0.34 /* hers end round, not in a point */, tork: -5, yat: 2 }, { W: 6.8, L: 7.3, ...az(9.2), Wc: 0.74, hc: [0.3, 0.34], r: [0, 0], n: [2.2, 2.2], tepe: [[0, 0.6, 0.1], [-0.05, -0.6, 0.5]], egim: 0.34, tork: -6, yat: 1 },
  { W: 10.2, L: 7.1, ...az(11.2), Wc: 0.8, hc: [0.3, 0.34], r: [0, 0], n: [2.9, 2.5], tepe: [[-0.45, 0.6, 0], [0.45, 0.58, 0.25], [-0.4, -0.56, 0.1], [0.52, -0.58, 0.8]], egim: 0.55, tork: -8, yat: 0 }, { W: 9.4, L: 7.2, ...az(11.0), Wc: 0.8, hc: [0.3, 0.34], r: [0, 0], n: [2.7, 2.4], tepe: [[-0.45, 0.6, 0], [0.42, 0.56, 0.45], [-0.36, -0.55, 0.2], [0.5, -0.6, 1.4]], egim: 0.52, tork: -9, yat: -3 },
];
const ALT: Tur[] = [
  { W: 5.1, L: 8.0, oB: [0.52, 1.3, 1.85, 2.3, 2.35, 2.0], oL: [0.58, 1.2, 1.8, 2.8, 3.0, 2.7], Wc: 0.77, hc: [0.18, 0.2], r: [0.45, 0.55], n: [4.2, 2.5], tork: 3, yat: 0 },
  { W: 5.5, L: 8.2, oB: [0.55, 1.4, 1.95, 2.4, 2.45, 2.1], oL: [0.6, 1.25, 1.9, 2.95, 3.15, 2.8], Wc: 0.77, hc: [0.18, 0.24], r: [0.5, 0.8], n: [4.0, 2.4], tork: 2, yat: 1 },
  { W: 7.2, L: 9.9, oB: [1.05, 2.2, 3.0, 3.55, 3.5, 2.9], oL: [1.05, 1.8, 2.8, 3.8, 3.9, 3.5], Wc: 0.79, hc: [0.24, 0.38], r: [0.6, 1.1], n: [2.5, 2.1], sivri: 0.95, tork: -2, yat: 4 },
  { W: 7.0, L: 7.8, ...az(7.8), Wc: 0.72, hc: [0.3, 0.32], r: [0, 0], n: [2.2, 2.1], tepe: [[0, 0.42, 0], [-0.1, -0.68, 1.7]], egim: 0.58, tork: -8, yat: 2 }, { W: 7.1, L: 7.5, ...az(8.4), Wc: 0.76, hc: [0.3, 0.32], r: [0, 0], n: [2.3, 2.2], tepe: [[0, 0.48, 0], [-0.3, -0.62, 0.8], [0.35, -0.62, 1.1]], egim: 0.52, tork: -12, yat: 2 },
  { W: 11.0, L: 7.6, ...az(10.4), Wc: 0.82, hc: [0.3, 0.32], r: [0, 0], n: [3.0, 2.6], tepe: [[-0.55, 0.5, 0.1], [0.05, 0.54, 0.15], [0.66, 0.42, 0.7], [-0.42, -0.6, 0], [0.4, -0.6, 0.1]], egim: 0.52, tork: -16, yat: 3 }, { W: 10.4, L: 7.0, ...az(10.2), Wc: 0.82, hc: [0.3, 0.32], r: [0, 0], n: [3.0, 2.6], tepe: [[-0.45, 0.52, 0.1], [0.45, 0.52, 0.25], [-0.42, -0.58, 0], [0.42, -0.58, 0.2]], egim: 0.5, tork: -18, yat: 5 },
];
const U6 = [0, 0.3, 0.6, 0.85, 1, 1.4];
const ara = (y: number[], u: number): number => { // Catmull-Rom, düzgün olmayan aralık
  if (u <= 0) return y[0]; if (u >= 1.4) return y[5] - (u - 1.4) * 1.2; let i = 0; while (i < 4 && u > U6[i + 1]) i++; const h = U6[i + 1] - U6[i], t = (u - U6[i]) / h, m = (j: number) => (j <= 0 ? (y[1] - y[0]) / (U6[1] - U6[0]) : j >= 5 ? (y[5] - y[4]) / (U6[5] - U6[4]) : (y[j + 1] - y[j - 1]) / (U6[j + 1] - U6[j - 1])), t2 = t * t, t3 = t2 * t;
  return (2 * t3 - 3 * t2 + 1) * y[i] + (t3 - 2 * t2 + t) * h * m(i) + (3 * t2 - 2 * t3) * y[i + 1] + (t3 - t2) * h * m(i + 1);
};

export interface Dis {
  /** 0–27: üst sol 0–6, üst sağ 7–13, alt sol 14–20, alt sağ 21–27 (adamın solu; içten dışa) */ no: number; ust: boolean; yan: 1 | -1; sira: number; tur: Tur; olc: number;
  /** aşınma (boydan), görünen boy (kenardan diş etine), taç boyu */ asin: number; gorunen: number; tac: number;
  s: number; kay: number; /** kenarın ısırma düzleminden köke doğru yüksekliği, mm */ yuk: number; /** köşe yuvarlaklığı çarpanı */ kose: number; /** diş uzayı eksenleri ve kökeni, mm */ X: V3; O: V3; H: V3; p: V3; tohum: number; egik: number; lob: number; /** kesici kenarda eski küçük kırık: yer (x, mm), derinlik, genişlik */ kirik?: V3;
}
/** Ön dişte değme yüzünün boyu (taç boyunun payı): üstte uzun, etin üçgeni kısa kalsın; altta kısa (geniş köpek dişi dile giriyordu). */ export const degme = (d: { ust: boolean; tur: { tepe?: unknown } }): number => (d.tur.tepe ? 0.28 : d.ust ? 0.48 /* hers touch for longer: no gum shows between them in a smile */ : 0.17);
/** Kesit: h mm (kenardan). Yarım genişlik yakın / uzak, dudak ve dil derinliği, üs. */
function kesit(d: Dis, h: number): [number, number, number, number, number] {
  const t = d.tur, k = d.olc, L = t.L * k, H = h + d.asin, u = H / L, yar = t.W * k / 2, c = yar * t.Wc, wi = (j: 0 | 1): number => { const hc = t.hc[j] * L, hs = hc + degme(d) * L /* değen yer nokta değil, uzun bir yüz */, r = t.r[j] * k * d.kose; let w = H > hs ? yar - (yar - c) * Math.min(1.35, (H - hs) / (L - hs)) ** (t.tepe ? 1.7 : d.ust ? 1.45 : 1.15) /* ön diş değme yerinden dibe doğru daralır */ : H > hc ? yar : yar - (t.tepe ? 0.1 * yar : 0.035 * yar) * (1 - H / hc) ** 2; const q = h; if (q < r) w -= r - Math.sqrt(Math.max(0, r * r - (r - q) ** 2)); return Math.max(0.4, w); };
  return [wi(0), wi(1), Math.max(0.35, ara(t.oB, u) * k), Math.max(0.35, ara(t.oL, u) * k), kar(t.n[0], t.n[1], Math.min(1, Math.max(0, u)) ** 0.7)];
}
/** Son `ustYuz`ün azı çukuruna yakınlığı, 0–1. */ let sonOluk = 0;
/** Isıran yüzün yüksekliği (0 tepe; + köke doğru). */
function ustYuz(d: Dis, x: number, o: number, k: AgizKisi): number {
  const t = d.tur; if (!t.tepe) { const w = t.W * d.olc / 2; if (t.sivri) { const xx = x + 0.06 * w, s = 0.62 * CANINE * t.sivri * (1 - 0.45 * k.duz); return Math.sqrt((s * xx) ** 2 + 0.35 + 0.5 * k.duz) - Math.sqrt(0.35 + 0.5 * k.duz); } return d.egik * x + (d.kirik ? d.kirik[1] * Math.exp(-(((x - d.kirik[0]) / d.kirik[2]) ** 4)) : 0) + 0.03 * Math.sin(1.7 * x + d.tohum) + k.duz * (0.05 * Math.sin(1.1 * x + 3.9 * d.tohum) + 0.02 * Math.sin(3.3 * x + 2.3 * d.tohum)) /* aşınmış kenar düz kesik değil */ + (0.28 * (1 - k.duz)) * (x / w) ** 4 * 0.6; }
  const w = t.W * d.olc / 2, b = t.oB[2] * d.olc, eg = t.egim! * (1 - 0.35 * k.duz); let en = 9, en2 = 9; for (const [a, c, h0] of t.tepe) { const dx = x - a * w, dd = Math.hypot(dx, o - c * b), h = h0 * (1 - 0.5 * k.duz) + eg * (Math.sqrt(dd * dd + 0.5 + 0.9 * k.duz) - Math.sqrt(0.5 + 0.9 * k.duz)); if (h < en) { en2 = en; en = h; } else if (h < en2) en2 = h; }
  sonOluk = Math.exp(-(((en2 - en) / 0.42) ** 2)); return Math.min(2.6, en + 0.2 * sonOluk); // yarık: iki tepenin yamaçları kesiştiği yerde sığ oluk
}
/** Diş uzayında işaretli derinlik (mm; > 0 içeride), yalnız taç. */
export function icinde(d: Dis, x: number, o: number, h: number): number {
  if (h < 0 || h > d.gorunen + 1 || Math.abs(x) > d.tur.W * 0.56 || o > d.tur.oB[3] * 1.08 + 0.3 || -o > d.tur.oL[4] * 1.15 + 0.3) return -1; const [a, b, c, e, n] = kesit(d, h), w = x < 0 ? a : b, q = o < 0 ? e : c, F = (Math.abs(x / w) ** n + Math.abs(o / q) ** n) ** (1 / n); return (1 - F) * Math.min(w, q);
}

const don = (d: Dis, x: number, o: number, h: number): V3 => [0, 1, 2].map((a) => d.p[a] + x * d.X[a] + o * d.O[a] + h * d.H[a]) as V3;
/** Baş uzayı → diş uzayı [x, o, h]. */ export const tersi = (d: Dis, p: V3): V3 => { const q = [p[0] - d.p[0], p[1] - d.p[1], p[2] - d.p[2]]; return [d.X, d.O, d.H].map((e) => q[0] * e[0] + q[1] * e[1] + q[2] * e[2]) as V3; };
/** Kabuktan seyrek örnek (çarpışma için). yan: yalnız uzak (+1) / yakın (−1) yüz; seyrek adım. */
export function ornekler(d: Dis, k: AgizKisi, yan = 0): V3[] { const l: V3[] = [], M = yan ? 9 : 36; for (let h = 0.4; h < d.gorunen; h += yan ? 0.9 : 0.55) { const [a, b, c, e, n] = kesit(d, h); for (let i = 0; i < M; i++) { const f = yan ? (yan > 0 ? 0 : Math.PI) + (i / (M - 1) - 0.5) * 2.4 : i / M * 2 * Math.PI, cs = Math.cos(f), sn = Math.sin(f), x = Math.sign(cs) * Math.abs(cs) ** (2 / n) * (cs < 0 ? a : b), o = Math.sign(sn) * Math.abs(sn) ** (2 / n) * (sn < 0 ? e : c); l.push([x, o, h + (h < 3 ? ustYuz(d, x, o, k) * (1 - h / 3) : 0)]); } } return l.map((p) => don(d, ...p)); }
const derin = (P: V3[], q: Dis): number => { let en = -1; for (const v of P) { const [x, o, h] = tersi(q, v); en = Math.max(en, icinde(q, x, o, h)); } return en; };
/** İki dişin en derin iç içeliği (mm; −1: değmiyor). */
export const icIce = (a: Dis, b: Dis, k: AgizKisi): number => Math.max(derin(ornekler(a, k), b), derin(ornekler(b, k), a));

function yerlestir(d: Dis, y: Yay, donme: number, tork: number, yat: number): void {
  const [cx, cz, tx, tz, nx, nz] = y.yer(d.yan * d.s), T: V3 = [tx * d.yan, 0, tz * d.yan], N: V3 = [nx, 0, nz], U: V3 = [0, d.ust ? 1 : -1, 0], c = (g: number) => Math.cos(g * Math.PI / 180), s = (g: number) => Math.sin(g * Math.PI / 180);
  const kat = (a: V3, p: number, b: V3, q: number): V3 => [a[0] * p + b[0] * q, a[1] * p + b[1] * q, a[2] * p + b[2] * q];
  let X = kat(T, c(donme), N, s(donme)), O = kat(N, c(donme), T, -s(donme)), H = U; [O, H] = [kat(O, c(tork), H, s(tork)), kat(H, c(tork), O, -s(tork))]; [X, H] = [kat(X, c(yat), H, -s(yat)), kat(H, c(yat), X, s(yat))]; d.X = X; d.O = O; d.H = H; d.p = [cx + nx * d.kay, y.occ(cz) + U[1] * d.yuk, cz + nz * d.kay];
}
/** Bütün dişler: içten dışa, her diş öncekine değene dek yaklaştırılır (ikiye bölme), sonra aralığı bırakılır. */
export function disler(k: AgizKisi, yaylar: { ust: Yay; alt: Yay }): Dis[] {
  const L: Dis[] = [];
  for (const ust of [true, false]) for (const yan of [1, -1] as const) for (let i = 0; i < 7; i++) {
    const r2 = zar(k.tohum * 57 + (ust ? 0 : 2000) + (yan > 0 ? 0 : 200) + i * 11 + 3) /* dişin kendine özgü payı: ayrı zar, eskilerin sırası bozulmaz */, r = zar(k.tohum * 31 + (ust ? 0 : 1000) + (yan > 0 ? 0 : 100) + i * 7 + 5), tur = (ust ? UST : ALT)[i], on = i < 3, c = ust ? 0.62 : 1, y = ust ? yaylar.ust : yaylar.alt, olc = k.olcek * (1 + (on ? 0.030 : 0.014) * Math.max(-1.8, Math.min(1.8, r.n())));
    // Aşınma: alt kesici ve üst orta kesici çok, azıda tepe düzleşmesi `ustYuz`de.
    const asin = on ? k.asinma * (ust ? [1, 0.85, 1][i] : [0.8, 0.75, 0.95][i]) * (1 + 0.12 * r.n()) : 0.35 * k.asinma, tac = tur.L * olc - asin, d = { no: (ust ? 0 : 14) + (yan > 0 ? 0 : 7) + i, ust, yan, sira: i, tur, olc, asin, tac, gorunen: tac + k.cekilme * (0.55 + 0.5 * r() + (!ust && on ? 0.35 : 0) + (i === 2 ? 0.3 : 0)), s: 0, kay: 0, yuk: (ust ? [0, 0.75, 0.3, 0.55, 0.65, 0.6, 0.6] : [yan > 0 ? 0 : 0.08, yan > 0 ? 0.12 : 0.02, -0.12, 0.1, 0.1, 0, 0])[i] + W * r.n() * (on ? kar(0.05, ust && i === 0 ? 0.07 : 0.10, k.duz) : 0.08) + (ust && on && i ? 0.18 * W * r2() : 0) /* yan kesici ve köpek dişi biraz kısa: kenar düz çizgi değil */, kose: CORNERS * kar(1.65, 1.15, k.duz) * (on ? 1 + 0.35 * W * (r2() - 0.35) : 1), tohum: 10 * r(), egik: kar(0.012, ust ? 0.022 : 0.035, k.duz) * r.n(), lob: 0.006 + 0.014 * r() } as Dis; if (ust && i === 0 && yan === (k.tohum % 2 ? -1 : 1) && k.duz > 0.4) d.kirik = [tur.W * olc * 0.31, 0.07, 0.85];
    // Çapraşma: alt kesicilerde sıra sıra içeri / dışarı; üstte az.
    const cap = i < 2 ? k.capras * (ust ? [0.12, -0.30][i] * (yan > 0 ? 1 : 0.35) : (yan > 0 ? [0.34, -0.46] : [-0.36, 0.20])[i]) : i === 2 ? (ust ? 0.08 : -0.62) - 0.1 * k.capras : ust && i === 3 ? -0.65 : ust && i === 4 ? -0.2 : 0; d.kay = cap + 0.12 * W * r.n() + (on && ust ? 0.24 * W * (r2() - 0.5) + [-0.05, 0.14, 0][i] : 0); const donme = (i < 2 && !ust ? (yan > 0 ? [1.8, -1.5] : [-1.2, 2.0])[i] : i === 0 && ust ? (yan < 0 ? 1.2 : -0.7) /* orta kesiciler dönük */ : i === 1 && ust ? (yan > 0 ? -1.1 : 0.5) : 0.35 * r.n()) * k.donme * c + 0.8 * W * r.n() + (on ? 3.6 * W * (r2() - 0.5) : 0), tork = tur.tork + 1.3 * W * r.n() + (on ? (ust ? -1.5 : 1) * r2() : 0) /* üst ile alt ısırınca birbirine girmesin */, yat = tur.yat + 1.2 * W * r.n() + (on ? (ust ? 2.0 : 1.4) * W * (r2() - 0.5) : 0), koy = (s: number) => { d.s = s; yerlestir(d, y, donme, tork, yat); };
    const once = i ? L[L.length - 1] : yan < 0 ? L.find((q) => q.ust === ust && q.sira === 0)! : null, bos = i === 0 ? (ust ? -0.03 : k.aralik) : ust || i > 2 ? (ust ? -0.03 : 0.01) + (i > 3 ? 0.05 : 0.02) * r() : 0.015 * r();
    if (!once) koy(tur.W * olc / 2 + bos / 2); else { const t = i ? once.s + (once.tur.W + tur.W) / 2 * olc : tur.W * olc / 2; let a = t - 1.6, b = t + 1.0; const O = ornekler(once, k, i ? 1 : -1); for (let j = 0; j < 8; j++) { const m = (a + b) / 2; koy(m); if (derin(O, d) > 0.02 || derin(ornekler(d, k, -1), once) > 0.02) a = m; else b = m; } koy(b + bos + 0.01); } if (on && i < 2) d.egik = -0.92 * d.X[1] / d.H[1] + 0.35 * d.egik; /* kökü yatık dişin de kenarı ağız çizgisine koşut aşınır: orta çizgide basamak ve yana yatık dizi bundandı */ L.push(d);
  } return L;
}

/** Ağ yığını: köşe başına 16 sayı: yer 3 + çene payı, normal 3 + tür, e 4, f 4 (anlamı türe göre; agiz.wgsl). */
export class Yigin {
  private V = new Float32Array(1 << 20); private U = new Uint32Array(1 << 19); n = 0; private m = 0; private az: number[] = [];
  get v(): Float32Array<ArrayBuffer> { return this.V.subarray(0, 16 * this.n) as Float32Array<ArrayBuffer>; } get u(): Uint32Array<ArrayBuffer> { return this.U.subarray(0, this.m) as Uint32Array<ArrayBuffer>; }
  /** Seyrek üçgenler (iki satırda, iki sütunda bir; aynı köşeler): ağız ekranda küçükken. */ get u2(): Uint32Array<ArrayBuffer> { return Uint32Array.from(this.az); }
  /** m × n ızgara; `kapali`: sütunlar halka. Normal köşelerden; `ters` üçgen yönünü çevirir. */
  izgara(m: number, n: number, kapali: boolean, f: (i: number, j: number) => { p: V3; w: number; e: number[]; f: number[] }, tur: number, ters = false): void {
    const b = this.n, K = m * n, J = kapali ? n : n - 1; while (16 * (b + K) > this.V.length) { const q = new Float32Array(2 * this.V.length); q.set(this.V); this.V = q; } while (this.m + 6 * K > this.U.length) { const q = new Uint32Array(2 * this.U.length); q.set(this.U); this.U = q; }
    const V = this.V, U = this.U, N = new Float64Array(3 * K); for (let i = 0; i < m; i++) for (let j = 0; j < n; j++) { const q = f(i, j), o = 16 * (b + i * n + j); V[o] = q.p[0]; V[o + 1] = q.p[1]; V[o + 2] = q.p[2]; V[o + 3] = q.w; V[o + 7] = tur; for (let a = 0; a < 4; a++) { V[o + 8 + a] = q.e[a]; V[o + 12 + a] = q.f[a]; } }
    const uc = (x: number, y: number, z: number) => { const A = 16 * (b + x), B = 16 * (b + y), C = 16 * (b + z), p0 = V[B] - V[A], p1 = V[B + 1] - V[A + 1], p2 = V[B + 2] - V[A + 2], q0 = V[C] - V[A], q1 = V[C + 1] - V[A + 1], q2 = V[C + 2] - V[A + 2], r0 = p1 * q2 - p2 * q1, r1 = p2 * q0 - p0 * q2, r2 = p0 * q1 - p1 * q0; if (r0 * r0 + r1 * r1 + r2 * r2 < 1e-16) return; for (const v of [x, y, z]) { N[3 * v] += r0; N[3 * v + 1] += r1; N[3 * v + 2] += r2; } U[this.m++] = b + x; U[this.m++] = b + y; U[this.m++] = b + z; };
    for (let i = 0; i + 1 < m; i++) for (let j = 0; j < J; j++) { const a = i * n + j, c = i * n + (j + 1) % n, d = a + n, e = c + n; if (ters) { uc(a, c, d); uc(c, e, d); } else { uc(a, d, c); uc(c, d, e); } }
    const sec = (s: number) => { const l: number[] = []; for (let i = 0; i < s - 1; i += 2) l.push(i); l.push(s - 1); return l; }, R = sec(m), S = kapali ? sec(n + 1).map((j) => j % n) : sec(n); for (let i = 0; i + 1 < R.length; i++) for (let j = 0; j + 1 < S.length; j++) { const a = b + R[i] * n + S[j], c = b + R[i] * n + S[j + 1], d = b + R[i + 1] * n + S[j], e = b + R[i + 1] * n + S[j + 1]; if (ters) this.az.push(a, c, d, c, e, d); else this.az.push(a, d, c, c, d, e); }
    for (let i = 0; i < K; i++) { const l = Math.hypot(N[3 * i], N[3 * i + 1], N[3 * i + 2]) || 1, o = 16 * (b + i); V[o + 4] = N[3 * i] / l; V[o + 5] = N[3 * i + 1] / l; V[o + 6] = N[3 * i + 2] / l; } this.n += K;
  }
}
/** Köşe türleri. */ export const TUR = { dis: 0, et: 1, damak: 2, dil: 3, taban: 4, bogaz: 5 } as const;

/** Bir dişin ağı: kök yanından kenara halkalar, sonra ısıran yüz. e = [x payı −1…1, h mm (azının ısıran yüzünde −çukur payı), no, örtme], f = [ısıran yüzde ortaya yakınlık 0–1, taç boyu, görünen boy, değmeye uzaklık mm]. */
export function disAg(Y: Yigin, d: Dis, k: AgizKisi): void {
  const on = !d.tur.tepe, C = on ? 12 : 9, N = 4 * C, rr = on ? 0.2 : 0.55, son = d.gorunen + 1.7, yan = on ? 16 : 10, kap = on ? [0.8, 0.5, 0.2, 0] : [0.93, 0.84, 0.74, 0.63, 0.52, 0.41, 0.3, 0.19, 0.09, 0], hal: { h: number; ic: number; s: number }[] = [];
  for (let i = yan; i >= 1; i--) hal.push({ h: rr + (son - rr) * (i / yan) ** 1.15, ic: 0, s: 1 }); for (const a of [90, 62, 34, 0]) hal.push({ h: rr * (1 - Math.cos(a * Math.PI / 180)), ic: rr * (1 - Math.sin(a * Math.PI / 180)), s: 1 }); for (const s of kap) hal.push({ h: 0, ic: rr, s });
  const yar = d.tur.W * d.olc / 2, H = hal.map(({ h, ic, s }) => { // kesit halkası: çeyrek başına eşit yay boylu C nokta
    const [a, b, c, e, n] = kesit(d, h), pts: [number, number][] = []; for (let q = 0; q < 4; q++) { const M = 24, w = (q === 0 || q === 3 ? b : a) - ic, o = (q < 2 ? c : e) - ic, R: [number, number][] = []; for (let i = 0; i <= M; i++) { const f = (q + i / M) * Math.PI / 2, cs = Math.cos(f), sn = Math.sin(f); R.push([Math.sign(cs) * Math.abs(cs) ** (2 / n) * w, Math.sign(sn) * Math.abs(sn) ** (2 / n) * o]); } const l = [0]; for (let i = 1; i <= M; i++) l.push(l[i - 1] + Math.hypot(R[i][0] - R[i - 1][0], R[i][1] - R[i - 1][1])); let g = 0; for (let i = 0; i < C; i++) { const t = i / C * l[M]; while (g < M - 1 && l[g + 1] < t) g++; const u = (t - l[g]) / (l[g + 1] - l[g] || 1); pts.push([kar(R[g][0], R[g + 1][0], u), kar(R[g][1], R[g + 1][1], u)]); } } return pts.map(([x, o]): [number, number] => [x * s, o * s]); });
  Y.izgara(hal.length, N, true, (i, j) => {
    const { h, s } = hal[i], [x, o0] = H[i][j], dil = on && d.ust ? Math.min(1.3, (d.sira === 2 ? 0.6 : 0.25) * Math.max(0, 0.3 * d.tur.oB[0] * d.olc - o0)) : 0 /* kenar dudak yanında en aşağıda: 2 mm kalın düz tabla köpek dişini küt gösteriyordu */, yuz = ustYuz(d, x, o0, k) + dil, oluk = on || s === 1 ? 0 : sonOluk, xn = x / yar, u = (h + d.asin) / (d.tur.L * d.olc); let o = o0; if (on && o0 > 0 && s === 1 && h > rr) o += d.lob * (Math.cos(xn * 9.6) - 0.4) * Math.max(0, 1 - xn * xn) * (1 - yum(0.45, 0.95, u)) + 0.05 * Math.sin(5 * u + d.tohum) * (1 - xn * xn);
    const hy = h + yuz * (h < 4 ? (1 - h / 4) ** 1.5 : 0) + (on ? 0.16 * k.duz * (1 - s * s) : 0), dc = Math.max(0, yar - Math.abs(x)), p = don(d, x, o, hy), yana = Math.min(1, Math.abs(xn) * 1.3) * (1 - 0.6 * Math.exp(-h / 0.5));
    const ort = kar(1, 1 - (d.ust ? 0.50 : 0.38) * Math.exp(-dc / 0.3), yana ** 2) * kar(0.55, 1, yum(-0.6, 1.3, d.gorunen - h)) * (1 - 0.12 * oluk); return { p, w: d.ust ? 0 : 1, e: [xn, h - oluk, d.no, ort], f: [1 - s, d.tac, d.gorunen, dc] };
  }, TUR.dis, d.yan > 0 === d.ust);
}
