/** Köşe nitelikleri: bölge, kıl maskeleri, doku kalınlığı, çene payı. Girdi: bakışımlı biçim (mm) ve köşenin kafes parçası. Hepsi konumun yumuşak işlevi. */
import { BOLGELER, type Bolge, type Maske, type V3 } from '../sozlesme/kafa.ts';
import { ORTA, YAN, YON } from './olcu.ts';
const BOL = new Map<string, [string, string]>();
/** 'goz/F' → ['goz', 'F'] (önbellekli). */
export const ayir = (p: string): [string, string] => { let r = BOL.get(p); if (!r) { const [a, b = ''] = p.split('/'); BOL.set(p, r = [a, b]); } return r; };
export const yum = (a: number, b: number, x: number) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
/** Noktanın çizgiye uzaklığı ve çizgideki yeri (0–1); `mek` eksen çarpanları. */
export function cizgi(p: ArrayLike<number>, c: V3[], mek: V3 = [1, 1, 1]): [number, number] {
  let en = 1e9, yer = 0; for (let i = 0; i + 1 < c.length; i++) { let ab = 0, ap = 0; for (let a = 0; a < 3; a++) { const u = (c[i + 1][a] - c[i][a]) * mek[a]; ab += u * u; ap += u * (p[a] - c[i][a]) * mek[a]; } const t = Math.max(0, Math.min(1, ap / (ab || 1))); let d = 0; for (let a = 0; a < 3; a++) d += ((p[a] - c[i][a] - t * (c[i + 1][a] - c[i][a])) * mek[a]) ** 2; if (d < en) { en = d; yer = (i + t) / (c.length - 1); } } return [Math.sqrt(en), yer];
}
export const NLO: V3[] = [[19.2, -25, 93.6], [22.8, -28, 92.2], [26.3, -33, 91.2], [29.3, -40, 89.9], [32.3, -47.5, 87.3], [34.8, -55, 84.6]];
const KAS: V3[] = [[10.5, 33, 99], [21, 38, 101], [31, 39.5, 97], [42, 40.5, 89.5], [57, 33, 72.5]], SAC: V3[] = [[0, 97, 78], [22, 100, 75], [46, 86, 66], [57, 62, 60], [66, 45, 40], [70, 30, 22], [73, 21, 6]];

export function bolgeBul(parca: string, p: ArrayLike<number>): Bolge {
  const [blok, h] = ayir(parca), x = Math.abs(p[0]), y = p[1], z = p[2], yan = [x, y, z];
  if (blok === 'goz') { if (h === 'I2' || h === 'I1' || h === 'B') return 'kapakici'; if (h === 'F' || h === 'P' || h === 'C') return 'kapak'; if (x > 49 && y > 6) return 'kazayagi'; return y < 13 ? 'gozalti' : h === 'H' ? 'kapak' : y > 33 ? 'alin' : x < 12.5 ? 'burunsirti' : 'kapak'; }
  if (blok === 'agiz') { if (/^[big]/.test(h)) return 'agizici'; if (h === 'C' || h === 'M') return 'dudak'; if (y > -55) return cizgi(yan, NLO)[0] < 3 ? 'oluk' : 'ustdudakderisi'; return 'cene'; }
  if (blok === 'delik') return h !== 'd1' ? 'burunici' : x > 7 ? 'burunkanadi' : 'burunucu'; if (blok === 'burun') return h === 'ic' || (h === 'N0' && x < 8) ? 'burunucu' : x > 9 && y < -5 ? 'burunkanadi' : 'burunsirti'; if (blok === 'kulak') return 'kulak'; if (blok === 't') return 'kafaderisi';
  if (y < -175 || (y < -150 && x > 60)) return 'govde'; const cenealti = y < -96 + 0.55 * Math.max(0, 87 - z) * (z > 20 ? 0.75 : 1);
  if (z < -8 && y > -62) return 'kafaderisi'; if (z > 0 && y > -115 && y < -60 && cenealti) return 'cenealti'; if (y < -95 || z < 5 && y < -62 || cenealti && y < -40) return 'boyun';
  const sac = sacBul(p); if (sac > 0.5) return 'kafaderisi'; if (y > 26) return x < 11 && y < 47 ? 'kasarasi' : x > 56 ? 'sakak' : 'alin'; if (x < 15 && y > -10 && z > 88) return 'burunsirti'; if (y > 6 && x > 52) return x < 63 ? 'kazayagi' : 'sakak';
  if (cizgi(yan, NLO)[0] < 3) return 'oluk'; if (y < -62 && x < 34) return 'cene'; return y > -22 ? 'elmacik' : 'yanak';
}
/** Saç: alın ve şakak çizgisinin üstü, kulak arkası, ense. */
export function sacBul(p: ArrayLike<number>): number {
  const x = Math.abs(p[0]), y = p[1], z = p[2], c = SAC; if (z < 4) return yum(-60, -46, y + 0.12 * Math.max(0, x - 40)) * (y < 30 ? yum(-19, -26, z - 0.12 * y) : 1);
  let yy = c[0][1]; for (let i = 0; i + 1 < c.length; i++) if (x >= c[i][0] && x <= c[i + 1][0]) yy = c[i][1] + (c[i + 1][1] - c[i][1]) * (x - c[i][0]) / (c[i + 1][0] - c[i][0]); if (x > 57) { let zz = 60; for (let i = 3; i + 1 < c.length; i++) if (y <= c[i][1] && y >= c[i + 1][1]) zz = c[i][2] + (c[i + 1][2] - c[i][2]) * (c[i][1] - y) / (c[i][1] - c[i + 1][1]); return y > 62 ? 1 : y < 21 ? 0 : yum(zz + 2, zz - 6, z); } return yum(yy - 3, yy + 5, y);
}
const UZAK: [number, number] = [99, 0];
export function maskeBul(parca: string, p: ArrayLike<number>): Record<Maske, number> {
  const x = Math.abs(p[0]), y = p[1], z = p[2], [blok, h] = ayir(parca), deri = !(blok === 'delik' || (blok === 'agiz' && (/^[bigCM]/.test(h)))) ? 1 : 0, yuz = deri && blok !== 'kulak' && z > 0 ? 1 : 0;
  const [dk, tk] = yuz && y > 24 ? cizgi([x, y, z], KAS, [1, 1, 0.3]) : UZAK, kas = yuz * yum(1.15, 0.6, dk / (5.5 - 2.5 * tk)) * (y > 24 ? 1 : 0), [dn] = yuz && x > 20 ? cizgi([x, y, z], NLO, [1, 1, 0.5]) : UZAK;
  const icte = yum(1, -1, x - (19 + 0.55 * Math.max(0, -30 - y))), biyik = yuz * icte * yum(-55, -53, y) * yum(-31, -34, y + 0.1 * x), alt = yum(-60, -64, y + 0.04 * x), cene = yuz * alt * yum(36, 28, x) * yum(-103, -96, y) * yum(58, 66, z);
  const ust = -32 - 0.42 * (62 - x), yanak = yuz * yum(ust + 8, ust - 9, y) * yum(1.5, 5, dn + (y < -58 ? 9 : 0) + (x > 36 ? 9 : 0)) * (x > 20 ? 1 : 0) * yum(-100, -88, y - 0.4 * Math.max(0, 60 - z)) * (1 - cene) * (1 - biyik) * yum(0, 14, z), boyun = deri * (blok === 'g' ? 1 : 0) * yum(-86, -98, y - 0.4 * Math.max(0, 80 - z) + 6) * yum(-150, -125, y) * yum(-18, 20, z) * (1 - cene) * (1 - yanak);
  return { sac: blok === 'kulak' ? 0 : deri * sacBul(p), kas_L: p[0] > 0 ? kas : 0, kas_R: p[0] < 0 ? kas : 0, biyik, cenesakal: cene, yanaksakal: yanak, boyunsakal: boyun, favori: yuz * yum(22, 17, z) * yum(5, 9, z) * yum(-38, -24, y) * yum(34, 26, y) * (x > 60 ? 1 : 0), kulakkil: blok === 'kulak' ? yum(9, 4, Math.hypot(x - 76, y + 6, z - 4)) : 0 };
}
// Doku kalınlığı, mm; aradaki yer uzaklıkla ağırlıklı.
const K_ORTA: Record<string, number> = { v: 6, met: 5, supg: 5, g: 5.5, n: 6.5, nasmid: 4, rhi: 3, sn: 13, filtrum: 11, ls: 11.5, li: 13, sl: 11, pg: 11.5, gn: 8.5, me: 7, op: 6.5, inion: 8, lambda: 6, supratip: 2.5, prn: 4.5, infratip: 4, cenealti: 12, C: 22, tiroid: 7, krikoid: 9, ense_cukuru: 22, C7: 14 };
const K_YAN: Record<string, number> = { alin_yumrusu: 5, ft: 5, kas_orta: 6, kas_kemeri: 6.5, dis_kenar: 5, kas_dis: 6, or: 7, torba_alt: 8, burun_yan_dip: 5, ac: 9.5, elmacik: 10, zy: 6, sakak_cukuru: 14, eu: 6, yanak_tepe: 20, nlo_orta: 14, elmacik_alti: 26, yanak_alt: 20, masseter: 18.5, go: 10, cene_kenar: 10.5, cene_yumru: 10, cene_yan: 12, gerdan: 14, kulak_onu: 9, mastoid: 9, uc_nokta: 4, al: 3.5, kanat_ust: 3, scm_orta: 25, boyun_yan: 28, trapez: 25, scm_alt: 25 };
const KAL: [V3, number][] = [...Object.entries(K_ORTA).map(([a, k]): [V3, number] => [ORTA[a], k]), ...Object.entries(K_YAN).filter(([a]) => YAN[a]).map(([a, k]): [V3, number] => [YON(a), k])];
const KAPAK = new Set(['I2', 'I1', 'B', 'F', 'P', 'C']);
export function kalinlikBul(parca: string, p: ArrayLike<number>): number {
  const [blok, h] = ayir(parca), x = Math.abs(p[0]); if (blok === 'kulak') return p[1] < -19 ? 3 : 1.3; if (blok === 'goz' && KAPAK.has(h)) return 1.6; if (blok === 'delik') return 1.5;
  let w = 0, s = 0; for (const [q, k] of KAL) { const d = (x - q[0]) ** 2 + (p[1] - q[1]) ** 2 + (p[2] - q[2]) ** 2, u = 1 / (d + 9) ** 2; w += u; s += u * k; } return s / w;
}
/** Dudak yarığının yeri (oturmuş yüzün C halkası): x → y. Yüzey değişirse C/0–8 yeniden ölçülür. */
const YARIK = [[0, -54.28], [3.7, -53.8], [7.6, -53.45], [11.9, -53.84], [15.5, -54.4], [18.1, -54.95], [20.6, -55.43], [23.6, -55.62], [25.4, -55.7]], ODAK = 25.9;
const yarikY = (x: number) => { for (let i = 1; i < YARIK.length; i++) if (x < YARIK[i][0]) { const [a, b] = YARIK[i - 1], [c, d] = YARIK[i]; return b + (d - b) * (x - a) / (c - a); } return YARIK[YARIK.length - 1][1]; };
/** `alt`: ağız halkalarında 0 üst, 1 alt, 0,5 köşe. 1: alt çeneyle döner. Dudak yarığında kesin ayrım, yanakta ve çene altında geçiş. */
export function ceneBul(parca: string, p: ArrayLike<number>, alt: number): number {
  const [blok, h] = ayir(parca), x = Math.abs(p[0]), y = p[1], z = p[2], yan = yum(32, 58, x); if (blok === 'kulak' || blok === 'goz' || blok === 'burun' || blok === 'delik') return 0; if (blok === 'agiz' && AGIZ_DIP.has(h)) return yum(0.05, 0.95, alt); // diş yayları katı
  // Yarık alanı: dudak yarığının (±ODAK) eliptik koordinatında açı. Altı 1, üstü 0, köşede ve köşenin dışında 0,5; dudak boyunca sıçrama yalnız yarıkta. Yanakta çizgi kulağa doğru yükselir.
  const Y = y - yarikY(x), d1 = Math.hypot(x - ODAK, Y), d2 = Math.hypot(x + ODAK, Y), c = Math.min(1, (d2 - d1) / (2 * ODAK)), s = Math.sqrt(1 - c * c), ust = blok === 'agiz' && AGIZ_YARIK.has(h) ? alt < 0.5 : Y > 0, on = 0.5 + (ust ? -0.5 : 0.5) * yum(0, 0.75, s);
  const kenar = yum(-34 - 0.1 * Math.max(0, 60 - z), -74 + 0.45 * Math.max(0, 50 - z), y);
  return (on * (1 - yan) + kenar * yan) * yum(-142, -100, y) * yum(-22, 22, z);
}
const AGIZ_DIP = new Set(['ic', 'b2', 'b1', 'g4', 'g3', 'g2', 'g1']), AGIZ_YARIK = new Set(['i3', 'i2', 'i1', 'C']);
export const BNO: Record<Bolge, number> = Object.fromEntries(BOLGELER.map((b, i) => [b, i])) as Record<Bolge, number>;
