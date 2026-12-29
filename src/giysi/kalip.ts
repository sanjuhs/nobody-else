import { HER } from '../person/person.ts';
/**
 * KALIP: giysi = birkaç sayı. Düz kumaş parçaları (ön, arka, yaka bandı) tek ızgaraya döşenir; benzetim bu düz ölçüleri korumaya çalışır, kıvrım oradan çıkar.
 * Izgara: A sütun (boynun çevresi; 0 = adamın sol omuz dikişi, önden dolaşır; NF = sağ omuz dikişi, sonra sırt), R satır (0 = yaka kenarı, YK = yaka dikişi, R−1 = alt uç). mm.
 * Ölçü kaynağı: erkek L tişört dikişten dikişe yaka eni 19,7, ön düşüş 11,1, arka 2,5 cm (yayımlanmış ürün ölçüsü); süprem eğilme direnci 0,0066 gf·cm²/cm → eğilme boyu ~7 mm.
 */
export const A = 160, NF = 96, YK = 4, R = 45, N = A * R, /** HER: down to the waist */ UC = 410; /** ince ızgara: sütun başına 4 */ export const INCE = 4;
export type V2 = [number, number]; export type V3 = [number, number, number];
/** Örgü karosu (orgu.wgsl): sütun (may) eni, sıra boyu, iplik yarıçapı mm; ribana: yan yana düz / ters sütun; kat: bükülü tel sayısı. */
export interface Orgu { en: number; boy: number; ip: number; ribana: number; kat: number; /** iplikteki tel oynaması ve kabarıklık */ tuylu: number }
export interface Kumas {
  ad: string; tohum: number;
  yaka: { /** omuz ucundan ortaya */ yari: number; on: number; arka: number; bant: number; /** yaka kenarının boyu / dikişin boyu: sağ, sol, ön, arka */ boy: [number, number, number, number]; kalin: number; sert: number; /** verilirse yaka kenarı bu kadar harmoniğe iner: dalgasız halka (dik.ts) */ duz?: number };
  /** Kumaşın kalınlığı mm, eğilme payı, dökülmeden önceki kayma ve buruşma (mm) */ kalin: number; sert: number; kay: V3; /** gövdeye göre dönük duruş, derece */ don: number; burus: number; omuzEgim: number; /** giyilmekten bölge bölge esneme: ene, boya, dikişte büzgü (pay) */ esne: V3;
  govde: Orgu; ribana: Orgu;
  /** Doğrusal yansıtma; solma: aşınan yerin çarpanı; benek: iplik renginin oynaması */ renk: V3; solma: number; /** ince buruşuğun payı (1) */ kiris?: number; benek: number; /** kırçılın gücü ve dikişte toplanan katların derinliği (yalnız görünüş; verilmezse yok) */ kircil?: number; kat?: number;
  /** Hav: mm² başına tel, boy mm, çap µm */ hav: { sik: number; boy: number; cap: number; /** boyanmamış açık lif payı */ ak: number }; /** boncuk / cm² */ boncuk: number;
  /** çift iğne dikiş: yaka dikişinden uzaklıklar (mm); boşsa yok */ igne: number[]; iplik: V3;
}
/** TEK TİŞÖRT, her yaşta (24.12: kaydırırken rengi ve yakası değişmesin): rengi person.ts içinde, az giyilmiş, yakası dar ve düz bir halka. */
export const TISORT: Kumas = {
  ad: 'tisort', tohum: 1967, yaka: { yari: 95, on: 101, arka: 26, bant: 14.5, boy: [0.92, 0.92, 0.92, 0.92], kalin: 1.5, sert: 1.2, duz: 4 }, kalin: 0.6, sert: 0.07, kay: [3, 3, -2], don: 1, burus: 0.8, omuzEgim: 23, esne: [0.05, 0.02, 0.03],
  govde: { en: 0.8, boy: 0.6, ip: 0.145, ribana: 0, kat: 1, tuylu: 0.6 }, ribana: { en: 0.72, boy: 0.6, ip: 0.137, ribana: 1, kat: 1, tuylu: 0.6 },
  renk: HER.shirt, solma: 1.15, kiris: 0.35, benek: 0.06, kircil: 0.35, kat: 0.35, hav: { sik: 0.8, boy: 0.7, cap: 13, ak: 0.004 }, boncuk: 0.05, igne: [3, 7.8], iplik: HER.shirt,
};
export const KAZAK: Kumas = {
  ad: 'kazak', tohum: 4411, yaka: { yari: 88, on: 88, arka: 20, bant: 15, boy: [0.89, 0.885, 0.88, 0.86], kalin: 2.4, sert: 0.35 }, kalin: 1.1, sert: 0.05, kay: [3, 0, -2], don: 1, burus: 4, omuzEgim: 16, esne: [0.045, 0.02, 0.03],
  govde: { en: 1.7, boy: 1.25, ip: 0.3, ribana: 0, kat: 2, tuylu: 1 }, ribana: { en: 1.6, boy: 1.25, ip: 0.3, ribana: 1, kat: 2, tuylu: 1 },
  renk: [0.0085, 0.030, 0.0185], solma: 1.25, benek: 0.22, hav: { sik: 7, boy: 1.6, cap: 19, ak: 0.008 }, boncuk: 0.03, igne: [], iplik: [0.0085, 0.030, 0.0185],
};
/** Belirlenimli gürültü. */
export const zar = (t: number) => () => { t = (t + 0x6d2b79f5) | 0; let r = Math.imul(t ^ (t >>> 15), 1 | t); r = (r + Math.imul(r ^ (r >>> 7), 61 | r)) ^ r; return ((r ^ (r >>> 14)) >>> 0) / 4294967296; };
/** Gövde satırının dikişten uzaklığı (mm): yakada sık. */
export const uzak = (j: number): number => { const x = (j - YK) / (R - 1 - YK); return UC * (0.4 * x + 0.6 * x * x); };
export interface Kalip {
  /** Parça köşesi, düz kumaşta mm: [ön / arka][sütun (0..A), satır (YK..R−1)] → x sağa (izleyicinin), y aşağı; köken HPS çizgisinin ortası. */ yer(i: number, j: number, on: boolean): V2;
  /** Yaka dikişi boyunca yol (mm), sütun 0..A */ yol: Float32Array; /** satır j'de sütun aralığı i'nin boyu (yaka) */ yakaBoy(i: number, j: number): number; /** Izgaranın her `st`inci köşesindeki kısıtlar (1, 2, 4); `esne`: giyilme esnemesinin payı. */ kisit(st: number, esne?: number): Kisit;
}
/** Çiftler, düz boy, sertlik (çekme, basma). */ export interface Kisit { ij: Uint16Array; boy: Float32Array; k: Float32Array; kb: Float32Array }
export function kalipKur(K: Kumas, /** satırın dikişten uzaklığı (çocuğunki ayrı) */ uz_: (j: number) => number = uzak): Kalip {
  const { yari, on, arka, bant, boy } = K.yaka, eg = (K.omuzEgim * Math.PI) / 180, PI = Math.PI, NB = A - NF;
  // Yaka oyuğu: ön yarım elips, arka basık; eşit yol aralıklı.
  const egri = (h: number, us: number, n: number) => { const M = 2000, p = (t: number): V2 => [yari * Math.cos(t), h * Math.sin(t) ** us], L = [0]; for (let k = 1; k <= M; k++) { const a = p(((k - 1) / M) * PI), b = p((k / M) * PI); L.push(L[k - 1] + Math.hypot(a[0] - b[0], a[1] - b[1])); } let k = 0; return Array.from({ length: n + 1 }, (_, i) => { const h2 = (i / n) * L[M]; while (k < M - 1 && L[k + 1] < h2) k++; const t = ((k + (h2 - L[k]) / (L[k + 1] - L[k] || 1)) / M) * PI; return { p: p(t), t, L: h2 }; }); };
  const O = egri(on, 1, NF), S = egri(arka, 0.8, NB), yon = (t: number, w: number): V2 => { const d = eg + (PI - 2 * eg) * (w * (t / PI) + (1 - w) * (0.5 - 0.5 * Math.cos(t))); return [Math.cos(d), Math.sin(d)]; };
  const bel: (V2 | undefined)[][] = [[], []], yer = (i: number, j: number, onde: boolean): V2 => (bel[+onde][j * (A + 1) + i] ??= yerAl(i, j, onde)), yerAl = (i: number, j: number, onde: boolean): V2 => { const q = onde ? O[i] : S[A - i], d = yon(q.t, 0.6), r = uz_(j); return [q.p[0] + r * d[0], q.p[1] + r * d[1]]; };
  const yol = new Float32Array(A + 1); for (let i = 0; i < A; i++) { const a = i < NF ? O[i].L : S[A - i].L, b = i < NF ? O[i + 1].L : S[A - i - 1].L; yol[i + 1] = yol[i] + Math.abs(b - a); }
  // Yaka bandı: kenar boyu dört yönde ayrı (esnemiş, bir yanı açık).
  const pay = (i: number) => { const x = i + 0.5, a = x < NF ? (x / NF) * PI : PI + ((x - NF) / NB) * PI, c = Math.cos(a), s = Math.sin(a); return (c > 0 ? boy[1] : boy[0]) * c * c + (s > 0 ? boy[2] : boy[3]) * s * s; };
  const yakaBoy = (i: number, j: number) => { i = ((i % A) + A) % A; return (yol[i + 1] - yol[i]) * (pay(i) + (1 - pay(i)) * (j / YK) ** 1.3); };
  const uz = (a: V2, b: V2) => Math.sqrt((a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2);
  /** Esneme alanı: giyilmiş süprem her yerde aynı boyda değildir (en çok ene uzar), rastgele ama tohumlu; ön ve arka ayrı. */
  const rz = zar(K.tohum + 7), D = Array.from({ length: 14 }, () => { const a = (rz() - 0.5) * 1.6, l = 34 + 50 * rz(); return [Math.cos(a) / l, Math.sin(a) / l, rz() * 2 * PI, 0.6 + 0.8 * rz()]; }), alanAl = (x: number, y: number, o: number) => { let t = 0; for (let c = o; c < o + 7; c++) t += D[c][3] * Math.sin(2 * PI * (D[c][0] * x + D[c][1] * y) + D[c][2]); return Math.max(0, 0.15 + 0.32 * t); };
  const HA = 8, AW = 121, AH = 56, tab = [0, 7].map((o) => { const T = new Float32Array(AW * AH); for (let y = 0; y < AH; y++) for (let x = 0; x < AW; x++) T[y * AW + x] = alanAl((x - 60) * HA, y * HA, o); return T; }), alan = (x: number, y: number, o: number) => { const T = tab[o ? 1 : 0], u = Math.min(AW - 1.001, Math.max(0, x / HA + 60)), v = Math.min(AH - 1.001, Math.max(0, y / HA)), i = Math.floor(u), j = Math.floor(v), a = u - i, b = v - j, k = j * AW + i; return (T[k] * (1 - a) + T[k + 1] * a) * (1 - b) + (T[k + AW] * (1 - a) + T[k + AW + 1] * a) * b; };
  const fazla = (p: V2, q: V2, on: boolean, j: number, es: number) => { if (!es) return 1; const x = (p[0] + q[0]) / 2, y = (p[1] + q[1]) / 2, l = uz(p, q) || 1, ex = Math.abs(p[0] - q[0]) / l, r = uz_(j), a = Math.min(1, r / 25) * alan(x, y, on ? 0 : 7); return 1 + es * (K.esne[0] * a * ex + K.esne[1] * a * (1 - ex) + K.esne[2] * ex * Math.exp(-r / 22)); };
  const kisit = (st: number, es = 1): Kisit => {
    const a = A / st, r = (R - 1) / st + 1, y = YK / st, ij: number[] = [], L: number[] = [], k: number[] = [], kb: number[] = [], ekle = (p: number, q: number, l: number, s: number, t: number) => { ij.push(p, q); L.push(l); k.push(s); kb.push(t); }, no = (i: number, j: number) => ((i + a) % a) + j * a;
    const yk = (i: number, j: number) => { let t = 0; for (let c = 0; c < st; c++) t += yakaBoy(i * st + c, j * st); return t; }, en = (i: number, j: number) => { i = ((i % a) + a) % a; if (j < y) return yk(i, j); const f = i * st < NF, p = yer(i * st, j * st, f), q = yer((i + 1) * st, j * st, f); return uz(p, q) * (j === y ? 1 : fazla(p, q, f, j * st, es)); }, dik = (j: number) => (j < y ? bant / y : uz_((j + 1) * st) - uz_(j * st)), dikE = (i: number, j: number) => { if (j < y) return dik(j); i = (i + a) % a; const f = i * st < NF; return dik(j) * fazla(yer(i * st, j * st, f), yer(i * st, (j + 1) * st, f), f, j * st, es); };
    const kose = (p: V2, q: V2, f: boolean, j: number) => uz(p, q) * fazla(p, q, f, j, es);
    for (let j = 0; j < r; j++) for (let i = 0; i < a; i++) ekle(no(i, j), no(i + 1, j), en(i, j), 1, j < y ? 0.6 : 0.6);
    for (let j = 0; j < r - 1; j++) for (let i = 0; i < a; i++) ekle(no(i, j), no(i, j + 1), dikE(i, j), 1, j < y ? 0.8 : 0.5);
    for (let j = 0; j < r - 1; j++) for (let i = 0; i < a; i++) for (const c of [0, 1]) { // kesme
      const f = i * st < NF, l = j < y ? Math.hypot((yk(i, j) + yk(i, j + 1)) / 2, bant / y) : kose(yer((i + c) * st, j * st, f), yer((i + 1 - c) * st, (j + 1) * st, f), f, j * st); ekle(no(i + c, j), no(i + 1 - c, j + 1), l, j < y ? 0.6 : 0.35, j < y ? 0.4 : 0.1); }
    for (let j = 0; j < r; j++) for (let i = 0; i < a; i++) ekle(no(i - 1, j), no(i + 1, j), en(i - 1, j) + en(i, j), 0, j <= y ? K.yaka.sert : K.sert); // eğilme: yalnız basınca
    for (let j = 1; j < r - 1; j++) for (let i = 0; i < a; i++) ekle(no(i, j - 1), no(i, j + 1), dikE(i, j - 1) + dikE(i, j), 0, j < y ? 0.6 : j === y ? 0.15 : K.sert);
    return { ij: Uint16Array.from(ij), boy: Float32Array.from(L), k: Float32Array.from(k), kb: Float32Array.from(kb) };
  };
  return { yer, yol, yakaBoy, kisit };
}
