/**
 * İris haritası (saf işlemci, tohumlu). Kutupsal: x = açı (0…2π, +x'ten +y'ye), y = ρ (0 göz bebeği kenarı, 1 kök).
 * renk: sRGB + A (oyuk karanlığı); yukseklik: mm (0 = iris düzlemi, + öne). Çizim, göz bebeği rp olunca r = rp + ρ(5,9 − rp) alır.
 */
import { GRI_YESIL, type Iris } from './kisilik.ts';
import { OLCU, ara, boylar, gauss, gurultu1, gurultu2, kis, rasgele, sRGB, yum, type V3 } from './olcu.ts';
export const IRIS = { w: 2048, h: 512, rp0: 1.65, enYuksek: 0.2 } as const;
export interface IrisHarita { renk: ReturnType<typeof boylar>; yukseklik: { v: Float16Array<ArrayBuffer>; w: number; h: number }[] }
const TAU = 2 * Math.PI, YARI = [0.1, 0.28, 0.5, 0.7, 0.86];

export function irisKur(tohum: number, ek: { lekeli?: boolean; iris?: Iris } = {}): IrisHarita {
  const I = ek.iris ?? GRI_YESIL, GRI = I.ana, AMBER = I.halka;
  const { w: W, h: H, rp0 } = IRIS, r = rasgele(tohum), C = new Float32Array(W * H * 3), Y = new Float32Array(W * H), teksel = TAU / W, yer = (rho: number): number => rp0 + rho * (OLCU.iris - rp0);
  const G = (cx: number, cy: number): ((x: number, y: number) => number) => { const g = gurultu2(Math.floor(r() * 2 ** 31), cx, cy); return (t, y) => g(t / TAU * cx, y * cy); };
  // Çukurlar (Fuchs): yakanın hemen dışında büyük, kökte küçük. Lifler çevresinden dolanır.
  const cukur: { t: number; p: number; a: number; b: number; d: number }[] = [], yakaG = gurultu1(Math.floor(r() * 1e9), 11), yakaI = gurultu1(Math.floor(r() * 1e9), 46);
  const yaka = (t: number): number => 0.30 + 0.055 * yakaG(t / TAU * 11) + 0.018 * yakaI(t / TAU * 46);
  for (let i = 0, n = 9 + Math.floor(r() * 5); i < n; i++) { const t = (i + 0.7 * r()) / n * TAU; cukur.push({ t, p: yaka(t) + 0.06 + 0.10 * r(), a: 0.15 + 0.28 * r(), b: 0.08 + 0.10 * r(), d: 0.07 + 0.05 * r() }); }
  for (let i = 0, n = 5 + Math.floor(r() * 4); i < n; i++) { const t = r() * TAU; cukur.push({ t, p: yaka(t) - 0.10 * r() - 0.03, a: 0.08 + 0.10 * r(), b: 0.05 + 0.05 * r(), d: 0.05 }); }
  for (let i = 0, n = 14 + Math.floor(r() * 9); i < n; i++) cukur.push({ t: r() * TAU, p: 0.80 + 0.13 * r(), a: 0.07 + 0.12 * r(), b: 0.05 + 0.06 * r(), d: 0.05 });
  if (I.altin) for (let i = 0, n = 26; i < n; i++) { const t = (i + 0.8 * r()) / n * TAU; cukur.push({ t, p: yaka(t) + 0.015 + 0.05 * r(), a: 0.10 + 0.16 * r(), b: 0.045 + 0.055 * r(), d: 0.03 + 0.03 * r() }); } // yakanın altın topaklarının arasındaki taç yaprağı gibi çukurlar
  const fark = (a: number, b: number): number => { const d = (a - b) / TAU; return (d - Math.round(d)) * TAU; };
  const salla1 = G(46, 3), salla2 = G(18, 2), salla3 = G(110, 5);
  const kay = (t: number, rho: number): number => {
    let q = t + 0.050 * salla1(t, rho) + 0.045 * salla2(t, rho) + 0.014 * salla3(t, rho); const m = yer(rho);
    for (const c of cukur) { const y = (rho - c.p) * (OLCU.iris - rp0) / c.a; if (Math.abs(y) > 1.6) continue; const x = fark(q, c.t) * m / c.b, g = Math.exp(-1.2 * y * y) * (1 - (y / 1.6) ** 2); if (Math.abs(x) < 3) q += (x >= 0 ? 1 : -1) * c.b / m * g * Math.exp(-0.9 * Math.abs(x)) * (1 - Math.abs(x) / 3) * 0.95; }
    return q;
  };
  // Alt katman: koyu gri mavi, bulutlu.
  const dolu = 1.1 * (1 - I.lif); /* pigment liflerin arasını doldurur */ const bulut = G(30, 6), bulut2 = G(120, 18);
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) { const t = i * teksel, rho = (j + 0.5) / H, b = (0.62 + 0.25 * bulut(t, rho) + 0.16 * bulut2(t, rho)) * (1 + 0.7 * (1 - yum(0.22, 0.36, rho))), o = j * W + i; C[o * 3] = GRI[0] * (0.40 + dolu) * b; C[o * 3 + 1] = GRI[1] * (0.44 + dolu) * b; C[o * 3 + 2] = GRI[2] * (0.56 + dolu) * b; Y[o] = -0.07 + 0.012 * bulut2(t, rho); }
  /** Lif: θ0'dan başlayan, akışa uyan tel. kalin, yuk mm. */
  const lif = (t0: number, r0: number, r1: number, kalin: number, yuk: number, renk: V3, ort: number, ozel: number): void => {
    const g = gurultu1(Math.floor(r() * 1e9)), g2 = gurultu1(Math.floor(r() * 1e9)), sik = 2 + 3 * r(), faz = r() * 50, satir = (OLCU.iris - rp0) / H; let once = NaN; // eğik geçen lif: kalınlık ve kenar yumuşatma eğime göre
    for (let j = Math.max(0, Math.floor(r0 * H)); j < Math.min(H, r1 * H); j++) {
      const rho = (j + 0.5) / H, m = yer(rho), uc = yum(r0, r0 + 0.07, rho) * (1 - yum(r1 - 0.12, r1, rho)), c = kay(t0 + ozel * g(rho * sik + faz), rho) / teksel, eg = Math.min(6, Math.abs(c - (Number.isNaN(once) ? c : once))), kes = Math.hypot(1, eg * m * teksel / satir), yA = Math.max(1, eg), y0 = kalin * (0.75 + 0.35 * g2(rho * 5 + faz)) * (0.35 + 0.65 * uc) * 0.5 / (m * teksel) * kes, y = Math.max(y0, 0.75 * yA), a0 = ort * uc * Math.min(1, y0 / y), parlak = 1 + 0.35 * g2(rho * 9 + faz + 20);
      once = c;
      for (let i = Math.ceil(c - y - yA); i <= c + y + yA; i++) {
        const u = (i - c) / y, kap = kis((1 - Math.abs(u)) * y / yA + 0.5); if (kap <= 0) continue; const o = j * W + ((i % W) + W) % W, pr = Math.sqrt(Math.max(0, 1 - u * u)), a = a0 * kap, k = (0.62 + 0.38 * pr) * parlak;
        for (let q = 0; q < 3; q++) C[o * 3 + q] = ara(C[o * 3 + q], renk[q] * k, a); Y[o] = Math.max(Y[o], ara(Y[o], Y[o] * 0.45 + yuk * pr, a));
      }
    }
  };
  const tel = (k: number, s: number): V3 => { k = 1 + (k - 1) * I.lif; const p = 1 + 0.30 * I.lif * gauss(r); return [GRI[0] * k * p * (1 + 0.10 * s), GRI[1] * k * p, GRI[2] * k * p * (1 - 0.10 * s)]; };
  const katman = (n: number, kalin: number, yuk: number, k: number, ort: number, ozel: number): void => {
    for (let i = 0; i < n; i++) {
      const t = (i + r()) / n * TAU, y = yaka(t), kisa = r() < 0.35, b = kisa ? y + 0.5 * r() : y - 0.02 * r(), s = kisa ? b + 0.25 + 0.45 * r() : 0.97 + 0.12 * r(), c = tel(k * (0.7 + 0.7 * r()), gauss(r) * 0.6), w = kalin * (0.6 + 0.9 * r());
      lif(t, b, Math.min(1.12, s), w, yuk * (0.7 + 0.6 * r()), c, ort, ozel); if (r() < 0.30) lif(t + (0.02 + 0.05 * r()) * (r() < 0.5 ? -1 : 1), b + 0.04, Math.min(1.12, s), w * 0.7, yuk * 0.8, c, ort, ozel * 1.4);
    }
  };
  katman(150, 0.085, 0.010, 0.95, 0.70, 0.020); katman(230, 0.050, 0.035, 1.35, 0.72, 0.022); katman(300, 0.026, 0.055, 1.75, 0.66, 0.026);
  // Göz bebeği bölgesi: ince, düz ışınsal lifler, yakanın altından çıkar.
  for (let i = 0, n = 260; i < n; i++) { const t = (i + r()) / n * TAU; lif(t, 0.005, yaka(t) + 0.02 + 0.06 * r(), 0.020 + 0.05 * r(), 0.008 + 0.024 * r(), tel(0.75 + 0.7 * r(), 0.6), 0.30 + 0.35 * r(), 0.010); }
  // Yaka: birbirine dolanan, kopuk halka lifleri.
  for (let k = 0; k < 7; k++) {
    const g = gurultu1(Math.floor(r() * 1e9), 60), v = gurultu1(Math.floor(r() * 1e9), 24), dp = (k - 3) * 0.011;
    for (let i = 0; i < W; i++) { const t = i * teksel, var_ = yum(-0.05, 0.6, v(t / TAU * 24)), kal = (0.018 + 0.022 * Math.abs(g(t / TAU * 60 + 9))) / (OLCU.iris - rp0) * H * (0.4 + 0.6 * var_), c = (yaka(t) + dp + 0.026 * g(t / TAU * 60)) * H;
      for (let j = Math.ceil(c - kal); j <= c + kal; j++) { if (j < 0 || j >= H) continue; const u = (j - c) / kal, pr = Math.sqrt(Math.max(0, 1 - u * u)), a = 0.30 * var_ * kis((1 - Math.abs(u)) * kal), o = j * W + i; for (let q = 0; q < 3; q++) C[o * 3 + q] = ara(C[o * 3 + q], GRI[q] * 1.45 * (0.6 + 0.4 * pr), a); Y[o] = Math.max(Y[o], ara(Y[o], 0.075 * pr + 0.01, a)); } }
  }
  // Çukurların kendisi: koyu taban, kenarı liflerle çevrili.
  for (const c of cukur) { const ly = c.a / (OLCU.iris - rp0) * H, lx = c.b / (yer(c.p) * teksel), cj = c.p * H, ci = c.t / teksel, sk = gurultu1(Math.floor(r() * 1e9), 9);
    for (let j = Math.max(0, Math.floor(cj - ly * 1.5)); j < Math.min(H, cj + ly * 1.5); j++) for (let i = Math.floor(ci - lx * 1.5); i < ci + lx * 1.5; i++) {
      const u = (i - ci) / lx, v = (j - cj) / ly, a0 = Math.atan2(v, u) / TAU * 9 + 9, d = Math.pow(Math.abs(u), 1.3) + Math.pow(Math.abs(v), 1.5) + 0.22 * sk(a0), a = 1 - yum(0.45, 1.0, d), o = j * W + ((i % W) + W) % W; if (a <= 0) continue;
      for (let q = 0; q < 3; q++) C[o * 3 + q] *= 1 - (I.altin ? 0.30 : 0.62) * a; Y[o] = ara(Y[o], -c.d, a); } }
  // Renk örtüleri: amber halka, leke, kök halkası, saçak.
  const am = G(7, 1), am2 = G(38, 3), kn = G(26, 1), kn2 = G(90, 2), genis = G(5, 4), sac = gurultu1(Math.floor(r() * 1e9), 52), sac2 = gurultu1(Math.floor(r() * 1e9), 150), bn1 = G(64, 12), bn2 = G(140, 26);
  const leke = Array.from({ length: ek.lekeli ? 4 : 1 }, () => ({ t: r() * TAU, p: 0.4 + 0.45 * r(), b: 0.10 + 0.15 * r(), g: gurultu1(Math.floor(r() * 1e9), 7) }));
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
    const t = i * teksel, rho = (j + 0.5) / H, o = (j * W + i) * 3, m = yer(rho), rk = rho + 0.13 * am(t, 0.3) + 0.06 * am2(t, rho), L = (C[o] * 0.3 + C[o + 1] * 0.6 + C[o + 2] * 0.1) / (GRI[0] * 0.3 + GRI[1] * 0.6 + GRI[2] * 0.1), a = I.halkaPay * (1 - yum(0.16, 0.52, rk)) * (I.halkaBas ? yum(I.halkaBas * 0.3, I.halkaBas * 2.2, rk) : 1);
    let cr = ara(C[o], AMBER[0] * L * 1.12, a), cg = ara(C[o + 1], AMBER[1] * L * 1.22, a), cb = ara(C[o + 2], AMBER[2] * L * 1.25, a); const g = (1 + 0.16 * genis(t, rho)) * (I.benek ? Math.max(0.45, 1 + I.benek * (1.1 * bn1(t, rho) + 0.9 * bn2(t, rho))) : 1); cr *= g; cg *= g; cb *= g * (1 + 0.10 * genis(t + 1, rho)) / (1 + 0.16 * genis(t, rho));
    for (const l of leke) { const dx = fark(t, l.t) * m, dy = (rho - l.p) * (OLCU.iris - rp0), uz = Math.hypot(dx, dy) / l.b; if (uz > 1.41) continue; /* gürültü en çok 0,25 azaltır: pay 0 */ const d = uz + 0.25 * l.g(Math.atan2(dy, dx) / TAU * 7 + 7), b = 0.75 * (1 - yum(0.6, 1.15, d)); if (b > 0) { cr = ara(cr, 0.070 * (0.5 + L * 0.5), b); cg = ara(cg, 0.030 * (0.5 + L * 0.5), b); cb = ara(cb, 0.012 * (0.5 + L * 0.5), b); } }
    if (I.altin) { const y0 = yaka(t), d0 = rho - y0 - 0.05 - 0.05 * bn1(t, 0.5), d = d0 / (d0 > 0 ? 0.10 + 0.05 * kn(t, 0.5) : 0.045), b = I.altin * Math.exp(-d * d) * yum(-0.30, 0.60, kn(t + 0.4, 0.5) + 0.7 * bn1(t + 0.4, rho) + 0.5 * bn2(t, rho)) * (0.35 + 0.65 * yum(0.25, 0.9, L)); cr = ara(cr, 0.240, b); cg = ara(cg, 0.182, b); cb = ara(cb, 0.066, b); const s = 1 + 0.38 * kn2(t, 0.5) * (1 - yum(y0 - 0.06, y0 + 0.04, rho)); cr *= s; cg *= s; cb *= s; } if (I.icKoyu) { const q = 1 - I.icKoyu * (1 - yum(0.03, 0.26, rk)); cr *= q; cg *= q; cb *= q; } const son = (1 - rho) * (OLCU.iris - rp0), hk = 1 - I.dis * (1 - yum(0.10, I.disEn, son + 0.16 * kn(t, 0) + 0.07 * kn2(t, 0))); cr *= hk; cg *= hk * 0.995; cb *= hk * 1.01; if (I.yari) { let q = 0; while (q < 3 && rho > YARI[q + 1]) q++; const f = yum(YARI[q], YARI[q + 1], rho + 0.03 * am2(t, rho)), c = I.yari; cr *= ara(c[q][0], c[q + 1][0], f); cg *= ara(c[q][1], c[q + 1][1], f); cb *= ara(c[q][2], c[q + 1][2], f); }
    const bas = rho * (OLCU.iris - rp0), sk = 1 - yum(0.045, 0.085, bas - 0.028 * sac(t / TAU * 52) - 0.012 * sac2(t / TAU * 150)); cr = ara(cr, 0.016, sk); cg = ara(cg, 0.008, sk); cb = ara(cb, 0.005, sk); const y = j * W + i; Y[y] = ara(Y[y], 0.035 + 0.02 * sac(t / TAU * 52), sk);
    C[o] = cr; C[o + 1] = cg; C[o + 2] = cb;
  }
  // Oyuk karanlığı: yükseklik eksi çevre ortalaması (iki ölçek).
  const bula = (a: Float32Array, rx: number, ry: number): Float32Array => {
    const b = new Float32Array(a.length), c = new Float32Array(a.length), nx = 2 * rx + 1;
    for (let j = 0; j < H; j++) { let s = 0; for (let i = -rx; i <= rx; i++) s += a[j * W + ((i + W) % W)]; for (let i = 0; i < W; i++) { b[j * W + i] = s / nx; s += a[j * W + ((i + rx + 1) % W)] - a[j * W + ((i - rx + W) % W)]; } }
    for (let i = 0; i < W; i++) { const q = (j: number): number => b[kis(j, 0, H - 1) * W + i]; let s = 0; for (let j = -ry; j <= ry; j++) s += q(j); for (let j = 0; j < H; j++) { c[j * W + i] = s / (2 * ry + 1); s += q(j + ry + 1) - q(j - ry); } } return c;
  };
  const b0 = bula(Y, 1, 1); for (let o = 0; o < Y.length; o++) Y[o] = 0.35 * Y[o] + 0.65 * b0[o]; // tek tekselli tırtık normali bozmasın
  const b1 = bula(Y, 5, 7), b2 = bula(Y, 18, 24), R8 = new Uint8Array(W * H * 4);
  for (let o = 0; o < W * H; o++) { const ao = kis(1 - 9 * Math.max(0, b1[o] - Y[o]) - 5 * Math.max(0, b2[o] - Y[o]), 0.18, 1); for (let q = 0; q < 3; q++) R8[o * 4 + q] = Math.round(255 * sRGB(kis(C[o * 3 + q]))); R8[o * 4 + 3] = Math.round(255 * ao); }
  const yb: IrisHarita['yukseklik'] = []; let v = Y, a: number = W, b: number = H;
  for (;;) { yb.push({ v: Float16Array.from(v), w: a, h: b }); if (a === 1 && b === 1) break; const A = Math.max(1, a >> 1), B = Math.max(1, b >> 1), n = new Float32Array(A * B), sx = a > 1 ? 1 : 0, sy = b > 1 ? a : 0; for (let j = 0; j < B; j++) for (let i = 0; i < A; i++) { const o = j * (b > 1 ? 2 : 1) * a + i * (a > 1 ? 2 : 1); n[j * A + i] = (v[o] + v[o + sx] + v[o + sy] + v[o + sx + sy]) / 4; } v = n; a = A; b = B; }
  return { renk: boylar(R8, W, H, 4), yukseklik: yb };
}
