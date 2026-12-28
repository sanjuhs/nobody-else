/**
 * İFADE KIVRIMLARI: gülüşte burun–ağız oluğu ve kaz ayağı. Kaba ağ (~5 mm) yanağın kaymasını yumuşak yayar, deri ise bir çizgide KATLANIR: yanak eti oluğun üstüne yığılır. Çizginin yeri hedef
 * resimlerin (Gemini portreleri: gul, kahkaha, burus) akışla geri taşınan oluklarından okundu; üçünde de aynı çizgi (±1 mm). Derinlik kasların payıyla büyür, çizim köşesine normal boyunca eklenir.
 */
import { BOLGELER, type Bolge, type Kafa } from '../sozlesme/kafa.ts';
import { yum } from './ag.ts';
import { KARE, alanPay } from './denetim.ts';
import { KASLAR } from './kas.ts';
import { sablonda } from './sablon.ts';

type Cizgi = [number, number, number][];
/** Şablon uzayı, mm, adamın solu (sağ ayna). */
const KAZ: Cizgi[] = [[[50, 18, 75], [57, 23, 71], [65, 29, 64]], [[51, 14, 75], [59, 15, 69], [67, 16, 61]], [[50, 10, 77], [57, 6, 73], [65, 1, 66]]];
/** mm: kaz ayağı. */ const DER = { kaz: 0.8 };
/** GÜLÜŞ YASTIĞI: yanak kalkınca alt kapağın altı dolar, altında iç köşeden dış köşeye TEK yay kırılır (24, 58 ve 8'in hedef gülüşünde aynı yer: bebeğin 9 mm altı). 58 uzayı, mm; çiftler [adamın solu, sağı] (24'ünki gülüş açılınca yerini `cikis.wgsl` gulKat yaylarına bırakır; iki göz altı eş değil; canlı karede düşey kesitle hedefe oturtuldu): `y` yayın ortası (x = 34), `ic`, `dis`: uçlarının yükselişi; `dip`, `yastik`: çukur ve üstündeki dolgunluk; `alt`: çizginin altından başlayan elmacık.
 * Önceki iki torba çizgisi (58) göz altında üst üste kırışık bir yama, gençte kopuk koyu teller bırakıyordu. */
interface Yastik { y: [number, number]; ic: [number, number]; dis: [number, number]; dip: number; yastik: number; alt: number }
const YASTIK: [Yastik, Yastik] = [{ y: [2.4, 0], ic: [4.6, 4], dis: [2.4, 2.6], dip: 1.15, yastik: 0.55, alt: 0.5 }, { y: [3.4, -0.2], ic: [2.8, 2.3], dis: [0.2, 1.3], dip: 1.5, yastik: 1.15, alt: 0.35 }];
function gozAlti(b: Yastik, k: 0 | 1, x: number, y: number): number { // mm
  if (x < 17 || x > 53 || y < -16 || y > 14) return 0; const a = Math.max(0, 34 - x) / 13, c = Math.max(0, x - 34) / 10, e = x < 34 ? (-2 * b.ic[k] * a) / 13 : (2 * b.dis[k] * c) / 10, d = (y - b.y[k] - b.ic[k] * a * a - b.dis[k] * c * c) / Math.hypot(1, e), g = (q: number): number => Math.exp(-q * q);
  return yum(18, 25, x) * (1 - yum(43, 51, x)) * (b.yastik * g((d - 4.2) / 2.3) - b.dip * g(d / (d > 0 ? 1.7 : 1.25)) + b.alt * yum(0.2, 4.5, -d) * g(Math.max(0, -d - 4.5) / 7));
}
/** Çizim köşesinde yastığın yükselmesi, m. Yayın üstü ağda `kapak` bölgesidir: orada kesilince göz altında kopuk, koyu teller kalıyordu. */
const yastikAl = (kafa: Kafa, b: Yastik, i: number): number => (kafa.konum[3 * i + 2] > 0.06 && (BOLGELER[kafa.bolge[i]] === 'kapak' || YER.has(BOLGELER[kafa.bolge[i]])) ? gozAlti(b, kafa.konum[3 * i] > 0 ? 0 : 1, 1000 * Math.abs(kafa.konum[3 * i]), 1000 * kafa.konum[3 * i + 1]) / 1000 : 0);
const YER = new Set<Bolge>(['oluk', 'yanak', 'elmacik', 'ustdudakderisi', 'cene', 'gozalti', 'kazayagi', 'sakak', 'alin']), I = (ad: string): number => KASLAR.findIndex((k) => k.ad === ad), SIRA = ['elmacik_buyuk', 'kanat_kaldiran', 'dudak_kaldiran', 'goz_dis', 'goz_kapak'].map(I);

/** Çizgiye uzaklık (mm, yanak yanı +) ve çizgi boyunca yer (0–1). */
function uzak(c: Cizgi, x: number, y: number, z: number): [number, number] {
  let en = 1e9, s = 0, t = 0; for (let i = 0; i + 1 < c.length; i++) { const [a, b, d] = c[i], u = c[i + 1][0] - a, v = c[i + 1][1] - b, w = c[i + 1][2] - d, q = Math.max(0, Math.min(1, ((x - a) * u + (y - b) * v + (z - d) * w) / (u * u + v * v + w * w))), e = Math.hypot(x - a - q * u, y - b - q * v, z - d - q * w); if (e < en) { en = e; s = Math.sign(-(x - a - q * u) * v + (y - b - q * v) * u); t = (i + q) / (c.length - 1); } } return [en * (s || 1), t];
}
/** Çizim köşesi başına [oluk, kaz ayağı] yükselmesi, m (kas payı 1 iken; dışa +). */
export function kivrimKur(kafa: Kafa, oluk = olukKur(kafa)[0]): Float32Array {
  const n = kafa.konum.length / 3, o = new Float32Array(2 * n), l: number[] = [], P: number[] = []; for (let i = 0; i < n; i++) { const x = Math.abs(kafa.konum[3 * i]), y = kafa.konum[3 * i + 1]; if (x > 0.008 && x < 0.08 && y > -0.085 && y < 0.045 && kafa.konum[3 * i + 2] > 0.045 && YER.has(BOLGELER[kafa.bolge[i]])) { l.push(i); P.push(kafa.konum[3 * i], y, kafa.konum[3 * i + 2]); } }
  for (let i = 0; i < n; i++) o[2 * i] = oluk[i];
  const S = sablonda(kafa, P); l.forEach((v, k) => { const x = Math.abs(S[3 * k]), y = S[3 * k + 1], z = S[3 * k + 2]; let k2 = 0; for (const c of KAZ) { const [q, r] = uzak(c, x, y, z); if (Math.abs(q) < 6) k2 += yum(0, 0.3, r) * (1 - yum(0.55, 1, r)) * (0.45 * Math.exp(-(((Math.abs(q) - 2.6) / 1.3) ** 2)) - Math.exp(-((q / 1.1) ** 2))); } o[2 * v + 1] = (DER.kaz * k2) / 1000; }); for (let i = 0; i < n; i++) o[2 * i + 1] += yastikAl(kafa, YASTIK[0], i) + kazAl(kafa, OKAZ, OK_, i); return o;
}
/** BURUN–DUDAK OLUĞU (58, 90; gençlerinki KAT): burun kanadının TEPESİNDEN köşenin dışından aşağı kıvrılan tek kavis. Yol iki hedef gülüşten (24 ve 58), 58 uzayı (`kafa.konum`), mm.
 * Yer şablona (`sablonda`) TAŞINMAZ: o dönüş komşu köşede birkaç mm atlıyor, oluk buruşuk yamalara bölünüyordu. */
const YOL: Cizgi = [[16.5, -5.5, 97], [18.7, -9.8, 96.3], [22, -17.2, 95.3], [25.8, -23.3, 93.8], [29.5, -31.7, 90.5], [32.6, -39.3, 87.8], [34.8, -46.8, 85.2], [35.9, -53, 84.1], [35.8, -59, 83.8], [34.8, -65, 83.6]];
/** Kesit, mm; çiftler [adamın solu, sağı]. Yanak çizgiye DIŞBÜKEY yuvarlanır, en dik yer çizginin kendisidir (çan biçimli çukur 10 mm'lik kara bir leke, "ağ bükülmesi" gibi duruyordu). Sayılar hedefin ışığına oturtuldu (canlı karenin duruşu ve lambasıyla).
 * `kay`: çizginin orta hatta kayması; `dip`, `ic`, `dis`: çizginin dibi, dudak ve yanak yanındaki eni; `orta`: dibin yolun ortasındaki eki; `yig`: çizgiden kalkan yanak [yükseklik, yuvarlanma, düzlük]; `dolgun`: yanağın geniş dolgunluğu [yükseklik, yuvarlanma]; `elma`: elmacık;
 * `dolgu`, `dolguYer`, `dolguEn`: kasın kendi kıvrımının dibini dolduran yama; `bas`: dibin başladığı yer (yolun payı); `alt`: yanağın dolgunluğunun başladığı yükseklik (yolun başındaki dikmeden başlayınca kanattan elmacığa düz, ak bir sırt çıkıyordu). */
interface Oluk { kay: [number, number]; dip: number; ic: number; dis: number; orta: [number, number]; yig: [number, number, number]; dolgun: [number, number]; elma: number; dolgu: [number, number]; dolguYer: [number, number]; dolguEn: number; bas: number; alt: number }
const OLGUN: Oluk = { kay: [2, 2.9], dip: 0.5, ic: 3.4, dis: 3.6, orta: [0, 0], yig: [2.2, 5.5, 8], dolgun: [2.4, 10], elma: 0.9, dolgu: [1.8, 3.2], dolguYer: [5.3, 4.8], dolguEn: 3.2, bas: 0.05, alt: 4.5 };
/** GENÇ KAT (8 ve 24): hedef gülüşlerin dört çizgisi (iki yaş, iki yan) tek bir karenin duruşunda ağa geri taşındı, 1–1,5 mm içinde AYNI yolu verdi; 58 uzayı, mm. */
const GYOL: Cizgi = [[17.5, -5.5, 97], [19.6, -9.2, 95.8], [22.4, -13.6, 95], [25.6, -19.2, 94.6], [28.2, -25.8, 92.3], [30.2, -31.7, 90.4], [31.9, -37.7, 88], [34.1, -43.4, 86.2], [35.9, -47.6, 84.8], [36.9, -51.5, 84], [37, -56.5, 83.6], [36.2, -62, 83.4]];
/** Kesit KIRIKTIR: dudak yanı yayvan iner, yanak çizgiden dik kalkıp yuvarlanır (çan biçimli çukur ışıktan uzak yanda kayboluyordu). Çiftler [adamın solu, sağı], mm. `kay`: çizginin orta hatta kayması (kartta kat işlemci ikizinden 1,5–2 mm dışarıda çıkar; ölçüldü); `dip`, `ic`: çizginin dibi, dudak yanının eni; `kalk`: yanağın kalkışı [eni; yükseklik]; `duz`: tepenin düzlüğü; `dolgun`: geniş dolgunluk;
 * `art`, `tepe`: basamak çizgi boyunca 1 − art'tan 1 + art'a büyür, yolun `tepe`sinde dolar. Lamba sol üstten 45° gelir, sağdaki kat da o yöne uzanır: orada kat ne kadar derin olsa iki yakası eşit aydınlanır, gölgeyi yalnız AŞAĞI DOĞRU büyüyen basamak verir. `ucgen`: kanatla çizgi arasındaki çukur; `dolgu`: kasın kendi kıvrımını doldurur; `elma`: elmacık. */
const KAT = { kay: [-1.6, -3.1], dip: [1.65, 1.6], ic: [7, 5.3], kalk: [[2, 1.93], [1.3, 2.05]], duz: 7.7, dolgun: [0.4, 0.85], art: [0.76, 0], tepe: [0.5, 0.62], ucgen: [0.9, 0], dolgu: [0.9, 1], elma: 0.7 };
const yumusakCizgi = (c: Cizgi): Cizgi => { const o: Cizgi = [], g = (i: number): [number, number, number] => c[Math.max(0, Math.min(c.length - 1, i))]; for (let i = 0; i + 1 < c.length; i++) for (let k = 0; k < 6; k++) { const t = k / 6, [p, a, b, q] = [g(i - 1), g(i), g(i + 1), g(i + 2)]; o.push([0, 1, 2].map((e) => 0.5 * (2 * a[e] + (b[e] - p[e]) * t + (2 * p[e] - 5 * a[e] + 4 * b[e] - q[e]) * t * t + (3 * a[e] - p[e] - 3 * b[e] + q[e]) * t * t * t)) as [number, number, number]); } o.push(c[c.length - 1]); return o; };
/** Çizginin yanına uzaklık (mm, yanak yanı +), önden bakışta: en yakın yerlerin yanı, uzaklıkla tartılı. `uzak`ın işareti çizginin dönüşünde atlıyor, yanağın dolgunluğu ağız köşesine sıçrayıp yumru yapıyordu. */
const yanUzak = (c: Cizgi, x: number, y: number): number => { let t = 0, u = 0; for (let i = 0; i + 1 < c.length; i++) { const vx = c[i + 1][0] - c[i][0], vy = c[i + 1][1] - c[i][1], l = Math.hypot(vx, vy), ex = x - (c[i][0] + c[i + 1][0]) / 2, ey = y - (c[i][1] + c[i + 1][1]) / 2, w = 1 / (ex * ex + ey * ey + 1) ** 2; t += w; u += (w * (ey * vx - ex * vy)) / l; } return u / t; };
/** Genç katın yükselmesi, mm; `k`: 0 adamın solu, 1 sağı; `yer`: kanadın dış şeridinde açılan pay. */
function gencKat(yol: Cizgi, k: 0 | 1, x: number, y: number, z: number, yer: number): number {
  const b = KAT, gur = (q: number): number => Math.exp(-q * q), [q, t] = uzak(yol, x, y, z), s = Math.abs(q); if (s > 40) return 0; yer *= yum(20, 25, x);
  const v = yanUzak(yol, x, y) - b.kay[k] * yum(0, 0.25, t) * (1 - 0.5 * yum(0.6, 0.9, t)), p = Math.max(0, v), kn = 1 - (1 - yer) * (1 - yum(0, 4, v)), ram = 1 + b.art[k] * (2 * Math.min(1, t / b.tepe[k]) - 1), [w, yuk] = [b.kalk[0][k], b.kalk[1][k]], ac = 1 - Math.exp(-p / w); let h = 0;
  if (s < 34) h += kn * ram * (yum(3, 17, -y) * (1 - yum(0.72, 1, t)) * yuk * ac * gur(Math.max(0, v - b.duz) / 11) - yum(0.02, 0.3, t) * (1 - yum(0.74, 1, t)) * b.dip[k] * (v < 0 ? gur(v / b.ic[k]) * yum(-9, -4, v) /* ağız köşesine varmaz: dudak yerinde kalır, deride basamak açılırdı */ : 1 - ac));
  h += ram * yum(5, 26, -y) * (1 - yum(0.7, 1, t)) * b.dolgun[k] * (1 - Math.exp((-p * p) / (10 * (p + 2)))) * gur(Math.max(0, v - 16) / 12);
  if (s < 30) h += b.dolgu[k] * gur((v - 5.5) / 3) * yum(0.3, 0.5, t) * (1 - yum(0.8, 1, t));
  h += b.elma * yum(8, 20, -y) * Math.exp(-((x - 42) ** 2 + (y + 22) ** 2 + 0.5 * (z - 85) ** 2) / 300) * (1 - yum(0.04, 0.3, t) * (1 - yum(-1, 8, v)));
  return h - b.ucgen[k] * Math.exp(-(((x - 26) / 5) ** 2) - ((y + 31) / 8) ** 2) * (1 - yum(-1, 2, v)) * yer;
}
/** Çizim köşesi başına oluğun yükselmesi, m (kas payı 1 iken; dışa +): [olgun (58, 90), genç (8, 24)]. */
export function olukKur(kafa: Kafa): [Float32Array, Float32Array] {
  const n = kafa.konum.length / 3, o = [new Float32Array(n), new Float32Array(n)] as [Float32Array, Float32Array], yol = yumusakCizgi(YOL), gyol = yumusakCizgi(GYOL), gur = (x: number): number => Math.exp(-x * x); for (let i = 0; i < n; i++) {
    const x = 1000 * Math.abs(kafa.konum[3 * i]), y = 1000 * kafa.konum[3 * i + 1], z = 1000 * kafa.konum[3 * i + 2]; if (!(x > 8 && x < 80 && y > -85 && y < 20 && z > 45 && (YER.has(BOLGELER[kafa.bolge[i]]) || BOLGELER[kafa.bolge[i]] === 'burunkanadi'))) continue;
    const [q, t] = uzak(yol, x, y, z), s = Math.abs(q), v0 = yanUzak(yol, x, y), k = kafa.konum[3 * i] > 0 ? 0 : 1, kanat = BOLGELER[kafa.bolge[i]] === 'burunkanadi', yer = yum(20.3, 23.3, x) /* pay kanadın dış şeridinde yumuşak açılır: bölge sınırında kesilince orada 1 mm'lik basamak, burnun yanında keskin bir çizgi kalıyordu */, elma = yum(8, 20, -y) * Math.exp(-((x - 42) ** 2 + (y + 22) ** 2 + 0.5 * (z - 85) ** 2) / 300);
    { const b = OLGUN, v = v0 + b.kay[k] * yum(0, 0.25, t) * (1 - 0.6 * yum(0.6, 0.9, t)), p = Math.max(0, v), kn = 1 - (1 - yer) * (1 - yum(0, 4, v)), kalk = (h: number, w: number, r: number): number => h * (1 - Math.exp((-p * p) / (w * (p + r)))); let h = b.elma * elma * (1 - yum(0.04, 0.3, t) * (1 - yum(-1, 8, v)));
      if (s < 34) h += kn * (yum(b.alt, b.alt + 14, -y) * (1 - yum(0.62, 0.98, t)) * kalk(b.yig[0], b.yig[1], 0.8) * gur(Math.max(0, v - b.yig[2]) / 11) - yum(b.bas, b.bas + 0.3, t) * (1 - yum(0.72, 1, t)) * b.dip * gur(v / (v > 0 ? b.dis : b.ic)));
      if (s < 40) h += yum(b.alt + 2, b.alt + 23, -y) * (1 - yum(0.68, 1, t)) * kalk(b.dolgun[0], b.dolgun[1], 2) * gur(Math.max(0, v - 16) / 12);
      if (s < 30) h -= b.orta[k] * gur(v / (v > 0 ? 2 : 3)) * yum(0.3, 0.55, t) * (1 - yum(0.72, 0.97, t));
      if (s < 30) h += b.dolgu[k] * gur((v - b.dolguYer[k]) / b.dolguEn) * yum(0.3, 0.5, t) * (1 - yum(0.8, 1, t));
      o[0][i] = ((kanat ? yer : 1) * h) / 1000; }
    o[1][i] = ((kanat ? yer : 1) * gencKat(gyol, k, x, y, z, yer)) / 1000; }
  return o;
}
/** KAZ AYAĞI: gözün dış köşesinden yelpaze (çizim ağı orada 0,7–1,2 mm: daha sık çizgi kırpışır). Yollar hedef kahkahanın çizgilerinden (24 ve 58), aynı karenin duruşunda ağa taşındı; 58 uzayı, mm [adamın solu, sağı: iki göz köşesi 58'de eş değil]. `KAZ` şablon yerinden hesaplandığı için gençte buruşuk yama oluyordu.
 * GKAZ: 24'ün üç çizgisi, 9–13 mm. OKAZ: 58 ve 90'da `KAZ`ın altından elmacığın yanına inen üç ince çizgi, 14–16 mm. */
const GKAZ: Cizgi[][] = [
  [[[46.5, 16.6, 77.2], [49.6, 17, 75.6], [55.3, 15.8, 70.8], [60, 15.4, 66.6], [63.5, 15.6, 62.4]], [[49, 13.4, 75.5], [52.3, 12.1, 71.4], [58.4, 10, 69.5], [61.9, 8.2, 66.7], [64.4, 6.7, 62.9]], [[50.5, 10.8, 74.5], [54.3, 9.3, 72.2], [59.7, 6.3, 70.6], [62.5, 4, 67.4], [64.5, 1.6, 64.5]]],
  [[[43.3, 13, 81], [45.6, 12.5, 78.5], [51, 10.8, 74.8], [58.2, 10.8, 69.6], [63.4, 12.8, 64]], [[45.8, 9.8, 77.6], [49.5, 8.5, 76.2], [55.7, 6.4, 73.1], [59.1, 4.8, 70], [61.4, 3, 67.4]], [[47.3, 7.2, 77], [51.2, 5.8, 76.1], [56.4, 2.7, 74.2], [59.5, 0.4, 70.9], [61.2, -1.9, 69.6]]],
], GK = { dip: [1.15, 1.15], en: 0.98, yig: 0.3 };
const OKAZ: Cizgi[][] = [
  [[[50.6, 8.8, 75.2], [55.9, 8.2, 72.9], [61.9, 7.4, 67], [65.9, 6, 59.4]], [[54.6, 5.8, 73.9], [58.2, 3.9, 73.1], [61.8, 1.6, 69.5], [64.2, -1.2, 66.1]], [[52, 2.6, 75.6], [55.4, 0.2, 74.6], [58.6, -2.8, 72.4], [60.8, -6, 70]]],
  [[[47.1, 5.3, 78.2], [52.3, 4.4, 76], [59, 3.7, 70.6], [62.7, 2.7, 65.3]], [[51, 2.3, 77.2], [55.1, -0.1, 76.2], [58, -2.4, 74.6], [61.3, -4.4, 70.6]], [[48.6, -1, 78.2], [52, -3.4, 77.4], [55.2, -6.2, 75.6], [57.6, -9.2, 73.4]]],
], OK_ = { dip: [0.95, 0.95], en: 0.95, yig: 0.3 };
/** Çizgi takımının köşedeki yüksekliği, m. */
function kazAl(kafa: Kafa, C: Cizgi[][], b: { dip: number[]; en: number; yig: number }, i: number): number {
  const x = 1000 * Math.abs(kafa.konum[3 * i]), y = 1000 * kafa.konum[3 * i + 1], z = 1000 * kafa.konum[3 * i + 2], k = kafa.konum[3 * i] > 0 ? 0 : 1; if (!(x > 36 && x < 72 && y > -14 && y < 26 && z > 52 && YER.has(BOLGELER[kafa.bolge[i]]))) return 0;
  let d = 0, t2 = 0; for (const c of C[k]) { const [q, t] = uzak(c, x, y, z), a = Math.abs(q); if (a > 6) continue; const uc = yum(0, 0.25, t) * (1 - yum(0.65, 1, t)); d = Math.max(d, uc * Math.exp(-((a / b.en) ** 2))); t2 = Math.max(t2, uc * Math.exp(-(((a - 2.3) / 1.1) ** 2))); } return (b.yig * t2 * (1 - d) - b.dip[k] * d) / 1000;
}
/** Çizim köşesi başına genç gözün gülüşü, m (kas payı 1 iken): kaz ayağı ve göz altının yastığı. */
export function gencKaz(kafa: Kafa): Float32Array { const o = new Float32Array(kafa.konum.length / 3); for (let i = 0; i < o.length; i++) o[i] = yastikAl(kafa, YASTIK[1], i) + kazAl(kafa, GKAZ, GK, i); return o; }
/** Gülen göz altının yaylarının payı [sol, sağ], 0–1 (`cikis.wgsl` gulKat): yanağı kaldıran kas. 1–1,25: kahkaha, yanak daha yukarıda; güç artmaz, 8'in yayları 1 mm'ye dek yukarı kayar. Dinlenmede (kas en çok 0,09) TAM 0: `gencKaz` ve KAT olduğu gibi kalır, pay açıldıkça yerini yaylara bırakır. Göz kırpma, göz sıkma, yanak çekme açmaz. */
export const gozKatPay = (kare: ArrayLike<number>): [number, number] => { const p = (y: number): number => { const a = alanPay(kare[KARE.kas + 2 * (2 * SIRA[0] + y)]); return yum(0.12, 0.55, a) + 0.25 * yum(0.55, 0.7, a); }; return [p(0), p(1)]; };
/** Kayıttaki kas etkinliğinden kıvrım payları: [oluk sol, sağ, kaz sol, sağ], 0–1. */
export function kivrimPay(kare: ArrayLike<number>): [number, number, number, number] {
  const p = (k: number, y: number): number => alanPay(kare[KARE.kas + 2 * (2 * SIRA[k] + y)]), cene = Math.max(0, Math.atan2(kare[KARE.cene + 9], kare[KARE.cene + 10] || 1)), sik = (x: number): number => 1 - Math.exp(-1.1 * x - 0.6 * x * x);
  const ol = (y: number): number => sik(1.35 * p(0, y) + 0.7 * p(1, y) + 0.35 * p(2, y) + 0.9 * cene), kz = (y: number): number => sik(1.3 * p(3, y) + 0.5 * p(4, y) + 0.4 * p(0, y)); return [ol(0), ol(1), kz(0), kz(1)];
}

/**
 * İFADENİN DERİYİ SIKIŞTIRMASI: kaba ağ kasın kısalttığı deriyi yayar (şaşırınca alında ancak −0,04, gülünce kaz ayağında 0); çizgi haritası ise −0,02'den sonra derinleşir (`doku/deri.wgsl` kirisDer).
 * Eksik pay, çizgilere dik yönde, kasın payıyla gerinim haritasına eklenir; biçim değişmez. Dört yer: alın, kaş arası, kaz ayağı, burun sırtı. Köşe başına [ağırlıklar 4×8 bit, yönler 4×8 bit (UV teğet tabanında açı / π)].
 */
export function sikisKur(kafa: Kafa, tu: Float32Array, tv: Float32Array): Uint32Array {
  const n = kafa.konum.length / 3, o = new Uint32Array(2 * n), l: number[] = [], P: number[] = []; for (let i = 0; i < n; i++) { const [x, y, z] = [0, 1, 2].map((a) => kafa.konum[3 * i + a]); if (z > 0.02 && y > -0.025 && y < 0.11 && Math.abs(x) < 0.09 && !/kapak|ici|kulak/.test(BOLGELER[kafa.bolge[i]])) { l.push(i); P.push(x, y, z); } }
  const ex = [...sablonda(kafa, [...kafa.konum.subarray(3 * kafa.nokta.ex_L, 3 * kafa.nokta.ex_L + 3)])], S = sablonda(kafa, P);
  l.forEach((v, k) => { const [x, y, z] = [S[3 * k], S[3 * k + 1], S[3 * k + 2]], ax = Math.abs(x), dx = ax - ex[0], dy = y - ex[1], r = Math.hypot(dx, dy) || 1, xb = Math.abs(x + 3);
    const w = [yum(34, 43, y) * (1 - yum(76, 90, y)) * (1 - yum(46, 60, ax)), (1 - yum(8, 15, xb)) * yum(12, 20, y) * (1 - yum(38, 50, y)), yum(1, 6, r) * (1 - yum(22, 34, r)) * yum(-2, 5, dx) * (1 - yum(0.9, 1.3, Math.abs(Math.atan2(dy, dx)))), (1 - yum(13, 19, xb)) * yum(-14 - 6 * (1 - yum(5, 10, xb)), -5, y) * (1 - yum(12, 18, y)) * yum(80, 86, z)];
    const d = [[0, 1, 0], [1, 0, 0], [(-dy / r) * Math.sign(x), dx / r, 0], [0, 0.88, -0.47]]; let a = 0, b = 0; for (let q = 0; q < 4; q++) { a |= Math.round(255 * w[q]) << (8 * q); const c = [0, 1, 2].reduce((t, i) => t + d[q][i] * tu[3 * v + i], 0), s = [0, 1, 2].reduce((t, i) => t + d[q][i] * tv[3 * v + i], 0); b |= Math.round(255 * ((Math.atan2(s, c) / Math.PI + 1) % 1)) << (8 * q); } o[2 * v] = a >>> 0; o[2 * v + 1] = b >>> 0; });
  return o;
}
/** Ek sıkışma: [alın, kaş arası, kaz ayağı, burun] sol, sonra sağ (Green, artı = kısalma). */
export function sikisPay(kare: ArrayLike<number>): number[] {
  const p = (k: number, y: number): number => alanPay(kare[KARE.kas + 2 * (2 * k + y)]), [ic, dis, cat, inen] = ['alin_ic', 'alin_dis', 'kas_catan', 'inen'].map(I);
  return [0, 1].flatMap((y) => [Math.max(SIKIS.alin * Math.min(0.6, Math.max(p(ic, y), p(dis, y))), SIKIS.gulAlin * Math.min(1, p(SIRA[0], y))), SIKIS.catan * p(cat, y) + SIKIS.inen * p(inen, y), SIKIS.kaz * (1 - Math.exp(-3.2 * (p(SIRA[3], y) + 0.3 * p(SIRA[4], y)))), SIKIS.burun * Math.min(0.7, Math.max(0, 0.65 * p(SIRA[1], y) + 0.35 * p(SIRA[1], 1 - y) - 0.12)) ** 1.2]);
}
/** YÜZ BURUŞUNCA toplam sıkışmanın sınırı (`cikis.wgsl` sinirla), 1 / L: [burun yanı, kaş arası]. Burundaki, kanadı kaldıran kasla kaşı indiren birlikte güçlüyken açılır (gülüşte toplam en çok 0,65); kaş arasındaki kaş inip çatılınca. Dinlenmede ve gülüşte ikisi de tam 0. */
export const sinirPay = (kare: ArrayLike<number>): [number, number] => { const p = (ad: string): number => { const i = KARE.kas + 4 * I(ad); return 0.5 * (alanPay(kare[i]) + alanPay(kare[i + 2])); }, inen = p('inen'); return [yum(0.72, 1.1, p('kanat_kaldiran') + 0.6 * inen) / SINIR.burun, yum(0.42, 0.8, inen + 1.5 * p('kas_catan')) / SINIR.kas]; };
/** Yüzün sıkılması 0–1 (burnun sınırıyla aynı kapı): gülüşte 0. */ export const burusPay = (kare: ArrayLike<number>): number => sinirPay(kare)[0] * SINIR.burun;
/** Gülüşün payı, 0–1: elmacığı kaldıran kasın iki yandaki ortalaması / 0,6. */ const gulusPay = (kare: ArrayLike<number>): number => Math.min(1, [0, 1].reduce((t, y) => t + alanPay(kare[KARE.kas + 2 * (2 * SIRA[0] + y)]), 0) / 1.2);
/** [Göz altı ve elmacıkta sıkışmanın sınırı, 1 / L; kanadın yanına geri kapanan et, m]. `tel`: yaş payı, `mm`: tam gülüşteki yol; `gec`: boşta gelen hafif gülümsemede kanat kıpırdamasın diye geç başlama (`huy/yas.ts` tel, kapan, kapanGec). Dinlenmede ikisi de tam 0. */
export const gulYanPay = (kare: ArrayLike<number>, tel: number, mm: number, gec = 0): [number, number] => { const g = gulusPay(kare); return [(tel * yum(0.05, 0.4, g)) / SINIR.tel, ((gec > 0 ? ((1 + gec) * g * g) / (g + gec) : g) * mm) / 1000]; };
/** Oluğun payı: genç kat gülümsemede sığ, gülüşte tam (hedef gülümseme: kahkahanın yarısı), boştaki hafif gülümsemede yok. `genc` 0 iken (58, 90) olduğu gibi. */
export const katPay = (p: number, genc: number): number => { const q = Math.min(1, p); return q * (1 + genc * ((0.65 + 0.35 * q) * yum(0.08, 0.4, q) - 1)); };
/** En çok sıkışma (Green): göz altında ve elmacıkta 0,025 (çizgi −0,02'den sonra derinleşir); burun çizgisi 0,6–0,8 mm derinliğinde, kaş arasınınki dinlenmedekinin 1,6–2,2 katında kalır. */ const SINIR = { burun: 0.13, kas: 0.05, tel: 0.025 };
/** Gülünce yuvarlanan genç yanak: [sol, sağ] kabarma, m. `mm`: tam gülüşteki yükseklik (`huy/yas.ts` yanak). */
export const yanakPay = (kare: ArrayLike<number>, mm: number): number[] => [0, 1].map((y) => (mm / 1000) * Math.min(1, alanPay(kare[KARE.kas + 2 * (2 * I('elmacik_buyuk') + y)]) / 0.6));
/** Ağız eni ile yanak ayrı: [köşenin ek dışa yolu sol, sağ; yanağın geri alınan yükselişi sol, sağ], m. `dis`, `in`: tam kahkahadaki mm (`huy/yas.ts` agizEn, yanakIn). `disGul`: dişsiz gülümsemede; aradaki geçişi üst dudağı kaldıran kas verir. */
export const gulPay = (kare: ArrayLike<number>, dis: number, disGul: number, in_: number): number[] => { const p = (k: number, y: number): number => alanPay(kare[KARE.kas + 2 * (2 * SIRA[k] + y)]), el = (y: number): number => Math.min(1, p(0, y) / 0.3); return [...[0, 1].map((y) => el(y) * (disGul + (dis - disGul) * yum(0.1, 0.24, p(2, y))) / 1000), ...[0, 1].map((y) => (in_ / 1000) * Math.min(1.3, p(0, y) + el(y) * p(2, y)))]; };
/** Genç gülüşün dudak kenarı düzeltmesi (`cikis.wgsl` dudakDuz), m: [köşenin yükselişi sol, sağ; üst dudağın yanı sol, sağ; üst dudağın ortası, alt dudağın ortası; alt dudağın yanı sol, sağ; üst dudağın incelmesi]. Payların ilki dişsiz gülümsemede, ikincisi dişli gülüşte (`huy/yas.ts` DUDAK); aradaki geçiş `gulPay`daki gibi. 58 ve 90'da hepsi 0. */
export const dudakPay = (kare: ArrayLike<number>, m: { koseYuk: number; koseYukGul: number; ustYan: number; ustYanGul: number; ustOrta: number; ustOrtaGul: number; altOrta: number; altOrtaGul: number; altYan: number; altYanGul: number; ustInce: number; ustInceGul: number }): number[] => { const p = (k: number, y: number): number => alanPay(kare[KARE.kas + 2 * (2 * SIRA[k] + y)]), pay = (y: number, tam: number, gul: number): number => (Math.min(1, p(0, y) / 0.3) * (gul + (tam - gul) * yum(0.1, 0.24, p(2, y)))) / 1000, iki = (tam: number, gul: number): number => (pay(0, tam, gul) + pay(1, tam, gul)) / 2; return [pay(0, m.koseYuk, m.koseYukGul), pay(1, m.koseYuk, m.koseYukGul), pay(0, m.ustYan, m.ustYanGul), pay(1, m.ustYan, m.ustYanGul), iki(m.ustOrta, m.ustOrtaGul), iki(m.altOrta, m.altOrtaGul), pay(0, m.altYan, m.altYanGul), pay(1, m.altYan, m.altYanGul), iki(m.ustInce, m.ustInceGul)]; };
/** Dişli gülüşte ağız köşesi (`cikis.wgsl` koseDuz), m: [kamburun inişi sol, sağ; dalganın kalkışı; üst şeridin incelmesi]. Pay: yanağı kaldıran × dudağı açan kas; dinlenmede ve dişsiz gülümsemede TAM 0. */
export const kosePay = (kare: ArrayLike<number>, m: { koseSol: number; koseSag: number; koseYan: number; koseSerit: number }): number[] => { const p = (k: number, y: number): number => alanPay(kare[KARE.kas + 2 * (2 * SIRA[k] + y)]), [a, b] = [0, 1].map((y) => (yum(0.12, 0.4, p(0, y)) * yum(0.1, 0.24, p(2, y))) / 1000), o = (a + b) / 2; return [a * m.koseSol, b * m.koseSag, o * m.koseYan, o * m.koseSerit]; };
/** Hedef: ifadenin çizgisi dinlenmedekinin 1,6–2,2 katı. */ const SIKIS = { alin: 0.1, /** gülerken alın çizgisi donuk kalmaz (hedefte kaş 0,7–1,3 mm iner, çizginin karşıtlığı %4–12 artar) */ gulAlin: 0.036, catan: 0.76, inen: 0.06, kaz: 0.27, burun: 0.42 };
