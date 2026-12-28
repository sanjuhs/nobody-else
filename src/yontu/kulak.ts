/** Kulak kendi düzleminde kurulur: u arkaya, v yukarı, w dışarı (mm). Levha oyulur (konka + simba, skafa, üçgen çukur), üstüne kıvrımlar konur. */
import { ADAM } from './adam.ts';
import { kisiBasina, type Elips, type Kulak } from './kisi.ts';
import { boru, elips, gecis, smax, smin } from './sdf.ts';

const eks = (a: number[]) => { const l = Math.hypot(...a); return a.map((q) => q / l); }, carp = (a: number[], b: number[]) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const eksenler = (k: Kulak) => { const V = eks(k.V), W = eks(carp(eks(k.geri), V)); return [carp(V, W), V, W]; }, eksen = kisiBasina((k) => eksenler(k.kulak));
/** Baş düzeninden kulak düzlemine (mm; ölçeklenmemiş). */
export const kulakta = (p: number[], kisi = ADAM) => { const d = p.map((q, k) => q - kisi.kulak.O[k]); return eksen(kisi).map((e) => d[0] * e[0] + d[1] * e[1] + d[2] * e[2]); };

export function kulakKur(k: Kulak): (x: number, y: number, z: number, bas: number) => number {
  const { O, olcek, elips: e, boru: b } = k, [U, V, W] = eksenler(k), t = 1 / olcek, E = (q: Elips) => elips(q[0], q[1], q[2], 13), kaba = elips(...e.kaba), levha = elips(...e.levha), sirt = E(e.sirt), meme = E(e.meme), kok = E(e.kok), antit = E(e.antit), ucgen = E(e.ucgen), centik = E(e.centik);
  const heliks = boru(b.heliks, 6, 10), arka = boru(b.arka, 4, 12), koku = boru(b.koku, 6, 6), anti = boru(b.anti, 6, 6), bacak = boru(b.bacak, 4, 6), skafa = boru(b.skafa, 6, 6);
  // Tragus: yanağın geriye süren kapağı; oyuktan sonra konur, kulak yolunun önünü yarı örter.
  const tragus = boru(b.tragus, 6, 8), tragusKok = E(e.tragusKok), konka = E(e.konka), simba = E(e.simba), birles = E(e.birles);
  // Kulak yolu: konka tabanının önünde oval huni, öne ve içe kıvrılarak daralır.
  const agiz = E(e.agiz), delik = boru(b.delik, 4, 6);
  return (x, y, z, yuz) => {
    const X = x - O[0], Y = y - O[1], Z = z - O[2]; if (X * X + Y * Y + Z * Z > 55 * 55) return yuz; const u = (X * U[0] + Y * U[1] + Z * U[2]) * t, v = (X * V[0] + Y * V[1] + Z * V[2]) * t, w = (X * W[0] + Y * W[1] + Z * W[2]) * t, bas = yuz * t;
    if (kaba(u, v, w) > 11) return yuz;
    let d = smin(levha(u, v, w), sirt(u, v, w), 6); d = smin(d, smin(meme(u, v, w), kok(u, v, w), 6), 5); d = smin(d, smin(anti(u, v, w), bacak(u, v, w), 4), 4); d = smin(d, antit(u, v, w), 3.5);
    d = smin(d, arka(u, v, w), 8); d = smax(d, -skafa(u, v, w), 3); d = smax(d, -ucgen(u, v, w), 3.5); d = smin(d, heliks(u, v, w), 3.4 + 5 * gecis(-0.5, 2, -w));
    d = smin(bas, d, 2.5 + 4 * gecis(-14, 4, -u));
    d = smax(d, -smin(smin(konka(u, v, w), simba(u, v, w), 3), birles(u, v, w), 3), 2.6); d = smin(d, koku(u, v, w), 3); d = smax(d, -smin(agiz(u, v, w), delik(u, v, w), 3), 3.4);
    d = smin(d, smin(tragus(u, v, w), tragusKok(u, v, w), 3), 2.8); return smax(d, -centik(u, v, w), 3) * olcek;
  };
}
