/** Stüdyo: üç ışık kutusu, fon, kamera. Metre; +z kameraya, +x izleyicinin sağı. */
import { isikRengi, type V3 } from './renk.ts';
import { HER } from '../person/person.ts';
export const top = (a: V3, b: V3, t = 1): V3 => [a[0] + t * b[0], a[1] + t * b[1], a[2] + t * b[2]], ic = (a: V3, b: V3): number => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], kat = (a: V3, t: number): V3 => [a[0] * t, a[1] * t, a[2] * t];
export const capraz = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], birim = (a: V3): V3 => kat(a, 1 / Math.hypot(...a));

/** Dikdörtgen ışık: merkez, yarım kenarlar, ışınım. Kutunun ortası parlak: L·(0,65 büyük + 0,35 · %55 boyda iç dikdörtgen). */
export interface Isik { m: V3; u: V3; v: V3; L: V3; gorunum: [number, number]; karo: number; /** siper: lambadan bakınca HEDEF'ten bu kadar öne (m) ışık geçer (golge.wgsl) */ siper?: number }
export const HEDEF: V3 = [0, -0.01, 0.05];
/** yan: derece, + izleyicinin sağı; 0 kameradan, 180 arkadan. */
export function kutu(en: number, boy: number, uzak: number, yan: number, yukari: number, E: number, T: number, gorunum: [number, number], karo: number): Isik {
  const y = (yan * Math.PI) / 180, e = (yukari * Math.PI) / 180, d: V3 = [Math.sin(y) * Math.cos(e), Math.sin(e), Math.cos(y) * Math.cos(e)], m = top(HEDEF, d, uzak), u = birim(capraz([0, 1, 0], d)), v = capraz(d, u), r = isikRengi(T);
  const F = 0.65 * cepheE(en, boy, uzak) + 0.35 * cepheE(0.55 * en, 0.55 * boy, uzak); return { m, u: kat(u, en / 2), v: kat(v, boy / 2), L: kat(r, E / F), gorunum, karo };
}
/** Merkezin tam karşısındaki dik noktada E/L (kapalı formül). */
const cepheE = (a: number, b: number, d: number): number => { const x = a / 2 / d, y = b / 2 / d, p = Math.sqrt(1 + x * x), q = Math.sqrt(1 + y * y); return 2 * ((x / p) * Math.atan(y / p) + (y / q) * Math.atan(x / q)); };
/** Işık oranları: her lambanın yüze dik aydınlığı / π (tam karşıdan bakan beyaz yüzey 1 yansıtır). */
export interface Oran { ana: number; dolgu: number; kenar: number; /** ana ışığın yan açısı (derece; − izleyicinin solu) */ yan?: number; /** ana ışığın yüksekliği (derece), eni ve boyu (m) */ yukari?: number; boy?: [number, number]; /** kamera yana dönünce ana lambanın dönme payı */ don?: number; /** kenar lambası: yan, yukarı (derece), en, boy (m) */ kenarYer?: [number, number, number, number]; kenarDon?: number; /** kamera solda 60°'yi geçince kenar lambası derece başına bu kadar fazla döner: yoksa −90°'de burun, göz altının ışığını kesiyor */ kenarSol?: number; /** kenar lambasının siperi (m; Isik.siper) */ siper?: number; /** kamera sola (yan < 0) gidince siper derece başına bu kadar açılır (m): o yandan burun sırtı kenar ışığını ister */ siperAc?: number; /** kamera sağa (yan > 0) dönünce kenar lambasının 30°'de tamamlanan geri kalması (derece) */ kenarGeri?: number; /** yan lamba: en, boy (m) */ dolguBoy?: [number, number] }
/**
 * Varsayılan stüdyo, hedef adamın kil portrelerinden ÖLÇÜLDÜ: on resmin her noktasında 400 yönün gölgeli aktarımı + bir sekme,
 * eksi olmayan en küçük kareler; üç lambanın yönü, boyu, gücü ondan. Ana kutunun yanı ve eni gözdeki yansımadan (−46° ± 28°, alt kenarı göz hizasında).
 * İkinci adımda yer ve güç gerçek çizicinin lamba lamba doğrusal görüntüsünden (20 yer denendi), fotoğrafın L* değerlerine (4100 nokta, üç ön açı): L* RMS 8,1 → 6,3; pozlama 1,85.
 *   ana −46°, 38° yukarıda, 1,25 × 2,1 m, 1,3 m uzakta · yan (kayıtta `dolgu`) 87°, 15°, 2,4 × 1,4 m, alçak ve yumuşak · kenar arkadan 131°, 30°, 0,75 × 0,7 m, dar · oda ışığı temel.wgsl `ODA`.
 * 24.12, beşinci tur: kenar 1,8 m enle 84°–150°'ye yayılıyordu; 115°'den öndeki parçası kaşın önünden geçip burnun gölge yanında gri parıltı, şakakta boya gibi beyaz şerit bırakıyordu. On parça ayrı ayrı çizilip dört açının 7 bin noktasında ve on yedi kutuda (saç dahil: arkaya gidince ışık telin içinden öne sızıyor, 149°'de saç bembeyaz) çözüldü: ışık iki ayrı kaynak istiyor (L* RMS 5,7 → 4,7).
 * 24.12 06:40: kenar lambası uzun şerit kutusu (0,3 × 1,4 m). Hedefteki gümüş şeridin (alın köşesi → kaz ayağı → çene) yüzey yönünden tersine hesaplandı: ayna lambayı 100–148° yanda, −19…+42° yükseklikte istiyor; 138°/36°'deki küçük lamba saçın altına parlıyordu. Burna ve yanağın önüne düşmesin diye siper (golge.wgsl): HEDEF'ten 52 mm öne kadar ışık. 24.12 08:05: 30°'de elmacığın zemini 5,8 L* açıktı (kenar lambasının dağınık payı): lamba kamerayla daha çok döner. Kamera sola gidince siper açılır (−60°'de burun sırtı ışıksız kalıyordu).
 */
export const HEYKEL: Oran = { ...HER.light, don: 0.8, dolguBoy: [3.6, 2.4], kenarYer: [129, 27, 0.3, 1.4], siper: 0.052, siperAc: 0.0008, kenarDon: 0.825, kenarSol: 0.35, kenarGeri: 20 };
/**
 * Stüdyo fotoğraf makinesiyle durur, adam sandalyede döner, başını eğer: kamera yana ya da yukarı gidince lambalar da bu payla (yana, yukarı) gider.
 * Yana dokuz kil resminden (0,67 / 0,83 / 0,85); yukarı `aAlt` ve `aUst` fotoğraflarından (L* RMS: alttan 8,9 → 6,6, üstten 6,1 → 6,1). Kenarın yana payı 24.12'de dar lambayla yeniden ölçüldü: 0,85 / 0,6 / 0,4 / 0,2'den dört açıda da en iyisi 0,6. Kenar lambası sabit kalınca alttan bakışta yanağı griye boyuyordu.
 */
const DONUS = [[0.67, 0.2], [0.85, 0.5], [0.6, 1]];
/** Işığı HEDEF çevresinde kamerayla döndürür (derece): önce yukarı, sonra yana. */
const don = (I: Isik, yan: number, yukari: number): Isik => {
  const [c, s, C, S] = [yukari, yan].flatMap((d) => [Math.cos((d * Math.PI) / 180), Math.sin((d * Math.PI) / 180)]), R = ([x, y, z]: V3): V3 => { const q = z * c - y * s; return [x * C + q * S, y * c + z * s, q * C - x * S]; };
  return { ...I, m: top(HEDEF, R(top(I.m, HEDEF, -1))), u: R(I.u), v: R(I.v) };
};
const KENAR: [number, number, number, number] = [131, 30, 0.75, 0.7];
export const STUDYO = (oran: Oran = HEYKEL, [yan, yukari]: readonly [number, number] = [0, 0]): Isik[] => [
  kutu(...(oran.boy ?? [1.25, 2.1]), 1.3, oran.yan ?? -46, oran.yukari ?? 38, Math.PI * oran.ana, 5600, [4, 4], 1024),
  kutu(...(oran.dolguBoy ?? [2.4, 1.4]), 1.7, 87, 15, Math.PI * oran.dolgu, 5600, [4, 2], 512),
  kutu((oran.kenarYer ?? KENAR)[2], (oran.kenarYer ?? KENAR)[3], 1.4, (oran.kenarYer ?? KENAR)[0], (oran.kenarYer ?? KENAR)[1], Math.PI * oran.kenar, 5450 /* 5600 iken parlak yer mavimsi, düştüğü ten morumsu (L* > 86 yerde b* 1,0; fotoğrafta 2,8; 5200 iken 5,4) */, (oran.kenarYer ?? KENAR)[3] > (oran.kenarYer ?? KENAR)[2] ? [2, 4] : [4, 2], 512)].map((I, i) => (i === 2 && oran.siper !== undefined ? { ...I, siper: oran.siper + (oran.siperAc ?? 0) * Math.max(0, -yan) } : I)).map((I, i) => don(I, i === 2 && yan > 0 && oran.kenarGeri ? yan - oran.kenarGeri * Math.min(1, yan / 30) : ([oran.don, undefined, oran.kenarDon][i] ?? DONUS[i][0]) * yan + (i === 2 ? (oran.kenarSol ?? 0) * Math.min(0, yan + 60) : 0), DONUS[i][1] * yukari));
/** Kameranın baştan görülen yönü (derece): [yana, yukarı]; `STUDYO(oran, kameraYani(kam))`. */
export const kameraYani = (k: Kamera): [number, number] => { const [x, y, z] = top(k.goz, k.hedef, -1); return [(Math.atan2(x, z) * 180) / Math.PI, (Math.atan2(y, Math.hypot(x, z)) * 180) / Math.PI]; };

export interface Kamera { goz: V3; hedef: V3; /** hedef düzleminde görülen yükseklik, m */ yukseklik: number; /** odak düzlemi: kameradan uzaklık, m */ odak: number; /** diyafram yarıçapı, m */ diyafram: number }
/** 85 mm, f/5 (24.12, 128 kareyle: portrelerin kulak kenarı f/5–5,8, saçın ince bandı f/4 ister; f/4 seçimi 20 karelik benekli görüntüdendi), 1,5 m; netlik yakın gözde. `yan`: bakış yatay dönüşü (derece). */
export function kamera({ yukseklik = 0.37, hedef = [-0.004, 0.004, 0.03] as V3, uzak = 1.5, yan = 0, yukari = 0, f = 5, mm = 85, odak = 0 } = {}): Kamera {
  const y = (yan * Math.PI) / 180, e = (yukari * Math.PI) / 180, d: V3 = [Math.sin(y) * Math.cos(e), Math.sin(e), Math.cos(y) * Math.cos(e)]; return { goz: top(hedef, d, uzak), hedef, yukseklik, odak: odak || uzak - 0.055, diyafram: mm / f / 2000 };
}
/** Görüş-izdüşüm (satır öncelikli değil, WGSL sütun düzeni). Mercek noktası (lx, ly) m, titreme (jx, jy) piksel/boy (ndc). Derinlik ters: yakın 1, sonsuz 0. */
export function izdusum(k: Kamera, oran: number, lx = 0, ly = 0, jx = 0, jy = 0, yakin = 0.05): { vp: Float32Array; goz: V3; sag: V3; ust: V3; ileri: V3; tan: number } {
  const ileri = birim(top(k.hedef, k.goz, -1)), sag = birim(capraz(ileri, [0, 1, 0])), ust = capraz(sag, ileri), g = top(top(k.goz, sag, lx), ust, ly), D = Math.hypot(...top(k.hedef, k.goz, -1)), t = k.yukseklik / 2 / D, a = 1 / (t * oran), b = 1 / t;
  // Mercek kayınca odak düzlemi yerinde kalsın: x' = (x + lx·z/odak)
  const sx = lx / k.odak, sy = ly / k.odak, satir = (e: V3, s: number, q: number, j: number): number[] => { const r = [0, 1, 2].map((i) => q * (e[i] + s * ileri[i]) + j * ileri[i]); return [...r, -(r[0] * g[0] + r[1] * g[1] + r[2] * g[2])]; };
  const X = satir(sag, sx, a, jx), Y = satir(ust, sy, b, jy), W = [...ileri, -ic(ileri, g)], Z = [0, 0, 0, yakin], vp = new Float32Array(16); [X, Y, Z, W].forEach((r, i) => r.forEach((v, j) => { vp[4 * j + i] = v; })); return { vp, goz: g, sag, ust, ileri, tan: t };
}
