/**
 * Başvuru çözücü (işlemci, 64 bit): köşe blok inişi (VBD). Kart çözücüsü (`coz.wgsl`) aynı sırayla aynı işlemi yapar; denetimi budur.
 * Yer değiştirme u saklanır (x = X + u). Dörtyüzlü başına F tutulur, köşe oynadıkça güncellenir.
 */
import { gevsekPay, type Ag } from './ag.ts';

export interface CozAyar { /** alt adım, sn */ h: number; /** alt adım başına tarama */ tur: number; /** kayan ağırlıklı hız sönümü, 1/sn */ sonum: number; /** en çok hız, m/sn */ hizSinir: number }
export const AYAR: CozAyar = { h: 1 / 480, tur: 4, sonum: 0, hizSinir: 3 };
/** Zar: kısalınca eğim %3'lük geçişle 0,15'e iner (sıçrama yok: dinlenme boyunda yuvarlama sertliği seçmesin); λ > 1,25'te sertleşir. Düzlem teması: köşe başına YER kadar [n, d (n·x ≥ d), k (< 0: iki yanlı, yapışık), sürtünme]. */
/** Hacim sertliği J < 0,3'te artar (J = 0'da 13 kat): yoksa ezilme basıncı λ ile sınırlı, sıkışan et ters dönebiliyor. */
export const EZIK = 12;
export const YER = 2, SIKISIK = 0.15, GECIS = 0.03;
/** Derinin sertleşmesi (Fung): λ > `bas`ta sertlik e^(b·(λ − bas)) ile artar, en çok e^`cok`; dalgalı kolajen düzleşince yükü alır, çekiş komşuya yayılır. Kart aynı sayıları alır (`kur.ts` constants). */
export const ZAR = { bas: 1.15, b: 14, cok: 4 };

/** Köşe adımı komşu dörtyüzlüyü bundan çok ezemez: J, xᵢ'ye doğrusal olduğundan sınır kesin. Zaten altındaysa (ilk tahmin ezmişse) sınır yok: enerji geri açar, sınır kilitler ve patlatırdı. */
export const J_TABAN = 0.1, J_ILK = 0; const CS = new Float64Array(4 * 96);
/** Durağan çözümde hızlandırmanın bir taramada düğümü en çok bu kadar (m) öteye atar (kartta `hizlan`). */
const DUR_ADIM = 0.0004;
export class Basvuru {
  readonly u: Float64Array; readonly v: Float64Array; readonly ut: Float64Array; readonly y: Float64Array; readonly F: Float64Array; readonly Ft: Float64Array;
  /** Kas etkinliği (0–1) ve en büyük kısalma. */ e = new Float64Array(96); c = new Float64Array(96).fill(0.25);
  /** Kemik bağının hedef yer değiştirmesi ve bağ yönü (çene dönünce değişir). */ bagU: Float64Array; bagN: Float64Array;
  /** Köşe hedefi (mimik, kapak): [u*, k]; ezilen yerde gevşer. */ hedef: Float64Array; /** Tutma: [u*, k]. */ tutH: Float64Array; /** Temas düzlemleri. */ duzlem: Float64Array; /** Dış kuvvet, N. */ kuvvet: Float64Array; /** Mimiğin denge kayması (bu alt adım), m. */ kay: Float64Array;
  /** Köşe → dörtyüzlü<<2 | yerel no. */ readonly kb: Uint32Array; readonly kl: Uint32Array; private readonly eb: Uint32Array; private readonly el: Uint32Array; private readonly sb: Uint32Array; private readonly sl: Uint32Array;
  /** Yalnız bu köşeler çözülür (boş: hepsi). */ private etk: Uint8Array | null = null; /** çözülen köşeler; onlara değen dörtyüzlüler */ kn: Uint32Array; private ta: Uint32Array;
  get etkin(): Uint8Array | null { return this.etk; } set etkin(e: Uint8Array | null) { const { n, m, tet } = this.ag; this.etk = e; this.kn = Uint32Array.from({ length: n }, (_, i) => i).filter((i) => !e || e[i]); this.ta = Uint32Array.from({ length: m }, (_, t) => t).filter((t) => !e || e[tet[4 * t]] || e[tet[4 * t + 1]] || e[tet[4 * t + 2]] || e[tet[4 * t + 3]]); }
  /** Bırakılan gevşek etin ek sönümü (yaş; `Denetim.donus` − 1). */ sonum = 0;
  /** Sınırı aşıp yerine konan köşe sayısı. */ kacak = 0; /** Takılıp geri çekilen düğüm-adım (`KURTAR`). */ kurtar = 0; readonly ag: Ag; readonly a: CozAyar;
  constructor(ag: Ag, a: Partial<CozAyar> = {}) {
    this.ag = ag; this.a = { ...AYAR, ...a }; const n = ag.n, d = (k: number) => new Float64Array(k * n); [this.u, this.v, this.ut, this.y, this.bagU] = [d(3), d(3), d(3), d(3), d(3)]; this.bagN = ag.yon.slice(); this.hedef = d(4); this.tutH = d(4); this.duzlem = d(6 * YER); this.kuvvet = d(3); this.kay = d(3);
    this.F = new Float64Array(9 * ag.m); this.Ft = new Float64Array(9 * ag.m); [this.kb, this.kl] = liste(n, ag.tet, 4); [this.eb, this.el] = liste(n, ag.kenar, 2); [this.sb, this.sl] = liste(n, ag.es, 4); this.kn = this.ta = new Uint32Array(0); this.etkin = null; this.FKur();
  }
  FKur(): void {
    const { tet, G } = this.ag, { u, F, ta } = this; for (let z = 0; z < ta.length; z++) { const t = ta[z], o = 9 * t, a = 3 * tet[4 * t]; for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) { let s = i === j ? 1 : 0; for (let k = 1; k < 4; k++) s += (u[3 * tet[4 * t + k] + i] - u[a + i]) * G[o + 3 * (k - 1) + j]; F[o + 3 * i + j] = s; } }
  }
  /** Bir alt adım. `hazirla`: hedef, düzlem ve `kay`ı yazan yüz katmanı. `kay`: mimiğin bu adımda yaptığı denge kayması; yerler onunla birlikte taşınır (eylemsizlik ve sönüm mimikle taşınan çerçevede). */
  adim(hazirla?: (h: number) => void): void {
    const { u, v, ut, y, kay, kn } = this, { h, tur, hizSinir, sonum } = this.a, s = h / (1 + h * sonum); hazirla?.(h); for (const i of kn) for (let a = 3 * i; a < 3 * i + 3; a++) { u[a] = ut[a] = u[a] + kay[a]; y[a] = ut[a] + s * v[a]; } this.FKur(); this.Ft.set(this.F); for (const i of kn) for (let a = 3 * i; a < 3 * i + 3; a++) u[a] = y[a]; this.FKur(); this.guvenli();
    for (let k = 0; k < tur; k++) this.tara(1 / h / h, 1 / h);
    for (const i of kn) { const o = 3 * i; let a = (u[o] - ut[o]) / h, b = (u[o + 1] - ut[o + 1]) / h, c = (u[o + 2] - ut[o + 2]) / h; const l = Math.sqrt(a * a + b * b + c * c); if (l > hizSinir) { const q = hizSinir / l; a *= q; b *= q; c *= q; } v[o] = a; v[o + 1] = b; v[o + 2] = c; }
  }
  /** İlk tahmin bir dörtyüzlüyü eziyorsa (J < 0) hızlı köşeleri xᵗ'den başlar: çözücü sağlam ağdan yola çıkar. */
  private guvenli(): void {
    const { F, ta, u, y, ut, ag: { tet, adim } } = this, geri = new Set<number>(); for (const t of ta) { const p = 9 * t, J = F[p] * (F[p + 4] * F[p + 8] - F[p + 5] * F[p + 7]) + F[p + 1] * (F[p + 5] * F[p + 6] - F[p + 3] * F[p + 8]) + F[p + 2] * (F[p + 3] * F[p + 7] - F[p + 4] * F[p + 6]); if (J < J_ILK) for (let k = 4 * t; k < 4 * t + 4; k++) { const o = 3 * tet[k]; if (Math.hypot(y[o] - ut[o], y[o + 1] - ut[o + 1], y[o + 2] - ut[o + 2]) > 0.3 * adim[tet[k]]) geri.add(tet[k]); } }
    if (!geri.size) return; for (const i of geri) if (!this.etk || this.etk[i]) for (let a = 3 * i; a < 3 * i + 3; a++) u[a] = ut[a]; this.FKur();
  }
  /** Durağan çözüm (eylemsizlik ve sönüm yok), Chebyshev hızlandırmalı: Gauss–Seidel uzun dalgayı yavaş çözer (sert kasta e-katı ~10³ tarama), ρ ile ~10 kat az. */
  dur(tur: number, hazirla?: (h: number) => void, { ara = 4, ro = 0.99, isin = 0 }: { ara?: number; ro?: number; isin?: number } = {}): void {
    const { u } = this; let o1 = u.slice(), o2 = u.slice(), w = 1; for (let k = 0; k < tur; k++) {
      this.FKur(); if (k % ara === 0) { hazirla?.(1 / 480); this.ut.set(u); this.Ft.set(this.F); this.kay.fill(0); } this.tara(0, 0); const j = k - isin; w = j < 8 || ro === 0 ? 1 : j === 8 ? 2 / (2 - ro * ro) : 4 / (4 - ro * ro * w);
      if (w > 1) for (let i = 0; i < u.length; i += 3) { const a = (w - 1) * (u[i] - o2[i]), b = (w - 1) * (u[i + 1] - o2[i + 1]), c = (w - 1) * (u[i + 2] - o2[i + 2]), l = Math.sqrt(a * a + b * b + c * c), s = l > DUR_ADIM ? DUR_ADIM / l : 1; u[i] += s * a; u[i + 1] += s * b; u[i + 2] += s * c; } /* sınırsız sıçrama ezilen dudakta ıraksıyordu */ const t = o2; o2 = o1; o1 = t; o1.set(u);
    } this.FKur(); this.v.fill(0);
  }
  /** Bütün köşeler renk sırasıyla bir kez. ih2 = 1/h², ih = 1/h. */
  tara(ih2: number, ih: number): void {
    const { ag, u, ut, y, F, Ft, kb, kl, eb, el, sb, sl, e, c, bagU, bagN, hedef, tutH, duzlem, kuvvet, kn: liste_ } = this, { X, kutle, tet, G, V, mal, kasNo, kasA, kasK, kenar, L0, K, kn, kt, es, esB, esK, adim, asiri } = ag;
    for (let z_ = 0; z_ < liste_.length; z_++) {
      const i = liste_[z_], o = 3 * i, ux = u[o], uy = u[o + 1], uz = u[o + 2], mh = kutle[i] * ih2; let fx = kuvvet[o] - mh * (ux - y[o]), fy = kuvvet[o + 1] - mh * (uy - y[o + 1]), fz = kuvvet[o + 2] - mh * (uz - y[o + 2]), xx = mh, yy = mh, zz = mh, xy = 0, xz = 0, yz = 0, jm = 9;
      for (let q = kb[i]; q < kb[i + 1]; q++) {
        const t = kl[q] >> 2, k = kl[q] & 3, p = 9 * t; let gx, gy, gz; if (k) { const r = p + 3 * k - 3; gx = G[r]; gy = G[r + 1]; gz = G[r + 2]; } else { gx = -G[p] - G[p + 3] - G[p + 6]; gy = -G[p + 1] - G[p + 4] - G[p + 7]; gz = -G[p + 2] - G[p + 5] - G[p + 8]; }
        const a = F[p], b = F[p + 1], d = F[p + 2], f = F[p + 3], g = F[p + 4], hh = F[p + 5], l = F[p + 6], r = F[p + 7], s = F[p + 8], c0 = g * s - hh * r, c1 = hh * l - f * s, c2 = f * r - g * l, J = a * c0 + b * c1 + d * c2;
        const cx = c0 * gx + c1 * gy + c2 * gz, cy = (d * r - b * s) * gx + (a * s - d * l) * gy + (b * l - a * r) * gz, cz = (b * hh - d * g) * gx + (d * f - a * hh) * gy + (a * g - b * f) * gz;
        const cq = 4 * (q - kb[i]); CS[cq] = cx; CS[cq + 1] = cy; CS[cq + 2] = cz; CS[cq + 3] = J; if (J < jm) jm = J; const W = V[t], mu = mal[3 * t] * (J < 0.4 ? 1 + 9 * Math.min(1, (0.4 - J) / 0.4) : 1), sq = Math.min(1.5, Math.max(0, (0.3 - J) / 0.3)), la = mal[3 * t + 1] * (1 + EZIK * sq * sq), et = mal[3 * t + 2] * ih * (this.sonum && gevsekPay(mal[3 * t + 2]) ? 1 + this.sonum : 1), P = la * (J - 1) - mu, Fx = a * gx + b * gy + d * gz, Fy = f * gx + g * gy + hh * gz, Fz = l * gx + r * gy + s * gz, me = mu + et;
        fx -= W * (me * Fx + P * cx - et * (Ft[p] * gx + Ft[p + 1] * gy + Ft[p + 2] * gz)); fy -= W * (me * Fy + P * cy - et * (Ft[p + 3] * gx + Ft[p + 4] * gy + Ft[p + 5] * gz)); fz -= W * (me * Fz + P * cz - et * (Ft[p + 6] * gx + Ft[p + 7] * gy + Ft[p + 8] * gz));
        const D = W * me * (gx * gx + gy * gy + gz * gz), Q = W * la; xx += D + Q * cx * cx; yy += D + Q * cy * cy; zz += D + Q * cz * cz; xy += Q * cx * cy; xz += Q * cx * cz; yz += Q * cy * cz;
        for (let w = 0; w < 3; w++) { const no = kasNo[3 * t + w]; if (no < 0) break; const E = e[no], kk = W * kasK[3 * t + w] * kasSertlik(E) * Math.min(1, Math.max(0.05, 4 * J)), A = 9 * t + 3 * w, ax = kasA[A], ay = kasA[A + 1], az = kasA[A + 2], ag_ = ax * gx + ay * gy + az * gz, mx = a * ax + b * ay + d * az, my = f * ax + g * ay + hh * az, mz = l * ax + r * ay + s * az, L = Math.sqrt(mx * mx + my * my + mz * mz) + 1e-12, Ls = 1 - c[no] * E, nx = mx / L, ny = my / L, nz = mz / L, z = kk * (L - Ls) * ag_, T = kk * ag_ * ag_, R = Math.max(0, 1 - Ls / L), Tn = T * (1 - R); fx -= z * nx; fy -= z * ny; fz -= z * nz; xx += T * R + Tn * nx * nx; yy += T * R + Tn * ny * ny; zz += T * R + Tn * nz * nz; xy += Tn * nx * ny; xz += Tn * nx * nz; yz += Tn * ny * nz; }
      }
      for (let q = eb[i]; q < eb[i + 1]; q++) { // zar
        const j = el[q] >> 2, z = kenar[2 * j + (1 - (el[q] & 3))] * 3, dx = X[o] + ux - X[z] - u[z], dy = X[o + 1] + uy - X[z + 1] - u[z + 1], dz = X[o + 2] + uz - X[z + 2] - u[z + 2], L = Math.sqrt(dx * dx + dy * dy + dz * dz) + 1e-12, l0 = L0[j], la = L / l0; let k = K[j], tg = 0; if (la < 1) k *= la > 1 - GECIS ? 1 - (1 - SIKISIK) / 2 * (1 - la) / GECIS : SIKISIK + (1 - SIKISIK) / 2 * GECIS / (1 - la); else if (la > ZAR.bas) { const g = ZAR.b * (la - ZAR.bas), p = Math.min(g, ZAR.cok), T = 1 + p + p * p * (0.5 + p * (1 / 6 + p * (1 / 24 + p / 120))); k *= T; if (g < ZAR.cok) tg = k * ZAR.b * (la - 1); }
        const s = k * (1 - l0 / L), kt_ = Math.max(0, s), b = (k - kt_ + tg) / L / L; fx -= s * dx; fy -= s * dy; fz -= s * dz; xx += kt_ + b * dx * dx; yy += kt_ + b * dy * dy; zz += kt_ + b * dz * dz; xy += b * dx * dy; xz += b * dx * dz; yz += b * dy * dz; }
      for (let q = sb[i]; q < sb[i + 1]; q++) { // orta yüzey dikişi
        const j = sl[q] >> 2, w = sl[q] & 3, s = 4 * j, a = 3 * es[s], b = 3 * es[s + 1], d = 3 * es[s + 2], g = 3 * es[s + 3], B1 = esB[3 * j], B2 = esB[3 * j + 1], B3 = esB[3 * j + 2], ci = w === 0 ? 1 : -esB[3 * j + w - 1], k = esK[j] * ci; fx -= k * (u[a] - B1 * u[b] - B2 * u[d] - B3 * u[g]); fy -= k * (u[a + 1] - B1 * u[b + 1] - B2 * u[d + 1] - B3 * u[g + 1]); fz -= k * (u[a + 2] - B1 * u[b + 2] - B2 * u[d + 2] - B3 * u[g + 2]); xx += k * ci; yy += k * ci; zz += k * ci; }
      if (kn[i] > 0) { const bw = kn[i] < 150 ? Math.min(1, Math.max(0.1, jm / 0.2)) : 1, T = bw * kt[i], M = bw * kn[i] - T, nx = bagN[o], ny = bagN[o + 1], nz = bagN[o + 2], dx = ux - bagU[o], dy = uy - bagU[o + 1], dz = uz - bagU[o + 2], s = M * (dx * nx + dy * ny + dz * nz); fx -= T * dx + s * nx; fy -= T * dy + s * ny; fz -= T * dz + s * nz; xx += T + M * nx * nx; yy += T + M * ny * ny; zz += T + M * nz * nz; xy += M * nx * ny; xz += M * nx * nz; yz += M * ny * nz; }
      for (const h of [hedef, tutH]) { const H = h[4 * i + 3] * (h === hedef ? Math.min(1, Math.max(0, (jm - 0.1) / 0.3)) : 1); if (H > 0) { fx += H * (h[4 * i] - ux); fy += H * (h[4 * i + 1] - uy); fz += H * (h[4 * i + 2] - uz); xx += H; yy += H; zz += H; } }
      for (let q = 6 * YER * i; q < 6 * YER * (i + 1); q += 6) { const k = Math.abs(duzlem[q + 4]) * Math.min(1, Math.max(0.1, jm / 0.2)); if (k === 0) continue; const nx = duzlem[q], ny = duzlem[q + 1], nz = duzlem[q + 2], s = duzlem[q + 3] - (nx * (X[o] + ux) + ny * (X[o + 1] + uy) + nz * (X[o + 2] + uz)); if (s <= 0 && duzlem[q + 4] > 0) continue; const T = k * duzlem[q + 5] * Math.min(1, Math.abs(s) / 2e-4), dx = ux - ut[o], dy = uy - ut[o + 1], dz = uz - ut[o + 2], w = dx * nx + dy * ny + dz * nz; fx += k * s * nx - T * (dx - w * nx); fy += k * s * ny - T * (dy - w * ny); fz += k * s * nz - T * (dz - w * nz); const M = k - T; xx += T + M * nx * nx; yy += T + M * ny * ny; zz += T + M * nz * nz; xy += M * nx * ny; xz += M * nx * nz; yz += M * ny * nz; }
      const A = yy * zz - yz * yz, B = xz * yz - xy * zz, C = xy * yz - xz * yy, det = xx * A + xy * B + xz * C; if (!(det > 1e-20)) continue; let dx = (A * fx + B * fy + C * fz) / det, dy = (B * fx + (xx * zz - xz * xz) * fy + (xy * xz - xx * yz) * fz) / det, dz = (C * fx + (xy * xz - xx * yz) * fy + (xx * yy - xy * xy) * fz) / det;
      const L = Math.sqrt(dx * dx + dy * dy + dz * dz), en = adim[i], w = mh ? asiri[i] : 1; let or = L * w > en ? en / L : w; for (let q = 4 * (kb[i + 1] - kb[i]) - 4; q >= 0; q -= 4) { const s = CS[q] * dx + CS[q + 1] * dy + CS[q + 2] * dz; if (s < 0 && CS[q + 3] > J_TABAN && CS[q + 3] + or * s < J_TABAN) or = (J_TABAN - CS[q + 3]) / s; } dx *= or; dy *= or; dz *= or; u[o] = ux + dx; u[o + 1] = uy + dy; u[o + 2] = uz + dz;
      for (let q = kb[i]; q < kb[i + 1]; q++) { const t = kl[q] >> 2, k = kl[q] & 3, p = 9 * t; let gx, gy, gz; if (k) { const r = p + 3 * k - 3; gx = G[r]; gy = G[r + 1]; gz = G[r + 2]; } else { gx = -G[p] - G[p + 3] - G[p + 6]; gy = -G[p + 1] - G[p + 4] - G[p + 7]; gz = -G[p + 2] - G[p + 5] - G[p + 8]; } F[p] += dx * gx; F[p + 1] += dx * gy; F[p + 2] += dx * gz; F[p + 3] += dy * gx; F[p + 4] += dy * gy; F[p + 5] += dy * gz; F[p + 6] += dz * gx; F[p + 7] += dz * gy; F[p + 8] += dz * gz; }
    }
    void tet;
  }
  /** En küçük J ve deri zarının en büyük uzaması. */
  durum(): { J: number; ters: number; yer: number[]; uzama: number; u: number; hiz: number } {
    const { F, u, v, ag: { m, kenar, L0, X } } = this; let J = 9, tj = -1, ters = 0, uz = 0, um = 0, hiz = 0; for (let t = 0; t < 9 * m; t += 9) { const j = F[t] * (F[t + 4] * F[t + 8] - F[t + 5] * F[t + 7]) + F[t + 1] * (F[t + 5] * F[t + 6] - F[t + 3] * F[t + 8]) + F[t + 2] * (F[t + 3] * F[t + 7] - F[t + 4] * F[t + 6]); if (!(j >= J)) { J = j; tj = t / 9; } if (!(j > 0.1)) ters++; }
    for (let e = 0; e < L0.length; e++) { const a = 3 * kenar[2 * e], b = 3 * kenar[2 * e + 1]; uz = Math.max(uz, Math.hypot(X[a] + u[a] - X[b] - u[b], X[a + 1] + u[a + 1] - X[b + 1] - u[b + 1], X[a + 2] + u[a + 2] - X[b + 2] - u[b + 2]) / L0[e]); }
    for (let i = 0; i < u.length; i += 3) { um = Math.max(um, Math.hypot(u[i], u[i + 1], u[i + 2])); hiz = Math.max(hiz, Math.hypot(v[i], v[i + 1], v[i + 2])); } return { J, ters, yer: tj < 0 ? [] : [0, 1, 2].map((a) => Math.round(1000 * X[3 * this.ag.tet[4 * tj] + a])), uzama: uz, u: um, hiz };
  }
}
/** Lif sertliği etkinlikle artar: gevşek kas %8 (6 kPa'ya karşı 110 kPa), e ≥ 0,4'te tam. */
export const kasSertlik = (e: number): number => 0.08 + 0.92 * Math.min(1, 2.5 * e);
/** Köşe → (eleman<<2 | yerel no) sıkışık satır listesi. */
export function liste(n: number, L: ArrayLike<number>, d: number): [Uint32Array, Uint32Array] { const b = new Uint32Array(n + 1); for (let i = 0; i < L.length; i++) b[L[i] + 1]++; for (let i = 0; i < n; i++) b[i + 1] += b[i]; const y = b.slice(), l = new Uint32Array(L.length); for (let i = 0; i < L.length; i++) l[y[L[i]]++] = (Math.floor(i / d) << 2) | (i % d); return [b, l]; }
