/**
 * ISI HARITASI (UV 256², rgba8; 1 göz ≈ 1,6 mm). r: soğukta kızaran (burun ucu, kulak kenarı 1), g: soğukta solan (alın, boyun, ağız çevresi), b: sıcakta al basan (yanak, kulak 1), a: ter payı (alın, üst dudak, burun ucu 1; göz altı torbası 0,6; dudak ve kapak 0).
 * Tek tip leke olmasın diye sınırlar 12 ve 4 mm'lik gürültüyle kaydırılır, içleri alacalıdır; sıcakta sağ yanak soldan ~%40 az al basar. Gürültü derinin yerinde (mm) durur: yaş değişince leke kaymaz, yalnız alacanın gücü değişir (çocukta düz, 90'da belirgin).
 */
import { kareAra } from '../../ortak/kare_ara.ts';
import { BOLGELER, type Bolge, type Kafa } from '../../sozlesme/kafa.ts';
import { cocukPay } from '../tur.ts';

export const HN = 256;
/** [solma, al, ter]: geniş yumuşar (σ ≈ 8 mm); yazılmayan bölge çevresinin değerini alır. */
const PAY: Partial<Record<Bolge, readonly [number, number, number]>> = {
  alin: [1, 0.2, 1], kasarasi: [0.8, 0.2, 0.9], sakak: [0.7, 0.2, 0.8], kazayagi: [0.4, 0.4, 0.35], burunsirti: [0.3, 0.5, 0.7], burunucu: [0, 0.75, 1], burunkanadi: [0, 0.8, 0.8], elmacik: [0.2, 0.8, 0.5], yanak: [0.3, 0.72, 0.5], oluk: [0.5, 0.5, 0.45],
  ustdudakderisi: [0.95, 0.15, 1], cene: [0.6, 0.15, 0.8], cenealti: [0.85, 0.22, 0.5], boyun: [1, 0.3, 0.45] /* al: sıcakta yüz kızarırken boyun soluk kalıyor, çene altında renk kesiliyordu */, kafaderisi: [0.5, 0.2, 0.6], govde: [0.6, 0.05, 0.3],
};
/** İnce sınırlı yerler (σ ≈ 4 mm), öbürünün üstüne biner. */
const INCE: Partial<Record<Bolge, readonly [number, number, number]>> = { dudak: [0.6, 0.3, 0], gozalti: [0.4, 0.62, 0.6], kapak: [0.4, 0.45, 0], kulak: [0, 1, 0] };
const kis = (x: number, a: number, b: number): number => Math.max(a, Math.min(b, x)), yum = (a: number, b: number, x: number): number => { const t = kis((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const kar = (x: number, y: number, z: number): number => { let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(z, 1274126177); h = Math.imul(h ^ (h >>> 13), 1274126177); h ^= h >>> 16; return ((h >>> 0) / 4294967295) * 2 - 1; };
/** Değer gürültüsü, −1…1 (tepe ~0,8). */
const gurultu = (x: number, y: number, z: number): number => { const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z), a = x - i, b = y - j, c = z - k, u = a * a * (3 - 2 * a), v = b * b * (3 - 2 * b), w = c * c * (3 - 2 * c), e = (q: number, s: number): number => { const p = kar(i, q, s); return p + (kar(i + 1, q, s) - p) * u; }, f = (s: number): number => { const p = e(j, s); return p + (e(j + 1, s) - p) * v; }, g = f(k); return g + (f(k + 1) - g) * w; };

export interface IsiHarita { /** yaşa göre rgba8, 256² (~2 ms) */ yap(yas: number): Uint8Array<ArrayBuffer>; /** gözün derideki yeri, m (sınama); boş gözde NaN */ yer: Float32Array }
/** Parça parça kurar: her `yield`de kare çizilebilir (parça ≤ ~4 ms). */
export function* isiHaritaAdim(K: Kafa): Generator<void, IsiHarita, void> {
  const n2 = HN * HN, yer = new Float32Array(3 * n2).fill(NaN), bol = new Int16Array(n2).fill(-1), iyi = new Float32Array(n2).fill(-9), { uv, ucgen: F, konum: P } = K;
  for (let i = 0; i < F.length; i += 3) { // köşe değerlerinden UV'ye; kenarda bir göz taşar
    if (i % 36864 === 36861) yield; const q0 = F[i], q1 = F[i + 1], q2 = F[i + 2], ax = uv[2 * q0] * HN - 0.5, ay = uv[2 * q0 + 1] * HN - 0.5, bx = uv[2 * q1] * HN - 0.5, by = uv[2 * q1 + 1] * HN - 0.5, cx = uv[2 * q2] * HN - 0.5, cy = uv[2 * q2 + 1] * HN - 0.5, d = (bx - ax) * (cy - ay) - (by - ay) * (cx - ax); if (Math.abs(d) < 1e-9) continue;
    for (let y = Math.max(0, Math.floor(Math.min(ay, by, cy))); y <= Math.min(HN - 1, Math.ceil(Math.max(ay, by, cy))); y++) for (let x = Math.max(0, Math.floor(Math.min(ax, bx, cx))); x <= Math.min(HN - 1, Math.ceil(Math.max(ax, bx, cx))); x++) {
      const a = ((bx - x) * (cy - y) - (by - y) * (cx - x)) / d, b = ((cx - x) * (ay - y) - (cy - y) * (ax - x)) / d, c = 1 - a - b, en = Math.min(a, b, c), o = y * HN + x; if (en < -1.5 || en <= iyi[o]) continue; iyi[o] = Math.min(en, 0); // en içteki üçgen
      const s0 = kis(a, 0, 1), s1 = kis(b, 0, 1), s2 = kis(c, 0, 1), t = s0 + s1 + s2; for (let e = 0; e < 3; e++) yer[3 * o + e] = (s0 * P[3 * q0 + e] + s1 * P[3 * q1 + e] + s2 * P[3 * q2 + e]) / t; bol[o] = K.bolge[a > b && a > c ? q0 : b > c ? q1 : q2];
    }
  }
  yield; const ici = BOLGELER.map((b) => b.endsWith('ici')), dolu = Uint8Array.from(bol, (b) => (b >= 0 && !ici[b] ? 1 : 0));
  /** Katkılı bulanıklık: `kat` tur, yarıçap `R` göz; ağırlıksız göz çevresinden dolar. [x·w ×3, w] */
  const yay = function* (tablo: typeof PAY, kat: number, R: number): Generator<void, Float32Array, void> {
    let a = new Float32Array(4 * n2); for (let o = 0; o < n2; o++) { const p = dolu[o] ? tablo[BOLGELER[bol[o]]] : undefined; if (p) { a[4 * o] = p[0]; a[4 * o + 1] = p[1]; a[4 * o + 2] = p[2]; a[4 * o + 3] = 1; } }
    for (let t = 0; t < 2 * kat; t++) { const adim = t & 1 ? HN : 1, b = new Float32Array(4 * n2); for (let s = 0; s < HN; s++) { const o0 = t & 1 ? s : s * HN, k = [0, 0, 0, 0]; let say = 0; for (let j = -R; j < HN; j++) { const gir = j + R, cik = j - R - 1; if (gir < HN) { const q = o0 + gir * adim; if (dolu[q]) { say++; for (let e = 0; e < 4; e++) k[e] += a[4 * q + e]; } } if (cik >= 0) { const q = o0 + cik * adim; if (dolu[q]) { say--; for (let e = 0; e < 4; e++) k[e] -= a[4 * q + e]; } } if (j < 0) continue; const o = o0 + j * adim; if (dolu[o] && say > 0) for (let e = 0; e < 4; e++) b[4 * o + e] = k[e] / say; } } a = b; if (t % 3 === 2) yield; } return a;
  };
  const genis = yield* yay(PAY, 5, 3), ince = yield* yay(INCE, 3, 2);
  const N = (ad: string): number[] => [0, 1, 2].map((e) => 1000 * P[3 * K.nokta[ad] + e]), uc = N('prn'), ustu = N('supratip'), kanat = [N('al_L'), N('al_R')], pg = N('pg'), konka = [N('k_konka_L'), N('k_konka_R')], tepe = [N('elmacik_L'), N('elmacik_R')], alti = [N('yanak_tepe_L'), N('yanak_tepe_R')], KUL = BOLGELER.indexOf('kulak'), uzak = (p: number[], q: number[]): number => Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]);
  // Yanağın al yeri: elmacıkla yanak tepesinin arası, biraz dışta; iki yan birebir eş değil.
  const yanakM = [0, 1].map((s) => { const t = tepe[s], a = alti[s], y = s ? -1 : 1; return [0.5 * (t[0] + a[0]) + y * (s ? 3 : 5), 0.5 * (t[1] + a[1]) - (s ? 2 : 0), 0.5 * (t[2] + a[2]) - 3]; });
  const tersiz = BOLGELER.map((b) => b === 'dudak'), taban = new Float32Array(4 * n2), n12 = new Float32Array(n2), n4 = new Float32Array(n2);
  for (let o = 0; o < n2; o++) {
    if (o % 8192 === 8191) yield; if (!dolu[o]) continue; const p = [1000 * yer[3 * o], 1000 * yer[3 * o + 1], 1000 * yer[3 * o + 2]], g12 = (n12[o] = gurultu(p[0] / 12 + 7, p[1] / 12, p[2] / 12)), g4 = (n4[o] = gurultu(p[0] / 4, p[1] / 4 + 31, p[2] / 4)), h12 = gurultu(p[1] / 12 + 3, p[0] / 12, p[2] / 12 + 5);
    const oku = (T: Float32Array, k: number): number[] => { const X = kis((o % HN) + k * (3 * g12 + 1.2 * g4), 0, HN - 1.001), Y = kis(Math.floor(o / HN) + k * (3 * h12 - 1.2 * g4), 0, HN - 1.001), x1 = Math.floor(X), y1 = Math.floor(Y), v = [0, 0, 0, 0]; let w = 0; for (let c = 0; c < 4; c++) { const q = (y1 + (c >> 1)) * HN + x1 + (c & 1); if (!dolu[q]) continue; const a = (c & 1 ? X - x1 : 1 - X + x1) * (c >> 1 ? Y - y1 : 1 - Y + y1); w += a; for (let e = 0; e < 4; e++) v[e] += a * T[4 * q + e]; } return w > 1e-3 ? v.map((x) => x / w) : [...T.subarray(4 * o, 4 * o + 4)]; };
    const G = oku(genis, 1), I = oku(ince, 0.35), wI = I[3], v = [0, 1, 2].map((e) => (G[3] > 1e-3 ? G[e] / G[3] : 0) * (1 - wI) + I[e]); // sınır ~5 mm'ye dek kayar
    const kay = 3.2 * g12 + 1.4 * g4, s = p[0] > 0 ? 0 : 1, m = yanakM[s], dY = Math.hypot((p[0] - m[0]) / 1.05, (p[1] - m[1]) / 0.85, (p[2] - m[2]) / 1.25) + 1.5 * kay, kul = bol[o] === KUL;
    const burun = Math.max(1 - yum(17, 36, uzak(p, uc) + kay), 0.75 * (1 - yum(9, 24, uzak(p, ustu) + kay)), 0.8 * (1 - yum(8, 26, uzak(p, kanat[s]) + 0.7 * kay))), yanak = 0.58 * (s ? 0.85 : 1) * (1 - yum(10, 55, dY)) /* geniş ve yumuşak: 14–40 mm yuvarlak allık gibi duruyordu */, cene = 0.25 * (1 - yum(8, 22, uzak(p, pg) + kay)), r = kul ? 0.4 + 0.6 * yum(13, 24, uzak(p, konka[s]) + 0.5 * kay) : Math.max(burun, yanak, cene) * yum(-15, 25, p[2]);
    const al = (1 - yum(14, 44, dY)) * yum(5, 30, p[2]), yan = 1 - 0.4 * s * (1 - yum(30, 60, dY)); /* sağ yanak ana ışığın altında: aynı kan orada iki kat kızıl görünür (film: a* +6,5, hedef resim +3…4,5; sol +3,6) */ taban[4 * o] = r * (1 - 0.4 * Math.min(1, kul ? 0 : wI)); taban[4 * o + 1] = v[0] * (1 - 0.85 * Math.min(1, r / 0.6)); taban[4 * o + 2] = kul ? v[1] : yan * (v[1] + (1 - v[1]) * al * (1 - 0.5 * wI)); taban[4 * o + 3] = tersiz[bol[o]] ? 0 : v[2];
  }
  const tas = (v: Uint8Array): void => { let d = dolu; for (let t = 0; t < 2; t++) { const e = d.slice(); for (let o = 0; o < n2; o++) if (!d[o]) for (const k of [1, -1, HN, -HN]) if (d[o + k]) { for (let c = 0; c < 4; c++) v[4 * o + c] = v[4 * (o + k) + c]; e[o] = 1; break; } d = e; } }; // adanın dışına iki göz taşar: doğrusal okuma kenarda 0'a karışmaz
  return {
    yer, yap(yas) {
      const c8 = cocukPay(yas), guc = yas < 24 ? 0.55 + 0.45 * yum(8, 24, yas) : 1 + 0.5 * yum(58, 90, yas), v = new Uint8Array(4 * n2);
      for (let o = 0; o < n2; o++) { if (!dolu[o]) continue; const a = guc * (0.18 * n12[o] + 0.14 * n4[o]); for (let c = 0; c < 4; c++) { const x = c ? taban[4 * o + c] : Math.max(0, taban[4 * o] - 1.7 * c8 * taban[4 * o + 1]); /* çocuk solmaz: erişkinde solmanın götürdüğü kızarma onda da düşülür (1,7: 5°'de solma tam, kızarma 0,28; solma payı 0,6), yoksa çenesi ve göz altı erişkinden çok kızarır */ /* kızaran yerin ortası dolu kalır, alaca kenara ve ara tona biner */ v[4 * o + c] = Math.round(255 * kis(x * (1 + a * (c === 0 || c === 2 ? 1 - 0.7 * x * x : 1)), 0, 1)); } } tas(v); return v;
    },
  };
}
export const isiHarita = (K: Kafa): IsiHarita => { const a = isiHaritaAdim(K); let r = a.next(); while (!r.done) r = a.next(); return r.value; };
/** Canlı yüzü durdurmadan: 4 ms'de bir kareye yer açar. */
export async function isiHaritaCanli(K: Kafa): Promise<IsiHarita> { const a = isiHaritaAdim(K); let t = performance.now(); for (;;) { const r = a.next(); if (r.done) return r.value; if (performance.now() - t > 4) { await kareAra(); t = performance.now(); } } }
