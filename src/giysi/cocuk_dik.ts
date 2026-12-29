/**
 * ÇOCUĞUN TİŞÖRTÜ: 8 yaş, 58'inkinin küçültülmüşü değildir: dar omuz, yuvarlak omuz başı, aşağı inen kol. Kendi bedenine ve kendi kalıbına dikilir (mm, 8 yaşın baş uzayı).
 * Ölçü: 8 yaş hedef portrelerinin dış hattı, çözülmüş kamerayla (sapma ≤ 6 mm). Sonuç `cocuk.ts`ye yazılır.
 */
import { type Beden, bedenKur, bedenUcgen, ek, eli, kap, NP, NT } from './beden.ts';
import { type DikKafa, yakaDuz } from './dik.ts';
import { type Kalip, kalipKur, type Kumas, R, TISORT, UC, uzak, YK } from './kalip.ts';
import { type Aski, oturt } from './oturt.ts';
import { gorunenDeri } from './yuzey.ts';
/** Beden haritasının merkezi sabittir (MB); çocuk bu kadar aşağı ve geri taşınıp dikilir. */ export const TASI = [0, -59, -0.75] as const;
/** Beden ölçüleri, mm (8 yaş). */
export const OLCU = { /** omuz başı */ bx: 129.4, by: -169.9, bz: -16.3, br: 39.1, /** kol, dirseğe doğru */ kx: 130.5, kz: -15.5, /** köprücük ve sırt kası: boyun dibi, omuz ucu */ cy: -133.8, cz: -51.1, dy: -155.0, dz: -34.1, dr: 45.5, /** gövde: ön, arka derinliği, tepesi */ gz: -19.3, gd: 79.3, gy: -288.7, /** göğüs, kürek: z ve yükseklik */ oz: 21.1, oy: -231.8, sz: -67.0, sy: -225.3, /** gövdenin başa göre sağa kayması, dönüşü (derece) */ kay: 5, don: 2 };
export type Olcu = typeof OLCU;
export function cocukBeden(o: Olcu = OLCU): (x: number, y: number, z: number) => number {
  const c = Math.cos((o.don * Math.PI) / 180), s = Math.sin((o.don * Math.PI) / 180); return (x0, y, z0) => {
    x0 -= TASI[0]; y -= TASI[1]; z0 -= TASI[2]; const boyun = kap(x0, y, z0, 0, -148, -20, 0, -50, -4, 33), z1 = z0 + 30, z = c * z1 - s * (x0 - o.kay) - 30, x = Math.abs(c * (x0 - o.kay) + s * z1); let r = eli(x, y - o.gy, z - o.gz, 116, 160, o.gd); r = ek(r, kap(x, y, z, 52, o.cy, o.cz, 100, o.dy, o.dz, o.dr), 16); r = ek(r, kap(x, y, z, o.bx, o.by, o.bz, o.kx, -350, o.kz, o.br), 18);
    r = ek(r, eli(x - 50, y - o.oy, z - o.oz, 60, 58, 30), 22); r = ek(r, eli(x - 52, y - o.sy, z - o.sz, 56, 72, 24), 22); return Math.min(r, boyun); };
}
/** Kalıp: 8 yaş bedeni; etek boyu kadrajın altına inecek kadar. */
export const COCUK: Kumas = { ...TISORT, yaka: { ...TISORT.yaka, yari: 72, on: 78, arka: 19, bant: 14.5 }, burus: 1.4, omuzEgim: 17, kay: [2, 2, -1], esne: [0.035, 0.015, 0.02] };
/** Satırın yaka dikişinden uzaklığı: omuzda 58'inkinin ~0,66'sı (kol dikişi omuz başına düşsün), aşağıda tam boy. */
export const uzakC = (j: number): number => { const x = Math.max(0, (j - YK) / (R - 1 - YK)); return (270 / UC) * uzak(j) * (0.64 + 0.66 * x ** 4); };
export const askiKur = (o: Olcu): Aski => ({ s: 0.76, agir: 3, OMUZ: [[30, o.cy + 47, -40], [72, o.cy + 34, o.cz + 1], [92, o.dy + 42, o.dz - 1], [o.bx - 1, o.by + 36, o.bz - 2], [o.bx + 17, o.by + 20, o.bz], [o.bx + o.br + 1, o.by, o.bz + 2], [o.bx + o.br + 6, o.by - 37, o.bz + 4], [o.kx + o.br, -370, o.kz - 2]].map(([x, y, z]) => [x + TASI[0], y + TASI[1], z + TASI[2]] as [number, number, number]) });
/** `K8`: 8 yaşın ağı; `P58`: 58'in oturmuş ızgarası (hangi deri görünüyor). Dönüş mm, 8 yaşın baş uzayında. */
export function cocukDik(K8: DikKafa, K58: DikKafa, P58: Float32Array, o = OLCU, K = COCUK): { P: Float32Array; beden: Beden; L: Kalip } {
  const konum = K8.konum.map((v, i) => v + TASI[i % 3] / 1000), F = bedenUcgen({ ...K8, ucgen: gorunenDeri(K58, P58) }), tam = bedenKur(konum, bedenUcgen({ ...K8 })), /* görünmeyen omuz derisi kumaştan taşmasın: ışığı keser, kolda kara yama olur */ beden = bedenKur(konum, F, undefined, cocukBeden(o), (h) => { const w = tam.devam, S = 4 * NP; for (let i = 0; i < h.length; i += 4) if (w[i + 1] > 0) h[i] = Math.max(h[i], tam.h[i] + (8 * Math.min(1, 3 * Math.abs(Math.cos((2 * Math.PI * ((i / 4) % NP)) / NP))) - 3) /* kürekte ve köprücükte +5, omuz ucunda −3 mm (önde de −3 iken köprücük 6 mm taşıp göğse kara çizgi düşürüyordu) */ * Math.min(1, Math.max(0, (Math.floor(i / S) / NT - 0.38) * 18))); /* derinin alt ucunda basamak değil, yatık eğim */ for (let i = S; i < h.length; i += 4) if (!(w[i + 1] > 0)) h[i] = Math.max(h[i], h[i - S] - 1.5); }), L = kalipKur(K, uzakC), { P } = oturt(K, beden, L, undefined, askiKur(o)); if (K.yaka.duz) yakaDuz(P, beden, K.yaka.duz, K.yaka.kalin / 2 + 1.5) /* 58: 0,25; çocukta baş dönünce boyun derisi yakanın kenarından çıkıyordu */;
  return { P: P.map((v, i) => v - TASI[i % 3]), beden, L };
}
