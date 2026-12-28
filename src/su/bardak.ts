/** BARDAK: düz, kalın dipli su bardağı; duruşu ve iki hazır atış. Yerel kare: köken dışta dibin ortası, +y ağza doğru. Metre. */
export type V3 = [number, number, number];
/** p: dibin dünya yeri; q: birim dördey (x, y, z, w). */
export interface Poz { p: V3; q: [number, number, number, number] }
/** İç yarıçap, boy, dış yarıçap, dip kalınlığı. */
export const BARDAK = { ic: 0.0295, boy: 0.102, dis: 0.032, taban: 0.009 };
export const eksenAci = (e: V3, a: number): Poz['q'] => { const l = Math.hypot(...e), s = Math.sin(a / 2) / l; return [e[0] * s, e[1] * s, e[2] * s, Math.cos(a / 2)]; };
export const carp = (a: Poz['q'], b: Poz['q']): Poz['q'] => [a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1], a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0], a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3], a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2]];
export function ara(a: Poz, b: Poz, t: number): Poz { const d = a.q[0] * b.q[0] + a.q[1] * b.q[1] + a.q[2] * b.q[2] + a.q[3] * b.q[3], s = d < 0 ? -1 : 1, q = a.q.map((v, i) => v + t * (s * b.q[i] - v)) as Poz['q'], l = Math.hypot(...q); return { p: a.p.map((v, i) => v + t * (b.p[i] - v)) as V3, q: q.map((v) => v / l) as Poz['q'] }; }
/** Yerel → dünya ve tersi (WGSL sütun düzeni). */
export function matris({ p, q: [x, y, z, w] }: Poz): { ileri: number[]; geri: number[] } {
  const R = [[1 - 2 * (y * y + z * z), 2 * (x * y - z * w), 2 * (x * z + y * w)], [2 * (x * y + z * w), 1 - 2 * (x * x + z * z), 2 * (y * z - x * w)], [2 * (x * z - y * w), 2 * (y * z + x * w), 1 - 2 * (x * x + y * y)]], t = [0, 1, 2].map((j) => -(R[0][j] * p[0] + R[1][j] * p[1] + R[2][j] * p[2]));
  return { ileri: [R[0][0], R[1][0], R[2][0], 0, R[0][1], R[1][1], R[2][1], 0, R[0][2], R[1][2], R[2][2], 0, ...p, 1], geri: [R[0][0], R[0][1], R[0][2], 0, R[1][0], R[1][1], R[1][2], 0, R[2][0], R[2][1], R[2][2], 0, ...t, 1] };
}
export function rasgele(t: number): () => number { let s = t >>> 0; return () => { s = (s + 0x6d2b79f5) >>> 0; let x = Math.imul(s ^ (s >>> 15), 1 | s); x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x; return ((x ^ (x >>> 14)) >>> 0) / 4294967296; }; }
const yum = (t: number): number => { const x = Math.min(1, Math.max(0, t)); return x * x * x * (x * (6 * x - 15) + 10); };

/** Hazır atış: zamana göre duruş ve bittiği an. */
export interface Atis { ad: 'savur' | 'dok'; poz(t: number): Poz; /** bardağın görüntüden çıktığı an, sn */ son: number; /** suyun ortasının hedefe vardığı an, sn (denenmiş atışta) */ varis?: number }
/**
 * savur: kameranın solundan yüze; el 0,2 sn'de hızlanır, birden durur: su tabaka hâlinde ağızdan çıkar.
 * dok: alnın üstünden yavaş eğme. Her tohum yönü, hızı, eğimi biraz değiştirir.
 */
export function atis(ad: Atis['ad'], tohum: number): Atis {
  const r = rasgele(tohum * 7919 + 13), s = (g: number) => (r() * 2 - 1) * g;
  if (ad === 'dok') {
    const x = 0.05 + s(0.01), y = 0.152 + s(0.006), z = 0.094 + s(0.006), T = 1.6 + s(0.2), yon = 0.5 + s(0.25), eks: V3 = [-Math.sin(yon), 0, Math.cos(yon)], agiz: V3 = [x, y, z];
    // Ağız kenarı sabit nokta çevresinde döner: eğdikçe dip yükselir.
    return { ad, son: T + 2.2, poz(t) { const a = 0.58 * yum(t / 0.8) + 1.44 * yum((t - 0.3) / T) - 1.0 * yum((t - T - 0.9) / 0.8), q = eksenAci(eks, a), n = Math.hypot(eks[0], eks[2]), yan: V3 = [-eks[2] / n, 0, eks[0] / n], k: V3 = [yan[0] * BARDAK.dis, BARDAK.boy, yan[2] * BARDAK.dis], R = matris({ p: [0, 0, 0], q }).ileri, d = [0, 1, 2].map((i) => R[i] * k[0] + R[4 + i] * k[1] + R[8 + i] * k[2]), git = yum((t - T - 1.0) / 0.9); return { p: [agiz[0] - d[0] - 0.35 * git, agiz[1] - d[1] + 0.25 * git + 0.05 * (1 - yum(t / 0.7)), agiz[2] - d[2] + 0.1 * git], q }; } };
  }
  const bas: V3 = [-0.44 + s(0.02), -0.17 + s(0.015), 0.42 + s(0.03)], hed: V3 = [0.0 + s(0.012), 0.055 + s(0.015), 0.1], d = hed.map((v, i) => v - bas[i]) as V3, l = Math.hypot(...d), u = d.map((v) => v / l) as V3, V = 3.4 + s(0.3), t0 = 0.22, hiz = 0.13 + s(0.01), L = (V * hiz) / 2, dur = 0.05;
  const yat = Math.hypot(u[0], u[2]), eks: V3 = [u[2] / yat, 0, -u[0] / yat], burgu = s(0.25);
  // Yol: geri çekilme → sabit ivmeyle hızlanma → sert duruş → geri dönüş. Eksen, ivme + yerçekimi yönünü izler: su bardakta kalır.
  const yol = (t: number): number => { if (t < 0) return 0; if (t < hiz) { const x = t / hiz; return L * x * x * x * (2 - x) * 1.0; } const k = Math.min(t - hiz, dur); return L + V * k - (0.5 * V * k * k) / dur; };
  return { ad, son: 0.95, poz(t) { const g = -0.05 * yum(t / t0), w = t - t0, y = yol(w) + g, geri = yum((w - hiz - dur - 0.05) / 0.38), a = 0.55 * yum(t / t0) + 0.72 * yum((w + 0.02) / 0.09) + 0.42 * yum((w - hiz + 0.015) / (dur + 0.03)) - 0.9 * geri; return { p: [bas[0] + u[0] * y - 0.3 * geri, bas[1] + (u[1] + 0.12) * y - 0.12 * geri, bas[2] + u[2] * y + 0.15 * geri], q: carp(eksenAci([0, 1, 0], burgu), eksenAci(eks, a)) }; } };
}

/** Atış isteği (alet kolu; `alet/tur.ts` `Atim` ile aynı). */
export interface Atim { hedef: V3; hiz: number; burgu: number; varis: number; tohum: number }
/** Savuruş: geri çekilme süresi, hızlanma, duruş. Kol geriden gelip yüzden uzakta durur ki su son 15–20 cm'yi serbest uçsun: havadaki gövde görünür. */ const T0 = 0.18, HIZ = 0.1, DUR = 0.045;
/** Su bardaktan ayrılıp hedefe varana dek geçen süre, sn (kolun `varis` kestirimi bununla kurulabilir). */
export const varisi = (p: V3, q: Pick<Atim, 'hedef' | 'hiz'>): number => { const l = Math.hypot(...q.hedef.map((v, i) => v - p[i])); return T0 + HIZ + Math.max(0.02, l - (q.hiz * HIZ) / 2 - BARDAK.boy) / q.hiz; };
/**
 * Elin duruşundan ve hızından atış: bardak nerede, nasıl eğikse oradan başlar; el hızı 60 ms'de söner, sonra savuruş (geri çekilme → hızlanma → sert duruş → geri dönüş).
 * Yön: uçuşta düşülecek pay kadar yukarı. Eğme bardağın o anki eğiminden sürer.
 */
export function atisElden(p0: Poz, q: Atim, v0: V3 = [0, 0, 0]): Atis {
  // Nişan: su bardaktan tam elin yönünde ve hızında çıkmaz (dönme, erken taşma, yakında kısalan kol). Atış önce tanelerle denenir, sapması kadar öteye nişan alınır.
  let iyi: Atis | null = null, enAz = 9, hiz = Math.min(3.8, Math.max(2.9, q.hiz));
  for (let tur = 0; tur < 4 && enAz > 0.02; tur++, hiz *= 1.12) { let h: V3 = [...q.hedef]; for (let i = 0; i < 6; i++) {
    const A = kolYolu(p0, { ...q, hiz, hedef: h }, v0, q.hedef), s = varanSu(A, q.hedef, 20); if (!s) { iyi ??= A; break; } const e = q.hedef.map((v, j) => v - s.yer[j]) as V3, u = Math.hypot(...e) + 0.1 * s.yay; if (u < enAz) { enAz = u; iyi = A; A.varis = s.an; } if (Math.hypot(...e) < 0.006) break;
    h = h.map((v, j) => v + 1.1 * e[j]) as V3; const l = Math.hypot(...h.map((v, j) => v - q.hedef[j])); if (l > 0.5) h = h.map((v, j) => q.hedef[j] + ((v - q.hedef[j]) * 0.5) / l) as V3; } }
  return iyi ?? kolYolu(p0, q, v0);
}
/** Bardaktaki suyun denemesi: birbirine değmeyen 48 tane, sürtünmesiz çeper. Hedefin düzlemini (bakış: bardaktan hedefe) deldikleri orta yer, yayılma ve an; hiçbiri varmazsa null. */
export function varanSu(A: Atis, hedef: V3, N = 48): { yer: V3; yay: number; an: number; pay: number } | null {
  const dt = 1 / 400, B = BARDAK, x = new Float64Array(3 * N), v = new Float64Array(3 * N), bitti = new Uint8Array(N), P0 = A.poz(0), m0 = matris(P0).ileri, d0 = hedef[0] - P0.p[0], d2 = hedef[2] - P0.p[2], l = Math.hypot(d0, d2) || 1, nx = d0 / l, nz = d2 / l, vur: number[][] = [];
  for (let i = 0; i < N; i++) { const r = B.ic * 0.94 * Math.sqrt((i + 0.5) / N), a = i * 2.39996, y = B.taban + 0.003 + ((i * 0.618034) % 1) * 0.07, q0 = r * Math.cos(a), q2 = r * Math.sin(a); for (let c = 0; c < 3; c++) x[3 * i + c] = m0[c] * q0 + m0[4 + c] * y + m0[8 + c] * q2 + m0[12 + c]; }
  for (let t = dt; t < 0.75; t += dt) {
    const { ileri: M, geri: G } = matris(A.poz(t)); let kal = 0;
    for (let i = 0; i < N; i++) { if (bitti[i]) continue; kal++; const o = 3 * i, a0 = x[o], a1 = x[o + 1], a2 = x[o + 2]; v[o + 1] -= 9.81 * dt; let b0 = a0 + v[o] * dt, b1 = a1 + v[o + 1] * dt, b2 = a2 + v[o + 2] * dt, y0 = G[0] * b0 + G[4] * b1 + G[8] * b2 + G[12], y1 = G[1] * b0 + G[5] * b1 + G[9] * b2 + G[13], y2 = G[2] * b0 + G[6] * b1 + G[10] * b2 + G[14]; const r = Math.hypot(y0, y2);
      if (y1 < B.boy && r < B.dis + 0.012 && y1 > -0.03 && (y1 < B.taban || r > B.ic)) { y1 = Math.max(y1, B.taban); if (r > B.ic) { y0 *= B.ic / r; y2 *= B.ic / r; } b0 = M[0] * y0 + M[4] * y1 + M[8] * y2 + M[12]; b1 = M[1] * y0 + M[5] * y1 + M[9] * y2 + M[13]; b2 = M[2] * y0 + M[6] * y1 + M[10] * y2 + M[14]; v[o] = (b0 - a0) / dt; v[o + 1] = (b1 - a1) / dt; v[o + 2] = (b2 - a2) / dt; }
      const s0 = (a0 - hedef[0]) * nx + (a2 - hedef[2]) * nz, s1 = (b0 - hedef[0]) * nx + (b2 - hedef[2]) * nz; if (s0 < 0 && s1 >= 0) { const k = s0 / (s0 - s1); vur.push([a0 + k * (b0 - a0), a1 + k * (b1 - a1), a2 + k * (b2 - a2), t]); bitti[i] = 1; } else if (b1 < hedef[1] - 0.6) bitti[i] = 1;
      x[o] = b0; x[o + 1] = b1; x[o + 2] = b2; }
    if (!kal) break;
  }
  if (vur.length < N / 6) return null; const ort = (c: number) => { const s = vur.map((q) => q[c]).sort((a, b) => a - b); return s[s.length >> 1]; }, yer = [ort(0), ort(1), ort(2)] as V3; return { yer, yay: Math.sqrt(vur.reduce((s, q) => s + (q[0] - yer[0]) ** 2 + (q[1] - yer[1]) ** 2 + (q[2] - yer[2]) ** 2, 0) / vur.length), an: ort(3), pay: vur.length / N };
}
export function kolYolu(p0: Poz, q: Atim, v0: V3 = [0, 0, 0], /** gerçek hedef: kol ondan uzakta durur */ asil: V3 = q.hedef): Atis {
  const V = Math.min(5.2, Math.max(2.2, q.hiz)), d = q.hedef.map((v, i) => v - p0.p[i]) as V3, l = Math.max(0.12, Math.hypot(...d)), u = d.map((v) => v / l) as V3, L = (V * HIZ) / 2, ucus = Math.max(0.02, l - L - BARDAK.boy) / V, kal = (4.905 * ucus) / V + 0.02, yat = Math.max(1e-3, Math.hypot(u[0], u[2])), eks: V3 = [u[2] / yat, 0, -u[0] / yat], y = matris(p0).ileri.slice(4, 7), egik = Math.atan2(y[0] * (u[0] / yat) + y[2] * (u[2] / yat), y[1]), son = 1.69, /* bardağın son eğimi atış yönünü izler; dik atışta yatay bardak suyu aşağı döküyordu */ kat = Math.max(0.25, (son - Math.asin(Math.max(-0.9, Math.min(0.95, u[1]))) - egik) / son);
  // Yakından atışta kol yüze girmesin: yol, hedefe bir bardak boyu kala biter.
const yer = Math.max(-0.2, Math.min(0.1, Math.hypot(...asil.map((v, i) => v - p0.p[i])) - BARDAK.boy - 0.19)), kulac = L + V * DUR * 0.5, cek = Math.min(0.3, Math.max(0.05, kulac - yer)) /* hız kısılmaz, kol o kadar geriden gelir */, dar = Math.min(1, (yer + cek) / kulac), yol = (t: number): number => { if (t < 0) return 0; if (t < HIZ) { const x = t / HIZ; return dar * L * x * x * x * (2 - x); } const k = Math.min(t - HIZ, DUR); return dar * (L + V * k - (0.5 * V * k * k) / DUR); };
  return { ad: 'savur', son: 0.95, poz(t) { const s = Math.max(0, t), g = -cek * yum(s / T0), w = s - T0, m = yol(w), geri = yum((w - HIZ - DUR - 0.02) / 0.25), el = 0.06 * (1 - Math.exp(-s / 0.06)), a = kat * (0.55 * yum(s / T0) + 0.72 * yum((w + 0.02) / 0.09) + 0.42 * yum((w - HIZ + 0.015) / (DUR + 0.03))) - 0.9 * geri; return { p: [0, 1, 2].map((i) => p0.p[i] + v0[i] * el + (u[i] + (i === 1 ? kal : 0)) * m + (i === 1 ? 0.7 : 1) * u[i] * g /* geri çekiliş yatay: bardak g'den hızlı inerse su içinde kalmaz */ + [-0.26 * u[0] / yat, -0.2, -0.26 * u[2] / yat][i] * geri) as V3, q: carp(eksenAci([0, 1, 0], q.burgu * yum(s / T0)), carp(eksenAci(eks, a), p0.q)) }; } };
}
