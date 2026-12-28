/** Kirpik kökleri, telleri ve göz için örtme haritası (saf işlemci, tohumlu). Tel: ikinci derece eğri, yuva uzayı mm. */
import { ara, bir, boylar, cik, gauss, kat, kis, rasgele, top, vek, type V3 } from './olcu.ts';
import { EGRI_N, type Egri } from './kapak.ts';
import { AK, HEDEF, INCELME, KIRPIK, KIRPIK_DURUS, KISA, OBEK } from './kirpik_olcu.ts';
export interface Kirpik { p0: V3; p1: V3; p2: V3; /** Kök çapı, mm. */ cap: number; kume: number; ak: number; ust: boolean }
export function kirpikKur(e: Egri, tohum: number, islak = 0): Kirpik[] {
  const r = rasgele(tohum ^ 0xc1b), c: Kirpik[] = [], y = e.ustOn[0][0] < 0 ? 1 : -1;
  for (const ust of [true, false]) {
    const O = ust ? KIRPIK.ust : KIRPIK.alt, c_ = ust ? HEDEF.ust : HEDEF.alt, n = O.sayi, on = ust ? e.ustOn : e.altOn, arka = ust ? e.ustArka : e.altArka; const or = on[EGRI_N >> 1], dn = Math.atan2(or[1], Math.hypot(or[0], or[2])) * 180 / Math.PI - (ust ? KIRPIK_DURUS.ust : KIRPIK_DURUS.alt); /* kapakla birlikte döner */ const kum = [0, 1].map(() => ({ no: 0, kalan: 0, cek: 0, uc: [0, 0, 0] as V3 })); // iki kümelenme: kuru, ıslak; uç aralarında harmanlanır (ıslaklık değişince tel yer değiştirmez)
    for (let i = 0; i < n; i++) {
      const t = O.aralik[0] + (O.aralik[1] - O.aralik[0]) * (i + 0.5 + 1.1 * (r() - 0.5) + 0.8 * Math.sin(i * 0.9 + 2 * Math.sin(i * 0.37))) / n, q = kis(t) * (EGRI_N - 1), k = Math.min(EGRI_N - 2, Math.floor(q)), f = q - k, F = top(kat(on[k], 1 - f), kat(on[k + 1], f)), B = top(kat(arka[k], 1 - f), kat(arka[k + 1], f)), g = r(), kok = top(F, top(kat(cik(B, F), O.rafPay[0] + (O.rafPay[1] - O.rafPay[0]) * g), [0, O.sira[0] + O.sira[1] * r() * r(), 0.10]));
      const x = F[0] * y, yay = x / 13.5, dis = bir([y * (O.yelpaze[0] * yay + O.yelpaze[1] * gauss(r) + O.yelpaze[2]), 0, 1]), kisa = r() < KISA.pay ? ara(KISA.boy[0], KISA.boy[1], r()) : 1, L = ara(O.boy[0], O.boy[1], kis(0.5 + (ust ? 0.55 : 0.5) * yay)) * (1 - O.icKisa * kis(-yay * 1.4 - 0.5)) * ara(O.boyPay[0], O.boyPay[1], r()) * kisa * c_.boy * (1 - OBEK.islakKisalma * islak);
      const a0 = (O.kok[0] + O.kok[1] * gauss(r) + dn) * Math.PI / 180, a1 = (O.uc[0] + O.uc[1] * gauss(r) + O.islakUc * islak + dn) * Math.PI / 180, yon = (a: number): V3 => bir([dis[0] * Math.cos(a), Math.sin(a), dis[2] * Math.cos(a)]);
      const p1 = top(kok, kat(yon(a0), L * 0.5)); const kv = gauss(r) * O.yanKivrim[0] + O.yanKivrim[1] * yay * y; let p2 = top(top(p1, kat(yon(a1), L * 0.52)), [kv * L * 0.5, 0, 0]); const z1 = r(), z2 = r(), uc = kum.map((q, w) => { if (q.kalan-- <= 0) { q.no++; const o = w ? OBEK.islak : OBEK.kuru; q.kalan = z1 < o.pay ? 1 + Math.floor(z2 * o.en) : 0; q.cek = ara(OBEK.cek[0], OBEK.cek[1], (z1 * 7) % 1); q.uc = p2; return p2; } return top(kat(p2, 1 - q.cek), kat(q.uc, q.cek)); }), kume = kum[islak > 0.5 ? 1 : 0].no; p2 = top(kat(uc[0], 1 - islak), kat(uc[1], islak));
      if (r() < c_.pay) c.push({ p0: kok, p1, p2, cap: O.cap * c_.cap * (0.8 + 0.4 * r()) * (kisa < 1 ? KISA.cap : 1), kume, ak: r() < AK.pay ? ara(AK.ton[0], AK.ton[1], r()) : AK.kalan * r(), ust });
    }
  }
  return c;
}
export const kirpikNokta = (k: Kirpik, t: number): V3 => [0, 1, 2].map((q) => (1 - t) ** 2 * k.p0[q] + 2 * t * (1 - t) * k.p1[q] + t * t * k.p2[q]) as V3;
/** Uca incelen tel, yarıçap mm. */ export const kirpikYari = (k: Kirpik, t: number): number => k.cap * 0.5 * (1 - INCELME.pay * t ** INCELME.us);
/** Kameraya dönük şeridi gölgelendirici kurar. ek yok: konum, teğet + yarıçap, [yan ±1, t, ak, tohum]. */
export function kirpikAg(k: Kirpik[], n = 10): { kose: Float32Array<ArrayBuffer>; ucgen: Uint32Array<ArrayBuffer> } {
  const v = new Float32Array(k.length * (n + 1) * 2 * 12), u: number[] = []; let o = 0;
  k.forEach((q, i) => { for (let j = 0; j <= n; j++) { const t = j / n, p = kirpikNokta(q, t), d = bir(cik(kirpikNokta(q, t + 0.02), kirpikNokta(q, t - 0.02))); for (const s of [-1, 1]) { v.set([...p, kirpikYari(q, t), ...d, s, t, q.ak, (i * 0.618034) % 1, q.ust ? 1 : 0], o); o += 12; } if (j < n) { const a = (i * (n + 1) + j) * 2; u.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } } });
  return { kose: v, ucgen: Uint32Array.from(u) };
}
/** Örtme haritası: x = yatay yer (−16…16 mm), y = ön kenardan dışa uzaklık (0…7 mm); üst yarı üst kirpik, alt yarı alt. Yükseklik eğrisi: y = a·o + b·o². */
export const KHARITA = { w: 1024, h: 128, x0: -16, x1: 16, o1: 7 } as const;
/** Ön kenarın x'teki yeri. */
const kenarda = (on: V3[]): ((x: number) => V3) => { const s = on[0][0] < on[EGRI_N - 1][0] ? on : [...on].reverse(); return (x) => { let i = 1; while (i < EGRI_N - 1 && s[i][0] < x) i++; const t = kis((x - s[i - 1][0]) / (s[i][0] - s[i - 1][0])); return top(kat(s[i - 1], 1 - t), kat(s[i], t)); }; };
/** Perdenin yükseklik eğrisi (üst a, b; alt a, b): kapakla her karede değişir, ucuz. `n`: tel başına örnek. */
export function kirpikEgim(k: Kirpik[], e: Egri, n = 6): [number, number, number, number] {
  return [true, false].flatMap((ust) => { const F = kenarda(ust ? e.ustOn : e.altOn); let A = 0, B = 0, C = 0, D = 0, E = 0; for (const q of k) if (q.ust === ust) for (let j = 1; j <= n; j++) { const p = kirpikNokta(q, j / n), f = F(p[0]), o = Math.hypot(p[0], p[2]) - Math.hypot(f[0], f[2]), y = p[1] - f[1]; if (o < 0) continue; A += o * o; B += o ** 3; C += o ** 4; D += o * y; E += o * o * y; } const det = A * C - B * B; return [(D * C - B * E) / det, (A * E - B * D) / det]; }) as [number, number, number, number];
}
/** Örtme haritası: kapağa bağlı, kapak oynayınca değişmez; yalnız ıslaklıkla yeniden kurulur (~15 ms). */
export function kirpikHarita(k: Kirpik[], e: Egri): { harita: ReturnType<typeof boylar>; egim: [number, number, number, number] } {
  const { w, h, x0, x1, o1 } = KHARITA, v = new Uint8Array(w * h * 2), sx = w / (x1 - x0), sy = h / o1;
  [true, false].forEach((ust, kt) => { const F = kenarda(ust ? e.ustOn : e.altOn); for (const q of k) { if (q.ust !== ust) continue; const n = 90; for (let j = 0; j <= n; j++) { const t = j / n, p = kirpikNokta(q, t), f = F(p[0]), o = Math.hypot(p[0], p[2]) - Math.hypot(f[0], f[2]); if (o < 0) continue;
      const R = kirpikYari(q, t), X = (p[0] - x0) * sx, Y = o * sy, rx = Math.max(0.5, R * sx); for (let b = Math.floor(Y); b <= Y + 1; b++) for (let a = Math.floor(X - rx - 1); a <= X + rx + 1; a++) { if (a < 0 || b < 0 || a >= w || b >= h) continue; const d = kis(rx + 0.5 - Math.abs(a + 0.5 - X)) * Math.min(1, R * sx * 2), z = (b * w + a) * 2 + kt; v[z] = Math.max(v[z], 255 * d); } } } });
  return { harita: boylar(v, w, h, 2), egim: kirpikEgim(k, e, 90) };
}
void vek;
