/**
 * GÖZÜN ÇİZİCİYE TAKILAN EKİ. Çizicinin parça listesinde: gecis.push(await gozEki(g, kafa, kisi, TEMEL)) — **çizici kurulmadan önce**:
 * kapakları göze oturtur ve ilk bakışa getirir (`kafa.konum` yerinde değişir; özgün hâli `ek.dinlenme`de).
 *   z.bagla({ konum: ek.konumT, gerinimH: ek.gerinimH });                         // bir kez (çizicide `bagla` yoksa her karede `z.bicim(ek.konumT)`)
 *   her karede:  ek.bakistan(cikti);  fizik.adim(e, dt);  ek.kapakla(e, fizik.konum, fizik.gerinimH);  z.bicim();  z.kare(sahne, e);
 *   fizik yoksa: ek.duruma({ yon, acikL, acikR, kisma, rp, islak });  ek.kapakla(e);
 *   yaş:         ek.yasla(yasKonum(yas), yas);  bakis.yasla(yas);                 // kare dışında, ~0,1 sn
 * `kapakla`: fiziğin konumunun üstüne kapak, kapak içi ve çevresi biner (8 mm'de yumuşak geçiş); ıslak kenar, sıvı şeridi, pınar aynı kodlayıcıda ardından gelir.
 * Işık, gölge görünümleri, pozlama, film zinciri çizicinindir; göz sahne kaydını ekran kartında okur (hazir.wgsl). Kirpiği `kil` çizer;
 * buradaki kirpik listesi yalnız gözdeki gölge ve yansıma içindir.
 */
import type { Gpu } from '../ortak/gpu.ts';
import { kareAra } from '../ortak/kare_ara.ts';
import { Hesap, SAAT, type Kaynaklar } from '../cizici/boru.ts';
import type { Ek } from '../cizici/cizici.ts';
import GOLGE from '../cizici/golge.wgsl?raw';
import type { Kafa } from '../sozlesme/kafa.ts';
import type { Kisi } from '../sozlesme/kisi.ts';
import { PORTRE_BAKIS } from './portre.ts';
import { KAPPA, SAHNE_F, gozBebegi, type BakisCikti } from './bakis.ts';
import { Goz, type Don } from './goz.ts';
import { type Harita } from './harita.ts';
import { geriMm, halBakis, halBul, halEgri, kapakKayma, kivrimla, kaymaUygula, type KapakHal, type Kayma, type Yan, YANLAR } from './kapak_oynat.ts';
import { KapakKart } from './kapak_kart.ts';
import { hal58, kapakPayi, kenarOturt, koseFark, yasHal } from './kapak_hedef.ts';
import { kirpikEgim, kirpikKur } from './kirpik.ts';
import { gozKisi } from './kisilik.ts';
import { gozDon, kis, type V3 } from './olcu.ts';
import { agirlik } from '../yas/yas.ts';
import HAZIR from './hazir.wgsl?raw';
import GOZW from './goz.wgsl?raw';

export interface GozDurumu { /** Bakılan nokta, baş uzayında (m), ya da görme yönü (derece, başa göre: x adamın soluna, y yukarı). */ hedef?: V3; yon?: [number, number]; acikL?: number; acikR?: number; /** Göz kısma, 0–1. */ kisma?: number; /** Göz bebeği yarıçapı, mm. */ rp?: number; islak?: number }
export interface GozEk extends Ek {
  goz: Goz; dinlenme: Float32Array; konum: Float32Array; /** Kapakları oynamış bütün deri köşeleri (f32×3, m) ve göz çevresinin gerinim haritası, kartta. */ konumT: GPUBuffer; gerinimH: GPUTexture;
  /** Hâli bırakır; kapak `kapakla`da (ya da çizimde) oynar. Dönen kayma işlemci içindir ve yalnız okunursa hesaplanır (~15 ms): `z.kapak(...)` kullanan eski yol. */ duruma(d: GozDurumu): Kayma; bakistan(c: BakisCikti, islak?: number): Kayma;
  kapakla(e: GPUCommandEncoder, girdi?: GPUBuffer, gerinimH?: GPUTexture): GPUBuffer; yasla(dinlenme: Float32Array, yas?: number): void;
  /** Canlı yaş (`src/yas`): kapak kayıtları, küre yeri, ak ve damar; karede çağrılabilir. Kirpik gölgesinin eğrileri 58'inki kalır. */ yasKat(yas: number, ...v: Parameters<KapakKart['yasKat']>): void;
  /** Göz küresi merkezlerinin yaşla kayması [L, R], m; son `yasKat`. */ kay?: readonly (readonly number[])[];
  /** Göz kaydı (GzVeri) dolduktan hemen sonra, çizimden önce, göz başına: ek ışık (el feneri). Yokken hiçbir şey değişmez. */ sonra?(e: GPUCommandEncoder, kaynak: Kaynaklar, veri: GPUBuffer, yan: Yan): void;
}
/** Son kurulan göz eki: alet parçaları (`src/alet/fener`) kancayı buradan takar. */ export let sonGoz: GozEk | null = null;
/** Çizicinin varsayılan kamerası (studyo.ts `kamera()`), varsayılan baş duruşuyla (5° aşağı, 7° sağına) baş uzayında. */
export function kameraBasta(kam: V3 = [-0.004, 0.004, 1.53], poz: [number, number] = [5, -7]): V3 { const [x, y] = poz.map((v) => (v * Math.PI) / 180), [cx, sx, cy, sy] = [Math.cos(x), Math.sin(x), Math.cos(y), Math.sin(y)], M = [[cy, -sy * sx, sy * cx], [0, cx, sx], [-sy, -cy * sx, cy * cx]]; return [0, 1, 2].map((j) => M[0][j] * kam[0] + M[1][j] * kam[1] + M[2][j] * kam[2]) as V3; }

/** Gözün hatları ve dokuları başı beklemez: sayfa açılışın en başında çağırır. */ export const gozOnden = (g: Gpu, kisi: Kisi, harita?: Harita | Promise<Harita>, /** ilk görüntü çabuk derlenen hatlarla */ ilk = false, /** çizim hatları beklenmez (`Goz.hatlar`) */ hatSonra = false): Promise<Goz> => Goz.kur(g, kisi, { ters: true, harita, ilk, hatSonra });
export async function gozEki(g: Gpu, kafa: Kafa, kisi: Kisi, TEMEL: string, ilk: GozDurumu = {}, harita?: Harita | Promise<Harita>, /** kapak kayıtları işçiden (kapak_oynat.ts `kurguAl`); verilmezse burada kurulur (3,8 sn) */ kurgu?: Parameters<typeof KapakKart.kur>[3], /** baş hesaplanırken kurulmaya başlamış göz (`gozOnden`) */ onden?: Promise<Goz>): Promise<GozEk> {
  const kapakB = gozKisi(kisi).kapak; if (kapakB) kivrimla(kafa, kapakB); // kişinin kapak kıvrımı, dinlenme ağına
  const yapi = /struct GzIsik[^;]*;[^\n]*\nstruct GzVeri \{[\s\S]*?\n\};/.exec(GOZW)![0], dinlenme = kafa.konum.slice(), konum = kafa.konum, [goz, hazir, kart] = await Promise.all([onden ?? gozOnden(g, kisi, harita), Hesap.kur(g, 'gozHazir', TEMEL + GOLGE + yapi + '\n' + HAZIR, { DOLGU_YANSI: 0.12 }), KapakKart.kur(g, kafa, dinlenme, kurgu)]); await kareAra(); /* gerisi ~0,25 sn işlemci: üç parça, aralarında kare */
  // Çevre derisinin UV'si: dinlenmede şu yuva noktalarına en yakın dış deri köşeleri.
  const uvBul = (yan: 'L' | 'R', p: V3): [number, number] => { const m = kafa.goz[yan].merkez, s = yan === 'L' ? 1 : -1; let en = 1e9, v = 0; for (let i = 0; i < kafa.asil.length; i++) { const d = Math.hypot((dinlenme[3 * i] - m[0]) * 1000 * s - p[0], (dinlenme[3 * i + 1] - m[1]) * 1000 - p[1], (dinlenme[3 * i + 2] - m[2]) * 1000 - p[2]); if (d < en) { en = d; v = i; } } return [kafa.uv[2 * v], kafa.uv[2 * v + 1]]; };
  const K = Object.fromEntries(YANLAR.map((yan) => [yan, { ek: g.duzgun(new Float32Array([...kafa.goz[yan].merkez, 0, ...uvBul(yan, [0, 11, 18]), ...uvBul(yan, [2, -20, 14]), ...uvBul(yan, [-20, -3, 17]), ...uvBul(yan, [1, -10, 13])])), once: g.tampon(64) }])) as Record<'L' | 'R', { ek: GPUBuffer; once: GPUBuffer }>;
  await kareAra(); const gy = { L: goz.veri('L'), R: goz.veri('R') }; for (const y of YANLAR) goz.agBagla(y, kart.ag[y]);
  let kafa0: Kafa = { ...kafa, konum: dinlenme }, sonDon: Record<Yan, Don> | null = null, sonRp = 0, simdi: Record<Yan, KapakHal>, islak0 = NaN, yasi = kisi.yas, durum: 'yeni' | 'eski' | 'dur' = 'yeni', kapakli = false, ekim = false; const v = { L: new Float32Array(36), R: new Float32Array(36) }; // kurgu özgün ağdan
  // Kirpik perdesinin yükseklik eğrisi kapak açıklığına göre tablodan (karede kirpik kurulmaz); ıslanınca yeniden.
  const UST = [-3, 0, 3, 6, 9.3], ALT = [-3.5, -1.5, 0.5, 2.5], duz = gozDon(0, 0), T = { L: [[], []] as number[][][], R: [[], []] as number[][][] }, tabloda = (A: number[][], X: number[], x: number): number[] => { let i = 0; while (i < X.length - 2 && X[i + 1] < x) i++; const f = kis((x - X[i]) / (X[i + 1] - X[i])); return A[i].map((q, j) => q + (A[i + 1][j] - q) * f); };
  const kenar58 = kart.kenar.slice();
  let yasPay: [number, number] = [0, 0], payTablo: [object, [number, number][]] | null = null;
  const kirpikler = (islak: number): void => { islak0 = islak; for (const [i, y] of YANLAR.entries()) { const kir = (h: KapakHal) => { const e = halEgri(kafa0, y, h); return { e, k: kirpikKur(e, kisi.tohum + 7 * i, islak) }; }, eg = (h: KapakHal) => { const q = kir(h); return kirpikEgim(q.k, q.e); }; T[y] = [UST.map((u) => eg({ ust: u, alt: -1, don: duz }).slice(0, 2)), ALT.map((a) => eg({ ust: 0, alt: a, don: duz }).slice(2))]; const q = kir({ ust: 0, alt: -1, don: duz }); goz.perde(y, q.e, q.k); } };
  const kur = (hal: Record<Yan, KapakHal>, rp: number, islak: number): Kayma => {
    if (!(Math.abs(islak - islak0) < 0.04)) kirpikler(islak); simdi = hal; if (yasi !== kisi.yas) { const w = agirlik(yasi); hal = { L: yasHal(hal.L, w, yasPay), R: yasHal(hal.R, w, yasPay) }; } else hal = { L: hal58(hal.L), R: hal58(hal.R) }; /* yaşın dinlenme açıklığı */ durum = 'yeni'; kart.hal(hal, 0.30 + 0.25 * islak + (yasi === kisi.yas ? 0 : 0.06 * agirlik(yasi)[1] + 0.16 * agirlik(yasi)[3]));
    for (const [i, yan] of YANLAR.entries()) { const q = v[yan], don = hal[yan].don; don.forEach((c, j) => q.set(c, 4 * j)); (sonDon?.[yan] ?? don).forEach((c, j) => q.set(c, 12 + 4 * j)); q[15] = sonDon ? q[3] : geriMm(hal[yan]); q[3] = geriMm(hal[yan]); q.set([rp, sonRp || rp, islak, i], 24); q.set([...tabloda(T[yan][0], UST, hal[yan].ust), ...tabloda(T[yan][1], ALT, hal[yan].alt)], 28); q.set([3, i ? -1 : 1, 1, 0], 32); }
    sonDon = { L: hal.L.don, R: hal.R.don }; sonRp = rp; let k: Kayma | null = null; const al = (): Kayma => (k ??= kapakKayma(kafa0, hal)); return { get kose() { return al().kose; }, get d() { return al().d; } };
  };
  /** GzVeri'nin işlemciden gelen 36 sayısı; hareketsiz karede önceki duruş = şimdiki. */
  const yaz = (): void => { for (const y of YANLAR) { if (durum !== 'yeni') { v[y].copyWithin(12, 0, 12); v[y][25] = v[y][24]; } g.d.queue.writeBuffer(gy[y], 4 * 52, v[y]); } };
  const ek: GozEk = {
    sirasi: 'opak', goz, dinlenme, konum, konumT: kart.konum, gerinimH: kart.gerinimH,
    duruma(d) {
      const h = d.hedef ?? (d.yon ? [0.0005, 0.016, 0.0751].map((o, a) => o + 1.5 * [Math.sin((d.yon![0] * Math.PI) / 180) * Math.cos((d.yon![1] * Math.PI) / 180), Math.sin((d.yon![1] * Math.PI) / 180), Math.cos((d.yon![0] * Math.PI) / 180) * Math.cos((d.yon![1] * Math.PI) / 180)][a]) as V3 : PORTRE_BAKIS);
      const hal = Object.fromEntries(YANLAR.map((yan) => { const m = kafa.goz[yan].merkez, p = [h[0] - m[0], h[1] - m[1], h[2] - m[2]], s = yan === 'L' ? 1 : -1, x = (Math.atan2(p[0], p[2]) * 180) / Math.PI, y = (Math.atan2(p[1], Math.hypot(p[0], p[2])) * 180) / Math.PI, H = halBul((yan === 'L' ? d.acikL : d.acikR) ?? 1, [x, y], d.kisma, ekim ? undefined : yan); return [yan, { ...H, don: gozDon(x + s * KAPPA[0], y + KAPPA[1]) }]; })) as Record<'L' | 'R', KapakHal>;
      return kur(hal, d.rp ?? gozBebegi(SAHNE_F, yasi) / 2, d.islak ?? 0);
    },
    bakistan: (c, islak = 0) => kur(halBakis(c), c.rp, islak),
    kapakla(e, girdi, gerinimH) { yaz(); kart.is(e, gy, girdi, gerinimH); kapakli = true; durum = 'eski'; return kart.konum; },
    yasla(yeni, yas) { if (yas) { goz.yasla(yas); yasi = yas; } kafa0 = { ...kafa, konum: yeni.slice() }; if (kapakB) kivrimla(kafa0, kapakB); dinlenme.set(kafa0.konum); kart.bicim(kafa0.konum); { const d = kart.kenar.map((v, i) => v - kenar58[i]), w = agirlik(yasi), t = w.map((_, y) => (y === 2 ? [0, 0] : kapakPayi(kenar58, d, y))); yasPay = [0, 1].map((c) => t.reduce((v, x, y) => v + w[y] * x[c], 0)) as [number, number]; } islak0 = NaN; const h = simdi; kur(h, gozBebegi(SAHNE_F, yasi) / 2, v.L[26]); konum.set(dinlenme); kaymaUygula(konum, kapakKayma(kafa0, h)); },
    yasKat(yas, w, fark, kay, dinlen) { ek.kay = kay; goz.koseKay = { L: koseFark(kenar58, fark, w, 0), R: koseFark(kenar58, fark, w, 1) }; goz.yasla(yas); yasi = yas; if (payTablo?.[0] !== fark) payTablo = [fark, fark.map((f, j) => { const y = ([0, 1, 3] as const)[j], p = kapakPayi(kenar58, f.kenar, y); kenarOturt(kenar58, f, y, [kafa.goz.L.merkez, kafa.goz.R.merkez], p); return p; })]; yasPay = [0, 1].map((c) => payTablo![1].reduce((v, x, j) => v + (w[j] ?? 0) * x[c], 0)) as [number, number]; kart.yasKat(w, fark, kay, dinlen); YANLAR.forEach((y, i) => g.d.queue.writeBuffer(K[y].ek, 0, new Float32Array(kafa.goz[y].merkez.map((v, a) => v + kay[i][a])))); },
    ciz(e, h, sahne, kaynak: Kaynaklar) {
      if (!kapakli) { if (durum === 'yeni') { yaz(); kart.is(e, gy); durum = 'eski'; } else if (durum === 'eski') { durum = 'dur'; yaz(); kart.eskit(e); } } kapakli = false; // `kapakla` çağrılmadıysa (eski yol, donuk portre) gözün kendi ağı burada
      for (const yan of YANLAR) hazir.is(e, { ...kaynak, S: sahne, gy: goz.veri(yan), gzEk: K[yan].ek, gzOnce: K[yan].once }, 1);
      if (ek.sonra) for (const yan of YANLAR) ek.sonra(e, kaynak, goz.veri(yan), yan);
      const p = e.beginRenderPass({ label: 'goz', ...SAAT.yer('goz'), colorAttachments: [h.renk, h.hareket].map((view) => ({ view, loadOp: 'load', storeOp: 'store' })), depthStencilAttachment: { view: h.derinlik, depthLoadOp: 'load', depthStoreOp: 'store' } }); for (const yan of YANLAR) goz.ciz(p, yan); for (const yan of YANLAR) goz.cizSivi(p, yan); p.end();
    },
  };
  await kareAra(); ekim = true; const k = ek.duruma(ilk); kaymaUygula(konum, k); ekim = false; ek.duruma(ilk); sonGoz = ek; return ek; // işlemcideki kopya kıl ekimi için: göz başına dinlenme payı yok (kil_is.ts ile aynı)
}
