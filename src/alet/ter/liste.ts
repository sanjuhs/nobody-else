/**
 * TER BEZLERİNİN LİSTESİ (saf, kartsız). Kart gözenek düğümlerinden ham bezleri seçer (ter.wgsl `topla`: tekselde en çok bir bez, `payDokusu`nun olasılığıyla); burada her birine değişmez kimliği verilir:
 * akı payı = bölge × log-normal (σ 0,6) × 6 mm'lik gürültü (0,3–3), kuru adalar 0; gecikme, eşik (kaçıncı ısıda uyanır), filme giden pay. Yer yaşla değişmez.
 * Kayıt 2×u32:  x: teksel x 10, y 10, teksel içi yer 6+6 bit ·  y: akı payı 10 (2^(v/64−10), 0 = kuru), gecikme 8 (0,1 sn), film payı 3 (/7; 0 = öncü bez), tohum 4, çocuk 1, yaka 1, eşik 5 (/32)
 */
import { kareAra } from '../../ortak/kare_ara.ts';
import { BOLGELER, type Bolge, type Kafa } from '../../sozlesme/kafa.ts';

export const TN = 1024, PN = 256, ENCOK = 65536, BN = 128;
/** mm³/sn, payı 1 olan bez */ export const AKI = 0.019 / 60, HIZLI = 14, DENGE = 3, NEM = 4e-4, KURU_SN = 42, DAMLA_ENCOK = 6000;
/** Yüzdeki su, mm³: bu aralıkta akı onda birine iner (sel olmasın). */ export const SEL = [900, 1500] as const; /** İlk saniyelerde nem hızlı gelir (deri 2–3 sn'de parlar), sonra dengeye iner. */ export const NEM_ILK = 18;
/** bez/cm², akı (alın 1), başlangıç sn (terin alına vardığı andan), filme giden pay. Yazılmayan bölge terlemez. Boncuğu az olan geniş yerde (çene altı, boyun, yanak) bez seyreltilir, akısı o oranda büyür: liste 5 MB'a sığsın. */
const BOL: Partial<Record<Bolge, readonly [number, number, number, number]>> = {
  alin: [155, 1, 0, 0.42], kasarasi: [120, 0.6, 1.5, 0.5], sakak: [120, 0.7, 3, 0.45], kazayagi: [60, 0.2, 4, 0.4], burunsirti: [80, 0.25, 3, 0.4], burunucu: [155, 0.5, 1.5, 0.4], burunkanadi: [155, 0.5, 1.5, 0.4],
  elmacik: [60, 0.4, 4, 0.6], gozalti: [70, 0.42, 2.5, 0.7], yanak: [60, 0.3, 5, 0.4], oluk: [80, 0.2, 4, 0.4], ustdudakderisi: [30, 0.35, 1, 0.4], cene: [90, 0.5, 4, 0.55], cenealti: [34, 0.65, 5, 0.4], boyun: [12, 0.85, 6, 0.5], kafaderisi: [40, 0.95, 0.5, 1], /* hepsi filme: saç çizgisinin içi ~8. sn'de 20–30 µm, su parçası `islakV`ye 0,4–0,7 yazar */
};
const kis = (x: number, a = 0, b = 1): number => Math.max(a, Math.min(b, x));
const kar3 = (x: number, y: number, z: number): number => { let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(z, 1274126177); h = Math.imul(h ^ (h >>> 13), 1274126177); h ^= h >>> 16; return (h >>> 0) / 4294967296; };
/** Değer gürültüsü, −1…1. */
const gur = (x: number, y: number, z: number): number => { const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z), y3 = (t: number): number => t * t * (3 - 2 * t), u = y3(x - i), v = y3(y - j), w = y3(z - k); let s = 0; for (let c = 0; c < 8; c++) s += (c & 1 ? u : 1 - u) * (c & 2 ? v : 1 - v) * (c & 4 ? w : 1 - w) * kar3(i + (c & 1), j + ((c >> 1) & 1), k + (c >> 2)); return 2 * s - 1; };
const normal = (a: number, b: number): number => Math.sqrt(-2 * Math.log(Math.max(1e-6, a))) * Math.cos(6.2832 * b);

/** Bölge haritası, 256² (1 göz ≈ 1,6 mm). bol: [yoğunluk, akı, başlangıç, film payı]; al: 1024² tekselinin alanı, cm². */
export interface TerHarita { yer: Float32Array; bolge: Int16Array; bol: Float32Array; al: Float32Array; /** kuru adalar: baş uzayı mm, yarıçap */ ada: number[][]; yakaY: number }
export function* terHaritaAdim(K: Kafa, yer: Float32Array): Generator<void, TerHarita, void> {
  const n2 = PN * PN, bolge = new Int16Array(n2).fill(-1), { uv, ucgen: F, konum: P } = K, bol = new Float32Array(4 * n2), al = new Float32Array(n2), alB = BOLGELER.indexOf('alin'), saB = BOLGELER.indexOf('sakak'), kfB = BOLGELER.indexOf('kafaderisi');
  for (let i = 0; i < F.length; i++) { const q = F[i], x = Math.floor(uv[2 * q] * PN), y = Math.floor(uv[2 * q + 1] * PN); if (x >= 0 && y >= 0 && x < PN && y < PN) bolge[y * PN + x] = K.bolge[q]; }
  for (let t = 0; t < 4; t++) { const e = bolge.slice(); for (let o = 0; o < n2; o++) if (bolge[o] < 0 && !Number.isNaN(yer[3 * o])) for (const k of [1, -1, PN, -PN]) if ((bolge[o + k] ?? -1) >= 0) { e[o] = bolge[o + k]; break; } bolge.set(e); yield; }
  // Bölge sınırı ~5 mm'de yumuşar; terlemeyen bölge (dudak, göz altı, kapak, kulak) tam 0 kalır.
  let a = new Float32Array(6 * n2); for (let o = 0; o < n2; o++) { const b = bolge[o]; if (b < 0 || Number.isNaN(yer[3 * o])) continue; a[6 * o + 5] = 1; const p = BOL[BOLGELER[b]]; if (p) a.set(p, 6 * o); a[6 * o + 4] = b === alB || b === saB ? 1 : 0; }
  for (let t = 0; t < 6; t++) { const ad = t & 1 ? PN : 1, c = new Float32Array(6 * n2); for (let o = 0; o < n2; o++) if (o % 8192 === 8191) yield; else if (a[6 * o + 5]) { let w = 0; for (let k = -2; k <= 2; k++) { const q = o + k * ad; if (q < 0 || q >= n2 || !a[6 * q + 5]) continue; w++; for (let e = 0; e < 5; e++) c[6 * o + e] += a[6 * q + e]; } for (let e = 0; e < 5; e++) c[6 * o + e] /= w; c[6 * o + 5] = 1; } a = c; }
  for (let o = 0; o < n2; o++) { const b = bolge[o]; if (b < 0 || !a[6 * o + 5] || !BOL[BOLGELER[b]] || (b === kfB && a[6 * o + 4] < 0.03)) continue; for (let e = 0; e < 4; e++) bol[4 * o + e] = a[6 * o + e]; }
  for (let y = 0; y < PN; y++, yield) for (let x = 0; x < PN; x++) { const o = y * PN + x, f = (q: number, r: number): number[] => [0, 1, 2].map((e) => 100 * (yer[3 * q + e] - yer[3 * r + e])), u = [x < PN - 1 ? f(o + 1, o) : [NaN], x ? f(o, o - 1) : [NaN]].find((v) => !Number.isNaN(v[0])), v = [y < PN - 1 ? f(o + PN, o) : [NaN], y ? f(o, o - PN) : [NaN]].find((w) => !Number.isNaN(w[0])); if (u && v) al[o] = kis(Math.hypot(u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]) / 16, 0, 0.006); }
  // Alında kuru adalar: yerleri sabit, 5–9 mm çaplı, aralarında ≥ 14 mm.
  const aln: number[] = []; for (let o = 0; o < n2; o++) if (bolge[o] === alB && !Number.isNaN(yer[3 * o]) && bol[4 * o] > 140) aln.push(o); const ada: number[][] = []; for (let d = 0; d < 400 && ada.length < 6 && aln.length; d++) { const o = aln[Math.floor(kar3(d, 11, 5) * aln.length)], p = [0, 1, 2].map((e) => 1000 * yer[3 * o + e]); if (ada.every((q) => Math.hypot(q[0] - p[0], q[1] - p[1], q[2] - p[2]) > 14)) ada.push([...p, 3.6 + 2 * kar3(d, 3, 9)]); }
  const ty = K.nokta.tiroid !== undefined ? 1000 * P[3 * K.nokta.tiroid + 1] : -95; return { yer, bolge, bol, al, ada, yakaY: ty - 18 };
}
/** `topla`nın olasılığı: tekselde bez olma payı, 0–1 (rgba8, r). */
export function payDokusu(H: TerHarita, kat = 1): Uint8Array<ArrayBuffer> { const v = new Uint8Array(4 * PN * PN); for (let o = 0; o < PN * PN; o++) v[4 * o] = Math.round(255 * kis(kat * H.bol[4 * o] * H.al[o])); return v; }
/** Kartın `topla`sının işlemci eşi (düğümsüz): sınama için. */
export function hamYap(pay: Uint8Array, tohum = 1): Uint32Array<ArrayBuffer> { const L: number[] = []; for (let by = 0; by < BN; by++) for (let bx = 0; bx < BN; bx++) for (let c = 0; c < 64; c++) { const x = bx * 8 + (c & 7), y = by * 8 + (c >> 3); if (kar3(x, y, tohum) * 255 < pay[4 * ((y >> 2) * PN + (x >> 2))]) L.push((x | (y << 10) | (Math.floor(64 * kar3(x, y, tohum + 1)) << 20) | (Math.floor(64 * kar3(x, y, tohum + 2)) << 26)) >>> 0); } return new Uint32Array(L); }
/** Çocukta terleyen 12 bez: alında 8, burunda 4; aralarında ≥ 9 mm (burunda 5). */
export function cocukBez(H: TerHarita, ham: Uint32Array): Set<number> {
  const s = new Set<number>(), Y: number[][] = [], sec = (b: Bolge[], adet: number, ara: number): void => { const n = BOLGELER, L: number[] = []; for (let i = 0; i < ham.length; i++) { const o = (((ham[i] >>> 10) & 1023) >> 2) * PN + ((ham[i] & 1023) >> 2); if (H.bolge[o] >= 0 && b.includes(n[H.bolge[o]]) && H.bol[4 * o + 1] > 0.45) L.push(i); } let m = 0; for (let d = 0; d < 600 && m < adet && L.length; d++) { const i = L[Math.floor(kar3(d, 77, adet) * L.length)], o = (((ham[i] >>> 10) & 1023) >> 2) * PN + ((ham[i] & 1023) >> 2), p = [0, 1, 2].map((e) => 1000 * H.yer[3 * o + e]); if (Y.some((q) => Math.hypot(q[0] - p[0], q[1] - p[1], q[2] - p[2]) < ara)) continue; Y.push(p); s.add(i); m++; } };
  sec(['alin'], 8, 9); sec(['burunucu', 'burunkanadi'], 4, 5); return s;
}
/** ÖNCÜ BEZLER: gözle seçilen boncuklar bunlardan doğar (akısı ötekilerin 20–60 katı); 65 bin eş hızlı bez ev uzaklığında görünmüyordu. En az aralık, mm; bölgenin yanında yoksa öncüsü yoktur. Eşit aralık yok: `obek` 5–12 mm'lik öbekleri sıklaştırır, aralarını boşaltır; öncelik sırasıyla seçilir, yakınında seçilmiş varsa atlanır. */
/** 0,55 (öbeğin içi) … 1,8 (kıyısı) kat aralık; 0: hiç yok (derinin yarısından çoğu mat, boncuksuz kalır). ek: saç çizgisinin altında öbek çoğalır. */ const obek = (p: number[], ek = 0): number => { const g = gur(p[0] / 8 + 21, p[1] / 8, p[2] / 8) + 0.55 * gur(p[0] / 3.4, p[1] / 3.4 + 70, p[2] / 3.4); const h = g + ek; return h < 0.02 ? 0 : kis(1.8 * Math.exp(-2 * h), 0.55, 1.8); };
const ARA: Partial<Record<Bolge, number>> = { alin: 7, kasarasi: 6, sakak: 6.5, burunsirti: 4.5, burunucu: 4, burunkanadi: 4, ustdudakderisi: 2.6, cene: 3.4, oluk: 5, elmacik: 5, gozalti: 4, kazayagi: 5, yanak: 7, cenealti: 6, boyun: 8 };
/** Öbeğin azı çoğu: damla alnın köşesinde, saçın dibinde, üst dudakta ve çenede toplanır; alnın ortası neredeyse boş (ıslaklığını film söyler). */ const EK: Partial<Record<Bolge, number>> = { alin: -0.22, burunsirti: -0.1, ustdudakderisi: 0.1, cene: 0.12, yanak: -0.12, elmacik: -0.1 };
/** Öncünün akı payı boyundan gelir (0–1): 2^(4,8·boy − 0,5); kart boncuğun durduğu hacmi aynı paydan bulur (ter.wgsl `sinir`), mm³. */ export const oncuPay = (boy: number): number => 2 ** (4.8 * boy - 0.5), oncuTavan = (kod: number): number => Math.exp(-5 + 5.4 * kis((kod / 64 - 9.5) / 4.8) ** 1.3);
export const alacaKat = (p: number[]): number => kis(Math.exp(1.9 * gur(p[0] / 6, p[1] / 6 + 40, p[2] / 6) + 0.5 * gur(p[0] / 2.6 + 9, p[1] / 2.6, p[2] / 2.6)), 0.3, 3);
const bezYeri = (H: TerHarita, a: number): number[] => { const x = a & 1023, y = (a >>> 10) & 1023, o = (y >> 2) * PN + (x >> 2); return [1000 * H.yer[3 * o] + ((x & 3) - 1.5) * 0.4, 1000 * H.yer[3 * o + 1] - ((y & 3) - 1.5) * 0.4, 1000 * H.yer[3 * o + 2]]; };
/** Saç çizgisine yakınlık: 1 (bitişik) … 0 (13 mm ve ötesi). */ function sacYakin(H: TerHarita): Float32Array { const n2 = PN * PN, k = new Float32Array(n2), kf = BOLGELER.indexOf('kafaderisi'); let on: number[] = []; for (let o = 0; o < n2; o++) if (H.bolge[o] === kf) { k[o] = 1; on.push(o); } for (let a = 1; a <= 8; a++) { const y: number[] = []; for (const o of on) for (const d of [1, -1, PN, -PN]) { const q = o + d; if (q >= 0 && q < n2 && k[q] === 0 && H.bolge[q] >= 0) { k[q] = 1 - a / 9; y.push(q); } } on = y; } return k; }
export function* oncuAdim(H: TerHarita, ham: Uint32Array): Generator<void, Uint8Array, void> {
  const n = ham.length, s = new Uint8Array(n), sira = new Uint32Array(n), on = new Float32Array(n), G = new Map<number, number[]>(), GOZ = 12, sacta = sacYakin(H), dolu = new Uint8Array(PN * PN) /* seyrek ızgarada (`terH`in alt 256 satırı) göz başına bir öncü */, an = (i: number, j: number, k: number): number => (i + 512) * 1048576 + (j + 512) * 1024 + k + 512; for (let i = 0; i < n; i++) { sira[i] = i; on[i] = kar3(ham[i] & 1023, (ham[i] >>> 10) & 1023, 4242); } yield; sira.sort((a, b) => on[a] - on[b]); yield;
  for (let u = 0; u < n; u++) { if (u % 1024 === 1023) yield; const i = sira[u], a = ham[i], o = (((a >>> 10) & 1023) >> 2) * PN + ((a & 1023) >> 2), ara = ARA[BOLGELER[H.bolge[o]]]; if (!ara || !(H.bol[4 * o + 1] > 0) || dolu[o]) continue; const p = bezYeri(H, a), ob = obek(p, 0.65 * sacta[o] * kis((Math.abs(p[0]) - 14) / 20, 0.15) + (EK[BOLGELER[H.bolge[o]]] ?? 0)), d = Math.min(GOZ, ara * ob * (1 - 0.35 * sacta[o])); if (!ob) continue; const c = p.map((v) => Math.floor(v / GOZ)); let yakin = false; for (let q = 0; q < 27 && !yakin; q++) for (const w of G.get(an(c[0] + (q % 3) - 1, c[1] + (Math.floor(q / 3) % 3) - 1, c[2] + Math.floor(q / 9) - 1)) ?? []) { const t = bezYeri(H, ham[w]); if (Math.hypot(t[0] - p[0], t[1] - p[1], t[2] - p[2]) < d) { yakin = true; break; } } if (yakin) continue; const key = an(c[0], c[1], c[2]), L = G.get(key); if (L) L.push(i); else G.set(key, [i]); s[i] = 1; dolu[o] = 1; }
  return s;
}
export const payCoz = (y: number): number => ((y & 1023) ? 2 ** ((y & 1023) / 64 - 10) : 0);
export function* listeAdim(H: TerHarita, ham: Uint32Array): Generator<void, Uint32Array<ArrayBuffer>, void> {
  const n = ham.length, L = new Uint32Array(2 * n), coc = cocukBez(H, ham), sacta = sacYakin(H), onc = yield* oncuAdim(H, ham); yield;
  for (let i = 0; i < n; i++) {
    if (i % 1024 === 1023) yield;
    const a = ham[i], x = a & 1023, y = (a >>> 10) & 1023, o = (y >> 2) * PN + (x >> 2), dx = ((x & 3) - 1.5) * 0.4, dy = ((y & 3) - 1.5) * 0.4, p = [1000 * H.yer[3 * o] + dx, 1000 * H.yer[3 * o + 1] - dy, 1000 * H.yer[3 * o + 2]], [, aki, bas, film] = H.bol.subarray(4 * o, 4 * o + 4), r = (s: number): number => kar3(x, y, 900 + s), k = coc.has(i), boyun = BOLGELER[H.bolge[o]] === 'boyun', yaka = boyun && p[1] < H.yakaY && p[1] > H.yakaY - 45;
    const g2 = gur(p[0] / 2.6 + 9, p[1] / 2.6, p[2] / 2.6), alaca = alacaKat(p), kuru = H.ada.some((q) => Math.hypot(q[0] - p[0], q[1] - p[1], q[2] - p[2]) + 0.9 * g2 < q[3]) || (gur(p[0] / 11 + 60, p[1] / 11, p[2] / 11) < -0.52);
    const lg = Math.exp(0.6 * kis(normal(r(0), r(1)), -2.6, 2.6) - 0.18), ou = onc[i] === 1 && !kuru && !k && !yaka, pay = k ? 1.1 + 0.9 * r(2) : kuru ? 0 : ou ? oncuPay(BOLGELER[H.bolge[o]] === 'alin' ? r(8) ** (1.7 - 1.1 * sacta[o]) : 0.78 * r(8) ** 1.7) /* çoğu 0,5–0,9 mm; saç çizgisinin altında birkaçı 2 mm'yi geçer */ : 0.4 * aki * alaca * lg * (BOLGELER[H.bolge[o]] === 'kafaderisi' && p[1] < 62 ? 0.2 : 1) /* favori az ıslanır: kenar lambasında ak parlıyordu */, gec = k ? 1 + 9 * r(3) : ou ? 0.35 * bas + 2.4 * r(3) ** 1.5 : bas + 1.1 * Math.exp(0.6 * kis(normal(r(4), r(5)), -2, 2.4)) * (1.35 - 0.35 * Math.min(2, alaca)) - 0.35;
    const esik = ou ? 0.09 + 0.87 * r(6) ** 0.7 : kis(0.12 + 0.88 * r(6) ** 0.8 - 0.12 * (alaca - 1), 0, 0.97), v = pay > 0 ? Math.round(kis(64 * (Math.log2(pay) + 10), 1, 1023)) : 0;
    L[2 * i] = a; L[2 * i + 1] = (v | (Math.round(10 * kis(gec, 0, 25.5)) << 10) | ((ou ? 0 : Math.max(1, Math.round(7 * film))) << 18) | (Math.floor(16 * r(7)) << 21) | ((k ? 1 : 0) << 25) | ((yaka ? 1 : 0) << 26) | (Math.floor(32 * esik) << 27)) >>> 0;
  }
  return L;
}
const bitir = <T>(a: Generator<void, T, void>): T => { let r = a.next(); while (!r.done) r = a.next(); return r.value; };
export const terHarita = (K: Kafa, yer: Float32Array): TerHarita => bitir(terHaritaAdim(K, yer)), listeYap = (H: TerHarita, ham: Uint32Array): Uint32Array<ArrayBuffer> => bitir(listeAdim(H, ham));
/** Canlı yüzü durdurmadan: 4 ms'de bir kareye yer açar. */
export async function canli<T>(a: Generator<void, T, void>): Promise<T> { let t = performance.now(); for (;;) { const r = a.next(); if (r.done) return r.value; if (performance.now() - t > 4) { await kareAra(); t = performance.now(); } } }
