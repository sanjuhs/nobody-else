/**
 * YAŞIN KAPAK ÇİZGİSİ (8, 24, 90): açık gözde kapağın küreyle kestiği çizgi, hedef portrenin yakınından mm olarak okundu (yalnız sayı). Yaşın biçimi değişse de
 * çizgi burada tutulur: kenar tablosunun sütun payı (`kapak_oynat.ts` kolon, alt satırın 4. sayısı) o biçimin kenarını hedefe getirir; kapanırken pay söner. 58'de pay sıfır, dal çalışmaz.
 */
import { KAPAK_YAS } from './kisilik.ts';
import { dinlenmePay, halBul, KAPALI, KAPALI_ALT, KAPALI_SON, kolon, SUTUN, YANLAR, type KapakHal, type KapakTablo, type Kurgu, type Yan } from './kapak_oynat.ts';
import { KAPPA } from './bakis.ts';
import { ara, gozDon, kis, yum, yuzeyR, type V3 } from './olcu.ts';
import { PORTRE_BAKIS } from './portre.ts';

/** x: bebekten dışa (−: buruna), mm; y: üst çizgi, alt çizgi. Bebeğin ortasından, ekran düzleminde (olağan portre duruşu). İlk ve son satır iç ve dış köşe. */
const CIZGI: Record<0 | 3, Record<Yan, readonly (readonly [number, number, number])[]>> = {
  0: { L: [[-14.4, -2.5, -2.9], [-12, -1.2, -3.5], [-10, -0.09, -3.65], [-8, 1.03, -4.05], [-6, 2.17, -4.45], [-4, 3, -4.85], [-2, 3.35, -5.15], [0, 3.45, -5.3], [2, 3.35, -5.25], [4, 2.9, -4.95], [6, 2.17, -4.2], [8, 1.08, -3.15], [10, -0.49, -2.25], [11.8, -1.65, -1.65]],
    R: [[-12.4, -2, -2.3], [-11, -0.82, -2.9], [-10, -0.39, -3.15], [-8, 0.88, -3.55], [-6, 2.12, -3.95], [-4, 3.15, -4.45], [-2, 3.65, -4.85], [0, 3.8, -5.05], [2, 3.75, -5.15], [4, 3.4, -4.95], [6, 2.72, -4.4], [8, 1.93, -3.55], [10, 0.66, -2.35], [12, -1.3, -1.3]] },
  3: { L: [[-16, -2.6, -2.9], [-12.4, -1.9, -2.8], [-10, -0.4, -3.0], [-8, 1.1, -3.6], [-6, 2.3, -4.3], [-4, 3.0, -4.9], [-2, 3.3, -5.2], [0, 3.3, -5.25], [2, 3.1, -5.1], [4, 2.5, -4.65], [6, 1.6, -4.0], [8, 0.3, -3.2], [10.9, -2.1, -2.1]],
    R: [[-15.3, -2.9, -3.0], [-14, -2.6, -3.2], [-12, -1.9, -3.55], [-10, -1.2, -3.65], [-8, 0, -3.65], [-6, 1.3, -3.95], [-4, 2.3, -4.5], [-2, 2.75, -5.1], [0, 2.9, -5.4], [2, 2.8, -5.5], [4, 2.45, -5.45], [6, 1.7, -5.0], [8, 0.6, -4.2], [10, -1.0, -2.8], [11.5, -2.05, -2.05]] } };
/** HER lids, corrected until the drawn outline of the eye lay on the one in her front photograph: mm outward from the pupil; upper, lower edge up by, mm. */
const HER_LID: Record<Yan, readonly (readonly [number, number, number])[]> = {
  L: [[-14, -0.34, 0.15], [-12, -1.30, 0.05], [-9.5, -1.45, -0.45], [-7, -0.96, -0.65], [-4.5, -1.70, -0.50], [-2, -2.10, -0.14], [1, -2.20, 0.08], [4, -1.71, 0.15], [7, -1.23, -0.18], [9.5, -1.05, -0.57], [11.5, -1.15, -0.62], [14, -1.30, 0.05]],
  R: [[-14, -0.35, 0.15], [-12, -1.19, 0.05], [-9.5, -1.35, -0.40], [-7, -1.11, -0.20], [-4.5, -0.62, 0.15], [-2, -0.87, 0.22], [1, -1.30, 0.32], [4, -1.31, 0.27], [7, -0.90, 0.06], [9.5, -0.68, -0.69], [11.5, -0.60, -0.42], [14, -0.95, 0.15]] };
const POZ = [5, -7].map((v) => (v * Math.PI) / 180);
/** Baş uzayı → ekran (x sağ, y yukarı): portrenin olağan duruşu, `ek.ts kameraBasta` ile aynı dönme. */
export const ekran = (p: readonly number[]): [number, number] => { const [cx, sx, cy, sy] = [Math.cos(POZ[0]), Math.sin(POZ[0]), Math.cos(POZ[1]), Math.sin(POZ[1])]; return [cy * p[0] - sy * sx * p[1] + sy * cx * p[2], cx * p[1] + sx * p[2]]; };

/** KAPANIŞIN SONU (58 dışı), mm: mimikle yumulan göz yolun %79'unda (8), %86'sında (24) duruyor (huy süzgeci); 8'de kirpiklerin arasında 1,3 mm siyah yarık kalıyordu. İnişin yarısından sonrası hızlanır: %76'da kapaklar değer, sonra üst kenar alt kenarın üstüne en az 0,2 mm biner. Yarım kapalı göz (≤ %50) aynı. */
export const kapanis = (ust: number): number => { const f = ust / KAPALI; return KAPALI * Math.max(0, Math.min(KAPALI_SON[1], f + 0.27 * yum(0.5, 0.76, f) + 0.06 * yum(0.7, 0.8, f)) - f); };
/** 58'DE KAPANIŞIN SONU: yumulan göz sayfada %92'de duruyordu (kirpma 0,92, sol kapak 1 mm açık, katın düzeltmesi 0,85). Yolun %62'sine dek aynı; %90'da kapaklar değer, üst kenar altınkine 0,6 mm biner. */
const sonu58 = (f: number, en: number): number => Math.max(f, Math.min(en, f + 0.17 * yum(0.62, 0.9, f)));
/** Kapanışın sonunda alt kapak hep aynı yerde: mimikle yumulan gözde buruna kayma 0,2 mm, refleks kırpmada 2,4 mm idi; kapalı biçim 2,4 ile çözüldüğünden mimikle kapanınca üst kapak dış köşede 2 mm içeride bitiyor, ucunda dik, siyah bir kesik kalıyordu. `kirp` ≤ 0,62'de aynı. */
const altSon = (h: KapakHal): KapakHal => { const w = yum(0.62, 1, h.kirp ?? 0); return w > 0 ? { ...h, alt: h.alt + w * (KAPALI_ALT[0] - h.alt), altYan: (h.altYan ?? 0) + w * (KAPALI_ALT[1] - (h.altYan ?? 0)) } : h; };
export const hal58 = (h: KapakHal): KapakHal => (h.ust / KAPALI <= 0.62 && (h.kirp ?? 0) <= 0.62 ? { ...h, altGul: 1 } : altSon({ ...h, altGul: 1, ust: KAPALI * sonu58(h.ust / KAPALI, KAPALI_SON[0]), kirp: h.kirp && sonu58(h.kirp, 1) }));
/** O yaşın açık göz payı ve kenarı: `pay` = [üst iniş, alt yükseliş] mm. */
export const yasHal = (h: KapakHal, w: readonly number[], pay: readonly [number, number]): KapakHal => { const D = (T: readonly number[]): number => w.reduce((t, q, i) => t + q * T[i], 0), dudak = D(KAPAK_YAS.dudak), a = 1 - (h.kirp ?? 0), ust = h.ust + (pay[0] - dudak) * a, g = Math.min(1, 5 * (1 - w[2])) /* 42 ve 75 de tam kapanır */, kz = Math.min(1, 1 - a + 0.27 * yum(0.5, 0.76, 1 - a)); return altSon({ ...h, altYay: w[0], altGul: w[2], pinar: D(KAPAK_YAS.pinar), dudak, disKose: D(KAPAK_YAS.disKose), altDudak: D(KAPAK_YAS.altDudak), ust: ust + g * kapanis(ust) + (1 - g) * (KAPALI * sonu58(ust / KAPALI, KAPALI_SON[0]) - ust), /* çevre alanı ve kıvrımın yayı yalnız kapanışın sonunda biner: yarım kapalıda kıvrım zaten düzgün */ kirp: h.kirp && g * kz * yum(0.3, 0.95, kz) + (1 - g) * sonu58(h.kirp, 1), alt: h.alt + pay[1] * a }); };

const orta = (t: ArrayLike<number>): [number, number] => [0, 1].map((a) => 6.3 * [0, 1].reduce((q, g) => q + t[4 * ((g * 4 + a) * SUTUN + 36) + 1], 0)) as [number, number];
/** Yaşın kapak payı [üst iniş, alt yükseliş], mm: alt kenar 58'inkinin yerinde (90'da sarkık), üst kenar `KAPAK_YAS.acik` tutana dek. `kenar58`: 58'in tablosu, `fark`: o yaşın farkı. */
export function kapakPayi(kenar58: Float32Array, fark: Float32Array, y: number): [number, number] {
  const o = orta(kenar58), f = orta(fark), p = [dinlenmePay('L', 1), dinlenmePay('R', 1)], ust0 = (p[0].ust + p[1].ust) / 2, alt0 = (p[0].alt + p[1].alt) / 2, A = o[0] - o[1], a = KAPAK_YAS.sark[y] - f[1], D = (A - alt0) * (1 - ust0 / KAPALI) + KAPAK_YAS.acik[y] - KAPAK_YAS.acik[2]; return [KAPALI * (1 - D / (A + f[0] - f[1] - alt0 - a)) - ust0, a];
}
/** Portre bakışında o gözün duruşu. */
export function portreHal(merkez: V3, yan: Yan): KapakHal { const p = PORTRE_BAKIS.map((v, i) => v - merkez[i]), s = yan === 'L' ? 1 : -1, x = (Math.atan2(p[0], p[2]) * 180) / Math.PI, y = (Math.atan2(p[1], Math.hypot(p[0], p[2])) * 180) / Math.PI; return { ...halBul(1, [x, y], 0, yan), don: gozDon(x + s * KAPPA[0], y + KAPPA[1]) }; }
const egri = (T: readonly (readonly [number, number, number])[], x: number, a: 1 | 2): number => { let i = 0; while (i < T.length - 2 && T[i + 1][0] < x) i++; const g = (k: number): number => { const p = T[Math.max(0, k - 1)], q = T[Math.min(T.length - 1, k + 1)]; return (q[a] - p[a]) / (q[0] - p[0]); }, b = T[i], c = T[i + 1], h = c[0] - b[0], f = kis((x - b[0]) / h), f2 = f * f, f3 = f2 * f; return (2 * f3 - 3 * f2 + 1) * b[a] + (f3 - 2 * f2 + f) * h * g(i) + (3 * f2 - 2 * f3) * c[a] + (f3 - f2) * h * g(i + 1); };

/** Kenar çizgisinin ekrandaki yeri, bebekten mm, dışa artı: [sütun] → [x, üst y, alt y]. `dis`: dıştan bu kadar sütunda görünen kenar hep ön kenardır (`disKose` iç kenarı arkasına saklar; ikisi aynı yükseklikteyken iç kenara atlayınca köşe 2 mm içeride okunuyor, alt kapak kalkıyordu). `T`: bir gözün kenar tablosu. */
export function cizgi(T: Float32Array, h: KapakHal, yan: Yan, dis = 0, /** the lids as they are modelled, not moved at all */ still = false): [number, number, number, number][] {
  const D = still ? new Float32Array(T.length) : kolon({ tablo: T } as Kurgu, h), s = yan === 'L' ? 1 : -1, z = h.don[2], b = ekran(z.map((v) => 10.4 * v)), yer = (q: number): [number, number] => { const l = T[q] + D[q], e = T[q + 1] + D[q + 1], c = Math.cos(e), d = [c * Math.sin(l) * s, Math.sin(e), c * Math.cos(l)], R = yuzeyR(d[0] * z[0] + d[1] * z[1] + d[2] * z[2]) + Math.max(0, T[q + 2]), p = ekran(d.map((v) => R * v)); return [(p[0] - b[0]) * s, p[1] - b[1]]; };
  return Array.from({ length: SUTUN }, (_, j) => { const u = [0, 1].map((r) => yer(4 * (2 * r * SUTUN + j))), a = [0, 1].map((r) => yer(4 * ((2 * r + 1) * SUTUN + j))), on = j > SUTUN - 1 - dis, ui = on || u[0][1] < u[1][1] ? 0 : 1, ai = on || a[0][1] > a[1][1] ? 0 : 1; return [u[ui][0], u[ui][1], a[ai][0], a[ai][1]]; });
}
/** O yaşın kenar tablosunun farkını (`fark`, yerinde değişir) hedef çizgiye getirir; kapanış ve köşeler olduğu gibi kalır. `y`: ağırlık sırası (0: 8, 1: 24, 3: 90). */
export function kenarOturt(kenar58: Float32Array, fark: KapakTablo, y: 0 | 1 | 3, merkez: readonly V3[], pay: readonly [number, number]): void {
  const n = 4 * 4 * SUTUN, w = [0, 1, 2, 3].map((i) => (i === y ? 1 : 0)); YANLAR.forEach((yan, g) => {
    const T = Float32Array.from({ length: n }, (_, i) => kenar58[g * n + i] + fark.kenar[g * n + i]), h = yasHal(portreHal(merkez[g], yan), w, pay), H = CIZGI[y === 1 ? 0 : y][yan], son = SUTUN - 1;
    /* HER (24): her lids are modelled from her own photographs, so the open eye keeps exactly those */
    if (y === 1) { const M = cizgi(T, h, yan, 14, true), tune = HER_LID[yan], add = (x: number, a: number): number => { let i = 0; while (i < tune.length - 2 && tune[i + 1][0] < x) i++; const p = tune[i], q = tune[i + 1]; return ara(p[1 + a], q[1 + a], kis((x - p[0]) / (q[0] - p[0]))); }; for (let tur = 0; tur < 6; tur++) { const C = cizgi(T, h, yan, 14); for (let j = 0; j < SUTUN; j++) for (const a of [0, 1] as const) { const q = 4 * ((2 * a + 1) * SUTUN + j) + 3, k = yum(0, 4, j); T[q] = kis(T[q] + (0.9 * k * (M[j][a ? 3 : 1] + add(M[j][a ? 2 : 0], a) - C[j][a ? 3 : 1])) / 12.4, -0.3 * k, 0.3 * k); } } }
    else for (let tur = 0; tur < 4; tur++) { const C = cizgi(T, h, yan), x0 = Math.min(C[0][0], C[1][0]), x1 = Math.max(C[son][0], C[son - 1][0]), es = (x: number): number => (x < 0 ? (x * H[0][0]) / x0 : (x * H[H.length - 1][0]) / x1);
      for (let j = 0; j < SUTUN; j++) for (const a of [0, 1] as const) { const [x, v] = a ? [C[j][2], C[j][3]] : [C[j][0], C[j][1]], q = 4 * ((2 * a + 1) * SUTUN + j) + 3, ex = es(x), d = egri(H, j > son - 5 ? ara(ex, H[H.length - 1][0], (j - son + 5) / 5) : ex, a ? 2 : 1) - v, k = yum(2, 9, j); T[q] = kis(T[q] + (0.9 * d * k) / 12.4, -0.24 * k, 0.24 * k); }
      /* sütundan sütuna pürüz kalmasın */ for (const a of [0, 1]) { const o = 4 * (2 * a + 1) * SUTUN + 3, B = Array.from({ length: SUTUN }, (_, j) => T[o + 4 * j]); for (let j = 1; j < son; j++) T[o + 4 * j] = ara(B[j], (B[j - 1] + B[j + 1]) / 2, 0.5); }
      /* dış köşede iki kapak birlikte gider: yırtılmaz */ for (let j = son - 5; j <= son; j++) { const u = 4 * (SUTUN + j) + 3, v = 4 * (3 * SUTUN + j) + 3, m = (T[u] + T[v]) / 2, k = yum(5, 0, son - j); T[u] = ara(T[u], m, k); T[v] = ara(T[v], m, k); } }
    /* kenar cetvelle çizilmiş gibi durmasın: 1–3 mm'lik düzensizlik, altta ±0,1, üstte ±0,05 mm */ for (const a of y === 1 ? [] : [0, 1]) for (let j = 0; j < SUTUN; j++) { const x = 12 * T[4 * (a * SUTUN + j)], f = 1.7 * y + 2.9 * g + 4.1 * a; T[4 * ((2 * a + 1) * SUTUN + j) + 3] += ((a ? 0.11 : 0.055) / 12.4) * yum(4, 12, j) * yum(2, 10, son - j) * (0.5 * Math.sin(1.7 * x + f) + 0.35 * Math.sin(3.1 * x + 2.3 * f) + 0.2 * Math.sin(5.1 * x + 3.7 * f)); }
    for (const a of [0, 1]) for (let j = 0; j < SUTUN; j++) { const q = 4 * ((2 * a + 1) * SUTUN + j) + 3; fark.kenar[g * n + q] = T[q] - kenar58[g * n + q]; }
  });
}
/** Üst kapağın iki köşesinin x'i (dışa artı, mm), 58'den farkı: yaşın payları `w` ile (8, 24, 90). Pınarın ve dış köşenin rengi oradan ölçülür. */
export function koseFark(kenar58: Float32Array, fark: readonly KapakTablo[], w: readonly number[], g: 0 | 1): [number, number] { const x = (pay: readonly number[], j: number): number => { const o = 4 * ((g * 4) * SUTUN + j), q = [0, 1, 2].map((a) => fark.reduce((t, f, i) => t + (pay[i] ?? 0) * f.kenar[o + a], kenar58[o + a])); return (11.6 + q[2]) * Math.cos(q[1]) * Math.sin(q[0]); }; return [0, SUTUN - 1].map((j) => x(w, j) - x([], j)) as [number, number]; }
