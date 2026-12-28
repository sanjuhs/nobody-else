/**
 * Kapak eğrileri (yuva uzayı, mm) ve onlardan türeyen ağlar: sıvı şeridi, pınar, geçici deri halkası.
 * 
 */
import { ara, bir, boy, cik, gurultu2, kat, kis, top, yum, yuzeyR, type V3 } from './olcu.ts';
export const EGRI_N = 96; /** Gölgelendiricinin eğri tablosu (goz.wgsl `egri`), x boyunca. */ export const PAKET_N = 48;
/** Her eğri iç köşeden dış köşeye EGRI_N nokta. on: deri yanındaki kenar, arka: küreye değen ıslak kenar. */
export interface Egri { ustOn: V3[]; ustArka: V3[]; altOn: V3[]; altArka: V3[]; /** Başın ağında: kenarın ~1 mm dışındaki deri. */ ustDis?: V3[]; altDis?: V3[] }
export interface KapakDurum { /** Üst kapağın dinlenme yerinden inişi, mm (kapanınca ~9). */ ust: number; /** Alt kapağın yükselişi, mm. */ alt: number; /** Göz uzayı → yuva dönmesi (3 sütun); saydam tabaka tümseği kapağı iter. */ don?: [V3, V3, V3] }
export interface Ag { konum: Float32Array<ArrayBuffer>; normal: Float32Array<ArrayBuffer>; /** Köşe başına 4 serbest değer. */ ek: Float32Array<ArrayBuffer>; ucgen: Uint32Array<ArrayBuffer> }

// Adamın solu; içten (burun) dışa. Sağ göz aynası, küçük farkla (SAG_FARK).
const UST: V3[] = [[-15.2, -1.8, 4.9], [-13.2, -0.35, 6.9], [-7.7, 2.0, 9.8], [-0.7, 3.5, 13.7], [6.8, 2.4, 10.3], [11.2, 0.55, 5.0], [13.4, -0.6, -0.8]], ALT: V3[] = [[-15.2, -1.8, 4.9], [-13.0, -3.0, 6.7], [-7.2, -4.4, 9.2], [0.8, -5.4, 11.7], [7.8, -4.2, 8.8], [11.6, -2.1, 4.4], [13.4, -0.6, -0.8]];
function egriNokta(k: V3[], n: number): V3[] {
  const t = [0]; for (let i = 1; i < k.length; i++) t.push(t[i - 1] + Math.sqrt(boy(cik(k[i], k[i - 1])))); const c: V3[] = [];
  for (let a = 0; a < n; a++) {
    const u = a / (n - 1) * t[t.length - 1]; let i = 0; while (i < k.length - 2 && u > t[i + 1]) i++; const p1 = k[i], p2 = k[i + 1], p0 = k[i - 1] ?? top(p1, cik(p1, p2)), p3 = k[i + 2] ?? top(p2, cik(p2, p1)), h = t[i + 1] - t[i], h0 = i ? t[i] - t[i - 1] : h, h2 = i + 2 < k.length ? t[i + 2] - t[i + 1] : h, s = (u - t[i]) / h;
    c.push([0, 1, 2].map((q) => { const m1 = ((p1[q] - p0[q]) / h0 - (p2[q] - p0[q]) / (h0 + h) + (p2[q] - p1[q]) / h) * h, m2 = ((p2[q] - p1[q]) / h - (p3[q] - p1[q]) / (h + h2) + (p3[q] - p2[q]) / h2) * h, s2 = s * s, s3 = s2 * s; return (2 * s3 - 3 * s2 + 1) * p1[q] + (s3 - 2 * s2 + s) * m1 + (-2 * s3 + 3 * s2) * p2[q] + (s3 - s2) * m2; }) as V3);
  }
  return c;
}
/** p'nin xy'si sabit, küre yüzeyinin `pay` kadar üstündeki z. Küre oraya varmıyorsa `yedek`. */
function oturt(x: number, y: number, pay: number, yedek: number, d?: [V3, V3, V3], tur = 6): number { let z = Math.sqrt(Math.max(1, 156 - x * x - y * y)); const e = d ? d[2] : [0, 0, 1]; for (let i = 0; i < tur; i++) { const R = yuzeyR((x * e[0] + y * e[1] + z * e[2]) / Math.sqrt(x * x + y * y + z * z)) + pay, k = R * R - x * x - y * y; if (k < 1) return yedek; z = Math.sqrt(k); } return Math.max(z, yedek); }

export function kapakKur(yan: 'L' | 'R', s: KapakDurum = { ust: 0, alt: 0 }): Egri {
  const y = yan === 'L' ? 1 : -1, uo = egriNokta(UST, EGRI_N), ao = egriNokta(ALT, EGRI_N), e: Egri = { ustOn: [], ustArka: [], altOn: [], altArka: [] }, don = s.don && (y < 0 ? s.don.map((c) => c) as [V3, V3, V3] : s.don);
  for (let i = 0; i < EGRI_N; i++) {
    const u = i / (EGRI_N - 1), orta = Math.sin(Math.PI * u) ** 0.7, a = ao[i], b = uo[i], fark = yan === 'R' ? -0.3 * orta : 0; // sağ üst kapak 0,3 mm düşük
    const ya = a[1] + s.alt * orta, x0 = b[0], yb = Math.max(ya + 0.04 + 0.15 * (1 - orta), b[1] + fark - s.ust * orta * (0.86 + 0.14 * Math.sin(Math.PI * u))), kose = yum(9.2, 12.4, Math.abs(x0)) * (x0 < 0 ? 1 : 0.8);
    const yer = (x: number, Y: number, p: V3, ust: boolean): [V3, V3] => {
      const R = boy(p), pr: V3 = [x * y, Y, 0], on = Math.max(Math.sqrt(Math.max(0.5, R * R - x * x - Y * Y)) * (x > 12.6 ? 0 : 1) + (x > 12.6 ? p[2] : 0), oturt(pr[0], Y, 1.2 * (1 - kose), -9, don)); const f: V3 = [x, Y, ust ? Math.min(on, 14.4) : on], g = 1.2 * (1 - kose) + 0.3;
      const bx = x * (1 - 0.03 * g), by = ust ? Y - 0.18 * (1 - kose) : Y + 0.50 * (1 - kose), bz = oturt(bx * y, by, 0.02, f[2] - 1.5 - 9 * (1 - kose), don); return [f, [bx, by, kose > 0 ? Math.min(bz, f[2] - 0.5) : bz]];
    };
    const [uf, ub] = yer(x0, yb, b, true), [af, ab] = yer(a[0], ya, a, false); const w = (p: V3): V3 => [p[0] * y, p[1], p[2]]; e.ustOn.push(w(uf)); e.ustArka.push(w(ub)); e.altOn.push(w(af)); e.altArka.push(w(ab));
  }
  return e;
}
/** Gölgelendirici için: eşit x aralığında [yÜstÖn, yÜstArka, yAltÖn, yAltArka] ve aynı sırayla merkezden uzaklıklar. */
export const PAKET = { x0: -16, x1: 16 } as const;
export function egriPaket(e: Egri): Float32Array<ArrayBuffer> {
  const v = new Float32Array(PAKET_N * 8), al = (k: V3[], x: number): V3 => { const s = k[0][0] < k[EGRI_N - 1][0] ? k : [...k].reverse(); if (x <= s[0][0]) return s[0]; for (let i = 1; i < s.length; i++) if (x <= s[i][0]) { const t = (x - s[i - 1][0]) / Math.max(1e-6, s[i][0] - s[i - 1][0]); return [x, ara(s[i - 1][1], s[i][1], t), ara(s[i - 1][2], s[i][2], t)]; } return s[s.length - 1]; };
  [e.ustOn, e.ustArka, e.altOn, e.altArka].forEach((k, q) => { for (let i = 0; i < PAKET_N; i++) { const p = al(k, ara(PAKET.x0, PAKET.x1, i / (PAKET_N - 1))); v[i * 4 + q] = p[1]; v[(PAKET_N + i) * 4 + q] = boy(p); } });
  return v;
}
/** Üçgen numaraları ızgara biçimine göre bir kez. */ const UCGEN = new Map<string, Uint32Array<ArrayBuffer>>();
/** Izgara (nu × nv) → üçgen ağ; normaller köşe çevresinden. */
function izgara(nu: number, nv: number, f: (i: number, j: number) => { p: V3; ek: [number, number, number, number] }, kapali = false, ters_ = false): Ag {
  const n = nu * nv, konum = new Float32Array(n * 3), normal = new Float32Array(n * 3), ek = new Float32Array(n * 4), ad = `${nu},${nv},${kapali},${ters_}`;
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const q = f(i, j), o = j * nu + i; konum[o * 3] = q.p[0]; konum[o * 3 + 1] = q.p[1]; konum[o * 3 + 2] = q.p[2]; for (let k = 0; k < 4; k++) ek[o * 4 + k] = q.ek[k]; }
  const yan = (i: number, j: number): number => (j * nu + (kapali ? (i + nu) % nu : i < 0 ? 0 : i >= nu ? nu - 1 : i)) * 3, y = ters_ ? -1 : 1;
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = yan(i + 1, j), b = yan(i - 1, j), c = yan(i, Math.min(nv - 1, j + 1)), e = yan(i, Math.max(0, j - 1)), ux = konum[a] - konum[b], uy = konum[a + 1] - konum[b + 1], uz = konum[a + 2] - konum[b + 2], vx = konum[c] - konum[e], vy = konum[c + 1] - konum[e + 1], vz = konum[c + 2] - konum[e + 2], nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx, L = y / (Math.sqrt(nx * nx + ny * ny + nz * nz) || 1), o = (j * nu + i) * 3; normal[o] = nx * L; normal[o + 1] = ny * L; normal[o + 2] = nz * L; }
  let ucgen = UCGEN.get(ad); if (!ucgen) { const uc: number[] = []; for (let j = 0; j + 1 < nv; j++) for (let i = 0; i < nu; i++) if (kapali || i + 1 < nu) { const a = j * nu + i, b = j * nu + (i + 1) % nu, c = a + nu, e = b + nu; uc.push(...(ters_ ? [a, c, b, b, c, e] : [a, b, c, b, e, c])); } UCGEN.set(ad, ucgen = Uint32Array.from(uc)); }
  return { konum, normal, ek, ucgen };
}
/** Sıvı şeridi: kapağın ıslak kenarı ile küre arasında içbükey yay. ek: [v (küreden rafa), u, üst 1, köşede sönme]. */
export function siviAg(e: Egri, yuk = 0.25, don?: [V3, V3, V3]): Ag {
  const nu = 2 * EGRI_N, nv = 7, S = Array.from({ length: nu }, (_, i) => {
    const alt = i < EGRI_N, k = alt ? i : nu - 1 - i, A = (alt ? e.altArka : e.ustArka)[k], F = (alt ? e.altOn : e.ustOn)[k], u = k / (EGRI_N - 1), s = alt ? 1 : -1, h = yuk * (alt ? 1 : 0.7) * (0.55 + 0.45 * Math.sin(Math.PI * kis(u, 0.02, 0.98))) * (1 + 0.12 * Math.sin(u * 23) + 0.08 * Math.sin(u * 41 + 1));
    const y0 = A[1] + s * h * 1.25; return { P0: [A[0], y0, oturt(A[0], y0, 0.012, A[2] - 0.12, don)] as V3, P1: top(A, [0, s * 0.03, 0]), P2: top(A, kat(bir(cik(F, A)), h)), u, ust: alt ? 0 : 1, son: yum(PINAR_YER[3], PINAR_YER[3] + 1.6, A[0] * (e.ustOn[0][0] < 0 ? 1 : -1)) * (1 - yum(9.0, 10.6, A[0] * (e.ustOn[0][0] < 0 ? 1 : -1))) };
  });
  return izgara(nu, nv, (i, j) => { const { P0, P1, P2, u, ust, son } = S[i], v = j / (nv - 1), a = (1 - v) ** 2, b = 2 * v * (1 - v), c = v * v; return { p: [a * P0[0] + b * P1[0] + c * P2[0], a * P0[1] + b * P1[1] + c * P2[1], a * P0[2] + b * P1[2] + c * P2[2]], ek: [v, u, ust, son] }; }, false, e.ustOn[0][0] < 0);
}
/** Raf örtüsünün kürenin üstüne taşan payı, mm (kapak.wgsl'de aynı sayı). */ export const RAF_ALT = 4.3; /* alt kapakta 1–2 arası 4 mm'dir: ek.x orada bu kat hızlı artar (kapak.wgsl'de aynı sayı), böylece ek.x − 1 iki kapakta da ~0,92 mm'dir */ export const RAF_KURE = [0.22, 0.30] as const; /* ikincisi dış köşede eklenen: orada derinin kenarı küreden daha uzakta kalıyor */
/** Kapağın ıslak kenarı üstüne ince örtü: arka (küreye değen) kenardan ön kenara, oradan deriye. ek: [0 küre – 1 ön kenar – 2 deri, üst 1, boyunca mm, köşede sönme]. */
export function rafAg(e: Egri, don?: [V3, V3, V3]): Ag {
  const sonme = (x: number): number => yum(PINAR_YER[4], PINAR_YER[4] + 2, x), nu = 2 * EGRI_N, nv = 10, u0 = [0, 1].map((a) => { const k = a ? e.ustOn : e.altOn, u = [0]; for (let i = 1; i < EGRI_N; i++) u.push(u[i - 1] + boy(cik(k[i], k[i - 1]))); return u; });
  return izgara(nu, nv, (i, j) => { const alt = i < EGRI_N, k = alt ? i : nu - 1 - i, A = (alt ? e.altArka : e.ustArka)[k], F = (alt ? e.altOn : e.ustOn)[k], D = (alt ? e.altDis : e.ustDis)?.[k] ?? F, v = j <= 6 ? j / 6 : 1 + (j - 6) / 3, s = alt ? 1 : -1; // raf hafifçe tümsek: ağın yuvarlak kenarının üstünde kalsın
    if (v > 1) return { p: kat(top(kat(F, 2 - v), kat(D, v - 1)), 1 + 0.006 * (1 - 0.6 * (v - 1)) + (alt ? 0.022 * Math.sin(Math.PI * (v - 1)) : 0)), ek: [alt ? 1 + (v - 1) * RAF_ALT : v, alt ? 0 : 1, u0[alt ? 0 : 1][k], sonme(A[0] * (e.ustOn[0][0] < 0 ? 1 : -1))] }; if (j === 0) { /* ilk sıra kürenin üstünde, açıklığın ortasına doğru: arada kapağın iç duvarı gri-siyah hat gibi görünüyordu */ const dx = -0.4 * A[0], dy = 0.5 * (e.ustArka[EGRI_N >> 1][1] + e.altArka[EGRI_N >> 1][1]) - A[1], dk = yum(0.78, 0.97, k / (EGRI_N - 1)), b = (RAF_KURE[0] + RAF_KURE[1] * dk) / Math.max(0.3, Math.hypot(dx, dy)), x0 = A[0] + dx * b, y0 = ara(A[1] + dy * b, A[1] + 0.55 * ((alt ? e.ustArka : e.altArka)[k][1] - A[1]), yum(0.90, 0.97, k / (EGRI_N - 1))) /* köşede iki kapağın iç sırası ortada buluşur: açıklık kalmaz (aşağı bakış) */; return { p: [x0, y0, oturt(x0, y0, 0.008 + 0.02 * dk + 0.5 * yum(0.90, 0.97, k / (EGRI_N - 1)) /* derinin iç eteğinin önünde */, A[2] - 2, don)] as V3, ek: [0, alt ? 0 : 1, u0[alt ? 0 : 1][k], sonme(A[0] * (e.ustOn[0][0] < 0 ? 1 : -1))] }; } const p = top(kat(A, 1 - v), kat(F, v));
    const sis = Math.max(0, boy(cik(F, A)) - 1.1) * Math.sin(Math.PI * v); /* geniş kenarda (pınara yakın) derinin yuvarlağı düz örtünün üstüne çıkmasın: kızıl yama gibi duruyordu */ return { p: top(p, [0, s * (0.05 * (1 - v) + 0.14 * Math.sin(Math.PI * v) + 0.10 * sis), 0.03 + 0.05 * v + 0.26 * sis + 0.7 * (1 - v) * yum(0.90, 0.97, k / (EGRI_N - 1))]), ek: [v, alt ? 0 : 1, u0[alt ? 0 : 1][k], sonme(A[0] * (e.ustOn[0][0] < 0 ? 1 : -1))] }; }, false, e.ustOn[0][0] < 0);
}
/** Pınarın yeri iç köşeden: içe (mm), yukarı, ön kenarlardan geriye; sıvı şeridinin ve raf örtüsünün iç köşeye doğru söndüğü x. Kart geçişi de okur. */ export const PINAR_YER = [2.7, 0.45, 1.1, -11.6, -16.6] as const;
const PINAR = new Map<number, Float32Array<ArrayBuffer>>();
/** Köşe gölcüğünün biçimi, bir kez: 80 × 48 × [X, Y, Z (yere göre), yumru, kıvrım, yarım ayın kenarına uzaklık (mm, göze doğru artı)]. İç köşeden göze doğru: etli yumru, düz zar, yarım ay kıvrımı, sonra akın altına iner. `en`: köşe–göz arası (1 = 6,8 mm). */
export function pinarBicim(en = 1, tohum = 5): Float32Array<ArrayBuffer> {
  const ad = Math.round(en * 50); let c = PINAR.get(ad); if (c) return c; const g = gurultu2(tohum, 64, 64), nu = 80, nv = 48; c = new Float32Array(nu * nv * 6); for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) {
    const X = ara(-3.4, 8.4, i / (nu - 1)), Y = ara(-4.4, 4.4, j / (nv - 1)), kv = 3.25 + 0.15 * Y ** 2 + 0.20 * g(Y * 1.1 + 3, 4), n = g(X * 1.7 + 40, Y * 1.7 + 30) * 0.55 + g(X * 3.9 + 30, Y * 3.9 + 20) * 0.3, r2 = ((X - 0.95) / 1.62) ** 2 + ((Y - 0.05 * X) / 1.28) ** 2, r = Math.sqrt(r2) + 0.05 * g(X * 1.3 + 12, Y * 1.3 + 7), yum1 = Math.exp(-(r ** 3)) /* yuvarlak et beneği: tepesi yayvan, eteği belirgin */, oluk = Math.exp(-(((r - 1.32) / 0.22) ** 2)), kiv = Math.exp(-(((X - kv + 0.3) / 0.55) ** 2)) * (1 - yum(2.6, 4.2, Math.abs(Y)));
    c.set([X * en, Y, -0.34 * Math.min(X, 4.4) - 0.055 * Y * Y * yum(3, 5.5, X) - 0.8 * yum(-1.5, -3.2, X) + 1.05 * yum1 * (1 + 0.14 * n) - 0.16 * oluk * yum(-1.9, -0.6, X) + 0.22 * kiv + 0.07 * n * yum(kv, kv - 1, X) - 1.6 * yum(7.0, 8.4, X), yum1, kiv, X - kv], 6 * (j * nu + i)); } PINAR.set(ad, c); return c;
}
/** Gözyaşı pınarı (etli yumru, yarım ay kıvrımı, köşe tabanı) ve dış köşenin zarı. ek: [yumru 0–1, kıvrım 0–1, yarım ayın kenarına uzaklık, küreden yükseklik payı 0–1]. */
export function pinarAg(e: Egri, don?: [V3, V3, V3], tohum = 5): Ag {
  const y = e.ustOn[0][0] < 0 ? 1 : -1, nu = 80, nv = 48, en = kis((-10.5 - e.ustOn[0][0] * y) / 6.8, 0.6, 1.1), X0 = e.ustOn[0][0] * y + PINAR_YER[0] * en, Y0 = e.ustOn[0][1] + PINAR_YER[1];
  const zAl = (k: V3[]): number => { let i = 1; while (i < k.length - 1 && k[i][0] * y < X0) i++; const a = k[i - 1], b = k[i]; return ara(a[2], b[2], kis((X0 - a[0] * y) / (b[0] * y - a[0] * y || 1))); }, Z0 = (zAl(e.ustOn) + zAl(e.altOn)) / 2 - PINAR_YER[2];
  const b = pinarBicim(en, tohum), ic = izgara(nu, nv, (i, j) => { const o = 6 * (j * nu + i), X = X0 + b[o], Y = Y0 + b[o + 1], z = Z0 + b[o + 2], kure = oturt(X * y, Y, 0, -9, don, 5); return { p: [X * y, Y, Math.max(z, kure - 0.15)], ek: [b[o + 3], b[o + 4], b[o + 5], kure < -8 ? 1 : kis((z - kure) / 0.55)] };
  }, false, y < 0), dis = izgara(28, 28, (i, j) => { const X = ara(9.4, 14.4, i / 27), Y = ara(-4, 2.4, j / 27), kure = oturt(X * y, Y, 0, -9, don), z = 3.05 - 1.55 * (X - 11.2) - 0.10 * (Y + 0.6) ** 2; return { p: [X * y, Y, Math.max(z, kure - 0.15)], ek: [0, 0, -9, kure < -8 ? 1 : kis((z - kure) / 0.7)] }; }, false, y < 0);
  const ek = (a: Float32Array, b: Float32Array): Float32Array<ArrayBuffer> => { const c = new Float32Array(a.length + b.length); c.set(a); c.set(b, a.length); return c; }, u = new Uint32Array(ic.ucgen.length + dis.ucgen.length); u.set(ic.ucgen); u.set(dis.ucgen.map((q) => q + nu * nv), ic.ucgen.length);
  return { konum: ek(ic.konum, dis.konum), normal: ek(ic.normal, dis.normal), ek: ek(ic.ek, dis.ek), ucgen: u };
}

/** İnce levha eğrisi: göz çevresinin geniş biçimi z(x, y). */
function levha(P: V3[]): (x: number, y: number) => number {
  const n = P.length, N = n + 3, A = Array.from({ length: N }, () => new Float64Array(N + 1)), U = (d2: number): number => (d2 < 1e-9 ? 0 : 0.5 * d2 * Math.log(d2));
  for (let i = 0; i < n; i++) { for (let j = 0; j < n; j++) A[i][j] = U((P[i][0] - P[j][0]) ** 2 + (P[i][1] - P[j][1]) ** 2) + (i === j ? 0.6 : 0); A[i][n] = A[n][i] = 1; A[i][n + 1] = A[n + 1][i] = P[i][0]; A[i][n + 2] = A[n + 2][i] = P[i][1]; A[i][N] = P[i][2]; }
  for (let c = 0; c < N; c++) { let m = c; for (let r = c + 1; r < N; r++) if (Math.abs(A[r][c]) > Math.abs(A[m][c])) m = r; [A[c], A[m]] = [A[m], A[c]]; for (let r = 0; r < N; r++) if (r !== c) { const f = A[r][c] / A[c][c]; if (f) for (let k = c; k <= N; k++) A[r][k] -= f * A[c][k]; } }
  const w = A.map((r, i) => r[N] / r[i]); return (x, y) => { let s = w[n] + w[n + 1] * x + w[n + 2] * y; for (let i = 0; i < n; i++) s += w[i] * U((P[i][0] - x) ** 2 + (P[i][1] - y) ** 2); return s; };
}
/** Basit kapak derisi: göz yarığını çevreleyen halka. ek: [kenardan uzaklık mm (raf: −), çevre boyunca mm, üst 1 / alt 0, kat gölgesi]. */
export function deriAg(e: Egri, ust = 0, kaba = false): Ag {
  const y = e.ustOn[0][0] < 0 ? 1 : -1, ay = (p: V3): V3 => [p[0] * y, p[1], p[2]], M = kaba ? 48 : 120, nu = 2 * M, al = (k: V3[], t: number): V3 => { const q = kis(t) * (EGRI_N - 1), i = Math.min(EGRI_N - 2, Math.floor(q)), f = q - i; return ay([0, 1, 2].map((c) => ara(k[i][c], k[i + 1][c], f)) as V3); };
  const H = levha([...UST, ...ALT.slice(1, -1), [-0.7, 9.0, 13.1], [9.8, 5.6, 8.6], [-2.2, -13.6, 13.5], [-14.2, -14, 10.4], [-0.2, -21, 10.2], [-23.7, 4.2, 14.9], [-17.2, -14.8, 15.9], [-20.2, 16.2, 24.4], [-2.2, 21.2, 22.4], [9.8, 23.2, 14.9], [24.8, 16, -2.1], [22.3, -0.8, -3.1], [-0.2, 15.2, 19.4], [-0.2, -9.8, 12.9], [18, -14, 3]]);
  // Halka: üst kenar içten dışa, sonra alt kenar dıştan içe; dışa yön xy'de düzleştirilir.
  const F: V3[] = [], B: V3[] = [], U: number[] = []; for (let i = 0; i < nu; i++) { const g = i < M, t = g ? i / M : 1 - (i - M) / M; F.push(al(g ? e.ustOn : e.altOn, t)); B.push(al(g ? e.ustArka : e.altArka, t)); U.push(t); }
  const D: V3[] = F.map((_, i) => { const a = F[(i - 1 + nu) % nu], b = F[(i + 1) % nu]; return bir([-(b[1] - a[1]), b[0] - a[0], 0]); }), d2 = D.map((_, i) => { let s: V3 = [0, 0, 0]; const K = kaba ? 4 : 11; for (let k = -K; k <= K; k++) s = top(s, kat(D[(i + k + nu) % nu], 1 - Math.abs(k) / (K + 1))); return bir(s); });
  const cev = [0]; for (let i = 1; i < nu; i++) cev.push(cev[i - 1] + boy(cik(F[i], F[i - 1])));
  const sut = F.map((f, i) => {
    const g = i < M, t = U[i], yon = d2[i], or = Math.sin(Math.PI * t), b = B[i], pr = ara(3.6, 1.0, yum(0.25, 0.85, t)) + 0.75 * ust * or, kv = g ? yum(0.03, 0.3, t) * (1 - yum(0.90, 1, t)) : 0, ileri = bir([f[0] * 0.55, f[1] * 0.35, Math.max(6, f[2])]);
    const n: { d: number; k: number }[] = g ? [[0, 0], [0.45, 0.20], [pr * 0.6, 0.32], [pr + 0.25, 0.0], [pr + 0.75, -0.65], [pr + 0.5, 0.15], [pr + 0.1, 0.75], [pr + 0.45, 1.35], [pr + 1.7, 1.75], [pr + 4.2, 1.5], [pr + 8, 0.6], [16, 0], [24, 0]].map(([d, k], q) => ({ d: ara([0, 0.45, 1, 1.6, 2.2, 2.9, 3.6, 4.4, 5.6, 8, 11.5, 16, 24][q], d, kv), k: ara([0, 0.12, 0.1, 0, -0.05, 0, 0, 0, 0, 0, 0, 0, 0][q], k, kv) }))
      : [[0, 0], [0.45, 0.16], [1, 0.22], [1.8, 0.16], [2.9, -0.02], [4.0, -0.22], [5.0, -0.10], [6.2, 0.10], [8, 0.2], [10, 0.1], [13, 0], [17, 0], [24, 0]].map(([d, k]) => ({ d, k: k * or }));
    const z0 = H(f[0], f[1]), P: V3[] = n.map(({ d, k }) => { const x = f[0] + yon[0] * d, Y = f[1] + yon[1] * d, z = f[2] + (H(x, Y) - z0) + (kis((b[2] - 9) / 3) * 0); return top([x, Y, z], kat(ileri, k)); });
    // Raf: küreye değen arka kenardan ön kenara, sonra deriye. Arka kenardan içeri 1,5 mm sürer.
    const alti = (d: number, z: number): V3 => { const x = b[0] + yon[0] * d, Y = b[1] + yon[1] * d; return [x, Y, Math.min(z, f[2] + H(x, Y) - z0 - 1.3)]; }, ic: V3[] = [alti(2.6 * ara(0.35, 1, or), b[2] + 0.2), alti(0.8 * ara(0.35, 1, or), b[2] + 0.12), b, top(top(b, kat(cik(f, b), 0.33)), kat(yon, -0.05)), top(top(b, kat(cik(f, b), 0.72)), kat(yon, -0.04))], T = [...ic, ...P], dd = [-3.5, -2.3, -1.9, -1.2, -0.5, ...n.map((q) => q.d)]; return { T, dd };
  });
  const nk = sut[0].T.length, alt = kaba ? 3 : 7, nv = (nk - 1) * alt + 1;
  return izgara(nu, nv, (i, j) => {
    const s = sut[i], q = j / alt, k = Math.min(nk - 2, Math.floor(q)), f = q - k, p = (m: number): V3 => s.T[kis(m, 0, nk - 1)], t: V3 = [0, 1, 2].map((c) => { const a = p(k - 1)[c], b = p(k)[c], d = p(k + 1)[c], g = p(k + 2)[c]; return b + 0.5 * f * (d - a + f * (2 * a - 5 * b + 4 * d - g + f * (3 * (b - d) + g - a))); }) as V3;
    return { p: ay(t), ek: [ara(s.dd[k], s.dd[k + 1], f), cev[i], i < M ? 1 : 0, U[i]] };
  }, true, y < 0);
}
