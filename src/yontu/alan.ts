/** Başın bütün uzaklık alanı (bakışımlı, x ≥ 0, mm): kaba baş + burun + göz + ağız + kulak + boyun. */
import { ADAM } from './adam.ts';
import { kisiBasina, type Agiz, type Boyun, type Burun, type Goz, type Kisi } from './kisi.ts';
import { boru, cizgi, elips, gecis, kipKur, kure, smax, smin, type Alan } from './sdf.ts';
import { tabanKur } from './taban.ts';
import { kulakKur } from './kulak.ts';

export const GOZ = ADAM.goz.merkez, R = 11.6;

function burunKur(v: Burun): Alan {
  const zd = cizgi(v.sirt), w = cizgi(v.en), uc = elips(...v.uc), kubbe = elips(...v.kubbe), alt = elips(...v.alt), kol = boru(v.kol, 7, 7), kanat = boru(v.kanat, 9, 14), kenar = boru(v.kenar, 9, 14), delik = elips(...v.delik), ic = elips(...v.ic), dolgu = boru(v.dolgu, 8, 16), { dip, kat: q, on: [o0, o1] } = v;
  return (x, y, z) => {
    const a = zd(y); let s = smax((z - a) * 0.86, (x - w(y)) * 0.9 + (z - a) * 0.43, 10 * q); s = smax(s, -(y + dip), 14 * q);
    let t = smin(smin(uc(x, y, z), kubbe(x, y, z), 7 * q), alt(x, y, z), 4 * q); t = smin(t, smin(s, dolgu(x, y, z), 10 * q), 7 * q);
    t = smin(t, kol(x, y, z), 2.5 * q); const k = smin(kanat(x, y, z), kenar(x, y, z), 10 * q); t = smin(t, k, (4 + 3 * gecis(o0, o1, z)) * q);
    return smax(t, -smin(delik(x, y, z), ic(x, y, z), 3 * q), 2.8 * q);
  };
}

/** Göz yarığının üst ve alt çizgisi (önden bakışta; adam). */
export const kapakUst = cizgi(ADAM.goz.ust), kapakAlt = cizgi(ADAM.goz.alt);

function gozKur(v: Goz): (x: number, y: number, z: number, yuz: number) => number {
  const [ex, ey, ez] = v.merkez, [tx, ty, tz, tr] = v.tumsek, [d0, d1] = v.dis, k1 = kure(ex, ey, ez, 12.78), k2 = kure(tx, ty, tz, tr), a = v.parca ?? 8, kiv = boru(v.kivrim, a, 14), tor = boru(v.torba, a, 7), ust = boru(v.kenar, a, 6), uk = cizgi(v.kenar.map((q) => [q[0], q[1]])), yk = cizgi(v.kivrim.map((q) => [q[0], q[1]])), dibi = cizgi(v.dibi), kapakUst = cizgi(v.ust), kapakAlt = cizgi(v.alt);
  return (x, y, z, yuz) => {
    if (x < 5 || x > 68 || y < -14 || y > 42 || z < 46) return yuz; const r = Math.sqrt((x - ex) ** 2 + (y - ey) ** 2 + (z - ez) ** 2);
    let d = smin(yuz, smin(k1(x, y, z), k2(x, y, z), 5), 3); d = smin(d, tor(x, y, z), 7);
    {
      const s = 13.2 / Math.max(6, r), Y = ey + (y - ey) * (1 + (s - 1) * (y > ey ? 0.25 : 0.9)), X = ex + (x - ex) * (1 + (s - 1) * 0.3), u = kapakUst(X), a = kapakAlt(X);
      const yar = Math.max(Y - u, a - Y) * 0.93, dip = smin(r - (R - 0.9), z - dibi(x - 0.22 * (y - v.pinar) ** 2), 1.2); d = smax(d, -Math.max(yar, -dip), 0.7);
    }
    d = smin(d, ust(x, y, z), 0.5 + 3 * gecis(-0.2, 2.5, y - uk(x)));
    return smin(d, kiv(x, y, z), 0.8 + 6 * gecis(-0.5, 5, y - yk(x)) + 4 * gecis(d0, d1, x));
  };
}

function agizKur(v: Agiz): (x: number, y: number, z: number, yuz: number) => number {
  const uy = cizgi(v.uy), ur = cizgi(v.ur), uz = cizgi(v.uz), ay = cizgi(v.ay), ar = cizgi(v.ar), az = cizgi(v.az), [k0, k1, k2, k3] = v.kutu, [du, da] = v.der, [y0, y1] = v.yum ?? [3.2, 2.6];
  const dudak = (y: number, z: number, yc: number, ry: number, on: number, dik: number, der: number) => { const rz = der * ry, a = (y - yc) / ry, b = (z - on + rz) / rz, k0 = Math.sqrt(a * a + b * b), k1 = Math.sqrt(a * a / (ry * ry) + b * b / (rz * rz)); return k1 < 1e-6 ? -ry : k0 * (k0 - 1) / k1 * dik; };
  return (x, y, z, yuz) => {
    if (x > k0 || y < k1 || y > k2 || z < k3) return yuz; const dik = 1 / Math.sqrt(1 + (v.egim * x) ** 2), son = 0.09 * Math.max(0, x - v.son) ** 2;
    const u = dudak(y, z, uy(x), Math.max(0.4, ur(x)), uz(x), dik, du) + son, a = dudak(y, z, ay(x), Math.max(0.4, ar(x)), az(x), dik, da) + son;
    return smin(yuz, smin(u, a, 0.5), y0 + y1 * gecis(4, 18, x));
  };
}

function boyunKur(v: Boyun): Alan {
  const scm = boru(v.scm, 4), kopru = boru(v.kopru, 4), elma = elips(...v.elma), soluk = boru(v.soluk, 2);
  return (x, y, z) => smin(smin(smin(scm(x, y, z), kopru(x, y, z), 14), soluk(x, y, z), 8), elma(x, y, z), 9);
}

const hazir = new Map<Kisi, () => Alan>();
/** 4 mm'lik kaba baş ızgarası hesaplanmayıp buradan gelsin (sayı tablosu). İlk `alanKur`dan önce verilir. */
export const tabanVer = (kur: () => Alan, kisi = ADAM) => { hazir.set(kisi, kur); };
/** Kaba baş + boyun, 4 mm ızgarada. */
export function tabanHesapla(kisi = ADAM): Alan { const boyun = boyunKur(kisi.boyun); return tabanKur((x, y, z, d) => (y < 0 ? smin(d, boyun(x, y, z), 12 + 10 * gecis(-160, -185, y)) : d), 4, kisi.taban); }

const kur = kisiBasina((kisi): Alan => {
  const burun = burunKur(kisi.burun), goz = gozKur(kisi.goz), agiz = agizKur(kisi.agiz), kulak = kulakKur(kisi.kulak), taban = (hazir.get(kisi) ?? (() => tabanHesapla(kisi)))(), [ky, kx] = kisi.boyun.kesim;
  return (x, y, z) => {
    let d = taban(x, y, z);
    if (y < -225) d = smax(d, -(y + ky), 8); if (x > 140) d = smax(d, x - kx, 8);
    if (z > 40 && y > -75 && y < 60) {
      if (x < 28 && y < 42 && y > -42 && d > -14) d = smin(d, burun(x, y, z), 5);
      d = goz(x, y, z, d); d = agiz(x, y, z, d);
    }
    if (x > 50 && y > -50 && y < 50) d = kulak(x, y, z, d);
    return d;
  };
});
/** Başın alanı; kişi başına ilk çağrıda kurulur, sonra hep aynı örnek döner. */
export const alanKur = (kisi = ADAM): Alan => kur(kisi);
/** Alanın değeri ve eğimi: [d, gx, gy, gz]; p: baş düzeninde mm, x'in iki yanı da olur. Newton adımı: p −= d·g / |g|². İlk çağrı alanı kurar. */
export function yuzeyDeger(p: ArrayLike<number>, kisi = ADAM): [number, number, number, number] {
  const f = kur(kisi), s = p[0] < 0 ? -1 : 1, x = s * p[0], y = p[1], z = p[2], e = 0.05;
  kipKur(1); const d = f(x, y, z); kipKur(2); const a = f(x + e, y, z), b = f(x, y + e, z), c = f(x, y, z + e); kipKur(0); return [d, s * (a - d) / e, (b - d) / e, (c - d) / e];
}
/** Küp boyu: 0 → h, 1 → 2h, 2 → 4h. */
export const duzey = (kisi = ADAM) => (x: number, y: number, z: number): number => {
  if (y > -44 && y < 42 && x > kisi.kulak.O[0] - 13 && z > -36 && z < 16) return 0;
  if (z > 66 && y > -72 && y < 26 && x < 55) { if (y > 0 ? x > 12 : y > -36 ? x < 34 : x < 38) return 0; return 1; }
  if (z > 74 && y > 26 && y < 80 && x < 50) return 0;
  if (z > 28 && y > -112 && y < 110) return 1;
  return y < -40 && z > -30 && y > -200 && x < 70 ? 1 : 2;
};
