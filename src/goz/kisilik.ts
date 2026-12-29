/**
 * GÖZÜN KİŞİSİ: iris, ak, damar, yaş izleri; hepsi sayı. `gozKisi(kisi)`: `kisi.goz` verildiyse o, yoksa ada göre (adam: gri yeşil; kadın: sıcak kahve).
 * İris ve damar haritası kişiyle bir kez kurulur; yaş (`yasSayi`) yalnız 16 sayılık kaydı değiştirir: kaydırıcı haritayı yeniden kurmaz.
 * Renkler doğrusal sRGB yansıtma. Yaş yönleri (sararma, arcus senilis 60'tan sonra yaygın, limbus halkasının gençlikte koyuluğu) genel bilgi, sayılar göz kararı.
 */
import type { KapakBicim } from './kapak_oynat.ts';
import type { V3 } from '../sozlesme/kafa.ts';
import type { Kisi } from '../sozlesme/kisi.ts';
import { agirlik } from '../yas/yas.ts';
import { ara, kis, yum } from './olcu.ts';
export interface Iris {
  /** Liflerin rengi, yaka çevresindeki açık halka ve payı, göz bebeği dibinin koyuluğu. */ ana: V3; halka: V3; halkaPay: number; icKoyu: number; /** Halkanın başladığı yer (0: göz bebeğinden). */ halkaBas: number;
  /** Kök halkasının koyuluğu ve eni, mm. */ dis: number; disEn: number; /** Liflerin parlaklık farkı, 1 = gri göz; pigment çok ise düşer. */ lif: number; /** Lif boyunca parlak–koyu beneklenme, 0–0,5. */ benek?: number; /** Yaka çevresinde altın rengi topaklar, 0–1. */ altin?: number; /** Işıkta renk çarpanı ve doygunluk. */ ton: V3; doygun: number; /** Yarıçap boyunca renk çarpanı, `YARI` duraklarında: altın yaka, mavi-yeşil-gri orta halka (hedefin yakınından ölçülü). */ yari?: V3[];
}
export interface GozKisi { iris: Iris; /** Genç (25) akın beyazlığı çarpanı. */ ak: number; /** Damar çarpanı. */ damar: number; /** Limbus halkasının ek koyuluğu, gençken. */ limbus: number; /** Üst kapak kıvrımı; yoksa ağın kendi kıvrımı kalır. */ kapak?: KapakBicim }
export const GRI_YESIL: Iris = { ana: [0.160, 0.158, 0.108], halka: [0.140, 0.102, 0.052], halkaPay: 0.90, halkaBas: 0, icKoyu: 0.28, dis: 0.02, disEn: 1.00, lif: 0.35, benek: 0.24, altin: 0.24, ton: [0.95, 0.82, 0.74], doygun: 0.80, yari: [[0.87, 0.80, 0.71], [1.17, 1.20, 1.08], [1.13, 1.35, 1.38], [0.94, 1.01, 0.95], [0.89, 0.82, 0.76]] };
export const KAHVE: Iris = { ana: [0.080, 0.0385, 0.0165], halka: [0.172, 0.086, 0.032], halkaPay: 0.80, halkaBas: 0.10, icKoyu: 0.50, dis: 0.88, disEn: 1.35, lif: 0.55, ton: [0.98, 0.94, 0.90], doygun: 0.92 };

export function gozKisi(k: Kisi & { goz?: Partial<GozKisi> }): GozKisi { const kadin = /kad[iı]n/i.test(k.ad); return { iris: kadin ? KAHVE : GRI_YESIL, ak: kadin ? 1.04 : 1, damar: kadin ? 0.6 : 1, limbus: kadin ? 0.42 : 0.62, kapak: kadin ? { yuk: 0.9, derin: 0.4, dolgun: 0.2 } : undefined, ...k.goz }; }
/** Anahtar yaşlar (akın rengi): 8, 25, 58, 75, 90; arası doğrusal. */ const uc = (y: number, ...d: readonly V3[]): V3 => { const Y = [8, 25, 58, 75, 90]; let i = 0; while (i < 3 && y > Y[i + 1]) i++; const t = kis((y - Y[i]) / (Y[i + 1] - Y[i])); return d[i].map((v, a) => ara(v, d[i + 1][a], t)) as V3; };
/** KAPAĞIN YAŞI (8, 24, 58, 90; tek kişi kuralı): göz bebeğinin üstünde dinlenme açıklığı, mm (`ps-pi`). Pay sabit değil: o yaşın ağından ölçülür (ek.ts `kapakPayi`), biçim göz köşesini oynatınca açıklık tabloda kalır. `sark`: alt kapağın yaşla inişi, mm. */
export const KAPAK_YAS = { acik: [9.2, 9.2, 9.1, 8.4], sark: [0, 0, 0, -0.1], /** iç köşenin darlığı ve ön dudağın sarkması, mm (kapak_oynat.ts KapakHal): kapağın kalınlığı irisin üstünde açık şerit gibi görünmez */ pinar: [0, -1, 0, 0] /* hers: her corner is modelled to its point, the lids need not be drawn together there */, dudak: [1.4, 0.5, 0, 0.25], /** dış köşede kapağın ıslak duvarının inceliği, 0–1 */ disKose: [1, 1, 0, 1], /** alt ıslak kenarın görünen payı, mm */ altDudak: [0.25, 0.30, 0, 1.0] } as const;
/** GzVeri'nin son 16 sayısı: ak (orta rgb, damar), ak (köşe rgb, arcus), iris tonu (rgb, doygunluk), limbus, arcus çepeçevre payı, –, – (köşelerin x'i), sonra yaş: gençlik (8'de 1, 24'te 0,6), yaşlılık (90'da 1), irisin büyüklük payı (0: tek kişi, çap aynı), boş. 58'de [0, 0, 0, 0]: hiçbir şey değişmez. */
export function yasSayi(k: GozKisi, yas: number): number[] {
  const a = uc(yas, [0.625, 0.578, 0.562], [0.500, 0.452, 0.458] /* HER */, [0.525, 0.466, 0.412], [0.555, 0.462, 0.378], [0.620, 0.500, 0.425]), b = uc(yas, [0.635, 0.555, 0.520], [0.490, 0.462, 0.460] /* HER */, [0.480, 0.385, 0.300], [0.462, 0.325, 0.222], [0.452, 0.300, 0.205]), genc = 1 - yum(28, 62, yas), ak = ara(1, k.ak, genc), w = agirlik(yas), g = w[0] + 0.6 * w[1], D = (q: readonly number[]): number => q.reduce((t, v, i) => t + w[i] * v, 0);
  return [...a.map((v) => v * ak), k.damar * ara(1.15, 0.45, 1 - yum(25, 72, yas)) * (1 + 0.5 * w[0] + 0.75 * w[1] + 0.2 * w[3]), ...b.map((v) => v * ak), 0.50 * yum(42, 82, yas) * (1 - 0.45 * w[3]), ...k.iris.ton.map((v, c) => v * D([1.02, 1.36, 1, 1.04]) /* 24: iris hedeften 5 L* koyuydu */  * D([[1, 1, 1, 1], [1, 1, 1, 1.02], [1.04, 1.03, 1, 0.98]][c])), k.iris.doygun * D([0.74, 0.80, 1, 0.70]), k.limbus * 0.52 * D([0.50, 0.55, 1, 0.45]) /* desen ve çap dört yaşta aynı; göbeğin sarısı ve koyu halka yakın portrelerden: 58 dışında daha gri, halka yumuşak */, yum(60, 76, yas), 0, 0, g, w[3], 0, 1 - w[2]];
}
