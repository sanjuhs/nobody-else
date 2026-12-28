/**
 * Kil darbeleri: noktayı kendi dikmesi boyunca iter. Her darbe bir veri satırı; iki yan ayrı ayrı, küçük sapmayla (ayna yüz olmasın). mm.
 * Hesap nokta başınadır (`darbeKayma`): ağdan bağımsız, hangi ağa uygulansa aynı yüzey çıkar.
 */
import { egri, gecis, Y, yol } from './sdf.ts';
import { ADAM } from './adam.ts';
import { yuzeyDeger } from './alan.ts';
import type { Kisi } from './kisi.ts';
import { normaller, type Ag } from './ag.ts';

/** Kabartı: merkez, yarıçap (tek ya da x, y, z), yükseklik. yan: 0 orta, 1 iki yan (sol verilir, sağ türetilir). oran: [sol, sağ] çarpanı. */
export type Sisir = { t: 's'; c: number[]; r: number | number[]; mm: number; yan?: 0 | 1; oran?: number[] };
/**
 * Oluk: p = [x, y, z, güç]; dip: derinlik, en: olukun yarı eni, kabart: `ref` yanındaki dolgunluk (dik), cik: dolgunluğun yükselme uzunluğu, sonum: sönme uzunluğu.
 */
export type Oluk = { t: 'o'; p: number[][]; dip: number; en: number; kabart?: number; cik?: number; sonum?: number; ref?: number[]; yan?: 0 | 1; oran?: number[]; bitis?: number };
/** Kırışık: dar dipli deri katlantısı. dip: derinlik, en: dibin yarı eni, sis: iki yandaki derinin kabarması, ara: kabarmanın dipten uzaklığı, titre: çizginin yolundan sapması, ref: sarkan yan (o yamaç dik ve dolgun, öteki yatık). Uçları ve gücü kendiliğinden düzensiz. */
export type Kirisik = { t: 'k'; p: number[][]; dip: number; en: number; sis?: number; ara?: number; titre?: number; ref?: number[]; yan?: 0 | 1; oran?: number[] };
/** Doğal dalga: `boy` mm dalga boylu düzgün rastgele alan, `mm` standart sapma; kutu: merkez + yarıçaplar içinde (yoksa her yerde). */
export type Dalga = { t: 'g'; boy: number; mm: number; c?: number[]; r?: number[] };
/** yas: yaşla büyüme hızı; şiddet 1 + yas·(w(yaş) − w(kendi yaşı)) ile çarpılır, w = ((yaş − 25) / 50)^1,3 (`yas.ts`). Yoksa yaşla değişmez; eksiyse yaşla azalır. */
export type Darbe = (Sisir | Oluk | Kirisik | Dalga) & { yas?: number };
type Vur = { kutu: number[][]; f: (x: number, y: number, z: number) => number };

let tohum = 7; const zar = () => { tohum = (Math.imul(tohum, 1103515245) + 12345) >>> 0; return ((tohum >>> 8) & 0xffff) / 65536 - 0.5; };

/** Maskeye normlu uzaklık; iki yan birlikte. */
const uzakta = ([c, r]: [number[], number[]]) => (X: number, y: number, z: number) => Math.sqrt(((X - c[0]) / r[0]) ** 2 + ((y - c[1]) / r[1]) ** 2 + ((z - c[2]) / r[2]) ** 2);

function dalga(d: Dalga, { maske }: Kisi): Vur {
  // Kafes gürültüsü (Perlin), döndürülmüş eksenlerde; dalga boyu ≈ 1,8 kafes aralığı.
  const T = Uint8Array.from({ length: 512 }, () => 256 * (zar() + 0.5)), k = 1.8 / d.boy, ot = [1, 2, 3].map(() => 100 + 50 * zar()), g = d.mm / 0.27, yum = (t: number) => t * t * t * (t * (6 * t - 15) + 10), egim = (h: number, x: number, y: number, z: number) => { h &= 15; const u = h < 8 ? x : y, v = h < 4 ? y : h === 12 || h === 14 ? x : z; return (h & 1 ? -u : u) + (h & 2 ? -v : v); };
  const gur = (x: number, y: number, z: number) => {
    const X = Math.floor(x), Y = Math.floor(y), Zz = Math.floor(z); x -= X; y -= Y; z -= Zz; const u = yum(x), v = yum(y), w = yum(z); let s = 0;
    for (let i = 0; i < 8; i++) { const a = i & 1, b = i >> 1 & 1, c = i >> 2; s += (a ? u : 1 - u) * (b ? v : 1 - v) * (c ? w : 1 - w) * egim(T[(T[(T[(X + a) & 255] + Y + b) & 255] + Zz + c) & 255], x - a, y - b, z - c); } return s;
  };
  const mg = uzakta(maske.goz), md = uzakta(maske.dudak), mk = uzakta(maske.kulak), { c, r } = d, sinir = c && r ? [0, 1, 2].map((q) => [q ? c[q] - 1.1 * r[q] : -c[q] - 1.1 * r[q], c[q] + 1.1 * r[q]]) : [[-1e9, 1e9], [-1e9, 1e9], [-1e9, 1e9]];
  return { kutu: sinir, f: (x, y, z) => {
    const X = Math.abs(x); let m = 1; if (c && r) { m = 1 - gecis(0.6, 1.1, Math.sqrt(((X - c[0]) / r[0]) ** 2 + ((y - c[1]) / r[1]) ** 2 + ((z - c[2]) / r[2]) ** 2)); if (m === 0) return 0; }
    // Göz, dudak ve kulak çevresinde söner.
    m *= gecis(0.85, 1.3, mg(X, y, z)) * gecis(0.9, 1.3, md(X, y, z)) * gecis(0.8, 1.15, mk(X, y, z));
    return m === 0 ? 0 : g * m * gur(k * (0.8 * x + 0.6 * z) + ot[0], k * (0.36 * x + 0.8 * y - 0.48 * z) + ot[1], k * (-0.48 * x + 0.6 * y + 0.64 * z) + ot[2]);
  } };
}

function sisir(d: Sisir, ayna: number, oran: number): Vur {
  const s = ayna && d.yan ? 0.8 : 0, [a, b, c] = [ayna < 0 ? -d.c[0] : d.c[0], d.c[1], d.c[2]].map((v) => v + s * zar()), r = typeof d.r === 'number' ? [d.r, d.r, d.r] : d.r, [rx, ry, rz] = r.map((v) => 1 / v), mm = oran * d.mm;
  return { kutu: [a, b, c].map((v, k) => [v - 2.45 * r[k], v + 2.45 * r[k]]), f: (x, y, z) => { x = (x - a) * rx; y = (y - b) * ry; z = (z - c) * rz; const q = x * x + y * y + z * z; if (q >= 6) return 0; const u = 1 - q / 6; return mm * Math.exp(-q * 1.2) * u * u; } };
}

function oluk(d: Oluk | Kirisik, ayna: number, oran: number, kisi: Kisi): Vur {
  const s = d.yan ? 0.7 : 0, ref = d.ref && [ayna < 0 ? -d.ref[0] : d.ref[0], d.ref[1], d.ref[2]]; let e = egri(d.p.map((q) => [(ayna < 0 ? -q[0] : q[0]) + s * zar(), q[1] + s * zar(), q[2], q[3] ?? 1]), 8); const m = e.length;
  if (d.t === 'k') {
    // Yol birkaç yavaş dalgayla yanlara kaçar, güç yer yer zayıflar.
    const { dip, en, sis = 0.35 * d.dip, ara = 3 * d.en, titre = 0.35 } = d, faz = [1, 2, 3, 4, 5].map(() => 6.28 * zar()); let L = 0;
    e = e.map((q, i) => { if (i) L += Math.hypot(q[0] - e[i - 1][0], q[1] - e[i - 1][1], q[2] - e[i - 1][2]); const k = titre * (Math.sin(L / 1.9 + faz[0]) * 0.5 + Math.sin(L / 4.3 + faz[1])), a = e[Math.min(m - 1, i + 1)], b = e[Math.max(0, i - 1)], tx = a[0] - b[0], ty = a[1] - b[1], l = Math.hypot(tx, ty, a[2] - b[2]) || 1; return [q[0] - k * ty / l, q[1] + k * tx / l, q[2], Math.max(0, q[3] * (1 + 0.28 * Math.sin(L / 3.1 + faz[2]) + 0.22 * Math.sin(L / 7.3 + faz[3])))]; });
    const uz = Math.max(6 * en, 2.6 * ara), Q = yol(e, uz, false, 3), se = 1 / (en * en), sa = 1 / (ara * ara), S = ref && yanlar(e, ref, kisi);
    return { kutu: kutula(e, uz), f: (x, y0, z) => { if (!Q(x, y0, z)) return 0; const u = Y.d, v = 1 - (u / uz) ** 2, w = Y.w, j = 3 * Y.j, uc = Math.exp(-((Y.tas / 2) ** 2)); let y = 0; if (S) { const a = ((x - e[Y.j][0]) * S[j] + (y0 - e[Y.j][1]) * S[j + 1] + (z - e[Y.j][2]) * S[j + 2]) / en; y = a / Math.sqrt(1 + a * a); } const k = 1 + u * u * se * (1 + 0.6 * y), q = u * u * sa; return oran * w * uc * v * v * (sis * (1 + 0.7 * y) * q * Math.exp(1 - q) - dip / (k * Math.sqrt(k))); } };
  }
  const { dip, en, kabart = 0, cik = 2, sonum = 12, bitis = 5 } = d, uz = Math.max(3 * en, kabart ? 2.6 * sonum : 0), Q = yol(e, uz, false, 3);
  const S = ref && yanlar(e, ref, kisi);
  return { kutu: kutula(e, uz), f: (x, y, z) => {
    if (!Q(x, y, z)) return 0; const u = Y.d, j = Y.j, uc = Math.exp(-((Y.tas / bitis) ** 2)); let h = -dip * Math.exp(-((u / en) ** 2));
    if (S && kabart) { const a = (x - e[j][0]) * S[3 * j] + (y - e[j][1]) * S[3 * j + 1] + (z - e[j][2]) * S[3 * j + 2]; if (a > 0) { const v = u / uz; h += kabart * (1 - Math.exp(-a / cik)) * Math.exp(-((a / sonum) ** 2)) * (1 - v * v) ** 2; } }
    return oran * Y.w * uc * h;
  } };
}
/** Eğrinin her noktasında yüzeye teğet, eğriye dik, `ref` yanına bakan birim yön (dikme eğri boyunca düzgünleştirilir: yan ayrımı sıçramasın). */
function yanlar(e: number[][], ref: number[], kisi: Kisi): Float64Array {
  const m = e.length, S = new Float64Array(3 * m), birim = (t: number[]) => { const l = Math.hypot(...t) || 1; return t.map((v) => v / l); }, dik = e.map((q) => birim(yuzeyDeger(q, kisi).slice(1)));
  for (let i = 0; i < m; i++) { const t = [0, 0, 0]; for (let j = Math.max(0, i - 6); j <= Math.min(m - 1, i + 6); j++) for (let k = 0; k < 3; k++) t[k] += dik[j][k]; const [nx, ny, nz] = birim(t), a = e[Math.min(i, m - 2)], b = e[Math.min(i, m - 2) + 1], T = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], k = birim([ny * T[2] - nz * T[1], nz * T[0] - nx * T[2], nx * T[1] - ny * T[0]]), y = Math.sign(k[0] * (ref[0] - a[0]) + k[1] * (ref[1] - a[1]) + k[2] * (ref[2] - a[2])); S.set(k.map((v) => v * y), 3 * i); }
  return S;
}
const kutula = (e: number[][], uz: number) => [0, 1, 2].map((k) => [Math.min(...e.map((q) => q[k])) - uz, Math.max(...e.map((q) => q[k])) + uz]);

/** Aşamaları hazırlar. Dönen işlev: (nokta, birim dikme) → dikme boyunca kayma (mm). Her aşama bir öncekinin kaydırdığı yerde okunur; dikme aynı kalır. */
export function darbeKur(asamalar: Darbe[][], kisi = ADAM): (x: number, y: number, z: number, nx: number, ny: number, nz: number) => number {
  tohum = 7; const uc = uzakta(kisi.maske.uc), pinar = uzakta(kisi.maske.pinar), H = 5, o = [-185, -260, -135], n = [74, 80, 56];
  const kat = asamalar.map((darbeler) => ({ hucre: new Array<Vur[] | undefined>(n[0] * n[1] * n[2]).fill(undefined), vur: darbeler.flatMap((d): Vur[] => (d.t === 'g' ? [dalga(d, kisi)] : d.t === 's' ? (d.yan ? [sisir(d, 1, d.oran?.[0] ?? 1), sisir(d, -1, d.oran?.[1] ?? 1)] : [sisir(d, 0, 1)]) : d.yan ? [oluk(d, 1, d.oran?.[0] ?? 1, kisi), oluk(d, -1, d.oran?.[1] ?? 1, kisi)] : [oluk(d, 0, 1, kisi)])) }));
  return (x, y, z, nx, ny, nz) => {
    // Burun ucu, burun delikleri ve göz pınarı darbe dışı.
    const X = Math.abs(x), m = gecis(0.9, 1.25, uc(X, y, z)) * gecis(0.8, 1.4, pinar(X, y, z)); if (m === 0) return 0; let t = 0;
    for (const { hucre, vur } of kat) {
      const a = x + t * nx, b = y + t * ny, c = z + t * nz, i = Math.max(0, Math.min(n[0] - 1, (a - o[0]) / H | 0)), j = Math.max(0, Math.min(n[1] - 1, (b - o[1]) / H | 0)), k = Math.max(0, Math.min(n[2] - 1, (c - o[2]) / H | 0)), q = (k * n[1] + j) * n[0] + i;
      const l = hucre[q] ??= vur.filter(({ kutu }) => [i, j, k].every((v, e) => o[e] + v * H <= kutu[e][1] && o[e] + (v + 1) * H >= kutu[e][0])); let h = 0; for (let e = 0; e < l.length; e++) h += l[e].f(a, b, c); t += m * h;
    }
    return t;
  };
}

/** Bütün darbeleri ağa uygular (yerinde). */
export function yontuVur(ag: Ag, asamalar: Darbe[][], kisi = ADAM) {
  const V = ag.konum, N = normaller(V, ag.ucgen), f = darbeKur(asamalar, kisi);
  for (let i = 0; i < V.length; i += 3) { const h = f(V[i], V[i + 1], V[i + 2], N[i], N[i + 1], N[i + 2]); for (let k = 0; k < 3; k++) V[i + k] += h * N[i + k]; }
}
